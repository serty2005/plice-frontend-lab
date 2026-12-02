import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { ApiError, createApiClient, nextCommandId } from '../../shared/api/client';
import type { ProviderCommissionConfirmation, ProviderCommissionState } from '../../shared/api/providerCommissionSchemas';
import { intlLocale } from '../../shared/dateTime';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, parseMoneyMajorToMinor } from '../../shared/money';
import { PosButton } from '../../shared/ui';

const fieldClass = 'min-h-12 w-full rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 text-sm';

/** Документ подтверждается явно; неизвестный исход повторяется тем же receipt. */
export function ProviderCommissionPanel({ orderId }: { orderId: string }) {
  const { authSnapshot, currentOperator } = useAuth();
  const { currencySettings } = useReference();
  const { t, locale } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [state, setState] = useState<ProviderCommissionState | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ id: string; payload: ProviderCommissionConfirmation } | null>(null);
  const [fields, setFields] = useState({ provider: '', merchant: '', document: '', amount: '', occurred: '', reason: '' });
  const canConfirm = canUsePermission(currentOperator?.permissions ?? [], 'pos.payments.external.confirm');
  useEffect(() => {
    let active = true;
    setState(null); setLoading(true); setUnavailable(false); setError('');
    api.getProviderCommission(orderId).then(value => { if (active) setState(value); }).catch(cause => {
      if (!active) return;
      if (cause instanceof ApiError && cause.status === 404) setUnavailable(true); else setError('delivery.error');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api, orderId, refresh]);
  const money = (amount: number) => state?.currency === currencySettings.code ? formatMoneyMinor(amount, currencySettings)
    : t('delivery.finance.foreignMinor', { amount, currency: state?.currency ?? '' });
  const confirm = async (command: NonNullable<typeof pending>) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await api.confirmProviderCommission(orderId, command.payload, command.id);
      setPending(null); setRefresh(v => v + 1);
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status === 0 || cause.status === 408 || cause.status >= 500) setPending(command);
      else { setPending(null); setState(null); }
      setError(cause instanceof ApiError && cause.status === 403 ? 'delivery.denied' : cause instanceof ApiError && cause.status === 409 ? 'delivery.stale' : 'delivery.error');
    } finally { setBusy(false); }
  };
  const submit = () => {
    if (!state || pending || busy) return;
    const amount = parseMoneyMajorToMinor(fields.amount, currencySettings);
    const date = new Date(fields.occurred);
    if (!fields.amount.trim() || !Number.isSafeInteger(amount) || amount < 0 || Number.isNaN(date.getTime()) || !fields.provider.trim() || !fields.merchant.trim() || !fields.document.trim() || !fields.reason.trim()) {
      setError('delivery.finance.required'); return;
    }
    void confirm({ id: nextCommandId('provider-commission'), payload: {
      expected_state_hash: state.state_hash, amount_minor: amount, currency: state.currency, provider_id: fields.provider,
      merchant_account_id: fields.merchant, document_reference: fields.document, confirmed_at: date.toISOString(), reason: fields.reason,
    } });
  };
  return <section className="space-y-4 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4" aria-label={t('delivery.commission.title')}>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{t('delivery.commission.title')}</h2><PosButton variant="secondary" disabled={loading || busy || !!pending} onClick={() => setRefresh(v => v + 1)}>{t('delivery.commission.refresh')}</PosButton></div>
    <p className="text-sm text-[var(--pos-text-secondary)]">{t('delivery.commission.help')}</p>
    {error && <p role="alert">{t(error)}</p>}
    {loading ? <p role="status">{t('reports.settlements.loading')}</p> : unavailable ? <p className="text-sm">{t('delivery.commission.unavailable')}</p> : state && <>
      {!busy && !error && <dl className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4 text-sm tabular-nums">{(['guest_total_minor', 'estimated_provider_commission_minor', 'provider_commission_minor', 'net_after_extraction_minor'] as const).map(key => <div key={key}><dt className="text-[var(--pos-text-muted)]">{t(`delivery.commission.${key}`)}</dt><dd className="font-semibold">{money(state[key])}</dd></div>)}</dl>}
      {state.confirmation && <p role="status" className="text-sm">{t('delivery.commission.confirmed')}: {state.confirmation.provider_id} · {state.confirmation.document_reference} · <time dateTime={state.confirmation.confirmed_at}>{new Date(state.confirmation.confirmed_at).toLocaleString(intlLocale(locale))}</time></p>}
      {canConfirm && !state.confirmation && <form className="space-y-3" onSubmit={event => { event.preventDefault(); submit(); }}>
        <fieldset disabled={busy || !!pending} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(['provider', 'merchant', 'document', 'amount', 'occurred', 'reason'] as const).map(key => <label key={key} className="space-y-1 text-sm">{t(`delivery.commission.${key}`)}{key === 'amount' ? ` (${state.currency})` : ''}
            <input className={fieldClass} required maxLength={key === 'reason' ? 1000 : 200} type={key === 'occurred' ? 'datetime-local' : 'text'} inputMode={key === 'amount' ? 'decimal' : undefined} value={fields[key]} onChange={event => setFields(v => ({ ...v, [key]: event.target.value }))} />
          </label>)}
        </fieldset>
        <PosButton type="submit" disabled={busy || !!pending || state.currency !== currencySettings.code}>{t('delivery.commission.confirm')}</PosButton>
      </form>}
    </>}
    {pending && <div role="alert" className="space-y-2"><p>{t('delivery.finance.unknown')}</p><PosButton disabled={busy} onClick={() => void confirm(pending)}>{t('delivery.finance.verifyOutcome')}</PosButton></div>}
  </section>;
}
