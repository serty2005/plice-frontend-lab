import { EvidenceResolutionPanel } from './EvidenceResolutionPanel';
import { ProviderCommissionPanel } from './ProviderCommissionPanel';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { ApiError, createApiClient, nextCommandId } from '../../shared/api/client';
import type { DeliveryFulfillment } from '../../shared/api/deliverySchemas';
import type { ExternalEvidence, ExternalFinancialState, ExternalPaymentConfirmation, ExternalCompensationConfirmation, FullCompensationRequest } from '../../shared/api/externalPaymentSchemas';
import { intlLocale } from '../../shared/dateTime';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, parseMoneyMajorToMinor } from '../../shared/money';
import { PosBanner, PosButton, PosDialog, PosIconButton } from '../../shared/ui';
import { DeliveryCommissionTable } from './DeliveryCommissionTable';
import { shortNumber } from './deliveryLayoutModel';

const reconciliationCodes = new Set(['evidence_binding_unproven', 'order_binding_mismatch', 'order_not_payable', 'order_has_final_check', 'order_unsupported', 'currency_mismatch', 'amount_exceeds_remaining', 'method_unavailable', 'precheck_conflict', 'menu_item_unavailable', 'original_payment_missing', 'refund_exceeds_payment', 'compensation_started', 'refund_awaiting_resolution']);

type FinancialCommand = { id: string; orderId: string } & (
  { kind: 'payment'; payload: ExternalPaymentConfirmation }
  | { kind: 'externalCompensation'; payload: ExternalCompensationConfirmation }
  | { kind: 'requestCompensation'; payload: FullCompensationRequest }
  | { kind: 'restaurantCompensation'; compensationId: string; reason: string }
);

const fieldClass = 'min-h-12 w-full rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)]';

/** Отдельная история внешнего канала сохраняет pending/reconciliation после
 * завершения доставки. Неизвестный исход повторяется только тем же command_id. */
