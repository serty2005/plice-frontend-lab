import { useState } from 'react';
import { ArrowRight, PackageCheck, Search, X } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import EntityLookup from '../../shared/ui/EntityLookup';
import { PosBanner, PosButton, PosEmptyState, PosSearchInput, PosSelectableTile, PosSegmentedControl, PosTabs, PosTouchInput, POS_SIDE_PANEL_GRID } from '../../shared/ui';
import type { BackendCatalogItem, BackendSupplierRef, BackendWarehouseReference } from '../../shared/api/schemas';
import {
  catalogKind,
  catalogKindLabel,
  catalogKinds,
  documentDraftErrorMessage,
  lineTotalMinorPreview,
  type CatalogKindFilter,
  type DocumentDraftErrorCode,
  type DocumentDraftState,
} from './kitchenHelpers';

export type StockTab = 'receipt' | 'count' | 'writeoff' | 'transfer' | 'production';

export function KitchenStockTab({
  stockTab,
  allowedTabs,
  filteredCatalog,
  draft,
  catalogSearch,
  catalogFilter,
  busy,
  warehouses,
  suppliers,
  validationError,
  currencySettings,
  onTabChange,
  onCatalogSearch,
  onCatalogFilter,
  onAddItem,
  onUpdateLine,
  onRemoveLine,
  onDraftChange,
  onSubmit,
  showTabs = true,
}: {
  stockTab: StockTab;
  allowedTabs: readonly StockTab[];
  filteredCatalog: BackendCatalogItem[];
  draft: DocumentDraftState;
  catalogSearch: string;
  catalogFilter: CatalogKindFilter;
  busy: boolean;
  warehouses: BackendWarehouseReference[];
  suppliers: BackendSupplierRef[];
  validationError: DocumentDraftErrorCode | null;
  currencySettings: CurrencySettings;
  onTabChange: (tab: StockTab) => void;
  onCatalogSearch: (value: string) => void;
  onCatalogFilter: (value: CatalogKindFilter) => void;
  onAddItem: (itemId: string) => void;
  onUpdateLine: (localId: string, patch: { quantity?: string; unitCode?: string; unitCostMajor?: string }) => void;
  onRemoveLine: (localId: string) => void;
  onDraftChange: (patch: Partial<DocumentDraftState>) => void;
  onSubmit: () => void;
  /** false — тип документа выбран плиткой раскладки, переключатель типов скрыт. */
  showTabs?: boolean;
}) {
  const { t } = useI18n();
  const [compactPanel, setCompactPanel] = useState('catalog');
  const tabCatalog = filteredCatalog.filter((item) => (
    stockTab === 'production' ? catalogKind(item) === 'semi_finished' : catalogKind(item) !== 'service'
  ));
  const selectedIds = new Set(stockTab === 'production' ? [draft.productionItemId] : draft.lines.map((line) => line.catalogItemId));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
      {showTabs && <PosTabs
        id="stock-tabs"
        activeId={stockTab}
        onChange={(id) => onTabChange(id as StockTab)}
        items={[
          { id: 'receipt', label: t('kitchen.tabReceipt') },
          { id: 'count', label: t('kitchen.tabCount') },
          { id: 'writeoff', label: t('kitchen.tabWriteOff') },
          { id: 'transfer', label: t('documents.tabTransfer') },
          { id: 'production', label: t('kitchen.tabProduction') },
        ].filter(item => allowedTabs.includes(item.id as StockTab))}
      />}
      <div className="px-3 pt-3 lg:hidden">
        <PosSegmentedControl idPrefix="stock-compact-panel" activeId={compactPanel} onChange={setCompactPanel} items={[
          { id: 'catalog', label: t('documents.catalog') },
          { id: 'document', label: `${t('documents.title')} · ${stockTab === 'production' ? Number(Boolean(draft.productionItemId)) : draft.lines.length}` },
        ]} />
      </div>
      {/* При открытой клавиатуре вкладки прокручиваются вместе с рабочей областью,
          чтобы поля не схлопывались до нулевой высоты. */}
      <div className={`flex-1 min-h-[240px] shrink-0 grid gap-3 p-3 sm:p-4 ${POS_SIDE_PANEL_GRID}`}>
        <div className={`min-h-0 ${compactPanel === 'catalog' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'}`}>
        <CatalogPicker
          filteredItems={tabCatalog}
          selectedIds={selectedIds}
          search={catalogSearch}
          filter={catalogFilter}
          onSearch={onCatalogSearch}
          onFilter={onCatalogFilter}
          onSelect={onAddItem}
        />
        </div>
        <div className={`min-h-0 ${compactPanel === 'document' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'}`}>
        <DocumentPanel
          tab={stockTab}
          draft={draft}
          busy={busy}
          warehouses={warehouses}
          suppliers={suppliers}
          validationError={validationError}
          currencySettings={currencySettings}
          onUpdateLine={onUpdateLine}
          onRemoveLine={onRemoveLine}
          onDraftChange={onDraftChange}
          onSubmit={onSubmit}
        />
        </div>
      </div>
    </div>
  );
}

