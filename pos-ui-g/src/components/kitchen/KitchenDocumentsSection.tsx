import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft, Flame, ListChecks, Package, RefreshCcw, Trash2 } from 'lucide-react';

import { canUsePermission } from '../../context/featureProviderHelpers';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { useExchange } from '../../features/exchange/useExchange';
import { ApiError, createApiClient, createCommandId } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { hasEntitlement } from '../../shared/licenseModules';
import { PosBanner, PosButton, PosDialog, PosSectionHeader } from '../../shared/ui';
import { permissions } from '../../types';
import { KitchenStockTab, type StockTab } from './KitchenStockTab';
import type { BackendCatalogItem, BackendSupplierRef, BackendWarehouseReference } from '../../shared/api/schemas';
import {
  addOrIncrementDraftLine,
  buildDocumentLinePayloads,
  catalogKind,
  createInitialDocumentDraft,
  isDocumentDraftDirty,
  localizedError,
  removeDraftLine,
  selectProductionItem,
  updateDraftLine,
  validateDocumentDraft,
  type CatalogKindFilter,
  type DocumentDraftErrorCode,
  type DocumentDraftState,
} from './kitchenHelpers';

const stockPermissionByTab: Record<StockTab, string> = {
  receipt: permissions.INVENTORY_STOCK_RECEIPT,
  count: permissions.INVENTORY_STOCK_INVENTORY_COUNT,
  writeoff: permissions.INVENTORY_STOCK_WRITE_OFF,
  transfer: permissions.INVENTORY_STOCK_TRANSFER,
  production: permissions.INVENTORY_PRODUCTION_COMPLETE,
};

/** Плитки раскладки в порядке макета v3. */
const documentTiles: Array<{ tab: StockTab; label: string; icon: typeof Package }> = [
  { tab: 'receipt', label: 'kitchen.tabReceipt', icon: Package },
  { tab: 'writeoff', label: 'kitchen.tabWriteOff', icon: Trash2 },
  { tab: 'count', label: 'kitchen.tabCount', icon: ListChecks },
  { tab: 'transfer', label: 'documents.tabTransfer', icon: ArrowRightLeft },
  { tab: 'production', label: 'kitchen.tabProduction', icon: Flame },
];

/**
 * Отдельный раздел документов не смешивается с рабочим экраном KDS.
 * `tiles` — раскладка по ролям (макет v3, решение владельца 25.10.2026): плитки операций по
 * правам, плитка открывает текущую форму документа в модалке. Списка отправленных документов
 * Edge не отдаёт, поэтому экрана документов выбранного типа нет.
 */
export function KitchenDocumentsSection({ tiles = false }: { tiles?: boolean } = {}) {
  const { authSnapshot, currentOperator, entitlements, entitlementsReady } = useAuth();
  const granted = currentOperator?.permissions ?? [];
  // При смене employee/scope или прав старая форма и её асинхронные операции не переходят в новый контекст.
  const key = JSON.stringify([authSnapshot.sessionId, authSnapshot.nodeDeviceId, authSnapshot.clientDeviceId, authSnapshot.actorEmployeeId, authSnapshot.restaurantId, entitlementsReady !== false && hasEntitlement(entitlements, 'kitchen-mode'), granted.includes(permissions.CATALOG_VIEW), ...Object.values(stockPermissionByTab).map(id => granted.includes(id))]);
  return <KitchenDocumentsContent key={key} tiles={tiles} />;
}

