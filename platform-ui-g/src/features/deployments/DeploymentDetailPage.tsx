import { useEffect, useState } from 'react';
import { cloudAccessFormAction, getDeployments, type Deployment } from './api';
import { CloudSupportAccess } from './CloudSupportAccess';
import { getImplementationProjection, type DeploymentImplementation, type ImplementationStage } from '../implementation/api';
import { LaunchProgress } from '../implementation/LaunchProgress';
import { buildLaunchProgress } from '../implementation/launchSteps';
import { getFleetNodes } from '../fleet/api';
import { DeploymentFleet, type FleetState } from '../fleet/DeploymentFleet';
import { getDeploymentLicense, type DeploymentLicenseState } from '../licenses/api';
import { DeploymentLicense } from '../licenses/DeploymentLicense';
import { DeploymentLicenseRequests } from '../licenses/DeploymentLicenseRequests';
import { OperationsTimeline } from '../operations/OperationsTimeline';
import { hasPermission, PERMISSION } from '../session/permissions';
import { backupFreshness, deviceCounts, licenseExpiry, LICENSE_WARNING_DAYS, serverState } from '../servers/summary';
import { serverStateTone } from '../servers/ServerCard';
import { AppLink } from '../../shared/AppLink';
import { StatusBadge, type StatusTone } from '../../shared/StatusBadge';
import { Tabs } from '../../shared/Tabs';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

type LoadState<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error' };
type TabID = 'overview' | 'license' | 'devices' | 'operations';
const tabIDs: TabID[] = ['overview', 'license', 'devices', 'operations'];

/** selectDeploymentImplementation находит implementation-проекцию одного deployment
 * в общей organization projection; фильтрация клиентская, т.к. backend возвращает
 * projection только на уровне organization. */
export function selectDeploymentImplementation(deployments: DeploymentImplementation[], deploymentID: string): DeploymentImplementation | undefined {
  return deployments.find((deployment) => deployment.deploymentID === deploymentID);
}

/** initialTab читает ?tab= из адреса (ссылки «Требует внимания» с Главной); неизвестное значение — обзор. */
function initialTab(): TabID {
  const value = new URLSearchParams(window.location.search).get('tab');
  return tabIDs.includes(value as TabID) ? value as TabID : 'overview';
}

/** DeploymentDetailPage — маршрут "/deployments/:id": карточка сервера с вкладками. Все данные —
 * org-scoped server projections, отфильтрованные по id; права — только caller_permissions.
 * Журнал ограничен organization projection и фильтруется по exact deployment_id. */
