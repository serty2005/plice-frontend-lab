import type { WorklistItem } from '../../shared/api/deliverySchemas';
import { isClosedState } from './worklistLogic';

/**
 * Модель раскладки «Доставка» по макету v3 (design the original product change §2.7): две вкладки shell
 * «Очередь» и «Расчёты» вместо переключателя внутри раздела. Модель только компонует:
 * переходы, деньги и порядок строк по-прежнему решает backend.
 */
export type DeliveryLayoutView = 'queue' | 'finance';

/** Место действия в раскладке: шапка очереди, строка фильтров, список, карточка, диалоги или «Расчёты». */
export type DeliveryLayoutPlace =
  | 'queue.header' | 'queue.chips' | 'queue.filters' | 'queue.list' | 'queue.card' | 'queue.cardFooter' | 'queue.dialog'
  | 'finance.header' | 'finance.payments' | 'finance.orderDialog' | 'finance.commissions';

export interface DeliveryLayoutActionPlacement {
  /** Действие текущего раздела доставки без раскладки. */
  action: string;
  view: DeliveryLayoutView;
  place: DeliveryLayoutPlace;
  /** Селектор элемента, по которому тест проверяет, что действие доступно в раскладке. */
  selector: string;
}

/**
 * Таблица «текущее действие → где в новой раскладке». Свойство «ничего не теряем» для
 * доставки: каждое действие текущего раздела остаётся доступным в одной из двух вкладок.
 * Диалоги ручного заказа, оплаты и подтверждения с причиной не меняются и открываются
 * из тех же кнопок.
 */
export const deliveryLayoutActions: readonly DeliveryLayoutActionPlacement[] = [
  { action: 'refresh', view: 'queue', place: 'queue.header', selector: '#delivery-refresh' },
  { action: 'preparation_override', view: 'queue', place: 'queue.header', selector: '#delivery-preparation' },
  { action: 'create_delivery', view: 'queue', place: 'queue.header', selector: '#delivery-create-delivery' },
  { action: 'create_pickup', view: 'queue', place: 'queue.header', selector: '#delivery-create-pickup' },
  { action: 'mode_filter', view: 'queue', place: 'queue.header', selector: '#delivery-mode-all' },
  { action: 'status_chips', view: 'queue', place: 'queue.chips', selector: '#delivery-chip-decide' },
  { action: 'day_navigation', view: 'queue', place: 'queue.filters', selector: '#delivery-day-today' },
  { action: 'period', view: 'queue', place: 'queue.filters', selector: '#delivery-period' },
  { action: 'search', view: 'queue', place: 'queue.filters', selector: '#delivery-search' },
  { action: 'open_card', view: 'queue', place: 'queue.list', selector: '[data-delivery-row]' },
  { action: 'main_action', view: 'queue', place: 'queue.cardFooter', selector: '#delivery-card-primary' },
  { action: 'secondary_actions', view: 'queue', place: 'queue.cardFooter', selector: '[data-delivery-secondary]' },
  { action: 'cash_payment', view: 'queue', place: 'queue.cardFooter', selector: '[data-delivery-secondary="cash"]' },
  { action: 'edit_composition', view: 'queue', place: 'queue.card', selector: '#delivery-open-order-editor' },
  { action: 'edit_details', view: 'queue', place: 'queue.card', selector: '#delivery-edit-details' },
  { action: 'history', view: 'queue', place: 'queue.card', selector: '#delivery-history' },
  { action: 'copy_phone', view: 'queue', place: 'queue.card', selector: '#delivery-copy-phone' },
  { action: 'finance_refresh', view: 'finance', place: 'finance.header', selector: '#delivery-finance-refresh' },
  { action: 'evidence_history', view: 'finance', place: 'finance.payments', selector: '#delivery-finance-payments' },
  { action: 'evidence_resolution', view: 'finance', place: 'finance.payments', selector: '[data-evidence-resolve]' },
  { action: 'external_fact_confirm', view: 'finance', place: 'finance.orderDialog', selector: '#delivery-finance-new' },
  { action: 'commissions', view: 'finance', place: 'finance.commissions', selector: '#delivery-finance-commissions' },
];

export type DeliveryStateTone = 'info' | 'neutral' | 'warning' | 'success' | 'danger';

/** Тон плашки состояния строки и карточки; цвет всегда дублируется иконкой и текстом. */
export function deliveryStateTone(state: string): DeliveryStateTone {
  switch (state) {
    case 'awaiting_operator':
    case 'awaiting_price_approval':
    case 'handed_over':
      return 'info';
    case 'preparing':
      return 'warning';
    case 'ready':
      return 'success';
    case 'problem':
      return 'danger';
    default:
      return 'neutral';
  }
}

export type PromiseCountdown = { key: 'closed' } | { key: 'in' | 'overdue'; minutes: number };

/**
 * promiseCountdown — отсчёт до обещанного времени ready_at по серверным часам:
 * «через N мин» или «просрочено на N мин»; у закрытого заказа отсчёта нет.
 */
export function promiseCountdown(item: Pick<WorklistItem, 'state' | 'ready_at'>, nowMs: number): PromiseCountdown {
  if (isClosedState(item.state)) return { key: 'closed' };
  const minutes = Math.round((Date.parse(item.ready_at) - nowMs) / 60_000);
  return minutes >= 0 ? { key: 'in', minutes } : { key: 'overdue', minutes: -minutes };
}

/** Короткий номер строки «#118»; без номера из Cloud — null, и UI показывает «без номера». */
export function shortNumber(number: { short?: string | null } | null | undefined): string | null {
  return number?.short ? `#${number.short}` : null;
}
