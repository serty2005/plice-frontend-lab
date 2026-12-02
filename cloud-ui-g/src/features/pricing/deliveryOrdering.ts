import type { DeliveryAlertPayload, DeliveryOrderingPayload } from './api';
import type { DeliveryScheduleException, DeliveryScheduleInterval, RestaurantDeliverySettings } from './schemas';

// Состояние формы конфигурации приёма delivery/pickup (DG-05). Время
// подготовки хранится строкой поля ввода: пустая строка означает «не задано»,
// как null на backend. Проверки здесь — подсказки UX; авторитетна проверка Cloud.
// Ключи порогов очереди; значение формы — строка поля ввода, пустая строка означает «правило выключено».
export const deliveryAlertKeys = [
  'alert_intake_wait_warn_minutes',
  'alert_release_late_minutes',
  'alert_prepare_warn_minutes',
  'alert_courier_wait_warn_minutes',
  'alert_pickup_wait_warn_minutes',
  'alert_handover_overdue_grace_minutes',
  'prep_override_max_extra_minutes',
  'prep_override_max_duration_minutes',
] as const satisfies ReadonlyArray<keyof DeliveryAlertPayload>;
export type DeliveryAlertKey = (typeof deliveryAlertKeys)[number];

export type DeliveryOrderingForm = {
  autoAccept: boolean;
  orderingEnabled: boolean;
  paused: boolean;
  delivery: boolean;
  pickup: boolean;
  preparationMinutes: string;
  intervals: DeliveryScheduleInterval[];
  exceptions: DeliveryScheduleException[];
  alerts: Record<DeliveryAlertKey, string>;
};

export type DeliveryOrderingIssue =
  | 'modesRequired'
  | 'preparationRequired'
  | 'preparationRange'
  | 'intervalsRequired'
  | 'intervalInvalid'
  | 'exceptionInvalid'
  | 'alertRange';

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function orderingFormFromSettings(settings: RestaurantDeliverySettings | null): DeliveryOrderingForm {
  return {
    autoAccept: settings?.delivery_auto_accept_enabled ?? false,
    orderingEnabled: settings?.ordering_enabled ?? false,
    paused: settings?.ordering_paused ?? false,
    delivery: settings?.fulfillment_modes.includes('delivery') ?? false,
    pickup: settings?.fulfillment_modes.includes('pickup') ?? false,
    preparationMinutes: settings?.pickup_preparation_minutes === null || settings?.pickup_preparation_minutes === undefined ? '' : String(settings.pickup_preparation_minutes),
    intervals: (settings?.schedule.intervals ?? []).map((item) => ({ ...item })),
    exceptions: (settings?.schedule.date_exceptions ?? []).map((item) => ({ ...item, intervals: item.intervals.map((interval) => ({ ...interval })) })),
    alerts: Object.fromEntries(deliveryAlertKeys.map((key) => [key, settings?.[key] === null || settings?.[key] === undefined ? '' : String(settings[key])])) as Record<DeliveryAlertKey, string>,
  };
}

// isoWeekdayOfDate возвращает ISO-день недели (1 — понедельник) календарной
// даты YYYY-MM-DD без учёта часового пояса браузера.
export function isoWeekdayOfDate(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ((weekday + 6) % 7) + 1;
}

function validInterval(interval: DeliveryScheduleInterval): boolean {
  return interval.weekday >= 1 && interval.weekday <= 7 && timePattern.test(interval.start) && timePattern.test(interval.end) && interval.start !== interval.end;
}

export function validateOrderingForm(form: DeliveryOrderingForm): DeliveryOrderingIssue[] {
  const issues: DeliveryOrderingIssue[] = [];
  const minutes = form.preparationMinutes.trim();
  if (minutes !== '' && (!/^\d+$/.test(minutes) || Number(minutes) > 1440)) issues.push('preparationRange');
  if (deliveryAlertKeys.some((key) => { const value = form.alerts[key].trim(); return value !== '' && (!/^\d+$/.test(value) || Number(value) > 1440); })) issues.push('alertRange');
  if (form.intervals.some((interval) => !validInterval(interval))) issues.push('intervalInvalid');
  const dates = new Set<string>();
  for (const exception of form.exceptions) {
    const invalidDate = !/^\d{4}-\d{2}-\d{2}$/.test(exception.date) || dates.has(exception.date);
    const invalidIntervals = exception.closed
      ? exception.intervals.length > 0
      : exception.intervals.some((interval) => !validInterval(interval) || interval.weekday !== isoWeekdayOfDate(exception.date));
    if (invalidDate || invalidIntervals) {
      issues.push('exceptionInvalid');
      break;
    }
    dates.add(exception.date);
  }
  if (form.orderingEnabled) {
    if (!form.delivery && !form.pickup) issues.push('modesRequired');
    if (minutes === '') issues.push('preparationRequired');
    if (form.intervals.length === 0) issues.push('intervalsRequired');
  }
  return issues;
}

export function orderingPayloadFromForm(form: DeliveryOrderingForm): DeliveryOrderingPayload {
  const modes: Array<'delivery' | 'pickup'> = [];
  if (form.delivery) modes.push('delivery');
  if (form.pickup) modes.push('pickup');
  const minutes = form.preparationMinutes.trim();
  return {
    delivery_auto_accept_enabled: form.autoAccept,
    ordering_enabled: form.orderingEnabled,
    ordering_paused: form.paused,
    fulfillment_modes: modes,
    pickup_preparation_minutes: minutes === '' ? null : Number(minutes),
    schedule: {
      intervals: form.intervals.map((item) => ({ ...item })),
      date_exceptions: form.exceptions.map((item) => ({ date: item.date, closed: item.closed, intervals: item.closed ? [] : item.intervals.map((interval) => ({ ...interval, weekday: isoWeekdayOfDate(item.date) })) })),
    },
    ...(Object.fromEntries(deliveryAlertKeys.map((key) => [key, form.alerts[key].trim() === '' ? null : Number(form.alerts[key])])) as DeliveryAlertPayload),
  };
}