export function DeploymentDetailPage({ organizationID, deploymentID, csrfToken, canOpenCloud, canSupportCloud, permissions, onNavigate, backPath = '/deployments', supportMode = false }: {
  organizationID: string;
  deploymentID: string;
  csrfToken: string;
  canOpenCloud: boolean;
  canSupportCloud: boolean;
  permissions: string[];
  onNavigate: (path: string) => void;
  backPath?: string;
  supportMode?: boolean;
}) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<TabID>(initialTab);
  const search = window.location.search;
  useEffect(() => setTab(initialTab()), [search]);
  const [refresh, setRefresh] = useState(0);
  const [fleetRefresh, setFleetRefresh] = useState(0);
  const [deployment, setDeployment] = useState<LoadState<Deployment | undefined>>({ status: 'loading' });
  const [implementation, setImplementation] = useState<LoadState<DeploymentImplementation | undefined>>({ status: 'loading' });
  const [license, setLicense] = useState<LoadState<DeploymentLicenseState>>({ status: 'loading' });
  const [fleet, setFleet] = useState<FleetState>({ status: 'loading' });

  useEffect(() => {
    let stale = false;
    setDeployment((current) => current.status === 'ready' ? current : { status: 'loading' });
    void getDeployments(organizationID).then((value) => !stale && setDeployment({ status: 'ready', value: value.find((item) => item.id === deploymentID) }), () => !stale && setDeployment({ status: 'error' }));
    void getImplementationProjection(organizationID).then((value) => !stale && setImplementation({ status: 'ready', value: selectDeploymentImplementation(value.deployments, deploymentID) }), () => !stale && setImplementation({ status: 'error' }));
    void getDeploymentLicense(organizationID, deploymentID).then((value) => !stale && setLicense({ status: 'ready', value }), () => !stale && setLicense({ status: 'error' }));
    return () => { stale = true; };
  }, [organizationID, deploymentID, refresh]);

  useEffect(() => {
    let stale = false;
    setFleet({ status: 'loading' });
    void getFleetNodes(organizationID, deploymentID).then((value) => !stale && setFleet({ status: 'ready', value }), () => !stale && setFleet({ status: 'error' }));
    return () => { stale = true; };
  }, [organizationID, deploymentID, fleetRefresh]);

  const changed = () => setRefresh((value) => value + 1);
  const server = deployment.status === 'ready' ? deployment.value : undefined;
  const impl = implementation.status === 'ready' ? implementation.value : undefined;
  const removing = server?.lifecycle === 'decommissioning' || server?.lifecycle === 'decommissioned';
  const canRequestLicense = !supportMode && hasPermission(permissions, PERMISSION.LICENSE_REQUEST) && !removing;
  const launch = impl ? buildLaunchProgress(impl.stages, canRequestLicense) : undefined;
  const launching = !!launch && !removing && !launch.finished;
  const devices = fleet.status === 'ready' ? deviceCounts(fleet.value) : undefined;
  const state = server ? serverState(server, impl) : undefined;

  return (
    <section className="deployment-detail page" aria-labelledby="deployment-detail-title">
      <AppLink to={backPath} onNavigate={onNavigate} className="back-link">{t('deploymentDetail.back')}</AppLink>

      {deployment.status === 'loading' && <p className="platform-description" role="status">{t('deployments.loading')}</p>}
      {deployment.status === 'error' && <p className="form-alert" role="alert">{t('deployments.unavailable')}</p>}
      {deployment.status === 'ready' && !server && <p className="form-alert" role="alert">{t('deploymentDetail.notFound')}</p>}

      {server && state && <>
        <header className="server-header">
          <div className="server-header-title">
            <div className="server-header-name"><h1 id="deployment-detail-title">{server.name}</h1><StatusBadge tone={serverStateTone[state]} label={t(`servers.states.${state}`)} /></div>
            <p className="server-header-meta">
              <span>{server.hostname}</span>
              <span>{t(`deploymentClasses.${server.class}`)}</span>
              <span>{server.countryCode ? t(`countries.${server.countryCode}`) : t('countries.legacy')}</span>
            </p>
          </div>
          <div className="deployment-cloud-actions">
            {canOpenCloud && impl && !impl.cloudAccessReady && !removing && <p className="cloud-later">{t('launch.openCloudLater')}</p>}
            {impl?.cloudAccessReady && !removing && <>
              {canOpenCloud && (
                <form method="post" action={cloudAccessFormAction(server.id)} target="_blank">
                  <input type="hidden" name="csrf_token" value={csrfToken} />
                  <button className="platform-primary-action" type="submit">{t('deployments.openCloud')}</button>
                </form>
              )}
              {canSupportCloud && <CloudSupportAccess key={server.id} deploymentID={server.id} csrfToken={csrfToken} />}
            </>}
          </div>
        </header>

        {launching && impl && <LaunchProgress stages={impl.stages} canRequestLicense={canRequestLicense} onRequestLicense={() => onNavigate('/licenses?mode=customer&server=' + encodeURIComponent(deploymentID))} />}

        <Tabs
          idPrefix="server"
          label={t('server.tabsLabel')}
          active={tab}
          onChange={setTab}
          tabs={tabIDs.map((id) => ({ id, label: t(`server.tabs.${id}`), badge: id === 'devices' && devices && devices.stale > 0 ? String(devices.stale) : undefined }))}
        />

        <div role="tabpanel" id={`server-panel-${tab}`} aria-labelledby={`server-tab-${tab}`} className="tab-panel">
          {tab === 'overview' && <div className="detail-columns">
            <section className="card" aria-labelledby="server-health-title">
              <div className="card-head"><h2 id="server-health-title">{t('server.health')}</h2></div>
              <ul className="health-rows">
                <HealthRow title={t('server.app')} text={impl?.cloudAccessReady ? t('server.appReady') : t('server.appNotReady')} tone={impl?.cloudAccessReady ? 'success' : 'warning'} badge={t(`servers.states.${state}`)} />
                <HealthRow title={t('server.devicesRow')} text={fleet.status === 'error' ? t('fleet.unavailable') : !devices ? t('fleet.loading') : devices.total === 0 ? t('fleet.empty') : t('servers.devicesValue', { synced: devices.synced, total: devices.total })} tone={devices && devices.stale > 0 ? 'warning' : devices && devices.total > 0 ? 'success' : 'neutral'} action={devices && devices.total > 0 ? { label: t('server.openMaintenance'), onClick: () => setTab('devices') } : undefined} />
                <LicenseRow license={license} now={new Date()} locale={locale} />
                <StageRow title={t('server.addressRow')} stage={impl?.stages.find((stage) => stage.kind === 'ingress')} />
                <StageRow title={t('server.backupRow')} stage={impl?.stages.find((stage) => stage.kind === 'backup')} backup />
              </ul>
            </section>
            <aside className="card detail-aside" aria-labelledby="server-about-title">
              <div className="card-head"><h2 id="server-about-title">{t('server.about')}</h2></div>
              <dl className="summary summary-flat">
                <div><dt>{t('server.address')}</dt><dd>{server.hostname}</dd></div>
                <div><dt>{t('server.type')}</dt><dd>{t(`deploymentClasses.${server.class}`)}</dd></div>
                <div><dt>{t('server.country')}</dt><dd>{server.countryCode ? t(`countries.${server.countryCode}`) : t('countries.legacy')}</dd></div>
              </dl>
              <p className="card-note">{t('server.restaurantsHint')}</p>
            </aside>
          </div>}

          {tab === 'license' && <div className="tab-stack">
            <LicenseSummaryCard license={license} locale={locale} />
            {hasPermission(permissions, PERMISSION.LICENSE_MANAGE) && !removing && <DeploymentLicense key={`${organizationID}:${deploymentID}`} organizationID={organizationID} deploymentID={deploymentID} csrfToken={csrfToken} onChanged={changed} />}
            {!supportMode && hasPermission(permissions, PERMISSION.ORGANIZATION_READ) && <DeploymentLicenseRequests key={`requests:${organizationID}:${deploymentID}`} organizationID={organizationID} deploymentID={deploymentID} deploymentName={server.name} csrfToken={csrfToken} canRequest={canRequestLicense} onChanged={changed} />}
          </div>}

          {tab === 'operations' && <OperationsTimeline key={`${organizationID}:${deploymentID}`} organizationID={organizationID} deploymentID={deploymentID} />}

          {tab === 'devices' && <DeploymentFleet state={fleet} onRefresh={() => setFleetRefresh((value) => value + 1)} />}
        </div>
      </>}
    </section>
  );
}

