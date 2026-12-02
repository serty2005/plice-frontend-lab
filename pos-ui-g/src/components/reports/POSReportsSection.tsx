import { ProviderCommissionReportPanel } from './ProviderCommissionReportPanel';
import { SettlementReportPanel } from './SettlementReportPanel';
import React, { useEffect } from 'react';
import { useCash } from '../../features/cash/useCash';
import { useReference } from '../../features/reference/useReference';
import { useStaff } from '../../features/staff/useStaff';
import { useExchange } from '../../features/exchange/useExchange';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { paymentMethodDisplayName } from '../../shared/paymentMethods';
import { formatMoneyMinor } from '../../shared/money';
import { formatDateTime } from '../../shared/dateTime';
import { 
  PosBanner,
  PosSkeleton,
  PosMetricCard, 
  PosStatusStrip, 
  PosActionRail,
  POS_SIDE_PANEL_WIDTH,
  PosDataRow
} from '../../shared/ui';
import { BarChart3, ReceiptText, Wifi, WifiOff } from 'lucide-react';

export const POSReportsSection: React.FC = () => {
  const { currentOperator } = useStaff();
  const { cashSession, cashSessionCloseSummary, cashSessionCloseSummaryLoading, cashSessionCloseSummaryError } = useCash();
  const { currencySettings } = useReference();
  const { syncStatus, outboxCount } = useExchange();
  const { pushNotification, acknowledgeNotification } = useInfoCenter();
  const { t, messages, locale } = useI18n();

  const summary = cashSessionCloseSummary;
  const paymentMethods = summary?.payment_methods ?? [];
  const cashMethod = paymentMethods.find((item) => item.method === 'cash');
  const cardMethod = paymentMethods.find((item) => item.method === 'card');
  const otherMethod = paymentMethods.find((item) => item.method === 'other');
  const paymentBreakdownRows = paymentMethods.length > 0 ? paymentMethods : [
    { method: 'cash', captured_amount: 0, refund_amount: 0, cancellation_amount: 0, net_amount: 0 },
    { method: 'card', captured_amount: 0, refund_amount: 0, cancellation_amount: 0, net_amount: 0 },
    { method: 'other', captured_amount: 0, refund_amount: 0, cancellation_amount: 0, net_amount: 0 },
  ];
  const totalClosedSalesCount = summary?.check_count ?? 0;
  const shiftSalesSum = summary?.gross_amount ?? 0;
  const finalExpectedCash = summary?.expected_cash_amount ?? 0;
  const cashSalesSum = cashMethod?.captured_amount ?? 0;
  const cardSalesSum = cardMethod?.captured_amount ?? 0;
  const otherSalesSum = otherMethod?.captured_amount ?? 0;
  const totalCashInTransactions = summary?.cash_drawer_in_amount ?? 0;
  const totalCashOutTransactions = summary?.cash_drawer_out_amount ?? 0;
  const initialCashAmount = summary?.opening_cash_amount ?? 0;
  const refundedCheckCount = summary?.refunded_check_count ?? 0;
  const cancelledOperationCount = summary?.cancelled_operation_count ?? 0;
  const drawerBreakdown = summary?.cash_drawer_breakdown ?? [];
  const waiterBreakdown = summary?.waiters ?? [];

  useEffect(() => {
    if (summary?.incomplete) {
      pushNotification({
        id: 'reports-summary-incomplete',
        level: 'warning',
        scope: 'shell',
        page: 'reports',
        title: t('reports.summaryTitle'),
        message: t('cash.summaryIncomplete'),
        source: 'reports.summary',
      });
      return;
    }
    acknowledgeNotification('reports-summary-incomplete');
  }, [acknowledgeNotification, pushNotification, summary?.incomplete]);

  useEffect(() => {
    if (cashSession && !summary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError) {
      pushNotification({
        id: 'reports-summary-empty',
        level: 'info',
        scope: 'shell',
        page: 'reports',
        title: t('reports.summaryTitle'),
        message: t('reports.backendSummaryEmpty'),
        source: 'reports.summary',
      });
      return;
    }
    acknowledgeNotification('reports-summary-empty');
  }, [acknowledgeNotification, cashSession, cashSessionCloseSummaryError, cashSessionCloseSummaryLoading, pushNotification, summary]);

  // drawerTypeLabels держит человекочитаемые метки типов журнала ящика через i18n,
  // чтобы per-type breakdown не показывал сырые backend-коды event_type.
  const drawerTypeLabels: Record<string, string> = {
    cash_in: t('cash.drawerIn'),
    cash_out: t('cash.drawerOut'),
    no_sale: t('cash.drawerNoSale'),
    cash_count: t('cash.drawerCashCount'),
  };

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 select-none bg-[var(--pos-bg)]">
      
      {/* 3/4 Column: Metrics Summaries and details panels */}
      <div className="flex-1 p-3 sm:p-5 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto space-y-6">
        
        {/* Subheader Title */}
        <div className="flex items-center gap-2 mb-2 select-none">
          <BarChart3 className="w-5 h-5 text-[var(--pos-text-secondary)]" />
          <h2 className="font-sans tabular-nums text-base font-bold text-[var(--pos-text-primary)]">
            {t('reports.summaryTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <PosStatusStrip
            title={t('reports.personalShift')}
            message={currentOperator ? currentOperator.employeeName : t('reports.noOpenShift')}
            variant={currentOperator ? 'success' : 'danger'}
          />
          <PosStatusStrip
            title={t('reports.cashSession')}
            message={cashSession ? `${t('reports.cashSessionOpenedAt')} ${formatDateTime(cashSession.openedAt, locale)}` : t('reports.cashSessionClosed')}
            variant={cashSession ? 'warning' : 'neutral'}
          />
          <PosStatusStrip
            title={t('reports.transactionQueue')}
            message={syncStatus === 'online' ? `${t('reports.activeConnection')} · ${outboxCount} ${t('reports.outboxSuffix')}` : `${t('reports.syncHasProblems')} · ${outboxCount} ${t('reports.outboxSuffix')}`}
            variant={syncStatus === 'online' ? 'success' : 'danger'}
          />
        </div>

        <SettlementReportPanel />
        <ProviderCommissionReportPanel />

        {/* Metrics Grid */}
        {cashSessionCloseSummaryLoading ? <PosSkeleton type="lines" /> : cashSessionCloseSummaryError ? <PosBanner type="warning" message={cashSessionCloseSummaryError} /> : !summary ? <PosStatusStrip title={t('reports.summaryTitle')} message={t('reports.backendSummaryEmpty')} variant="neutral" /> : <>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 2xl:grid-cols-5 gap-3">
          <PosMetricCard
            title={t('reports.shiftSales')}
            value={formatMoneyMinor(shiftSalesSum, currencySettings)}
            statusText={t('reports.real')}
            statusVariant="success"
          />
          <PosMetricCard
            title={t('reports.salesCount')}
            value={totalClosedSalesCount}
            statusText={t('reports.checks')}
            statusVariant="info"
          />
          <PosMetricCard
            title={t('reports.expectedCash')}
            value={formatMoneyMinor(finalExpectedCash, currencySettings)}
            statusText={t('reports.cashBalance')}
            statusVariant="warning"
          />
          <PosMetricCard
            title={t('reports.cashIn')}
            value={formatMoneyMinor(totalCashInTransactions, currencySettings)}
            statusText={t('cash.drawerIn')}
            statusVariant="success"
          />
          <PosMetricCard
            title={t('reports.cashOut')}
            value={formatMoneyMinor(totalCashOutTransactions, currencySettings)}
            statusText={t('cash.drawerOut')}
            statusVariant="danger"
          />
        </div>

        {/* Breakdown by Payment method table */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4">
          <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
            {t('reports.methodsBreakdown')}
          </h3>

          <div className="divide-y divide-[var(--pos-border)]">
            {paymentBreakdownRows.map((item) => (
              <PosDataRow
                key={item.method}
                title={paymentMethodDisplayName(messages, item.method, item.method_name)}
                subtitle={item.method}
                value={formatMoneyMinor(item.captured_amount, currencySettings)}
                highlightValue={item.affects_cash_drawer === true || item.method === 'cash'}
              />
            ))}
            <PosDataRow
              title={t('reports.initialSafeBalance')}
              subtitle={t('reports.initialSafeBalanceDesc')}
              value={formatMoneyMinor(initialCashAmount, currencySettings)}
            />
            <PosDataRow
              title={t('cash.drawerLedger')}
              subtitle={!summary || summary.cash_drawer_event_count === 0 ? t('cash.noDrawerEvents') : `${summary.cash_drawer_event_count} ${t('reports.checks')}`}
              value={formatMoneyMinor(totalCashInTransactions - totalCashOutTransactions, currencySettings)}
            />
            <PosDataRow
              title={t('reports.refundsAndCancellations')}
              subtitle={t('reports.backendOwnedSummary')}
              value={`-${formatMoneyMinor((summary?.refund_amount ?? 0) + (summary?.cancellation_amount ?? 0), currencySettings)}`}
            />
          </div>
        </div>

        {/* Operation counters: возвраты и отмены — счетчики из backend summary */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4">
          <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
            {t('reports.countersTitle')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PosDataRow
              title={t('reports.refundedChecks')}
              subtitle={`-${formatMoneyMinor(summary?.refund_amount ?? 0, currencySettings)}`}
              value={String(refundedCheckCount)}
            />
            <PosDataRow
              title={t('reports.cancelledOperations')}
              subtitle={`-${formatMoneyMinor(summary?.cancellation_amount ?? 0, currencySettings)}`}
              value={String(cancelledOperationCount)}
            />
          </div>
        </div>

        {/* Per-type cash drawer breakdown из backend summary (cash_in/cash_out/no_sale/cash_count) */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4">
          <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
            {t('reports.drawerBreakdownTitle')}
          </h3>
          {drawerBreakdown.length === 0 ? (
            <p className="font-sans text-xs text-[var(--pos-text-muted)]">{t('cash.noDrawerEvents')}</p>
          ) : (
            <div className="divide-y divide-[var(--pos-border)]">
              {drawerBreakdown.map((item) => (
                <PosDataRow
                  key={item.event_type}
                  title={drawerTypeLabels[item.event_type] ?? item.event_type}
                  subtitle={`${item.event_count} ${t('reports.drawerEventCountSuffix')}`}
                  // no_sale/cash_count не двигают наличность: сумму со знаком показываем
                  // только для денежных типов, журнальные события — без искажения.
                  value={item.event_type === 'cash_in' || item.event_type === 'cash_out'
                    ? `${item.event_type === 'cash_out' ? '-' : '+'}${formatMoneyMinor(item.amount, currencySettings)}`
                    : '—'}
                />
              ))}
            </div>
          )}
        </div>

        {/* Waiter / order-shift breakdown: заказы по личной смене официанта, оплаты по кассовой смене */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4">
          <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
            {t('reports.waiterBreakdownTitle')}
          </h3>
          <p className="font-sans text-xs text-[var(--pos-text-muted)]">{t('reports.waiterBreakdownDesc')}</p>
          {waiterBreakdown.length === 0 ? (
            <p className="font-sans text-xs text-[var(--pos-text-muted)]">{t('reports.noWaiterData')}</p>
          ) : (
            <div className="divide-y divide-[var(--pos-border)]">
              {waiterBreakdown.map((item) => (
                <PosDataRow
                  key={`${item.order_shift_id}-${item.opened_by_employee_id}`}
                  title={item.employee_name}
                  subtitle={`${item.order_count} ${t('reports.waiterOrdersSuffix')} · ${item.check_count} ${t('reports.waiterChecksSuffix')}`}
                  value={formatMoneyMinor(item.net_amount, currencySettings)}
                />
              ))}
            </div>
          )}
        </div>

        </>}
      </div>

      {/* 1/4 Column Right Rail: Technical details and shifts active status */}
      <div className={`${POS_SIDE_PANEL_WIDTH} hidden lg:block shrink-0`}>
        <PosActionRail className="h-full">
          <div className="h-14 border-b border-[var(--pos-border)] px-4 flex items-center justify-between bg-[var(--pos-surface-raised)] select-none shrink-0">
            <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
              {t('reports.operationalProfile')}
            </span>
          </div>

          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 min-h-[72px]">
                <ReceiptText className="w-4 h-4 text-[var(--pos-text-muted)] mb-2" />
                <div className="font-sans tabular-nums text-lg font-bold text-[var(--pos-text-primary)]">{summary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError ? totalClosedSalesCount : t('common.notAvailable')}</div>
                <div className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">{t('reports.salesCount')}</div>
              </div>
              <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 min-h-[72px]">
                {syncStatus === 'online' ? <Wifi className="w-4 h-4 text-emerald-500 mb-2" /> : <WifiOff className="w-4 h-4 text-red-500 mb-2" />}
                <div className="font-sans tabular-nums text-lg font-bold text-[var(--pos-text-primary)]">{outboxCount}</div>
                <div className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">{t('reports.outboxSuffix')}</div>
              </div>
            </div>
            
            {/* Operator status */}
            <div className="space-y-1.5 select-none">
              <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">{t('reports.personalSession')}</span>
              <PosStatusStrip
                title={t('reports.personalShift')}
                message={currentOperator ? currentOperator.employeeName : t('reports.noOpenShift')}
                variant={currentOperator ? 'success' : 'danger'}
              />
            </div>

            {/* Cash KKM status */}
            <div className="space-y-1.5 select-none">
              <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">{t('reports.cashSessionRail')}</span>
              <PosStatusStrip
                title={t('reports.cashSession')}
                message={cashSession ? `${t('reports.cashSessionOpenedAt')} ${formatDateTime(cashSession.openedAt, locale)}` : t('reports.cashSessionClosed')}
                variant={cashSession ? 'warning' : 'neutral'}
              />
            </div>

            {/* Sync status indicators */}
            <div className="space-y-1.5 select-none">
              <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">{t('reports.cloudConnection')}</span>
              <PosStatusStrip
                title={t('reports.transactionQueue')}
                message={syncStatus === 'online' ? `${t('reports.activeConnection')} · ${outboxCount} ${t('reports.outboxSuffix')}` : `${t('reports.syncHasProblems')} · ${outboxCount} ${t('reports.outboxSuffix')}`}
                variant={syncStatus === 'online' ? 'success' : 'danger'}
              />
            </div>

          </div>
        </PosActionRail>
      </div>

    </div>
  );
};
