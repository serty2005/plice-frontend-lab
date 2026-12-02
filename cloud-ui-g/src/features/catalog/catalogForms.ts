import { CatalogFolder, CatalogItem, CatalogItemStockRole, CatalogTag, FolderParameter, TicketValidityMode } from './';
import type { LifecycleStatus } from '../../shared/types';

export type CatalogKind = 'dish' | 'good' | 'semi_finished' | 'service';

export type CatalogItemFormValues = {
  kind: CatalogKind;
  folder_id: string;
  name: string;
  sku: string;
  base_unit: string;
  base_unit_weight_grams: string;
  stock_role: CatalogItemStockRole;
  stock_base_unit_code: string;
  accounting_category: string;
  preparation_tag_id: string;
  qr_confirmation_enabled: boolean;
  validity_mode: TicketValidityMode | '';
  validity_expires_at: string;
  status: LifecycleStatus;
};

export type CatalogFolderFormValues = {
  parent_id: string;
  name: string;
  sort_order: number;
  status: LifecycleStatus;
};

export type FolderParameterFormValues = {
  folder_id: string;
  parameter_key: string;
  value_type: string;
  value_json: string;
  status: LifecycleStatus;
};

export type CatalogTagFormValues = {
  name: string;
  code: string;
  status: LifecycleStatus;
};

export type ItemTagCommandFormValues = {
  catalog_item_id: string;
  tag_id: string;
};

export const defaultCatalogItemValues: CatalogItemFormValues = {
  kind: 'dish',
  folder_id: '',
  name: '',
  sku: '',
  base_unit: 'pcs',
  base_unit_weight_grams: '',
  stock_role: 'recipe_required',
  stock_base_unit_code: '',
  accounting_category: '',
  preparation_tag_id: '',
  qr_confirmation_enabled: false,
  validity_mode: '',
  validity_expires_at: '',
  status: 'published',
};

export const defaultCatalogFolderValues: CatalogFolderFormValues = {
  parent_id: '',
  name: '',
  sort_order: 0,
  status: 'draft',
};

export const defaultFolderParameterValues: FolderParameterFormValues = {
  folder_id: '',
  parameter_key: '',
  value_type: 'string',
  value_json: '{}',
  status: 'draft',
};

export const defaultCatalogTagValues: CatalogTagFormValues = {
  name: '',
  code: '',
  status: 'draft',
};

export const defaultItemTagCommandValues: ItemTagCommandFormValues = {
  catalog_item_id: '',
  tag_id: '',
};

// buildCreateCatalogItemPayload передаёт ticket-поля только при текущем праве их изменения.
export function buildCreateCatalogItemPayload(values: CatalogItemFormValues, canEditTicketFields: boolean, canKitchenFields: boolean) {
  const { base_unit_weight_grams: _baseUnitWeight, status: _status, validity_mode: _validityMode, validity_expires_at: _validityExpiresAt, qr_confirmation_enabled: _qrConfirmationEnabled, preparation_tag_id: _preparationTagID, stock_role: _stockRole, stock_base_unit_code: _stockBaseUnitCode, ...rest } = values;
  const stockProfile = defaultStockProfileForKind(values.kind, values.base_unit);
  const payload: Record<string, unknown> = {
    ...rest,
    ...(canKitchenFields ? { base_unit_weight_grams: normalizeBaseUnitWeightGramsInput(values.base_unit_weight_grams) } : {}),
    ...stockProfile,
    ...ticketFieldsPayload(values, canEditTicketFields),
  };
  return payload;
}

// buildUpdateCatalogItemPayload опускает скрытые stock/ticket-поля: Cloud сохраняет явный профиль.
export function buildUpdateCatalogItemPayload(values: CatalogItemFormValues, canEditTicketFields: boolean, canKitchenFields: boolean) {
  const payload: Record<string, unknown> = {
    kind: values.kind,
    folder_id: values.folder_id,
    name: values.name,
    sku: values.sku,
    base_unit: values.base_unit,
    ...(canKitchenFields ? { base_unit_weight_grams: normalizeBaseUnitWeightGramsInput(values.base_unit_weight_grams) } : {}),
    accounting_category: values.accounting_category,
    status: values.status,
    ...ticketFieldsPayload(values, canEditTicketFields),
  };
  return payload;
}

function ticketFieldsPayload(values: CatalogItemFormValues, canEditTicketFields: boolean): Record<string, unknown> {
  if (!canEditTicketFields) return {};
  const payload: Record<string, unknown> = { qr_confirmation_enabled: values.qr_confirmation_enabled };
  if (values.qr_confirmation_enabled && values.validity_mode) {
    payload.validity_mode = values.validity_mode;
    if (values.validity_mode === 'absolute_date' && values.validity_expires_at) {
      payload.validity_expires_at = toIsoDateTime(values.validity_expires_at);
    }
  }
  return payload;
}

