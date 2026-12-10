import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getDeploymentLicense, isLicenseActivated, licenseModuleIDs, type DeploymentLicenseState } from './api';
import { createLicenseRequest, getLicenseRequests, type LicenseRequest, type LicenseRequestInput } from './requests';
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { newIdempotencyKey } from '../../shared/idempotencyKey';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** DeploymentLicenseRequests редактирует модули через заявку; решение и подтверждённая активация остаются серверными. */
export function DeploymentLicenseRequests({ organizationID, deploymentID, deploymentName, csrfToken, canRequest, onChanged, onLockChange }: { organizationID: string; deploymentID: string; deploymentName?: string; csrfToken: string; canRequest: boolean; onChanged: () => void; onLockChange?: (locked: boolean) => void }) {
  const { locale, t } = useI18n();
  const [requests, setRequests] = useState<LicenseRequest[] | null>(null);
  const [snapshot, setSnapshot] = useState<DeploymentLicenseState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [modules, setModules] = useState<string[]>([]);
  const initialized = useRef(false);
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState<LicenseRequestInput | null>(null);
  const [mutation, setMutation] = useState<'idle' | 'submitting' | 'unknown' | 'rejected' | 'accepted'>('idle');

  useEffect(() => {
    let stale = false;
    setRequests(null); setSnapshot(null); setLoadError(false);
    void Promise.all([getLicenseRequests(organizationID, deploymentID), getDeploymentLicense(organizationID, deploymentID)]).then(([rows, license]) => {
      if (stale) return;
      setRequests(rows); setSnapshot(license);
      if (!initialized.current) {
        const initial = rows.find((row) => row.status === 'pending') ?? (license.configured ? license.desired : null);
        setModules(initial ? licenseModuleIDs.filter((id) => initial.entitlements[id]) : []);
        initialized.current = true;
      }
    }, () => !stale && setLoadError(true));
    return () => { stale = true; };
  }, [organizationID, deploymentID, refresh]);

  const pendingRequest = requests?.find((request) => request.status === 'pending');
  const locked = pending !== null || mutation === 'submitting';
  const editable = canRequest && (!pendingRequest || pending !== null);
  const baseline = snapshot?.configured ? snapshot.desired.entitlements : {};
  const changes = licenseModuleIDs.filter((id) => !!baseline[id] !== modules.includes(id));
  const activated = snapshot?.configured === true && isLicenseActivated(snapshot, snapshot.desired_version);
  const expired = snapshot?.configured && Date.parse(snapshot.desired.expires_at) <= Date.now();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRequest || mutation === 'submitting' || !editable) return;
    if (!pending && (modules.length === 0 || changes.length === 0)) return;
    const input = pending ?? { entitlements: Object.fromEntries(licenseModuleIDs.map((id) => [id, modules.includes(id)])), comment, idempotency_key: newIdempotencyKey() };
    setPending(input); setMutation('submitting'); onLockChange?.(true);
    try {
      await createLicenseRequest(organizationID, deploymentID, input, csrfToken);
      setPending(null); setMutation('accepted'); onLockChange?.(false); initialized.current = false;
      setRefresh((value) => value + 1); onChanged();
    } catch (error) {
      if (error instanceof Error && error.message === 'LICENSE_REQUEST_REJECTED') {
        setPending(null); setMutation('rejected'); onLockChange?.(false); setRefresh((value) => value + 1);
      } else setMutation('unknown');
    }
  };

  return <section className="license-requests license-editor" aria-labelledby="license-requests-title">
    {loadError ? <p className="form-alert" role="alert">{t('licenseRequests.unavailable')}</p> : requests === null ? <p role="status">{t('licenseRequests.loading')}</p> : <>
      {mutation === 'accepted' && <p className="license-result" role="status">{t('customerLicenses.sent')}</p>}
      {!canRequest && <p className="license-readonly" role="note">{t('customerLicenses.readOnly')}</p>}
      {pendingRequest && !pending && <p className="license-readonly" role="status">{t('customerLicenses.pending')}</p>}
      <form className="license-edit-layout" onSubmit={(event) => void submit(event)}>
        <section className="card" aria-labelledby="license-modules-title">
          <div className="card-head"><div><h2 id="license-modules-title">{t('customerLicenses.modulesTitle', { server: deploymentName ?? t('nav.deploymentDetail') })}</h2><p className="card-note">{t('customerLicenses.modulesHint')}</p></div></div>
          <fieldset className="license-module-rows" disabled={!editable || locked}>
            <legend className="visually-hidden">{t('license.modules')}</legend>
            {licenseModuleIDs.map((id) => {
              const checked = modules.includes(id);
              const changed = editable && changes.includes(id);
              const requested = pendingRequest && !!pendingRequest.entitlements[id] !== !!baseline[id];
              const label = changed ? 'customerLicenses.unsent' : requested ? 'customerLicenses.requested' : baseline[id] ? expired ? 'customerLicenses.expired' : activated ? 'customerLicenses.enabled' : 'customerLicenses.activating' : 'customerLicenses.disabled';
              return <label className="license-module-row" key={id}><input type="checkbox" aria-label={t('licenseModules.' + id)} checked={checked} onChange={(event) => setModules((value) => event.target.checked ? [...value, id] : value.filter((module) => module !== id))} /><span className="license-module-name"><strong>{t('licenseModules.' + id)}</strong><span>{t('customerLicenses.moduleDescriptions.' + id)}</span></span><StatusBadge tone={changed || requested ? 'info' : baseline[id] && activated && !expired ? 'success' : 'neutral'} label={t(label)} /></label>;
            })}
          </fieldset>
        </section>
        <aside className="license-edit-summary">
          <section className="card license-change-card" aria-labelledby="license-changes-title">
            <h2 id="license-changes-title">{t('customerLicenses.changes')}</h2>
            {changes.length === 0 ? <p className="card-note">{t('customerLicenses.noChanges')}</p> : <ul className="license-change-list">{changes.map((id) => <li key={id}><strong>{t(modules.includes(id) ? 'customerLicenses.add' : 'customerLicenses.remove', { module: t('licenseModules.' + id) })}</strong><span>{t(modules.includes(id) ? 'customerLicenses.addHint' : 'customerLicenses.removeHint')}</span></li>)}</ul>}
            {editable && <>
              <p className="card-note">{t('licenseRequests.periodChosenBySupport')}</p>
              <fieldset className="license-period-fields" disabled={locked}><legend className="visually-hidden">{t('licenseRequests.request')}</legend>
                <label className="field"><span className="field-label">{t('licenseRequests.comment')}</span><textarea className="input" value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} /></label>
              </fieldset>
              <button className="platform-primary-action" disabled={mutation === 'submitting' || !pending && (modules.length === 0 || changes.length === 0)}>{t(pending ? 'licenseRequests.retry' : 'licenseRequests.submit')}</button>
            </>}
            <p className="card-note">{t('customerLicenses.supportHint')}</p>
          </section>
          {mutation === 'unknown' && <p className="form-alert" role="alert">{t('licenseRequests.unknownOutcome')}</p>}
          {mutation === 'rejected' && <p className="form-alert" role="alert">{t('licenseRequests.conflict')}</p>}
        </aside>
      </form>
      <section className="card license-history" aria-label={t('licenseRequests.title')}>
        <div className="card-head"><h3 id="license-requests-title" tabIndex={-1}>{t('licenseRequests.title')}</h3><button type="button" className="platform-secondary-action button-sm" disabled={locked} onClick={() => setRefresh((value) => value + 1)}>{t('implementation.reload')}</button></div>
        {requests.length === 0 && <p className="card-empty">{t('licenseRequests.empty')}</p>}
        {requests.map((request) => <article className="license-request-item" key={request.request_id}>
          <div className="license-history-head"><span>{formatDate(locale, request.created_at, true)}</span><StatusBadge tone={request.status === 'rejected' ? 'danger' : request.status === 'approved' ? 'success' : 'warning'} label={t('licenseRequestStatuses.' + request.status)} /></div>
          <p>{Object.keys(request.entitlements).filter((id) => request.entitlements[id]).map((id) => t('licenseModules.' + id)).join(', ')}</p>
          <p>{request.issued_at && request.expires_at ? `${formatDate(locale, request.issued_at)} — ${formatDate(locale, request.expires_at)}` : t('licenseRequests.periodNotSpecified')}</p>
          {request.comment && <p>{request.comment}</p>}
          {request.decision_reason && <p>{t('licenseRequests.reason')}: {request.decision_reason}</p>}
          {request.approved_entitlements && <p>{t('licenseRequests.approvedParameters')}: {Object.keys(request.approved_entitlements).filter((id) => request.approved_entitlements![id]).map((id) => t('licenseModules.' + id)).join(', ')} · {formatDate(locale, request.approved_issued_at!)} — {formatDate(locale, request.approved_expires_at!)}</p>}
          {request.status === 'approved' && <p role="status">{t(isLicenseActivated(snapshot, request.license_version ?? 0) ? 'licenseRequests.activated' : 'licenseRequests.activationPending')}</p>}
        </article>)}
      </section>
    </>}
  </section>;
}
