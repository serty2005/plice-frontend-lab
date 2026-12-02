import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react';
import { PricingAssignment, PricingPolicy } from './';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Badge from '../../shared/ui/Badge';
import Button, { IconButton } from '../../shared/ui/Button';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import MoneyInput from '../../shared/ui/MoneyInput';
import PercentInput from '../../shared/ui/PercentInput';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { defaultCurrencySettings, formatMoneyMinor, type CurrencySettings } from '../../shared/utils/format';
import AssignmentToggle from './AssignmentToggle';
import {
  buildPricingPolicyReorderUpdates,
  defaultPricingPolicyValues,
  findDuplicateApplicationIndex,
  formatBasisPoints,
  nextPricingPolicyApplicationIndex,
  normalizePricingPolicyValues,
  toPricingPolicyValues,
  type PricingAmountKind,
  type PricingPolicyFormValues,
  type PricingPolicyKind,
  type PricingPolicyReorderUpdate,
} from './pricingForms';

type Props = {
  restaurantId: string;
  restaurantName: string;
  fallbackRestaurant: boolean;
  policies: PricingPolicy[];
  assignments: PricingAssignment[];
  currencySettings?: CurrencySettings;
  loading: boolean;
  error: unknown;
  onCreate: (values: PricingPolicyFormValues) => Promise<boolean>;
  onUpdate: (id: string, values: PricingPolicyFormValues) => Promise<boolean>;
  onSetStatus: (id: string, status: 'draft' | 'published') => Promise<boolean>;
  onReorder: (updates: PricingPolicyReorderUpdate[]) => Promise<boolean>;
  onSetAssignment: (policyId: string, assignment: PricingAssignment | undefined, enabled: boolean) => Promise<boolean>;
};

type ModalMode = 'create' | 'edit' | null;

const kinds: PricingPolicyKind[] = ['discount', 'surcharge'];
const amountKinds: PricingAmountKind[] = ['fixed', 'percentage'];
const scopes = ['line', 'order'] as const;

