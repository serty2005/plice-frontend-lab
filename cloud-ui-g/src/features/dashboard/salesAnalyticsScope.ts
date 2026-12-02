import { ReportingSalesFilter } from '../analytics';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function isISOCalendarDate(value: string) {
  if (!isoDatePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function currentBusinessDate(
  instant = new Date(),
  timeZone?: string,
  boundaryLocalTime = '00:00',
) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || undefined,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  const date = `${value('year')}-${value('month')}-${value('day')}`;
  const localMinutes = Number(value('hour')) * 60 + Number(value('minute'));
  const [boundaryHour, boundaryMinute] = boundaryLocalTime.split(':').map(Number);
  const boundaryMinutes = Number.isInteger(boundaryHour) && Number.isInteger(boundaryMinute)
    ? boundaryHour * 60 + boundaryMinute
    : 0;
  if (localMinutes >= boundaryMinutes) return date;
  const previous = new Date(`${date}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
}

export function normalizeBusinessDateRange(from: unknown, to: unknown, fallback: string) {
  const normalizedFrom = typeof from === 'string' && isISOCalendarDate(from) ? from : fallback;
  const normalizedTo = typeof to === 'string' && isISOCalendarDate(to) ? to : fallback;
  return normalizedFrom <= normalizedTo
    ? { businessDateFrom: normalizedFrom, businessDateTo: normalizedTo }
    : { businessDateFrom: fallback, businessDateTo: fallback };
}

export function buildSalesAnalyticsFilter(input: {
  restaurantId: string;
  businessDateFrom: string;
  businessDateTo: string;
  salesPointId?: string;
}): ReportingSalesFilter {
  return {
    restaurant_id: input.restaurantId,
    business_date_from: input.businessDateFrom,
    business_date_to: input.businessDateTo,
    sales_point_id: input.salesPointId?.trim() || undefined,
  };
}
