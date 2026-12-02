import { useAuth } from '../../features/auth/useAuth';
import React, { useEffect, useState } from 'react';
import { useCash } from '../../features/cash/useCash';
import { useCheckout } from '../../features/checkout/useCheckout';
import { usePOSNavigation } from '../../features/platform/usePOSNavigation';
import { useReference } from '../../features/reference/useReference';
import { useStaff } from '../../features/staff/useStaff';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { paymentMethodDisplayName } from '../../shared/paymentMethods';
import { formatDate, formatDateTime, formatTime } from '../../shared/dateTime';
import { formatMoneyMinor } from '../../shared/money';
import { 
  PosButton, 
  PosBanner,
  PosEmptyState, 
  PosPagination, 
  PosActionRail,
  POS_SIDE_PANEL_WIDTH,
  PosDataRow,
  PosInlineStatusBadge,
  PosRailHeader,
  PosSearchInput,
  PosSelectableTile,
  PosSkeleton
} from '../../shared/ui';
import { 
  RefundDialog 
} from '../../shared/dialogs/RefundDialog';
import { 
  ChevronLeft,
  ReceiptText, 
  Search, 
  Printer, 
  RefreshCw, 
  Clock, 
  FileText,
  ShieldAlert
} from 'lucide-react';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { ClosedOrder, permissions } from '../../types';

