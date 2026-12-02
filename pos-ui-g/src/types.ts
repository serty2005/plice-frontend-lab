export interface ModifierOption {
  id: string;
  name: string;
  price: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  minRequired: number;
  maxAllowed: number;
  options: ModifierOption[];
}

/** Подтверждённые sale facts Menu/OrderLine; неизвестный legacy snapshot не получает defaults. */
export interface MenuSaleProperties {
  version: 1;
  unitCode: string;
  itemType: 'dish' | 'good' | 'semi_finished' | 'service';
  financialLineKind: 'item';
  singleUnitPerLine: boolean;
  qrConfirmationEnabled: boolean;
  validityMode?: 'cash_session' | 'business_date' | 'absolute_date';
  validityExpiresAt?: string;
}

export interface MenuItem {
  id: string;
  catalogItemId: string | null;
  saleProperties?: MenuSaleProperties;
  sourceConnectionId?: string;
  quarantined?: boolean;
  name: string;
  price: number;
  currency: string;
  category: string;
  /** Effective catalog folder id (catalog_items.folder_id). Empty when the item has no folder assigned. */
  folderId: string;
  isAvailable: boolean;
  singleUnitPerLine?: boolean;
  stopListActive?: boolean;
  stopListBlocked?: boolean;
  stopListAvailableQuantity?: number;
  modifierGroups?: ModifierGroup[];
  hasImage?: boolean; // Waiter menu items
}

/** Merchandising folder used to group MenuItem tiles on the order screen. */
export interface MenuFolder {
  id: string;
  parentId?: string;
  name: string;
  sortOrder: number;
  active: boolean;
}

export interface SelectedModifier {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
  quantity?: number;
}

export interface PricingPolicy {
  id: string;
  kind: 'discount' | 'surcharge';
  name: string;
  scope: 'line' | 'order';
  amountKind: 'fixed' | 'percentage';
  amount: number;
  valueBasisPoints: number;
  applicationIndex: number;
  requiresPermission?: string;
}

export interface AppliedDiscount {
  id: string;
  scope: 'line' | 'order';
  orderLineId?: string;
  amountKind: 'fixed' | 'percentage';
  amountMinor: number;
  valueBasisPoints: number;
  reason?: string;
}

export interface AppliedSurcharge {
  id: string;
  kind: 'service_charge' | 'pb1_service_fee' | 'manual';
  amountKind: 'fixed' | 'percentage';
  amountMinor: number;
  valueBasisPoints: number;
  reason?: string;
}

export interface OrderLine {
  id: string;
  /** Принятые unit/guards не перечитываются из текущего Menu или Catalog. */
  unitCode?: string;
  saleProperties?: MenuSaleProperties;
  orderGuestId?: string;
  itemId: string;
  name: string;
  price: number;
  totalPrice: number;
  currency: string;
  quantity: number;
  selectedModifiers: SelectedModifier[];
  comment?: string;
  course?: number; // Подача: 1, 2, 3
  discounts?: AppliedDiscount[];
	problemCode?: 'excluded_item';
}

export interface OrderGuest {
  id: string;
  sequenceNo: number;
  displayLabel: string;
  guestProfileId?: string;
}

export type OrderStatus = 'open' | 'precheck_issued' | 'paid' | 'closed';

export interface Payment {
  id: string;
  method: string;
  amount: number;
  currency: string;
  timestamp: string;
}