function HealthRow({ title, text, tone, badge, action }: { title: string; text: string; tone: StatusTone; badge?: string; action?: { label: string; onClick: () => void } }) {
  return <li className="health-row">
    <span className={`dot-ic dot-${tone === 'success' ? 'complete' : tone === 'warning' || tone === 'danger' ? 'warn' : 'pending'}`} aria-hidden="true"><svg className="ic" viewBox="0 0 24 24"><path d={tone === 'success' ? 'm5 12.5 4.5 4.5L19 7.5' : tone === 'neutral' ? 'M8 12h8' : 'M12 7v6M12 17h.01'} /></svg></span>
    <div className="health-text"><strong>{title}</strong><span>{text}</span></div>
    {badge && <StatusBadge tone={tone} label={badge} />}
    {action && <button type="button" className="platform-secondary-action button-sm" onClick={action.onClick}>{action.label}</button>}
  </li>;
}

function StageRow({ title, stage, backup }: { title: string; stage?: ImplementationStage; backup?: boolean }) {
  const { locale, t } = useI18n();
  if (!stage) return <HealthRow title={title} text={t('home.noData')} tone="neutral" />;
  const freshness = backup ? backupFreshness(stage) : undefined;
  const tone: StatusTone = stage.status === 'complete' ? 'success' : freshness === 'unknown' || stage.status === 'pending' || stage.status === 'in_progress' ? 'neutral' : 'warning';
  const time = stage.observedAt ? ` · ${formatDate(locale, stage.observedAt, true)}` : '';
  return <HealthRow title={title} text={`${t(`implementationEvidence.${stage.evidenceCode}`)}${time}`} tone={tone} badge={t(`implementationStatuses.${stage.status}`)} />;
}