// layout включает компоновку вкладки «Расчёты» раскладки «Доставка» (макет v3); без неё панель прежняя.
export function ExternalPaymentsPanel({ fulfillments, layout = false }: { fulfillments: DeliveryFulfillment[]; layout?: boolean }) {
  const { authSnapshot, currentOperator } = useAuth();
  const { currencySettings } = useReference();
  const { t, locale } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [evidence, setEvidence] = useState<ExternalEvidence[]>([]);
  // Ошибка отдельного финансового GET не скрывает успешно перечитанные факты.
  const [evidenceReadError, setEvidenceReadError] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [resolutionLocked, setResolutionLocked] = useState(false);
  const [resolving, setResolving] = useState<ExternalEvidence | null>(null);
  const [financial, setFinancial] = useState<ExternalFinancialState | null>(null);
  const [financialLoading, setFinancialLoading] = useState(false);
  const [financialReadError, setFinancialReadError] = useState(false);
  const [provider, setProvider] = useState('');
  const [merchant, setMerchant] = useState('');
  const [transaction, setTransaction] = useState('');
  const [factType, setFactType] = useState<'payment' | 'refund' | 'void'>('payment');
  const [originalTransaction, setOriginalTransaction] = useState('');
  const [compensationReason, setCompensationReason] = useState('');
  const [compensationType, setCompensationType] = useState<'refund' | 'cancellation'>('refund');
  const [method, setMethod] = useState('card');
  const [methods, setMethods] = useState<Awaited<ReturnType<typeof api.getPaymentMethods>>>([]);
  const [amount, setAmount] = useState('');
  const [occurred, setOccurred] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<FinancialCommand | null>(null);
  const canConfirm = canUsePermission(currentOperator?.permissions ?? [], 'pos.payments.external.confirm');
  const canRefund = canUsePermission(currentOperator?.permissions ?? [], 'pos.payment.refund');
  const canCancel = canUsePermission(currentOperator?.permissions ?? [], 'pos.precheck.cancel');
  const compensation = financial?.compensation;
  const money = (value: number, currency: string) => currencySettings.code === currency
    ? formatMoneyMinor(value, currencySettings) : t('delivery.finance.foreignMinor', { amount: value, currency });
  const errorKey = (cause: unknown) => cause instanceof ApiError && cause.status === 403 ? 'delivery.denied'
    : cause instanceof ApiError && cause.status === 409 ? 'delivery.stale' : 'delivery.error';
  const choices = new Map(fulfillments.filter((item) => item.origin === 'system' && item.delivery_order_id)
    .map((item) => [item.delivery_order_id!, item.recipient.display_name]));
  for (const item of evidence) {
    if (item.delivery_order_id && !choices.has(item.delivery_order_id)) choices.set(item.delivery_order_id, `${item.provider_id} · ${item.external_transaction_id}`);
  }
  const reload = useCallback(async () => {
    setLoading(true);
    try { setEvidence(await api.listExternalEvidence()); setEvidenceReadError(false); setError(''); }
    catch { setEvidenceReadError(true); setError('delivery.error'); }
    finally { setLoading(false); }
  }, [api]);
  useEffect(() => { void reload(); void api.getPaymentMethods().then(setMethods).catch(() => setMethods([])); }, [api, reload]);
  useEffect(() => {
    let active = true;
    setFinancial(null);
    setFinancialLoading(Boolean(orderId));
    setFinancialReadError(false);
    if (orderId) void api.getExternalFinancialState(orderId).then((value) => { if (active) { setFinancial(value); setFinancialLoading(false); } })
      .catch(() => { if (active) { setFinancialReadError(true); setFinancialLoading(false); setError('delivery.finance.orderUnavailable'); } });
    return () => { active = false; };
  }, [api, orderId]);

  const confirm = async (request: NonNullable<typeof pending>) => {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (request.kind === 'payment' || request.kind === 'externalCompensation') {
        const result = request.kind === 'payment' ? await api.confirmExternalPayment(request.orderId, request.payload, request.id)
          : await api.confirmExternalCompensation(request.orderId, request.payload, request.id);
        setMessage(result.evidence.application_state === 'applied' ? (request.kind === 'payment' ? 'delivery.finance.applied' : 'delivery.finance.refundApplied') : 'delivery.finance.needsReview');
      } else {
        const result = request.kind === 'requestCompensation' ? await api.requestFullCompensation(request.orderId, request.payload, request.id)
          : await api.confirmRestaurantCompensation(request.compensationId, request.reason, request.id);
        setMessage(result.state === 'completed' ? 'delivery.finance.compensationCompleted' : 'delivery.finance.compensationPending');
        setCompensationReason('');
      }
      setPending(null);
      setTransaction(''); setOriginalTransaction(''); setAmount(''); setOccurred(''); setReason('');
    } catch (cause) {
      // При потере ответа тело блокируется; ручная проверка использует тот же
      // receipt key, поэтому неизвестный исход не превращается во второй debit.
      if (!(cause instanceof ApiError) || cause.status === 0 || cause.status === 408 || cause.status >= 500) setPending(request);
      else { setPending(null); setFinancial(null); }
      setError(errorKey(cause));
      setBusy(false);
      return;
    }
    // Полученное подтверждение остаётся известным даже при сбое следующего GET.
    setFinancialLoading(true);
    await reload();
    try { setFinancial(await api.getExternalFinancialState(request.orderId)); }
    catch { setFinancial(null); setFinancialReadError(true); setError('delivery.finance.orderUnavailable'); }
    setFinancialLoading(false);
    setBusy(false);
  };
  const submit = () => {
    if (!financial || financialLoading || financialReadError || loading || !currencySettings.code || pending || busy || (factType === 'payment' && compensation)) return;
    const minor = parseMoneyMajorToMinor(amount, currencySettings);
    const date = new Date(occurred);
    if (!Number.isSafeInteger(minor) || minor <= 0 || Number.isNaN(date.getTime()) || !provider.trim() || !merchant.trim() || !transaction.trim() || !reason.trim() || (factType !== 'payment' && !originalTransaction.trim())) {
      setError('delivery.finance.required'); return;
    }
    const payload: ExternalPaymentConfirmation = {
      expected_order_hash: financial.order_hash, provider_id: provider, merchant_account_id: merchant,
      external_transaction_id: transaction, method_code: method, amount_minor: minor, currency: financial.currency,
      occurred_at: date.toISOString(), reason,
    };
    const base = { id: nextCommandId('external-fact'), orderId };
    void confirm(factType === 'payment' ? { ...base, kind: 'payment', payload }
      : { ...base, kind: 'externalCompensation', payload: { ...payload, fact_type: factType, original_transaction_id: originalTransaction } });
  };
  const submitCompensation = () => {
    if (!financial || financialLoading || financialReadError || loading || busy || pending || !compensationReason.trim()) return;
    const base = { id: nextCommandId('full-compensation'), orderId };
    void confirm(compensation
      ? { ...base, kind: 'restaurantCompensation', compensationId: compensation.id, reason: compensationReason }
      : { ...base, kind: 'requestCompensation', payload: { expected_order_hash: financial.order_hash, operation_type: compensationType, reason: compensationReason } });
  };
  const refresh = async () => {
    setFinancialLoading(Boolean(orderId));
    await reload();
    if (orderId && !pending) {
      try { setFinancial(await api.getExternalFinancialState(orderId)); setFinancialReadError(false); }
      catch { setFinancialReadError(true); setError('delivery.finance.orderUnavailable'); }
    }
    setFinancialLoading(false);
  };
  const financialVisible = financial && !financialLoading && !financialReadError && !loading && !busy && !error;

  // Исход последней команды и формы по выбранному заказу общие для обеих компоновок.
  const outcome = <>
    {error && <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t(error)}</p>}
    {message && <p role="status" className="text-sm">{t(message)}</p>}
    {pending && <div role="alert" className="space-y-2 border border-[var(--pos-status-warning)] p-3">
      <p>{t('delivery.finance.unknown')}</p>
      <PosButton onClick={() => void confirm(pending)} disabled={busy}>{t('delivery.finance.verifyOutcome')}</PosButton>
    </div>}
  </>;
  const orderForms = <>
    <label className="block max-w-xl space-y-1 text-sm">{t('delivery.finance.order')}
      <select className={fieldClass} value={orderId} disabled={busy || !!pending} onChange={(event) => { setOrderId(event.target.value); setError(''); setMessage(''); }}>
        <option value="">{t('delivery.finance.selectOrder')}</option>
        {[...choices].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    {financialVisible && financial && <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm tabular-nums">
      {(['total', 'paid', 'remaining'] as const).map((key) => <div key={key}><dt className="text-[var(--pos-text-muted)]">{t(`delivery.finance.${key}`)}</dt><dd className="font-semibold">{money(financial[`${key}_minor`], financial.currency)}</dd></div>)}
    </dl>}
    {financial && <div hidden={!financialVisible}><ProviderCommissionPanel key={orderId} orderId={orderId} /></div>}
    {financial && (compensation || financial.paid_minor > 0 && (canRefund || canCancel)) && <section className="space-y-3 border border-[var(--pos-border)] p-3">
      <h2 className="font-semibold">{t('delivery.finance.compensationTitle')}</h2>
      <p role="status" className="text-sm">{t(compensation?.state === 'completed' ? 'delivery.finance.compensationCompleted' : 'delivery.finance.compensationHelp')}</p>
      {compensation && financialVisible && <>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm tabular-nums">
          {(['amount', 'confirmed', 'restaurant_remaining', 'external_remaining'] as const).map((key) => <div key={key}><dt className="text-[var(--pos-text-muted)]">{t(`delivery.finance.compensationTotals.${key}`)}</dt><dd className="font-semibold">{money(compensation[`${key}_minor`], compensation.currency)}</dd></div>)}
        </dl>
        {compensation.external_remaining_minor > 0 && <p className="text-sm text-[var(--pos-status-warning)]">{t('delivery.finance.providerWaiting')}</p>}
      </>}
      {(!compensation || compensation.state === 'pending' && compensation.restaurant_remaining_minor > 0) && <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); submitCompensation(); }}>
        <fieldset disabled={busy || !!pending || loading || financialLoading || financialReadError} className="space-y-3">
          {!compensation && <label className="block max-w-sm space-y-1 text-sm">{t('delivery.finance.compensationOperation')}
            <select className={fieldClass} value={compensationType} onChange={(event) => setCompensationType(event.target.value as 'refund' | 'cancellation')}>
              <option value="refund" disabled={!canRefund}>{t('delivery.finance.factTypes.refund')}</option>
              <option value="cancellation" disabled={!canCancel}>{t('delivery.finance.factTypes.void')}</option>
            </select>
          </label>}
          <label className="block space-y-1 text-sm">{t('delivery.finance.compensationReason')}<textarea className={fieldClass} required maxLength={1000} value={compensationReason} onChange={(event) => setCompensationReason(event.target.value)} /></label>
        </fieldset>
        <PosButton type="submit" disabled={busy || !!pending || loading || financialLoading || financialReadError || !((compensation?.operation_type ?? compensationType) === 'refund' ? canRefund : canCancel)}>{t(compensation ? 'delivery.finance.confirmRestaurant' : 'delivery.finance.requestCompensation')}</PosButton>
      </form>}
    </section>}
    {canConfirm && financial && <form onSubmit={(event) => { event.preventDefault(); submit(); }} className="space-y-3 border border-[var(--pos-border)] p-3">
      <h2 className="font-semibold">{t('delivery.finance.confirmTitle')}</h2>
      <fieldset disabled={busy || !!pending || loading || financialLoading || financialReadError} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 text-sm">{t('delivery.finance.factType')}<select className={fieldClass} value={factType} onChange={(event) => setFactType(event.target.value as typeof factType)}>
          {(['payment', 'refund', 'void'] as const).map((kind) => <option key={kind} value={kind} disabled={kind === 'payment' && !!compensation}>{t(`delivery.finance.factTypes.${kind}`)}</option>)}
        </select></label>
        {factType !== 'payment' && <label className="space-y-1 text-sm">{t('delivery.finance.originalTransaction')}<input className={fieldClass} required maxLength={200} value={originalTransaction} onChange={(event) => setOriginalTransaction(event.target.value)} /></label>}

        {[
          { key: 'provider', value: provider, set: setProvider }, { key: 'merchant', value: merchant, set: setMerchant }, { key: 'transaction', value: transaction, set: setTransaction },
        ].map(({ key, value, set }) => <label key={key} className="space-y-1 text-sm">{t(`delivery.finance.${key}`)}
          <input className={fieldClass} required maxLength={200} value={value} onChange={(event) => set(event.target.value)} />
        </label>)}
        <label className="space-y-1 text-sm">{t('delivery.finance.amount')} ({financial.currency})<input className={fieldClass} required inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <label className="space-y-1 text-sm">{t('delivery.finance.method')}<select className={fieldClass} value={method} onChange={(event) => setMethod(event.target.value)}>
          {['cash', 'card', 'other'].map((code) => <option key={code} value={code}>{t(`delivery.finance.methods.${code}`)}</option>)}
          {methods.filter((item) => !['cash', 'card', 'other'].includes(item.code) && item.enabled).map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select></label>
        <label className="space-y-1 text-sm">{t('delivery.finance.occurred')}<input className={fieldClass} required type="datetime-local" value={occurred} onChange={(event) => setOccurred(event.target.value)} /></label>
        <label className="space-y-1 text-sm sm:col-span-2 lg:col-span-3">{t('delivery.finance.reason')}<textarea className={fieldClass} required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      </fieldset>
      <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.finance.confirmHelp')}</p>
      <PosButton type="submit" disabled={busy || !!pending || loading || financialLoading || financialReadError || !currencySettings.code || currencySettings.code !== financial.currency || (factType === 'payment' && !!compensation)}>{t('delivery.finance.confirm')}</PosButton>
    </form>}
    {!canConfirm && <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.finance.permission')}</p>}
  </>;

  if (layout) return <DeliveryFinanceLayout {...{ evidence, evidenceReadError, loading, busy, pending, canConfirm, resolutionLocked, setResolutionLocked, resolving, setResolving, methods, fulfillments, money, outcome, orderForms, refresh, reload }}
    onOrderDialogClosed={() => { setOrderId(''); setError(''); setMessage(''); }} />;

  return <div className="min-h-0 flex-1 overflow-y-auto space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <p className="max-w-3xl text-sm text-[var(--pos-text-secondary)]">{t('delivery.finance.help')}</p>
      <PosButton variant="secondary" onClick={() => void refresh()} disabled={busy || loading}>{t('common.refresh')}</PosButton>
    </div>
    {outcome}
    {orderForms}
    {canConfirm && resolving && <EvidenceResolutionPanel key={resolving.id} evidence={resolving} onResolved={reload} money={money} onLock={setResolutionLocked} />}
    <section className="space-y-3" aria-label={t('delivery.finance.history')}>
      <h2 className="text-base font-semibold">{t('delivery.finance.history')}</h2>
      {loading ? <p role="status" className="p-4 text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p> : !evidenceReadError && (evidence.length ? <div className="grid gap-3 xl:grid-cols-2">{evidence.map(item => <article key={item.id} className="min-w-0 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 space-y-3">
        <div className="flex flex-wrap justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold break-words">{item.provider_id}</h3><p className="text-xs break-all text-[var(--pos-text-muted)]">{item.external_transaction_id}</p></div><strong className="tabular-nums">{money(item.amount_minor,item.currency)}</strong></div>
        <dl className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.finance.factType')}</dt><dd>{t(`delivery.finance.factTypes.${item.fact_type}`)}</dd></div>
          <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.finance.method')}</dt><dd>{['cash','card','other'].includes(item.method_code) ? t(`delivery.finance.methods.${item.method_code}`) : methods.find(methodItem => methodItem.code === item.method_code)?.name ?? item.method_code}</dd></div>
          <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.finance.source')}</dt><dd>{t(`delivery.finance.sources.${item.source_kind}`)}</dd></div>
          <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.finance.occurred')}</dt><dd>{new Date(item.occurred_at).toLocaleString(intlLocale(locale))}</dd></div>
        </dl>
        <div className="border-t border-[var(--pos-border)] pt-3 text-sm">
          {item.resolution && `${t('delivery.resolution.originalState')}: `}{t(`delivery.finance.states.${item.application_state}`)}
          {item.resolution && <p className="mt-1 text-xs break-words">{t(`delivery.resolution.${item.resolution.action === 'apply_payment' ? 'applied' : item.resolution.action}`)} · {item.resolution.document_reference}</p>}
          {item.reconciliation_code && <p className="mt-1 text-xs text-[var(--pos-text-muted)]">{t(`delivery.finance.reconciliation.${reconciliationCodes.has(item.reconciliation_code) ? item.reconciliation_code : 'unknown'}`)}</p>}
          {canConfirm && item.fact_type === 'payment' && !item.resolution && ['pending_order','reconciliation_required'].includes(item.application_state) && <PosButton variant="secondary" className="mt-3" disabled={resolutionLocked || busy || !!pending} onClick={() => setResolving(item)}>{t('delivery.resolution.open')}</PosButton>}
        </div>
      </article>)}</div> : <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t('delivery.finance.empty')}</p>)}
    </section>
  </div>;
}

