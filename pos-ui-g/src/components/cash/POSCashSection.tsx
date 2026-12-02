import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCash } from '../../features/cash/useCash';
import { usePOSNavigation } from '../../features/platform/usePOSNavigation';
import { useReference } from '../../features/reference/useReference';
import { useStaff } from '../../features/staff/useStaff';
import { useI18n } from '../../shared/i18n/I18nProvider';
import {
  PosButton,
  PosSegmentedControl,
  PosDialog,
  PosStatusStrip,
  PosActionRail,
  POS_SIDE_PANEL_WIDTH,
  PosFormRow,
  PosBanner,
  PosIconButton,
  PosInlineStatusBadge,
  PosMetricCard,
  PosRailHeader,
  PosTouchInput
} from '../../shared/ui';
import {
  CashDrawerEventDialog
} from '../../shared/dialogs/CashDrawerEventDialog';
import {
  Wallet,
  Check,
  Plus,
  UserRound,
  Terminal
} from 'lucide-react';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { permissions } from '../../types';
import { formatMoneyInputMajor, formatMoneyMinor, parseMoneyMajorToMinor } from '../../shared/money';
import { formatDateTime } from '../../shared/dateTime';

export const POSCashSection: React.FC = () => {
  const { currentOperator, openEmployeeShift, closeEmployeeShift } = useStaff();
  const { setCurrentSection } = usePOSNavigation();
  const {
    cashSession,
    cashSessionCloseSummary,
    cashSessionCloseSummaryLoading,
    cashSessionCloseSummaryError,
    refreshCashSessionCloseSummary,
    cashSessionOpeningPreview,
    cashSessionOpeningPreviewLoading,
    cashSessionOpeningPreviewError,
    refreshCashSessionOpeningPreview,
    activeSalesPoints,
    assignedSalesPoints,
    salesPointsLoading,
    salesPointsError,
    refreshSalesPoints,
    openCashSession,
    closeCashSession,
    cashDrawerEvents,
    addCashDrawerEvent,
  } = useCash();
  const { currencySettings } = useReference();
  const { t, locale } = useI18n();

  const [compactTab, setCompactTab] = useState('personal');
  const [isEventModalOpen, setEventModalOpen] = useState<boolean>(false);
  const [isCloseModalOpen, setCloseModalOpen] = useState<boolean>(false);
  const [closeActualCash, setCloseActualCash] = useState<string>('');
  const [closeWithdrawalMode, setCloseWithdrawalMode] = useState<'full' | 'partial'>('full');
  const [closeWithdrawalAmount, setCloseWithdrawalAmount] = useState<string>('');
  const [closeVarianceReason, setCloseVarianceReason] = useState<string>('');
  const [closeNote, setCloseNote] = useState<string>('');
  const [closeError, setCloseError] = useState<string | null>(null);
  const [isCloseSubmitting, setCloseSubmitting] = useState<boolean>(false);
  // Начальная сумма фиксируется при открытии; внешнее закрытие не теряет введённую сверку.
  const closeInitialWithdrawalAmount = useRef('');

  // States for opening KKM session
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [selectedSalesPointId, setSelectedSalesPointId] = useState<string>('');
  const operatorPermissions = currentOperator?.permissions ?? [];
  const canOpenEmployeeShift = canUsePermission(operatorPermissions, permissions.EMPLOYEE_SHIFT_OPEN);
  const canCloseEmployeeShift = canUsePermission(operatorPermissions, permissions.EMPLOYEE_SHIFT_CLOSE);
  const canOpenCashSession = canUsePermission(operatorPermissions, permissions.CASH_SESSION_OPEN);
  const canCloseCashSession = canUsePermission(operatorPermissions, permissions.CASH_SESSION_CLOSE);
  const canRecordCashDrawerEvent = canUsePermission(operatorPermissions, permissions.CASH_DRAWER_RECORD);
  const cashSessionSalesPoints = assignedSalesPoints.length > 0 ? assignedSalesPoints : activeSalesPoints;
  const salesPointSelectionRequired = cashSessionSalesPoints.length > 1;
  const openCashBlockedBySalesPoints = cashSessionSalesPoints.length === 0 && !salesPointsLoading;
  const selectedSalesPointName = useMemo(
    () => cashSessionSalesPoints.find((item) => item.id === selectedSalesPointId)?.name ?? cashSessionSalesPoints[0]?.name ?? '',
    [cashSessionSalesPoints, selectedSalesPointId],
  );

  // Личная выработка сотрудника берется из backend-сводки кассовой смены: строка
  // breakdown соответствует личной смене оператора (orders.shift_id == currentOperator.id),
  // поэтому UI не пересчитывает финансовые агрегаты самостоятельно.
  const personalSales = useMemo(
    () => cashSessionCloseSummary?.waiters.find((item) => item.order_shift_id === currentOperator?.id) ?? null,
    [cashSessionCloseSummary, currentOperator?.id],
  );

  useEffect(() => {
    if (!currentOperator || cashSession) return;
    void refreshSalesPoints();
  }, [cashSession, currentOperator, refreshSalesPoints]);

  useEffect(() => {
    if (cashSessionSalesPoints.length === 1) {
      setSelectedSalesPointId(cashSessionSalesPoints[0].id);
    } else if (cashSessionSalesPoints.length > 1 && !cashSessionSalesPoints.some((item) => item.id === selectedSalesPointId)) {
      setSelectedSalesPointId(cashSessionSalesPoints[0].id);
    }
  }, [cashSessionSalesPoints, selectedSalesPointId]);

  // Read-only индикация opening balance (OPEN-A): сумма всегда приходит с backend тем же
  // путем, каким реально откроется сессия, поэтому обновляем ее при смене выбранной точки
  // продаж, а не пересчитываем на клиенте.
  useEffect(() => {
    if (!currentOperator || cashSession || salesPointsLoading) return;
    if (salesPointSelectionRequired && !selectedSalesPointId) return;
    void refreshCashSessionOpeningPreview(salesPointSelectionRequired ? selectedSalesPointId : undefined);
  }, [currentOperator, cashSession, salesPointsLoading, salesPointSelectionRequired, selectedSalesPointId, refreshCashSessionOpeningPreview]);

  const handleOpenSessionSubmit = async () => {
    setSessionError(null);
    if (cashSessionSalesPoints.length === 0 && !salesPointsLoading) {
      setSessionError(t('cash.noSalesPointsDesc'));
      return;
    }
    if (salesPointSelectionRequired && !selectedSalesPointId) {
      setSessionError(t('cash.salesPointRequired'));
      return;
    }

    const result = await openCashSession(salesPointSelectionRequired ? selectedSalesPointId : undefined);
    if (!result.success && result.errorKey === 'cash.salesPointRequired') {
      setSessionError(t('cash.salesPointRequired'));
    } else if (!result.success && result.errorKey === 'cash.noSalesPointsDesc') {
      setSessionError(t('cash.noSalesPointsDesc'));
    } else if (!result.success && result.errorKey === 'cash.printerRouteRequired') {
      setSessionError(t('cash.printerRouteRequired'));
    }
  };

  const handleOpenCloseModal = async () => {
    setCloseError(null);
    setCloseVarianceReason('');
    setCloseNote('');
    const summary = await refreshCashSessionCloseSummary();
    const expectedCash = summary?.expected_cash_amount ?? cashSessionCloseSummary?.expected_cash_amount ?? 0;
    const withdrawalAmount = formatMoneyInputMajor(expectedCash, currencySettings);
    closeInitialWithdrawalAmount.current = withdrawalAmount;
    setCloseWithdrawalMode('full');
    setCloseWithdrawalAmount(withdrawalAmount);
    setCloseActualCash('0');
    setCloseModalOpen(true);
  };

  const closeActualCashAmount = parseMoneyMajorToMinor(closeActualCash, currencySettings);
  const closeExpectedCashBeforeWithdrawal = cashSessionCloseSummary?.expected_cash_amount ?? 0;
  const closeWithdrawalAmountMinor = parseMoneyMajorToMinor(closeWithdrawalAmount, currencySettings);
  const closeExpectedCash = closeExpectedCashBeforeWithdrawal - closeWithdrawalAmountMinor;
  const closeVariance = closeActualCashAmount - closeExpectedCash;
  const closeReasonRequired = closeVariance !== 0;

  const handleConfirmCloseSession = async () => {
    setCloseError(null);
    if (closeActualCashAmount < 0) {
      setCloseError(t('cash.actualCashNegative'));
      return;
    }
    if (closeWithdrawalMode === 'full' && closeWithdrawalAmountMinor !== closeExpectedCashBeforeWithdrawal) {
      setCloseError(t('cash.withdrawalFullRequired'));
      return;
    }
    if (closeWithdrawalMode === 'partial' && (closeWithdrawalAmountMinor <= 0 || closeWithdrawalAmountMinor > closeExpectedCashBeforeWithdrawal)) {
      setCloseError(t('cash.withdrawalPartialInvalid'));
      return;
    }
    if (closeReasonRequired && closeVarianceReason.trim().length < 4) {
      setCloseError(t('cash.varianceReasonRequired'));
      return;
    }
    setCloseSubmitting(true);
    try {
      await closeCashSession(closeActualCashAmount, closeWithdrawalMode, closeWithdrawalAmountMinor, closeVarianceReason, closeNote);
      setCloseModalOpen(false);
    } finally {
      setCloseSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 select-none bg-[var(--pos-bg)]">
      <PosSegmentedControl className="lg:hidden shrink-0 p-3" activeId={compactTab} onChange={setCompactTab} items={[{ id: 'personal', label: t('cash.personalTitle') }, { id: 'cash', label: t('cash.stepCashSession') }]} />

      {/* 3/4 Main column: личные данные сотрудника и журнал денежного ящика */}
      <div className={`flex-1 min-w-0 min-h-0 p-3 sm:p-5 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto space-y-5 ${compactTab === 'personal' ? 'block' : 'hidden lg:block'}`}>

        {/* Header Title */}
        <div className="flex items-center gap-2 select-none">
          <UserRound className="w-5 h-5 text-[var(--pos-text-secondary)]" />
          <h2 className="font-sans tabular-nums text-base font-bold text-[var(--pos-text-primary)]">
            {t('cash.personalTitle')}
          </h2>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,2fr)]">
        {/* Personal shift Employee card */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-5 space-y-4 select-none">
          <div className="space-y-1">
            <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)]">
              {t('cash.stepOperatorShift')}
            </span>
            <h3 className="font-sans text-sm md:text-base font-bold text-[var(--pos-text-primary)]">
              {t('cash.personalShiftStatus')}
            </h3>
          </div>

          <div className="space-y-2 py-2">
            <PosStatusStrip
              title={t('cash.currentSession')}
              message={currentOperator ? currentOperator.employeeName : t('cash.personalShiftClosed')}
              variant={currentOperator ? 'success' : 'danger'}
            />
            {currentOperator && (
              <div className="font-sans tabular-nums text-xs text-[var(--pos-text-secondary)] space-y-0.5">
                <div>{t('cash.shiftOpened')}: <strong className="text-[var(--pos-text-primary)]">{formatDateTime(currentOperator.openTime, locale)}</strong></div>
                <div>{t('cash.rbacRole')}: <strong className="text-[var(--pos-text-primary)] font-bold">{currentOperator.role}</strong></div>
              </div>
            )}
          </div>

          {currentOperator ? (
            <PosButton
              id="cash-close-shift-btn"
              variant="danger"
              size="lg"
              fullWidth
              onClick={closeEmployeeShift}
              disabled={!canCloseEmployeeShift}
            >
              {t('cash.closeShift')}
            </PosButton>
          ) : (
            <PosButton
              id="cash-open-shift-btn"
              variant="primary"
              size="sm"
              fullWidth
              onClick={openEmployeeShift}
              disabled={Boolean(currentOperator) && !canOpenEmployeeShift}
            >
              {t('cash.openShift')}
            </PosButton>
          )}
        </div>

        {/* Личная выработка сотрудника в текущей кассовой смене */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-5 space-y-4 select-none">
          <div className="space-y-1">
            <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)]">
              {t('cash.personalSalesTitle')}
            </h3>
            <p className="font-sans text-xs text-[var(--pos-text-muted)]">{t('cash.personalSalesDesc')}</p>
          </div>

          {!currentOperator || !cashSession || !cashSessionCloseSummary || cashSessionCloseSummaryLoading || cashSessionCloseSummaryError ? (
            <p className="font-sans text-xs text-[var(--pos-text-muted)]">{cashSessionCloseSummaryLoading ? t('common.loading') : cashSessionCloseSummaryError || t('cash.personalSalesUnavailable')}</p>
          ) : (
            <div id="cash-personal-sales" className="grid grid-cols-1 min-[420px]:grid-cols-2 2xl:grid-cols-4 gap-3">
              <PosMetricCard
                title={t('cash.personalOrders')}
                value={personalSales?.order_count ?? 0}
              />
              <PosMetricCard
                title={t('cash.personalChecks')}
                value={personalSales?.check_count ?? 0}
              />
              <PosMetricCard
                title={t('cash.personalGross')}
                value={formatMoneyMinor(personalSales?.gross_amount ?? 0, currencySettings)}
              />
              <PosMetricCard
                title={t('cash.personalNet')}
                value={formatMoneyMinor(personalSales?.net_amount ?? 0, currencySettings)}
                highlight
                statusText={personalSales && personalSales.refund_amount > 0
                  ? `${t('cash.personalRefunds')}: ${formatMoneyMinor(personalSales.refund_amount, currencySettings)}`
                  : undefined}
                statusVariant="danger"
              />
            </div>
          )}
        </div>
        </div>

        {/* Cash Drawer Transactions Ledger */}
        <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4 select-none">
          <div className="flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Wallet className="w-4 h-4 text-[var(--pos-text-secondary)] shrink-0" />
              <h3 className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-secondary)] truncate">
                {t('cash.drawerLedger')} ({cashDrawerEvents.length})
              </h3>
            </div>
            {/* Внеочередное внесение/изъятие вызывается компактной кнопкой «+» в заголовке
                журнала: отдельная крупная кнопка в правой панели больше не нужна. */}
            <PosIconButton
              id="cash-drawer-event-btn"
              icon={<Plus className="w-5 h-5" />}
              label={t('cash.recordDrawer')}
              className="w-12 h-12"
              onClick={() => setEventModalOpen(true)}
              disabled={!canRecordCashDrawerEvent || !cashSession}
            />
          </div>

          {cashDrawerEvents.length === 0 ? (
            <div className="py-12 border border-dashed border-[var(--pos-border)] text-center text-xs text-[var(--pos-text-muted)] p-4 flex flex-col items-center justify-center">
              <Terminal className="w-6 h-6 opacity-30 mb-2 shrink-0 " />
              <span>{t('cash.noDrawerEvents')}</span>
            </div>
          ) : (
            <div className="border border-[var(--pos-border)] divide-y divide-[var(--pos-border)] max-h-[300px] overflow-y-auto pos-scrollarea-y pos-scrollbar-thin">
              {cashDrawerEvents.map((evt) => (
                <div key={evt.id} id={`drawer-log-item-${evt.id}`} className="p-3 flex items-center justify-between text-xs hover:bg-[var(--pos-surface-raised)]/30 transition-colors">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <PosInlineStatusBadge variant={evt.type === 'in' ? 'success' : evt.type === 'out' ? 'danger' : 'neutral'}>
                        {evt.type === 'in'
                          ? t('cash.drawerIn')
                          : evt.type === 'out'
                            ? t('cash.drawerOut')
                            : evt.type === 'no_sale'
                              ? t('cash.drawerNoSale')
                              : t('cash.drawerCashCount')}
                      </PosInlineStatusBadge>
                      <span className="font-sans font-semibold text-[var(--pos-text-secondary)]">
                        {evt.reason}
                      </span>
                    </div>
                    <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">
                      {evt.timestamp} • {t('common.operator')}: {evt.operator}
                    </div>
                  </div>

                  {/* no_sale/cash_count не двигают наличность, поэтому сумму со знаком показываем
                      только для внесения/изъятия; журнальные события показываем без искажения. */}
                  {evt.type === 'in' || evt.type === 'out' ? (
                    <span className={`font-sans tabular-nums text-sm font-bold ${evt.type === 'in' ? 'text-[var(--pos-status-success)]' : 'text-[var(--pos-status-danger)]'}`}>
                      {evt.type === 'in' ? '+' : '-'}{formatMoneyMinor(evt.amount, currencySettings)}
                    </span>
                  ) : (
                    <span className="font-sans tabular-nums text-sm font-bold text-[var(--pos-text-muted)]">
                      {evt.type === 'cash_count' ? formatMoneyMinor(evt.amount, currencySettings) : '—'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* 1/4 Column: кассовая смена */}
      <div className={`${POS_SIDE_PANEL_WIDTH} min-h-0 shrink-0 ${compactTab === 'cash' ? 'flex flex-1 lg:flex-none' : 'hidden lg:flex'}`}>
        <PosActionRail className="h-full">
          <PosRailHeader title={t('cash.stepCashSession')} />

          <div className="flex-1 p-4 space-y-4 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto select-none">
            <h3 className="font-sans text-sm font-bold text-[var(--pos-text-primary)]">
              {t('cash.cashSessionStatus')}
            </h3>

            {cashSession ? (
              <>
                <PosStatusStrip
                  title={t('cash.cashSession')}
                  message={t('cash.openedStatus')}
                  variant="success"
                />
                {/* Текущая наличность в ящике — backend-owned expected cash из сводки
                    кассовой смены (opening + drawer-affecting оплаты - изъятия + внесения).
                    Стартовый баланс сознательно не показывается: он всегда переносится
                    backend и не является операционным показателем для кассира. */}
                <div id="cash-current-drawer-amount" className="rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)]/20 p-3 space-y-1">
                  <span className="font-sans tabular-nums text-xs font-bold text-[var(--pos-text-muted)] block">
                    {t('cash.currentCashInDrawer')}
                  </span>
                  <span className="font-sans tabular-nums text-xl font-semibold text-[var(--pos-text-primary)] block">
                    {cashSessionCloseSummary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError
                      ? formatMoneyMinor(cashSessionCloseSummary.expected_cash_amount, currencySettings)
                      : cashSessionCloseSummaryLoading
                        ? '…'
                        : '—'}
                  </span>
                  <span className="font-sans text-xs text-[var(--pos-text-muted)] leading-relaxed block">
                    {t('cash.currentCashInDrawerHint')}
                  </span>
                </div>
                {cashSessionCloseSummaryError && (
                  <PosBanner type="warning" message={cashSessionCloseSummaryError} />
                )}
                <div className="font-sans tabular-nums text-xs text-[var(--pos-text-secondary)] space-y-0.5">
                  <div>{t('cash.openedBy')}: <strong className="text-[var(--pos-text-primary)]">{cashSession.openedBy}</strong></div>
                  <div>{t('cash.openedAt')}: <strong className="text-[var(--pos-text-primary)]">{formatDateTime(cashSession.openedAt, locale)}</strong></div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {salesPointsLoading && (
                  <PosBanner type="info" message={t('cash.salesPointsLoading')} />
                )}
                {!salesPointsLoading && cashSessionSalesPoints.length === 1 && (
                  <PosStatusStrip
                    title={t('cash.salesPoint')}
                    message={selectedSalesPointName}
                    variant="success"
                  />
                )}
                {!salesPointsLoading && salesPointSelectionRequired && (
                  <PosFormRow
                    label={t('cash.salesPointSelectorLabel')}
                    id="cash-sales-point-select"
                  >
                    <select
                      id="cash-sales-point-select"
                      value={selectedSalesPointId}
                      onChange={(event) => setSelectedSalesPointId(event.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans tabular-nums text-xs text-[var(--pos-text-primary)] rounded-md focus:outline-none focus:border-[var(--pos-border-strong)]"
                    >
                      {cashSessionSalesPoints.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </PosFormRow>
                )}
                {!salesPointsLoading && cashSessionSalesPoints.length === 0 && (
                  <PosBanner
                    type="warning"
                    message={salesPointsError || t('cash.noSalesPointsDesc')}
                  />
                )}
                {/* Read-only индикатор opening balance (OPEN-A): сумма всегда приходит с
                    backend тем же путем, каким реально откроется сессия — оператор больше
                    не вводит стартовую сумму вручную. */}
                <PosStatusStrip
                  title={t('cash.openingBalancePreviewLabel')}
                  message={
                    cashSessionOpeningPreviewLoading
                      ? t('cash.openingBalancePreviewLoading')
                      : cashSessionOpeningPreview && !cashSessionOpeningPreviewError
                        ? formatMoneyMinor(cashSessionOpeningPreview.opening_cash_amount, currencySettings)
                        : '—'
                  }
                  variant="neutral"
                />
                {cashSessionOpeningPreviewError && (
                  <PosBanner type="warning" message={cashSessionOpeningPreviewError} />
                )}
                <p className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)] leading-relaxed">
                  {cashSessionOpeningPreview?.carried_over
                    ? t('cash.openingBalanceCarriedOverHint')
                    : t('cash.openingBalanceEmptyDrawerHint')}
                </p>
                {sessionError && (
                  <PosBanner type="warning" message={sessionError} />
                )}
                <PosButton
                  id="cash-open-session-btn"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleOpenSessionSubmit}
                  disabled={!currentOperator || !canOpenCashSession || salesPointsLoading || openCashBlockedBySalesPoints}
                  className="shrink-0"
                >
                  {t('cash.openSession')}
                </PosButton>
              </div>
            )}
          </div>

          {cashSession && (
            <div className="p-4 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)] shrink-0">
              <PosButton
                id="cash-close-session-btn"
                variant="secondary"
                size="md"
                fullWidth
                onClick={handleOpenCloseModal}
                disabled={!canCloseCashSession || !canRecordCashDrawerEvent}
              >
                {t('cash.closeSession')}
              </PosButton>
            </div>
          )}

        </PosActionRail>
      </div>

      {/* Subdialog CashDrawerEventModal */}
      <CashDrawerEventDialog
        isOpen={isEventModalOpen}
        onClose={() => setEventModalOpen(false)}
        onSubmit={addCashDrawerEvent}
      />

      <PosDialog
        isOpen={isCloseModalOpen}
        busy={isCloseSubmitting}
        dirty={closeActualCash !== '0' || closeWithdrawalMode !== 'full' || closeWithdrawalAmount !== closeInitialWithdrawalAmount.current || Boolean(closeVarianceReason || closeNote)}
        onClose={() => {
          if (!isCloseSubmitting) setCloseModalOpen(false);
        }}
        title={t('cash.closeSessionTitle')}
        footer={(
          <>
            <PosButton
              variant="ghost"
              size="sm"
              onClick={() => setCurrentSection('reports')}
              disabled={isCloseSubmitting}
            >
              {t('cash.openReports')}
            </PosButton>
            <PosButton
              variant="secondary"
              size="sm"
              onClick={() => setCloseModalOpen(false)}
              disabled={isCloseSubmitting}
            >
              {t('common.cancel')}
            </PosButton>
            <PosButton
              id="cash-close-session-confirm-btn"
              variant="danger"
              size="lg"
              onClick={handleConfirmCloseSession}
              disabled={isCloseSubmitting || cashSessionCloseSummaryLoading || !!cashSessionCloseSummaryError || !cashSessionCloseSummary}
              icon={<Check className="w-4 h-4" />}
            >
              {t('cash.confirmCloseSession')}
            </PosButton>
          </>
        )}
      >
        <div className="space-y-4">
          {cashSessionCloseSummaryLoading && (
            <PosBanner type="info" message={t('cash.closeSummaryLoading')} />
          )}
          {cashSessionCloseSummaryError && (
            <PosBanner type="warning" message={cashSessionCloseSummaryError} />
          )}
          {cashSessionCloseSummary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <PosStatusStrip
                title={t('cash.expectedCashBeforeWithdrawal')}
                message={formatMoneyMinor(cashSessionCloseSummary.expected_cash_amount, currencySettings)}
                variant="warning"
              />
              <PosStatusStrip
                title={t('cash.reportState')}
                message={cashSessionCloseSummary.report_verification_state === 'generated' ? t('cash.reportGenerated') : t('cash.reportPreview')}
                variant={cashSessionCloseSummary.report_verification_state === 'generated' ? 'success' : 'neutral'}
              />
              <PosStatusStrip
                title={t('reports.shiftSales')}
                message={formatMoneyMinor(cashSessionCloseSummary.gross_amount, currencySettings)}
                variant="success"
              />
              <PosStatusStrip
                title={t('reports.salesCount')}
                message={`${cashSessionCloseSummary.check_count}`}
                variant="accent"
              />
              <PosStatusStrip
                title={t('reports.cashIn')}
                message={formatMoneyMinor(cashSessionCloseSummary.cash_drawer_in_amount, currencySettings)}
                variant="success"
              />
              <PosStatusStrip
                title={t('reports.cashOut')}
                message={formatMoneyMinor(cashSessionCloseSummary.cash_drawer_out_amount, currencySettings)}
                variant="danger"
              />
            </div>
          )}
          {cashSessionCloseSummary?.incomplete && (
            <PosBanner type="warning" message={t('cash.summaryIncomplete')} />
          )}
          <fieldset className="space-y-2" disabled={isCloseSubmitting || cashSessionCloseSummaryLoading || !!cashSessionCloseSummaryError}>
            <legend className="text-sm font-medium text-[var(--pos-text-primary)]">{t('cash.withdrawalMode')}</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(['full', 'partial'] as const).map((mode) => (
                <label key={mode} className="flex min-h-12 items-center gap-2 border border-[var(--pos-border)] px-3 text-sm text-[var(--pos-text-primary)]">
                  <input
                    type="radio"
                    name="cash-withdrawal-mode"
                    value={mode}
                    checked={closeWithdrawalMode === mode}
                    onChange={() => {
                      const expected = closeExpectedCashBeforeWithdrawal;
                      const withdrawal = mode === 'full' ? expected : Math.floor(expected / 2);
                      setCloseWithdrawalMode(mode);
                      setCloseWithdrawalAmount(formatMoneyInputMajor(withdrawal, currencySettings));
                      setCloseActualCash(formatMoneyInputMajor(expected - withdrawal, currencySettings));
                      setCloseError(null);
                    }}
                  />
                  {mode === 'full' ? t('cash.withdrawalFull') : t('cash.withdrawalPartial')}
                </label>
              ))}
            </div>
          </fieldset>
          <PosFormRow label={t('cash.withdrawalAmount')} id="cash-close-withdrawal-input">
            <PosTouchInput
              id="cash-close-withdrawal-input"
              keyboardKind="currency"
              label={t('cash.withdrawalAmount')}
              inputMode="decimal"
              className="h-12 w-full rounded-md border border-[var(--pos-border)] px-3 font-sans tabular-nums text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] focus:outline-none rounded-md focus:border-[var(--pos-border-strong)]"
              value={closeWithdrawalAmount}
              disabled={closeWithdrawalMode === 'full' || isCloseSubmitting}
              onChange={(value) => {
                setCloseWithdrawalAmount(value);
                const withdrawal = parseMoneyMajorToMinor(value, currencySettings);
                setCloseActualCash(formatMoneyInputMajor(Math.max(0, closeExpectedCashBeforeWithdrawal - withdrawal), currencySettings));
                setCloseError(null);
              }}
            />
          </PosFormRow>
          <PosStatusStrip
            title={t('cash.expectedCashAfterWithdrawal')}
            message={cashSessionCloseSummary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError ? formatMoneyMinor(closeExpectedCash, currencySettings) : t('common.notAvailable')}
            variant="neutral"
          />
          <PosFormRow
            label={t('cash.actualClosingCash')}
            id="cash-close-actual-input"
            error={closeError || undefined}
          >
            <PosTouchInput
              id="cash-close-actual-input"
              keyboardKind="currency"
              label={t('cash.actualClosingCash')}
              className="h-12 w-full rounded-md border border-[var(--pos-border)] px-3 font-sans tabular-nums text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] focus:outline-none rounded-md focus:border-[var(--pos-border-strong)]"
              value={closeActualCash}
              disabled={isCloseSubmitting}
              onChange={(value) => {
                setCloseActualCash(value);
                setCloseError(null);
              }}
            />
          </PosFormRow>
          <PosStatusStrip
            title={t('cash.variance')}
            message={cashSessionCloseSummary && !cashSessionCloseSummaryLoading && !cashSessionCloseSummaryError ? formatMoneyMinor(closeVariance, currencySettings) : t('common.notAvailable')}
            variant={closeVariance === 0 ? 'success' : 'warning'}
          />
          {closeReasonRequired && (
            <PosFormRow label={t('cash.varianceReason')} id="cash-close-variance-reason">
              <PosTouchInput
                id="cash-close-variance-reason"
                keyboardKind="text"
                label={t('cash.varianceReason')}
                className="h-12 w-full rounded-md border border-[var(--pos-border)] px-3 font-sans text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] focus:outline-none rounded-md focus:border-[var(--pos-border-strong)]"
                value={closeVarianceReason}
                disabled={isCloseSubmitting}
                onChange={setCloseVarianceReason}
              />
            </PosFormRow>
          )}
          <PosFormRow label={t('common.comment')} id="cash-close-note">
            <textarea
              id="cash-close-note"
              className="min-h-20 w-full resize-none border border-[var(--pos-border)] px-3 py-2 font-sans text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] focus:outline-none rounded-md focus:border-[var(--pos-border-strong)]"
              value={closeNote}
              disabled={isCloseSubmitting}
              onChange={(event) => setCloseNote(event.target.value)}
            />
          </PosFormRow>
        </div>
      </PosDialog>

    </div>
  );
};
