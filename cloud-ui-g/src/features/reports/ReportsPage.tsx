import { useOptionalUserProfile } from '../../shared/profile/UserProfileProvider';
import { useReportingScope } from '../../shared/navigation/ReportingScope';
import { FinancePage } from '../finance';
import { SalesOverviewPanel } from '../dashboard';
import type { Restaurant } from '../organization';
import type { Currency } from '../reference';
import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChefHat, Filter, RefreshCw, ScanLine } from 'lucide-react';
import { listFinancialOperations, listCheckerActivationSummary, listKitchenTimingSummary, listSalesKitchenSummary, listStockMoveSummary } from '../analytics';
import { listSalesPoints } from '../topology';
import { listCatalogItems, type CatalogItem } from '../catalog';
import { FinancialOperationProjection, CheckerActivationSummary, KitchenTimingSummary, SalesKitchenSummary, StockMoveSummary } from '../analytics';
import { SalesPoint } from '../topology';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Badge from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import DataTable, { Pagination, type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Tabs from '../../shared/ui/Tabs';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { defaultCurrencySettings, formatCount, formatIsoDateTime, formatMoneyMinor } from '../../shared/utils/format';
import type { CurrencySettings } from '../../shared/utils/format';
import { currentBusinessDate, SalesAnalyticsBlocks } from '../dashboard';
import { hasEntitlement } from '../../shared/licenseModules';

type ReportsPageProps = {
  restaurantId: string;
  restaurantName?: string;
  restaurantCurrency?: string;
  businessDayBoundaryLocalTime?: string;
  restaurantTimezone?: string;
  currencySettings?: CurrencySettings;
  entitlements: Record<string, boolean>;
  restaurants?: Restaurant[]; currencies?: Currency[]; onOpenExpense?: (id:string)=>void;
};

type OperationTypeFilter = '' | 'refund' | 'cancellation';
type ReportStatus = 'idle' | 'loading' | 'ready' | 'blocked';
type ReportTab = 'settlements' | 'expenses' | 'sales' | 'operations' | 'kitchen' | 'stock' | 'tickets';

const reportLimit = 50;

function parseDecimalQuantity(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatQuantity(value: string, locale = 'en') {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : locale === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 3 }).format(parseDecimalQuantity(value));
}

