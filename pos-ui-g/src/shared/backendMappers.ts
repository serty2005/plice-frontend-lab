import type {
  CashDrawerEvent,
  CashSession,
  ClosedOrder,
  EmployeeShift,
  FinancialOperation,
  FloorPlan,
  MenuFolder,
  MenuItem,
  Order,
  OrderLine,
  Payment,
  PricingPolicy,
  SelectedModifier,
  Table,
} from '../types';
import { permissions as permissionCatalog } from '../types';
import type {
  BackendActorContext,
  BackendCashDrawerEvent,
  BackendCashSession,
  BackendCatalogFolder,
  BackendClosedOrder,
  BackendFinancialOperation,
  BackendFloorPlan,
  BackendMenuItem,
  BackendOrder,
  BackendOrderLine,
  BackendPayment,
  BackendPrecheck,
  BackendPricingPolicy,
  BackendShift,
  BackendSyncStatus,
  BackendTable,
} from './api/schemas';
import type { Messages } from './i18n/ru';

export type InventoryDisposition = 'no_stock_effect' | 'return_to_stock' | 'write_off_waste' | 'manual_review';

export function mapFloorPlan(floorPlan: BackendFloorPlan): FloorPlan {
  return {
    id: floorPlan.id,
    name: floorPlan.name,
  };
}

export function mapTable(table: BackendTable, activeOrder?: BackendOrder | null): Table {
  return {
    id: table.id,
    number: extractTableNumber(table.name),
    name: table.name,
    floorPlanId: table.floor_plan_id,
    sectionId: table.section_id,
    isDefault: table.is_default,
    layout: table.layout ? {
      xPercent: Number(table.layout.x_percent), yPercent: Number(table.layout.y_percent),
      widthPercent: Number(table.layout.width_percent), heightPercent: Number(table.layout.height_percent),
      shape: table.layout.shape, rotationDegrees: table.layout.rotation_degrees,
    } : null,
    status: activeOrder ? 'occupied' : 'free',
    currentOrderId: activeOrder?.id,
    activeOrderSum: activeOrder?.total ?? 0,
    guestsCount: activeOrder?.guest_count ?? 0,
  };
}

export function mapCatalogFolder(folder: BackendCatalogFolder): MenuFolder {
  return {
    id: folder.id,
    parentId: folder.parent_id || undefined,
    name: folder.name,
    sortOrder: folder.sort_order ?? 0,
    active: folder.active ?? true,
  };
}

export function mapMenuItem(item: BackendMenuItem): MenuItem {
  return {
    id: item.id,
    catalogItemId: item.catalog_item_id,
    saleProperties: mapMenuSaleProperties(item.sale_properties),
    sourceConnectionId: item.source_connection_id ?? '',
    quarantined: item.quarantined ?? false,
    name: item.name,
    price: item.price,
    currency: item.currency,
    category: item.item_type === 'service' ? 'services' : item.item_type,
    folderId: item.folder_id ?? '',
    ...mapMenuAvailability(item),
    modifierGroups: item.modifier_groups
      .filter((group) => group.active)
      .map((group) => ({
        id: group.id,
        name: group.name,
        minRequired: group.required ? Math.max(1, group.min_count) : group.min_count,
        maxAllowed: group.max_count,
        options: group.options
          .filter((option) => option.active)
          .map((option) => ({
            id: option.id,
            name: option.name,
            price: option.price_minor,
          })),
      })),
  };
}

function mapMenuAvailability(item: BackendMenuItem): Pick<MenuItem, 'isAvailable' | 'singleUnitPerLine' | 'stopListActive' | 'stopListBlocked' | 'stopListAvailableQuantity'> {
  return {
    // U1b2 receiver/readback не включает POS publication/durable capture U2.
    isAvailable: item.active && !item.stop_list_blocked && !item.sale_properties,
    singleUnitPerLine: item.single_unit_per_line ?? false,
    stopListActive: item.stop_list_active ?? false,
    stopListBlocked: item.stop_list_blocked ?? false,
    stopListAvailableQuantity: item.stop_list_available_quantity,
  };
}

function mapMenuSaleProperties(properties: BackendMenuItem['sale_properties']): MenuItem['saleProperties'] {
  if (!properties) return undefined;
  return {
    version: properties.version,
    unitCode: properties.unit_code,
    itemType: properties.item_type,
    financialLineKind: properties.financial_line_kind,
    singleUnitPerLine: properties.single_unit_per_line,
    qrConfirmationEnabled: properties.qr_confirmation_enabled,
    validityMode: properties.validity_mode,
    validityExpiresAt: properties.validity_expires_at,
  };
}

