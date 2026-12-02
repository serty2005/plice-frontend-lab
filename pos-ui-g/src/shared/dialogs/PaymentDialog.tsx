import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { BackendPaymentMethodRef } from '../api/schemas';
import type { Order } from '../../types';
import type { PaymentRecovery } from '../../features/checkout/paymentRecovery';
import { createCommandId } from '../api/client';
import { useI18n } from '../i18n/I18nProvider';
import { PosButton, PosDialog, PosBanner, PosIconButton } from '../ui';
import { TouchKeyboard } from '../keyboard/TouchKeyboard';
import { paymentMethodDisplayName, paymentMethodDomId } from '../paymentMethods';
import { formatMoneyInputDisplay, formatMoneyInputMajor, formatMoneyMinor, parseMoneyMajorToMinor, type CurrencySettings } from '../money';
import {
  buildCapturePlan,
  canSubmitPayment,
  changeTotal,
  maxAmountForDraft,
  remainingForDraft,
  tenderedTotal,
  uncoveredTotal,
  type PaymentDraft,
} from '../paymentSplit';
import { CreditCard, Banknote, CheckCircle, CircleDollarSign, Plus, X, ArrowLeft } from 'lucide-react';

interface PaymentDialogProps {
  cashSession: unknown | null;
  currencySettings: CurrencySettings;
  currentOrder: Order | null;
  isOpen: boolean;
  onClose: () => void;
  paymentDrafts: { drafts: PaymentDraft[]; selectedDraftId: string | null } | null;
  paymentMethods: BackendPaymentMethodRef[];
  paymentRecovery?: PaymentRecovery | null;
  paymentRecoveryBusy?: boolean;
  recoverPayment?: (replay?: boolean) => Promise<boolean>;
  payOrderSplit: (parts: { draftId?: string; method: string; amount: number }[], changeAmount?: number) => Promise<{
    change: number;
    state: 'confirmed' | 'partial' | 'unknown' | 'failed';
  }>;
  savePaymentDrafts: (state: { drafts: PaymentDraft[]; selectedDraftId: string | null }) => void;
}

// Номиналы купюр в major units: та же лестница, что и на кассовых экранах
// референса, поэтому одинаково читается для любой валюты терминала.
const denominations = [1, 5, 10, 50, 100, 500, 1000, 5000];

function nextDraftId() {
  return createCommandId('order-payment-draft');
}

interface PaymentReport {
  amountToPay: number;
  tendered: number;
  change: number;
  captured: { methodCode: string; amountMinor: number }[];
}

const methodIcon = (kind: string) => {
  if (kind === 'cash') return <Banknote className="w-5 h-5 shrink-0" />;
  if (kind === 'card') return <CreditCard className="w-5 h-5 shrink-0" />;
  return <CircleDollarSign className="w-5 h-5 shrink-0" />;
};

/**
 * Модалка оплаты заказа: несколько строк оплаты по одному заказу (наличные + карта
 * + внешние методы). Строки сохраняются как backend-owned drafts заказа; каждая
 * становится финансовой операцией только после отдельного capture через
 * `payOrderSplit`.
 */
