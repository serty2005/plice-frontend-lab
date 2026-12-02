import { useRequestLifetime } from '../../../shared/hooks/useRequestLifetime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileSearch, Pencil, Plus, RefreshCw, Search, Trash2, Undo2 } from 'lucide-react';

import { approveInventoryDocument, deleteInventoryDocument, getInventoryDocument, listInventoryDocuments, listInventoryLedgerForDocument, listWarehouses, postInventoryDocument, unpostInventoryDocument, type InventoryLifecycleExpectation } from '..';
import { listCatalogItems } from '../../catalog';
import { CatalogItem } from '../../catalog';
import { InventoryDocumentDetail, InventoryDocumentHeader, InventoryLedgerEntry, Warehouse as WarehouseRecord } from '..';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import Badge from '../../../shared/ui/Badge';
import Button, { IconButton } from '../../../shared/ui/Button';
import DataTable, { Pagination, type DataTableColumn } from '../../../shared/ui/DataTable';
import EmptyState from '../../../shared/ui/EmptyState';
import ConfirmDialog from '../../../shared/ui/ConfirmDialog';
import LoadingSkeleton from '../../../shared/ui/LoadingSkeleton';
import EntityLookup from '../../../shared/ui/EntityLookup';
import StatusBadge from '../../../shared/ui/StatusBadge';
import Modal from '../../../shared/ui/Modal';
import Toast, { useToast } from '../../../shared/ui/Toast';
import CreateInventoryDocumentModal from './CreateInventoryDocumentModal';
import EditInventoryDocumentModal from './EditInventoryDocumentModal';
import { isEditableManualDocument } from './inventoryDocumentModel';

type ManualAction = 'approve' | 'post' | 'unpost' | 'delete';
type DetailTab = 'lines' | 'ledger' | 'history';

type Permissions = {
  capture: boolean;
  approve: boolean;
  post: boolean;
  unpost: boolean;
  delete: boolean;
};

type Filters = {
  type: string;
  status: string;
  warehouseId: string;
  search: string;
};

const DOCUMENT_TYPES = ['PURCHASE', 'WASTE', 'INVENTORY_COUNT', 'TRANSFER', 'SALE', 'RETURN', 'PRODUCTION'] as const;
const DOCUMENT_STATUSES = ['unposted', 'posted', 'deleted'] as const;
const PAGE_LIMIT = 50;