function formatSeconds(value: number) {
  if (value <= 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function reportCurrencySettings(code: string, selected?: CurrencySettings) {
  if (selected?.code === code) return selected;
  return { ...defaultCurrencySettings, code, symbol: code, minorUnitDigits: 2 };
}

export default function ReportsPage({
  restaurantId,
  restaurantName,
  restaurantCurrency,
  businessDayBoundaryLocalTime,
  restaurantTimezone,
  currencySettings,
  entitlements, restaurants = [], currencies = [], onOpenExpense,
}: ReportsPageProps) {
  const { t, locale } = useI18n();
  const initialBusinessDate = currentBusinessDate(new Date(), restaurantTimezone, businessDayBoundaryLocalTime);
  const addressedScope = useReportingScope(initialBusinessDate);
  const businessDateFrom=addressedScope.dateFrom; const businessDateTo=addressedScope.dateTo; const salesPointId=addressedScope.salesPoint??'';
  const setBusinessDateFrom=(dateFrom:string)=>addressedScope.set({dateFrom}); const setBusinessDateTo=(dateTo:string)=>addressedScope.set({dateTo});
  const setSalesPointId=(salesPoint:string|((current:string)=>string))=>addressedScope.set({salesPoint:typeof salesPoint==='function'?salesPoint(salesPointId):salesPoint});
  const profile=useOptionalUserProfile(); const canFinance=Boolean(profile?.identity&&(profile.identity.organization_manage||profile.identity.finance_view));
  const [operationType, setOperationType] = useState<OperationTypeFilter>('');
  const [shiftId, setShiftId] = useState('');
  const [originalShiftId, setOriginalShiftId] = useState('');
  const [checkId, setCheckId] = useState('');
  const [offset, setOffset] = useState(0);
  const [operations, setOperations] = useState<FinancialOperationProjection[]>([]);
  const [salesKitchenSummary, setSalesKitchenSummary] = useState<SalesKitchenSummary[]>([]);
  const [stockMoveSummary, setStockMoveSummary] = useState<StockMoveSummary[]>([]);
  const [kitchenTimingSummary, setKitchenTimingSummary] = useState<KitchenTimingSummary[]>([]);
  const [salesPoints, setSalesPoints] = useState<SalesPoint[]>([]);
  const [checkerActivations, setCheckerActivations] = useState<CheckerActivationSummary[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const canCloud = hasEntitlement(entitlements, 'cloud-subscription');
  const canKitchen = hasEntitlement(entitlements, 'kitchen-mode');
  const canTickets = hasEntitlement(entitlements, 'ticket-mode');
  const reportTabs: ReportTab[] = ['sales', 'settlements', 'operations', ...(canFinance?['expenses'] as ReportTab[]:[]), ...(canKitchen ? ['kitchen', 'stock'] as ReportTab[] : []), ...(canTickets ? ['tickets'] as ReportTab[] : [])];
  const [requestedReport, setActiveReport] = useWorkspaceTab<ReportTab>('sales', reportTabs);
  const activeReport = reportTabs.includes(requestedReport) ? requestedReport : 'sales';
  const showSales = activeReport === 'sales';
  const showOperations = activeReport === 'operations';
  const showActivity = false;
  const showKitchen = canKitchen && (activeReport === 'kitchen');
  const showStock = canKitchen && (activeReport === 'stock');
  const showTickets = canTickets && (activeReport === 'tickets');
  const [reloadToken,setReloadToken]=useState(0);
  const requestVersion = useRef(0);
  const [status, setStatus] = useState<ReportStatus>('idle');
  const [error, setError] = useState<unknown>(null);

  const reload = useCallback(async () => {
    if (!restaurantId || !canCloud || activeReport==='expenses') {
      setOperations([]);
      setSalesKitchenSummary([]);
      setStockMoveSummary([]);
      setKitchenTimingSummary([]);
      setSalesPoints([]);
      setCheckerActivations([]);
      setCatalogItems([]);
      setStatus('idle');
      return;
    }

    const version = ++requestVersion.current;
    setStatus('loading');
    setError(null);
    try {
      const [nextOperations, nextSalesKitchenSummary, nextStockMoveSummary, nextKitchenTimingSummary, nextSalesPoints, nextCheckerActivations, nextCatalogItems] = await Promise.all([
        showOperations ? listFinancialOperations({
          restaurant_id: restaurantId,
          business_date_from: businessDateFrom,
          business_date_to: businessDateTo,
          operation_type: operationType,
          shift_id: shiftId,
          original_shift_id: originalShiftId,
          check_id: checkId,
          limit: reportLimit,
          offset,
        }) : Promise.resolve([]),
        showActivity ? listSalesKitchenSummary({
          restaurant_id: restaurantId,
          business_date_from: businessDateFrom,
          business_date_to: businessDateTo,
          group_by: 'business_date',
          limit: 25,
          offset: 0,
        }) : Promise.resolve([]),
        showStock ? listStockMoveSummary({
          restaurant_id: restaurantId,
          business_date_from: businessDateFrom,
          business_date_to: businessDateTo,
          group_by: 'catalog_item',
          limit: 25,
          offset: 0,
        }) : Promise.resolve([]),
        showKitchen ? listKitchenTimingSummary({
          restaurant_id: restaurantId,
          business_date_from: businessDateFrom,
          business_date_to: businessDateTo,
          group_by: 'station',
          limit: 25,
          offset: 0,
        }) : Promise.resolve([]),
        showSales ? listSalesPoints(restaurantId).catch(() => null) : Promise.resolve(null),
        showTickets ? listCheckerActivationSummary(restaurantId, `${businessDateFrom}T00:00:00Z`, `${businessDateTo}T23:59:59.999Z`).catch(() => []) : Promise.resolve([]),
        // Названия дополняют отчёт: отказ справочника не скрывает подтверждённые движения.
        showStock ? listCatalogItems(restaurantId).catch(() => []) : Promise.resolve([]),
      ]);
      if (version !== requestVersion.current) return;
      setOperations(nextOperations);
      setSalesKitchenSummary(nextSalesKitchenSummary);
      setStockMoveSummary(nextStockMoveSummary);
      setKitchenTimingSummary(nextKitchenTimingSummary);
      if(nextSalesPoints){setSalesPoints(nextSalesPoints);setSalesPointId((current) => current && nextSalesPoints.some((item) => item.id === current) ? current : '');}
      setCheckerActivations(nextCheckerActivations);
      setCatalogItems(nextCatalogItems);
      setStatus('ready');
    } catch (nextError) {
      if (version !== requestVersion.current) return;
      setStatus('blocked');
      setError(nextError);
    }
  }, [businessDateFrom, businessDateTo, canCloud, checkId, offset, operationType, originalShiftId, restaurantId, shiftId, showActivity, showKitchen, showOperations, showSales, showStock, showTickets]);

  useEffect(() => {
    void reload();
    return () => { requestVersion.current += 1; };
  }, [reload]);

  useEffect(() => {
    setOffset(0);
  }, [businessDateFrom, businessDateTo, checkId, operationType, originalShiftId, shiftId]);

  const summary = useMemo(() => {
    const refunds = operations.filter((item) => item.operation_type === 'refund').length;
    const cancellations = operations.filter((item) => item.operation_type === 'cancellation').length;
    const saleEvents = salesKitchenSummary.reduce((total, item) => total + item.sale_event_count, 0);
    const stockMoves = stockMoveSummary.reduce((total, item) => total + item.move_count, 0);
    const avgReadySeconds = kitchenTimingSummary.length === 0
      ? 0
      : Math.round(kitchenTimingSummary.reduce((total, item) => total + item.avg_start_to_ready_seconds, 0) / kitchenTimingSummary.length);
    return { refunds, cancellations, saleEvents, stockMoves, avgReadySeconds };
  }, [kitchenTimingSummary, operations, salesKitchenSummary, stockMoveSummary]);

  const catalogById = new Map(catalogItems.map(item => [item.id, item]));
  const groupLabel = (value: string) => value || t('reports.unknownGroup');
  const money = (value: number, currency: string) => formatMoneyMinor(value, reportCurrencySettings(currency, currencySettings));
  const checkerColumns: DataTableColumn<CheckerActivationSummary>[] = [
    { key: 'section', header: t('reports.checker.section'), render: (item) => <span className="font-semibold">{item.section_name}</span> },
    { key: 'activations', header: t('reports.checker.activations'), align: 'right', render: (item) => formatCount(item.activation_count, locale) },
    { key: 'checks', header: t('reports.checker.checks'), align: 'right', render: (item) => formatCount(item.check_count, locale) },
    { key: 'denied', header: t('reports.checker.denied'), align: 'right', render: (item) => formatCount(item.denied_count, locale) },
  ];
  const rangeLabel = (from: number, to: number) => {
    const isEmptyPage = from === to;
    return t('reports.pagination.range')
      .replace('{from}', String(isEmptyPage ? 0 : from + 1))
      .replace('{to}', String(isEmptyPage ? 0 : to));
  };

  const salesKitchenColumns: DataTableColumn<SalesKitchenSummary>[] = [
    { key: 'group', header: t('operationsUx.businessDay'), render: (item) => <span className="font-mono font-semibold">{groupLabel(item.group_key)}</span> },
    { key: 'sale-events', header: t('operationsUx.saleRecords'), align: 'right', render: (item) => formatCount(item.sale_event_count, locale) },
    { key: 'kitchen-events', header: t('reports.olap.table.kitchenEvents'), align: 'right', render: (item) => formatCount(item.kitchen_event_count, locale) },
    { key: 'stock-moves', header: t('reports.olap.table.stockMoves'), align: 'right', render: (item) => formatCount(item.stock_move_count, locale) },
    { key: 'last-event', header: t('reports.olap.table.lastEvent'), render: (item) => item.last_occurred_at ? formatIsoDateTime(item.last_occurred_at, locale) : t('reports.olap.noTimestamp') },
    // Количества разных позиций могут иметь разные единицы; общая сумма доступна только для диагностики.
    { key: 'technical', header: t('operationsUx.technical'), render: item => <details className="text-xs"><summary className="ui-link cursor-pointer">{t('operationsUx.technical')}</summary><p className="mt-1 font-mono">net_quantity: {formatQuantity(item.net_quantity, locale)}</p></details> },
  ];

  const stockMoveColumns: DataTableColumn<StockMoveSummary>[] = [
    {
      key: 'catalog-item',
      header: t('reports.olap.table.catalogItem'),
      render: (item) => (
        <div className="min-w-40 max-w-72 break-words">
          <b className="block font-semibold">{catalogById.get(item.catalog_item_id || item.group_key)?.name || t('operationsUx.unknownCatalogItem')}</b>
          <details className="mt-1 text-xs text-pos-text-muted"><summary className="cursor-pointer">{t('operationsUx.identifiers')}</summary><span className="block break-all font-mono">{item.catalog_item_id || item.group_key}</span>{item.warehouse_id ? <span className="block break-all font-mono">{item.warehouse_id}</span> : null}</details>
        </div>
      ),
    },
    { key: 'moves', header: t('reports.olap.table.moves'), align: 'right', render: (item) => formatCount(item.move_count, locale) },
    { key: 'in-quantity', header: t('reports.olap.table.inQuantity'), align: 'right', render: (item) => <span className="text-pos-success">{formatQuantity(item.in_quantity, locale)}</span> },
    { key: 'out-quantity', header: t('reports.olap.table.outQuantity'), align: 'right', render: (item) => <span className="text-pos-danger">{formatQuantity(item.out_quantity, locale)}</span> },
    { key: 'net-quantity', header: t('reports.olap.table.netQuantity'), align: 'right', render: (item) => <b>{formatQuantity(item.net_quantity, locale)}</b> },
    { key: 'last-event', header: t('reports.olap.table.lastEvent'), render: (item) => item.last_occurred_at ? formatIsoDateTime(item.last_occurred_at, locale) : t('reports.olap.noTimestamp') },
  ];

  const operationColumns: DataTableColumn<FinancialOperationProjection>[] = [
    {
      key: 'type',
      header: t('reports.table.type'),
      render: (item) => (
        <span className="block min-w-28">
          <Badge tone={item.operation_type === 'refund' ? 'warning' : 'danger'}>{t(`reports.operations.${item.operation_type}`)}</Badge>
        </span>
      ),
    },
    { key: 'amount', header: t('reports.table.amount'), align: 'right', render: (item) => <b className="font-mono">{money(item.amount, item.currency)}</b> },
    { key: 'discount', header: t('reports.table.discount'), align: 'right', render: (item) => <span className="font-mono">{money(item.discount_total, item.currency)}</span> },
    { key: 'surcharge', header: t('reports.table.surcharge'), align: 'right', render: (item) => <span className="font-mono">{money(item.surcharge_total, item.currency)}</span> },
    { key: 'tax', header: t('reports.table.tax'), align: 'right', render: (item) => <span className="font-mono">{money(item.tax_total, item.currency)}</span> },
    { key: 'business-date', header: t('reports.table.businessDate'), render: (item) => <span className="whitespace-nowrap font-mono">{item.business_date_local}</span> },
    { key: 'reason', header: t('reports.table.reason'), render: (item) => <span className="block min-w-40 max-w-72 break-words">{item.reason || t('reports.noReason')}</span> },
    { key: 'received', header: t('reports.table.cloudReceived'), render: (item) => <span className="whitespace-nowrap">{formatIsoDateTime(item.cloud_received_at, locale)}</span> },
    { key: 'details', header: t('operationsUx.technical'), render: item => <details className="min-w-32 text-xs"><summary className="ui-link cursor-pointer">{t('operationsUx.identifiers')}</summary><dl className="mt-2 space-y-2">{[
      [t('reports.table.shift'), item.shift_id], [t('reports.filters.originalShiftId'), item.original_shift_id],
      [t('reports.table.check'), item.check_id], [t('operationsUx.precheck'), item.precheck_id],
      [t('reports.table.type'), item.operation_kind], [t('reports.table.disposition'), item.inventory_disposition],
    ].map(([label, value]) => <div key={label}><dt className="text-pos-text-muted">{label}</dt><dd className="max-w-64 break-all font-mono">{value || '—'}</dd></div>)}</dl></details> },
  ];

  if (!canCloud) return null;
  if (activeReport==='expenses') return <div className="space-y-4"><Tabs tabs={reportTabs.map(id=>({id,label:id==='expenses'?t('finance.report'):id==='settlements'?t('finance.payments'):id==='tickets'?t('operationsUx.tickets'):t(`ringOperations.reports.tabs.${id}`)}))} activeId={activeReport} onChange={id=>setActiveReport(id as ReportTab)}/><FinancePage reportOnly restaurantId={restaurantId} restaurants={restaurants} currencies={currencies} onOpenExpense={onOpenExpense}/></div>;

  return (
    <div className="min-w-0 space-y-4">
      <header className="ui-toolbar justify-between">
        <div><h2 className="sr-only">{t('reports.pageTitle')}</h2><p className="text-xs text-pos-text-secondary">{restaurantName || t('reports.restaurantRequiredTitle')}{restaurantCurrency ? ` · ${restaurantCurrency}` : ''}</p></div>
        {restaurantId ? <Button icon={RefreshCw} onClick={() => { setReloadToken(value=>value+1);void reload(); }} disabled={status === 'loading'} aria-label={t('reports.actions.reload')} title={t('reports.actions.reload')}>{t('reports.actions.reload')}</Button> : null}
      </header>

      {!restaurantId ? (
        <EmptyState title={t('reports.restaurantRequiredTitle')} description={t('reports.restaurantRequiredDescription')} />
      ) : (
        <>
          <Tabs tabs={reportTabs.map(id => ({ id, label: id==='expenses'?t('finance.report'):id==='settlements'?t('finance.payments'):id === 'tickets' ? t('operationsUx.tickets') : t(`ringOperations.reports.tabs.${id}`) }))} activeId={activeReport} onChange={(id) => setActiveReport(id as ReportTab)} />
          <section className="ui-section">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-pos-text-primary"><Filter className="h-4 w-4 text-pos-text-muted" aria-hidden="true" />{t('reports.filters.title')}</div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field label={t('reports.filters.dateFrom')} htmlFor="reports-date-from"><input id="reports-date-from" className={fieldControlClass()} type="date" value={businessDateFrom} onChange={event => setBusinessDateFrom(event.target.value)} /></Field>
              <Field label={t('reports.filters.dateTo')} htmlFor="reports-date-to"><input id="reports-date-to" className={fieldControlClass()} type="date" value={businessDateTo} onChange={event => setBusinessDateTo(event.target.value)} /></Field>
              {showSales ? <Field label={t('reports.filters.salesPoint')} htmlFor="reports-sales-point" ><select id="reports-sales-point" className={fieldControlClass()} value={salesPointId} onChange={event => setSalesPointId(event.target.value)}><option value="">{t('reports.filters.allSalesPoints')}</option>{salesPoints.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field> : null}
              {showOperations ? <Field label={t('reports.filters.operationType')} htmlFor="reports-operation-type" ><select id="reports-operation-type" className={fieldControlClass()} value={operationType} onChange={event => setOperationType(event.target.value as OperationTypeFilter)}><option value="">{t('reports.filters.allOperationTypes')}</option><option value="refund">{t('reports.operations.refund')}</option><option value="cancellation">{t('reports.operations.cancellation')}</option></select></Field> : null}
            </div>
            {showOperations ? <details className="mt-4 text-sm"><summary className="ui-link cursor-pointer">{t('operationsUx.advancedFilters')}{[shiftId, originalShiftId, checkId].filter(Boolean).length ? ` (${[shiftId, originalShiftId, checkId].filter(Boolean).length})` : ''}</summary><p className="mt-2 text-xs text-pos-text-muted">{t('operationsUx.operationScope')}</p><div className="mt-3 grid gap-4 sm:grid-cols-3">
              <Field label={t('reports.filters.shiftId')} htmlFor="reports-shift-id"><input id="reports-shift-id" className={fieldControlClass()} value={shiftId} onChange={event => setShiftId(event.target.value)} /></Field>
              <Field label={t('reports.filters.originalShiftId')} htmlFor="reports-original-shift-id"><input id="reports-original-shift-id" className={fieldControlClass()} value={originalShiftId} onChange={event => setOriginalShiftId(event.target.value)} /></Field>
              <Field label={t('reports.filters.checkId')} htmlFor="reports-check-id"><input id="reports-check-id" className={fieldControlClass()} value={checkId} onChange={event => setCheckId(event.target.value)} /></Field>
            </div></details> : null}
            {((showSales && salesPointId) || (showOperations && (operationType || shiftId || originalShiftId || checkId))) ? <Button className="mt-3" onClick={() => { if (showSales) setSalesPointId(''); if (showOperations) { setOperationType(''); setShiftId(''); setOriginalShiftId(''); setCheckId(''); setOffset(0); } }} aria-label={t('reports.filters.reset')} title={t('reports.filters.reset')}>{t('reports.filters.reset')}</Button> : null}
          </section>

          {showSales ? <section className="space-y-3" aria-labelledby="reports-sales-analytics-title">
            <div>
              <h2 id="reports-sales-analytics-title" className="text-base font-semibold text-pos-text-primary">{t('reports.salesAnalyticsTitle')}</h2>
              <p className="mt-1 text-sm text-pos-text-secondary">{t('reports.salesAnalyticsDescription')}</p>
            </div>
            <SalesOverviewPanel detail refreshKey={reloadToken} filter={{restaurant_id:restaurantId,business_date_from:businessDateFrom,business_date_to:businessDateTo,sales_point_id:salesPointId,currency_code:addressedScope.currency}}/>
          </section> : null}

          {activeReport==='settlements'?<SalesAnalyticsBlocks restaurantId={restaurantId} restaurantName={restaurantName} restaurantCurrency={restaurantCurrency} businessDayBoundaryLocalTime={businessDayBoundaryLocalTime} currencySettings={currencySettings} visibleBlocks={['settlements']} filter={{business_date_from:businessDateFrom,business_date_to:businessDateTo,sales_point_id:''}}/>:null}
          {showTickets ? <section className="ui-section">
            <div className="mb-4 flex items-start gap-3"><ScanLine className="mt-0.5 h-5 w-5 text-pos-accent" /><div><h2 className="text-base font-semibold text-pos-text-primary">{t('reports.checker.title')}</h2><p className="mt-1 text-sm text-pos-text-secondary">{t('operationsUx.ticketDescription')}</p></div></div>
            {checkerActivations.length === 0 ? <EmptyState title={t('reports.checker.emptyTitle')} description={t('operationsUx.ticketEmptyDescription')} /> : <DataTable columns={checkerColumns} rows={checkerActivations} rowKey={(item) => item.section_id} emptyLabel={t('reports.checker.emptyTitle')} />}
          </section> : null}

          {status === 'idle' || status === 'loading' ? (
            <LoadingSkeleton cards={4} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" />
          ) : null}

          {status === 'blocked' ? (
            <section className="space-y-3">
              <SafeErrorBanner error={error} />
              <Button icon={RefreshCw} onClick={() => { setReloadToken(value=>value+1);void reload(); }}>{t('reports.actions.retry')}</Button>
            </section>
          ) : null}

          {status === 'ready' ? (
            <>
              {activeReport !== 'sales' && activeReport !== 'tickets' ? <section className="flex flex-wrap gap-4">
                {[
                  ...(showOperations ? [{ label: t('reports.summary.loaded'), value: formatCount(operations.length, locale) }] : []),
                  ...(showActivity ? [{ label: t('operationsUx.saleRecords'), value: formatCount(summary.saleEvents, locale) }] : []),
                  ...(showStock ? [{ label: t('reports.summary.stockMoves'), value: formatCount(summary.stockMoves, locale) }] : []),
                  ...(showKitchen ? [{ label: t('operationsUx.averageCooking'), value: kitchenTimingSummary.length ? formatSeconds(summary.avgReadySeconds) : '—' }] : []),
                ].map(item => <article key={item.label} className="border-l-2 border-pos-border px-3"><p className="text-xs text-pos-text-muted">{item.label}</p><p className="mt-1 tabular-nums text-xl font-semibold text-pos-text-primary">{item.value}</p></article>)}
              </section> : null}

              {showKitchen ? <section className="space-y-4">
                {showActivity ? <article className="min-w-0 ui-section">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-pos-text-primary">{t('operationsUx.activityTitle')}</h3>
                      <p className="mt-1 text-sm text-pos-text-secondary">{t('operationsUx.activityDescription')}</p>
                    </div>
                  </div>
                  {salesKitchenSummary.length === 0 ? (
                    <EmptyState title={t('operationsUx.activityEmptyTitle')} description={t('operationsUx.activityEmptyDescription')} />
                  ) : (
                    <DataTable columns={salesKitchenColumns} rows={salesKitchenSummary} rowKey={(item) => `${item.group_by}-${item.group_key}`} emptyLabel={t('reports.olap.emptyTitle')} />
                  )}
                  <details className="mt-3 text-xs text-pos-text-muted"><summary className="cursor-pointer">{t('operationsUx.technical')}</summary><p className="mt-2">{t('reports.olap.salesKitchenDescription')}</p><p>{t('reports.olap.groupByBusinessDate')}</p></details>
                </article> : null}

                <article className="min-w-0 ui-section">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-pos-text-primary">{t('reports.olap.kitchenTimingTitle')}</h3>
                      <p className="mt-1 text-sm text-pos-text-secondary">{t('operationsUx.cookingDescription')}</p>
                    </div>
                    <ChefHat className="h-5 w-5 text-pos-text-muted" aria-hidden="true" />
                  </div>
                  {kitchenTimingSummary.length === 0 ? (
                    <EmptyState title={t('operationsUx.cookingEmptyTitle')} description={t('operationsUx.cookingEmptyDescription')} />
                  ) : (
                    <div className="space-y-3">
                      {kitchenTimingSummary.map((item) => (
                        <div key={`${item.group_by}-${item.group_key}`} className="rounded bg-pos-surface-raised p-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="break-all font-mono text-sm font-semibold text-pos-text-primary">{groupLabel(item.group_key)}</p>
                            <Badge>{formatCount(item.ticket_count, locale)}</Badge>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                            <div><p className="text-pos-text-muted">{t('reports.olap.timing.acceptReady')}</p><p className="font-mono font-semibold text-pos-text-primary">{formatSeconds(item.avg_accept_to_ready_seconds)}</p></div>
                            <div><p className="text-pos-text-muted">{t('reports.olap.timing.startReady')}</p><p className="font-mono font-semibold text-pos-text-primary">{formatSeconds(item.avg_start_to_ready_seconds)}</p></div>
                            <div><p className="text-pos-text-muted">{t('reports.olap.timing.readyServed')}</p><p className="font-mono font-semibold text-pos-text-primary">{formatSeconds(item.avg_ready_to_served_seconds)}</p></div>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-pos-text-muted">
                            <span>{t('reports.olap.timing.accepted')}: <b className="font-mono text-pos-text-secondary">{formatCount(item.accepted_count, locale)}</b></span>
                            <span>{t('reports.olap.timing.ready')}: <b className="font-mono text-pos-text-secondary">{formatCount(item.ready_count, locale)}</b></span>
                            <span>{t('reports.olap.timing.served')}: <b className="font-mono text-pos-text-secondary">{formatCount(item.served_count, locale)}</b></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              </section> : null}

              {showStock ? <section className="ui-section">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-pos-text-primary">{t('reports.olap.stockTitle')}</h3>
                    <p className="mt-1 text-sm text-pos-text-secondary">{t('operationsUx.stockDescription')}</p>
                  </div>
                </div>
                {stockMoveSummary.length === 0 ? (
                  <EmptyState title={t('operationsUx.stockEmptyTitle')} description={t('operationsUx.stockEmptyDescription')} />
                ) : (
                  <DataTable columns={stockMoveColumns} rows={stockMoveSummary} rowKey={(item) => `${item.group_by}-${item.group_key}`} emptyLabel={t('reports.olap.emptyStockTitle')} />
                )}
              </section> : null}

              {showOperations ? <section className="ui-section">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-pos-text-primary">{t('reports.financialOperationsTitle')}</h3>
                    <p className="mt-1 text-sm text-pos-text-secondary">{t('operationsUx.operationDescription')}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge tone="warning">{t('reports.summary.refunds')}: {formatCount(summary.refunds, locale)}</Badge>
                      <Badge tone="danger">{t('reports.summary.cancellations')}: {formatCount(summary.cancellations, locale)}</Badge>
                      <Badge>{t('reports.summary.limit')}: {reportLimit}</Badge>
                    </div>
                  </div>
                </div>
                {operations.length === 0 ? (
                  <EmptyState title={t('reports.emptyTitle')} description={t('operationsUx.operationEmptyDescription')} />
                ) : (
                  <DataTable columns={operationColumns} rows={operations} rowKey={(item) => item.operation_id} emptyLabel={t('reports.emptyTitle')} />
                )}
                <Pagination
                  offset={offset}
                  limit={reportLimit}
                  rowCount={operations.length}
                  onPrev={() => setOffset((current) => Math.max(0, current - reportLimit))}
                  onNext={() => setOffset((current) => current + reportLimit)}
                  previousLabel={t('reports.pagination.previous')}
                  nextLabel={t('reports.pagination.next')}
                  rangeLabel={rangeLabel}
                />
              </section> : null}

            </>
          ) : null}
        </>
      )}
    </div>
  );
}