function LicenseRow({ license, now, locale }: { license: LoadState<DeploymentLicenseState>; now: Date; locale: string }) {
  const { t } = useI18n();
  if (license.status !== 'ready') return <HealthRow title={t('server.licenseRow')} text={license.status === 'error' ? t('license.unavailable') : t('license.loading')} tone="neutral" />;
  const expiry = licenseExpiry(license.value, now);
  if (!expiry) return <HealthRow title={t('server.licenseRow')} text={license.value.configured ? t(`license.${license.value.desired.status}`) : t('server.licenseNotConfigured')} tone="warning" />;
  if (expiry.expired) return <HealthRow title={t('server.licenseRow')} text={t('implementationEvidence.license.expired')} tone="warning" />;
  return <HealthRow title={t('server.licenseRow')} text={t('server.licenseActiveUntil', { date: formatDate(locale, expiry.expiresAt) })} tone={expiry.daysLeft <= LICENSE_WARNING_DAYS ? 'warning' : 'success'} badge={t('license.active')} />;
}

function LicenseSummaryCard({ license, locale }: { license: LoadState<DeploymentLicenseState>; locale: string }) {
  const { t } = useI18n();
  return <section className="card" aria-labelledby="license-summary-title">
    <div className="card-head"><h2 id="license-summary-title">{t('server.licenseSummary')}</h2></div>
    {license.status === 'loading' && <p className="card-empty" role="status">{t('license.loading')}</p>}
    {license.status === 'error' && <p className="card-empty" role="alert">{t('license.unavailable')}</p>}
    {license.status === 'ready' && !license.value.configured && <p className="card-empty">{t('server.licenseNotConfigured')}</p>}
    {license.status === 'ready' && license.value.configured && <div className="card-body">
      <p className="license-period">
        <StatusBadge tone={license.value.desired.status === 'active' ? 'success' : 'neutral'} label={t(`license.${license.value.desired.status}`)} />
        {' '}{formatDate(locale, license.value.desired.issued_at)} — {formatDate(locale, license.value.desired.expires_at)}
      </p>
      <ul className="module-list" aria-label={t('license.modules')}>
        {Object.entries(license.value.desired.entitlements).map(([id, enabled]) => <li key={id} className={enabled ? 'module-on' : 'module-off'}>{t(`licenseModules.${id}`)}</li>)}
      </ul>
    </div>}
  </section>;
}

function BackupCard({ stage, locale }: { stage?: ImplementationStage; locale: string }) {
  const { t } = useI18n();
  const freshness = backupFreshness(stage);
  return <section className="card" aria-labelledby="server-backup-title">
    <div className="card-head"><h3 id="server-backup-title">{t('server.backupTitle')}</h3><StatusBadge tone={freshness === 'fresh' ? 'success' : freshness === 'attention' ? 'warning' : 'neutral'} label={t(freshness === 'fresh' ? 'home.backupsFresh' : freshness === 'attention' ? 'home.backupsAttention' : 'home.backupsUnknown')} /></div>
    <div className="card-body">
      {stage && <p>{t(`implementationEvidence.${stage.evidenceCode}`)}{stage.observedAt && <> · <time dateTime={stage.observedAt}>{formatDate(locale, stage.observedAt, true)}</time></>}</p>}
      <p className="card-note">{t('server.backupHint')}</p>
    </div>
  </section>;
}

function CopyButton({ text }: { text: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return <button type="button" className="platform-secondary-action button-sm" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false)); }}>
    <span aria-live="polite">{copied ? t('server.copied') : t('server.copy')}</span>
  </button>;
}