export const POSActivitySection: React.FC = () => {
  const { 
    closedOrders, 
    closedOrdersPage,
    closedOrdersPageSize,
    closedOrdersHasNextPage,
    closedOrdersLoading,
    closedOrdersError,
    closedOrdersBusinessDate,
    loadClosedOrdersPage,
    refundCheck,
    reprintCheck,
  } = useCheckout();
  const { entitlements } = useAuth();
  const tableModeEnabled = entitlements?.['table-mode'] === true;
  const { currentOperator } = useStaff();
  const { cashSession } = useCash();
  const { currencySettings } = useReference();
  const { setCurrentSection } = usePOSNavigation();
  const { t, messages, locale } = useI18n();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCheckId, setSelectedCheckId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [isRefundModalOpen, setRefundModalOpen] = useState<boolean>(false);
  const operatorPermissions = currentOperator?.permissions ?? [];
  const canRefundCheck = canUsePermission(operatorPermissions, permissions.PAYMENT_REFUND);
  const canReprintCheck = canUsePermission(operatorPermissions, permissions.CHECK_REPRINT);

  useEffect(() => {
    if (selectedCheckId && !closedOrders.some((check) => check.id === selectedCheckId)) {
      setSelectedCheckId(null);
      setDetailOpen(false);
    }
  }, [closedOrders, selectedCheckId]);

  // Search applies only to the loaded bounded backend page.
  const filteredChecks = closedOrders.filter(check => {
    const matchId = check.shortId.includes(searchQuery) || check.id.includes(searchQuery);
    const matchTable = tableModeEnabled && check.tableName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchOperator = check.operator.toLowerCase().includes(searchQuery.toLowerCase());
    return matchId || matchTable || matchOperator;
  });

  const selectedCheck = closedOrders.find(c => c.id === selectedCheckId) || null;
  const rangeStart = closedOrders.length === 0 ? 0 : (closedOrdersPage - 1) * closedOrdersPageSize + 1;
  const rangeEnd = (closedOrdersPage - 1) * closedOrdersPageSize + closedOrders.length;

  // Восстановленная сессия загружает базовый POS-снимок до входа в журнал,
  // поэтому сам экран дочитывает только read-only страницу закрытых чеков.
  useEffect(() => {
    void loadClosedOrdersPage(closedOrdersPage, closedOrdersBusinessDate);
  }, [closedOrdersBusinessDate, closedOrdersPage, loadClosedOrdersPage]);

  // Полный возврат создает новый открытый заказ: после успеха сразу переключаем оператора
  // на него, чтобы результат возврата был очевиден и не требовал поиска заказа вручную.
  const handleFullRefundSubmit = async (reason: string, disposition: 'waste' | 'return') => {
    if (!selectedCheckId) return false;
    const result = await refundCheck(selectedCheckId, reason, disposition);
    if (result.success && result.reopenedOrderId) {
      setCurrentSection('order');
    }
    return result.success;
  };

  const getStatusVariant = (status: ClosedOrder['status']): 'success' | 'warning' | 'danger' | 'neutral' => {
    switch (status) {
      case 'refunded':
        return 'danger';
      case 'partially_refunded':
        return 'warning';
      case 'cancelled':
        return 'neutral';
      case 'closed':
      default:
        return 'success';
    }
  };

  const getStatusLabel = (status: ClosedOrder['status']) => {
    switch (status) {
      case 'refunded': return t('status.refunded');
      case 'partially_refunded': return t('status.partially_refunded');
      case 'cancelled': return t('status.cancelled');
      case 'closed':
      default: return t('status.closed');
    }
  };

  return (
    <div className="flex flex-1 flex-col lg:flex-row min-h-0 min-w-0 select-none bg-[var(--pos-bg)]">
      
      {/* 3/4 Column: Paginated listing checklist */}
      <div className={`flex-1 flex-col min-h-0 min-w-0 ${detailOpen ? 'hidden lg:flex' : 'flex'}`}>
        
        {/* Search Bar Subheader */}
        <div className="border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 md:p-4 flex justify-between items-center shrink-0">
          <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <PosSearchInput
              id="activity-search-input"
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('activity.searchPlaceholder')}
              clearLabel={t('common.clearSearch')}
              className="min-w-0 sm:w-[320px]"
            />
            <label className="flex min-w-0 flex-col gap-1.5 font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
              {t('activity.businessDateFilter')}
              <input
                id="activity-business-date-filter"
                type="date"
                className="h-12 w-full min-w-0 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans tabular-nums text-xs text-[var(--pos-text-primary)] outline-none focus:border-[var(--pos-border-strong)]"
                value={closedOrdersBusinessDate}
                onChange={(event) => {
                  setSearchQuery('');
                  void loadClosedOrdersPage(1, event.target.value);
                }}
              />
            </label>
            {closedOrdersBusinessDate && (
              <PosButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSearchQuery('');
                  void loadClosedOrdersPage(1, '');
                }}
              >
                {t('activity.allBusinessDates')}
              </PosButton>
            )}
          </div>
        </div>

        {closedOrdersError && (
          <div className="px-6 pt-4 shrink-0">
            <PosBanner type="danger" message={closedOrdersError} />
          </div>
        )}

        {/* Closed Checks List container */}
        <div className="flex-1 p-3 sm:p-5 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto">
          {closedOrdersLoading ? (
            <PosSkeleton type="lines" />
          ) : closedOrders.length === 0 ? (
            <PosEmptyState
              title={t('activity.emptyChecksTitle')}
              description={t('activity.emptyChecksDesc')}
              icon={<ReceiptText className="w-12 h-12" />}
            />
          ) : filteredChecks.length === 0 ? (
            <PosEmptyState
              title={t('activity.noSearchResultsTitle')}
              description={t('activity.noSearchResultsDesc')}
              icon={<Search className="w-12 h-12" />}
            />
          ) : (
            <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] divide-y divide-[var(--pos-border)]">
              {filteredChecks.map((check) => {
                const isSelected = check.id === selectedCheckId;
                
                return (
                  <PosSelectableTile
                    key={check.id}
                    id={`activity-check-row-${check.id}`}
                    active={isSelected}
                    onClick={() => { setSelectedCheckId(check.id); setDetailOpen(true); }}
                    className={`w-full text-left p-4 hover:bg-[var(--pos-surface-raised)]/50 select-none transition-colors border-none flex flex-wrap items-center justify-between gap-3 cursor-pointer
                      ${isSelected ? 'bg-[var(--pos-selected-order)] border-l-4 border-l-[var(--pos-action-primary)]' : ''}`}
                  >
                    <div className="flex flex-col gap-1 min-w-0 max-w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans tabular-nums text-sm font-bold text-[var(--pos-text-primary)]">
                          {tableModeEnabled ? `${check.tableName || t('activity.noTable')} • ` : ''}{t('activity.check')} #{check.shortId}
                        </span>
                        <PosInlineStatusBadge variant={getStatusVariant(check.status)}>
                          {getStatusLabel(check.status)}
                        </PosInlineStatusBadge>
                      </div>
                      <span className="font-sans text-xs text-[var(--pos-text-muted)] truncate">
                        {t('activity.cashier')}: {check.operator} • {formatDateTime(check.closedAt, locale)}
                      </span>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      {/* Возвращенный/отмененный чек не должен выглядеть как обычная продажа:
                          сумма показывается зачеркнутой и без success-акцента. */}
                      <span
                        className={`font-sans tabular-nums text-base font-semibold ${check.status === 'refunded' || check.status === 'cancelled'
                          ? 'text-[var(--pos-text-muted)] line-through'
                          : 'text-[var(--pos-status-success)]'}`}
                      >
                        {formatMoneyMinor(check.total, currencySettings)}
                      </span>
                      <span className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">
                        {paymentMethodDisplayName(messages, check.paymentMethod)}
                      </span>
                    </div>
                  </PosSelectableTile>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Paginated Control Panel */}
        {(closedOrdersPage > 1 || closedOrdersHasNextPage) && (
          <div className="p-4 shrink-0">
            <PosPagination
              currentPage={closedOrdersPage}
              isFirstPage={closedOrdersPage === 1}
              isLastPage={!closedOrdersHasNextPage}
              onPrev={() => void loadClosedOrdersPage(Math.max(1, closedOrdersPage - 1))}
              onNext={() => void loadClosedOrdersPage(closedOrdersPage + 1)}
              label={`${t('activity.pageLabelPrefix')} ${rangeStart} ${t('activity.pageLabelMiddle')} ${rangeEnd} · ${t('common.page')} ${closedOrdersPage}`}
              prevLabel={t('common.previous')}
              nextLabel={t('common.next')}
            />
          </div>
        )}

      </div>

      {/* 1/4 Column Check Detail Panel */}
      <div className={`${POS_SIDE_PANEL_WIDTH} min-h-0 shrink-0 ${detailOpen ? 'flex flex-1 lg:flex-none' : 'hidden lg:flex'}`}>
        <PosActionRail className="h-full">
          <div className="lg:hidden p-3 shrink-0"><PosButton variant="ghost" icon={<ChevronLeft className="h-5 w-5" />} onClick={() => setDetailOpen(false)}>{t('common.back')}</PosButton></div>
          <PosRailHeader title={t('activity.checkDetails')} />

          <div className="flex-1 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto">
            {closedOrdersLoading ? <PosSkeleton type="lines" /> : closedOrdersError ? <div className="p-4"><PosBanner type="warning" message={closedOrdersError} /></div> : !selectedCheck ? (
              <div className="p-8 text-center text-[var(--pos-text-muted)] h-full flex flex-col items-center justify-center">
                <FileText className="w-8 h-8 opacity-40 mb-2 shrink-0 " />
                <span className="font-sans text-xs">{t('activity.selectCheckHint')}</span>
              </div>
            ) : (
              <div className="divide-y divide-[var(--pos-border)] select-none">
                
                {/* Meta details */}
                <div className="p-4 space-y-2 bg-[var(--pos-surface-raised)]/10">
                  <PosDataRow title={t('activity.checkId')} value={selectedCheck.shortId} />
                  <PosDataRow title={t('activity.closedDate')} value={formatDate(selectedCheck.closedAt, locale)} />
                  <PosDataRow title={t('common.time')} value={formatTime(selectedCheck.closedAt, locale)} />
                  <div className="space-y-1">
                    <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">
                      {t('activity.paymentType')}
                    </span>
                    {selectedCheck.payments.length > 0 ? (
                      <div className="divide-y divide-[var(--pos-border)] border border-[var(--pos-border)]">
                        {selectedCheck.payments.map((payment) => (
                          <div key={payment.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                            <span className="font-sans font-semibold text-[var(--pos-text-primary)]">
                              {paymentMethodDisplayName(messages, payment.method)}
                            </span>
                            <span className="font-sans tabular-nums font-bold tabular-nums text-[var(--pos-text-secondary)]">
                              {formatMoneyMinor(payment.amount, currencySettings)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <PosDataRow title={t('activity.paymentType')} value={paymentMethodDisplayName(messages, selectedCheck.paymentMethod)} />
                    )}
                  </div>
                  {/* Явное состояние возврата: тестировщик не должен угадывать, был ли возврат,
                      и пытаться вернуть чек повторно. */}
                  {selectedCheck.status === 'refunded' && (
                    <PosBanner
                      type="danger"
                      message={`${t('activity.refundedBanner')} • ${formatMoneyMinor(selectedCheck.refundedAmount || selectedCheck.total, currencySettings)}`}
                    />
                  )}
                  {selectedCheck.refundReason && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/10 border border-red-200 dark:border-red-900 border-l-4 border-l-red-500">
                      <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-status-danger)] block">{t('activity.refundReason')}:</span>
                      <span className="font-sans text-xs text-red-800 dark:text-red-200 mt-0.5 block">"{selectedCheck.refundReason}"</span>
                    </div>
                  )}
                </div>

                {/* Ordered Items rows */}
                <div className="p-4 space-y-3">
                  <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)] block">{t('activity.checkLines')}</span>
                  <div className="space-y-2">
                    {selectedCheck.lines.map((line) => (
                      <div key={line.id} className="flex justify-between text-xs text-[var(--pos-text-secondary)]">
                        <div className="min-w-0 pr-2">
                          <span className="font-sans font-semibold hover:underline truncate block">{line.name}</span>
                          {tableModeEnabled && line.selectedModifiers.map(m => (
                            <span key={m.optionId} className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)] block ml-1.5">• {m.optionName}</span>
                          ))}
                        </div>
                        <span className="font-sans tabular-nums shrink-0 font-bold">{formatMoneyMinor(line.price, currencySettings)} × {line.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Ledger Operations timeline */}
                <div className="p-4 space-y-3">
                  <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)] block">{t('activity.financialLog')}</span>
                  <div className="space-y-4">
                    {selectedCheck.operations.map((op) => (
                      <div key={op.id} className="relative pl-4 border-l border-[var(--pos-border-strong)] flex flex-col gap-0.5">
                        <div className="absolute w-2 h-2 rounded-full bg-[var(--pos-border-strong)] -left-[4.5px] top-[4px]" />
                        <div className="flex justify-between items-baseline">
                          <span className="font-sans tabular-nums text-xs font-semibold tracking-tight text-[var(--pos-text-primary)]">
                            {op.kind}
                          </span>
                          <span className="font-sans tabular-nums text-xs font-semibold text-[var(--pos-text-muted)]">{formatMoneyMinor(op.amount, currencySettings)}</span>
                        </div>
                        <span className="font-sans text-xs text-[var(--pos-text-muted)]">
                          {t('activity.performedBy')}: {op.employee} • {formatDateTime(op.timestamp, locale)}
                        </span>
                        {op.reason && (
                          <span className="font-sans text-xs text-[var(--pos-text-secondary)] font-medium italic">
                            "{op.reason}"
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Locked indicators warning based on permissions */}
          {selectedCheck && !canRefundCheck && (
            <div className="p-3 bg-red-50 dark:bg-neutral-900 border-t border-[var(--pos-border)]">
              <div className="flex items-start gap-2 text-red-800 dark:text-red-250 font-sans text-xs p-1 select-none">
                <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{t('activity.waiterRefundBlocked')}</span>
              </div>
            </div>
          )}

          {/* Reprint & Refund actions in footer */}
          {selectedCheck && (
            <div className="p-4 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)] select-none grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
              <PosButton
                id="activity-reprint-check-btn"
                variant="secondary"
                size="md"
                onClick={() => reprintCheck(selectedCheck.id)}
                disabled={closedOrdersLoading || !!closedOrdersError || !canReprintCheck}
                icon={<Printer className="w-4 h-4" />}
              >
                {t('activity.print')}
              </PosButton>

              <PosButton
                id="activity-refund-check-btn"
                variant="danger"
                size="md"
                onClick={() => setRefundModalOpen(true)}
                disabled={closedOrdersLoading || !!closedOrdersError || !canRefundCheck || !cashSession || selectedCheck.status === 'refunded' || selectedCheck.status === 'cancelled'}
                icon={<RefreshCw className="w-4 h-4 " />}
              >
                {selectedCheck.status === 'refunded' ? t('activity.refunded') : t('activity.refund')}
              </PosButton>
            </div>
          )}
        </PosActionRail>
      </div>

      {/* Refund and return manager subdialog */}
      <RefundDialog
        isOpen={isRefundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        check={selectedCheck}
        onFullRefund={handleFullRefundSubmit}
      />

    </div>
  );
};