function CatalogPicker({
  filteredItems,
  selectedIds,
  search,
  filter,
  onSearch,
  onFilter,
  onSelect,
}: {
  filteredItems: BackendCatalogItem[];
  selectedIds: Set<string>;
  search: string;
  filter: CatalogKindFilter;
  onSearch: (value: string) => void;
  onFilter: (value: CatalogKindFilter) => void;
  onSelect: (value: string) => void;
}) {
  const { t, messages } = useI18n();
  return (
    <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] flex-1 min-h-0 overflow-auto pos-scrollbar-thin">
      <div className="p-3 border-b border-[var(--pos-border)] grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
        <PosSearchInput
          id="kitchen-catalog-search-input"
          value={search}
          onChange={onSearch}
          placeholder={t('kitchen.searchCatalog')}
          clearLabel={t('common.clearSearch')}
        />
        <select
          className="h-12 rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]"
          value={filter}
          onChange={(event) => onFilter(event.target.value as CatalogKindFilter)}
        >
          {catalogKinds.map((kind) => (
            <option key={kind} value={kind}>{kind === 'all' ? t('kitchen.allKinds') : catalogKindLabel(messages, kind)}</option>
          ))}
        </select>
      </div>
      <div className="divide-y divide-[var(--pos-border)]">
        {filteredItems.length === 0 ? (
          <PosEmptyState title={t('kitchen.noCatalogItems')} description={t('kitchen.searchCatalog')} icon={<Search className="w-9 h-9" />} />
        ) : filteredItems.map((item) => {
          const active = selectedIds.has(item.id);
          return (
            <PosSelectableTile
              key={item.id}
              active={active}
              title={item.name}
              subtitle={`${catalogKindLabel(messages, catalogKind(item))} · ${item.base_unit || t('common.none')}${item.sku ? ` · ${item.sku}` : ''}`}
              className="w-full p-3"
              onClick={() => onSelect(item.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function DocumentPanel({
  tab,
  draft,
  busy,
  warehouses,
  suppliers,
  validationError,
  currencySettings,
  onUpdateLine,
  onRemoveLine,
  onDraftChange,
  onSubmit,
}: {
  tab: StockTab;
  draft: DocumentDraftState;
  busy: boolean;
  warehouses: BackendWarehouseReference[];
  suppliers: BackendSupplierRef[];
  validationError: DocumentDraftErrorCode | null;
  currencySettings: CurrencySettings;
  onUpdateLine: (localId: string, patch: { quantity?: string; unitCode?: string; unitCostMajor?: string }) => void;
  onRemoveLine: (localId: string) => void;
  onDraftChange: (patch: Partial<DocumentDraftState>) => void;
  onSubmit: () => void;
}) {
  const { t, messages } = useI18n();
  const submitLabel = {
    receipt: t('kitchen.captureReceipt'),
    count: t('kitchen.captureCount'),
    writeoff: t('kitchen.captureWriteOff'),
    transfer: t('documents.captureTransfer'),
    production: t('kitchen.completeProduction'),
  }[tab];
  const isLinesTab = tab !== 'production';
  const canSubmit = isLinesTab ? draft.lines.length > 0 : Boolean(draft.productionItemId);

  return (
    <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] flex-1 min-h-0 overflow-auto pos-scrollbar-thin">
      <div>
      <div className="p-4 border-b border-[var(--pos-border)] space-y-3">
        {tab === 'transfer' ? (
          <div className="grid gap-2">
            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center">
              <WarehouseLookup id="stock-warehouse" label={t('documents.sourceWarehouse')} value={draft.warehouseId} warehouses={warehouses} onChange={(value) => onDraftChange({ warehouseId: value })} />
              <ArrowRight className="hidden md:block w-4 h-4 text-[var(--pos-text-muted)]" />
              <WarehouseLookup id="stock-destination-warehouse" label={t('documents.destinationWarehouse')} value={draft.destinationWarehouseId} warehouses={warehouses.filter((warehouse) => warehouse.id !== draft.warehouseId)} onChange={(value) => onDraftChange({ destinationWarehouseId: value })} />
            </div>
          </div>
        ) : (
          <WarehouseLookup id="stock-warehouse" label={t('documents.warehouse')} value={draft.warehouseId} warehouses={warehouses} onChange={(value) => onDraftChange({ warehouseId: value })} />
        )}
        <LabeledField id="stock-business-date" label={t('kitchen.businessDate')}>
          <input id="stock-business-date" type="date" className={inputClassName} value={draft.businessDate} onChange={(event) => onDraftChange({ businessDate: event.target.value })} />
        </LabeledField>
        {tab === 'receipt' && (
          <>
            <SupplierLookup id="stock-supplier" label={t('kitchen.supplierName')} value={draft.supplierId} suppliers={suppliers} onChange={(supplier) => onDraftChange({ supplierId: supplier?.id ?? '', supplierName: supplier?.name ?? '' })} />
            <div className="grid gap-2 md:grid-cols-2">
              <LabeledField id="stock-document-number" label={t('kitchen.documentNumber')}>
                <PosTouchInput id="stock-document-number" keyboardKind="text" label={t('kitchen.documentNumber')} className={inputClassName} value={draft.documentNumber} onChange={(value) => onDraftChange({ documentNumber: value })} />
              </LabeledField>
              <LabeledField id="stock-document-date" label={t('kitchen.documentDate')}>
                <input id="stock-document-date" type="date" className={inputClassName} value={draft.documentDate} onChange={(event) => onDraftChange({ documentDate: event.target.value })} />
              </LabeledField>
            </div>
          </>
        )}
        {tab === 'writeoff' && (
          <div className="grid gap-2 md:grid-cols-2">
            <LabeledField id="stock-reason-code" label={t('kitchen.writeOffReasonCode')}>
              <PosTouchInput id="stock-reason-code" keyboardKind="text" label={t('kitchen.writeOffReasonCode')} className={inputClassName} value={draft.reasonCode} onChange={(value) => onDraftChange({ reasonCode: value })} />
            </LabeledField>
            <LabeledField id="stock-reason" label={t('kitchen.writeOffReason')}>
              <PosTouchInput id="stock-reason" keyboardKind="text" label={t('kitchen.writeOffReason')} className={inputClassName} value={draft.reason} onChange={(value) => onDraftChange({ reason: value })} />
            </LabeledField>
          </div>
        )}
      </div>

      <div>
        {tab === 'production' ? (
          <ProductionBody draft={draft} onDraftChange={onDraftChange} />
        ) : draft.lines.length === 0 ? (
          <p className="p-4 font-sans text-xs text-[var(--pos-text-muted)]">{t('documents.addLineHint')}</p>
        ) : (
          <div className="divide-y divide-[var(--pos-border)]">
            {draft.lines.map((line) => (
              <div key={line.localId} className="p-3">
                <div className="grid gap-2 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_48px] items-end">
                  <span className="col-span-3 min-w-0 break-words font-sans text-base font-semibold text-[var(--pos-text-primary)]">{line.name}</span>
                  <LabeledField id={`line-qty-${line.localId}`} label={tab === 'count' ? t('kitchen.countedQuantity') : t('kitchen.quantity')}><PosTouchInput id={`line-qty-${line.localId}`} keyboardKind="currency" label={tab === 'count' ? t('kitchen.countedQuantity') : t('kitchen.quantity')} className={`${inputClassName} h-12 text-right`} value={line.quantity} onChange={(value) => onUpdateLine(line.localId, { quantity: value })} /></LabeledField>
                  <LabeledField id={`line-unit-${line.localId}`} label={t('kitchen.unit')}><PosTouchInput id={`line-unit-${line.localId}`} keyboardKind="text" label={t('kitchen.unit')} className={`${inputClassName} h-12`} value={line.unitCode} onChange={(value) => onUpdateLine(line.localId, { unitCode: value })} /></LabeledField>
                  <button type="button" aria-label={t('documents.removeLine')} title={t('documents.removeLine')} onClick={() => onRemoveLine(line.localId)} className="grid h-12 w-12 place-items-center border border-[var(--pos-border)] text-[var(--pos-status-danger)] hover:bg-[var(--pos-surface-raised)]">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {tab === 'receipt' && (
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    <LabeledField id={`line-cost-${line.localId}`} label={t('kitchen.unitCost')}><PosTouchInput id={`line-cost-${line.localId}`} keyboardKind="currency" label={t('kitchen.unitCost')} className={`${inputClassName} h-12`} value={line.unitCostMajor} onChange={(value) => onUpdateLine(line.localId, { unitCostMajor: value })} /></LabeledField>
                    <div className="flex items-center justify-end font-sans tabular-nums text-xs text-[var(--pos-text-secondary)]">
                      {t('kitchen.lineTotal')}: {formatMoneyMinor(lineTotalMinorPreview(line, currencySettings), currencySettings)}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      </div>
      <div className="shrink-0 p-4 border-t border-[var(--pos-border)] space-y-3">
        {isLinesTab && (
          <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">
            {t('documents.linesCountLabel')}: {draft.lines.length}
          </div>
        )}
        {validationError && <PosBanner type="warning" message={documentDraftErrorMessage(messages, validationError)} />}
        <PosButton fullWidth variant="primary" disabled={busy || !canSubmit} icon={<PackageCheck className="w-4 h-4" />} onClick={onSubmit}>
          {submitLabel}
        </PosButton>
      </div>
    </div>
  );
}

function ProductionBody({
  draft,
  onDraftChange,
}: {
  draft: DocumentDraftState;
  onDraftChange: (patch: Partial<DocumentDraftState>) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="p-4 space-y-3">
      <div className="rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-3">
        <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{t('kitchen.selectedItem')}</div>
        <div className="mt-1 font-sans text-sm font-semibold text-[var(--pos-text-primary)]">{draft.productionItemName || t('kitchen.selectCatalogItem')}</div>
      </div>
      <LabeledField id="production-quantity" label={t('kitchen.quantity')}>
        <PosTouchInput id="production-quantity" keyboardKind="currency" label={t('kitchen.quantity')} className={inputClassName} value={draft.productionQuantity} onChange={(value) => onDraftChange({ productionQuantity: value })} />
      </LabeledField>
      <LabeledField id="production-unit" label={t('kitchen.unit')}>
        <PosTouchInput id="production-unit" keyboardKind="text" label={t('kitchen.unit')} className={inputClassName} value={draft.productionUnitCode} onChange={(value) => onDraftChange({ productionUnitCode: value })} />
      </LabeledField>
    </div>
  );
}

function WarehouseLookup({
  id,
  label,
  value,
  warehouses,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  warehouses: BackendWarehouseReference[];
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const selected = warehouses.find((warehouse) => warehouse.id === value) ?? null;
  return (
    <div>
      <span className="mb-1 block font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{label}</span>
      <EntityLookup
        id={id}
        value={selected}
        items={warehouses}
        getKey={(warehouse) => warehouse.id}
        getTextValue={(warehouse) => warehouse.name}
        onChange={(warehouse) => onChange(warehouse?.id ?? '')}
        placeholder={t('documents.selectWarehouse')}
        inputLabel={label}
        openLabel={t('entityLookup.open')}
        clearLabel={t('entityLookup.clear')}
        featuredLabel={t('entityLookup.featured')}
        resultsLabel={t('entityLookup.results')}
        loadingLabel={t('entityLookup.loading')}
        emptyLabel={t('documents.noWarehouses')}
        clearable
      />
    </div>
  );
}

function SupplierLookup({
  id,
  label,
  value,
  suppliers,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  suppliers: BackendSupplierRef[];
  onChange: (supplier: BackendSupplierRef | null) => void;
}) {
  const { t } = useI18n();
  const selected = suppliers.find((supplier) => supplier.id === value) ?? null;
  return (
    <div>
      <span className="mb-1 block font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{label}</span>
      <EntityLookup
        id={id}
        value={selected}
        items={suppliers}
        getKey={(supplier) => supplier.id}
        getTextValue={(supplier) => supplier.name}
        onChange={onChange}
        placeholder={t('documents.selectSupplier')}
        inputLabel={label}
        openLabel={t('entityLookup.open')}
        clearLabel={t('entityLookup.clear')}
        featuredLabel={t('entityLookup.featured')}
        resultsLabel={t('entityLookup.results')}
        loadingLabel={t('entityLookup.loading')}
        emptyLabel={t('documents.noSuppliers')}
        clearable
      />
    </div>
  );
}

function LabeledField({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{label}</span>
      {children}
    </label>
  );
}

const inputClassName = 'h-12 w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';