type FinanceLayoutProps = {
  evidence: ExternalEvidence[];
  evidenceReadError: boolean;
  loading: boolean;
  busy: boolean;
  pending: unknown;
  canConfirm: boolean;
  resolutionLocked: boolean;
  setResolutionLocked: (locked: boolean) => void;
  resolving: ExternalEvidence | null;
  setResolving: (item: ExternalEvidence | null) => void;
  methods: Array<{ code: string; name: string }>;
  fulfillments: DeliveryFulfillment[];
  money: (value: number, currency: string) => string;
  outcome: ReactNode;
  orderForms: ReactNode;
  refresh: () => Promise<void>;
  reload: () => Promise<void>;
  onOrderDialogClosed: () => void;
};

const awaitingStates = new Set(['received', 'pending_order', 'reconciliation_required']);

/**
 * Вкладка «Расчёты» по макету v3: плашка об отдельном праве, «Внешние платежи» строками с
 * разбором ожидающих фактов в диалоге, «Внешний платёж» — текущие формы по заказу в диалоге,
 * затем комиссии агрегаторов по заказам. Ожидающие факты стоят первыми и не фильтруются
 * по дате: неразобранный вчерашний факт не должен пропасть с экрана.
 */
function DeliveryFinanceLayout({ evidence, evidenceReadError, loading, busy, pending, canConfirm, resolutionLocked, setResolutionLocked, resolving, setResolving, methods, fulfillments, money, outcome, orderForms, refresh, reload, onOrderDialogClosed }: FinanceLayoutProps) {
  const { t, locale } = useI18n();
  const [orderOpen, setOrderOpen] = useState(false);
  const numbers = new Map(fulfillments.filter((item) => item.delivery_order_id).map((item) => [item.delivery_order_id!, shortNumber(item.number)]));
  const rows = [...evidence].sort((left, right) => Number(awaitingStates.has(right.application_state)) - Number(awaitingStates.has(left.application_state)));
  const closeOrder = () => { if (busy || pending) return; setOrderOpen(false); onOrderDialogClosed(); };
  const methodName = (code: string) => ['cash', 'card', 'other'].includes(code) ? t(`delivery.finance.methods.${code}`) : methods.find((item) => item.code === code)?.name ?? code;
  return <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
    <PosBanner type="info" message={t('delivery.layout.finance.permissionNote')} />
    {!orderOpen && outcome}
    <section id="delivery-finance-payments" aria-labelledby="delivery-finance-payments-title" className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="delivery-finance-payments-title" className="flex-1 text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('delivery.layout.finance.payments')}</h2>
        <PosButton id="delivery-finance-new" size="sm" icon={<Plus size={16} />} disabled={busy} onClick={() => setOrderOpen(true)}>{t('delivery.layout.finance.newPayment')}</PosButton>
        <PosIconButton id="delivery-finance-refresh" icon={<RefreshCw size={18} />} label={t('common.refresh')} disabled={busy || loading} onClick={() => void refresh()} />
      </div>
      {loading ? <p role="status" className="p-4 text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p> : !evidenceReadError && (rows.length === 0
        ? <p className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 text-sm text-[var(--pos-text-muted)]">{t('delivery.finance.empty')}</p>
        : <ul className="m-0 list-none divide-y divide-[var(--pos-border)] overflow-hidden rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-0" aria-label={t('delivery.finance.history')}>
          {rows.map((item) => {
            const resolvable = canConfirm && item.fact_type === 'payment' && !item.resolution && ['pending_order', 'reconciliation_required'].includes(item.application_state);
            const done = item.application_state === 'applied' || !!item.resolution;
            const number = item.delivery_order_id ? numbers.get(item.delivery_order_id) : null;
            return <li key={item.id} data-evidence={item.id} className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
              <span className="w-16 shrink-0 font-bold tabular-nums">{number ?? '—'}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold">{t(`delivery.finance.factTypes.${item.fact_type}`)} · {item.provider_id}</span>
                <span className="block break-words text-xs text-[var(--pos-text-muted)]">
                  {item.resolution ? t(`delivery.resolution.${item.resolution.action === 'apply_payment' ? 'applied' : item.resolution.action}`) : t(`delivery.finance.states.${item.application_state}`)}
                  {item.reconciliation_code && !item.resolution ? ` · ${t(`delivery.finance.reconciliation.${reconciliationCodes.has(item.reconciliation_code) ? item.reconciliation_code : 'unknown'}`)}` : ''}
                </span>
                <span className="block break-all text-xs text-[var(--pos-text-muted)]">{methodName(item.method_code)} · {item.external_transaction_id} · {new Date(item.occurred_at).toLocaleString(intlLocale(locale), { dateStyle: 'short', timeStyle: 'short' })}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <b className="tabular-nums">{money(item.amount_minor, item.currency)}</b>
                {resolvable ? <PosButton data-evidence-resolve={item.id} size="sm" disabled={resolutionLocked || busy || !!pending} onClick={() => setResolving(item)}>{t('delivery.resolution.open')}</PosButton>
                  : done ? <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pos-success-soft)] px-2.5 py-1 text-xs font-bold text-[var(--pos-status-success)]"><CheckCircle2 size={13} aria-hidden="true" />{t('delivery.layout.finance.done')}</span> : null}
              </span>
            </li>;
          })}
        </ul>)}
    </section>
    <DeliveryCommissionTable fulfillments={fulfillments} />
    {orderOpen && <PosDialog isOpen size="wide" title={t('delivery.layout.finance.newPaymentTitle')} onClose={closeOrder} busy={busy}
      footer={<PosButton disabled={busy || !!pending} onClick={closeOrder}>{t('common.close')}</PosButton>}>
      <div className="space-y-4">{outcome}{orderForms}</div>
    </PosDialog>}
    {canConfirm && resolving && <PosDialog isOpen size="wide" title={t('delivery.resolution.title')} busy={resolutionLocked} onClose={() => { if (!resolutionLocked) setResolving(null); }}
      footer={<PosButton disabled={resolutionLocked} onClick={() => setResolving(null)}>{t('common.close')}</PosButton>}>
      <EvidenceResolutionPanel key={resolving.id} evidence={resolving} onResolved={reload} money={money} onLock={setResolutionLocked} />
    </PosDialog>}
  </div>;
}
