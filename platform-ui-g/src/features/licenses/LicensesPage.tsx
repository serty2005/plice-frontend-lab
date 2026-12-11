import { useEffect, useState } from 'react';
import { loadServerSummaries, licenseExpiry, type ServerSummary } from '../servers/summary';
import { isLicenseActivated } from './api';
import { DeploymentLicenseRequests } from './DeploymentLicenseRequests';
import { StatusBadge } from '../../shared/StatusBadge';
import { AppLink } from '../../shared/AppLink';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; servers: ServerSummary[] };

/** LicensesPage показывает только org-scoped server projections; выбор сервера не меняет authority. */
export function LicensesPage({ organizationID, csrfToken, canRequest, onNavigate }: { organizationID: string; csrfToken: string; canRequest: boolean; onNavigate: (path: string) => void }) {
  const { locale, t } = useI18n();
  const [state, setState] = useState<Load>({ status: 'loading' });
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('server') ?? '');
  const [locked, setLocked] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let stale = false;
    setState({ status: 'loading' });
    void loadServerSummaries(organizationID).then((summaries) => {
      if (stale) return;
      const servers = summaries.filter((item) => !['decommissioned', 'decommissioning'].includes(item.state));
      setState({ status: 'ready', servers });
      setSelected((current) => servers.some((item) => item.deployment.id === current) ? current : servers[0]?.deployment.id ?? '');
    }, () => !stale && setState({ status: 'error' }));
    return () => { stale = true; };
  }, [organizationID, refresh]);
  const current = state.status === 'ready' ? state.servers.find((item) => item.deployment.id === selected) : undefined;
  return <section className="page" aria-labelledby="customer-licenses-title">
    <div className="page-head"><div><h1 id="customer-licenses-title">{t('nav.customerLicenses')}</h1><p className="page-lead">{t('customerLicenses.lead')}</p></div></div>
    {state.status === 'loading' && <p role="status">{t('license.loading')}</p>}
    {state.status === 'error' && <div role="alert"><p>{t('license.unavailable')}</p><button type="button" className="platform-secondary-action" onClick={() => setRefresh((value) => value + 1)}>{t('session.retry')}</button></div>}
    {state.status === 'ready' && state.servers.length === 0 && <section className="card empty-card"><strong>{t('home.noServersTitle')}</strong><AppLink to="/deployments" onNavigate={onNavigate} className="section-link">{t('nav.deployments')}</AppLink></section>}
    {state.status === 'ready' && state.servers.length > 0 && <div className="license-server-picker" role="group" aria-label={t('customerLicenses.pickServer')}>
      {state.servers.map((server) => {
        const snapshot = server.license;
        const expiry = licenseExpiry(snapshot, new Date());
        const active = snapshot?.configured && isLicenseActivated(snapshot, snapshot.desired_version);
        const label = !snapshot ? 'servers.noData' : !snapshot.configured ? 'server.licenseNotConfigured' : expiry?.expired ? 'customerLicenses.expired' : active ? 'license.active' : 'customerLicenses.activating';
        return <button type="button" className={'license-server-option' + (selected === server.deployment.id ? ' selected' : '')} key={server.deployment.id} aria-pressed={selected === server.deployment.id} disabled={locked} onClick={() => setSelected(server.deployment.id)}>
          <strong>{server.deployment.name}</strong><span className="platform-description">{server.deployment.hostname}</span>
          <StatusBadge tone={active && !expiry?.expired ? 'success' : expiry?.expired ? 'warning' : 'neutral'} label={t(label)} />
          {expiry && <span className="platform-description">{t('server.licenseActiveUntil', { date: formatDate(locale, expiry.expiresAt) })}</span>}
        </button>;
      })}
    </div>}
    {current && <DeploymentLicenseRequests key={organizationID + ':' + selected} organizationID={organizationID} deploymentID={selected} deploymentName={current.deployment.name} csrfToken={csrfToken} canRequest={canRequest} onLockChange={setLocked} onChanged={() => setRefresh((value) => value + 1)} />}
  </section>;
}
