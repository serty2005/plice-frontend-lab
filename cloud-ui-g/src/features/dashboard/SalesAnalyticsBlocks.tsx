import { useEffect, useMemo, useState } from 'react';
import { listProviderCommissions, type ProviderCommissionReportRow, getSettlementReport, type SettlementReport, listCashSessionSummary, listCategorySalesSummary, listHourlyAverageRevenue, listTopSoldItems, type ReportingSalesFilter } from '../analytics';
import { listSalesPoints } from '../topology';
import { CashSessionSummary, CategorySalesSummary, HourlyAverageRevenue, TopSoldItem } from '../analytics';
import { SalesPoint } from '../topology';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatCount, formatIsoDateTime, formatMoneyMinor, type CurrencySettings } from '../../shared/utils/format';
import { formatLabelValue, formatMoneyMinorByCurrencyCode, formatShare } from '../../shared/utils/dashboardFormat';
import Badge from '../../shared/ui/Badge';
import DataTable from '../../shared/ui/DataTable';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import { buildSalesAnalyticsFilter } from './salesAnalyticsScope';

export type SalesAnalyticsBlockId = 'categorySales' | 'topItems' | 'hourlyRevenue' | 'cashSessions' | 'settlements';

export type SalesAnalyticsFilter = Pick<ReportingSalesFilter, 'business_date_from' | 'business_date_to' | 'sales_point_id'>;

type SalesAnalyticsBlocksProps = {
  restaurantId: string;
  restaurantName?: string;
  restaurantCurrency?: string;
  businessDayBoundaryLocalTime?: string;
  currencySettings?: CurrencySettings;
  filter: SalesAnalyticsFilter;
  visibleBlocks?: SalesAnalyticsBlockId[];
  showRestaurantHeader?: boolean;
};

type AsyncState = 'loading' | 'ready' | 'error';

const allBlocks: SalesAnalyticsBlockId[] = ['categorySales', 'topItems', 'hourlyRevenue', 'cashSessions', 'settlements'];

function cashSessionStatusTone(status: string): 'success' | 'accent' | 'neutral' {
  if (status === 'closed') return 'success';
  if (status === 'open' || status === 'opened') return 'accent';
  return 'neutral';
}

function orderedBusinessHours(boundary: string | undefined) {
  const start = Number.parseInt(boundary?.slice(0, 2) ?? '0', 10);
  const firstHour = Number.isInteger(start) && start >= 0 && start <= 23 ? start : 0;
  return Array.from({ length: 24 }, (_, index) => (firstHour + index) % 24);
}

function hourValue(hour: number) {
  return `${String(hour).padStart(2, '0')}:00`;
}

function formatSalesMoney(value: number, currency: string, currencySettings?: CurrencySettings) {
  return currencySettings?.code === currency
    ? formatMoneyMinor(value, currencySettings)
    : formatMoneyMinorByCurrencyCode(value, currency);
}

function useSalesResource<T>(enabled: boolean, action: () => Promise<T>) {
  const [state, setState] = useState<AsyncState>(enabled ? 'loading' : 'ready');
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!enabled) {
      setData(null);
      setError(null);
      setState('ready');
      return;
    }
    let cancelled = false;
    setState('loading');
    setError(null);
    action()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setState('ready');
      })
      .catch((nextError) => {
        if (cancelled) return;
        setData(null);
        setError(nextError);
        setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [action, enabled]);

  return { data, error, state };
}

function BlockState({ state, empty, error }: { state: AsyncState; empty: string; error?: unknown }) {
  const { t, locale } = useI18n();
  if (state === 'loading') return <p className="text-sm text-pos-text-muted">{t('ui.loading')}</p>;
  if (state === 'error') return <SafeErrorBanner error={error} />;
  return <p className="text-sm text-pos-text-muted">{empty}</p>;
}