function KitchenDocumentsContent({ tiles }: { tiles: boolean }) {
  const { t, messages } = useI18n();
  const { authSnapshot, currentOperator, entitlements, entitlementsReady } = useAuth();
  const { currencySettings } = useReference();
  const { subscribeInvalidation } = useExchange();
  const { pushNotification, acknowledgeNotification } = useInfoCenter();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const operatorPermissions = currentOperator?.permissions ?? [];
  const kitchenModeEnabled = entitlementsReady !== false && hasEntitlement(entitlements, 'kitchen-mode');
  const canViewKitchenCatalog = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.CATALOG_VIEW);
  const allowedTabs = (Object.keys(stockPermissionByTab) as StockTab[]).filter(tab => kitchenModeEnabled && canUsePermission(operatorPermissions, stockPermissionByTab[tab]));
  const canUseStock = allowedTabs.length > 0;
  const [stockTab, setStockTab] = useState<StockTab>(() => allowedTabs[0] ?? 'receipt');
  const [pendingTab, setPendingTab] = useState<StockTab | null>(null);
  const [catalog, setCatalog] = useState<BackendCatalogItem[]>([]);
  const [warehouses, setWarehouses] = useState<BackendWarehouseReference[]>([]);
  const [suppliers, setSuppliers] = useState<BackendSupplierRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [safeError, setSafeError] = useState('');
  const [validationError, setValidationError] = useState<DocumentDraftErrorCode | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<CatalogKindFilter>('all');
  const [draft, setDraft] = useState<DocumentDraftState>(() => createInitialDocumentDraft());
  const [documentOpen, setDocumentOpen] = useState(false);
  const canSubmitCurrentStock = useMemo(
    () => kitchenModeEnabled && canUsePermission(operatorPermissions, stockPermissionByTab[stockTab]),
    [kitchenModeEnabled, operatorPermissions, stockTab],
  );
  const activeCatalog = useMemo(() => catalog.filter((item) => item.active !== false), [catalog]);
  const filteredCatalog = useMemo(() => {
    const query = catalogSearch.trim().toLowerCase();
    return activeCatalog.filter((item) => {
      const kindMatches = catalogFilter === 'all' || catalogKind(item) === catalogFilter;
      return kindMatches && (!query || `${item.name} ${item.sku ?? ''} ${item.base_unit ?? ''}`.toLowerCase().includes(query));
    });
  }, [activeCatalog, catalogFilter, catalogSearch]);

  const pushKitchenNotification = (level: 'success' | 'danger', message: string, id: string, error?: unknown) => {
    pushNotification({
      id, level, scope: 'shell', page: 'stock', title: t('documents.title'), message, source: 'kitchen',
      errorCode: level === 'danger' ? (id.endsWith('-load-error') ? 'KITCHEN_READ_FAILED' : 'KITCHEN_OPERATION_FAILED') : undefined,
      supportDetails: error instanceof ApiError && error.correlationId ? { correlation_id: error.correlationId } : undefined,
    });
  };
  const generation = useRef(0);
  const canUseDocuments = canViewKitchenCatalog && canUseStock;
  const isCurrent = (value: number) => generation.current === value;
  const loadCatalog = async (value: number) => {
    if (!canUseDocuments || !isCurrent(value)) return;
    const result = await api.listCatalogItems();
    if (isCurrent(value)) setCatalog(result);
  };
  const loadWarehouses = async (value: number) => {
    if (!canUseDocuments || !isCurrent(value)) return;
    const items = await api.listInventoryWarehouses();
    if (!isCurrent(value)) return;
    setWarehouses(items);
    setDraft((current) => ({ ...current, warehouseId: current.warehouseId || items.find((item) => item.is_default)?.id || items[0]?.id || '' }));
  };
  const loadSuppliers = async (value: number) => {
    if (!canUseDocuments || !allowedTabs.includes('receipt') || !isCurrent(value)) return;
    const result = await api.listInventorySuppliers();
    if (isCurrent(value)) setSuppliers(result.filter((supplier) => supplier.enabled));
  };
  const refresh = async (value = generation.current) => {
    if (!isCurrent(value)) return;
    setSafeError('');
    setLoading(true);
    try {
      if (!canUseDocuments) return;
      await Promise.all([loadCatalog(value), loadWarehouses(value), loadSuppliers(value)]);
      if (isCurrent(value)) acknowledgeNotification('kitchen-documents-load-error');
    } catch (error) {
      if (isCurrent(value)) pushKitchenNotification('danger', localizedError(messages, error), 'kitchen-documents-load-error', error);
    } finally {
      if (isCurrent(value)) setLoading(false);
    }
  };
  useEffect(() => {
    const value = ++generation.current;
    void refresh(value);
    const unsubscribe = subscribeInvalidation(['kitchen', 'menu', 'all'], () => { void refresh(value); });
    return () => { if (generation.current === value) generation.current += 1; unsubscribe(); };
    // Контекст прав и сотрудника меняет key обёртки и создаёт новую рабочую область.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribeInvalidation]);

  const resetDraft = () => setDraft((current) => ({ ...createInitialDocumentDraft(), warehouseId: current.warehouseId }));

  const requestTabChange = (nextTab: StockTab) => {
    if (!allowedTabs.includes(nextTab) || nextTab === stockTab) return;
    if (isDocumentDraftDirty(stockTab, draft)) { setPendingTab(nextTab); return; }
    setValidationError(null);
    setStockTab(nextTab);
  };
  const confirmTabChange = () => {
    if (!pendingTab || !allowedTabs.includes(pendingTab)) return;
    resetDraft();
    setValidationError(null);
    setStockTab(pendingTab);
    setPendingTab(null);
  };

  const addItemToDraft = (itemId: string) => {
    const item = catalog.find((candidate) => candidate.id === itemId);
    if (!item) return;
    setValidationError(null);
    setDraft((current) => (stockTab === 'production' ? selectProductionItem(current, item) : addOrIncrementDraftLine(current, item)));
  };

  const submitStock = () => {
    if (!canUseDocuments || !allowedTabs.includes(stockTab) || !canSubmitCurrentStock) return setSafeError(t('errors.noPermission'));
    const value = generation.current;
    const error = validateDocumentDraft(stockTab, draft);
    if (error) { setValidationError(error); return; }
    setValidationError(null);
    setSafeError('');
    setBusy(true);
    const now = new Date().toISOString();
    const run = async () => {
      if (stockTab === 'receipt') {
        await api.submitKitchenStockReceipt({
          command_id: createCommandId('inventory-receipt'), supplier_counterparty_id: draft.supplierId, supplier_name_snapshot: draft.supplierName, document_number: draft.documentNumber,
          document_date: draft.documentDate, received_at: now, warehouse_id: draft.warehouseId, business_date_local: draft.businessDate,
          currency: currencySettings.code, items: buildDocumentLinePayloads('receipt', draft, currencySettings),
        });
      }
      if (stockTab === 'count') {
        await api.submitKitchenInventoryCount({
          command_id: createCommandId('inventory-count'), counted_at: now, warehouse_id: draft.warehouseId, business_date_local: draft.businessDate,
          items: buildDocumentLinePayloads('count', draft, currencySettings),
        });
      }
      if (stockTab === 'writeoff') {
        await api.submitKitchenWriteOff({
          command_id: createCommandId('inventory-writeoff'), written_off_at: now, warehouse_id: draft.warehouseId, business_date_local: draft.businessDate,
          reason_code: draft.reasonCode, reason: draft.reason, items: buildDocumentLinePayloads('writeoff', draft, currencySettings),
        });
      }
      if (stockTab === 'transfer') {
        await api.submitStockTransfer({
          command_id: createCommandId('inventory-transfer'), warehouse_id: draft.warehouseId, destination_warehouse_id: draft.destinationWarehouseId,
          transferred_at: now, business_date_local: draft.businessDate, items: buildDocumentLinePayloads('transfer', draft, currencySettings),
        });
      }
      if (stockTab === 'production') {
        await api.submitKitchenProduction({
          command_id: createCommandId('inventory-production'), semi_finished_catalog_item_id: draft.productionItemId, quantity: draft.productionQuantity,
          unit_code: draft.productionUnitCode, completed_at: now, business_date_local: draft.businessDate,
        });
      }
      if (isCurrent(value)) await loadCatalog(value);
    };
    void run()
      .then(() => {
        if (!isCurrent(value)) return;
        acknowledgeNotification('kitchen-documents-error');
        pushKitchenNotification('success', t('kitchen.submitted'), 'kitchen-documents-submitted');
        resetDraft();
        setDocumentOpen(false);
      })
      .catch((error) => {
        if (!isCurrent(value)) return;
        const message = localizedError(messages, error);
        if (error instanceof Error && error.message === 'validation') setSafeError(message);
        else pushKitchenNotification('danger', message, 'kitchen-documents-error', error);
      })
      .finally(() => { if (isCurrent(value)) setBusy(false); });
  };

  const stockTabProps = {
    stockTab, allowedTabs, filteredCatalog, draft, catalogSearch, catalogFilter, busy: busy || !canSubmitCurrentStock, warehouses, suppliers, validationError, currencySettings,
    onTabChange: requestTabChange,
    onCatalogSearch: setCatalogSearch,
    onCatalogFilter: setCatalogFilter,
    onAddItem: addItemToDraft,
    onUpdateLine: (localId: string, patch: { quantity?: string; unitCode?: string; unitCostMajor?: string }) => { setValidationError(null); setDraft((current) => updateDraftLine(current, localId, patch)); },
    onRemoveLine: (localId: string) => { setValidationError(null); setDraft((current) => removeDraftLine(current, localId)); },
    onDraftChange: (patch: Partial<DocumentDraftState>) => { setValidationError(null); setDraft((current) => ({ ...current, ...patch })); },
    onSubmit: submitStock,
  };

  if (tiles) {
    const openDocument = (tab: StockTab) => {
      if (!allowedTabs.includes(tab)) return;
      resetDraft();
      setValidationError(null);
      setStockTab(tab);
      setDocumentOpen(true);
    };
    const closeDocument = () => {
      setDocumentOpen(false);
      resetDraft();
      setValidationError(null);
    };
    const current = documentTiles.find((tile) => tile.tab === stockTab)!;
    return (
      <div className="flex min-w-0 min-h-0 flex-1 flex-col overflow-auto bg-[var(--pos-bg)] pos-scrollbar-thin">
        {safeError && <div className="px-4 pt-4"><PosBanner type="danger" message={safeError} /></div>}
        {!canUseDocuments && <div className="px-4 pt-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>}
        {canUseDocuments && (
          <div className="space-y-4 p-4">
            <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
              {documentTiles.filter((tile) => canUsePermission(operatorPermissions, stockPermissionByTab[tile.tab])).map(({ tab, label, icon: Icon }) => (
                <button
                  key={tab}
                  id={`kds-doc-${tab}`}
                  type="button"
                  disabled={loading}
                  onClick={() => openDocument(tab)}
                  className="flex min-h-24 flex-col items-start gap-1 rounded-[var(--pos-radius-panel)] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 text-left hover:bg-[var(--pos-surface-raised)] disabled:opacity-60"
                >
                  <span className="flex items-center gap-2 font-semibold text-[var(--pos-text-primary)]"><Icon className="h-4 w-4" />{t(label)}</span>
                  <span className="text-sm text-[var(--pos-text-muted)]">{t(`kitchen.docTiles.hints.${tab}`)}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-[var(--pos-text-muted)]">{t('kitchen.docTiles.note')}</p>
          </div>
        )}
        <PosDialog
          isOpen={documentOpen}
          onClose={closeDocument}
          title={t('kitchen.docTiles.newTitle', { type: t(current.label) })}
          size="wide"
          busy={busy}
          dirty={isDocumentDraftDirty(stockTab, draft)}
          bodyClassName="p-0"
        >
          <KitchenStockTab {...stockTabProps} showTabs={false} />
        </PosDialog>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 min-h-0 flex-1 flex-col bg-[var(--pos-bg)]">
      <PosSectionHeader title={t('documents.title')} badge={t('documents.subtitle')} actions={(
        <PosButton size="sm" onClick={() => void refresh()} disabled={busy || loading || !canUseDocuments} icon={<RefreshCcw className="h-5 w-5" />}>
          {t('kitchen.refresh')}
        </PosButton>
      )} />
      {safeError && <div className="px-4 pt-4"><PosBanner type="danger" message={safeError} /></div>}
      {!canUseDocuments && <div className="px-4 pt-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>}
      {canUseDocuments && (
        <KitchenStockTab {...stockTabProps} />
      )}
      <PosDialog isOpen={pendingTab !== null} onClose={() => setPendingTab(null)} title={t('documents.discardDraftTitle')} footer={(
        <div className="flex justify-end gap-2">
          <PosButton variant="secondary" onClick={() => setPendingTab(null)}>{t('documents.discardDraftCancel')}</PosButton>
          <PosButton variant="danger" onClick={confirmTabChange}>{t('documents.discardDraftConfirm')}</PosButton>
        </div>
      )}>
        <p className="text-sm text-[var(--pos-text-secondary)]">{t('documents.discardDraftDescription')}</p>
      </PosDialog>
    </div>
  );
}
