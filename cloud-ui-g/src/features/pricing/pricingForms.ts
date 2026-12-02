import { PricingPolicy } from './';

export type LifecycleStatus = 'draft' | 'published' | 'archived';
export type PricingPolicyKind = 'discount' | 'surcharge';
export type PricingAmountKind = 'fixed' | 'percentage';

export type PricingPolicyFormValues = {
  name: string;
  kind: PricingPolicyKind;
  scope: string;
  amount_kind: PricingAmountKind;
  amount_minor: number;
  value_basis_points: number;
  application_index: number;
  calculation_mode: 'ordered' | 'named_basis';
  calculation_basis: string;
  application_phase: string;
  include_previous_fees: boolean;
  fee_tax_behavior: 'none' | 'inherit_line_profile';
  manual: boolean;
  requires_permission: string;
  status: LifecycleStatus;
};

export type TaxPackageRow = Record<string, unknown>;

export type TaxPackageDraft = {
  node_device_id: string;
  restaurant_id: string;
  sync_mode: string;
  full_snapshot_reason: string;
  cloud_version: number;
  tax_profiles: TaxPackageRow[];
  tax_rules: TaxPackageRow[];
  service_charge_rules: TaxPackageRow[];
};

// manual по умолчанию выключен: POS Edge отклоняет policy с manual=true
// (`manual override pricing policy is outside pilot runtime flow`) и не показывает ее в
// списке скидок кассира, поэтому включенный по умолчанию флаг создавал правило, которое
// физически невозможно применить на кассе.
export const defaultPricingPolicyValues: PricingPolicyFormValues = {
  name: '',
  kind: 'discount',
  scope: 'order',
  amount_kind: 'percentage',
  amount_minor: 0,
  value_basis_points: 0,
  application_index: 10,
  calculation_mode: 'ordered',
  calculation_basis: '',
  application_phase: '',
  include_previous_fees: false,
  fee_tax_behavior: 'none',
  manual: false,
  requires_permission: '',
  status: 'published',
};

export const defaultTaxPackageDraft: TaxPackageDraft = {
  node_device_id: '',
  restaurant_id: '',
  sync_mode: 'full_snapshot',
  full_snapshot_reason: 'terminal_restaurant_changed',
  cloud_version: 1,
  tax_profiles: [],
  tax_rules: [],
  service_charge_rules: [],
};

export function buildCreatePricingPolicyPayload(values: PricingPolicyFormValues) {
  const { status: _status, ...payload } = normalizePricingPolicyValues(values);
  // Новая именованная policy использует поддержанный кассовый режим.
  return { ...payload, manual: false, requires_permission: '' };
}

export function buildUpdatePricingPolicyPayload(values: PricingPolicyFormValues) {
  // Тип policy фиксируется при создании, а lifecycle status изменяется только
  // отдельным переключателем списка, чтобы edit modal не перезаписал stale status.
  // Скрытые ограничения не передаём даже с прежними значениями: форма могла
  // устареть после изменения authority другим администратором.
  const { kind: _kind, status: _status, manual: _manual, requires_permission: _permission, ...payload } = normalizePricingPolicyValues(values);
  return payload;
}

export function toPricingPolicyValues(policy: PricingPolicy): PricingPolicyFormValues {
  return {
    name: policy.name,
    kind: policy.kind,
    scope: policy.scope,
    amount_kind: policy.amount_kind,
    amount_minor: policy.amount_minor,
    value_basis_points: policy.value_basis_points,
    application_index: policy.application_index,
    calculation_mode: policy.calculation_mode,
    calculation_basis: policy.calculation_basis,
    application_phase: policy.application_phase,
    include_previous_fees: policy.include_previous_fees,
    fee_tax_behavior: policy.fee_tax_behavior,
    manual: policy.manual,
    requires_permission: policy.requires_permission,
    status: policy.status,
  };
}

// Нормализуем только редактируемые финансовые поля. Скрытые ограничения
// сохраняются в форме, но не становятся частью обычного PATCH.
export function normalizePricingPolicyValues(values: PricingPolicyFormValues): PricingPolicyFormValues {
  const named = values.kind === 'surcharge' && values.calculation_mode === 'named_basis';
  const basis = named ? values.calculation_basis : '';
  return {
    ...values,
    name: values.name.trim(),
    scope: values.kind === 'surcharge' ? 'order' : values.scope.trim(),
    calculation_mode: named ? 'named_basis' : 'ordered',
    calculation_basis: basis,
    application_phase: named ? (basis.endsWith('_after_tax') ? 'after_tax' : 'after_discounts_before_tax') : '',
    include_previous_fees: false,
    fee_tax_behavior: named ? values.fee_tax_behavior : 'none',
    amount_minor: values.amount_kind === 'fixed' ? values.amount_minor : 0,
    value_basis_points: values.amount_kind === 'percentage' ? values.value_basis_points : 0,
  };
}

export function findDuplicateApplicationIndex(values: PricingPolicyFormValues[]): number | null {
  const seen = new Set<number>();
  for (const value of values) {
    if (value.status === 'archived') continue;
    if (seen.has(value.application_index)) return value.application_index;
    seen.add(value.application_index);
  }
  return null;
}

export type PricingPolicyReorderUpdate = {
  id: string;
  applicationIndex: number;
};

// Новая policy добавляется в конец tenant-level стека. Шаг 10 сохраняет текущую
// читаемость индексов, но authoritative order по-прежнему задаёт application_index.
export function nextPricingPolicyApplicationIndex(policies: PricingPolicy[]): number {
  const activeIndexes = policies
    .filter((policy) => policy.status !== 'archived')
    .map((policy) => policy.application_index);
  return (activeIndexes.length > 0 ? Math.max(...activeIndexes) : 0) + 10;
}

// Reorder меняет местами только два соседних application_index. Backend PATCH не имеет
// отдельной reorder-команды, поэтому не добавляем drag-and-drop или новый API-контракт.
export function buildPricingPolicyReorderUpdates(
  policies: PricingPolicy[],
  policyId: string,
  direction: 'up' | 'down',
): PricingPolicyReorderUpdate[] {
  const ordered = [...policies].sort((left, right) =>
    left.application_index - right.application_index || left.id.localeCompare(right.id));
  const index = ordered.findIndex((policy) => policy.id === policyId);
  const neighborIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || neighborIndex < 0 || neighborIndex >= ordered.length) return [];

  return [
    { id: ordered[index].id, applicationIndex: ordered[neighborIndex].application_index },
    { id: ordered[neighborIndex].id, applicationIndex: ordered[index].application_index },
  ];
}

export function formatBasisPoints(value: number): string {
  return `${(value / 100).toFixed(2).replace(/\.?0+$/, '')}%`;
}

export function buildPricingPolicyPackagePayload(draft: TaxPackageDraft) {
  return {
    node_device_id: draft.node_device_id.trim(),
    restaurant_id: draft.restaurant_id.trim(),
    sync_mode: draft.sync_mode,
    full_snapshot_reason: draft.full_snapshot_reason,
    cloud_version: draft.cloud_version,
    payload_json: {
      tax_profiles: draft.tax_profiles,
      tax_rules: draft.tax_rules,
      service_charge_rules: draft.service_charge_rules,
      pricing_policies: [],
    },
  };
}

export function parseRows(value: string): TaxPackageRow[] {
  const parsed = JSON.parse(value) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('Expected JSON array');
  }
  return parsed.map((row) => (row && typeof row === 'object' && !Array.isArray(row) ? row as TaxPackageRow : { value: row }));
}
