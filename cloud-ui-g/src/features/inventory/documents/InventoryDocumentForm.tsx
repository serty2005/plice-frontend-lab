import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';

import { createInventoryDocument, listWarehouses, updateInventoryDocument } from '..';
import { createSupplier, listSuppliers } from '../../procurement';
import { getRestaurant } from '../../organization';
import { issueNumerator, listCurrencies, listMeasurementUnits } from '../../reference';
import { listCatalogItems } from '../../catalog';
import { CatalogItem } from '../../catalog';
import { Currency, MeasurementUnit } from '../../reference';
import { InventoryDocumentDetail, Warehouse } from '..';
import { Supplier } from '../../procurement';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../../shared/navigation/DraftGuard';
import Badge from '../../../shared/ui/Badge';
import Button, { IconButton } from '../../../shared/ui/Button';
import ConfirmDialog from '../../../shared/ui/ConfirmDialog';
import EmptyState from '../../../shared/ui/EmptyState';
import EntityLookup from '../../../shared/ui/EntityLookup';
import Field, { fieldControlClass, fieldTextareaClass } from '../../../shared/ui/Field';
import LoadingSkeleton from '../../../shared/ui/LoadingSkeleton';
import Modal from '../../../shared/ui/Modal';
import InventoryDocumentLinesEditor from './InventoryDocumentLinesEditor';
import {
  buildCreateInventoryDocumentPayload,
  buildUpdateInventoryDocumentPayload,
  createInventoryDocumentDraft,
  currencyDisplayLabel,
  editInventoryDocumentDraft,
  eligibleManualStockItems,
  hasInventoryDocumentDraftErrors,
  numeratorTargetTypeForDocumentType,
  validateInventoryDocumentDraft,
  type InventoryDocumentDraft,
  type InventoryDocumentDraftErrors,
  type ManualDocumentType,
} from './inventoryDocumentModel';

type Props = {
  open: boolean;
  mode: 'create' | 'edit';
  restaurantId: string;
  type: ManualDocumentType;
  detail?: InventoryDocumentDetail;
  onClose: () => void;
  onBack?: () => void;
  onSuccess: (documentId: string) => void | Promise<void>;
  onReloadConflict?: () => void | Promise<void>;
};

const emptyErrors: InventoryDocumentDraftErrors = { lineErrors: [] };

