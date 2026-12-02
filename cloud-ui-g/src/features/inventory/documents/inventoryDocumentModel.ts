import { CatalogItem } from '../../catalog';
import { Currency } from '../../reference';
import { InventoryDocumentDetail, Warehouse } from '..';
import { CreateInventoryDocumentPayload, InventoryDocumentLinePayload, UpdateInventoryDocumentPayload } from '..';

export const MANUAL_DOCUMENT_TYPES = ['PURCHASE', 'WASTE', 'INVENTORY_COUNT', 'TRANSFER'] as const;

export type ManualDocumentType = (typeof MANUAL_DOCUMENT_TYPES)[number];

export type InventoryDocumentLineDraft = {
  key: string;
  catalogItemId: string;
  quantity: string;
  unitCode: string;
  unitCostMajor: string;
};

export type InventoryDocumentDraft = {
  warehouseId: string;
  destinationWarehouseId: string;
  businessDateLocal: string;
  supplierId: string;
  supplierNameSnapshot: string;
  externalNumber: string;
  externalDate: string;
  // currencyCode всегда read-only: для create — валюта ресторана, для edit —
  // immutable снимок уже сохраненного документа. Backend не принимает это
  // значение от клиента (POS-165) — поле используется только для money
  // форматирования (currencyMinorDigits) и бейджа в форме.
  currencyCode: string;
  reasonCode: string;
  reasonText: string;
  lines: InventoryDocumentLineDraft[];
};

export type InventoryDocumentLineErrors = {
  item?: string;
  quantity?: string;
  unit?: string;
  unitCost?: string;
};

export type InventoryDocumentDraftErrors = {
  warehouse?: string;
  destinationWarehouse?: string;
  businessDate?: string;
  supplier?: string;
  reasonCode?: string;
  lines?: string;
  lineErrors: InventoryDocumentLineErrors[];
};

export function isManualDocumentType(value: string): value is ManualDocumentType {
  return MANUAL_DOCUMENT_TYPES.some((type) => type === value);
}

// numeratorTargetTypeForDocumentType должен оставаться синхронизирован с
// Cloud Catalog numerator policy (KnownNumeratorTargetTypes).
// ADJUSTMENT сюда не входит: у него пока нет ручного пути создания в этой форме.
export function numeratorTargetTypeForDocumentType(type: ManualDocumentType): string {
  switch (type) {
    case 'PURCHASE':
      return 'stock_document_purchase';
    case 'WASTE':
      return 'stock_document_waste';
    case 'INVENTORY_COUNT':
      return 'stock_document_inventory_count';
    case 'TRANSFER':
      return 'stock_document_transfer';
    default:
      return type satisfies never;
  }
}

export function isEditableManualDocument(detail: InventoryDocumentDetail | null) {
  const header = detail?.header;
  return Boolean(header && header.origin === 'cloud' && header.status === 'unposted' && isManualDocumentType(header.type));
}

// localBusinessDate не проходит через UTC, поэтому дата рабочего места не
// сдвигается на соседний день из-за timezone offset браузера.
export function localBusinessDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function eligibleManualStockItems(items: CatalogItem[]) {
  return items.filter((item) => item.status !== 'archived' && item.kind !== 'service' && item.stock_role !== 'non_inventory');
}

export function emptyDocumentLine(): InventoryDocumentLineDraft {
  return {
    key: newDraftKey(),
    catalogItemId: '',
    quantity: '',
    unitCode: '',
    unitCostMajor: '',
  };
}

export function createInventoryDocumentDraft(warehouses: Warehouse[], currencyCode = ''): InventoryDocumentDraft {
  const defaultWarehouse = warehouses.find((warehouse) => warehouse.is_active && warehouse.is_default)
    ?? warehouses.find((warehouse) => warehouse.is_active);
  return {
    warehouseId: defaultWarehouse?.id ?? '',
    destinationWarehouseId: '',
    businessDateLocal: localBusinessDate(),
    supplierId: '',
    supplierNameSnapshot: '',
    externalNumber: '',
    externalDate: '',
    currencyCode,
    reasonCode: '',
    reasonText: '',
    lines: [emptyDocumentLine()],
  };
}