export function mapPricingPolicy(policy: BackendPricingPolicy): PricingPolicy {
  return {
    id: policy.id,
    kind: policy.kind,
    name: policy.name,
    scope: policy.scope,
    amountKind: policy.amount_kind,
    amount: policy.amount_minor,
    valueBasisPoints: policy.value_basis_points,
    applicationIndex: policy.application_index,
    requiresPermission: policy.requires_permission || undefined,
  };
}

export function mapOrder(order: BackendOrder, activePrecheck?: BackendPrecheck | null): Order {
  const precheckIssued = order.status === 'locked' || activePrecheck?.status === 'issued';
  // Остаток к оплате авторитетно живет в активном precheck (а после закрытия — в check):
  // именно против него backend проверяет запрет переплаты при capture, поэтому UI не
  // считает его сам из order.total, пока есть backend-проекция.
  const paidTotal = activePrecheck?.paid_total ?? order.check?.paid_total ?? 0;
  const remainingTotal = activePrecheck?.remaining_total ?? order.check?.remaining_total ?? order.total;
  return {
    id: order.id,
    version: order.version,
    purpose: order.purpose,
    sourceOrderId: order.source_order_id ?? undefined,
    guestTransferAllowed: order.guest_transfer_allowed,
    commercialExpansionAllowed: order.commercial_expansion_allowed,
    guests: (order.guests ?? []).map((guest) => ({
      id: guest.id,
      sequenceNo: guest.sequence_no,
      displayLabel: guest.display_label,
      guestProfileId: guest.guest_profile_id ?? undefined,
    })),
    shortId: shortId(order.edge_order_id || order.id),
    tableId: order.table_id,
    tableName: visibleTableName(order.table_name),
    status: precheckIssued ? 'precheck_issued' : order.status === 'closed' ? 'closed' : 'open',
    lines: order.lines.filter((line) => line.status === 'active').map(mapOrderLine),
    subtotal: order.subtotal,
    tax: order.tax_total,
    discount: order.discount_total,
    surcharge: order.surcharge_total,
    total: order.total,
    paidTotal,
    remainingTotal,
    currency: order.check?.currency_code ?? order.lines[0]?.currency_code ?? '',
    precheckTime: activePrecheck?.issued_at,
    precheckBy: activePrecheck?.cancelled_by_employee_id ?? undefined,
    payments: order.check?.payments?.map(mapPayment) ?? [],
    openedAt: formatTime(order.opened_at),
    openedAtIso: order.opened_at,
    waiterName: order.shift_id,
    reversedFromOrderId: order.reversed_from_order_id ?? undefined,
    reversalOperationId: order.reversal_operation_id ?? undefined,
  };
}

export function mapClosedOrder(order: BackendClosedOrder, messages: Messages, operations: BackendFinancialOperation[] = []): ClosedOrder {
  const check = order.check;
  const payment = check?.payments?.find((item) => item.status === 'captured') ?? check?.payments?.[0];
  // Возврат не мутирует закрытый чек, поэтому состояние компенсации приходит отдельной
  // backend-проекцией (compensation_state); check.status оставлен как совместимый источник.
  const status = order.compensation_state === 'refunded' || check?.status === 'refunded'
    ? 'refunded'
    : order.compensation_state === 'cancelled' || order.status === 'cancelled'
      ? 'cancelled'
      : 'closed';
  return {
    id: check?.id ?? order.id,
    shortId: shortId(check?.id ?? order.id),
    tableName: visibleTableName(order.table_name),
    total: check?.total ?? order.total,
    currency: check?.currency_code ?? '',
    paymentMethod: payment?.method ?? 'cash',
    payments: check?.payments?.map(mapPayment) ?? [],
    closedAt: order.closed_at ?? check?.closed_at ?? order.opened_at,
    operator: payment?.shift_id ?? '',
    status,
    originalShiftId: payment?.shift_id ?? '',
    lines: extractClosedOrderLines(check?.snapshot),
    refundReason: order.compensation_reason ?? undefined,
    refundedAmount: order.refunded_amount,
    reopenedOrderId: order.reopened_order_id ?? undefined,
    operations: operations.map((operation) => mapFinancialOperation(operation, messages)),
  };
}