export interface Order {
  id: string;
  version?: number;
  purpose?: 'sale' | 'guest_settlement' | 'compensation_reopen';
  sourceOrderId?: string;
  guests?: OrderGuest[];
  /** Подсказка read model; перенос повторно проверяется backend. */
  guestTransferAllowed?: boolean;
  commercialExpansionAllowed?: boolean;
  shortId: string;
  tableId?: string;
  tableName?: string;
  floorPlanName?: string;
  status: OrderStatus;
  lines: OrderLine[];
  subtotal: number;
  tax: number;
  discount: number;
  surcharge: number;
  total: number;
  /** Свежая backend pricing-сумма для карточек активных заказов; отсутствует при непрочитанном расчёте. */
  payableTotal?: number;
  /**
   * Компоненты, выделенные из внешней цены (не входят в total и не печатаются по умолчанию):
   * комиссия провайдера, сбор ресторана и остаток после выделения. Показываются только в
   * расшифровке суммы.
   */
  extracted?: { providerCommission: number; includedFee: number; netAfterExtraction: number };
  /** Уже проведенные оплаты заказа (precheck/check paid_total), minor units. */
  paidTotal: number;
  /** Backend-owned остаток к оплате: то, что еще можно captured по этому заказу. */
  remainingTotal: number;
  currency: string;
  precheckTime?: string;
  precheckBy?: string;
  payments: Payment[];
  openedAt: string;
  /** Timestamp backend для elapsed-time; отображаемую строку не парсим. */
  openedAtIso?: string;
  waiterName: string;
  reversedFromOrderId?: string;
  reversalOperationId?: string;
  discounts?: AppliedDiscount[];
  surcharges?: AppliedSurcharge[];
}

/** Секция зала: источник принадлежности столов схеме. */
export interface FloorSection {
  id: string;
  name: string;
  floorPlanId: string;
}

/** Геометрия стола в процентах квадратного холста Cloud, полученная через Edge. */
export interface TableLayout {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  shape: 'rectangle' | 'circle';
  rotationDegrees: number;
}

export interface Table {
  id: string;
  number: number;
  name?: string;
  floorPlanId: string;
  sectionId: string;
  isDefault: boolean;
  layout: TableLayout | null;
  status: 'free' | 'occupied' | 'reserved';
  currentOrderId?: string;
  activeOrderSum?: number;
  waiter?: string;
  guestsCount?: number;
}

export interface FloorPlan {
  id: string;
  name: string;
}

export interface EmployeeShift {
  id: string;
  employeeName: string;
  role: 'cashier' | 'waiter' | 'kitchen' | 'checker' | 'manager' | 'support';
  permissions: string[];
  openTime: string;
  closeTime?: string;
  status: 'open' | 'closed';
}

export interface CashSession {
  id: string;
  openedAt: string;
  closedAt?: string;
  initialAmount: number;
  currentAmount: number;
  status: 'open' | 'closed';
  openedBy: string;
}

export interface CashDrawerEvent {
  id: string;
  timestamp: string;
  type: 'in' | 'out' | 'no_sale' | 'cash_count';
  amount: number;
  reason: string;
  operator: string;
}

export interface FinancialOperation {
  id: string;
  type: 'payment' | 'refund' | 'cancellation';
  kind: string; // e.g. "Наличные", "Карта", "Списание", "Отмена"
  amount: number;
  currency: string;
  reason: string;
  employee: string;
  timestamp: string;
  disposition?: 'waste' | 'return'; // списание утилизацией или на склад
}

export interface ClosedOrder {
  id: string;
  shortId: string;
  tableName?: string;
  floorPlanName?: string;
  total: number;
  currency: string;
  paymentMethod: string;
  payments: Payment[];
  closedAt: string;
  operator: string;
  status: 'closed' | 'cancelled' | 'refunded' | 'partially_refunded';
  originalShiftId: string;
  lines: OrderLine[];
  refundReason?: string;
  // refundedAmount/reopenedOrderId — backend-проекция компенсации: возвращенный чек
  // нельзя вернуть повторно, а созданный возвратом открытый заказ открывается сразу.
  refundedAmount: number;
  reopenedOrderId?: string;
  operations: FinancialOperation[];
}

export type POSSection = 'floor' | 'order' | 'activity' | 'reports' | 'cash';