export default function PricingPoliciesPanel({
  restaurantId,
  restaurantName,
  fallbackRestaurant,
  policies,
  assignments,
  currencySettings = defaultCurrencySettings,
  loading,
  error,
  onCreate,
  onUpdate,
  onSetStatus,
  onReorder,
  onSetAssignment,
}: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const { requestNavigation } = useNavigationGuard(); const pending = useRef(false);
  const baseline = useRef(defaultPricingPolicyValues); const [query, setQuery] = useState('');
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingId, setEditingId] = useState('');
  const [values, setValues] = useState<PricingPolicyFormValues>(defaultPricingPolicyValues);
  const [validationKey, setValidationKey] = useState('');
  useDraftGuard(Boolean(modalMode && JSON.stringify(values) !== JSON.stringify(baseline.current)), () => setValues(baseline.current));

  const orderedPolicies = [...policies].sort((left, right) =>
    left.application_index - right.application_index || left.id.localeCompare(right.id));
  const hasDuplicateIndices = findDuplicateApplicationIndex(policies.map(toPricingPolicyValues)) !== null;
  const assignmentsByPolicy = new Map(assignments.map((assignment) => [assignment.pricing_policy_id, assignment]));

  const closeModal = () => {
    if (loading) return;
    requestNavigation(() => { setModalMode(null); setEditingId(''); setValidationKey(''); });
  };

  const openCreate = () => {
    if (loading || !canManage) return;
    baseline.current = { ...defaultPricingPolicyValues, application_index: nextPricingPolicyApplicationIndex(policies) };
    setValues(baseline.current);
    setEditingId('');
    setValidationKey('');
    setModalMode('create');
  };

  const openEdit = (policy: PricingPolicy) => {
    baseline.current = toPricingPolicyValues(policy); setValues(baseline.current);
    setEditingId(policy.id);
    setValidationKey('');
    setModalMode('edit');
  };

  const submit = async () => {
    if (pending.current || !canManage || loading) return;
    const normalized = normalizePricingPolicyValues(values);
    const duplicate = findDuplicateApplicationIndex([
      ...policies.filter((policy) => policy.id !== editingId).map(toPricingPolicyValues),
      normalized,
    ]);
    if (duplicate !== null) {
      setValidationKey('pricing.policies.validation.duplicateIndex');
      return;
    }
    setValidationKey('');
    pending.current = true;
    const saved = modalMode === 'edit'
      ? await onUpdate(editingId, normalized)
      : await onCreate(normalized);
    pending.current = false;
    if (saved) { setModalMode(null); setEditingId(''); }
  };

  const columns: DataTableColumn<PricingPolicy>[] = [
    {
      key: 'order',
      header: t('pricing.policies.columns.order'),
      render: (policy) => {
        const index = orderedPolicies.findIndex((item) => item.id === policy.id);
        return (
          <div className="flex items-center gap-1.5">
            <div className="flex gap-1">
              <IconButton
                icon={ArrowUp}
                label={`${t('pricing.policies.actions.moveUp')}: ${policy.name}`}
                variant="ghost"
                disabled={!canManage || loading || index === 0}
                onClick={() => void onReorder(buildPricingPolicyReorderUpdates(orderedPolicies, policy.id, 'up'))}
              />
              <IconButton
                icon={ArrowDown}
                label={`${t('pricing.policies.actions.moveDown')}: ${policy.name}`}
                variant="ghost"
                disabled={!canManage || loading || index === orderedPolicies.length - 1}
                onClick={() => void onReorder(buildPricingPolicyReorderUpdates(orderedPolicies, policy.id, 'down'))}
              />
            </div>
            <span className="min-w-7 rounded-md bg-pos-surface-raised px-2 py-1 text-center text-xs font-bold text-pos-text-secondary [font-variant-numeric:tabular-nums]">
              {index + 1}
            </span>
          </div>
        );
      },
    },
    {
      key: 'policy',
      header: t('pricing.policies.columns.policy'),
      render: (policy) => (
        <div className="min-w-44">
          <p className="font-semibold text-pos-text-primary">{policy.name}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone={policy.kind === 'discount' ? 'accent' : 'warning'}>{t(`pricing.policies.kinds.${policy.kind}`)}</Badge>
            {policy.calculation_mode === 'named_basis' ? <Badge>{t('pricing.policies.calculationModes.named_basis')}: {t(`pricing.policies.calculationBases.${policy.calculation_basis}`)}</Badge> : null}
            <Badge>{t(`pricing.policies.scopes.${policy.scope}`)}</Badge>
            {/* Manual override не применяется кассиром: помечаем предупреждающим тоном,
                чтобы уже созданные такие правила было видно в списке. */}
            {policy.manual ? <Badge tone="warning">{t('pricing.policies.labels.manual')}</Badge> : null}
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: t('pricing.policies.columns.amount'),
      align: 'right',
      render: (policy) => (
        <span className="whitespace-nowrap font-semibold">
          {policy.amount_kind === 'fixed'
            ? restaurantId ? formatMoneyMinor(policy.amount_minor, currencySettings) : `${policy.amount_minor} ${t('pricingNetwork.minorUnits')}`
            : formatBasisPoints(policy.value_basis_points)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('pricing.policies.columns.status'),
      render: (policy) => {
        const archived = policy.status === 'archived';
        const published = policy.status === 'published';
        return (
          <AssignmentToggle
            enabled={published}
            disabled={!canManage || loading || archived}
            label={t(`catalog.statuses.${policy.status}`)}
            onChange={() => void onSetStatus(policy.id, published ? 'draft' : 'published')}
          />
        );
      },
    },
    {
      key: 'assignment',
      header: t('pricing.policies.columns.assignment'),
      render: (policy) => {
        const assignment = assignmentsByPolicy.get(policy.id);
        const enabled = Boolean(assignment?.enabled);
        const label = restaurantId
          ? `${t(enabled ? 'pricing.assignment.enabledFor' : 'pricing.assignment.disabledFor')}: ${restaurantName}`
          : t('pricing.assignment.unavailable');
        return (
          <AssignmentToggle
            enabled={enabled}
            disabled={!canManage || loading || !restaurantId}
            label={label}
            onChange={() => void onSetAssignment(policy.id, assignment, !enabled)}
          />
        );
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (policy) => (
        <IconButton icon={Pencil} disabled={loading} label={`${t('pricing.policies.actions.edit')}: ${policy.name}`} onClick={() => openEdit(policy)} />
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="ui-toolbar"><input className="ui-input max-w-xs" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t('catalogMenu.search.label')} placeholder={t('catalogMenu.search.placeholder')} />
        {canManage ? <Button variant="primary" icon={Plus} disabled={loading} onClick={openCreate}>{t('pricing.policies.actions.create')}</Button> : null}
      </div>

      {error ? <SafeErrorBanner error={error} /> : null}
      {orderedPolicies.length === 0 ? (
        <EmptyState title={t('pricing.policies.empty')} description={t('pricing.policies.emptyDescription')} />
      ) : (
        <DataTable columns={columns.filter((column) => restaurantId || column.key !== 'assignment')} rows={orderedPolicies.filter((policy) => policy.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} onRowClick={(policy) => { if (!loading) requestNavigation(() => openEdit(policy)); }} rowKey={(policy) => policy.id} emptyLabel={t('pricing.policies.empty')} />
      )}

      <Modal
      width="lg"
        open={modalMode !== null}
        onClose={closeModal}
        closeLabel={t('pricing.actions.close')}
        title={modalMode === 'edit' ? t('pricing.policies.modal.editTitle') : t('pricing.policies.modal.createTitle')}
        footer={(
          <>
            <Button onClick={closeModal} disabled={!canManage || loading}>{t('catalog.shared.cancel')}</Button>
            <Button type="submit" form="pricing-policy-form" variant="primary" disabled={!canManage || loading || !values.name.trim()}>
              {modalMode === 'edit' ? t('catalog.shared.save') : t('pricing.policies.actions.create')}
            </Button>
          </>
        )}
      >
        <form id="pricing-policy-form" className="space-y-4" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <p className="text-sm text-pos-text-secondary">{t('ux.networkPricingScope')}</p>
          <Field label={t('pricing.policies.fields.name')} htmlFor="pricing-policy-name" required>
            <input id="pricing-policy-name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={fieldControlClass()} disabled={!canManage || loading} />
          </Field>
          {/* После reload частичного reorder existing PATCH позволяет исправить дубликат без нового API. */}
          {hasDuplicateIndices ? <Field label={t('pricing.policies.fields.applicationIndex')} htmlFor="pricing-policy-application-index">
            <input id="pricing-policy-application-index" type="number" min="1" step="1" required value={values.application_index} onChange={(event) => setValues({ ...values, application_index: Number(event.target.value) })} className={fieldControlClass()} disabled={!canManage || loading} />
          </Field> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('pricing.policies.fields.kind')} htmlFor="pricing-policy-kind" hint={modalMode === 'edit' ? t('pricing.policies.kindImmutable') : undefined}>
              <select id="pricing-policy-kind" value={values.kind} onChange={(event) => setValues({ ...values, kind: event.target.value as PricingPolicyKind })} className={fieldControlClass()} disabled={!canManage || loading || modalMode === 'edit'}>
                {kinds.map((kind) => <option key={kind} value={kind}>{t(`pricing.policies.kinds.${kind}`)}</option>)}
              </select>
            </Field>
            <Field label={t('pricing.policies.fields.scope')} htmlFor="pricing-policy-scope">
              <select id="pricing-policy-scope" value={values.kind === 'surcharge' ? 'order' : values.scope} onChange={(event) => setValues({ ...values, scope: event.target.value })} className={fieldControlClass()} disabled={!canManage || loading || values.kind === 'surcharge'}>
                {scopes.map((scope) => <option key={scope} value={scope}>{t(`pricing.policies.scopes.${scope}`)}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('pricing.policies.fields.amountKind')} htmlFor="pricing-policy-amount-kind">
              <select id="pricing-policy-amount-kind" value={values.amount_kind} onChange={(event) => setValues({ ...values, amount_kind: event.target.value as PricingAmountKind })} className={fieldControlClass()} disabled={!canManage || loading}>
                {amountKinds.map((kind) => <option key={kind} value={kind}>{t(`pricing.policies.amountKinds.${kind}`)}</option>)}
              </select>
            </Field>
            {values.amount_kind === 'fixed' ? (
              <Field label={t('pricing.policies.fields.amount')} htmlFor="pricing-policy-fixed-amount">
                {restaurantId ? <MoneyInput id="pricing-policy-fixed-amount" valueMinor={values.amount_minor} currency={currencySettings} onChangeMinor={(amountMinor) => setValues({ ...values, amount_minor: amountMinor })} disabled={!canManage || loading} /> : <><input id="pricing-policy-fixed-amount" type="number" min="0" step="1" className="ui-input" value={values.amount_minor} disabled={!canManage || loading} onChange={(event) => setValues({ ...values, amount_minor: Number(event.target.value) })} /><p className="text-pos-text-muted">{t('pricingNetwork.fixedHint')}</p></>}
              </Field>
            ) : (
              <Field label={t('pricing.policies.fields.rate')} htmlFor="pricing-policy-percentage">
                <PercentInput id="pricing-policy-percentage" valueBasisPoints={values.value_basis_points} onChangeBasisPoints={(valueBasisPoints) => setValues({ ...values, value_basis_points: valueBasisPoints })} disabled={!canManage || loading} />
              </Field>
            )}
          </div>
          {values.kind === 'surcharge' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('pricing.policies.fields.calculationMode')} htmlFor="pricing-policy-calculation-mode">
                <select id="pricing-policy-calculation-mode" value={values.calculation_mode} onChange={(event) => setValues({ ...values, calculation_mode: event.target.value as PricingPolicyFormValues['calculation_mode'], calculation_basis: event.target.value === 'named_basis' && !values.calculation_basis ? 'after_discounts_before_tax' : values.calculation_basis })} className={fieldControlClass()} disabled={!canManage || loading}>
                  <option value="ordered">{t('pricing.policies.calculationModes.ordered')}</option>
                  <option value="named_basis">{t('pricing.policies.calculationModes.named_basis')}</option>
                </select>
              </Field>
              {values.calculation_mode === 'named_basis' ? (
                <Field label={t('pricing.policies.fields.calculationBasis')} htmlFor="pricing-policy-calculation-basis">
                  <select id="pricing-policy-calculation-basis" value={values.calculation_basis} onChange={(event) => setValues({ ...values, calculation_basis: event.target.value })} className={fieldControlClass()} disabled={!canManage || loading}>
                    {['before_discounts_before_tax', 'after_discounts_before_tax', 'before_discounts_after_tax', 'after_discounts_after_tax'].map((basis) => <option key={basis} value={basis}>{t(`pricing.policies.calculationBases.${basis}`)}</option>)}
                  </select>
                </Field>
              ) : null}
              {values.calculation_mode === 'named_basis' ? (
                <Field label={t('pricing.policies.fields.feeTaxBehavior')} htmlFor="pricing-policy-fee-tax-behavior">
                  <select id="pricing-policy-fee-tax-behavior" value={values.fee_tax_behavior} onChange={(event) => setValues({ ...values, fee_tax_behavior: event.target.value as PricingPolicyFormValues['fee_tax_behavior'] })} className={fieldControlClass()} disabled={!canManage || loading}>
                    <option value="none">{t('pricing.policies.feeTaxBehaviors.none')}</option>
                    <option value="inherit_line_profile">{t('pricing.policies.feeTaxBehaviors.inherit_line_profile')}</option>
                  </select>
                </Field>
              ) : null}
            </div>
          ) : null}
          <p className="text-xs text-pos-text-muted">{t('pricing.policies.orderHint')}</p>
          {validationKey ? <p role="alert" className="text-sm text-pos-danger">{t(validationKey)}</p> : null}
        </form>
      </Modal>
    </section>
  );
}
