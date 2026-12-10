import { cloudAccessFormAction } from '../deployments/api';
import { CloudSupportAccess } from '../deployments/CloudSupportAccess';
import { buildLaunchProgress } from '../implementation/launchSteps';
import { backupFreshness, licenseExpiry, LICENSE_WARNING_DAYS, type ServerState, type ServerSummary } from './summary';
import { AppLink } from '../../shared/AppLink';
import { StatusBadge, type StatusTone } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

export const serverStateTone: Record<ServerState, StatusTone> = { running: 'success', launching: 'info', attention: 'warning', maintenance: 'warning', decommissioning: 'neutral', decommissioned: 'neutral', draft: 'neutral' };

const serverIcon = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></svg>;

/** ServerCard — карточка сервера в списках. «Открыть Cloud» — только native form POST при серверном
 * cloud_access_ready и праве; токены и handoff code в React не попадают. */
export function ServerCard({ summary, csrfToken, canOpenCloud, canSupportCloud, canRequestLicense, onNavigate, now, detailBase = '/deployments' }: {
  summary: ServerSummary;
  csrfToken: string;
  canOpenCloud: boolean;
  canSupportCloud: boolean;
  canRequestLicense: boolean;
  onNavigate: (path: string) => void;
  now: Date;
  detailBase?: string;
}) {
  const { locale, t } = useI18n();
  const { deployment, implementation, state } = summary;
  const detailPath = `${detailBase}/${encodeURIComponent(deployment.id)}`;
  const launch = implementation ? buildLaunchProgress(implementation.stages, canRequestLicense) : undefined;
  const launching = state === 'launching' || (state === 'attention' && launch && !launch.finished);
  const cloudReady = implementation?.cloudAccessReady === true && state !== 'decommissioning' && state !== 'decommissioned';
  const expiry = licenseExpiry(summary.license, now);
  const backup = backupFreshness(summary.backup);
  const currentStep = launch?.current ? launch.steps[launch.current - 1] : undefined;
  const percent = launch ? Math.round((launch.completed / launch.steps.length) * 100) : 0;

  return (
    <article className="card server-card" aria-labelledby={`server-${deployment.id}`}>
      <div className="server-card-head">
        <span className="av av-org" aria-hidden="true">{serverIcon}</span>
        <div className="server-card-title">
          <AppLink to={detailPath} onNavigate={onNavigate} className="server-card-name"><span id={`server-${deployment.id}`}>{deployment.name}</span></AppLink>
          <span className="server-card-sub">{deployment.hostname} · {t(`deploymentClasses.${deployment.class}`)}</span>
        </div>
        <StatusBadge tone={serverStateTone[state]} label={t(`servers.states.${state}`)} />
      </div>

      {launching && launch && currentStep ? (
        <div className="server-card-launch">
          <span><b>{t('launch.stepOf', { current: launch.current ?? 0, total: launch.steps.length })}:</b> {t(`launch.steps.${currentStep.id}.title`)}</span>
          <div className="launch-bar" role="progressbar" aria-label={t('launch.progressLabel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></div>
          {launch.steps.find((step) => step.id === 'license')?.actor === 'customer' && <span className="server-card-warn">{t('launch.licenseActionTitle')}</span>}
        </div>
      ) : (
        <dl className="server-facts">
          <div><dt>{t('servers.devices')}</dt><dd>{summary.devices === null ? t('servers.noData') : summary.devices.total === 0 ? t('home.devicesNone') : t('servers.devicesValue', { synced: summary.devices.synced, total: summary.devices.total })}</dd></div>
          <div><dt>{t('servers.backup')}</dt><dd>{backup === 'fresh' && summary.backup?.observedAt ? formatDate(locale, summary.backup.observedAt, true) : t(backup === 'attention' ? 'home.backupsAttention' : backup === 'fresh' ? 'home.backupsFresh' : 'home.backupsUnknown')}</dd></div>
          <div><dt>{t('servers.license')}</dt><dd className={expiry && expiry.daysLeft <= LICENSE_WARNING_DAYS ? 'text-warn' : undefined}>{summary.license === null ? t('servers.noData') : expiry ? t('servers.licenseUntil', { date: formatDate(locale, expiry.expiresAt) }) : t('servers.licenseNone')}</dd></div>
        </dl>
      )}

      <div className="server-card-actions">
        {canOpenCloud && cloudReady && (
          <form method="post" action={cloudAccessFormAction(deployment.id)} target="_blank">
            <input type="hidden" name="csrf_token" value={csrfToken} />
            <button className="platform-primary-action" type="submit">{t('deployments.openCloud')}</button>
          </form>
        )}
        {canSupportCloud && cloudReady && <CloudSupportAccess deploymentID={deployment.id} csrfToken={csrfToken} />}
        <AppLink to={detailPath} onNavigate={onNavigate} className="platform-secondary-action" aria-label={`${launching ? t('servers.continueLaunch') : t('servers.manage')}: ${deployment.name}`}>{launching ? t('servers.continueLaunch') : t('servers.manage')}</AppLink>
      </div>
    </article>
  );
}
