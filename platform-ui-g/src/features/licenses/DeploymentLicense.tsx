import { useEffect, useState, type FormEvent } from 'react';
import { getDeploymentLicense, setDeploymentLicense, licenseModuleIDs as moduleIDs, type LicenseIntent, type DeploymentLicenseState } from './api';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** DeploymentLicense записывает явное manual intent до внедрения billing; не выдаёт запрос за активацию. */
export function DeploymentLicense({ organizationID, deploymentID, csrfToken, onChanged }: { organizationID: string; deploymentID: string; csrfToken: string; onChanged: () => void }) {
  const { t } = useI18n();
  const [state, setState] = useState<'loading' | 'unconfigured' | 'configured' | 'error'>('loading');
  const [snapshot, setSnapshot] = useState<DeploymentLicenseState | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState<'active' | 'revoked'>('active');
  const [modules, setModules] = useState<string[]>([]);
  const [issuedAt, setIssuedAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [pending, setPending] = useState<LicenseIntent | null>(null);
  const [mutation, setMutation] = useState<'idle' | 'submitting' | 'error' | 'rejected' | 'accepted'>('idle');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let stale = false;
    setState('loading');
    void getDeploymentLicense(organizationID, deploymentID).then((value) => {
      if (stale) return;
      setSnapshot(value); setState(value.configured ? 'configured' : 'unconfigured');
      if (value.configured && !pending) {
        setStatus(value.desired.status); setModules(moduleIDs.filter((id) => value.desired.entitlements[id]));
        const localDate = (date: string) => { const parsed = new Date(date); return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000).toISOString().slice(0, 19); };
        setIssuedAt(localDate(value.desired.issued_at)); setExpiresAt(localDate(value.desired.expires_at));
      }
    }, () => !stale && setState('error'));
    return () => { stale = true; };
  }, [organizationID, deploymentID, refresh]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation === 'submitting') return;
    const issued = new Date(issuedAt), expires = new Date(expiresAt);
    if (!pending && (!Number.isFinite(issued.getTime()) || !Number.isFinite(expires.getTime()) || expires <= issued)) return;
    const intent: LicenseIntent = pending || { status, entitlements: Object.fromEntries(moduleIDs.map((id) => [id, modules.includes(id)])), issued_at: issued.toISOString(), expires_at: expires.toISOString() };
    setPending(intent); setMutation('submitting');
    try {
      const result = await setDeploymentLicense(organizationID, deploymentID, intent, csrfToken);
      setVersion(result.licenseVersion); setMutation('accepted'); setPending(null); setRefresh((value) => value + 1); onChanged();
    } catch (error) {
      if (error instanceof Error && error.message === 'LICENSE_REQUEST_REJECTED') { setPending(null); setMutation('rejected'); } else setMutation('error');
    }
  };
  return <section aria-labelledby="deployment-license-title">
    <h3 id="deployment-license-title">{t('license.title')}</h3>
    <p className="platform-description">{t('license.manualDescription')}</p>
    <button className="platform-secondary-action" type="button" disabled={state === 'loading' || mutation === 'submitting'} onClick={() => setRefresh((value) => value + 1)}>{t('implementation.reload')}</button>
    {state === 'loading' && <p role="status">{t('license.loading')}</p>}
    {state === 'error' && <p role="alert">{t('license.unavailable')}</p>}
    {state === 'unconfigured' && <p>{t('license.unconfigured')}</p>}
    {state === 'configured' && snapshot?.configured && <p>{t('license.configured')} {t('license.desiredVersion')}: {snapshot.desired_version}; {t('license.observedVersion')}: {snapshot.observed_version}; {t('license.observedStatus')}: {snapshot.observed_status === 'active' || snapshot.observed_status === 'revoked' ? t(`license.${snapshot.observed_status}`) : '—'}</p>}
    {(state === 'configured' || state === 'unconfigured') && <form className="implementation-wizard" onSubmit={(event) => void submit(event)}>
      <fieldset disabled={pending !== null || mutation === 'submitting'}>
        <legend>{t('license.modules')}</legend>
        <label><span>{t('license.status')}</span><select value={status} onChange={(event) => setStatus(event.target.value as 'active' | 'revoked')}><option value="active">{t('license.active')}</option><option value="revoked">{t('license.revoked')}</option></select></label>
        <label><span>{t('license.issuedAt')}</span><input type="datetime-local" step="1" required value={issuedAt} onChange={(event) => setIssuedAt(event.target.value)} /></label>
        <label><span>{t('license.expiresAt')}</span><input type="datetime-local" step="1" required min={issuedAt} value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} /></label>
        {moduleIDs.map((id) => <label key={id}><input type="checkbox" checked={modules.includes(id)} onChange={(event) => setModules((values) => event.target.checked ? [...values, id] : values.filter((value) => value !== id))} /><span>{t(`licenseModules.${id}`)}</span></label>)}
      </fieldset>
      <button className="platform-primary-action" disabled={mutation === 'submitting'}>{t(mutation === 'error' ? 'license.retry' : 'license.apply')}</button>
    </form>}
    {mutation === 'rejected' && <p role="alert">{t('license.rejected')}</p>}
    {mutation === 'error' && <p role="alert">{t('license.unknownOutcome')}</p>}
    {mutation === 'accepted' && <p role="status">{t('license.accepted')} {version}</p>}
  </section>;
}
