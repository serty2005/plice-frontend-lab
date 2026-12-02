import type { DeliveryAlertSettings, WorklistItem, WorklistPage } from '../../shared/api/deliverySchemas';

// Чистая логика очереди доставки: чипы, цвет и таймер строки, главное действие. Все пороги приходят
// только из публикации Cloud (DeliveryAlertSettings): null означает «правило выключено», запасных
// значений нет. Это подсказка оператору, а не граница безопасности: переходы разрешает backend.

const MS_PER_MINUTE = 60_000;

/** Чипы очереди в порядке показа. */
export const chips = ['all', 'decide', 'soon', 'preparing', 'ready', 'courier', 'problem', 'completed', 'cancelled'] as const;
export type Chip = (typeof chips)[number];

/** Запрос очереди для чипа: состояния фильтра и нужно ли показывать закрытые строки. */
export function chipQuery(chip: Chip): { states?: string[]; includeClosed?: boolean } {
  switch (chip) {
    case 'decide': return { states: ['needs_decision'] };
    case 'soon': return { states: ['scheduled'] };
    case 'preparing': return { states: ['preparing'] };
    case 'ready': return { states: ['ready'] };
    case 'courier': return { states: ['handed_over'] };
    case 'problem': return { states: ['problem'] };
    case 'completed': return { states: ['completed'], includeClosed: true };
    case 'cancelled': return { states: ['cancelled', 'rejected', 'expired'], includeClosed: true };
    default: return {};
  }
}

/** Число на чипе из счётчиков backend; клиент ничего не пересчитывает по списку. */
export function chipCount(chip: Chip, counters: WorklistPage['counters']): number {
  const by = (state: string) => counters.by_state[state] ?? 0;
  switch (chip) {
    case 'all': return counters.active;
    case 'decide': return counters.needs_decision;
    case 'soon': return by('scheduled');
    case 'preparing': return by('preparing');
    case 'ready': return by('ready');
    case 'courier': return by('handed_over');
    case 'problem': return by('problem');
    case 'completed': return by('completed');
    default: return by('cancelled') + by('rejected') + by('expired');
  }
}

export type SignalTone = 'neutral' | 'info' | 'warn' | 'danger' | 'ok';

/** Сигнал строки: тон (цвет всегда дублируется иконкой и текстом), ключ текста и минуты для подстановки. */
export type Signal = { tone: SignalTone; key: string; minutes?: number; attention?: boolean };

const minutesBetween = (fromMs: number, toMs: number) => Math.floor((toMs - fromMs) / MS_PER_MINUTE);

/**
 * evaluateSignal вычисляет цвет и текст строки по состоянию, серверным временам и порогам публикации.
 * Просрочка «ready_at прошёл, а заказ ещё готовится» определяется сравнением фактов и всегда красная;
 * пороги задают только ранние предупреждения и задержки.
 */
