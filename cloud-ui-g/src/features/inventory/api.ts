import { z } from 'zod';
import { inventoryReplayJobSchema } from './schemas';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { inventoryReplayJobSummarySchema, warehouseSchema, Warehouse, inventoryDocumentHeaderSchema, InventoryDocumentHeader, InventoryDocumentLine, inventoryPostingCycleSchema, inventoryDocumentDetailSchema, InventoryDocumentDetail, inventoryDocumentRevisionUpdateSchema, InventoryDocumentRevisionUpdate, inventoryLedgerEntrySchema, InventoryLedgerEntry, inventoryStockBalanceSchema, InventoryStockBalance, inventoryValuationStateSchema, InventoryValuationState, inventoryRecalculationJobSchema, InventoryRecalculationJob, inventoryProblemSchema, InventoryProblem, inventoryCalculationStateSchema, InventoryCalculationState } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

const inventoryPostingResponseSchema = z.object({
  header: inventoryDocumentHeaderSchema,
  posting_cycle: inventoryPostingCycleSchema,
});

export function listWarehouses(restaurantId: string): Promise<Warehouse[]> {
  return request(`/master-data/warehouses?${query(restaurantId)}`, z.array(warehouseSchema));
}

// createWarehouse создает Cloud-owned склад; backend повторно проверяет
// restaurant scope и право cloud.inventory.warehouses_manage.
export function createWarehouse(payload: Payload): Promise<Warehouse> {
  return post('/master-data/warehouses', warehouseSchema, payload);
}

// updateWarehouse изменяет Cloud-owned склад; backend сохраняет инварианты
// единственного default-склада и запрещает деактивацию текущего default.
export function updateWarehouse(id: string, payload: Payload): Promise<Warehouse> {
  return patch(`/master-data/warehouses/${encodeURIComponent(id)}`, warehouseSchema, payload);
}

// archiveWarehouse выполняет только soft-archive через отдельную backend-команду.
export function archiveWarehouse(id: string): Promise<Warehouse> {
  return post(`/master-data/warehouses/${encodeURIComponent(id)}/archive`, warehouseSchema, {});
}

export type InventoryDocumentListFilter = {
  type?: string;
  status?: string;
  warehouseId?: string;
  limit?: number;
  offset?: number;
};

export function listInventoryDocuments(restaurantId: string, filters: InventoryDocumentListFilter = {}): Promise<InventoryDocumentHeader[]> {
  const params = new URLSearchParams({
    restaurant_id: restaurantId,
    limit: String(filters.limit ?? 50),
    offset: String(filters.offset ?? 0),
  });
  if (filters.type) params.set('type', filters.type);
  if (filters.status) params.set('status', filters.status);
  if (filters.warehouseId) params.set('warehouse_id', filters.warehouseId);
  return request(`/inventory/documents/?${params}`, z.array(inventoryDocumentHeaderSchema));
}

export function getInventoryDocument(restaurantId: string, documentId: string): Promise<InventoryDocumentDetail> {
  return request(`/inventory/documents/${encodeURIComponent(documentId)}?${query(restaurantId)}`, inventoryDocumentDetailSchema);
}

export type InventoryLedgerListFilter = {
  warehouseId?: string;
  stockDocumentId?: string;
  businessDateFrom?: string;
  businessDateTo?: string;
  limit?: number;
  offset?: number;
};

// Общий bounded-запрос к Cloud-owned stock ledger: используется как самостоятельной
// вкладкой «Движения», так и listInventoryLedgerForDocument для одного документа.
export function listInventoryLedger(restaurantId: string, filters: InventoryLedgerListFilter = {}): Promise<InventoryLedgerEntry[]> {
  const params = new URLSearchParams({
    restaurant_id: restaurantId,
    limit: String(filters.limit ?? 50),
    offset: String(filters.offset ?? 0),
  });
  if (filters.warehouseId) params.set('warehouse_id', filters.warehouseId);
  if (filters.stockDocumentId) params.set('stock_document_id', filters.stockDocumentId);
  if (filters.businessDateFrom) params.set('business_date_from', filters.businessDateFrom);
  if (filters.businessDateTo) params.set('business_date_to', filters.businessDateTo);
  return request(`/inventory/stock-ledger?${params}`, z.array(inventoryLedgerEntrySchema));
}

export function listInventoryLedgerForDocument(restaurantId: string, documentId: string): Promise<InventoryLedgerEntry[]> {
  return listInventoryLedger(restaurantId, { stockDocumentId: documentId, limit: 200 });
}

export type InventoryDocumentLinePayload = {
  catalog_item_id: string;
  entered_quantity: string;
  entered_unit_code: string;
  unit_cost_minor: number;
};

export type InventoryDocumentEditableSnapshotPayload = {
  warehouse_id: string;
  destination_warehouse_id: string;
  business_date_local: string;
  occurred_at: string;
  lines: InventoryDocumentLinePayload[];
  supplier_id: string;
  supplier_name_snapshot: string;
  external_number: string;
  external_date: string;
  reason_code: string;
  reason_text: string;
};