export const PaymentDialog: React.FC<PaymentDialogProps> = ({
  cashSession,
  currencySettings,
  currentOrder,
  isOpen,
  onClose,
  paymentDrafts,
  paymentMethods,
  paymentRecovery = null,
  paymentRecoveryBusy = false,
  recoverPayment,
  payOrderSplit,
  savePaymentDrafts,
}) => {
  const { t, messages } = useI18n();

  const [inputVal, setInputVal] = useState<string>('');
  const [compactStep, setCompactStep] = useState<'review' | 'amount'>('review');
  const [paymentReport, setPaymentReport] = useState<PaymentReport | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentState, setPaymentState] = useState<'idle' | 'unknown' | 'partial'>('idle');
  const busy = isSubmitting || paymentRecoveryBusy;
  const needsRecovery = !!paymentRecovery && !isSubmitting || paymentState === 'unknown';

  // Строки оплаты принадлежат заказу, а не модалке: закрытие модалки, переход в
  // другой раздел и переключение между открытыми заказами их не теряют.
  const drafts = paymentDrafts?.drafts ?? [];
  const selectedDraftId = paymentDrafts?.selectedDraftId ?? null;

  // Остаток к оплате backend-owned: для выпущенного precheck это его remaining_total,
  // для counter-mode — полная сумма заказа. UI никогда не считает его сам.
  const amountToPay = currentOrder?.remainingTotal ?? paymentReport?.amountToPay ?? 0;

  const defaultMethod = useMemo(
    () => paymentMethods.find((item) => item.code === 'cash') ?? paymentMethods[0] ?? null,
    [paymentMethods],
  );

  // Первое открытие модалки для заказа: одна строка способом по умолчанию на весь
  // остаток — самый частый кассовый сценарий остается в один тап по «Оплатить».
  // Уже сохраненный набор строк (в том числе пустой, если оператор удалил все
  // строки) не перезаписывается: это его осознанное состояние.
  useEffect(() => {
    if (!isOpen || !currentOrder || paymentDrafts || !defaultMethod || paymentRecovery || paymentRecoveryBusy) return;
    const initial: PaymentDraft = {
      id: nextDraftId(),
      methodCode: defaultMethod.code,
      methodKind: defaultMethod.kind,
      amountMinor: Math.max(0, currentOrder.remainingTotal),
    };
    savePaymentDrafts({ drafts: [initial], selectedDraftId: initial.id });
  }, [currencySettings, currentOrder, defaultMethod, isOpen, paymentDrafts, paymentRecovery, paymentRecoveryBusy, savePaymentDrafts]);

  const selectedDraft = drafts.find((draft) => draft.id === selectedDraftId) ?? null;

  // Буфер ввода следует за выделенной строкой: он восстанавливается и при повторном
  // открытии модалки с сохраненными строками, и при переключении между строками.
  useEffect(() => {
    setInputVal(selectedDraft ? formatMoneyInputMajor(selectedDraft.amountMinor, currencySettings) : '');
    // Сумма выделенной строки меняется и через сам буфер, поэтому синхронизация
    // привязана к смене выделения, а не к каждому изменению суммы.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDraftId, currencySettings]);

  // Итог предыдущей оплаты не должен всплывать при следующем открытии модалки.
  useEffect(() => {
    if (isOpen) return;
    setCompactStep('review');
    setPaymentReport(null);
    setIsSubmitting(false);
    setPaymentState('idle');
  }, [isOpen]);

  const tendered = tenderedTotal(drafts);
  const uncovered = uncoveredTotal(amountToPay, drafts);
  const changeValue = changeTotal(amountToPay, drafts);
  const canSubmit = canSubmitPayment(amountToPay, drafts);
  // План capture показывается оператору построчно: при переборе наличными часть
  // строк проводится не полностью или не проводится вовсе, и это должно быть видно
  // до подтверждения, а не только в итоговом чеке.
  const capturedByDraft = useMemo(() => {
    const plan = new Map<string, number>();
    for (const step of buildCapturePlan(amountToPay, drafts)) plan.set(step.draftId, step.amountMinor);
    return plan;
  }, [amountToPay, drafts]);

  const selectDraft = useCallback((draft: PaymentDraft) => {
    setCompactStep('amount');
    savePaymentDrafts({ drafts, selectedDraftId: draft.id });
  }, [drafts, savePaymentDrafts]);

  /** Применяет введенное значение к выделенной строке с ограничением по остатку. */
  const applyInput = useCallback((next: string) => {
    if (!selectedDraft) return;
    const parsed = parseMoneyMajorToMinor(next, currencySettings);
    const max = maxAmountForDraft(amountToPay, drafts, selectedDraft);
    // Безналичную строку нельзя вводить сверх остатка: backend отклонит переплату,
    // а молча урезать сумму карточной операции недопустимо.
    const clamped = max !== null && parsed > max;
    const amountMinor = clamped ? max : parsed;
    setInputVal(clamped ? formatMoneyInputMajor(max, currencySettings) : next);
    savePaymentDrafts({
      drafts: drafts.map((draft) => (draft.id === selectedDraft.id ? { ...draft, amountMinor } : draft)),
      selectedDraftId,
    });
  }, [amountToPay, currencySettings, drafts, savePaymentDrafts, selectedDraft, selectedDraftId]);

  const addDraft = useCallback((methodCode: string, methodKind: string) => {
    setCompactStep('amount');
    const draft: PaymentDraft = {
      id: nextDraftId(),
      methodCode,
      methodKind,
      amountMinor: remainingForDraft(amountToPay, drafts),
    };
    savePaymentDrafts({ drafts: [...drafts, draft], selectedDraftId: draft.id });
  }, [amountToPay, drafts, savePaymentDrafts]);

  const removeDraft = useCallback((draftId: string) => {
    const next = drafts.filter((draft) => draft.id !== draftId);
    // Удаление выделенной строки передает выделение последней оставшейся, чтобы
    // клавиатура и номиналы не оставались без адресата.
    const nextSelectedId = draftId === selectedDraftId ? next[next.length - 1]?.id ?? null : selectedDraftId;
    savePaymentDrafts({ drafts: next, selectedDraftId: nextSelectedId });
  }, [drafts, savePaymentDrafts, selectedDraftId]);

  const handleDenomination = useCallback((major: number) => {
    if (!selectedDraft) return;
    const step = parseMoneyMajorToMinor(String(major), currencySettings);
    applyInput(formatMoneyInputMajor(selectedDraft.amountMinor + step, currencySettings));
  }, [applyInput, currencySettings, selectedDraft]);

  const handleExactSum = useCallback(() => {
    if (!selectedDraft) return;
    applyInput(formatMoneyInputMajor(remainingForDraft(amountToPay, drafts, selectedDraft.id), currencySettings));
  }, [amountToPay, applyInput, currencySettings, drafts, selectedDraft]);

  const handleSubmit = async () => {
    if (!currentOrder || busy || needsRecovery || !canSubmit) return;
    const plan = buildCapturePlan(amountToPay, drafts);
    if (plan.length === 0) return;
    setIsSubmitting(true);
    try {
      const result = await payOrderSplit(plan.map((step) => ({
        draftId: step.draftId,
        method: step.method,
        amount: step.amountMinor,
      })), changeValue);
      if (result.state === 'confirmed') {
        setPaymentReport({
          amountToPay,
          tendered,
          change: result.change,
          captured: plan.map((step) => ({ methodCode: step.method, amountMinor: step.amountMinor })),
        });
        return;
      }
      // Проведенные части серии остаются проведенными и удаляются из draft state;
      // непроведенные строки backend сохраняет для фактического остатка.
      if (result.state === 'unknown') setPaymentState('unknown');
      if (result.state === 'partial') setPaymentState('partial');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecovery = async (replay = false) => {
    if (busy || !recoverPayment) return;
    if (await recoverPayment(replay)) { setPaymentState('idle'); onClose(); }
  };

  if (!currentOrder && !paymentReport && !paymentRecovery) return null;

  // Итог успешного capture: сумма, внесенное, сдача и разбивка по способам оплаты.
  if (paymentReport) {
    return (
      <PosDialog
        isOpen={isOpen}
        onClose={onClose}
        title={t('modals.paymentTitle')}
        closeLabel={t('common.close')}
      >
        <div className="flex flex-col items-center justify-center p-6 text-center select-none">
          <CheckCircle className="w-16 h-16 text-[var(--pos-status-success)] mb-4" />
          <h3 className="font-sans text-base font-bold tracking-normal text-[var(--pos-text-primary)] mb-2">
            {t('modals.paySuccess')}
          </h3>

          <div className="w-full bg-[var(--pos-surface-raised)] border border-[var(--pos-border)] p-4 mt-4 space-y-2">
            <div className="flex justify-between text-xs font-sans text-[var(--pos-text-secondary)]">
              <span>{t('modals.paymentAmountDue')}:</span>
              <span className="font-bold">{formatMoneyMinor(paymentReport.amountToPay, currencySettings)}</span>
            </div>
            {paymentReport.captured.map((item, index) => (
              <div key={`${item.methodCode}-${index}`} className="flex justify-between text-xs font-sans text-[var(--pos-text-muted)]">
                <span>{paymentMethodDisplayName(messages, item.methodCode, paymentMethods.find((method) => method.code === item.methodCode)?.name)}:</span>
                <span>{formatMoneyMinor(item.amountMinor, currencySettings)}</span>
              </div>
            ))}
            <div className="flex justify-between text-xs font-sans text-[var(--pos-text-secondary)] border-t border-[var(--pos-border)] pt-2">
              <span>{t('modals.paymentAmountReceived')}:</span>
              <span className="font-bold">{formatMoneyMinor(paymentReport.tendered, currencySettings)}</span>
            </div>
            {paymentReport.change > 0 && (
              <div className="flex justify-between text-sm font-sans text-[var(--pos-status-success)] border-t border-[var(--pos-border)] pt-2 font-bold">
                <span>{t('modals.paymentChange')}:</span>
                <span>{formatMoneyMinor(paymentReport.change, currencySettings)}</span>
              </div>
            )}
          </div>

          <PosButton
            id="payment-success-close-btn"
            variant="primary"
            size="md"
            fullWidth
            className="mt-8"
            onClick={onClose}
          >
            {t('common.close')}
          </PosButton>
        </div>
      </PosDialog>
    );
  }

  return (
    <PosDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('modals.paymentTitle')}
      closeLabel={t('common.close')}
      size="wide"
      busy={busy}
      presentation="fullscreen"
      bodyClassName="p-0"
      footer={
        <div data-testid="dialog-actions" className="grid w-full min-w-0 grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:justify-end">
          <PosButton variant="secondary" size="sm" disabled={busy} className="min-h-12 !h-auto max-w-full whitespace-normal py-2" onClick={onClose}>
            {t('common.cancel')}
          </PosButton>
          {needsRecovery ? <>
            <PosButton id="payment-resolve-btn" disabled={busy || !recoverPayment} onClick={() => void handleRecovery()}>{t('modals.paymentResolve')}</PosButton>
            {paymentRecovery?.canReplay && !paymentRecovery.confirmed && paymentRecovery.command && <PosButton id="payment-replay-btn" variant="financial" size="lg" disabled={busy} onClick={() => void handleRecovery(true)}>{t('modals.paymentReplay')}</PosButton>}
          </> : <PosButton
            id="payment-submit-btn"
            variant="financial"
            size="lg"
            className="min-h-16 !h-auto max-w-full whitespace-normal py-3"
            onClick={handleSubmit}
            disabled={busy || needsRecovery || !cashSession || !canSubmit}
            icon={<Banknote className="w-5 h-5" />}
          >
            {t('modals.paymentSubmit')} ({formatMoneyMinor(amountToPay, currencySettings)})
          </PosButton>}
        </div>
      }
    >
      <div className="flex flex-col select-none">

        {/* Кассовая смена и незавершенные состояния capture */}
        {(!cashSession || paymentState !== 'idle' || needsRecovery) && (
          <div className="flex flex-col gap-3 p-4 border-b border-[var(--pos-border)]">
            {!cashSession && <PosBanner type="danger" message={t('errors.noCashSession')} />}
            {needsRecovery && <PosBanner type="warning" message={t(paymentRecovery?.confirmed ? 'modals.paymentRecoveryConfirmed' : 'ops.paymentRefreshRequired')} />}
            {paymentRecovery && !paymentRecovery.command && <PosBanner type="warning" message={t('modals.paymentRecoveryMissingBody')} />}
            {paymentState === 'partial' && <PosBanner type="warning" message={t('modals.paymentPartialFailed')} />}
          </div>
        )}

        {needsRecovery && paymentRecovery && <div className="p-4 text-sm flex flex-wrap justify-between gap-3">
          <span className="w-full break-all">{t('common.order')}: {paymentRecovery.orderId}</span>
          {paymentRecovery.command && <><span>{paymentMethodDisplayName(messages, paymentRecovery.command.method, paymentMethods.find(method => method.code === paymentRecovery.command?.method)?.name)}</span>
          <span>{t('modals.paymentWillCapture')}: <strong className="tabular-nums">{currencySettings.code === paymentRecovery.command.currency ? formatMoneyMinor(paymentRecovery.command.amount, currencySettings) : t('delivery.finance.foreignMinor', { amount: paymentRecovery.command.amount, currency: paymentRecovery.command.currency })}</strong></span></>}
        </div>}
        <div hidden={needsRecovery}>

        {/* Доступные способы оплаты: тап добавляет новую строку оплаты на остаток */}
        <fieldset disabled={busy || needsRecovery} className={`p-4 border-b border-[var(--pos-border)] ${compactStep === 'review' ? '' : 'hidden lg:block'}`}>
          <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">
            {t('modals.paymentAddMethod')}
          </span>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {paymentMethods.map((item) => (
              <button
                key={item.code}
                id={`pay-method-${paymentMethodDomId(item.code)}-btn`}
                type="button"
                onClick={() => addDraft(item.code, item.kind)}
                className="h-[56px] px-3 rounded-[var(--pos-radius-control)] border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] hover:bg-[var(--pos-action-secondary-hover)] hover:border-[var(--pos-border-strong)] text-[var(--pos-text-primary)] font-sans text-xs font-bold tracking-wide rounded-[var(--pos-radius-control)] cursor-pointer select-none transition-all outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)] flex items-center justify-center gap-2"
              >
                {methodIcon(item.kind)}
                <span className="min-w-0 break-words">{paymentMethodDisplayName(messages, item.code, item.name)}</span>
                <Plus className="w-3.5 h-3.5 shrink-0 text-[var(--pos-text-muted)]" />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(260px,1fr)_minmax(340px,1.15fr)]">

          {/* Колонка добавленных оплат + итоги внесено/внести/сдача */}
          <fieldset disabled={busy || needsRecovery} className={`min-w-0 flex flex-col border-b lg:border-b-0 lg:border-r border-[var(--pos-border)] ${compactStep === 'review' ? '' : 'hidden lg:flex'}`}>
            <div className="flex items-baseline justify-between px-4 py-3 border-b border-[var(--pos-border)] bg-[var(--pos-surface-raised)]">
              <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">
                {t('modals.paymentDueTotal')}
              </span>
              <span id="payment-due-total" className="font-sans text-lg font-black text-[var(--pos-text-primary)] tabular-nums">
                {formatMoneyMinor(amountToPay, currencySettings)}
              </span>
            </div>

            <div id="payment-drafts" className="flex-1 min-h-[160px] p-3 space-y-2 overflow-y-auto pos-scrollbar-thin">
              {drafts.length === 0 && (
                <p className="font-sans text-xs text-[var(--pos-text-muted)] p-3 border border-dashed border-[var(--pos-border)]">
                  {t('modals.paymentNoPayments')}
                </p>
              )}
              {drafts.map((draft) => {
                const active = draft.id === selectedDraftId;
                const method = paymentMethods.find((item) => item.code === draft.methodCode);
                const captured = capturedByDraft.get(draft.id) ?? 0;
                return (
                  <div
                    key={draft.id}
                    id={`payment-draft-${draft.id}`}
                    className={`rounded-[var(--pos-radius-control)] flex items-stretch border ${
                      active
                        ? 'border-[var(--pos-action-primary)] bg-[var(--pos-selected-order)]'
                        : 'border-[var(--pos-border)] bg-[var(--pos-surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-label={t('modals.paymentSelectPayment')}
                      onClick={() => selectDraft(draft)}
                      className="flex-1 min-w-0 text-left px-3 py-2 cursor-pointer select-none outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]"
                    >
                      <span className="block font-sans text-xs font-bold tracking-normal text-[var(--pos-text-secondary)] truncate">
                        {paymentMethodDisplayName(messages, draft.methodCode, method?.name)}
                      </span>
                      <span className="block mt-1 font-sans text-xl font-semibold text-[var(--pos-text-primary)] tabular-nums text-right">
                        {formatMoneyMinor(draft.amountMinor, currencySettings)}
                      </span>
                      {captured !== draft.amountMinor && (
                        <span className="block font-sans text-xs tracking-normal text-[var(--pos-text-muted)] tabular-nums text-right">
                          {t('modals.paymentWillCapture')}: {formatMoneyMinor(captured, currencySettings)}
                        </span>
                      )}
                    </button>
                    <PosIconButton
                      id={`payment-draft-remove-${draft.id}`}
                      variant="ghost"
                      size="sm"
                      label={t('modals.paymentRemovePayment')}
                      onClick={() => removeDraft(draft.id)}
                      className="self-start m-1"
                      icon={<X className="w-3.5 h-3.5" />}
                    />
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[var(--pos-border)] divide-y divide-[var(--pos-border)]">
              <div className="flex items-baseline justify-between px-4 py-2">
                <span className="font-sans text-xs tracking-normal text-[var(--pos-text-muted)]">{t('modals.paymentTendered')}</span>
                <span id="payment-tendered" className="font-sans text-sm font-bold text-[var(--pos-text-primary)] tabular-nums">
                  {formatMoneyMinor(tendered, currencySettings)}
                </span>
              </div>
              <div className="flex items-baseline justify-between px-4 py-2">
                <span className="font-sans text-xs tracking-normal text-[var(--pos-text-muted)]">{t('modals.paymentToCover')}</span>
                <span
                  id="payment-uncovered"
                  className={`font-sans text-sm font-bold tabular-nums ${uncovered > 0 ? 'text-[var(--pos-status-danger)]' : 'text-[var(--pos-text-muted)]'}`}
                >
                  {formatMoneyMinor(uncovered, currencySettings)}
                </span>
              </div>
              <div className="flex items-baseline justify-between px-4 py-2">
                <span className="font-sans text-xs tracking-normal text-[var(--pos-text-muted)]">{t('modals.paymentChange')}</span>
                <span
                  id="payment-change"
                  className={`font-sans text-sm font-bold tabular-nums ${changeValue > 0 ? 'text-[var(--pos-status-success)]' : 'text-[var(--pos-text-muted)]'}`}
                >
                  {formatMoneyMinor(changeValue, currencySettings)}
                </span>
              </div>
            </div>
          </fieldset>

          {/* Клавиатура и номиналы купюр — справа от колонки оплат */}
          <fieldset disabled={busy || needsRecovery} className={`min-w-0 flex flex-col ${compactStep === 'amount' ? '' : 'hidden lg:flex'}`}>
            <div className="lg:hidden border-b border-[var(--pos-border)] p-2"><PosButton variant="ghost" size="sm" onClick={() => setCompactStep('review')} icon={<ArrowLeft className="w-5 h-5" />}>{t('modals.paymentDueTotal')}</PosButton></div>
            <div className="px-4 py-3 border-b border-[var(--pos-border)] bg-[var(--pos-surface-raised)] text-center">
              <span className="block font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">
                {selectedDraft
                  ? paymentMethodDisplayName(messages, selectedDraft.methodCode, paymentMethods.find((item) => item.code === selectedDraft.methodCode)?.name)
                  : t('modals.paymentSelectedRow')}
              </span>
              <input
                id="payment-amount-input"
                type="text"
                readOnly
                disabled={!selectedDraft}
                aria-label={t('modals.paymentInputAmount')}
                value={formatMoneyInputDisplay(inputVal, currencySettings)}
                className="w-full mt-1 bg-transparent font-sans text-3xl font-semibold text-center tracking-tight tabular-nums text-[var(--pos-text-primary)] focus:outline-none disabled:opacity-40"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 p-3">
              <div className="flex-1 min-w-0">
                <TouchKeyboard
                  kind="currency"
                  value={inputVal}
                  onValueChange={applyInput}
                  disabled={!selectedDraft}
                  showDecimal={currencySettings.minorUnitDigits > 0}
                />
              </div>

              {/* Номиналы купюр: прибавляют к сумме выделенной оплаты */}
              <div className="sm:w-[128px] shrink-0 grid grid-cols-4 sm:grid-cols-2 sm:grid-rows-4 gap-1.5" aria-label={t('modals.paymentDenominations')}>
                {denominations.map((sum) => (
                  <PosButton
                    key={sum}
                    id={`pay-quick-${sum}`}
                    type="button"
                    onClick={() => handleDenomination(sum)}
                    disabled={!selectedDraft}
                    variant="secondary"
                    size="sm"
                    className="h-full px-0 bg-[var(--pos-surface-raised)] font-sans text-xs font-bold text-center hover:bg-[var(--pos-border)] text-[var(--pos-text-secondary)]"
                  >
                    +{sum}
                  </PosButton>
                ))}
              </div>
            </div>

            <div className="px-3 pb-3">
              <PosButton
                id="pay-exact-btn"
                type="button"
                onClick={handleExactSum}
                disabled={!selectedDraft}
                variant="secondary"
                size="sm"
                fullWidth
                className="font-sans text-xs"
              >
                {t('modals.paymentExactAmount')}
              </PosButton>
            </div>
          </fieldset>
        </div>
        </div>
      </div>
    </PosDialog>
  );
};
