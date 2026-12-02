import { useEffect, useRef, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';

import { addSupplierPriceListItems, archiveSupplier, createSupplier, listSupplierPriceListItems, listSuppliers, updateSupplier } from '../procurement';
import { listCatalogItems } from '../catalog';
import { listMeasurementUnits } from '../reference';
import { CatalogItem } from '../catalog';
import { Currency, MeasurementUnit } from '../reference';
import { Supplier, SupplierPriceListItem } from '../procurement';
import { eligibleManualStockItems } from '../inventory';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { useOptionalUserProfile } from '../../shared/profile/UserProfileProvider';
import Button, { IconButton } from '../../shared/ui/Button';
import InfoTip from '../../shared/ui/InfoTip';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import EntityLookup from '../../shared/ui/EntityLookup';
import Field, { fieldControlClass, fieldTextareaClass } from '../../shared/ui/Field';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import Tabs from '../../shared/ui/Tabs';
import Toast, { useToast } from '../../shared/ui/Toast';
import UnitSelect from '../../shared/ui/UnitSelect';
import { unitOptionsFor } from '../../shared/units/unitConversion';
import { currencySettingsForCode, formatMoneyMinor, parseMoneyMajorToMinor } from '../../shared/utils/format';

export type SupplierDraft = {
  name: string;
  legal_name: string;
  tax_id: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  notes: string;
};

const emptyDraft: SupplierDraft = {
  name: '', legal_name: '', tax_id: '', contact_name: '', contact_phone: '', contact_email: '', notes: '',
};

type RouteStatus = 'loading' | 'ready' | 'blocked';

type Props = {
  currencies: Currency[];
};

export default function SuppliersPage({ currencies }: Props) {
  const { t } = useI18n();
  const profile = useOptionalUserProfile();
  const canManage = Boolean(profile?.identity?.organization_manage);
  const { toastMessage, showToast } = useToast();
  const scopeVersion = useRef(0);
  const [status, setStatus] = useState<RouteStatus>('loading');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [units, setUnits] = useState<MeasurementUnit[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<Supplier | 'new' | null>(null);
  const [supplierToArchive, setSupplierToArchive] = useState<Supplier | null>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);
  const [mutating, setMutating] = useState(false);

  const load = async (version: number) => {
    setStatus('loading');
    setError(null);
    try {
      const [nextSuppliers, nextItems, nextUnits] = await Promise.all([
        listSuppliers(),
        listCatalogItems().then(eligibleManualStockItems),
        listMeasurementUnits(true),
      ]);
      if (scopeVersion.current !== version) return;
      setSuppliers(sortSuppliers(nextSuppliers));
      setItems(nextItems);
      setUnits(nextUnits);
      setStatus('ready');
    } catch (nextError) {
      if (scopeVersion.current !== version) return;
      setError(nextError);
      setStatus('blocked');
    }
  };

  useEffect(() => {
    if (!canManage) { setStatus('ready'); return; }
    const version = scopeVersion.current + 1;
    scopeVersion.current = version;
    void load(version);
    // Tenant-level справочник грузится один раз при монтировании — не зависит
    // от выбора ресторана в сайдбаре (POS-172).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage]);

  const save = async (draft: SupplierDraft) => {
    if (mutating) return;
    const version = scopeVersion.current;
    setMutating(true);
    setMutationError(null);
    try {
      const payload = normalizeDraft(draft);
      const saved = dialog === 'new'
        ? await createSupplier(payload)
        : dialog ? await updateSupplier(dialog.id, payload) : null;
      if (!saved || scopeVersion.current !== version) return;
      setSuppliers((current) => sortSuppliers([...current.filter((item) => item.id !== saved.id), saved]));
      showToast(dialog === 'new' ? t('suppliers.toast.created') : t('suppliers.toast.updated'));
      setDialog(null);
    } catch (nextError) {
      if (scopeVersion.current === version) setMutationError(nextError);
    } finally {
      if (scopeVersion.current === version) setMutating(false);
    }
  };

  const archive = async () => {
    if (!supplierToArchive || mutating) return;
    const version = scopeVersion.current;
    setMutating(true);
    setMutationError(null);
    try {
      const saved = await archiveSupplier(supplierToArchive.id);
      if (scopeVersion.current !== version) return;
      setSuppliers((current) => sortSuppliers(current.map((item) => item.id === saved.id ? saved : item)));
      setSupplierToArchive(null);
      setDialog(null);
      showToast(t('suppliers.toast.archived'));
    } catch (nextError) {
      if (scopeVersion.current === version) setMutationError(nextError);
    } finally {
      if (scopeVersion.current === version) setMutating(false);
    }
  };

  if (!canManage) return <EmptyState title={t('inventory.noPermission')} description={t('ringOperations.suppliers.noAccess')} />;

  return (
    <section className="min-w-0 space-y-4">
      {status === 'loading' ? <LoadingSkeleton cards={3} className="grid gap-3 lg:grid-cols-3" /> : null}
      {status === 'blocked' ? (
        <div className="space-y-3">
          <SafeErrorBanner error={error} />
          <EmptyState title={t('suppliers.blockedTitle')} description={t('suppliers.blockedDescription')} />
          <Button onClick={() => void load(scopeVersion.current)}>{t('suppliers.actions.retry')}</Button>
        </div>
      ) : null}
      {status === 'ready' && mutationError && dialog === null ? <SafeErrorBanner error={mutationError} /> : null}
      {status === 'ready' ? (
        <SuppliersDirectory
          suppliers={suppliers}
          onCreate={() => { setMutationError(null); setDialog('new'); }}
          onEdit={(supplier) => { setMutationError(null); setDialog(supplier); }}
        />
      ) : null}

      <SupplierModal
        supplier={dialog}
        open={dialog !== null}
        saving={mutating}
        error={mutationError}
        items={items}
        units={units}
        currencies={currencies}
        onClose={() => { if (!mutating) { setMutationError(null); setDialog(null); } }}
        onSave={save}
        onArchive={(supplier) => setSupplierToArchive(supplier)}
      />
      <ConfirmDialog
        open={supplierToArchive !== null}
        onCancel={() => setSupplierToArchive(null)}
        onConfirm={() => void archive()}
        title={t('suppliers.confirmArchiveTitle')}
        description={t('suppliers.confirmArchiveBody')}
        confirmLabel={t('suppliers.actions.archive')}
        cancelLabel={t('suppliers.actions.cancel')}
        disabled={mutating}
      />
      <Toast message={toastMessage} />
    </section>
  );
}

function SuppliersDirectory({ suppliers, onCreate, onEdit }: { suppliers: Supplier[]; onCreate: () => void; onEdit: (supplier: Supplier) => void }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const filtered = suppliers.filter(supplier => (!status || supplier.status === status) && [supplier.name, supplier.legal_name, supplier.tax_id, supplier.contact_phone, supplier.contact_email].some(value => value.toLowerCase().includes(query.toLowerCase())));
  const columns: DataTableColumn<Supplier>[] = [
    { key: 'name', header: t('suppliers.columns.name'), render: (supplier) => <button type="button" className="ui-link text-left font-medium" onClick={() => onEdit(supplier)}>{supplier.name}</button> },
    { key: 'contact', header: t('suppliers.columns.contact'), render: (supplier) => supplier.contact_phone || supplier.contact_email || '—' },
    { key: 'taxId', header: t('suppliers.columns.taxId'), render: (supplier) => supplier.tax_id ? <span className="font-mono">{supplier.tax_id}</span> : '—' },
    { key: 'status', header: t('suppliers.columns.status'), render: (supplier) => <StatusBadge tone={supplier.status === 'archived' ? 'neutral' : 'success'}>{t(`catalog.statuses.${supplier.status}`)}</StatusBadge> },
    { key: 'actions', header: t('suppliers.columns.actions'), align: 'right', render: (supplier) => <IconButton icon={Pencil} label={t('suppliers.actions.edit').replace('{name}', supplier.name)} onClick={() => onEdit(supplier)} /> },
  ];
  return (
    <section className="space-y-3">
      <div className="ui-toolbar justify-between">
        <div><h2 className="sr-only">{t('suppliers.directoryTitle')}</h2><InfoTip text={t('suppliers.directoryDescription')} /></div>
        <Button variant="primary" icon={Plus} onClick={onCreate}>{t('suppliers.actions.create')}</Button>
      </div>
      <div className="ui-toolbar flex flex-wrap gap-2"><input className={`${fieldControlClass()} max-w-sm`} aria-label={t('ringOperations.suppliers.search')} placeholder={t('ringOperations.suppliers.search')} value={query} onChange={event => setQuery(event.target.value)} /><select className={`${fieldControlClass()} max-w-xs`} aria-label={t('suppliers.columns.status')} value={status} onChange={event => setStatus(event.target.value)}><option value="">{t('inventory.allStatuses')}</option>{['published', 'archived'].map(value => <option key={value} value={value}>{t(`catalog.statuses.${value}`)}</option>)}</select></div>
      {filtered.length === 0 ? <EmptyState title={t('suppliers.emptyTitle')} description={t('suppliers.emptyDescription')} /> : (
        <DataTable columns={columns} rows={filtered} rowKey={(supplier) => supplier.id} emptyLabel={t('suppliers.emptyTitle')} />
      )}
    </section>
  );
}

function SupplierModal({ supplier, open, saving, error, items, units, currencies, onClose, onSave, onArchive }: {
  supplier: Supplier | 'new' | null;
  open: boolean;
  saving: boolean;
  error: unknown;
  items: CatalogItem[];
  units: MeasurementUnit[];
  currencies: Currency[];
  onClose: () => void;
  onSave: (draft: SupplierDraft) => Promise<void>;
  onArchive: (supplier: Supplier) => void;
}) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const isNew = supplier === 'new';
  const [draft, setDraft] = useState<SupplierDraft>(emptyDraft);
  const [tab, setTab] = useState<'card' | 'priceList'>('card');
  useEffect(() => {
    setDraft(supplier && supplier !== 'new' ? toDraft(supplier) : emptyDraft);
    setTab('card');
  }, [supplier]);
  const valid = Boolean(draft.name.trim());
  const dirty = JSON.stringify(normalizeDraft(draft)) !== JSON.stringify(normalizeDraft(supplier && supplier !== 'new' ? toDraft(supplier) : emptyDraft));
  useDraftGuard(open && dirty);
  const close = () => { if (!saving) requestNavigation(onClose); };
  const existing = supplier && supplier !== 'new' ? supplier : null;
  return (
    <Modal width="lg" open={open} onClose={close} title={isNew ? t('suppliers.modal.createTitle') : t('suppliers.modal.editTitle')} closeLabel={t('suppliers.actions.close')} footer={(
      <>
        {existing && existing.status !== 'archived' ? <Button variant="destructive" className="mr-auto" disabled={saving} onClick={() => onArchive(existing)}>{t('suppliers.actions.archive')}</Button> : null}
        <Button disabled={saving} onClick={close}>{t('suppliers.actions.cancel')}</Button>
        {tab === 'card' ? (
          <Button variant="primary" disabled={saving || !valid} onClick={() => void onSave(draft)}>{saving ? t('ui.loading') : t('suppliers.actions.save')}</Button>
        ) : null}
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      {existing ? (
        <Tabs
          tabs={[
            { id: 'card', label: t('suppliers.tabs.card') },
            { id: 'priceList', label: t('suppliers.tabs.priceList') },
          ]}
          activeId={tab}
          onChange={(id) => requestNavigation(() => setTab(id as 'card' | 'priceList'))}
        />
      ) : null}
      {tab === 'card' ? (
        <div className="grid gap-4 pt-4 sm:grid-cols-2">
          <Field label={t('suppliers.form.name')} htmlFor="supplier-name" required>
            <input id="supplier-name" value={draft.name} disabled={saving} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={fieldControlClass()} />
          </Field>
          <Field label={t('suppliers.form.legalName')} htmlFor="supplier-legal-name">
            <input id="supplier-legal-name" value={draft.legal_name} disabled={saving} onChange={(event) => setDraft({ ...draft, legal_name: event.target.value })} className={fieldControlClass()} />
          </Field>
          <Field label={t('suppliers.form.taxId')} htmlFor="supplier-tax-id">
            <input id="supplier-tax-id" value={draft.tax_id} disabled={saving} onChange={(event) => setDraft({ ...draft, tax_id: event.target.value })} className={`${fieldControlClass()} font-mono`} />
          </Field>
          <Field label={t('suppliers.form.contactName')} htmlFor="supplier-contact-name">
            <input id="supplier-contact-name" value={draft.contact_name} disabled={saving} onChange={(event) => setDraft({ ...draft, contact_name: event.target.value })} className={fieldControlClass()} />
          </Field>
          <Field label={t('suppliers.form.contactPhone')} htmlFor="supplier-contact-phone">
            <input id="supplier-contact-phone" value={draft.contact_phone} disabled={saving} onChange={(event) => setDraft({ ...draft, contact_phone: event.target.value })} className={fieldControlClass()} />
          </Field>
          <Field label={t('suppliers.form.contactEmail')} htmlFor="supplier-contact-email">
            <input id="supplier-contact-email" type="email" value={draft.contact_email} disabled={saving} onChange={(event) => setDraft({ ...draft, contact_email: event.target.value })} className={fieldControlClass()} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('suppliers.form.notes')} htmlFor="supplier-notes">
              <textarea id="supplier-notes" value={draft.notes} disabled={saving} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} className={fieldTextareaClass()} />
            </Field>
          </div>
        </div>
      ) : null}
      {tab === 'priceList' && existing ? (
        <SupplierPriceListTab supplier={existing} items={items} units={units} currencies={currencies} />
      ) : null}
    </Modal>
  );
}

function SupplierPriceListTab({ supplier, items, units, currencies }: {
  supplier: Supplier;
  items: CatalogItem[];
  units: MeasurementUnit[];
  currencies: Currency[];
}) {
  const { t } = useI18n();
  const [status, setStatus] = useState<'loading' | 'ready' | 'blocked'>('loading');
  const [history, setHistory] = useState<SupplierPriceListItem[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [catalogItemId, setCatalogItemId] = useState('');
  const [unitCode, setUnitCode] = useState('');
  // Поставщик общий для сети: порядок справочника не определяет валюту закупки.
  const [currencyCode, setCurrencyCode] = useState('');
  const [priceMajor, setPriceMajor] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rowError, setRowError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  // Введённая строка прайс-листа является отдельным несохранённым черновиком.
  useDraftGuard(Boolean(catalogItemId || unitCode || priceMajor.trim()), () => {
    setCatalogItemId('');
    setUnitCode('');
    setPriceMajor('');
    setCurrencyCode('');
  });
  const rowCurrencySettings = currencySettingsForCode(currencyCode, currencies);

  const load = async () => {
    setStatus('loading');
    setError(null);
    try {
      const next = await listSupplierPriceListItems(supplier.id);
      setHistory(next);
      setStatus('ready');
    } catch (nextError) {
      setError(nextError);
      setStatus('blocked');
    }
  };
  useEffect(() => { void load(); }, [supplier.id]);

  const selectedItem = items.find((item) => item.id === catalogItemId) ?? null;

  const submitRow = async () => {
    setRowError('');
    if (!catalogItemId || !unitCode || !effectiveDate) {
      setRowError(t('suppliers.priceList.errors.required'));
      return;
    }
    if (!currencyCode) {
      setRowError(t('suppliers.priceList.errors.currencyRequired'));
      return;
    }
    const minor = parseMoneyMajorToMinor(priceMajor, rowCurrencySettings);
    if (!priceMajor.trim() || minor < 0) {
      setRowError(t('suppliers.priceList.errors.priceInvalid'));
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      const added = await addSupplierPriceListItems(supplier.id, {
        items: [{ catalog_item_id: catalogItemId, unit_code: unitCode, purchase_price_minor: minor, currency_code: currencyCode, effective_date: effectiveDate }],
      });
      setHistory((current) => [...added, ...current]);
      setCatalogItemId('');
      setUnitCode('');
      setPriceMajor('');
    } catch (nextError) {
      setSubmitError(nextError);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<SupplierPriceListItem>[] = [
    { key: 'effectiveDate', header: t('suppliers.priceList.columns.effectiveDate'), render: (row) => <span className="font-mono tabular-nums">{row.effective_date}</span> },
    { key: 'item', header: t('suppliers.priceList.columns.item'), render: (row) => items.find((item) => item.id === row.catalog_item_id)?.name ?? row.catalog_item_id },
    { key: 'unit', header: t('suppliers.priceList.columns.unit'), render: (row) => <span className="font-mono">{row.unit_code}</span> },
    { key: 'price', header: t('suppliers.priceList.columns.price'), align: 'right', render: (row) => formatMoneyMinor(row.purchase_price_minor, currencySettingsForCode(row.currency_code, currencies)) },
    { key: 'currency', header: t('suppliers.priceList.columns.currency'), render: (row) => <span className="font-mono">{row.currency_code}</span> },
  ];

  return (
    <div className="space-y-4 pt-4">
      <div className="grid gap-3 ui-section p-3 sm:grid-cols-2">
        <Field label={t('suppliers.priceList.form.item')} htmlFor="supplier-price-item">
          <EntityLookup
            id="supplier-price-item"
            value={selectedItem}
            items={items}
            getKey={(item) => item.id}
            getTextValue={(item) => item.name}
            getSearchText={(item) => `${item.name} ${item.sku} ${item.id}`}
            onChange={(item) => {
              setCatalogItemId(item?.id ?? '');
              setUnitCode(item ? (item.stock_base_unit_code || item.base_unit) : '');
            }}
            clearable
            clearLabel={t('entityLookup.clear')}
            placeholder={t('suppliers.priceList.form.itemPlaceholder')}
            inputLabel={t('suppliers.priceList.form.item')}
            openLabel={t('entityLookup.open')}
            featuredLabel={t('entityLookup.featured')}
            resultsLabel={t('entityLookup.results')}
            loadingLabel={t('entityLookup.loading')}
            emptyLabel={t('suppliers.priceList.form.itemSearchEmpty')}
            disabled={saving}
          />
        </Field>
        <Field label={t('inventory.unit')} htmlFor="supplier-price-unit">
          <UnitSelect
            id="supplier-price-unit"
            value={unitCode}
            units={unitOptionsFor(units, selectedItem?.stock_base_unit_code || selectedItem?.base_unit || unitCode, unitCode)}
            allowEmpty
            disabled={saving}
            onChange={setUnitCode}
          />
        </Field>
        <Field label={t('suppliers.priceList.form.currency')} htmlFor="supplier-price-currency" required>
          <select id="supplier-price-currency" value={currencyCode} disabled={saving} onChange={(event) => setCurrencyCode(event.target.value)} className={fieldControlClass()}>
            <option value="">{t('suppliers.priceList.form.currencyPlaceholder')}</option>
            {currencies.filter((currency) => currency.active).map((currency) => <option key={currency.alpha_code} value={currency.alpha_code}>{currency.alpha_code}</option>)}
          </select>
        </Field>
        <Field label={t('suppliers.priceList.form.price')} htmlFor="supplier-price-amount">
          <div className="flex h-7 items-center rounded border border-pos-border-strong bg-pos-surface px-3 focus-within:border-pos-accent focus-within:ring-2 focus-within:ring-pos-accent-soft">
            {rowCurrencySettings.symbol ? <span className="mr-1 text-sm text-pos-text-muted">{rowCurrencySettings.symbol}</span> : null}
            <input
              id="supplier-price-amount"
              inputMode="decimal"
              value={priceMajor}
              disabled={saving}
              onChange={(event) => setPriceMajor(event.target.value)}
              className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm tabular-nums text-pos-text-primary outline-none"
            />
          </div>
        </Field>
        <Field label={t('suppliers.priceList.form.effectiveDate')} htmlFor="supplier-price-date">
          <input id="supplier-price-date" type="date" value={effectiveDate} disabled={saving} onChange={(event) => setEffectiveDate(event.target.value)} className={`${fieldControlClass()} tabular-nums`} />
        </Field>
        <div className="flex items-end">
          <Button variant="primary" disabled={saving} onClick={() => void submitRow()}>{saving ? t('ui.loading') : t('suppliers.priceList.form.add')}</Button>
        </div>
        {rowError ? <p className="text-xs text-pos-danger sm:col-span-5">{rowError}</p> : null}
        {submitError ? <div className="sm:col-span-5"><SafeErrorBanner error={submitError} /></div> : null}
      </div>

      <p className="text-xs text-pos-text-muted">{t('suppliers.priceList.immutableHint')}</p>

      {status === 'loading' ? <LoadingSkeleton cards={2} /> : null}
      {status === 'blocked' ? <SafeErrorBanner error={error} /> : null}
      {status === 'ready' ? (
        history.length === 0 ? (
          <EmptyState title={t('suppliers.priceList.emptyTitle')} description={t('suppliers.priceList.emptyDescription')} />
        ) : (
          <DataTable columns={columns} rows={history} rowKey={(row) => row.id} emptyLabel={t('suppliers.priceList.emptyTitle')} />
        )
      ) : null}
    </div>
  );
}

function sortSuppliers(suppliers: Supplier[]) {
  return [...suppliers].sort((left, right) => left.name.localeCompare(right.name));
}

function toDraft(supplier: Supplier): SupplierDraft {
  return {
    name: supplier.name,
    legal_name: supplier.legal_name,
    tax_id: supplier.tax_id,
    contact_name: supplier.contact_name,
    contact_phone: supplier.contact_phone,
    contact_email: supplier.contact_email,
    notes: supplier.notes,
  };
}

function normalizeDraft(draft: SupplierDraft): SupplierDraft {
  return {
    name: draft.name.trim(),
    legal_name: draft.legal_name.trim(),
    tax_id: draft.tax_id.trim(),
    contact_name: draft.contact_name.trim(),
    contact_phone: draft.contact_phone.trim(),
    contact_email: draft.contact_email.trim(),
    notes: draft.notes.trim(),
  };
}
