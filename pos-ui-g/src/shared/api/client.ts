import { providerCommissionProofSchema, providerCommissionStateSchema, type ProviderCommissionConfirmation } from './providerCommissionSchemas';
import { settlementReportSchema } from './settlementReportSchema';
import { evidenceResolutionSchema, evidenceResolutionStateSchema, type EvidenceResolutionRequest, externalEvidenceSchema, externalFinancialStateSchema, externalSettlementSchema, compensationStateSchema, type ExternalCompensationConfirmation, type FullCompensationRequest, type ExternalPaymentConfirmation } from './externalPaymentSchemas';
import { z } from 'zod';
import {
  amendmentPriceApprovalSchema,
  cancelReasonSchema,
  deliveryBasketSnapshotSchema,
  deliverySettingsSchema,
  deliveryPrepResultSchema,
  type DeliveryPrepCommand,
  deliverySyncDiagnosticSchema,
  worklistPageSchema,
  type ManualOrderLine,
  fulfillmentResultSchema,
  fulfillmentSchema,
  fulfillmentViewSchema,
  manualDeliveryResultSchema,
  intakeResultSchema,
  intakeSchema,
  type CancelReasonInput,
  type DeliveryLineEdit,
  type DeliveryRecipient,
  type WorklistQuery,
} from './deliverySchemas';

import {
  catalogItemSchema,
  catalogFolderSchema,
  cashDrawerEventSchema,
  cashSessionCloseSummarySchema,
  cashSessionOpeningPreviewSchema,
  cashSessionSchema,
  closedOrderSchema,
  financialOperationSchema,
  guestTransferPreviewSchema,
  guestTransferResultSchema,
  guestProfileSchema,
  guestSearchPageSchema,
  guestVisitPageSchema,
  floorPlanSchema,
  floorSectionSchema,
  kitchenOrderQueueResponseSchema,
  kitchenProposalSchema,
  kitchenRecipeSchema,
  kitchenStopListStateSchema,
  kitchenTicketSchema,
  menuItemSchema,
  orderLineSchema,
  orderGuestSchema,
  orderSchema,
  orderPaymentDraftStateSchema,
  pricingCalculationSchema,
  outboxMessageSchema,
  eventRecoveryLookupSchema,
  pairingStatusSchema,
  paymentSchema,
  paymentMethodRefSchema,
  uiNotificationSchema,
  pinLoginResultSchema,
  precheckSchema,
  pricingPolicySchema,
  orderDiscountSchema,
  orderSurchargeSchema,
  posBehaviorSettingsSchema,
  kitchenPrintTimingResultSchema,
  uiSettingsSchema,
  menuRefreshDiffSchema,
  provisioningStatusSchema,
  printJobSchema,
  printRoutingSalesPointSchema,
  reprintDocumentSchema,
  retryFailedOutboxResultSchema,
  shiftSchema,
  startupStatusSchema,
  storageStatusSchema,
  syncStatusSchema,
  tableSchema,
  warehouseReferenceSchema,
  supplierRefSchema,
  entitlementSnapshotSchema,
  capabilityProjectionSchema,
  effectiveCurrencyProfileSchema,
  type BackendKitchenPrintTiming,
} from './schemas';
import { frontendLogger } from '../frontendLogger';

export type AuthSnapshot = {
  clientDeviceId: string;
  nodeDeviceId: string;
  restaurantId: string;
  sessionId: string;
  actorEmployeeId: string;
};

export type SelectedModifierPayload = {
  modifier_group_id: string;
  modifier_option_id: string;
  quantity: number;
};

export type CashDrawerEventType = 'cash_in' | 'cash_out' | 'no_sale' | 'cash_count';
export type InventoryDisposition = 'no_stock_effect' | 'return_to_stock' | 'write_off_waste' | 'manual_review';
export type FinancialOperationKind = 'full' | 'partial';
export type FinancialOperationItemScope = 'whole_check' | 'order_line' | 'modifier_line' | 'service_charge' | 'tip' | 'payment';
export type KitchenTicketAction = 'accept' | 'start' | 'hold' | 'ready' | 'serve' | 'recall' | 'cancel';
export type KitchenStopListUpdatePayload = {
  command_id?: string;
  stop_list_id?: string;
  warehouse_id?: string;
  catalog_item_id: string;
  available_quantity?: number;
  active: boolean;
  reason?: string;
};

export type FinancialOperationItemPayload = {
  scope: FinancialOperationItemScope;
  orderLineId?: string;
  paymentId?: string;
  quantity?: number;
  amount: number;
  currency?: string;
  taxAmount?: number;
  snapshot?: unknown;
};

export type CheckLedgerOperationPayload = {
  commandId?: string;
  reason: string;
  inventoryDisposition?: InventoryDisposition;
  operationKind?: FinancialOperationKind;
  items?: FinancialOperationItemPayload[];
};

/** Фильтры GET /financial-operations: бизнес-даты, кассовая смена (shift_id) и тип операции. */
export type FinancialOperationListQuery = {
  businessDateFrom?: string;
  businessDateTo?: string;
  shiftId?: string;
  operationType?: 'refund' | 'cancellation';
};

export type PrintJobListQuery = {
  status?: string;
  documentType?: string;
  limit?: number;
};

export type PrintRoutePayload = {
  scopeType: string;
  scopeId?: string;
  printerId: string;
  isRequired: boolean;
  sortOrder: number;
};

export type PrintAdapterDiscoveryQuery = {
  scanUsb?: boolean;
  scanNetwork?: boolean;
  scanQueues?: boolean;
  timeoutMs?: number;
};

export type CloseCashSessionPayload = {
  closingCashAmount: number;
  withdrawalMode: 'full' | 'partial';
  withdrawalAmount: number;
  varianceReason?: string;
  note?: string;
};

export type PrinterBindingPayload = {
  adapterKind?: string;
  bindingRef: string;
  displayLabel?: string;
  queueName?: string;
  driverName?: string;
};

export type PrinterQueuePayload = {
  queueName?: string;
  newQueueName?: string;
  driverName?: string;
};

export type EdgePrinterPayload = {
  name: string;
  type: 'tcp' | 'usb';
  address?: string;
  port?: number;
  cpl?: number;
  codepage?: string;
  paperCutType?: string;
};

export type UpdateEdgePrinterPayload = {
  name?: string;
  type?: 'tcp' | 'usb';
  address?: string;
  port?: number;
  cpl?: number;
  codepage?: string;
  paperCutType?: string;
  isActive?: boolean;
};

