import type { InfoCenterItem } from '../../context/InfoCenterContext';
import type { FinancialOperationListQuery } from '../../shared/api/client';
import type { PaymentRecovery } from '../../features/checkout/paymentRecovery';
import type { WorklistItem } from '../../shared/api/deliverySchemas';
import type { BackendPrintJob, BackendSyncStatus } from '../../shared/api/schemas';
import type { SettlementReport } from '../../shared/api/settlementReportSchema';
import { hasEntitlement } from '../../shared/licenseModules';
import { permissions } from '../../types';

/**
 * Модель раскладки «Управляющий» по макету v3 (design the original product change §2.7): вкладка «Смена»
 * и сегмент «Контроль». Только существующие данные Edge; модель компонует и считает
 * счётчики для показа, а деньги, статусы и порядок по-прежнему решает backend.
 */
export type ManagerShiftTile = 'cash' | 'floor' | 'kitchen' | 'delivery' | 'sync';

/** Порядок плиток «Прямо сейчас» как в макете; брони и вход на событие — the original product change. */
const tileRules: Array<[ManagerShiftTile, (has: (permission: string) => boolean, entitlements: Record<string, boolean>) => boolean]> = [
  ['cash', (has) => has(permissions.CASH_SESSION_VIEW)],
  ['floor', (has, entitlements) => hasEntitlement(entitlements, 'table-mode') && has(permissions.FLOOR_VIEW)],
  ['kitchen', (has, entitlements) => hasEntitlement(entitlements, 'kitchen-mode') && has(permissions.KITCHEN_VIEW)],
  ['delivery', (has, entitlements) => hasEntitlement(entitlements, 'delivery') && has(permissions.DELIVERY_MANAGE)],
  ['sync', (has) => has(permissions.SYNC_VIEW)],
];

/** Плитки, которые читают данные по праву и лицензии текущего сотрудника: без права плитки нет. */
export function managerShiftTiles(granted: readonly string[], entitlements: Record<string, boolean>): ManagerShiftTile[] {
  const has = (permission: string) => granted.includes(permission);
  return tileRules.filter(([, allowed]) => allowed(has, entitlements)).map(([tile]) => tile);
}

export type ManagerDecision =
  | { kind: 'payment'; key: string; orderId: string }
  | { kind: 'delivery_price'; key: string; item: WorklistItem }
  | { kind: 'print'; key: string; job: BackendPrintJob };

/** Строка очереди доставки, где цена агрегатора и меню расходятся и ждёт решения. */
export function isDeliveryPriceDecision(item: WorklistItem) {
  return item.pending_price_approval || item.state === 'awaiting_price_approval';
}

/**
 * «Требует решения»: оплата с неизвестным исходом этого сотрудника на этом терминале
 * (повторная оплата заблокирована до сверки), расхождение цены доставки и задания печати
 * с ошибкой. Отмена пречека по запросу — the original product change: синхронной отмене очередь не нужна.
 */
export function managerDecisions(input: {
  paymentRecovery: PaymentRecovery | null;
  deliveryItems: readonly WorklistItem[];
  failedPrintJobs: readonly BackendPrintJob[];
}): ManagerDecision[] {
  const decisions: ManagerDecision[] = [];
  if (input.paymentRecovery && !input.paymentRecovery.confirmed) {
    decisions.push({ kind: 'payment', key: `payment:${input.paymentRecovery.commandId}`, orderId: input.paymentRecovery.orderId });
  }
  input.deliveryItems.filter(isDeliveryPriceDecision).forEach((item) => decisions.push({ kind: 'delivery_price', key: `delivery:${item.kind}:${item.id}`, item }));
  input.failedPrintJobs.filter((job) => job.status === 'failed').forEach((job) => decisions.push({ kind: 'print', key: `print:${job.id}`, job }));
  return decisions;
}

/** Бейдж вкладки «Смена» (design §3): активные инциденты InfoCenter уровня danger/warning. */
export function activeIncidentCount(items: readonly InfoCenterItem[]) {
  return items.filter((item) => !item.acknowledged && (item.level === 'danger' || item.level === 'warning')).length;
}

export type ManagerSyncState = 'healthy' | 'problems' | 'offline' | 'update_required' | 'unknown';

/** Состояние плитки «Отправка в Cloud» по тем же данным, что и сводка синхронизации шапки. */
export function managerSyncState(details: BackendSyncStatus | null | undefined): ManagerSyncState {
  if (!details) return 'unknown';
  if (details.cloud_connection === 'update_required') return 'update_required';
  if (details.cloud_connection === 'offline') return 'offline';
  if (details.failed + details.suspended > 0) return 'problems';
  return details.cloud_connection === 'online' ? 'healthy' : 'unknown';
}

/**
 * Средний чек для показа (решение владельца 25.10.2026): выручка и число чеков приходят из
 * backend, клиент только делит и округляет до минимальной единицы валюты. Ничего не суммирует.
 */
export function averageCheckMinor(grossMinor: number, checkCount: number): number | null {
  return checkCount > 0 ? Math.round(grossMinor / checkCount) : null;
}

