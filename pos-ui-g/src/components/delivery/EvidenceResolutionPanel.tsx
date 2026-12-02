import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { ApiError, createApiClient, nextCommandId } from '../../shared/api/client';
import type { EvidenceResolutionRequest, EvidenceResolutionState, ExternalEvidence } from '../../shared/api/externalPaymentSchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton } from '../../shared/ui';

const fieldClass = 'min-h-12 w-full rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)]';

/** Решение связано с показанными фактами и расчётом. Потерянный ответ повторяется
 * с тем же телом/command_id; форма остаётся заблокированной до известного исхода. */
export function EvidenceResolutionPanel({ evidence, onResolved, money, onLock }: {
  evidence: ExternalEvidence; onLock: (locked: boolean) => void; onResolved: () => Promise<void>; money: (amount: number, currency: string) => string;
}) {
  const { authSnapshot } = useAuth();
  const { t } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [state, setState] = useState<EvidenceResolutionState | null>(null);
  const [target, setTarget] = useState(evidence.delivery_order_id ?? '');
  const [action, setAction] = useState<EvidenceResolutionRequest['action']>('apply_payment');
  const [related, setRelated] = useState<string[]>([]);
  const [document, setDocument] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState<{ id: string; body: EvidenceResolutionRequest } | null>(null);
  useEffect(() => { onLock(busy || !!pending); return () => onLock(false); }, [busy, pending, onLock]);
  useEffect(() => {
    let active = true;
    void api.getEvidenceResolution(evidence.id, evidence.delivery_order_id ?? '').then((value) => { if (active) setState(value); })
      .catch(() => { if (active) setError('delivery.error'); });
    return () => { active = false; };
  }, [api, evidence.id, evidence.delivery_order_id]);
  const preview = async () => {
    setBusy(true); setState(null); setError(''); setRelated([]);
    try { setState(await api.getEvidenceResolution(evidence.id, target)); }
    catch { setError('delivery.error'); }
    finally { setBusy(false); }
  };
  const resolve = async (request: NonNullable<typeof pending>) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await api.resolveExternalEvidence(evidence.id, request.body, request.id); }
    catch (cause) {
      if (!(cause instanceof ApiError) || cause.status === 0 || cause.status === 408 || cause.status >= 500) setPending(request);
      else { setPending(null); setState(null); }
      setError(cause instanceof ApiError && cause.status === 403 ? 'delivery.denied' : cause instanceof ApiError && cause.status === 409 ? 'delivery.stale' : 'delivery.error');
      setBusy(false); return;
    }
    setPending(null); setDone(true);
    await onResolved();
    setBusy(false);
  };
  const submit = () => {
    if (!state || pending || busy || !document.trim() || !reason.trim() || target !== state.delivery_order_id) return;
    void resolve({ id: nextCommandId('evidence-resolution'), body: { delivery_order_id: state.delivery_order_id,
      expected_state_hash: state.state_hash, action, related_evidence_ids: action === 'apply_payment' ? [] : related,
      document_reference: document, reason } });
  };
  return <section aria-label={t('delivery.resolution.title')} className="space-y-4 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4">
    <h2 className="font-semibold">{t('delivery.resolution.title')} · {evidence.external_transaction_id}</h2>
    <p className="text-sm text-[var(--pos-text-secondary)]">{t('delivery.resolution.help')}</p>
    {error && <p role="alert">{t(error)}</p>}
    {(done || state?.resolution) ? <p role="status">{t('delivery.resolution.completed')}</p> : <>
      {pending && <div role="alert"><p>{t('delivery.finance.unknown')}</p><PosButton disabled={busy} onClick={() => void resolve(pending)}>{t('delivery.finance.verifyOutcome')}</PosButton></div>}
      <fieldset disabled={busy || !!pending} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="block flex-1 text-sm">{t('delivery.resolution.target')}<input className={fieldClass} value={target} readOnly={!!evidence.delivery_order_id} onChange={(event) => { setTarget(event.target.value); setState(null); }} /></label>
        <PosButton variant="secondary" disabled={busy || !!pending || !target} onClick={() => void preview()}>{t('delivery.resolution.preview')}</PosButton>
      </fieldset>
      {state && <form onSubmit={(event) => { event.preventDefault(); submit(); }} className="space-y-3">
        {!busy && !error && <p className="text-sm tabular-nums">{t('delivery.finance.amount')}: {money(state.evidence.amount_minor, state.evidence.currency)} · {t(state.financial ? 'delivery.resolution.accepted' : 'delivery.resolution.unaccepted')}</p>}
        {state.financial && !busy && !error && <p className="text-sm tabular-nums">{t('delivery.finance.remaining')}: {money(state.financial.remaining_minor, state.financial.currency)}</p>}
        <fieldset disabled={busy || !!pending} className="space-y-3">
          <label className="block text-sm">{t('delivery.resolution.action')}<select className={fieldClass} value={action} onChange={(event) => setAction(event.target.value as typeof action)}>
            <option value="apply_payment" disabled={!state.financial}>{t('delivery.resolution.apply_payment')}</option>
            <option value="external_return_completed">{t('delivery.resolution.external_return_completed')}</option>
          </select></label>
          {action === 'external_return_completed' && <div className="space-y-2"><p className="text-sm">{t('delivery.resolution.related')}</p>
            {!state.related.length && <p className="text-sm">{t('delivery.resolution.noRelated')}</p>}
            {state.related.map((fact) => <label key={fact.id} className="flex min-h-12 items-center gap-2 text-sm"><input type="checkbox" checked={related.includes(fact.id)} onChange={(event) => setRelated((items) => event.target.checked ? [...items, fact.id] : items.filter((id) => id !== fact.id))} />{fact.external_transaction_id} · {t(`delivery.finance.factTypes.${fact.fact_type}`)} · {money(fact.amount_minor, fact.currency)}</label>)}
          </div>}
          <label className="block text-sm">{t('delivery.resolution.document')}<input className={fieldClass} required maxLength={200} value={document} onChange={(event) => setDocument(event.target.value)} /></label>
          <label className="block text-sm">{t('delivery.finance.reason')}<textarea className={fieldClass} required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
        </fieldset>
        <PosButton type="submit" disabled={busy || !!pending || !state.delivery_order_id || !state.integration_id || action === 'apply_payment' && !state.financial || action === 'external_return_completed' && !related.length}>{t('delivery.resolution.confirm')}</PosButton>
      </form>}
    </>}
  </section>;
}
