import { useEffect, useState, type FormEvent } from 'react';
import { getLicenseRequests, decideLicenseRequest, type LicenseRequest, type LicenseDecisionInput } from './requests';
import { getDeploymentLicense, isLicenseActivated, licenseModuleIDs, type DeploymentLicenseState } from './api';
import { LicenseParameters, licenseParametersToIntent, toLocalLicenseDate, type LicenseParametersValue } from './LicenseParameters';
import { Tabs } from '../../shared/Tabs';
import { formatDate } from '../../shared/format';
import { StatusBadge } from '../../shared/StatusBadge';
import { newIdempotencyKey } from '../../shared/idempotencyKey';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** LicenseRequestsQueue читает все заявки только через global backend authority. */
export function LicenseRequestsQueue({ csrfToken, onOpenDeployment }: { csrfToken: string; onOpenDeployment: (organizationID: string, deploymentID: string) => void }) {
  const { t } = useI18n();
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error' } | { status: 'ready'; requests: LicenseRequest[] }>({ status: 'loading' });
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<LicenseRequest | null>(null);
  useEffect(() => {
    let stale = false;
    setState({ status: 'loading' });
    void getLicenseRequests().then((requests) => !stale && setState({ status: 'ready', requests }), () => !stale && setState({ status: 'error' }));
    return () => { stale = true; };
  }, [refresh]);
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const { locale } = useI18n();
  const requests = state.status === 'ready' ? state.requests : [];
  const visible = requests.filter((request) => tab === 'pending' ? request.status === 'pending' : request.status !== 'pending');
  return <section className="page" aria-labelledby="license-queue-title">
    <header className="page-head"><div><h1 id="license-queue-title">{t('licenseRequests.queue')}</h1><p className="page-lead">{t('licenseQueue.lead')}</p></div><button className="platform-secondary-action" type="button" onClick={() => setRefresh((value) => value + 1)}>{t('implementation.reload')}</button></header>
    <Tabs idPrefix="license-queue" label={t('licenseRequests.queue')} active={tab} onChange={setTab} tabs={[{ id: 'pending', label: t('licenseQueue.pending'), badge: String(requests.filter((request) => request.status === 'pending').length) }, { id: 'history', label: t('licenseQueue.history') }]} />
    {state.status === 'loading' && <p role="status">{t('licenseRequests.loading')}</p>}
    {state.status === 'error' && <p role="alert">{t('licenseRequests.unavailable')}</p>}
    <div className="queue-columns">
      <div role="tabpanel" id={`license-queue-panel-${tab}`} aria-labelledby={`license-queue-tab-${tab}`} className="card queue-list">
        {state.status === 'ready' && visible.length === 0 && <p className="card-empty">{t('licenseRequests.empty')}</p>}
        {state.status === 'ready' && visible.length > 0 && <div className="table-scroll" tabIndex={0} role="region" aria-label={t('licenseRequests.queue')}><table className="data-table"><caption className="visually-hidden">{t('licenseRequests.queue')}</caption>
          <thead><tr><th scope="col">{t('organizations.current')}</th><th scope="col">{t('licenseRequests.request')}</th><th scope="col">{t('license.status')}</th><th scope="col">{t('deployments.actions')}</th></tr></thead>
          <tbody>{visible.map((request) => <tr key={request.request_id} className={selected?.request_id === request.request_id ? 'selected-row' : undefined}>
            <td><strong>{request.organization_name || request.organization_id}</strong><div><button className="link-button" type="button" onClick={() => onOpenDeployment(request.organization_id, request.deployment_id)}>{request.deployment_name || request.deployment_id}</button></div><span className="card-note">{formatDate(locale, request.created_at, true)}</span></td>
            <td>{licenseModuleIDs.filter((id) => request.entitlements[id]).map((id) => t(`licenseModules.${id}`)).join(', ')}</td>
            <td><StatusBadge tone={request.status === 'pending' ? 'warning' : request.status === 'approved' ? 'success' : 'danger'} label={t(`licenseRequestStatuses.${request.status}`)} /></td>
            <td><button className="platform-secondary-action button-sm" type="button" disabled={selected !== null} onClick={() => setSelected(request)}>{t('licenseRequests.review')}</button></td>
          </tr>)}</tbody>
        </table></div>}
      </div>
      {selected ? <LicenseRequestDecision key={selected.request_id} request={selected} csrfToken={csrfToken} onClose={() => setSelected(null)} onDecided={() => { setSelected(null); setTab('history'); setRefresh((value) => value + 1); }} /> : <aside className="card queue-placeholder"><h2>{t('licenseQueue.selectTitle')}</h2><p className="card-note">{t('licenseQueue.selectHint')}</p></aside>}
    </div>
  </section>;
}