export type ClosedOrdersQuery = {
  businessDateLocal?: string;
  fromBusinessDateLocal?: string;
  toBusinessDateLocal?: string;
  shiftId?: string;
  deviceId?: string;
  checkId?: string;
  limit?: number;
  offset?: number;
};

export type POSInvalidationScope =
  | 'all'
  | 'startup'
  | 'auth_session'
  | 'staff'
  | 'entitlements'
  | 'sales_points'
  | 'menu'
  | 'payment_methods'
  | 'floor'
  | 'orders'
  | 'cash_session'
  | 'kitchen'
  | 'print'
  | 'delivery'
  | 'info_center'
  | 'sync_status';

// UINotificationRecordPayload — безопасный occurrence операторского сообщения для
// durable InfoCenter. Тексты уже локализованы и отредактированы на стороне UI;
// backend дополнительно валидирует и редактирует их перед записью.
export type UINotificationRecordPayload = {
  notificationKey: string;
  level: 'info' | 'success' | 'warning' | 'danger';
  scope: string;
  page?: string;
  source: string;
  errorCode?: string;
  title: string;
  message: string;
  supportDetails?: string;
};

export type POSInvalidationEvent = {
  id: string;
  type: 'pos.snapshot.invalidate' | 'pos.snapshot.required';
  scope: POSInvalidationScope;
  stream?: string;
  entity_id?: string;
  revision?: number;
};

const posInvalidationScopeSchema = z.enum([
  'all',
  'startup',
  'auth_session',
  'staff',
  'entitlements',
  'sales_points',
  'menu',
  'payment_methods',
  'floor',
  'orders',
  'cash_session',
  'kitchen',
  'print',
  'delivery',
  'info_center',
  'sync_status',
]);

const posInvalidationEventSchema = z.object({
  id: z.string(),
  type: z.enum(['pos.snapshot.invalidate', 'pos.snapshot.required']),
  scope: posInvalidationScopeSchema,
  stream: z.string().optional(),
  entity_id: z.string().optional(),
  revision: z.number().optional(),
});

export type ApiErrorCategory =
  | 'auth'
  | 'permission'
  | 'validation'
  | 'not_found'
  | 'conflict'
  | 'rate_limit'
  | 'server'
  | 'network'
  | 'timeout'
  | 'unexpected';

export type ApiErrorOptions = {
  status: number;
  code: string;
  messageKey: string;
  category: ApiErrorCategory;
  details?: Record<string, string>;
  correlationId?: string;
  retryable?: boolean;
};

/** cancelReasonBody переводит решение сотрудника в поля запроса; пустой комментарий не отправляется. */
function cancelReasonBody(decision: CancelReasonInput): Record<string, string> {
  const body: Record<string, string> = { reason_code: decision.code };
  const comment = decision.comment.trim();
  if (comment) body.reason = comment;
  if (decision.stockDisposition) body.stock_disposition = decision.stockDisposition;
  return body;
}

export class ApiError extends Error {
  status: number;
  code: string;
  messageKey: string;
  category: ApiErrorCategory;
  details: Record<string, string>;
  correlationId: string;
  retryable: boolean;

  constructor(options: ApiErrorOptions) {
    super(options.code);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.messageKey = options.messageKey;
    this.category = options.category;
    this.details = options.details ?? {};
    this.correlationId = options.correlationId ?? '';
    this.retryable = options.retryable ?? false;
  }
}

const backendErrorSchema = z.object({
  error: z.union([
    z.string(),
    z.object({
      code: z.string().optional(),
      message_key: z.string().optional(),
      details: z.record(z.string(), z.string()).optional(),
      correlation_id: z.string().optional(),
    }),
  ]),
});

function defaultApiBase() {
  return '/api/v1';
}

// nextCommandId creates UUIDv7 identifiers for UI commands. The operation
// purpose stays out of the opaque id so every command follows one safe format.
export function nextCommandId(_purpose: string): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);

  let timestamp = Date.now();
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = timestamp % 256;
    timestamp = Math.floor(timestamp / 256);
  }
  bytes[6] = 0x70 | (bytes[6] & 0x0f);
  bytes[8] = 0x80 | (bytes[8] & 0x3f);

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const createCommandId = nextCommandId;

function appendQueryParam(params: URLSearchParams, key: string, value: string | undefined) {
  const normalized = value?.trim();
  if (normalized) params.set(key, normalized);
}

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const configuredApiBase = viteEnv.VITE_POS_API_BASE;