export function buildCreateCatalogFolderPayload(values: CatalogFolderFormValues) {
  const { status: _status, ...payload } = values;
  return payload;
}

export function buildCreateFolderParameterPayload(values: FolderParameterFormValues) {
  const { status: _status, ...payload } = values;
  return payload;
}

export function buildCreateCatalogTagPayload(values: CatalogTagFormValues) {
  const { status: _status, ...payload } = values;
  return payload;
}

export function toCatalogItemValues(item: CatalogItem): CatalogItemFormValues {
  return {
    kind: item.kind,
    folder_id: item.folder_id ?? '',
    name: item.name,
    sku: item.sku,
    base_unit: item.base_unit,
    base_unit_weight_grams: item.base_unit_weight_grams,
    stock_role: item.stock_role,
    stock_base_unit_code: item.stock_base_unit_code,
    accounting_category: item.accounting_category ?? '',
    preparation_tag_id: '',
    qr_confirmation_enabled: item.qr_confirmation_enabled ?? false,
    validity_mode: item.validity_mode ?? '',
    validity_expires_at: toDateTimeLocalValue(item.validity_expires_at),
    status: item.status,
  };
}

// defaultStockProfileForKind повторяет Cloud fallback только для начального
// значения формы; backend остается авторитетным и повторно валидирует профиль.
export function defaultStockProfileForKind(kind: CatalogKind, baseUnit: string): Pick<CatalogItemFormValues, 'stock_role' | 'stock_base_unit_code'> {
  switch (kind) {
    case 'good':
      return { stock_role: 'stock_leaf', stock_base_unit_code: baseUnit.trim().toLowerCase() };
    case 'service':
      return { stock_role: 'non_inventory', stock_base_unit_code: '' };
    default:
      return { stock_role: 'recipe_required', stock_base_unit_code: '' };
  }
}

// numeratorTargetTypeForCatalogKind должен оставаться синхронизирован с
// Cloud Catalog numerator policy (KnownNumeratorTargetTypes).
// service-позиции не имеют сконфигурированного target_type: у них нет
// физического SKU-numbering сценария, поле остается ручным (POS-162).
export function numeratorTargetTypeForCatalogKind(kind: CatalogKind): string | null {
  switch (kind) {
    case 'dish':
      return 'catalog_item_dish';
    case 'good':
      return 'catalog_item_good';
    case 'semi_finished':
      return 'catalog_item_semi_finished';
    default:
      return null;
  }
}

// suggestedBaseUnitWeightGrams предзаполняет только очевидные значения,
// утвержденные складской спецификацией. Для счетных единиц решение остается за
// оператором.
export function suggestedBaseUnitWeightGrams(code: string) {
  switch (code.trim().toLowerCase()) {
    case 'g':
    case 'ml':
      return '1';
    case 'kg':
    case 'l':
      return '1000';
    default:
      return '';
  }
}

export function normalizeBaseUnitWeightGramsInput(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return '';
  const [wholeRaw, fractionRaw = ''] = normalized.split('.');
  const whole = wholeRaw.replace(/^0+(?=\d)/, '') || '0';
  const fraction = fractionRaw.replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

export function isBaseUnitWeightGramsInputValid(value: string) {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return true;
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) return false;
  const [wholeRaw, fraction = ''] = normalized.split('.');
  const whole = wholeRaw.replace(/^0+/, '') || '0';
  return whole.length <= 14 && !(whole === '0' && /^0*$/.test(fraction));
}

export function toCatalogFolderValues(folder: CatalogFolder): CatalogFolderFormValues {
  return {
    parent_id: folder.parent_id ?? '',
    name: folder.name,
    sort_order: folder.sort_order,
    status: folder.status,
  };
}

export function toFolderParameterValues(parameter: FolderParameter): FolderParameterFormValues {
  return {
    folder_id: parameter.folder_id,
    parameter_key: parameter.parameter_key,
    value_type: parameter.value_type,
    value_json: parameter.value_json,
    status: parameter.status,
  };
}

export function toCatalogTagValues(tag: CatalogTag): CatalogTagFormValues {
  return {
    name: tag.name,
    code: tag.code,
    status: tag.status,
  };
}

function toIsoDateTime(value: string) {
  const normalized = value.trim();
  if (!normalized) return normalized;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? normalized : date.toISOString();
}

function toDateTimeLocalValue(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