function visibleTableName(tableName: string | undefined): string | undefined {
  return tableName && tableName !== '__counter__' ? tableName : undefined;
}

export function mapPayment(payment: BackendPayment): Payment {
  return {
    id: payment.id,
    method: payment.method,
    amount: payment.amount,
    currency: payment.currency,
    timestamp: payment.created_at,
  };
}

export function mapCashSession(session: BackendCashSession | null, actor?: BackendActorContext | null): CashSession | null {
  if (!session) return null;
  return {
    id: session.id,
    openedAt: session.opened_at,
    closedAt: session.closed_at ?? undefined,
    initialAmount: session.opening_cash_amount,
    currentAmount: session.closing_cash_amount ?? session.opening_cash_amount,
    status: session.status,
    // actor — текущий залогиненный сотрудник, не обязательно тот, кто открыл эту сессию
    // (после переключения PIN на терминале). Имя берём из actor только когда он совпадает
    // с фактическим владельцем записи, иначе показываем raw ID — Edge не хранит клиентский
    // справочник сотрудников для резолва произвольного employee_id в имя.
    openedBy: actor?.employee_id === session.opened_by_employee_id ? actor.name : session.opened_by_employee_id,
  };
}

// mapCashDrawerEvent сохраняет исходный тип события без искажения: no_sale/cash_count
// не сворачиваются в cash_in, чтобы журнал показывал реальный характер операции.
export function mapCashDrawerEvent(event: BackendCashDrawerEvent, actor?: BackendActorContext | null): CashDrawerEvent {
  const type = event.event_type === 'cash_out'
    ? 'out'
    : event.event_type === 'no_sale'
      ? 'no_sale'
      : event.event_type === 'cash_count'
        ? 'cash_count'
        : 'in';
  return {
    id: event.id,
    timestamp: event.occurred_at,
    type,
    amount: event.amount,
    reason: event.reason ?? '',
    // см. комментарий в mapCashSession — actor не обязательно тот, кто создал это событие.
    operator: actor?.employee_id === event.created_by_employee_id ? actor.name : event.created_by_employee_id,
  };
}

export function mapOperator(actor: BackendActorContext | null, shift: BackendShift | null): EmployeeShift | null {
  if (!actor || !shift) return null;
  // actor — текущий залогиненный сотрудник; shift может принадлежать другому сотруднику
  // (список recent shifts). Имя резолвим только для собственной смены actor'а, иначе
  // показываем raw ID — без риска приписать чужую смену текущему пользователю.
  const employeeName = actor.employee_id === shift.opened_by_employee_id ? actor.name : shift.opened_by_employee_id;
  return {
    id: shift.id,
    employeeName,
    role: roleFromPermissions(actor.permissions),
    permissions: actor.permissions,
    openTime: shift.opened_at,
    closeTime: shift.closed_at ?? undefined,
    status: shift.status,
  };
}

export function mapSyncStatus(status: BackendSyncStatus | null): 'online' | 'offline' {
  if (!status) return 'offline';
  return status.cloud_connection === 'offline' || status.cloud_connection === 'update_required' || status.failed > 0 ? 'offline' : 'online';
}

export function outboxCount(status: BackendSyncStatus | null): number {
  if (!status) return 0;
  return status.pending + status.processing + status.failed + status.suspended;
}

export function selectedModifiersToPayload(selectedModifiers: SelectedModifier[]) {
  return selectedModifiers.map((modifier) => ({
    modifier_group_id: modifier.groupId,
    modifier_option_id: modifier.optionId,
    quantity: modifier.quantity ?? 1,
  }));
}

export function dispositionToBackend(disposition: 'waste' | 'return'): InventoryDisposition {
  return disposition === 'waste' ? 'write_off_waste' : 'return_to_stock';
}

function mapOrderLine(line: BackendOrderLine): OrderLine {
  return {
    id: line.id,
    unitCode: line.unit_code,
    saleProperties: mapMenuSaleProperties(line.sale_properties),
    orderGuestId: line.order_guest_id,
    itemId: line.menu_item_id,
    name: line.name,
    price: line.unit_price,
    totalPrice: line.total_price,
    currency: line.currency_code,
    quantity: line.quantity,
    selectedModifiers: line.modifiers.map((modifier) => ({
      groupId: modifier.modifier_group_id,
      groupName: modifier.modifier_group_id,
      optionId: modifier.modifier_option_id,
      optionName: modifier.name,
      price: modifier.unit_price,
      quantity: modifier.quantity,
    })),
    comment: line.comment ?? undefined,
    course: Number(line.course) || 1,
    problemCode: line.problem_code,
  };
}