export default function InventoryDocumentForm({
  open,
  mode,
  restaurantId,
  type,
  detail,
  onClose,
  onBack,
  onSuccess,
  onReloadConflict,
}: Props) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [units, setUnits] = useState<MeasurementUnit[]>([]);
  const [savedDraft, setSavedDraft] = useState<InventoryDocumentDraft | null>(null);
  const [draft, setDraft] = useState<InventoryDocumentDraft | null>(null);
  const [errors, setErrors] = useState<InventoryDocumentDraftErrors>(emptyErrors);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [submitError, setSubmitError] = useState<'conflict' | 'generic' | ''>('');
  const [confirmApprovalReset, setConfirmApprovalReset] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [numberGenerating, setNumberGenerating] = useState(false);
  const [numberGenerationError, setNumberGenerationError] = useState(false);
  const requestRef = useRef(0);
  const numberIssuedRef = useRef(false);

  const loadData = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setLoadError(false);
    setSubmitError('');
    try {
      const [nextWarehouses, nextItems, nextSuppliers, nextCurrencies, nextUnits, restaurantCurrency] = await Promise.all([
        listWarehouses(restaurantId),
        listCatalogItems(restaurantId),
        type === 'PURCHASE' ? listSuppliers() : Promise.resolve([]),
        type === 'PURCHASE' ? listCurrencies(true) : Promise.resolve([]),
        listMeasurementUnits(true),
        // Валюта документа всегда ресторанная и не выбирается в UI (POS-165):
        // для create читаем текущую валюту ресторана, для edit используем
        // immutable снимок уже сохраненного документа (ниже, из detail).
        type === 'PURCHASE' && mode === 'create'
          ? getRestaurant(restaurantId).then((restaurant) => restaurant.currency)
          : Promise.resolve(''),
      ]);
      if (requestRef.current !== requestId) return;
      const activeWarehouses = nextWarehouses.filter((warehouse) => warehouse.is_active);
      const activeCurrencies = nextCurrencies.filter((currency) => currency.active);
      setWarehouses(activeWarehouses);
      setItems(eligibleManualStockItems(nextItems));
      setSuppliers(nextSuppliers.filter((supplier) => supplier.status !== 'archived'));
      setCurrencies(activeCurrencies);
      setUnits(nextUnits);
      const nextDraft = mode === 'edit' && detail
        ? editInventoryDocumentDraft(detail, activeCurrencies)
        : createInventoryDocumentDraft(activeWarehouses, restaurantCurrency);
      setDraft(nextDraft);
      setSavedDraft(nextDraft);
      setErrors(emptyErrors);
    } catch {
      if (requestRef.current === requestId) setLoadError(true);
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [detail, mode, restaurantId, type]);

  useEffect(() => {
    if (!open) return;
    void loadData();
    return () => {
      requestRef.current += 1;
    };
  }, [loadData, loadVersion, open]);

  useEffect(() => {
    if (!open) numberIssuedRef.current = false;
  }, [open]);

  // Внешний номер выдается нумератором один раз при первом открытии формы
  // создания: IssueNextNumerator необратимо расходует счетчик, поэтому
  // повторный вызов возможен только по явному нажатию "Сгенерировать заново".
  const generateNumber = useCallback(async () => {
    setNumberGenerating(true);
    setNumberGenerationError(false);
    try {
      const code = await issueNumerator(numeratorTargetTypeForDocumentType(type), restaurantId);
      setDraft((current) => (current ? { ...current, externalNumber: code } : current));
      setSavedDraft((current) => current ? { ...current, externalNumber: code } : current);
    } catch {
      setNumberGenerationError(true);
    } finally {
      setNumberGenerating(false);
    }
  }, [restaurantId, type]);

  useEffect(() => {
    if (mode !== 'create' || !draft || numberIssuedRef.current) return;
    numberIssuedRef.current = true;
    void generateNumber();
    // draft намеренно не в зависимостях: генерация должна сработать один раз
    // после первого появления черновика, а не при каждом updateDraft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, Boolean(draft), generateNumber]);

  const destinationWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.id !== draft?.warehouseId),
    [draft?.warehouseId, warehouses],
  );
  const hasApproval = Boolean(detail?.header.approved_at || detail?.header.approved_revision_number);

  const updateDraft = (patch: Partial<InventoryDocumentDraft>) => {
    setDraft((current) => current ? { ...current, ...patch } : current);
    setSubmitError('');
  };

  const requestSubmit = () => {
    if (!draft || submitting) return;
    const nextErrors = validateInventoryDocumentDraft(type, draft, currencies);
    setErrors(nextErrors);
    if (hasInventoryDocumentDraftErrors(nextErrors)) return;
    if (mode === 'edit' && hasApproval) {
      setConfirmApprovalReset(true);
      return;
    }
    void submit();
  };

  const submit = async () => {
    if (!draft || submitting) return;
    setConfirmApprovalReset(false);
    setSubmitting(true);
    setSubmitError('');
    try {
      if (mode === 'create') {
        const created = await createInventoryDocument(buildCreateInventoryDocumentPayload(restaurantId, type, draft, currencies));
        void onSuccess(created.id);
      } else if (detail) {
        const updated = await updateInventoryDocument(
          restaurantId,
          detail.header.id,
          buildUpdateInventoryDocumentPayload(detail, draft, currencies),
        );
        void onSuccess(updated.header.id);
      }
    } catch (error) {
      const safe = typeof error === 'object' && error !== null
        ? error as { status?: unknown; category?: unknown; code?: unknown; messageKey?: unknown }
        : {};
      const conflict = safe.status === 409
        || safe.category === 'conflict'
        || safe.messageKey === 'errors.conflict'
        || (typeof safe.code === 'string' && safe.code.includes('CONFLICT'));
      setSubmitError(conflict ? 'conflict' : 'generic');
    } finally {
      setSubmitting(false);
    }
  };

  const dirty = Boolean(open && draft && JSON.stringify(draft) !== JSON.stringify(savedDraft));
  useDraftGuard(dirty, () => setSavedDraft(draft));
  const close = () => {
    if (!submitting) requestNavigation(onClose);
  };

  return (
    <>
      <Modal
      width="lg"
        open={open}
        onClose={close}
        title={t(mode === 'create' ? 'inventory.documents.form.createTitle' : 'inventory.documents.form.editTitle')}
        closeLabel={t('inventory.documents.form.closeAria')}
        footer={(
          <div className="flex w-full flex-wrap justify-end gap-2.5">
            {submitError === 'conflict' && onReloadConflict ? (
              <Button
                icon={RefreshCw}
                className="mr-auto"
                disabled={submitting}
                onClick={() => requestNavigation(() => { void onReloadConflict(); })}
              >
                {t('inventory.documents.form.reloadDocument')}
              </Button>
            ) : null}
            <Button disabled={submitting} onClick={close}>{t('inventory.documents.form.cancel')}</Button>
            <Button variant="primary" disabled={submitting || loading || !draft} onClick={requestSubmit}>
              {submitting
                ? t('inventory.documents.form.saving')
                : t(mode === 'create' ? 'inventory.documents.form.createSubmit' : 'inventory.documents.form.editSubmit')}
            </Button>
          </div>
        )}
      >
        {mode === 'create' && onBack ? (
          <div>
            <Button icon={ArrowLeft} size="sm" variant="ghost" disabled={submitting} onClick={() => onBack && requestNavigation(onBack)}>
              {t('inventory.documents.form.chooseAnotherType')}
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-b border-pos-border pb-3">
          <Badge>{t(`inventory.documentTypes.${type}`)}</Badge>
          <span className="font-mono text-xs text-pos-text-muted">{type}</span>
          {mode === 'edit' && detail ? (
            <>
              <Badge>{t(`inventory.origins.${detail.header.origin}`)}</Badge>
              <span className="text-xs text-pos-text-muted">
                {t('inventory.documents.summary.revision')}: {detail.header.current_revision_number}
              </span>
            </>
          ) : null}
        </div>

        {loadError ? (
          <div className="space-y-3" role="alert">
            <p className="rounded border border-pos-danger/25 bg-pos-danger-soft px-4 py-3 text-sm font-medium text-pos-danger">
              {t('inventory.documents.form.loadError')}
            </p>
            <Button icon={RefreshCw} onClick={() => setLoadVersion((current) => current + 1)}>
              {t('inventory.documents.form.retryLoad')}
            </Button>
          </div>
        ) : null}
        {loading ? <LoadingSkeleton cards={4} className="grid gap-3" /> : null}

        {!loading && !loadError && draft ? (
          <div className="min-w-0 space-y-4">
            {submitError ? (
              <div className="rounded border border-pos-danger/25 bg-pos-danger-soft px-4 py-3 text-sm font-medium text-pos-danger" role="alert">
                {t(submitError === 'conflict'
                  ? 'inventory.documents.form.conflictError'
                  : 'inventory.documents.form.submitError')}
              </div>
            ) : null}

            {warehouses.length === 0 ? (
              <EmptyState
                title={t('inventory.documents.form.noActiveWarehouses')}
                description={t('inventory.documents.form.noActiveWarehousesHint')}
              />
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={type === 'TRANSFER' ? t('inventory.documents.form.sourceWarehouse') : t('inventory.warehouse')}
                htmlFor="inventory-document-warehouse"
                required
                error={errors.warehouse ? t('inventory.documents.form.errors.warehouseRequired') : undefined}
              >
                <select
                  id="inventory-document-warehouse"
                  value={draft.warehouseId}
                  className={fieldControlClass(Boolean(errors.warehouse))}
                  onChange={(event) => updateDraft({
                    warehouseId: event.target.value,
                    destinationWarehouseId: event.target.value === draft.destinationWarehouseId ? '' : draft.destinationWarehouseId,
                  })}
                >
                  <option value="">{t('inventory.selectWarehouse')}</option>
                  {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}
                </select>
              </Field>

              {type === 'TRANSFER' ? (
                <Field
                  label={t('inventory.destinationWarehouse')}
                  htmlFor="inventory-document-destination"
                  required
                  error={errors.destinationWarehouse
                    ? t(errors.destinationWarehouse === 'different'
                      ? 'inventory.documents.form.errors.warehousesDifferent'
                      : 'inventory.documents.form.errors.destinationRequired')
                    : undefined}
                >
                  <select
                    id="inventory-document-destination"
                    value={draft.destinationWarehouseId}
                    className={fieldControlClass(Boolean(errors.destinationWarehouse))}
                    onChange={(event) => updateDraft({ destinationWarehouseId: event.target.value })}
                  >
                    <option value="">{t('inventory.documents.form.selectDestination')}</option>
                    {destinationWarehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}
                  </select>
                </Field>
              ) : null}

              <Field
                label={t('inventory.documents.summary.businessDate')}
                htmlFor="inventory-document-business-date"
                required
                error={errors.businessDate ? t('inventory.documents.form.errors.businessDateRequired') : undefined}
              >
                <input
                  id="inventory-document-business-date"
                  type="date"
                  value={draft.businessDateLocal}
                  className={`${fieldControlClass(Boolean(errors.businessDate))} tabular-nums`}
                  onChange={(event) => updateDraft({ businessDateLocal: event.target.value })}
                />
              </Field>

              <Field
                label={t('inventory.documents.form.externalNumber')}
                htmlFor="inventory-document-external-number"
                error={mode === 'create' && numberGenerationError ? t('inventory.documents.form.externalNumberGenerationError') : undefined}
                hint={mode === 'create' && !numberGenerationError ? t('inventory.documents.form.externalNumberGeneratedHint') : undefined}
              >
                <div className="flex items-center gap-2">
                  <input
                    id="inventory-document-external-number"
                    disabled={mode === 'create' && numberGenerating}
                    value={mode === 'create' && numberGenerating ? '' : draft.externalNumber}
                    placeholder={mode === 'create' && numberGenerating ? t('inventory.documents.form.externalNumberGenerating') : undefined}
                    className={`${fieldControlClass()} font-mono`}
                    onChange={(event) => updateDraft({ externalNumber: event.target.value })}
                  />
                  {mode === 'create' ? (
                    <IconButton
                      icon={RefreshCw}
                      label={t('inventory.documents.form.externalNumberRegenerate')}
                      disabled={numberGenerating}
                      onClick={() => void generateNumber()}
                    />
                  ) : null}
                </div>
              </Field>

              {type === 'PURCHASE' ? (
                <>
                  <Field
                    label={t('inventory.documents.form.supplierName')}
                    htmlFor="inventory-document-supplier"
                    required
                    error={errors.supplier ? t('inventory.documents.form.errors.supplierRequired') : undefined}
                  >
                    <EntityLookup
                      id="inventory-document-supplier"
                      value={suppliers.find((supplier) => supplier.id === draft.supplierId) ?? null}
                      items={suppliers}
                      getKey={(supplier) => supplier.id}
                      getTextValue={(supplier) => supplier.name}
                      getSearchText={(supplier) => `${supplier.name} ${supplier.tax_id} ${supplier.contact_phone}`}
                      onChange={(supplier) => updateDraft({
                        supplierId: supplier?.id ?? '',
                        supplierNameSnapshot: supplier?.name ?? '',
                      })}
                      onCreate={async (query) => {
                        const name = query.trim();
                        if (!name) return null;
                        const created = await createSupplier({ name });
                        setSuppliers((current) => [...current, created]);
                        return created;
                      }}
                      clearable
                      clearLabel={t('entityLookup.clear')}
                      invalid={Boolean(errors.supplier)}
                      placeholder={t('inventory.documents.form.supplierPlaceholder')}
                      inputLabel={t('inventory.documents.form.supplierName')}
                      openLabel={t('entityLookup.open')}
                      createLabel={t('inventory.documents.form.supplierCreate')}
                      featuredLabel={t('entityLookup.featured')}
                      resultsLabel={t('entityLookup.results')}
                      loadingLabel={t('entityLookup.loading')}
                      emptyLabel={t('inventory.documents.form.supplierSearchEmpty')}
                    />
                  </Field>
                  <Field label={t('inventory.documents.form.externalDate')} htmlFor="inventory-document-external-date">
                    <input
                      id="inventory-document-external-date"
                      type="date"
                      value={draft.externalDate}
                      className={`${fieldControlClass()} tabular-nums`}
                      onChange={(event) => updateDraft({ externalDate: event.target.value })}
                    />
                  </Field>
                  <Field
                    label={t('inventory.documents.form.currency')}
                    htmlFor="inventory-document-currency"
                    hint={t('inventory.documents.form.currencyRestaurantHint')}
                  >
                    <input
                      id="inventory-document-currency"
                      value={currencyDisplayLabel(draft.currencyCode, currencies)}
                      readOnly
                      disabled
                      className={fieldControlClass()}
                    />
                  </Field>
                </>
              ) : null}

              {type === 'WASTE' ? (
                <>
                  <Field
                    label={t('inventory.documents.form.reasonCode')}
                    htmlFor="inventory-document-reason-code"
                    required
                    error={errors.reasonCode ? t('inventory.documents.form.errors.reasonCodeRequired') : undefined}
                    hint={t('inventory.documents.form.reasonCodeHint')}
                  >
                    <input
                      id="inventory-document-reason-code"
                      value={draft.reasonCode}
                      className={fieldControlClass(Boolean(errors.reasonCode))}
                      onChange={(event) => updateDraft({ reasonCode: event.target.value })}
                    />
                  </Field>
                  <Field label={t('inventory.documents.form.reasonText')} htmlFor="inventory-document-reason-text">
                    <textarea
                      id="inventory-document-reason-text"
                      value={draft.reasonText}
                      className={fieldTextareaClass()}
                      onChange={(event) => updateDraft({ reasonText: event.target.value })}
                    />
                  </Field>
                </>
              ) : null}
            </div>

            <section className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold text-pos-text-primary">{t('inventory.documents.form.linesTitle')}</h3>
                <p className="mt-1 text-xs text-pos-text-muted">{t('inventory.documents.form.linesHint')}</p>
              </div>
              {errors.lines ? <p className="text-xs text-pos-danger">{t('inventory.documents.form.errors.linesRequired')}</p> : null}
              <InventoryDocumentLinesEditor
                type={type}
                lines={draft.lines}
                errors={errors.lineErrors}
                items={items}
                units={units}
                currencies={currencies}
                currencyCode={draft.currencyCode}
                onChange={(lines) => updateDraft({ lines })}
              />
            </section>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmApprovalReset}
        onCancel={() => setConfirmApprovalReset(false)}
        onConfirm={() => void submit()}
        title={t('inventory.documents.form.approvalResetTitle')}
        description={t('inventory.documents.form.approvalResetDescription')}
        confirmLabel={t('inventory.documents.form.approvalResetConfirm')}
        cancelLabel={t('inventory.documents.form.cancel')}
        tone="default"
        disabled={submitting}
      />
    </>
  );
}