export default function InventoryDocumentsWorkspace({
  restaurantId,
  permissions,
}: {
  restaurantId: string;
  permissions: Permissions;
}) {
  const isCurrent = useRequestLifetime(restaurantId);
  const { t, locale } = useI18n();
  const [documents, setDocuments] = useState<InventoryDocumentHeader[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseRecord[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [detail, setDetail] = useState<InventoryDocumentDetail | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<InventoryLedgerEntry[]>([]);
  const [filters, setFilters] = useState<Filters>({ type: '', status: '', warehouseId: '', search: '' });
  const [offset, setOffset] = useState(0);
  const [detailTab, setDetailTab] = useState<DetailTab>('lines');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busyAction, setBusyAction] = useState<ManualAction | ''>('');
  const [errorKey, setErrorKey] = useState('');
  const [confirmation, setConfirmation] = useState<{ action: 'unpost' | 'delete'; documentId: string; expectation: InventoryLifecycleExpectation } | null>(null);
  const lifecyclePending = useRef(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const { toastMessage, showToast } = useToast();
  const listRequestRef = useRef(0);
  const detailRequestRef = useRef(0);

  const activeWarehouses = useMemo(() => warehouses.filter((warehouse) => warehouse.is_active), [warehouses]);
  const warehouseName = useCallback((id: string) => warehouses.find((warehouse) => warehouse.id === id)?.name || shortId(id), [warehouses]);
  const catalogItemName = useCallback((id: string) => catalogItems.find((item) => item.id === id)?.name || id, [catalogItems]);
  const formatDateTime = useCallback((value: string) => {
    if (!value) return t('inventory.documents.emptyValue');
    return new Intl.DateTimeFormat(({ ru: 'ru-RU', en: 'en-US', id: 'id-ID' }[locale]), {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  }, [locale, t]);

  const loadList = useCallback(async () => {
    if (!isCurrent()) return;
    const requestId = listRequestRef.current + 1;
    listRequestRef.current = requestId;
    setLoadingList(true);
    setErrorKey('');
    try {
      const [nextDocuments, nextWarehouses, nextCatalogItems] = await Promise.all([
        listInventoryDocuments(restaurantId, {
          type: filters.type,
          status: filters.status,
          warehouseId: filters.warehouseId,
          limit: PAGE_LIMIT,
          offset,
        }),
        listWarehouses(restaurantId),
        listCatalogItems(restaurantId).catch((): CatalogItem[] => []),
      ]);
      if (!isCurrent()) return;
      if (listRequestRef.current !== requestId) return;
      setDocuments(nextDocuments);
      setWarehouses(nextWarehouses);
      setCatalogItems(nextCatalogItems);
      setDetail((current) => {
        if (!current) return current;
        return nextDocuments.some((document) => document.id === current.header.id) ? current : null;
      });
    } catch {
      if (listRequestRef.current === requestId) setErrorKey('inventory.loadError');
    } finally {
      if (listRequestRef.current === requestId) setLoadingList(false);
    }
  }, [filters.status, filters.type, filters.warehouseId, offset, restaurantId]);

  useEffect(() => {
    setDetail(null);
    setLedgerEntries([]);
    setOffset(0);
    setFilters({ type: '', status: '', warehouseId: '', search: '' });
    setCreateOpen(false);
    setEditOpen(false);
  }, [restaurantId]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openDetail = useCallback(async (documentId: string) => {
    if (!isCurrent()) return;
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;
    setLoadingDetail(true);
    setErrorKey('');
    setDetailTab('lines');
    try {
      const [nextDetail, nextLedgerEntries] = await Promise.all([
        getInventoryDocument(restaurantId, documentId),
        listInventoryLedgerForDocument(restaurantId, documentId),
      ]);
      if (!isCurrent()) return;
      if (detailRequestRef.current !== requestId) return;
      setDetail(nextDetail);
      setLedgerEntries(nextLedgerEntries);
    } catch {
      if (detailRequestRef.current === requestId) setErrorKey('inventory.loadError');
    } finally {
      if (detailRequestRef.current === requestId) setLoadingDetail(false);
    }
  }, [restaurantId]);

  const runLifecycle = useCallback(async (action: ManualAction, snapshot?: { documentId: string; expectation: InventoryLifecycleExpectation }) => {
    if ((!detail && !snapshot) || lifecyclePending.current) return;
    const operation = snapshot ?? { documentId: detail!.header.id, expectation: {
      expected_revision_number: detail!.header.current_revision_number,
      expected_updated_at: detail!.header.updated_at,
    } };
    // Подтверждение использует ревизию показанного документа: позднее изменение
    // сервера остаётся CAS-конфликтом, повтор команды автоматически не выполняется.
    lifecyclePending.current = true;
    setBusyAction(action);
    setErrorKey('');
    try {
      if (action === 'approve') await approveInventoryDocument(restaurantId, operation.documentId, operation.expectation);
      if (action === 'post') await postInventoryDocument(restaurantId, operation.documentId, operation.expectation);
      if (action === 'unpost') await unpostInventoryDocument(restaurantId, operation.documentId, operation.expectation);
      if (action === 'delete') await deleteInventoryDocument(restaurantId, operation.documentId, operation.expectation);
      if (action === 'delete') { setDetail(null); setLedgerEntries([]); }
      else await openDetail(operation.documentId);
      await loadList();
    } catch { setErrorKey('inventory.actionError'); }
    finally { lifecyclePending.current = false; setBusyAction(''); }
  }, [detail, loadList, openDetail, restaurantId]);

  const requestLifecycle = (action: ManualAction) => {
    if (!detail || busyAction) return;
    if (action === 'unpost' || action === 'delete') {
      setConfirmation({ action, documentId: detail.header.id, expectation: {
        expected_revision_number: detail.header.current_revision_number,
        expected_updated_at: detail.header.updated_at,
      } });
    } else { void runLifecycle(action); }
  };

  const updateServerFilter = (patch: Partial<Pick<Filters, 'type' | 'status' | 'warehouseId'>>) => {
    setOffset(0);
    setDetail(null);
    setLedgerEntries([]);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const resetFilters = () => {
    setOffset(0);
    setDetail(null);
    setLedgerEntries([]);
    setFilters({ type: '', status: '', warehouseId: '', search: '' });
  };

  const afterDocumentMutation = useCallback(async (documentId: string, mode: 'create' | 'edit') => {
    if (!isCurrent()) return;
    setCreateOpen(false);
    setEditOpen(false);
    await loadList();
      if (!isCurrent()) return;
    await openDetail(documentId);
      if (!isCurrent()) return;
    showToast(t(mode === 'create' ? 'inventory.documents.form.toastCreated' : 'inventory.documents.form.toastUpdated'));
  }, [loadList, openDetail, showToast, t]);

  const reloadConflictDocument = useCallback(async () => {
    if (!isCurrent()) return;
    if (!detail) return;
    const documentId = detail.header.id;
    setEditOpen(false);
    await openDetail(documentId);
      if (!isCurrent()) return;
  }, [detail, openDetail]);

  const query = filters.search.trim().toLowerCase();
  const filteredDocuments = useMemo(() => {
    if (!query) return documents;
    return documents.filter((document) => {
      return [
        document.id,
        document.external_number,
        document.supplier_name_snapshot,
        document.reason_code,
        document.reason_text,
        document.check_id,
        document.order_id,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [documents, query]);

  const columns = useMemo<DataTableColumn<InventoryDocumentHeader>[]>(() => [
    {
      key: 'occurred_at',
      header: t('inventory.documents.columns.date'),
      render: (document) => (
        <div className="tabular-nums">
          <button type="button" className="ui-link font-medium" onClick={() => void openDetail(document.id)}>{document.business_date_local}</button>
          <div className="text-xs text-pos-text-muted">{formatDateTime(document.occurred_at)}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('inventory.documents.columns.type'),
      render: (document) => (
        <div>
          <div className="font-medium text-pos-text-primary">{t(`inventory.documentTypes.${document.type}`)}</div>
        </div>
      ),
    },
    {
      key: 'context',
      header: t('inventory.documents.columns.context'),
      render: (document) => (
        <div>
          <div className="font-mono text-xs text-pos-text-primary">{documentContext(document)}</div>
          <div className="mt-1 text-xs text-pos-text-muted">{shortId(document.id)}</div>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: t('inventory.documents.columns.warehouse'),
      render: (document) => (
        <span className="text-sm text-pos-text-primary">
          {document.destination_warehouse_id
            ? `${warehouseName(document.warehouse_id)} -> ${warehouseName(document.destination_warehouse_id)}`
            : warehouseName(document.warehouse_id)}
        </span>
      ),
    },
    {
      key: 'origin',
      header: t('inventory.documents.columns.origin'),
      render: (document) => <Badge title={document.origin}>{t(`inventory.origins.${document.origin}`)}</Badge>,
    },
    {
      key: 'approval',
      header: t('inventory.documents.columns.approval'),
      render: (document) => <Badge tone={document.approved_at || document.is_system_approval ? 'success' : 'neutral'}>{approvalLabel(t, document)}</Badge>,
    },
    {
      key: 'status',
      header: t('inventory.documents.columns.status'),
      render: (document) => <StatusBadge tone={documentStatusTone(document.status)}>{t(`inventory.statuses.${document.status}`)}</StatusBadge>,
    },
    {
      key: 'open',
      header: t('inventory.documents.columns.action'),
      align: 'right',
      render: (document) => (
        <IconButton
          icon={FileSearch}
          label={t('inventory.documents.open')}
          onClick={(event) => {
            event.stopPropagation();
            void openDetail(document.id);
          }}
        />
      ),
    },
  ], [formatDateTime, openDetail, t, warehouseName]);

  const hasActiveFilters = Boolean(filters.type || filters.status || filters.warehouseId || filters.search);

  return (
    <div className="space-y-4">
      {errorKey ? (
        <div className="rounded border border-pos-danger/25 bg-pos-danger-soft px-4 py-3 text-sm font-medium text-pos-danger" role="alert">
          {t(errorKey)}
        </div>
      ) : null}

      <section className="ui-section p-3">
        <div className="grid gap-2 lg:grid-cols-[minmax(220px,1fr)_160px_160px_180px_auto]">
          <label className="relative block">
            <span className="sr-only">{t('inventory.documents.filters.search')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pos-text-muted" aria-hidden="true" />
            <input
              className="h-7 w-full rounded border border-pos-border-strong bg-pos-surface pl-9 pr-3 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft"
              value={filters.search}
              placeholder={t('inventory.documents.filters.searchPlaceholder')}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
          </label>
          <select
            className="h-7 rounded border border-pos-border-strong bg-pos-surface px-3 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft"
            value={filters.type}
            aria-label={t('inventory.documents.filters.type')}
            onChange={(event) => updateServerFilter({ type: event.target.value })}
          >
            <option value="">{t('inventory.allTypes')}</option>
            {DOCUMENT_TYPES.map((type) => <option key={type} value={type}>{t(`inventory.documentTypes.${type}`)}</option>)}
          </select>
          <select
            className="h-7 rounded border border-pos-border-strong bg-pos-surface px-3 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft"
            value={filters.status}
            aria-label={t('inventory.documents.filters.status')}
            onChange={(event) => updateServerFilter({ status: event.target.value })}
          >
            <option value="">{t('inventory.allStatuses')}</option>
            {DOCUMENT_STATUSES.map((status) => <option key={status} value={status}>{t(`inventory.statuses.${status}`)}</option>)}
          </select>
          <EntityLookup
            id="inventory-documents-filter-warehouse"
            value={activeWarehouses.find((warehouse) => warehouse.id === filters.warehouseId) ?? null}
            items={activeWarehouses}
            getKey={(warehouse) => warehouse.id}
            getTextValue={(warehouse) => warehouse.name}
            onChange={(warehouse) => updateServerFilter({ warehouseId: warehouse?.id ?? '' })}
            clearable
            clearLabel={t('inventory.documents.filters.allWarehouses')}
            placeholder={t('inventory.documents.filters.allWarehouses')}
            inputLabel={t('inventory.documents.filters.warehouse')}
            openLabel={t('entityLookup.open')}
            featuredLabel={t('entityLookup.featured')}
            resultsLabel={t('entityLookup.results')}
            loadingLabel={t('entityLookup.loading')}
            emptyLabel={t('entityLookup.empty')}
          />
          <div className="flex justify-end gap-2">
            {permissions.capture ? (
              <Button size="sm" variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
                {t('inventory.documents.form.createAction')}
              </Button>
            ) : null}
            {hasActiveFilters ? <Button size="sm" variant="ghost" onClick={resetFilters}>{t('inventory.documents.filters.reset')}</Button> : null}
            <IconButton icon={RefreshCw} label={t('inventory.refresh')} disabled={loadingList} onClick={() => void loadList()} />
          </div>
        </div>
        <p className="mt-2 text-xs text-pos-text-muted">{t('inventory.documents.filters.searchScope')}</p>
      </section>

      <div className="space-y-4">
        <section className="min-w-0">
          {loadingList ? (
            <LoadingSkeleton cards={4} className="grid gap-3" />
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={filteredDocuments}
                rowKey={(document) => document.id}
                emptyLabel={hasActiveFilters ? t('inventory.documents.emptyFiltered') : t('inventory.emptyDocuments')}
                onRowClick={(document) => void openDetail(document.id)}
                isRowSelected={(document) => detail?.header.id === document.id}
              />
              <Pagination
                offset={offset}
                limit={PAGE_LIMIT}
                rowCount={documents.length}
                previousLabel={t('inventory.documents.pagination.previous')}
                nextLabel={t('inventory.documents.pagination.next')}
                rangeLabel={(from, to) => t('inventory.documents.pagination.range')
                  .replace('{from}', String(to > from ? from + 1 : 0))
                  .replace('{to}', String(to))}
                onPrev={() => setOffset((current) => Math.max(0, current - PAGE_LIMIT))}
                onNext={() => setOffset((current) => current + PAGE_LIMIT)}
                disabled={loadingList}
              />
            </>
          )}
        </section>
        {!createOpen && !editOpen ? <DocumentDetailPanel
          detail={detail}
          onClose={() => { setDetail(null); detailRequestRef.current += 1; setLoadingDetail(false); }}
          ledgerEntries={ledgerEntries}
          loading={loadingDetail}
          busyAction={busyAction}
          tab={detailTab}
          permissions={permissions}
          warehouseName={warehouseName}
          catalogItemName={catalogItemName}
          formatDateTime={formatDateTime}
          onTab={setDetailTab}
          onLifecycle={requestLifecycle}
          onEdit={() => setEditOpen(true)}
        /> : null}
      </div>
      <CreateInventoryDocumentModal
        open={createOpen}
        restaurantId={restaurantId}
        onClose={() => setCreateOpen(false)}
        onSuccess={(documentId) => afterDocumentMutation(documentId, 'create')}
      />
      <EditInventoryDocumentModal
        open={editOpen}
        restaurantId={restaurantId}
        detail={detail}
        onClose={() => setEditOpen(false)}
        onSuccess={(documentId) => afterDocumentMutation(documentId, 'edit')}
        onReloadConflict={reloadConflictDocument}
      />
      <ConfirmDialog open={confirmation !== null} disabled={Boolean(busyAction)}
        title={t(confirmation?.action === 'unpost' ? 'inventory.unpost' : 'inventory.delete')}
        description={t(confirmation?.action === 'unpost' ? 'inventory.confirmUnpost' : 'inventory.confirmDelete')}
        confirmLabel={t(confirmation?.action === 'unpost' ? 'inventory.unpost' : 'inventory.delete')}
        cancelLabel={t('inventory.documents.form.cancel')}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => { if (confirmation) { void runLifecycle(confirmation.action, confirmation); setConfirmation(null); } }} />
      <Toast message={toastMessage} />
    </div>
  );
}

function DocumentDetailPanel({
  detail,
  onClose,
  ledgerEntries,
  loading,
  busyAction,
  tab,
  permissions,
  warehouseName,
  catalogItemName,
  formatDateTime,
  onTab,
  onLifecycle,
  onEdit,
}: {
  detail: InventoryDocumentDetail | null;
  onClose: () => void;
  ledgerEntries: InventoryLedgerEntry[];
  loading: boolean;
  busyAction: ManualAction | '';
  tab: DetailTab;
  permissions: Permissions;
  warehouseName: (id: string) => string;
  catalogItemName: (id: string) => string;
  formatDateTime: (value: string) => string;
  onTab: (tab: DetailTab) => void;
  onLifecycle: (action: ManualAction) => void;
  onEdit: () => void;
}) {
  const { t } = useI18n();
  if (loading) return <Modal width="lg" open onClose={onClose} title={t('inventory.documents.noSelectionTitle')} closeLabel={t('inventory.documents.form.closeAria')}><LoadingSkeleton cards={3} /></Modal>;
  if (!detail) return null;

  const header = detail.header;
  const canApprove = header.status === 'unposted' && !header.approved_at && permissions.approve;
  const canPost = header.status === 'unposted' && Boolean(header.approved_at) && permissions.post;
  const canUnpost = header.status === 'posted' && permissions.unpost;
  const canDelete = header.status === 'unposted' && permissions.delete;
  const canEdit = permissions.capture && isEditableManualDocument(detail);

  return (
    <Modal width="lg" open onClose={onClose} title={t(`inventory.documentTypes.${header.type}`)} closeLabel={t('inventory.documents.form.closeAria')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-pos-text-primary">{t(`inventory.documentTypes.${header.type}`)}</h2>
            <StatusBadge tone={documentStatusTone(header.status)}>{t(`inventory.statuses.${header.status}`)}</StatusBadge>
            <Badge tone={header.approved_at || header.is_system_approval ? 'success' : 'neutral'}>{approvalLabel(t, header)}</Badge>
          </div>
          <p className="mt-1 break-all font-mono text-xs text-pos-text-muted">{header.id}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {canEdit ? <Button size="sm" icon={Pencil} disabled={Boolean(busyAction)} onClick={onEdit}>{t('inventory.documents.form.editAction')}</Button> : null}
          {canApprove ? <Button size="sm" icon={CheckCircle2} disabled={Boolean(busyAction)} onClick={() => onLifecycle('approve')}>{t('inventory.approve')}</Button> : null}
          {canPost ? <Button size="sm" icon={CheckCircle2} disabled={Boolean(busyAction)} onClick={() => onLifecycle('post')}>{t('inventory.post')}</Button> : null}
          {canUnpost ? <Button size="sm" variant="destructive" icon={Undo2} disabled={Boolean(busyAction)} onClick={() => onLifecycle('unpost')}>{t('inventory.unpost')}</Button> : null}
          {canDelete ? <Button size="sm" variant="destructive" icon={Trash2} disabled={Boolean(busyAction)} onClick={() => onLifecycle('delete')}>{t('inventory.delete')}</Button> : null}
        </div>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <Trace label={t('inventory.documents.summary.businessDate')} value={header.business_date_local} />
        <Trace label={t('inventory.documents.summary.occurredAt')} value={formatDateTime(header.occurred_at)} />
        <Trace label={t('inventory.warehouse')} value={warehouseName(header.warehouse_id)} />
        {header.destination_warehouse_id ? <Trace label={t('inventory.destinationWarehouse')} value={warehouseName(header.destination_warehouse_id)} /> : null}
        <Trace label={t('inventory.origin')} value={t(`inventory.origins.${header.origin}`)} />
        <Trace label={t('inventory.documents.summary.revision')} value={String(header.current_revision_number)} />
        {header.supplier_name_snapshot ? <Trace label={t('inventory.documents.summary.supplier')} value={header.supplier_name_snapshot} /> : null}
        {header.reason_code ? <Trace label={t('inventory.documents.summary.reason')} value={header.reason_text || header.reason_code} /> : null}
        {header.check_id ? <Trace label={t('inventory.check')} value={header.check_id} /> : null}
      </dl>

      <div className="mt-4 flex flex-wrap gap-1.5 border-b border-pos-border">
        {(['lines', 'ledger', 'history'] as DetailTab[]).map((item) => (
          <button
            key={item}
            type="button"
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${tab === item ? 'border-pos-accent text-pos-accent' : 'border-transparent text-pos-text-secondary hover:text-pos-text-primary'}`}
            onClick={() => onTab(item)}
          >
            {t(`inventory.documents.detailTabs.${item}`)}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {tab === 'lines' ? <LinesTable detail={detail} catalogItemName={catalogItemName} /> : null}
        {tab === 'ledger' ? <LedgerTable entries={ledgerEntries} warehouseName={warehouseName} catalogItemName={catalogItemName} /> : null}
        {tab === 'history' ? <HistoryPanel detail={detail} /> : null}
      </div>

      <details className="mt-4 ui-section p-3">
        <summary className="cursor-pointer text-sm font-semibold text-pos-text-primary">{t('inventory.documents.technical.title')}</summary>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <Trace label={t('inventory.sourceEvent')} value={header.source_event_type || empty(t)} />
          <Trace label="source_event_id" value={header.source_event_id || empty(t)} />
          <Trace label={t('inventory.sourceAggregate')} value={header.source_aggregate_id || empty(t)} />
          <Trace label="active_posting_cycle_id" value={header.active_posting_cycle_id || empty(t)} />
          <Trace label="content_hash" value={header.content_hash || empty(t)} />
          <Trace label="updated_at" value={header.updated_at} />
        </dl>
      </details>
    </Modal>
  );
}

function LinesTable({ detail, catalogItemName }: { detail: InventoryDocumentDetail; catalogItemName: (id: string) => string }) {
  const { t } = useI18n();
  if (detail.lines.length === 0) {
    return <EmptyState title={t('inventory.documents.lines.emptyTitle')} description={t('inventory.documents.lines.emptyDescription')} />;
  }
  return (
    <div className="overflow-x-auto rounded border border-pos-border">
      <table className="ui-table w-full min-w-[560px] text-left">
        <thead className="bg-pos-surface-raised text-xs text-pos-text-muted">
          <tr>
            <th className="px-3 py-2 font-semibold">{t('inventory.documents.lines.number')}</th>
            <th className="px-3 py-2 font-semibold">{t('inventory.documents.lines.item')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('inventory.quantity')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('inventory.documents.lines.cost')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-pos-border">
          {detail.lines.map((line) => (
            <tr key={line.id}>
              <td className="px-3 py-2 font-mono text-xs text-pos-text-muted">{line.line_number}</td>
              <td className="px-3 py-2">
                <div className="text-xs text-pos-text-primary" title={line.catalog_item_id}>{catalogItemName(line.catalog_item_id)}</div>
                {line.line_kind !== 'entered' ? <div className="mt-1 text-xs text-pos-text-muted">{line.line_kind}</div> : null}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">{line.entered_quantity} {line.entered_unit_code}</td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">{line.total_cost_minor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LedgerTable({ entries, warehouseName, catalogItemName }: { entries: InventoryLedgerEntry[]; warehouseName: (id: string) => string; catalogItemName: (id: string) => string }) {
  const { t } = useI18n();
  if (entries.length === 0) {
    return <EmptyState title={t('inventory.documents.ledger.emptyTitle')} description={t('inventory.documents.ledger.emptyDescription')} />;
  }
  return (
    <div className="overflow-x-auto rounded border border-pos-border">
      <table className="ui-table w-full min-w-[660px] text-left">
        <thead className="bg-pos-surface-raised text-xs text-pos-text-muted">
          <tr>
            <th className="px-3 py-2 font-semibold">{t('inventory.warehouse')}</th>
            <th className="px-3 py-2 font-semibold">{t('inventory.documents.lines.item')}</th>
            <th className="px-3 py-2 font-semibold">{t('inventory.documents.ledger.movement')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('inventory.quantity')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('inventory.costingStatus')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-pos-border">
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="px-3 py-2">{warehouseName(entry.warehouse_id)}</td>
              <td className="px-3 py-2 text-xs" title={entry.catalog_item_id}>{catalogItemName(entry.catalog_item_id)}</td>
              <td className="px-3 py-2"><Badge tone={entry.movement_type === 'IN' ? 'success' : 'warning'}>{entry.movement_type}</Badge></td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">{entry.quantity} {entry.unit_code}</td>
              <td className="px-3 py-2 text-right font-mono text-xs">{entry.costing_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoryPanel({ detail }: { detail: InventoryDocumentDetail }) {
  const { t } = useI18n();
  if (detail.posting_cycles.length === 0) {
    return <EmptyState title={t('inventory.documents.history.emptyTitle')} description={t('inventory.documents.history.emptyDescription')} />;
  }
  return (
    <div className="space-y-2">
      {detail.posting_cycles.map((cycle) => (
        <div key={cycle.id} className="ui-section p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-pos-text-primary">{t('inventory.documents.history.cycle').replace('{number}', String(cycle.cycle_number))}</span>
            <span className="font-mono text-xs text-pos-text-muted">{cycle.posted_at}</span>
          </div>
          <div className="mt-2 grid gap-2 text-xs text-pos-text-secondary sm:grid-cols-2">
            <span>{t('inventory.documents.summary.revision')}: {cycle.document_revision_number}</span>
            <span>{t('inventory.documents.history.ledgerRows')}: {cycle.ledger_entry_count}</span>
            <span>{t('inventory.documents.history.actor')}: {cycle.is_system_posting ? t('inventory.documents.history.system') : cycle.posted_by_employee_id || empty(t)}</span>
            <span>{t('inventory.documents.history.reversal')}: {cycle.reversal_of_cycle_id || empty(t)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Trace({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-pos-text-muted">{label}</dt>
      <dd className="mt-1 break-all font-mono text-xs text-pos-text-primary">{value}</dd>
    </div>
  );
}

function approvalLabel(t: (key: string) => string, document: InventoryDocumentHeader) {
  if (document.is_system_approval) return t('inventory.approvals.system');
  if (document.approved_at) return t('inventory.approvals.approved');
  return t('inventory.approvals.none');
}

function documentContext(document: InventoryDocumentHeader) {
  return document.external_number || document.supplier_name_snapshot || document.reason_code || document.check_id || document.order_id || shortId(document.id);
}

function documentStatusTone(status: InventoryDocumentHeader['status']) {
  if (status === 'posted') return 'success';
  if (status === 'deleted') return 'danger';
  return 'warning';
}

function shortId(id: string) {
  return id ? id.slice(0, 8) : '';
}

function empty(t: (key: string) => string) {
  return t('inventory.documents.emptyValue');
}