function LicenseRequestDecision({ request, csrfToken, onClose, onDecided }: { request: LicenseRequest; csrfToken: string; onClose: () => void; onDecided: () => void }) {
  const { locale, t } = useI18n();
  const [snapshot, setSnapshot] = useState<DeploymentLicenseState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [parameters, setParameters] = useState<LicenseParametersValue>({ modules: Object.keys(request.entitlements).filter((id) => request.entitlements[id]), issuedAt: toLocalLicenseDate(request.issued_at), expiresAt: toLocalLicenseDate(request.expires_at) });
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState<LicenseDecisionInput | null>(null);
  const [mutation, setMutation] = useState<'idle' | 'submitting' | 'unknown' | 'conflict'>('idle');
  useEffect(() => {
    let stale = false;
    void getDeploymentLicense(request.organization_id, request.deployment_id).then((value) => !stale && setSnapshot(value), () => !stale && setLoadError(true));
    return () => { stale = true; };
  }, [request.organization_id, request.deployment_id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation === 'submitting' || mutation === 'conflict') return;
    const intent = licenseParametersToIntent(parameters);
    if (!pending && (reason.trim().length < 3 || decision === 'approved' && !intent)) return;
    const input: LicenseDecisionInput = pending || { decision, reason, expected_version: request.version, idempotency_key: newIdempotencyKey(), ...(decision === 'approved' ? intent! : {}) };
    setPending(input); setMutation('submitting');
    try { await decideLicenseRequest(request.request_id, input, csrfToken); onDecided(); }
    catch (error) { setMutation(error instanceof Error && error.message === 'LICENSE_REQUEST_REJECTED' ? 'conflict' : 'unknown'); }
  };

  return <section className="card license-request-review" aria-labelledby="license-review-title">
    <h3 id="license-review-title">{request.deployment_name || t('licenseRequests.review')}</h3>
    <p className="card-note">{formatDate(locale, request.created_at, true)}</p>
    <p>{request.issued_at && request.expires_at ? `${t('licenseRequests.request')}: ${request.issued_at} — ${request.expires_at}` : t('licenseRequests.periodNotSpecified')}</p>
    <p>{Object.keys(request.entitlements).filter((id) => request.entitlements[id]).map((id) => t(`licenseModules.${id}`)).join(', ')}</p>
    {request.comment && <p>{request.comment}</p>}
    {loadError ? <p role="alert">{t('license.unavailable')}</p> : snapshot === null ? <p role="status">{t('license.loading')}</p> : snapshot.configured ? <>
      <p>{t('license.desiredVersion')}: {snapshot.desired_version}; {t('license.observedVersion')}: {snapshot.observed_version}; {t('license.observedStatus')}: {snapshot.observed_status === 'active' || snapshot.observed_status === 'revoked' ? t(`license.${snapshot.observed_status}`) : '—'}</p>
      <p>{snapshot.desired.issued_at} — {snapshot.desired.expires_at}</p>
      <p>{Object.keys(snapshot.desired.entitlements).filter((id) => snapshot.desired.entitlements[id]).map((id) => t(`licenseModules.${id}`)).join(', ')}</p>
    </> : <p>{t('license.unconfigured')}</p>}
    {snapshot && <section aria-labelledby="license-queue-changes"><h4 id="license-queue-changes">{t('customerLicenses.changes')}</h4><div className="table-scroll" tabIndex={0} role="region" aria-label={t('customerLicenses.changes')}><table className="data-table"><caption className="visually-hidden">{t('customerLicenses.changes')}</caption><thead><tr><th scope="col">{t('license.modules')}</th><th scope="col">{t('licenseQueue.current')}</th><th scope="col">{t('licenseRequests.request')}</th></tr></thead><tbody>{licenseModuleIDs.map((id) => <tr key={id}><th scope="row">{t(`licenseModules.${id}`)}</th><td>{t(snapshot.configured && snapshot.desired.entitlements[id] ? 'licenseQueue.enabled' : 'licenseQueue.disabled')}</td><td>{t(request.entitlements[id] ? 'licenseQueue.enabled' : 'licenseQueue.disabled')}</td></tr>)}</tbody></table></div></section>}
    {request.status === 'approved' && <p>{t(isLicenseActivated(snapshot, request.license_version ?? 0) ? 'licenseRequests.activated' : 'licenseRequests.activationPending')}</p>}
    {request.decision_reason && <p>{t('licenseRequests.reason')}: {request.decision_reason}</p>}
    {request.approved_entitlements && <p>{t('licenseRequests.approvedParameters')}: {Object.keys(request.approved_entitlements).filter((id) => request.approved_entitlements![id]).map((id) => t(`licenseModules.${id}`)).join(', ')} · {request.approved_issued_at} — {request.approved_expires_at}</p>}
    {request.status === 'pending' && mutation !== 'conflict' && <form className="implementation-wizard" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={pending !== null || mutation === 'submitting'}><legend>{t('licenseRequests.decision')}</legend>
        <label><span>{t('licenseRequests.decision')}</span><select value={decision} onChange={(event) => setDecision(event.target.value as 'approved' | 'rejected')}><option value="approved">{t('licenseRequests.approve')}</option><option value="rejected">{t('licenseRequests.reject')}</option></select></label>
        <label><span>{t('licenseRequests.reason')}</span><textarea required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      </fieldset>
      {decision === 'approved' && <LicenseParameters value={parameters} onChange={setParameters} disabled={pending !== null || mutation === 'submitting'} />}
      <button className="platform-primary-action" disabled={mutation === 'submitting' || snapshot === null || loadError}>{t(pending ? 'licenseRequests.retry' : 'licenseRequests.confirmDecision')}</button>
    </form>}
    {mutation === 'unknown' && <p role="alert">{t('licenseRequests.unknownOutcome')}</p>}
    {mutation === 'conflict' && <p role="alert">{t('licenseRequests.conflict')}</p>}
    {mutation !== 'unknown' && <button className="platform-secondary-action" type="button" disabled={mutation === 'submitting'} onClick={mutation === 'conflict' ? onDecided : onClose}>{t('operationActions.cancel')}</button>}
  </section>;
}