function mapFinancialOperation(operation: BackendFinancialOperation, messages: Messages): FinancialOperation {
  return {
    id: operation.id,
    type: operation.operation_type,
    kind: operation.operation_kind === 'full' ? messages.activity.financialOperationFull : messages.activity.financialOperationPartial,
    amount: operation.amount,
    currency: operation.currency,
    reason: operation.reason,
    employee: operation.created_by_employee_id,
    timestamp: operation.created_at,
    disposition: operation.inventory_disposition === 'write_off_waste' ? 'waste' : 'return',
  };
}

function extractClosedOrderLines(snapshot: unknown): OrderLine[] {
  if (!snapshot || typeof snapshot !== 'object') return [];
  const root = snapshot as { precheck_snapshot?: { lines?: unknown[] } };
  const lines = root.precheck_snapshot?.lines;
  if (!Array.isArray(lines)) return [];
  return lines.map((raw) => {
    const line = raw as Record<string, unknown>;
    return {
      id: String(line.order_line_id ?? ''),
      itemId: String(line.menu_item_id ?? line.catalog_item_id ?? ''),
      name: String(line.name ?? ''),
      price: Number(line.unit_price_minor ?? 0),
      totalPrice: Number(line.total_price_minor ?? line.unit_price_minor ?? 0),
      currency: String(line.currency_code ?? ''),
      quantity: Number(line.quantity ?? 0),
      selectedModifiers: [],
      course: 1,
    };
  }).filter((line) => line.id && line.quantity > 0);
}

function extractTableNumber(value: string): number {
  const match = value.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function shortId(value: string): string {
  return value.length > 8 ? value.slice(0, 8) : value;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date);
}

export function roleFromPermissions(permissions: string[]): EmployeeShift['role'] {
  const has = (permission: string) => permissions.includes(permission);
  const hasAny = (requiredPermissions: string[]) => requiredPermissions.some(has);

  // sync.gap.* штатно есть только у support_admin: у него все права, и без этой
  // проверки поддержка подписывалась бы как управляющий.
  if (hasAny([permissionCatalog.SYNC_GAP_VIEW, permissionCatalog.SYNC_GAP_DIAGNOSE, permissionCatalog.SYNC_GAP_RESOLVE])) {
    return 'support';
  }
  if (hasAny([
    permissionCatalog.PRECHECK_CANCEL,
    permissionCatalog.PAYMENT_REFUND,
    permissionCatalog.PAYMENT_OTHER,
    permissionCatalog.CASH_DRAWER_RECORD,
    permissionCatalog.SYNC_RETRY,
  ]) && hasAny([permissionCatalog.PAYMENT_CASH, permissionCatalog.PAYMENT_CARD, permissionCatalog.ORDER_VIEW])) {
    return 'manager';
  }
  if (hasAny([
    permissionCatalog.KITCHEN_VIEW,
    permissionCatalog.KITCHEN_STATUS_CHANGE,
    permissionCatalog.INVENTORY_STOCK_RECEIPT,
    permissionCatalog.INVENTORY_STOCK_INVENTORY_COUNT,
    permissionCatalog.INVENTORY_STOCK_WRITE_OFF,
    permissionCatalog.INVENTORY_PRODUCTION_COMPLETE,
    permissionCatalog.INVENTORY_STOP_LIST_VIEW,
    permissionCatalog.INVENTORY_STOP_LIST_UPDATE,
  ])) {
    return 'kitchen';
  }
  if (has(permissionCatalog.CHECKER_USE) && !hasAny([permissionCatalog.ORDER_VIEW, permissionCatalog.PAYMENT_CASH])) {
    return 'checker';
  }
  if (has(permissionCatalog.SYNC_RETRY) && !hasAny([permissionCatalog.ORDER_VIEW, permissionCatalog.PAYMENT_CASH, permissionCatalog.PAYMENT_CARD])) {
    return 'support';
  }
  if (hasAny([permissionCatalog.PAYMENT_CASH, permissionCatalog.PAYMENT_CARD])) return 'cashier';
  return 'waiter';
}
