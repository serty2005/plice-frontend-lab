import { useEffect, useState } from 'react';
import type { Organization } from '../organizations/api';
import { getOperations, type OperationTimelineItem } from '../operations/api';
import { operationStatusTone } from '../operations/statusTone';
import { attentionItems, backupFreshness, loadServerSummaries, type AttentionItem, type ServerSummary } from '../servers/summary';
import { ServerCard } from '../servers/ServerCard';
import { AppLink } from '../../shared/AppLink';
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: T };

/** greetingKey выбирает приветствие по локальному времени браузера. */
export function greetingKey(hour: number): string {
  if (hour >= 5 && hour < 12) return 'home.greetingMorning';
  if (hour >= 12 && hour < 18) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

const attentionLinks: Record<AttentionItem['kind'], string> = { launch_blocked: 'attention.openServer', license_expired: 'attention.openLicense', license_expiring: 'attention.openLicense', devices_stale: 'attention.openDevices', backup_failed: 'attention.openBackups' };
const attentionTabs: Record<AttentionItem['kind'], string> = { launch_blocked: '', license_expired: '?tab=license', license_expiring: '?tab=license', devices_stale: '?tab=devices', backup_failed: '?tab=maintenance' };

/** HomePage — маршрут "/": сводка серверов организации и то, что требует внимания.
 * Сводка собирается из server projections (N запросов по серверам — решение владельца №4). */
export function HomePage({ organization, csrfToken, canCreateDeployment, canOpenCloud, canSupportCloud, canRequestLicense, onNavigate }: {
  organization: Organization;
  csrfToken: string;
  canCreateDeployment: boolean;
  canOpenCloud: boolean;
  canSupportCloud: boolean;
  canRequestLicense: boolean;
  onNavigate: (path: string) => void;
}) {
  const { locale, t } = useI18n();
  const [servers, setServers] = useState<Load<ServerSummary[]>>({ status: 'loading' });
  const [activity, setActivity] = useState<Load<OperationTimelineItem[]>>({ status: 'loading' });

  useEffect(() => {
    let stale = false;
    setServers({ status: 'loading' });
    setActivity({ status: 'loading' });
    void loadServerSummaries(organization.id).then((value) => !stale && setServers({ status: 'ready', value }), () => !stale && setServers({ status: 'error' }));
    void getOperations(organization.id).then((value) => !stale && setActivity({ status: 'ready', value }), () => !stale && setActivity({ status: 'error' }));
    return () => { stale = true; };
  }, [organization.id]);

  const now = new Date();
  const summaries = servers.status === 'ready' ? servers.value.filter((summary) => summary.state !== 'decommissioned') : [];
  const running = summaries.filter((summary) => summary.state === 'running').length;
  const launching = summaries.filter((summary) => summary.state === 'launching').length;
  const deviceSummaries = summaries.filter((summary) => summary.devices !== null);
  const devicesTotal = deviceSummaries.reduce((sum, summary) => sum + (summary.devices?.total ?? 0), 0);
  const devicesSynced = deviceSummaries.reduce((sum, summary) => sum + (summary.devices?.synced ?? 0), 0);
  const devicesComplete = deviceSummaries.length === summaries.length;
  // Частичный readback не подтверждает здоровье всей организации.
  const backups = summaries.filter((summary) => summary.launch?.finished || !summary.implementation).map((summary) => backupFreshness(summary.backup));
  const backupLabel = backups.includes('attention') ? 'home.backupsAttention' : backups.length === 0 || backups.includes('unknown') ? 'home.backupsUnknown' : 'home.backupsFresh';
  const items = attentionItems(summaries, now);

  return (
    <section className="page" aria-labelledby="home-title">
      <div className="page-head">
        <div>
          <h1 id="home-title">{t(greetingKey(now.getHours()))}</h1>
          <p className="page-lead">{t('home.lead', { organization: organization.name })}</p>
        </div>
      </div>

      {servers.status === 'loading' && <p className="platform-description" role="status">{t('overview.loading')}</p>}
      {servers.status === 'error' && <p className="form-alert" role="alert">{t('overview.unavailable')}</p>}
      {servers.status === 'ready' && summaries.length > 0 && <>
        <div className="summary-tiles" role="group" aria-label={t('home.summaryLabel')}>
          <Tile tone={running === summaries.length ? 'ok' : 'warn'} label={t('home.serversRunning')} value={t('home.ofTotal', { count: running, total: summaries.length })} note={launching > 0 ? t('home.launchingCount', { count: launching }) : undefined} />
          <Tile tone={!devicesComplete ? 'neutral' : devicesTotal === 0 || devicesSynced === devicesTotal ? 'ok' : 'warn'} label={t('home.devices')} value={!devicesComplete ? t('home.noData') : devicesTotal === 0 ? t('home.devicesNone') : t('home.ofTotal', { count: devicesSynced, total: devicesTotal })} />
          <Tile tone={backupLabel === 'home.backupsFresh' ? 'ok' : backupLabel === 'home.backupsAttention' ? 'warn' : 'neutral'} label={t('home.backups')} value={t(backupLabel)} />
        </div>

        <section className="card" aria-labelledby="attention-title">
          <div className="card-head"><h2 id="attention-title">{t('home.attention')}</h2>{items.length > 0 && <StatusBadge tone="warning" label={String(items.length)} />}</div>
          {items.length === 0 ? <p className="card-empty">{t('home.attentionEmpty')}</p> : (
            <ul className="attention-list">
              {items.map((item, index) => (
                <li key={`${item.kind}:${item.summary.deployment.id}:${index}`}>
                  <span className="dot-ic dot-warn" aria-hidden="true"><svg className="ic" viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01" /></svg></span>
                  <div className="attention-text">
                    <strong>{t(`attention.${attentionTitle(item.kind)}`, { server: item.summary.deployment.name, days: item.days ?? 0, count: item.count ?? 0 })}</strong>
                    <span>{t(`attention.${attentionTitle(item.kind)}Text`, { date: item.date ? formatDate(locale, item.date) : '' })}</span>
                  </div>
                  <AppLink to={item.kind === 'license_expired' || item.kind === 'license_expiring' ? '/licenses?mode=customer&server=' + encodeURIComponent(item.summary.deployment.id) : `/deployments/${encodeURIComponent(item.summary.deployment.id)}${attentionTabs[item.kind]}`} onNavigate={onNavigate} className="platform-secondary-action button-sm">{t(attentionLinks[item.kind])}</AppLink>
                </li>
              ))}
            </ul>
          )}
        </section>
      </>}

      {servers.status === 'ready' && (
        <div className="home-columns">
          <section className="home-servers" aria-labelledby="home-servers-title">
            <div className="section-head"><h2 id="home-servers-title">{t('home.servers')}</h2><AppLink to="/deployments" onNavigate={onNavigate} className="section-link">{t('home.allServers')} <span aria-hidden="true">→</span></AppLink></div>
            {summaries.length === 0 ? (
              <div className="card empty-card">
                <strong>{t('home.noServersTitle')}</strong>
              </div>
            ) : (
              <ul className="server-list" aria-label={t('servers.list')}>
                {summaries.map((summary) => <li key={summary.deployment.id}><ServerCard summary={summary} csrfToken={csrfToken} canOpenCloud={canOpenCloud} canSupportCloud={canSupportCloud} canRequestLicense={canRequestLicense} onNavigate={onNavigate} now={now} /></li>)}
              </ul>
            )}
          </section>
          <section className="card home-activity" aria-labelledby="home-activity-title">
            <div className="card-head"><h2 id="home-activity-title">{t('home.recentActivity')}</h2></div>
            {activity.status === 'loading' && <p className="card-empty" role="status">{t('operations.loading')}</p>}
            {activity.status === 'error' && <p className="card-empty" role="alert">{t('operations.unavailable')}</p>}
            {activity.status === 'ready' && activity.value.length === 0 && <p className="card-empty">{t('home.activityEmpty')}</p>}
            {activity.status === 'ready' && activity.value.length > 0 && (
              <ul className="activity-list">
                {activity.value.slice(0, 5).map((operation) => (
                  <li key={operation.id}>
                    <span className="activity-title">{t(`operationTypes.${operation.type}`)}</span>
                    <span className="activity-meta"><StatusBadge tone={operationStatusTone(operation.status)} label={t(`operationStatuses.${operation.status}`)} /> {formatDate(locale, operation.updatedAt, true)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function attentionTitle(kind: AttentionItem['kind']): string {
  return { launch_blocked: 'launchBlocked', license_expired: 'licenseExpired', license_expiring: 'licenseExpiring', devices_stale: 'devicesStale', backup_failed: 'backupFailed' }[kind];
}

function Tile({ tone, label, value, note }: { tone: 'ok' | 'warn' | 'neutral'; label: string; value: string; note?: string }) {
  return (
    <div className="card summary-tile">
      <span className={`dot-ic dot-${tone === 'ok' ? 'complete' : tone === 'warn' ? 'warn' : 'pending'}`} aria-hidden="true"><svg className="ic" viewBox="0 0 24 24"><path d={tone === 'ok' ? 'm5 12.5 4.5 4.5L19 7.5' : tone === 'warn' ? 'M12 7v6M12 17h.01' : 'M8 12h8'} /></svg></span>
      <div><span className="summary-tile-label">{label}</span><strong className="summary-tile-value">{value}</strong>{note && <span className="summary-tile-note">{note}</span>}</div>
    </div>
  );
}