// Canonical permission catalog ids matching POS UI RBAC rules
export const permissions = {
  DELIVERY_CREATE: 'pos.delivery.create',
  DELIVERY_MANAGE: 'pos.delivery.manage',
  DELIVERY_PREP_OVERRIDE: 'pos.delivery.prep_override',
  GUESTS_VIEW: 'pos.guests.view',
  GUESTS_MANAGE: 'pos.guests.manage',
  GUESTS_TRANSFER: 'pos.guests.transfer',
  EMPLOYEE_SHIFT_OPEN: 'pos.employee_shift.open',
  EMPLOYEE_SHIFT_CLOSE: 'pos.employee_shift.close',
  EMPLOYEE_SHIFT_VIEW: 'pos.employee_shift.view_current',
  EMPLOYEE_SHIFT_RECENT: 'pos.employee_shift.recent',
  CASH_SESSION_OPEN: 'pos.cash_session.open',
  CASH_SESSION_CLOSE: 'pos.cash_session.close',
  CASH_SESSION_VIEW: 'pos.cash_session.view_current',
  CASH_DRAWER_RECORD: 'pos.cash_drawer.record_event',
  // Выручка, средний чек и гости в сводке смены (UI-гейт; backend — the original product change).
  SHIFT_SUMMARY_VIEW: 'pos.shift.summary.view',
  CATALOG_VIEW: 'pos.catalog.view',
  FLOOR_VIEW: 'pos.floor.view',
  MENU_VIEW: 'pos.menu.view',
  ORDER_CREATE: 'pos.order.create',
  ORDER_VIEW: 'pos.order.view',
  ORDER_ADD_LINE: 'pos.order.add_line',
  ORDER_CHANGE_QTY: 'pos.order.change_quantity',
  ORDER_VOID_LINE: 'pos.order.void_line',
  ORDER_CLOSE: 'pos.order.close',
  ORDER_DELETE: 'pos.order.delete',
  ORDER_MENU_REFRESH: 'pos.order.menu_refresh',
  PRICING_VIEW: 'pos.pricing.view',
  PRICING_DISCOUNT_APPLY: 'pos.pricing.discount.apply',
  PRICING_DISCOUNT_REMOVE: 'pos.pricing.discount.remove',
  PRICING_SURCHARGE_APPLY: 'pos.pricing.surcharge.apply',
  PRECHECK_ISSUE: 'pos.precheck.issue',
  PRECHECK_VIEW: 'pos.precheck.view',
  PRECHECK_CANCEL_REQUEST: 'pos.precheck.cancel.request',
  PRECHECK_CANCEL: 'pos.precheck.cancel',
  PRECHECK_REPRINT: 'pos.precheck.reprint',
  PAYMENT_CASH: 'pos.payment.cash',
  PAYMENT_CARD: 'pos.payment.card.manual',
  PAYMENT_OTHER: 'pos.payment.other',
  PAYMENT_REFUND: 'pos.payment.refund',
  CHECK_VIEW: 'pos.check.view',
  CHECK_REPRINT: 'pos.check.reprint',
  SYNC_VIEW: 'pos.sync.view',
  SYNC_RETRY: 'pos.sync.retry_failed',
  SYNC_GAP_VIEW: 'sync.gap.view',
  SYNC_GAP_DIAGNOSE: 'sync.gap.diagnose',
  SYNC_GAP_RESOLVE: 'sync.gap.resolve',
  PRINT_STATUS: 'pos.print.status',
  PRINT_RETRY: 'pos.print.retry',
  PRINT_ROUTING_VIEW: 'pos.print_routing.view',
  PRINT_ROUTING_MANAGE: 'pos.print_routing.manage',
  CHECKER_USE: 'pos.checker.use',
  KITCHEN_VIEW: 'pos.kitchen.view',
  KITCHEN_STATUS_CHANGE: 'pos.kitchen.status.change',
  KITCHEN_CATALOG_VIEW: 'pos.kitchen.catalog.view',
  KITCHEN_RECIPE_VIEW: 'pos.kitchen.recipe.view',
  KITCHEN_RECIPE_SUGGEST: 'pos.kitchen.recipe.suggest',
  KITCHEN_CATALOG_SUGGEST: 'pos.kitchen.catalog.suggest',
  INVENTORY_STOCK_RECEIPT: 'pos.inventory.stock.receipt',
  INVENTORY_STOCK_INVENTORY_COUNT: 'pos.inventory.stock.inventory_count',
  INVENTORY_STOCK_WRITE_OFF: 'pos.inventory.stock.write_off',
  INVENTORY_STOCK_TRANSFER: 'pos.inventory.stock.transfer',
  INVENTORY_PRODUCTION_COMPLETE: 'pos.inventory.production.complete',
  INVENTORY_STOP_LIST_VIEW: 'pos.inventory.stop_list.view',
  INVENTORY_STOP_LIST_UPDATE: 'pos.inventory.stop_list.update',
} as const;