export function createApiClient(getAuth: () => AuthSnapshot, base = (configuredApiBase ?? defaultApiBase()).replace(/\/$/, '')) {
  function authHeaders(initHeaders?: HeadersInit) {
    const auth = getAuth();
    const headers = new Headers(initHeaders);
    headers.set('X-Client-Device-ID', auth.clientDeviceId);
    if (auth.nodeDeviceId) headers.set('X-Node-Device-ID', auth.nodeDeviceId);
    if (auth.sessionId) headers.set('X-Session-ID', auth.sessionId);
    if (auth.actorEmployeeId) headers.set('X-Actor-Employee-ID', auth.actorEmployeeId);
    return headers;
  }

  async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}) {
    const headers = authHeaders(init.headers);
    const hasBody = init.body !== undefined && init.body !== null;
    if (hasBody && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    let response: Response;
    try {
      response = await fetch(`${base}${path}`, { ...init, headers });
    } catch (error) {
      frontendLogger.warn('api.network_unavailable', 'POS Edge network request failed', 'api', { path: path.split('?')[0] });
      throw networkApiError(error);
    }

    const data = await parseResponseBody(response);
    if (!response.ok) {
      throw apiErrorFromResponse(response, data);
    }
    try {
      return schema.parse(data);
    } catch {
      throw new ApiError({
        status: 0,
        code: 'INVALID_RESPONSE',
        messageKey: 'errors.response.invalid',
        category: 'unexpected',
      });
    }
  }

  async function requestOptional<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}) {
    try {
      return await request(path, schema.nullable(), init);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }

  return {
    streamEvents: async (
      path: '/system/events' | '/ui/events',
      onEvent: (event: POSInvalidationEvent) => void,
      signal: AbortSignal,
      diagnostics?: {
        onConnected?: () => void;
        onDisconnected?: (reason: 'completed' | 'aborted' | 'error') => void;
      },
    ) => {
      const response = await fetch(`${base}${path}`, {
        headers: authHeaders({ Accept: 'text/event-stream' }),
        signal,
      });
      if (!response.ok || !response.body) throw apiErrorFromResponse(response, await parseResponseBody(response));
      diagnostics?.onConnected?.();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      try {
        while (!signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split(/\r?\n\r?\n/);
          buffer = chunks.pop() ?? '';
          for (const chunk of chunks) {
            const data = chunk
              .split(/\r?\n/)
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trimStart())
              .join('\n');
            if (!data) continue;
            try {
              const parsed = posInvalidationEventSchema.safeParse(JSON.parse(data));
              if (parsed.success) onEvent(parsed.data);
            } catch {
              // Плохой stream frame игнорируется: следующий snapshot/reconnect восстановит состояние.
            }
          }
        }
        diagnostics?.onDisconnected?.(signal.aborted ? 'aborted' : 'completed');
      } catch (error) {
        diagnostics?.onDisconnected?.(signal.aborted ? 'aborted' : 'error');
        throw error;
      }
    },
    getEntitlements: () => request('/license/entitlements', entitlementSnapshotSchema),
    getCapabilities: async (signal?: AbortSignal) => {
      const controller = new AbortController();
      const cancel = () => controller.abort();
      if (signal?.aborted) cancel(); else signal?.addEventListener('abort', cancel, { once: true });
      const timer = setTimeout(cancel, 5_000);
      let onAbort = () => {};
      const cancellation = new Promise<never>((_resolve, reject) => {
        onAbort = () => reject(networkApiError(new DOMException('aborted', 'AbortError')));
        if (controller.signal.aborted) onAbort(); else controller.signal.addEventListener('abort', onAbort, { once: true });
      });
      const operation = async () => {
        const response = await fetch(`${base}/license/capabilities`, { headers: authHeaders(), cache: 'no-store', signal: controller.signal });
        if (controller.signal.aborted) { void response.body?.cancel().catch(() => {}); throw networkApiError(new DOMException('aborted', 'AbortError')); }
        if (!response.ok) { void response.body?.cancel().catch(() => {}); throw apiErrorFromResponse(response, null); }
        const data = await parseResponseBody(response);
        const parsed = capabilityProjectionSchema.safeParse(data);
        if (!parsed.success) throw new ApiError({ status: 0, code: 'INVALID_RESPONSE', messageKey: 'errors.response.invalid', category: 'unexpected' });
        return parsed.data;
      };
      try { return await Promise.race([operation(), cancellation]); }
      catch (error) { if (error instanceof ApiError) throw error; throw networkApiError(error); }
      finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); controller.signal.removeEventListener('abort', onAbort); }
    },
    getPairingStatus: () => request('/system/pairing-status', pairingStatusSchema),
    getStartupStatus: () => request('/system/startup-status', startupStatusSchema),
    getProvisioningStatus: () => request('/system/provisioning-status', provisioningStatusSchema),
    pinLogin: (pin: string) => request('/auth/pin-login', pinLoginResultSchema, {
      method: 'POST',
      body: JSON.stringify({
        node_device_id: getAuth().nodeDeviceId,
        client_device_id: getAuth().clientDeviceId,
        pin,
      }),
    }),
    getAuthSession: () => {
      const auth = getAuth();
      const query = new URLSearchParams({
        session_id: auth.sessionId,
        node_device_id: auth.nodeDeviceId,
        client_device_id: auth.clientDeviceId,
      });
      return request(`/auth/session?${query}`, pinLoginResultSchema);
    },
    logout: () => {
      const auth = getAuth();
      return request('/auth/logout', z.unknown(), {
        method: 'POST',
        body: JSON.stringify({
          node_device_id: auth.nodeDeviceId,
          client_device_id: auth.clientDeviceId,
          session_id: auth.sessionId,
        }),
      });
    },
    getCurrentShift: () => requestOptional(`/employee-shifts/current?${new URLSearchParams({ node_device_id: getAuth().nodeDeviceId })}`, shiftSchema),
    listRecentShifts: () => request('/employee-shifts/recent?limit=5', z.array(shiftSchema)),
    openShift: () => request('/employee-shifts/open', shiftSchema, {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: getAuth().restaurantId,
        opened_by_employee_id: getAuth().actorEmployeeId,
      }),
    }),
    closeShift: (shiftId: string) => request(`/employee-shifts/${encodeURIComponent(shiftId)}/close`, shiftSchema, {
      method: 'POST',
      body: JSON.stringify({ closed_by_employee_id: getAuth().actorEmployeeId }),
    }),
    getCurrentCashSession: () => requestOptional(`/cash-shifts/current?${new URLSearchParams({ node_device_id: getAuth().nodeDeviceId })}`, cashSessionSchema),
    getCashSessionCloseSummary: (cashSessionId: string) => request(`/cash-shifts/${encodeURIComponent(cashSessionId)}/summary`, cashSessionCloseSummarySchema),
    // getCashSessionOpeningPreview — read-only opening balance (OPEN-A), который backend
    // реально подставит в openCashSession для этой точки продаж: перенос остатка закрытия
    // предыдущей сессии либо пустой ящик. UI не пересчитывает эту сумму самостоятельно.
    getCashSessionOpeningPreview: (salesPointId?: string) => request(
      `/cash-shifts/opening-preview${salesPointId ? `?${new URLSearchParams({ sales_point_id: salesPointId })}` : ''}`,
      cashSessionOpeningPreviewSchema,
    ),
    // listCashDrawerEvents восстанавливает журнал денежного ящика после refresh POS;
    // restaurant/device scope навязывает backend по operator context, здесь только
    // аналитический фильтр по cash session и bounded пагинация.
    listCashDrawerEvents: (cashSessionId: string, limit = 100, offset = 0) => request(`/cash-drawer-events?${new URLSearchParams({ cash_session_id: cashSessionId, limit: String(limit), offset: String(offset) })}`, z.array(cashDrawerEventSchema)),
    // Durable InfoCenter терминала (TST-06). Edge SQLite является authoritative
    // хранилищем: каждая мутация возвращает актуальный bounded список записей этого
    // терминала, поэтому UI не делает отдельный read после действия оператора.
    // Scope (ресторан/терминал) навязывает backend по operator session.
    listUINotifications: () => request('/ui/notifications', z.array(uiNotificationSchema)),
    recordUINotification: (payload: UINotificationRecordPayload) => request('/ui/notifications', z.array(uiNotificationSchema), {
      method: 'POST',
      body: JSON.stringify({
        notification_key: payload.notificationKey,
        level: payload.level,
        scope: payload.scope,
        page: payload.page ?? '',
        source: payload.source,
        error_code: payload.errorCode ?? '',
        title: payload.title,
        message: payload.message,
        support_details: payload.supportDetails ?? '',
      }),
    }),
    recoverUINotification: (notificationKey: string) => request('/ui/notifications/recover', z.array(uiNotificationSchema), {
      method: 'POST',
      body: JSON.stringify({ notification_key: notificationKey }),
    }),
    markUINotificationRead: (id: string) => request(`/ui/notifications/${encodeURIComponent(id)}/read`, z.array(uiNotificationSchema), { method: 'POST' }),
    acknowledgeUINotification: (id: string) => request(`/ui/notifications/${encodeURIComponent(id)}/acknowledge`, z.array(uiNotificationSchema), { method: 'POST' }),
    deleteUINotification: (id: string) => request(`/ui/notifications/${encodeURIComponent(id)}`, z.array(uiNotificationSchema), { method: 'DELETE' }),
    clearAcknowledgedUINotifications: () => request('/ui/notifications/clear-acknowledged', z.array(uiNotificationSchema), { method: 'POST' }),
    getEffectiveCurrency: () => request('/currency', effectiveCurrencyProfileSchema),
    getPaymentMethods: () => request('/payment-methods', z.array(paymentMethodRefSchema)),
    // openCashSession больше не принимает opening amount от оператора (OPEN-A): backend
    // всегда сам вычисляет opening balance (перенос остатка либо пустой ящик).
    openCashSession: (salesPointId: string) => request('/cash-shifts/open', cashSessionSchema, {
      method: 'POST',
      body: JSON.stringify({
        command_id: nextCommandId('cash-session-open'),
        restaurant_id: getAuth().restaurantId,
        sales_point_id: salesPointId,
        opened_by_employee_id: getAuth().actorEmployeeId,
      }),
    }),
    closeCashSession: (cashSessionId: string, payload: CloseCashSessionPayload) => request(`/cash-shifts/${encodeURIComponent(cashSessionId)}/close`, cashSessionSchema, {
      method: 'POST',
      body: JSON.stringify({
        command_id: nextCommandId('cash-session-close'),
        closed_by_employee_id: getAuth().actorEmployeeId,
        closing_cash_amount: payload.closingCashAmount,
        withdrawal_mode: payload.withdrawalMode,
        withdrawal_amount: payload.withdrawalAmount,
        cashier_confirmed: true,
        variance_reason: payload.varianceReason,
        note: payload.note,
      }),
    }),
    recordCashDrawerEvent: (cashSessionId: string, eventType: CashDrawerEventType, amount: number, reason = '', note = '') => request('/cash-drawer-events', cashDrawerEventSchema, {
      method: 'POST',
      body: JSON.stringify({
        cash_session_id: cashSessionId,
        created_by_employee_id: getAuth().actorEmployeeId,
        event_type: eventType,
        amount,
        reason,
        note,
      }),
    }),
    listFloorPlans: () => request(`/floor-plans?${new URLSearchParams({ restaurant_id: getAuth().restaurantId })}`, z.array(floorPlanSchema)),
    listFloorSections: () => request(`/floor/sections?${new URLSearchParams({ restaurant_id: getAuth().restaurantId })}`, z.array(floorSectionSchema)),
    listTables: (floorPlanId: string) => request(`/tables?${new URLSearchParams({ restaurant_id: getAuth().restaurantId, floor_plan_id: floorPlanId })}`, z.array(tableSchema)),
    listMenuItems: () => request('/menu/items', z.array(menuItemSchema)),
    getSettlementReport: (from: string, to: string) => request(`/reports/settlements?${new URLSearchParams({ business_date_from: from, business_date_to: to })}`, settlementReportSchema),
    getEvidenceResolution: (id: string, deliveryId: string) => request(`/delivery/financial-evidence/${encodeURIComponent(id)}/resolution?${new URLSearchParams({ delivery_order_id: deliveryId })}`, evidenceResolutionStateSchema),
    resolveExternalEvidence: (id: string, payload: EvidenceResolutionRequest, commandId: string) => request(`/delivery/financial-evidence/${encodeURIComponent(id)}/resolution`, evidenceResolutionSchema, {
      method: 'POST', body: JSON.stringify({ ...payload, command_id: commandId }),
    }),
    listExternalEvidence: () => request('/delivery/financial-evidence?limit=100', z.array(externalEvidenceSchema)),
    getProviderCommission: (id: string) => request(`/delivery/orders/${encodeURIComponent(id)}/provider-commission`, providerCommissionStateSchema),
    listProviderCommissions: (offset = 0) => request(`/reports/provider-commissions?limit=50&offset=${offset}`, z.array(providerCommissionStateSchema)),
    confirmProviderCommission: (id: string, payload: ProviderCommissionConfirmation, commandId: string) => request(`/delivery/orders/${encodeURIComponent(id)}/provider-commission/confirm`, providerCommissionProofSchema, {
      method: 'POST', body: JSON.stringify({ ...payload, command_id: commandId }),
    }),
    getExternalFinancialState: (id: string) => request(`/delivery/orders/${encodeURIComponent(id)}/financial-state`, externalFinancialStateSchema),
    confirmExternalPayment: (id: string, payload: ExternalPaymentConfirmation, commandId: string) => request(`/delivery/orders/${encodeURIComponent(id)}/external-payments/confirm`, externalSettlementSchema, {
      method: 'POST', body: JSON.stringify({ ...payload, command_id: commandId }),
    }),
    confirmExternalCompensation: (id: string, payload: ExternalCompensationConfirmation, commandId: string) => request(`/delivery/orders/${encodeURIComponent(id)}/external-refunds/confirm`, externalSettlementSchema, {
      method: 'POST', body: JSON.stringify({ ...payload, command_id: commandId }),
    }),
    requestFullCompensation: (id: string, payload: FullCompensationRequest, commandId: string) => request(`/delivery/orders/${encodeURIComponent(id)}/compensations`, compensationStateSchema, {
      method: 'POST', body: JSON.stringify({ ...payload, command_id: commandId }),
    }),
    confirmRestaurantCompensation: (id: string, reason: string, commandId: string) => request(`/delivery/compensations/${encodeURIComponent(id)}/confirm-restaurant`, compensationStateSchema, {
      method: 'POST', body: JSON.stringify({ reason, command_id: commandId }),
    }),
    getDeliveryIntake: (id: string) => request(`/delivery/intakes/${encodeURIComponent(id)}`, intakeSchema),
    listDeliveryIntakes: () => request('/delivery/intakes?waiting=true&limit=50', z.array(intakeSchema).nullable().transform((items) => items ?? [])),
    acceptDeliveryIntake: (id: string, version: number, commandId: string) => request(`/delivery/intakes/${encodeURIComponent(id)}/accept`, intakeResultSchema, {
      method: 'POST', body: JSON.stringify({ command_id: commandId, expected_version: version }),
    }),
    rejectDeliveryIntake: (id: string, version: number, decision: CancelReasonInput, commandId: string) => request(`/delivery/intakes/${encodeURIComponent(id)}/reject`, intakeResultSchema, {
      method: 'POST', body: JSON.stringify({ command_id: commandId, expected_version: version, ...cancelReasonBody(decision) }),
    }),
    approveDeliveryIntakePrice: (id: string, version: number, hash: string, reason: string, managerPin: string, commandId: string) => request(`/delivery/intakes/${encodeURIComponent(id)}/price-approval`, intakeResultSchema, {
      method: 'POST', body: JSON.stringify({ command_id: commandId, expected_version: version, price_hash: hash, reason, manager_pin: managerPin }),
    }),
    getDeliveryWorklist: (query: WorklistQuery = {}) => {
      const params = new URLSearchParams();
      query.states?.forEach((state) => params.append('state', state));
      if (query.mode) params.set('mode', query.mode);
      if (query.kind) params.set('kind', query.kind);
      if (query.q?.trim()) params.set('q', query.q.trim());
      if (query.dateFrom) params.set('date_from', query.dateFrom);
      if (query.dateTo) params.set('date_to', query.dateTo);
      if (query.includeClosed) params.set('include_closed', 'true');
      if (query.cursor) params.set('cursor', query.cursor);
      if (query.limit) params.set('limit', String(query.limit));
      const suffix = params.toString();
      return request(`/delivery/worklist${suffix ? `?${suffix}` : ''}`, worklistPageSchema);
    },
    listActiveDeliveryFulfillments: () => request('/delivery/fulfillments?limit=100', z.array(fulfillmentSchema).nullable().transform((items) => items ?? [])),
    getOrderFulfillment: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/fulfillment`, fulfillmentViewSchema),
    createManualDeliveryOrder: (recipient: DeliveryRecipient, readyAt: string, commandId: string, mode: 'delivery' | 'pickup' = 'delivery', extras?: { asap?: boolean; lines?: ManualOrderLine[]; guestProfileId?: string }) => request('/delivery/orders', manualDeliveryResultSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: commandId, fulfillment_mode: mode, ready_at: readyAt, recipient, asap: extras?.asap, lines: extras?.lines, guest_profile_id: extras?.guestProfileId }),
    }),
    resolveManualDeliveryOrder: (commandId: string) => request(`/delivery/orders/commands/${encodeURIComponent(commandId)}`, manualDeliveryResultSchema),
    getDeliveryBasket: (id: string) => request(`/delivery/fulfillments/${encodeURIComponent(id)}/basket`, deliveryBasketSnapshotSchema),
    changeDeliveryBasket: (id: string, version: number, revision: number, lines: DeliveryLineEdit[], commandId: string) => request(`/delivery/fulfillments/${encodeURIComponent(id)}/basket`, fulfillmentResultSchema, {
      method: 'PUT', body: JSON.stringify({ command_id: commandId, expected_version: version, expected_revision: revision, lines }),
    }),
    changeDeliveryRecipient: (id: string, version: number, recipient: DeliveryRecipient, commandId: string) => request(`/delivery/fulfillments/${encodeURIComponent(id)}/recipient`, fulfillmentResultSchema, {
      method: 'PUT', body: JSON.stringify({ command_id: commandId, expected_version: version, recipient }),
    }),
    changeDeliveryReadyAt: (id: string, version: number, readyAt: string, commandId: string) => request(`/delivery/fulfillments/${encodeURIComponent(id)}/ready-at`, fulfillmentResultSchema, {
      method: 'PUT', body: JSON.stringify({ command_id: commandId, expected_version: version, ready_at: readyAt }),
    }),
    // Для cancel и report_problem backend требует код причины из справочника; решение о
    // списании принимает backend (для причин `ask` — по выбору сотрудника).
    applyDeliveryFulfillmentAction: (id: string, version: number, action: string, reason: string, commandId: string, decision?: CancelReasonInput) => request(`/delivery/fulfillments/${encodeURIComponent(id)}/actions`, fulfillmentResultSchema, {
      method: 'POST', body: JSON.stringify({ command_id: commandId, expected_version: version, action, ...(decision ? cancelReasonBody(decision) : { reason }) }),
    }),
    listDeliveryCancelReasons: () => request('/delivery/cancel-reasons', z.array(cancelReasonSchema).nullable().transform((items) => items ?? [])),
    getDeliverySettings: () => request('/delivery/settings', deliverySettingsSchema),
    // Повтор неизвестного исхода отправляет тот же command_id и исходный CAS.
    setDeliveryPrep: (command: DeliveryPrepCommand) => request('/delivery/prep-override', deliveryPrepResultSchema, { method: 'PUT', body: JSON.stringify(command) }),
    listAmendmentPriceApprovals: () => request('/delivery/amendments/price-approvals?limit=50', z.array(amendmentPriceApprovalSchema).nullable().transform((items) => items ?? [])),
    decideAmendmentPrice: (id: string, hash: string, decision: 'approve' | 'reject', reason: string, managerPin: string, commandId: string) => request(`/delivery/amendments/${encodeURIComponent(id)}/price-approval`, z.unknown(), {
      method: 'POST', body: JSON.stringify({ command_id: commandId, comparison_hash: hash, decision, reason, manager_pin: managerPin }),
    }),
    getDeliverySyncDiagnostic: (id: string) => requestOptional(`/delivery/orders/${encodeURIComponent(id)}/sync-diagnostic`, deliverySyncDiagnosticSchema),
    listCatalogItems: () => request('/catalog/items', z.array(catalogItemSchema)),
    listCatalogFolders: () => request('/catalog/folders', z.array(catalogFolderSchema)),
    getCurrentOrderByTable: (tableId: string) => requestOptional(`/orders/current?${new URLSearchParams({ table_id: tableId })}`, orderSchema),
    getOrderBehavior: () => request('/orders/behavior', posBehaviorSettingsSchema),
    // command_id становится mutation_id, который Cloud возвращает эхом; повтор безопасен.
    setKitchenPrintTiming: (value: BackendKitchenPrintTiming, commandId: string) => request('/settings/kitchen-print-timing', kitchenPrintTimingResultSchema, {
      method: 'PUT', body: JSON.stringify({ command_id: commandId, kitchen_print_timing: value }),
    }),
    getUISettings: () => request('/ui/settings', uiSettingsSchema),
    listActiveOrders: () => request('/orders/active', z.array(orderSchema)),
    listActiveOrdersBySection: (sectionId: string) => request(`/orders/active?${new URLSearchParams({ section_id: sectionId })}`, z.array(orderSchema)),
    listActiveOrdersByFloorPlan: (floorPlanId: string) => request(`/orders/active?${new URLSearchParams({ floor_plan_id: floorPlanId })}`, z.array(orderSchema)),
    getOrder: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}`, orderSchema),
    searchGuests: (query: string, after = '') => request(`/guests?${new URLSearchParams({ query, after, limit: '20' })}`, guestSearchPageSchema),
    createGuestProfile: (displayName: string, phone: string) => request('/guests', guestProfileSchema, {
      method: 'POST',
      body: JSON.stringify({ display_name: displayName, contacts: phone ? [{ kind: 'phone', value: phone }] : [] }),
    }),
    getGuestVisits: (profileId: string, offset = 0) => request(`/guests/${encodeURIComponent(profileId)}/visits?${new URLSearchParams({ limit: '20', offset: String(offset) })}`, guestVisitPageSchema),
    setOrderGuestProfile: (orderId: string, guestId: string, profileId: string, displayLabel: string) => request(`/orders/${encodeURIComponent(orderId)}/guests/${encodeURIComponent(guestId)}/profile`, orderGuestSchema, {
      method: 'PUT',
      body: JSON.stringify({ command_id: createCommandId('order-guest-profile'), guest_profile_id: profileId, display_label: displayLabel }),
    }),
    addOrderGuest: (orderId: string, displayLabel = '') => request(`/orders/${encodeURIComponent(orderId)}/guests`, orderGuestSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: createCommandId('order-guest-add'), display_label: displayLabel }),
    }),
    assignOrderLineGuest: (orderId: string, lineId: string, guestId: string) => request(`/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(lineId)}/guest`, orderLineSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: createCommandId('order-line-guest'), order_guest_id: guestId }),
    }),
    previewGuestTransfer: (orderId: string, guestId: string) => request(`/orders/${encodeURIComponent(orderId)}/guests/${encodeURIComponent(guestId)}/transfer-preview`, guestTransferPreviewSchema),
    transferGuestForPayment: (orderId: string, guestId: string, expectedVersion: number, previewHash: string, commandId: string) => request(`/orders/${encodeURIComponent(orderId)}/guests/${encodeURIComponent(guestId)}/transfer`, guestTransferResultSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: commandId, expected_version: expectedVersion, preview_hash: previewHash }),
    }),
    saveOrderPaymentDrafts: (orderId: string, drafts: Array<{ id: string; method: string; amount: number }>) => request(`/orders/${encodeURIComponent(orderId)}/payment-drafts`, orderPaymentDraftStateSchema, {
      method: 'PUT',
      body: JSON.stringify({
        command_id: nextCommandId('order-payment-drafts'),
        drafts,
      }),
    }),
    getOrderPricing: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/pricing`, pricingCalculationSchema),
    createOrder: (tableId: string, tableName: string, guestCount: number) => request('/orders', orderSchema, {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: getAuth().restaurantId,
        table_id: tableId,
        table_name: tableName,
        guest_count: guestCount,
      }),
    }),
    createCounterOrder: () => request('/orders', orderSchema, {
      method: 'POST',
      body: JSON.stringify({ restaurant_id: getAuth().restaurantId, guest_count: 1 }),
    }),
    counterPayment: (orderId: string, method: string, amount: number, currency: string, commandId = createCommandId('counter-payment'), draftId = '') => request(`/orders/${encodeURIComponent(orderId)}/counter-payment`, paymentSchema, {
      method: 'POST',
      body: JSON.stringify({
        command_id: commandId,
        draft_id: draftId || undefined,
        method,
        amount,
        currency,
        provider_name: method === 'card' ? 'trusted_manual' : undefined,
      }),
    }),
    addOrderLine: (orderId: string, menuItemId: string, quantity = 1, selectedModifiers: SelectedModifierPayload[] = []) => request(`/orders/${encodeURIComponent(orderId)}/lines`, orderLineSchema, {
      method: 'POST',
      body: JSON.stringify({ menu_item_id: menuItemId, quantity, selected_modifiers: selectedModifiers }),
    }),
    changeOrderLineQuantity: (orderId: string, lineId: string, quantity: number) => request(`/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(lineId)}`, orderLineSchema, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
    updateOrderLineDetails: (orderId: string, lineId: string, course: string, comment: string) => request(`/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(lineId)}/details`, orderLineSchema, {
      method: 'PATCH',
      body: JSON.stringify({ course, comment }),
    }),
    updateOrderLineModifiers: (orderId: string, lineId: string, selectedModifiers: SelectedModifierPayload[]) => request(`/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(lineId)}/modifiers`, orderLineSchema, {
      method: 'PATCH',
      body: JSON.stringify({ selected_modifiers: selectedModifiers }),
    }),
    voidOrderLine: (orderId: string, lineId: string, reason: string) => request(`/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(lineId)}/void`, orderLineSchema, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
    deleteOrder: (orderId: string, managerPin: string, reason: string) => request(`/orders/${encodeURIComponent(orderId)}/delete`, orderSchema, {
      method: 'POST',
      body: JSON.stringify({ manager_pin: managerPin, reason }),
    }),
    dryRunMenuRefresh: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/menu-refresh/dry-run`, menuRefreshDiffSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    applyMenuRefresh: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/menu-refresh/apply`, orderSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    listActivePricingPolicies: () => request('/pricing/policies', z.array(pricingPolicySchema)),
    applyDiscountPolicy: (orderId: string, pricingPolicyId: string, orderLineId = '', reason = '') => request(`/orders/${encodeURIComponent(orderId)}/discounts`, orderDiscountSchema, {
      method: 'POST',
      body: JSON.stringify({ pricing_policy_id: pricingPolicyId, order_line_id: orderLineId, reason }),
    }),
    removeDiscount: (orderId: string, discountId: string, reason: string) => request(`/orders/${encodeURIComponent(orderId)}/discounts/${encodeURIComponent(discountId)}`, pricingCalculationSchema, {
      method: 'DELETE',
      body: JSON.stringify({ reason }),
    }),
    applySurchargePolicy: (orderId: string, pricingPolicyId: string, reason = '') => request(`/orders/${encodeURIComponent(orderId)}/surcharges`, orderSurchargeSchema, {
      method: 'POST',
      body: JSON.stringify({ pricing_policy_id: pricingPolicyId, reason }),
    }),
    listPrechecksByOrder: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/prechecks`, z.array(precheckSchema)),
    issuePrecheck: (orderId: string) => request(`/orders/${encodeURIComponent(orderId)}/precheck`, precheckSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    cancelPrecheck: (precheckId: string, managerPin: string, cancellationReason: string) => request(`/prechecks/${encodeURIComponent(precheckId)}/cancel`, precheckSchema, {
      method: 'POST',
      body: JSON.stringify({ manager_pin: managerPin, cancellation_reason: cancellationReason }),
    }),
    reprintPrecheck: (precheckId: string) => request(`/prechecks/${encodeURIComponent(precheckId)}/reprint`, reprintDocumentSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    capturePrecheckPayment: (precheckId: string, method: string, amount: number, currency: string, commandId = createCommandId('precheck-payment'), draftId = '') => request(`/prechecks/${encodeURIComponent(precheckId)}/payments`, paymentSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: commandId, draft_id: draftId || undefined, method, amount, currency, provider_name: method === 'card' ? 'trusted_manual' : undefined }),
    }),
    resolveCapturedPayment: (commandId: string) => request(`/payments/resolve?${new URLSearchParams({ command_id: commandId })}`, paymentSchema),
    getCheck: (checkId: string) => request(`/checks/${encodeURIComponent(checkId)}`, z.unknown()),
    // Журнал возвратов и отмен ресторана (право pos.check.view); фильтры — параметры backend.
    listFinancialOperations: (query: FinancialOperationListQuery, limit = 50, offset = 0) => {
      const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      if (query.businessDateFrom) params.set('business_date_from', query.businessDateFrom);
      if (query.businessDateTo) params.set('business_date_to', query.businessDateTo);
      if (query.shiftId) params.set('shift_id', query.shiftId);
      if (query.operationType) params.set('operation_type', query.operationType);
      return request(`/financial-operations?${params}`, z.array(financialOperationSchema));
    },
    listFinancialOperationsByCheck: (checkId: string, limit = 50, offset = 0) => request(`/checks/${encodeURIComponent(checkId)}/financial-operations?${new URLSearchParams({ limit: String(limit), offset: String(offset) })}`, z.array(financialOperationSchema)),
    reprintCheck: (checkId: string) => request(`/checks/${encodeURIComponent(checkId)}/reprint`, reprintDocumentSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    listClosedOrders: (query: number | ClosedOrdersQuery = 50, offset = 0) => {
      const params = new URLSearchParams();
      if (typeof query === 'number') {
        params.set('limit', String(query));
        params.set('offset', String(offset));
      } else {
        appendQueryParam(params, 'business_date_local', query.businessDateLocal);
        appendQueryParam(params, 'from_business_date_local', query.fromBusinessDateLocal);
        appendQueryParam(params, 'to_business_date_local', query.toBusinessDateLocal);
        appendQueryParam(params, 'shift_id', query.shiftId);
        appendQueryParam(params, 'device_id', query.deviceId);
        appendQueryParam(params, 'check_id', query.checkId);
        if (query.limit !== undefined) params.set('limit', String(query.limit));
        if (query.offset !== undefined) params.set('offset', String(query.offset));
      }
      const suffix = params.toString();
      return request(`/orders/closed${suffix ? `?${suffix}` : ''}`, z.array(closedOrderSchema));
    },
    refundPayment: (paymentId: string, reason: string) => request(`/payments/${encodeURIComponent(paymentId)}/refund`, financialOperationSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: createCommandId('payment-refund'), reason }),
    }),
    recordCheckRefund: (checkId: string, payload: CheckLedgerOperationPayload) => request(`/checks/${encodeURIComponent(checkId)}/refunds`, financialOperationSchema, {
      method: 'POST',
      body: JSON.stringify(mapLedgerPayload(payload, 'check-refund')),
    }),
    recordCheckCancellation: (checkId: string, payload: CheckLedgerOperationPayload) => request(`/checks/${encodeURIComponent(checkId)}/cancellations`, financialOperationSchema, {
      method: 'POST',
      body: JSON.stringify(mapLedgerPayload(payload, 'check-cancellation')),
    }),
    getSyncStatus: () => request('/sync/status', syncStatusSchema),
    listSyncOutbox: (limit = 5) => request(`/sync/outbox?limit=${limit}`, z.array(outboxMessageSchema)),
    getStorageStatus: () => request('/storage/status', storageStatusSchema),
    retryFailedOutbox: () => request('/sync/retry-failed', retryFailedOutboxResultSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    listPrintRoutingSalesPoints: () => request('/print-routing/sales-points', z.array(printRoutingSalesPointSchema)),
    getWaiterContext: () => request('/waiter/context', z.object({ restaurant_id: z.string(), employee_id: z.string() })),
    listPrintJobs: (query: PrintJobListQuery = {}) => {
      const params = new URLSearchParams();
      if (query.status) params.set('status', query.status);
      if (query.documentType) params.set('document_type', query.documentType);
      params.set('limit', String(query.limit ?? 30));
      return request(`/print/jobs?${params}`, z.array(printJobSchema));
    },
    getPrintJob: (jobId: string) => request(`/print/jobs/${encodeURIComponent(jobId)}`, printJobSchema),
    retryPrintJob: (jobId: string) => request(`/print/jobs/${encodeURIComponent(jobId)}/retry`, printJobSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
    listKitchenOrderQueue: (query: { status?: string; station?: string; limit?: number; offset?: number } = {}) => {
      const params = new URLSearchParams();
      if (query.status) params.set('status', query.status);
      if (query.station) params.set('station', query.station);
      params.set('limit', String(query.limit ?? 50));
      params.set('offset', String(query.offset ?? 0));
      return request(`/kitchen/order-queue?${params}`, kitchenOrderQueueResponseSchema);
    },
    listKitchenTickets: (query: { status?: string; station?: string; limit?: number; offset?: number } = {}) => {
      const params = new URLSearchParams();
      if (query.status) params.set('status', query.status);
      if (query.station) params.set('station', query.station);
      params.set('limit', String(query.limit ?? 50));
      params.set('offset', String(query.offset ?? 0));
      return request(`/kitchen/tickets?${params}`, z.array(kitchenTicketSchema));
    },
    changeKitchenTicketStatus: (ticketId: string, action: KitchenTicketAction) => request(`/kitchen/tickets/${encodeURIComponent(ticketId)}/${action}`, kitchenTicketSchema, {
      method: 'POST',
      body: JSON.stringify({ command_id: nextCommandId(`kitchen-${action}`) }),
    }),
    submitKitchenStockReceipt: (payload: unknown) => request('/kitchen/stock-receipts', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    submitKitchenInventoryCount: (payload: unknown) => request('/kitchen/inventory-counts', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    submitKitchenWriteOff: (payload: unknown) => request('/kitchen/stock-write-offs', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    submitKitchenProduction: (payload: unknown) => request('/kitchen/productions', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    listInventoryWarehouses: () => request('/inventory/warehouses', z.array(warehouseReferenceSchema)),
    listInventorySuppliers: () => request('/inventory/suppliers', z.array(supplierRefSchema)),
    submitStockTransfer: (payload: unknown) => request('/inventory/transfers', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    listKitchenStopList: () => request('/kitchen/stop-list', z.array(kitchenStopListStateSchema)),
    submitKitchenStopListUpdate: (payload: KitchenStopListUpdatePayload) => request('/kitchen/stop-list-updates', z.unknown(), {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        command_id: payload.command_id ?? nextCommandId('stop-list-update'),
      }),
    }),
    getKitchenRecipe: (catalogItemId: string) => request(`/kitchen/catalog/items/${encodeURIComponent(catalogItemId)}/recipe`, kitchenRecipeSchema),
    submitCatalogSuggestion: (payload: unknown) => request('/kitchen/catalog-suggestions', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    submitRecipeSuggestion: (payload: unknown) => request('/kitchen/recipe-suggestions', z.unknown(), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    listKitchenProposals: (query: { kind?: string; status?: string; limit?: number; offset?: number } = {}) => {
      const params = new URLSearchParams();
      if (query.kind) params.set('kind', query.kind);
      if (query.status) params.set('status', query.status);
      params.set('limit', String(query.limit ?? 50));
      params.set('offset', String(query.offset ?? 0));
      return request(`/kitchen/proposals?${params}`, z.array(kitchenProposalSchema));
    },
  };
}

async function parseResponseBody(response: Response) {
  const text = await response.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    if (!response.ok) return null;
    throw new ApiError({
      status: response.status,
      code: 'INVALID_JSON',
      messageKey: 'errors.response.invalid',
      category: 'unexpected',
      correlationId: response.headers.get('X-Request-ID') ?? '',
    });
  }
}

function apiErrorFromResponse(response: Response, data: unknown) {
  const parsed = backendErrorSchema.safeParse(data);
  const errorValue = parsed.success ? parsed.data.error : null;
  const structured = typeof errorValue === 'object' && errorValue !== null ? errorValue : null;
  const code = structured?.code ?? codeForStatus(response.status);
  return new ApiError({
    status: response.status,
    code,
    messageKey: structured?.message_key ?? messageKeyForStatus(response.status),
    category: categoryForStatusAndCode(response.status, code),
    details: structured?.details,
    correlationId: structured?.correlation_id ?? response.headers.get('X-Request-ID') ?? '',
    retryable: isRetryable(response.status),
  });
}

function networkApiError(error: unknown) {
  const aborted = typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError';
  return new ApiError({
    status: 0,
    code: aborted ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
    messageKey: aborted ? 'errors.network.timeout' : 'errors.network.unavailable',
    category: aborted ? 'timeout' : 'network',
    retryable: true,
  });
}

function codeForStatus(status: number) {
  switch (status) {
    case 400:
    case 422:
      return 'VALIDATION_FAILED';
    case 401:
      return 'SESSION_REQUIRED';
    case 403:
      return 'PERMISSION_DENIED';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 429:
      return 'RATE_LIMITED';
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN_ERROR';
  }
}

function messageKeyForStatus(status: number) {
  switch (status) {
    case 400:
    case 422:
      return 'errors.validation';
    case 401:
      return 'errors.session.required';
    case 403:
      return 'errors.permission';
    case 404:
      return 'errors.not_found';
    case 409:
      return 'errors.conflict';
    case 429:
      return 'errors.rateLimit';
    default:
      return status >= 500 ? 'errors.server' : 'errors.unknown';
  }
}

function categoryForStatusAndCode(status: number, code: string): ApiErrorCategory {
  if (status === 401 || code.startsWith('SESSION_')) return 'auth';
  if (status === 403) return 'permission';
  if (status === 400 || status === 422) return 'validation';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'server';
  return 'unexpected';
}

function isRetryable(status: number) {
  return status === 0 || status === 429 || status >= 500;
}

function mapLedgerPayload(payload: CheckLedgerOperationPayload, prefix: string) {
  return {
    command_id: payload.commandId ?? nextCommandId(prefix),
    operation_kind: payload.operationKind ?? 'full',
    inventory_disposition: payload.inventoryDisposition ?? 'no_stock_effect',
    reason: payload.reason.trim(),
    items: payload.items?.map((item) => ({
      scope: item.scope,
      order_line_id: item.orderLineId,
      payment_id: item.paymentId,
      quantity: item.quantity,
      amount: item.amount,
      currency: item.currency,
      tax_amount: item.taxAmount,
      snapshot: item.snapshot,
    })),
  };
}

function mapPrintRoutePayload(payload: PrintRoutePayload) {
  return {
    scope_type: payload.scopeType,
    scope_id: payload.scopeId,
    printer_id: payload.printerId,
    is_required: payload.isRequired,
    sort_order: payload.sortOrder,
  };
}

export type PosApiClient = ReturnType<typeof createApiClient>;