export interface ManagerPaymentShare {
  key: string;
  scope: 'restaurant' | 'external';
  method: string;
  netMinor: number;
  /** Доля для ширины полосы; суммы не складываются в итог. */
  share: number;
}

/** «Способы оплаты» одной валюты: строки settlement backend, доля — только для ширины полосы. */
export function paymentShares(report: SettlementReport, currency: string): ManagerPaymentShare[] {
  const rows = report.settlements.filter((row) => row.currency === currency && row.net_minor > 0);
  const largest = rows.reduce((max, row) => Math.max(max, row.net_minor), 0);
  return rows
    .sort((a, b) => b.net_minor - a.net_minor)
    .map((row) => ({ key: `${row.settlement_scope}/${row.method}`, scope: row.settlement_scope, method: row.method, netMinor: row.net_minor, share: largest > 0 ? row.net_minor / largest : 0 }));
}

/** Локальная дата терминала в формате бизнес-даты backend, как в текущих отчётах. */
export function localDate(now: Date = new Date()) {
  return new Intl.DateTimeFormat('en-CA').format(now);
}

/** Сдвиг бизнес-даты YYYY-MM-DD на целые дни без влияния часового пояса терминала. */
export function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/**
 * Текущая бизнес-дата для «Дня в цифрах» и «Контроля»: дата открытой кассовой смены
 * терминала, иначе локальная дата, как в текущем экране отчётов.
 */
export function managerBusinessDate(cashBusinessDate: string | null | undefined, now: Date = new Date()) {
  return cashBusinessDate || localDate(now);
}

export type ManagerControlPeriod = 'today' | 'cash_shift' | 'yesterday';
export type ManagerControlType = 'all' | 'refund' | 'cancellation';

/**
 * Фильтры журнала «Контроль» → параметры GET /financial-operations. «Кассовая смена»
 * фильтрует по shift_id открытой смены терминала; без неё такого чипа нет.
 */
export function controlQuery(period: ManagerControlPeriod, type: ManagerControlType, businessDate: string, cashShiftId: string | null): FinancialOperationListQuery {
  const query: FinancialOperationListQuery = {};
  if (period === 'cash_shift' && cashShiftId) query.shiftId = cashShiftId;
  else {
    const date = period === 'yesterday' ? shiftDate(businessDate, -1) : businessDate;
    query.businessDateFrom = date;
    query.businessDateTo = date;
  }
  if (type !== 'all') query.operationType = type;
  return query;
}

/** Место действия в раскладке управляющего. */
export type ManagerLayoutPlace =
  | 'shift.decisions' | 'shift.now' | 'shift.day'
  | 'sale.segments' | 'sale.toolbar'
  | 'reports.control';

export interface ManagerLayoutActionPlacement {
  action: string;
  place: ManagerLayoutPlace;
  /** Селектор элемента, по которому тест проверяет, что действие доступно в раскладке. */
  selector: string;
}

/**
 * Таблица «действие → место» раскладки управляющего. «Касса» — текущие экраны зала и
 * заказа: переключатель «Заказ N из M» заменён на «Открытые заказы» и «Без стола»
 * (`managerSaleReplacedControls`), остальные действия заказа те же. «Деньги»,
 * «Отчёты → Отчёты» и «Настройки» — текущие экраны без изменений.
 */
export const managerLayoutActions: readonly ManagerLayoutActionPlacement[] = [
  { action: 'payment_recovery', place: 'shift.decisions', selector: '[data-manager-decision="payment"]' },
  { action: 'delivery_price', place: 'shift.decisions', selector: '[data-manager-decision="delivery_price"]' },
  { action: 'print_retry', place: 'shift.decisions', selector: '[data-manager-decision="print"]' },
  { action: 'cash_tile', place: 'shift.now', selector: '#manager-tile-cash' },
  { action: 'floor_tile', place: 'shift.now', selector: '#manager-tile-floor' },
  { action: 'kitchen_tile', place: 'shift.now', selector: '#manager-tile-kitchen' },
  { action: 'delivery_tile', place: 'shift.now', selector: '#manager-tile-delivery' },
  { action: 'sync_tile', place: 'shift.now', selector: '#manager-tile-sync' },
  { action: 'day_in_numbers', place: 'shift.day', selector: '#manager-day' },
  { action: 'floor', place: 'sale.segments', selector: '#layout-segment-floor' },
  { action: 'order', place: 'sale.segments', selector: '#layout-segment-order' },
  { action: 'open_orders', place: 'sale.toolbar', selector: '#sale-open-orders' },
  { action: 'no_table_sale', place: 'sale.toolbar', selector: '#sale-no-table' },
  { action: 'payment_recovery_dialog', place: 'sale.toolbar', selector: '#order-payment-recovery-btn' },
  { action: 'control_journal', place: 'reports.control', selector: '#manager-control' },
];

/** Элементы текущего заказа, которые «Касса» раскладки заменяет своими: старый id → новый. */
export const managerSaleReplacedControls: Readonly<Record<string, string>> = {
  'direct-order-prev-btn': 'sale-open-orders',
  'direct-order-next-btn': 'sale-open-orders',
  'direct-order-create-btn': 'sale-no-table',
};