function CategorySalesBlock({ filter, currencySettings }: { filter: ReportingSalesFilter; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const action = useMemo(() => () => listCategorySalesSummary({ ...filter, limit: 10, offset: 0 }), [filter]);
  const { data, error, state } = useSalesResource<CategorySalesSummary[]>(true, action);
  const items = data ?? [];

  return <article className="ui-section min-w-0">
    <div className="ui-section-heading"><h3>{t('dashboard.blocks.categorySales.title')}</h3><Badge>{formatCount(items.length, locale)}</Badge></div>
    {items.length ? <DataTable columns={[
      { key: 'name', header: t('dashboard.blocks.categorySales.title'), render: item => item.category_name },
      { key: 'quantity', header: t('dashboard.blocks.quantity'), align: 'right', render: item => formatCount(item.quantity, locale) },
      { key: 'revenue', header: t('ringOperations.analytics.revenue'), align: 'right', render: item => <span className="tabular-nums">{formatSalesMoney(item.revenue_minor, item.currency, currencySettings)}</span> },
      { key: 'share', header: t('ringOperations.analytics.share'), align: 'right', render: item => formatShare(item.share_basis_points) },
    ]} rows={items} rowKey={item => `${item.category_id}-${item.currency}`} emptyLabel={t('dashboard.blocks.categorySales.empty')} /> : <BlockState state={state} error={error} empty={t('dashboard.blocks.categorySales.empty')} />}
  </article>;
}

function TopItemsBlock({ filter, currencySettings }: { filter: ReportingSalesFilter; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const action = useMemo(() => () => listTopSoldItems({ ...filter, limit: 10, offset: 0 }), [filter]);
  const { data, error, state } = useSalesResource<TopSoldItem[]>(true, action);
  const items = data ?? [];

  return <article className="ui-section min-w-0">
    <div className="ui-section-heading"><h3>{t('dashboard.blocks.topItems.title')}</h3></div>
    {items.length ? <DataTable columns={[
      { key: 'name', header: t('dashboard.blocks.topItems.title'), render: item => item.name },
      { key: 'quantity', header: t('dashboard.blocks.quantity'), align: 'right', render: item => formatCount(item.quantity, locale) },
      { key: 'revenue', header: t('ringOperations.analytics.revenue'), align: 'right', render: item => <span className="tabular-nums">{formatSalesMoney(item.revenue_minor, item.currency, currencySettings)}</span> },
      { key: 'share', header: t('ringOperations.analytics.share'), align: 'right', render: item => formatShare(item.share_basis_points) },
    ]} rows={items} rowKey={item => `${item.catalog_item_id}-${item.menu_item_id}-${item.currency}`} emptyLabel={t('dashboard.blocks.topItems.empty')} /> : <BlockState state={state} error={error} empty={t('dashboard.blocks.topItems.empty')} />}
  </article>;
}

function HourlyRevenueBlock({ filter, businessDayBoundaryLocalTime, currencySettings }: { filter: ReportingSalesFilter; businessDayBoundaryLocalTime?: string; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const action = useMemo(() => () => listHourlyAverageRevenue({ ...filter, limit: 24, offset: 0 }), [filter]);
  const { data, error, state } = useSalesResource<HourlyAverageRevenue[]>(true, action);
  const items = data ?? [];
  const byHour = useMemo(() => new Map(items.map((item) => [item.hour_local, item])), [items]);
  const hours = useMemo(() => orderedBusinessHours(businessDayBoundaryLocalTime), [businessDayBoundaryLocalTime]);
  const maxAverage = Math.max(1, ...items.map((item) => item.average_revenue_minor));

  return (
    <article className="ui-section xl:col-span-2">
      <div>
        <h3 className="text-sm font-semibold text-pos-text-primary">{t('dashboard.blocks.hourlyRevenue.title')}</h3>
        <p className="mt-1 text-xs text-pos-text-muted">{t('dashboard.blocks.hourlyRevenue.subtitle')}</p>
      </div>
      {items.length > 0 ? (
        <>
          <div className="mt-3 flex h-44 items-end gap-1 border-b border-pos-border px-2 py-3" aria-label={t('dashboard.blocks.hourlyRevenue.title')}>
            {hours.map((hour) => {
              const item = byHour.get(hourValue(hour));
              const height = item ? Math.max(8, Math.round((item.average_revenue_minor / maxAverage) * 100)) : 0;
              return (
                <div key={hour} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
                  <div className="rounded-t bg-pos-accent" style={{ height: `${height}%` }} title={item ? `${hourValue(hour)}: ${formatSalesMoney(item.average_revenue_minor, item.currency, currencySettings)}` : hourValue(hour)} />
                  <span className="truncate text-center font-mono text-[9px] text-pos-text-muted">{String(hour).padStart(2, '0')}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div key={item.hour_local} className="border-b border-pos-border px-1 py-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-pos-text-primary">{item.hour_local}</span>
                  <span className="font-mono text-pos-text-muted">{formatCount(item.check_count, locale)}</span>
                </div>
                <p className="mt-1 font-mono text-pos-text-primary">{formatSalesMoney(item.average_revenue_minor, item.currency, currencySettings)}</p>
              </div>
            ))}
          </div>
        </>
      ) : <div className="mt-4"><BlockState state={state} error={error} empty={t('dashboard.blocks.hourlyRevenue.empty')} /></div>}
    </article>
  );
}

function CashSessionsBlock({ filter, currencySettings }: { filter: ReportingSalesFilter; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const sessionsAction = useMemo(() => () => listCashSessionSummary({ ...filter, limit: 10, offset: 0 }), [filter]);
  const pointsAction = useMemo(() => () => listSalesPoints(filter.restaurant_id), [filter.restaurant_id]);
  const { data, error, state } = useSalesResource<CashSessionSummary[]>(true, sessionsAction);
  const { data: salesPoints } = useSalesResource<SalesPoint[]>(true, pointsAction);
  const sessions = data ?? [];

  return (
    <article className="ui-section xl:col-span-2">
      <div>
        <h3 className="text-sm font-semibold text-pos-text-primary">{t('dashboard.blocks.cashSessions.title')}</h3>
        <p className="mt-1 text-xs text-pos-text-muted">{t('dashboard.blocks.cashSessions.subtitle')}</p>
      </div>
      {sessions.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="ui-table min-w-[700px] w-full text-left">
            <thead>
              <tr className="border-b border-pos-border">
                <th className="pb-2 pr-4 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.salesPoint')}</th>
                <th className="pb-2 pr-4 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.status')}</th>
                <th className="pb-2 pr-4 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.expected')}</th>
                <th className="pb-2 pr-4 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.actual')}</th>
                <th className="pb-2 pr-4 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.activity')}</th>
                <th className="pb-2 font-bold text-[10.5px] text-pos-text-muted">{t('dashboard.blocks.cashSessions.table.closer')}</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((item) => (
                <tr key={item.cash_session_id} className="border-b border-pos-surface-raised last:border-b-0">
                  <td className="py-3 pr-4 align-top">
                    <p className="font-medium text-pos-text-primary">{salesPoints?.find((point) => point.id === item.sales_point_id)?.name || item.sales_point_id || t('dashboard.blocks.cashSessions.unknownSalesPoint')}</p>
                    <p className="mt-1 font-mono text-[11px] text-pos-text-muted">{item.cash_session_id}</p>
                    <p className="mt-1 text-[11px] text-pos-text-muted">{formatIsoDateTime(item.opened_at, locale)}</p>
                  </td>
                  <td className="py-3 pr-4 align-top">
                    <StatusBadge tone={cashSessionStatusTone(item.status)}>{t(`dashboard.blocks.cashSessions.statuses.${item.status}`)}</StatusBadge>
                    <p className="mt-1 text-[11px] text-pos-text-muted">{item.closed_at ? formatIsoDateTime(item.closed_at, locale) : t('dashboard.blocks.cashSessions.stillOpen')}</p>
                  </td>
                  <td className="py-3 pr-4 align-top font-mono text-pos-text-primary">{formatSalesMoney(item.expected_cash_amount, item.currency, currencySettings)}</td>
                  <td className="py-3 pr-4 align-top">
                    <p className="font-mono text-pos-text-primary">{item.actual_cash_amount === undefined ? t('dashboard.blocks.cashSessions.noActualCash') : formatSalesMoney(item.actual_cash_amount, item.currency, currencySettings)}</p>
                    <p className={`mt-1 text-[11px] ${item.difference_amount === undefined ? 'text-pos-text-muted' : item.difference_amount === 0 ? 'text-pos-success' : 'text-pos-danger'}`}>
                      {item.difference_amount === undefined ? '' : formatLabelValue(t('dashboard.blocks.cashSessions.labels.difference'), formatSalesMoney(item.difference_amount, item.currency, currencySettings))}
                    </p>
                  </td>
                  <td className="py-3 pr-4 align-top text-pos-text-primary">
                    <p>{formatLabelValue(t('dashboard.blocks.cashSessions.labels.checks'), formatCount(item.check_count, locale))}</p>
                    <p className="mt-1 text-[11px] text-pos-text-muted">{formatLabelValue(t('dashboard.blocks.cashSessions.labels.orders'), formatCount(item.order_count, locale))}</p>
                  </td>
                  <td className="py-3 align-top text-[11px] text-pos-text-muted">{item.closed_by_employee_id || t('dashboard.blocks.cashSessions.notClosed')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="mt-4"><BlockState state={state} error={error} empty={t('dashboard.blocks.cashSessions.empty')} /></div>}
    </article>
  );
}

/** Единый набор bounded Cloud sales-блоков для dashboard и restaurant-scoped reports. */
export default function SalesAnalyticsBlocks({
  restaurantId,
  restaurantName,
  restaurantCurrency,
  businessDayBoundaryLocalTime,
  currencySettings,
  filter,
  visibleBlocks = allBlocks,
  showRestaurantHeader = false,
}: SalesAnalyticsBlocksProps) {
  const { t, locale } = useI18n();
  const activeBlocks = allBlocks.filter((block) => visibleBlocks.includes(block));
  const reportingFilter = useMemo<ReportingSalesFilter>(() => buildSalesAnalyticsFilter({
    restaurantId,
    businessDateFrom: filter.business_date_from ?? '',
    businessDateTo: filter.business_date_to ?? '',
    salesPointId: filter.sales_point_id,
  }), [filter.business_date_from, filter.business_date_to, filter.sales_point_id, restaurantId]);

  if (!restaurantId || activeBlocks.length === 0) return null;

  return (
    <section className="space-y-3" aria-label={restaurantName || t('dashboard.pageTitle')}>
      {showRestaurantHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border-l-4 border-pos-accent bg-pos-surface-raised px-3 py-2">
          <h2 className="text-sm font-semibold text-pos-text-primary">{restaurantName}</h2>
          {restaurantCurrency ? <span className="font-mono text-xs font-semibold text-pos-text-muted">{restaurantCurrency}</span> : null}
        </div>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-2">
        {activeBlocks.includes('categorySales') ? <CategorySalesBlock filter={reportingFilter} currencySettings={currencySettings} /> : null}
        {activeBlocks.includes('topItems') ? <TopItemsBlock filter={reportingFilter} currencySettings={currencySettings} /> : null}
        {activeBlocks.includes('hourlyRevenue') ? <HourlyRevenueBlock filter={reportingFilter} businessDayBoundaryLocalTime={businessDayBoundaryLocalTime} currencySettings={currencySettings} /> : null}
        {activeBlocks.includes('settlements') ? <SettlementsBlock filter={reportingFilter} currencySettings={currencySettings} /> : null}
        {activeBlocks.includes('cashSessions') ? <CashSessionsBlock filter={reportingFilter} currencySettings={currencySettings} /> : null}
      </div>
    </section>
  );
}


// Сводка независима от кассовой смены; фильтр конкретной кассы к ней неприменим.
function SettlementsBlock({ filter, currencySettings }: { filter: ReportingSalesFilter; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const [refresh, setRefresh] = useState(0);
  const action = useMemo(() => () => getSettlementReport(filter), [filter, refresh]);
  const enabled = !filter.sales_point_id;
  const { data, error, state } = useSalesResource<SettlementReport>(enabled, action);
  return <article className="ui-section xl:col-span-2" aria-label={t('settlementReport.title')}>
    <div className="flex flex-wrap justify-between gap-3"><h3 className="text-sm font-semibold">{t('settlementReport.title')}</h3><button type="button" className="min-h-7 border border-pos-border px-3 text-sm" disabled={!enabled || state === 'loading'} onClick={() => setRefresh(v => v + 1)}>{t('settlementReport.refresh')}</button></div>
    <p className="mt-2 text-xs text-pos-text-muted">{t('settlementReport.description')}</p>
    <p className="mt-1 text-xs text-pos-text-muted">{t('settlementReport.archive')}</p>
    {!enabled ? <p className="mt-4 text-sm">{t('settlementReport.cashScope')}</p> : state !== 'ready' || !data ? <div className="mt-4"><BlockState state={state} error={error} empty={t('settlementReport.empty')} /></div> : <>
      <div className="mt-4 flex flex-wrap gap-6">{data.sales.map(sale => <div key={sale.currency}><p className="text-xs text-pos-text-muted">{t('settlementReport.sales')} · {t('settlementReport.checks')}: {sale.check_count}</p><p className="font-mono text-lg">{formatSalesMoney(sale.gross_minor, sale.currency, currencySettings)}</p></div>)}</div>
      <p className="mt-3 text-sm">{t('settlementReport.pending')}: <strong>{data.pending_compensations_count}</strong></p>
      {data.settlements.length === 0 ? <p className="mt-4 text-sm text-pos-text-muted">{t('settlementReport.empty')}</p> : <div className="mt-4 overflow-x-auto"><table className="ui-table min-w-[720px] w-full text-left"><thead><tr>{['channel','method','currency','captured','refunded','voided','net'].map(key => <th key={key} className="p-2 border-b border-pos-border">{t(`settlementReport.${key}`)}</th>)}</tr></thead><tbody>{data.settlements.map(row => <tr key={`${row.settlement_scope}/${row.method}/${row.currency}`}>
        <td className="p-2">{t(`settlementReport.${row.settlement_scope}`)}</td><td className="p-2">{['cash', 'card', 'other'].includes(row.method) ? t(`paymentMethods.kinds.${row.method}`) : row.method}</td><td className="p-2">{row.currency}</td>{[row.captured_minor,row.refunded_minor,row.voided_minor,row.net_minor].map((value,index) => <td key={index} className="p-2 whitespace-nowrap font-mono">{formatSalesMoney(value,row.currency,currencySettings)}</td>)}
      </tr>)}</tbody></table></div>}
    </>}
    {enabled && <ProviderCommissionsBlock key={JSON.stringify(filter)} filter={filter} currencySettings={currencySettings} />}
  </article>;
}


// Комиссия не привязана к кассе и не увеличивает продажи сводки выше.
function ProviderCommissionsBlock({ filter, currencySettings }: { filter: ReportingSalesFilter; currencySettings?: CurrencySettings }) {
  const { t, locale } = useI18n();
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const action = useMemo(() => () => listProviderCommissions(filter, offset), [filter, offset, refresh]);
  const { data, error, state } = useSalesResource<ProviderCommissionReportRow[]>(true, action);
  return <section className="mt-6 border-t border-pos-border pt-4 space-y-3" aria-label={t('providerCommission.title')}>
    <div className="flex flex-wrap justify-between gap-3"><h4 className="font-semibold">{t('providerCommission.title')}</h4><button type="button" className="min-h-7 border border-pos-border px-3 text-sm" disabled={state === 'loading'} onClick={() => setRefresh(v => v + 1)}>{t('providerCommission.refresh')}</button></div>
    <p className="text-xs text-pos-text-muted">{t('providerCommission.reportHelp')}</p>
    {state !== 'ready' || !data ? <BlockState state={state} error={error} empty={t('providerCommission.empty')} /> : data.length === 0 ? <p className="text-sm">{t('providerCommission.empty')}</p> : <div className="overflow-x-auto"><table className="ui-table min-w-[720px] w-full text-left"><thead><tr>{['order','currency','guest_total_minor','estimated_provider_commission_minor','provider_commission_minor','source'].map(key => <th key={key} className="p-2 border-b border-pos-border">{t(`providerCommission.${key}`)}</th>)}</tr></thead><tbody>{data.map(row => <tr key={row.order_id}>
      <td className="p-2 break-all">{row.order_id}</td><td className="p-2">{row.currency}</td>{[row.guest_total_minor,row.estimated_provider_commission_minor,row.provider_commission_minor].map((value,i) => <td key={i} className="p-2 whitespace-nowrap font-mono">{formatSalesMoney(value,row.currency,currencySettings)}</td>)}
      <td className="p-2">{t(row.confirmation ? 'providerCommission.confirmed' : 'providerCommission.estimate')}{row.confirmation && <p>{row.confirmation.provider_id} · {row.confirmation.document_reference}</p>}</td>
    </tr>)}</tbody></table></div>}
    <div className="flex gap-3"><button type="button" className="min-h-7 border border-pos-border px-3 text-sm" disabled={offset === 0 || state === 'loading'} onClick={() => setOffset(v => Math.max(0,v - 50))}>{t('providerCommission.previous')}</button><button type="button" className="min-h-7 border border-pos-border px-3 text-sm" disabled={state !== 'ready' || !data || data.length < 50} onClick={() => setOffset(v => v + 50)}>{t('providerCommission.next')}</button></div>
  </section>;
}