export function evaluateSignal(item: WorklistItem, nowMs: number, alerts: DeliveryAlertSettings | null): Signal {
  const ready = Date.parse(item.ready_at);
  const since = Date.parse(item.state_since);
  const released = item.release_at ? Date.parse(item.release_at) : NaN;
  const rule = (value: number | null | undefined) => (alerts && value !== null && value !== undefined ? value : null);
  switch (item.state) {
    case 'awaiting_operator':
    case 'awaiting_price_approval': {
      if (nowMs >= ready) return { tone: 'danger', key: 'overdue', minutes: minutesBetween(ready, nowMs), attention: true };
      const wait = rule(alerts?.alert_intake_wait_warn_minutes);
      if (wait !== null && minutesBetween(since, nowMs) >= wait) return { tone: 'warn', key: 'intakeWaiting', minutes: minutesBetween(since, nowMs), attention: true };
      return { tone: 'warn', key: 'decide' };
    }
    case 'scheduled': {
      const late = rule(alerts?.alert_release_late_minutes);
      if (late !== null && !Number.isNaN(released) && minutesBetween(released, nowMs) >= late) {
        return { tone: 'warn', key: 'timeToPrepare', minutes: Math.max(0, minutesBetween(released, nowMs)), attention: true };
      }
      return { tone: 'neutral', key: nowMs < ready ? 'startsIn' : 'overdue', minutes: Math.abs(minutesBetween(ready, nowMs)) };
    }
    case 'preparing': {
      if (nowMs > ready) return { tone: 'danger', key: 'overdue', minutes: minutesBetween(ready, nowMs), attention: true };
      const warn = rule(alerts?.alert_prepare_warn_minutes);
      const left = Math.ceil((ready - nowMs) / MS_PER_MINUTE);
      if (warn !== null && left < warn) return { tone: 'warn', key: 'dueIn', minutes: left, attention: true };
      return { tone: 'info', key: 'dueIn', minutes: left };
    }
    case 'ready': {
      if (item.mode === 'delivery') {
        if (item.courier?.last_fact_kind === 'arrived') return { tone: 'ok', key: 'courierArrived', attention: true };
        const wait = rule(alerts?.alert_courier_wait_warn_minutes);
        if (wait !== null && minutesBetween(since, nowMs) >= wait) return { tone: 'warn', key: 'courierWaiting', minutes: minutesBetween(since, nowMs), attention: true };
        return { tone: 'ok', key: 'readyDelivery' };
      }
      const wait = rule(alerts?.alert_pickup_wait_warn_minutes);
      if (nowMs > ready && wait !== null && minutesBetween(ready, nowMs) >= wait) return { tone: 'warn', key: 'guestLate', minutes: minutesBetween(ready, nowMs), attention: true };
      return { tone: 'ok', key: 'readyPickup' };
    }
    case 'handed_over': {
      const grace = rule(alerts?.alert_handover_overdue_grace_minutes);
      if (grace !== null && minutesBetween(ready, nowMs) >= grace) return { tone: 'danger', key: 'handoverOverdue', minutes: Math.max(0, minutesBetween(ready, nowMs)), attention: true };
      return { tone: 'info', key: 'withCourier' };
    }
    case 'problem': return { tone: 'danger', key: 'problem', attention: true };
    case 'completed': return { tone: 'neutral', key: 'completed' };
    default: return { tone: 'neutral', key: 'closed' };
  }
}

/** Действие, которое строка и карточка выносят в одну главную кнопку. */
export type MainAction =
  | { kind: 'intake'; action: 'accept' | 'intake-price' }
  | { kind: 'fulfillment'; action: 'release' | 'mark_ready' | 'hand_over' | 'complete' | 'resolve_problem' };

/** mainAction возвращает следующее действие по состоянию заказа; закрытые заказы главной кнопки не имеют. */
export function mainAction(item: Pick<WorklistItem, 'kind' | 'state' | 'mode'>): MainAction | null {
  if (item.kind === 'intake') {
    if (item.state === 'awaiting_operator') return { kind: 'intake', action: 'accept' };
    if (item.state === 'awaiting_price_approval') return { kind: 'intake', action: 'intake-price' };
    return null;
  }
  switch (item.state) {
    case 'scheduled': return { kind: 'fulfillment', action: 'release' };
    case 'preparing': return { kind: 'fulfillment', action: 'mark_ready' };
    case 'ready': return { kind: 'fulfillment', action: item.mode === 'delivery' ? 'hand_over' : 'complete' };
    case 'handed_over': return { kind: 'fulfillment', action: 'complete' };
    case 'problem': return { kind: 'fulfillment', action: 'resolve_problem' };
    default: return null;
  }
}

export type SecondaryAction = 'reject' | 'cancel' | 'report_problem';

/** secondaryActions — вторичные действия, которые идут через подтверждение с причиной. */
export function secondaryActions(item: Pick<WorklistItem, 'kind' | 'state'>): SecondaryAction[] {
  if (item.kind === 'intake') return item.state === 'awaiting_operator' || item.state === 'awaiting_price_approval' ? ['reject'] : [];
  switch (item.state) {
    case 'scheduled': return ['cancel'];
    case 'preparing':
    case 'ready':
    case 'handed_over': return ['report_problem'];
    case 'problem': return ['cancel'];
    default: return [];
  }
}

/** isClosedState — завершённые, отменённые и закрытые заявки: действий нет, карточка только читается. */
export function isClosedState(state: string): boolean {
  return state === 'completed' || state === 'cancelled' || state === 'rejected' || state === 'expired';
}

/** shiftBusinessDate сдвигает учётную дату YYYY-MM-DD на дни, не завися от часового пояса браузера. */
export function shiftBusinessDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
