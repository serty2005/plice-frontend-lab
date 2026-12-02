import type { SalesOverview } from '../analytics';
import type { AnalyticsReport } from './analyticsReport';

/** Включительные бизнес-даты выбранного отчёта. */
export type LiveRange = { from: string; to: string };
type Currency = Pick<SalesOverview['totals'][number], 'currency_code' | 'currency_minor_unit_digits'>;
/** Сумма календарного интервала в одной валюте и scale. */
export type LiveBucket = LiveRange & { amount: bigint };
const dayMs = 86400000;
const shiftDate = (date: string, days: number) => new Date(Date.parse(date + 'T00:00:00Z') + days * dayMs).toISOString().slice(0, 10);

/** Сравниваем равные включительные интервалы, независимо от длины месяца. */
export function precedingPeriod(range: LiveRange): LiveRange {
  const length = (Date.parse(range.to) - Date.parse(range.from)) / dayMs + 1;
  return { from: shiftDate(range.from, -length), to: shiftDate(range.from, -1) };
}

/** Валюта и scale вместе определяют денежную группу; конвертация здесь запрещена. */
export function sameLiveCurrency(left: Currency, right: Currency) {
  return left.currency_code === right.currency_code && left.currency_minor_unit_digits === right.currency_minor_unit_digits;
}

function calendarBucket(date: string, group: 'week' | 'month'): LiveRange {
  if (group === 'week') {
    const from = shiftDate(date, -((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7));
    return { from, to: shiftDate(from, 6) };
  }
  const next = new Date(date + 'T00:00:00Z');
  next.setUTCMonth(next.getUTCMonth() + 1, 1);
  return { from: date.slice(0, 7) + '-01', to: shiftDate(next.toISOString().slice(0, 10), -1) };
}

/** Группируем полный daily snapshot, а не страницу чеков; края обрезаны scope. */
export function groupLiveRevenue(days: SalesOverview['daily'], currency: Currency, range: LiveRange, group: 'week' | 'month'): LiveBucket[] {
  const buckets = new Map<string, LiveBucket>();
  for (const day of days) {
    if (!sameLiveCurrency(day, currency) || day.business_date_local < range.from || day.business_date_local > range.to) continue;
    const calendar = calendarBucket(day.business_date_local, group);
    const from = calendar.from < range.from ? range.from : calendar.from;
    const to = calendar.to > range.to ? range.to : calendar.to;
    const bucket = buckets.get(from) ?? { from, to, amount: 0n };
    bucket.amount += BigInt(day.gross_minor);
    buckets.set(from, bucket);
  }
  return [...buckets.values()].sort((a, b) => a.from.localeCompare(b.from));
}

/** Экспорт содержит только полные серверные агрегаты, без неполной страницы чеков. */
export function buildLiveSalesReport(data: SalesOverview, range: LiveRange, restaurantName: string, t: (key: string) => string): AnalyticsReport {
  const currencyHeaders = [t('finance.currency'), t('analyticsWorkspace.live.minorDigits')];
  const currency = (row: Currency) => [row.currency_code, row.currency_minor_unit_digits];
  return {
    title: 'Plice · ' + t('analyticsWorkspace.salesReport'),
    meta: [restaurantName, range.from + ' — ' + range.to, t('finance.sourceCoverage'), t('analyticsWorkspace.live.exportNote'), data.definition_version, data.computed_at, JSON.stringify(data.scope)],
    sections: [
      { id: 'summary', title: t('analyticsWorkspace.overview'), headers: [...currencyHeaders, t('finance.grossSales'), t('finance.checks'), t('finance.average')], rows: data.totals.map(row => [...currency(row), row.gross_minor, row.check_count, row.average_check_minor]) },
      { id: 'daily', title: t('analyticsWorkspace.date'), headers: [t('analyticsWorkspace.date'), ...currencyHeaders, t('finance.grossSales'), t('finance.checks'), t('finance.average')], rows: data.daily.map(row => [row.business_date_local, ...currency(row), row.gross_minor, row.check_count, row.average_check_minor]) },
      { id: 'categories', title: t('analyticsWorkspace.groups'), headers: [t('analyticsWorkspace.groups'), ...currencyHeaders, t('finance.grossSales')], rows: data.categories.map(row => [row.category_name || t('finance.uncategorized'), ...currency(row), row.gross_minor]) },
    ],
  };
}