export function editInventoryDocumentDraft(detail: InventoryDocumentDetail, currencies: Currency[]): InventoryDocumentDraft {
  const header = detail.header;
  const digits = currencyMinorDigits(header.currency_code, currencies);
  return {
    warehouseId: header.warehouse_id,
    destinationWarehouseId: header.destination_warehouse_id,
    businessDateLocal: header.business_date_local,
    supplierId: header.supplier_id,
    supplierNameSnapshot: header.supplier_name_snapshot,
    externalNumber: header.external_number,
    externalDate: header.external_date,
    currencyCode: header.currency_code,
    reasonCode: header.reason_code,
    reasonText: header.reason_text,
    lines: detail.lines.map((line) => ({
      key: line.id || newDraftKey(),
      catalogItemId: line.catalog_item_id,
      quantity: line.entered_quantity,
      unitCode: line.entered_unit_code,
      unitCostMajor: minorToMajor(line.unit_cost_minor, digits),
    })),
  };
}

export function normalizeDecimalString(value: string) {
  return value.trim().replace(',', '.');
}

export function isValidQuantity(value: string, allowZero: boolean) {
  const normalized = normalizeDecimalString(value);
  if (!/^\+?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return false;
  const unsigned = normalized.replace(/^\+/, '');
  const significantDigits = unsigned.replace('.', '').replace(/^0+/, '');
  if (significantDigits.length > 30) return false;
  const nonZero = /[1-9]/.test(unsigned);
  return allowZero || nonZero;
}

// majorToMinor выполняет только строковое fixed-point преобразование. Лишние
// дробные разряды не округляются молча, а считаются ошибкой ввода.
export function majorToMinor(value: string, minorUnitDigits: number): number | null {
  const normalized = normalizeDecimalString(value);
  const digits = clampMinorDigits(minorUnitDigits);
  const match = /^(\d+)(?:\.(\d*))?$/.exec(normalized);
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  const integerPart = match[1].replace(/^0+(?=\d)/, '');
  const fractionPart = (match[2] ?? '').padEnd(digits, '0');
  const combined = `${integerPart}${fractionPart}`.replace(/^0+(?=\d)/, '') || '0';
  const minor = BigInt(combined);
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(minor);
}

export function minorToMajor(valueMinor: number, minorUnitDigits: number) {
  const digits = clampMinorDigits(minorUnitDigits);
  const raw = Math.max(0, Math.trunc(valueMinor)).toString().padStart(digits + 1, '0');
  if (digits === 0) return raw;
  return `${raw.slice(0, -digits)}.${raw.slice(-digits)}`;
}

// lineTotalMinor повторяет backend half-up rescale для положительных значений,
// но используется только как presentation preview, не как складской authority.
export function lineTotalMinor(quantity: string, unitCostMinor: number) {
  const normalized = normalizeDecimalString(quantity).replace(/^\+/, '');
  const match = /^(\d+)(?:\.(\d*))?$/.exec(normalized);
  if (!match || !Number.isSafeInteger(unitCostMinor) || unitCostMinor < 0) return null;
  const fraction = match[2] ?? '';
  const scale = 10n ** BigInt(fraction.length);
  const unscaled = BigInt(`${match[1]}${fraction}`);
  const raw = unscaled * BigInt(unitCostMinor);
  const rounded = fraction.length === 0 ? raw : (raw + scale / 2n) / scale;
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(rounded);
}

export function currencyMinorDigits(code: string, currencies: Currency[]) {
  return clampMinorDigits(currencies.find((currency) => currency.alpha_code === code)?.minor_unit_digits ?? 2);
}

// currencyDisplayLabel показывает read-only валюту документа (POS-165): код,
// если справочник еще не загружен или не содержит его, иначе полное имя.
export function currencyDisplayLabel(code: string, currencies: Currency[]) {
  const currency = currencies.find((entry) => entry.alpha_code === code);
  if (!code) return '';
  return currency ? `${currency.display_name} · ${currency.alpha_code} · ${currency.symbol}` : code;
}

export function validateInventoryDocumentDraft(
  type: ManualDocumentType,
  draft: InventoryDocumentDraft,
  currencies: Currency[],
): InventoryDocumentDraftErrors {
  const errors: InventoryDocumentDraftErrors = { lineErrors: [] };
  if (!draft.warehouseId) errors.warehouse = 'required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.businessDateLocal)) errors.businessDate = 'required';
  if (type === 'TRANSFER') {
    if (!draft.destinationWarehouseId) errors.destinationWarehouse = 'required';
    else if (draft.destinationWarehouseId === draft.warehouseId) errors.destinationWarehouse = 'different';
  }
  if (type === 'PURCHASE') {
    if (!draft.supplierId.trim()) errors.supplier = 'required';
  }
  if (type === 'WASTE' && !draft.reasonCode.trim()) errors.reasonCode = 'required';
  if (draft.lines.length === 0) errors.lines = 'required';

  const digits = currencyMinorDigits(draft.currencyCode, currencies);
  errors.lineErrors = draft.lines.map((line) => {
    const lineError: InventoryDocumentLineErrors = {};
    if (!line.catalogItemId) lineError.item = 'required';
    if (!isValidQuantity(line.quantity, type === 'INVENTORY_COUNT')) lineError.quantity = 'invalid';
    if (!line.unitCode.trim()) lineError.unit = 'required';
    if (type === 'PURCHASE' && majorToMinor(line.unitCostMajor, digits) === null) lineError.unitCost = 'invalid';
    return lineError;
  });
  return errors;
}

export function hasInventoryDocumentDraftErrors(errors: InventoryDocumentDraftErrors) {
  return Boolean(
    errors.warehouse || errors.destinationWarehouse || errors.businessDate || errors.supplier
    || errors.reasonCode || errors.lines || errors.lineErrors.some((line) => Object.keys(line).length > 0),
  );
}

export function buildCreateInventoryDocumentPayload(
  restaurantId: string,
  type: ManualDocumentType,
  draft: InventoryDocumentDraft,
  currencies: Currency[],
  occurredAt = new Date().toISOString(),
): CreateInventoryDocumentPayload {
  return {
    restaurant_id: restaurantId,
    type,
    ...editableSnapshot(type, draft, currencies, occurredAt),
  };
}

export function buildUpdateInventoryDocumentPayload(
  detail: InventoryDocumentDetail,
  draft: InventoryDocumentDraft,
  currencies: Currency[],
  commandId = createUuidV7(),
): UpdateInventoryDocumentPayload {
  if (!isManualDocumentType(detail.header.type)) throw new Error('unsupported inventory document type');
  return {
    base_revision_number: detail.header.current_revision_number,
    expected_updated_at: detail.header.updated_at,
    command_id: commandId,
    ...editableSnapshot(detail.header.type, draft, currencies, detail.header.occurred_at),
  };
}

// createUuidV7 кодирует 48-bit Unix timestamp в первые байты и выставляет
// version/variant bits по RFC 9562; остальные биты получает из Web Crypto.
export function createUuidV7(now = Date.now()) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let timestamp = BigInt(now);
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = Number(timestamp & 0xffn);
    timestamp >>= 8n;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function editableSnapshot(
  type: ManualDocumentType,
  draft: InventoryDocumentDraft,
  currencies: Currency[],
  occurredAt: string,
) {
  const digits = currencyMinorDigits(draft.currencyCode, currencies);
  return {
    warehouse_id: draft.warehouseId,
    destination_warehouse_id: type === 'TRANSFER' ? draft.destinationWarehouseId : '',
    business_date_local: draft.businessDateLocal,
    occurred_at: occurredAt,
    lines: draft.lines.map<InventoryDocumentLinePayload>((line) => ({
      catalog_item_id: line.catalogItemId,
      entered_quantity: normalizeDecimalString(line.quantity).replace(/^\+/, ''),
      entered_unit_code: line.unitCode.trim().toUpperCase(),
      unit_cost_minor: type === 'PURCHASE' ? majorToMinor(line.unitCostMajor, digits) ?? 0 : 0,
    })),
    supplier_id: type === 'PURCHASE' ? draft.supplierId.trim() : '',
    supplier_name_snapshot: type === 'PURCHASE' ? draft.supplierNameSnapshot.trim() : '',
    external_number: draft.externalNumber.trim(),
    external_date: type === 'PURCHASE' ? draft.externalDate : '',
    reason_code: type === 'WASTE' ? draft.reasonCode.trim() : '',
    reason_text: type === 'WASTE' ? draft.reasonText.trim() : '',
  };
}

function clampMinorDigits(value: number) {
  return Math.max(0, Math.min(4, Math.trunc(value)));
}

function newDraftKey() {
  return crypto.randomUUID();
}