export type CreateInventoryDocumentPayload = InventoryDocumentEditableSnapshotPayload & {
  restaurant_id: string;
  type: 'PURCHASE' | 'WASTE' | 'INVENTORY_COUNT' | 'TRANSFER';
};

export type UpdateInventoryDocumentPayload = InventoryDocumentEditableSnapshotPayload & {
  base_revision_number: number;
  expected_updated_at: string;
  command_id: string;
};

export function createInventoryDocument(payload: CreateInventoryDocumentPayload): Promise<InventoryDocumentHeader> {
  return post('/inventory/documents/', inventoryDocumentHeaderSchema, payload);
}

export function updateInventoryDocument(
  restaurantId: string,
  documentId: string,
  payload: UpdateInventoryDocumentPayload,
): Promise<InventoryDocumentRevisionUpdate> {
  return patch(
    `/inventory/documents/${encodeURIComponent(documentId)}?${query(restaurantId)}`,
    inventoryDocumentRevisionUpdateSchema,
    payload,
  );
}

export type InventoryLifecycleExpectation = {
  expected_revision_number: number;
  expected_updated_at: string;
};

// Lifecycle helpers требуют tokens открытого detail: backend сверяет оба
// значения под row lock и не повторяет stale mutation автоматически.
export function approveInventoryDocument(
  restaurantId: string,
  documentId: string,
  expectation: InventoryLifecycleExpectation,
): Promise<InventoryDocumentHeader> {
  return post(
    `/inventory/documents/${encodeURIComponent(documentId)}/approve?${query(restaurantId)}`,
    inventoryDocumentHeaderSchema,
    expectation,
  );
}

export function postInventoryDocument(
  restaurantId: string,
  documentId: string,
  expectation: InventoryLifecycleExpectation,
): Promise<InventoryDocumentHeader> {
  return post(`/inventory/documents/${encodeURIComponent(documentId)}/post?${query(restaurantId)}`, inventoryPostingResponseSchema, expectation)
    .then((response) => response.header);
}

export function unpostInventoryDocument(
  restaurantId: string,
  documentId: string,
  expectation: InventoryLifecycleExpectation,
): Promise<InventoryDocumentHeader> {
  return post(`/inventory/documents/${encodeURIComponent(documentId)}/unpost?${query(restaurantId)}`, inventoryPostingResponseSchema, expectation)
    .then((response) => response.header);
}

export function deleteInventoryDocument(
  restaurantId: string,
  documentId: string,
  expectation: InventoryLifecycleExpectation,
): Promise<null> {
  const params = new URLSearchParams({
    restaurant_id: restaurantId,
    expected_revision_number: String(expectation.expected_revision_number),
    expected_updated_at: expectation.expected_updated_at,
  });
  return request(`/inventory/documents/${encodeURIComponent(documentId)}?${params}`, z.null(), { method: 'DELETE' });
}

export function listInventoryStockBalances(restaurantId: string): Promise<InventoryStockBalance[]> {
  return request(`/inventory/stock-balances?${query(restaurantId)}&limit=500`, z.array(inventoryStockBalanceSchema));
}

export function listInventoryValuationStates(restaurantId: string): Promise<InventoryValuationState[]> {
  return request(`/inventory/valuation-states?${query(restaurantId)}&limit=500`, z.array(inventoryValuationStateSchema));
}

export function listInventoryRecalculationJobs(restaurantId: string): Promise<InventoryRecalculationJob[]> {
  return request(`/inventory/recalculation-jobs?${query(restaurantId)}&limit=200`, z.array(inventoryRecalculationJobSchema));
}

export function listInventoryProblems(restaurantId: string): Promise<InventoryProblem[]> {
  return request(`/inventory/problems?${query(restaurantId)}&limit=200`, z.array(inventoryProblemSchema));
}

// getInventoryCalculationState — bounded read состояния живого пересчета
// ресторана; используется вкладкой техкарт, чтобы не обещать мгновенно
// пересчитанный склад после утверждения версии.
export function getInventoryCalculationState(restaurantId: string): Promise<InventoryCalculationState> {
  return request(`/inventory/calculation-state?${query(restaurantId)}`, inventoryCalculationStateSchema);
}

// triggerInventoryFullRebuild запускает фоновой полный replay. Дедупликация
// принадлежит backend и привязана к UUID v7 command_id, созданному UI.
export function triggerInventoryFullRebuild(restaurantId: string, commandId: string) {
  return request('/inventory/calculation/full-rebuild', inventoryReplayJobSummarySchema, {
    method: 'POST',
    body: JSON.stringify({ restaurant_id: restaurantId, command_id: commandId }),
  });
}

/** Bounded история фонового пересчёта явно выбранного ресторана. */
export function listInventoryReplayJobs(restaurantId: string, offset = 0) {
  return request(`/inventory/replay-jobs?${query(restaurantId)}&limit=50&offset=${offset}`, z.array(inventoryReplayJobSchema));
}

/** Повторяет только выбранный failed job; повторный submit после ошибки требует перечитать feed. */
export function retryInventoryReplayJob(restaurantId: string, jobId: string) {
  return request(`/inventory/replay-jobs/${encodeURIComponent(jobId)}/retry?${query(restaurantId)}`, inventoryReplayJobSchema, { method: 'POST' });
}
