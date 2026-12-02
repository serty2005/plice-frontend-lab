import { useEffect, useState } from 'react';
import { AppLink } from '../../shared/AppLink';
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { getPlatformOverview, type PlatformOverview } from './platformApi';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: PlatformOverview };

/** PlatformOverviewPage — административный read-only обзор, не customer HomePage N+1. */
export function PlatformOverviewPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { locale, t } = useI18n();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let ignore = false;
    setLoad({ status: 'loading' });
    void getPlatformOverview().then(
      (value) => { if (!ignore) { setLoad({ status: 'ready', value }); setNow(Date.now()); } },
      () => { if (!ignore) setLoad({ status: 'error' }); },
    );
    return () => { ignore = true; };
  }, [revision]);
  // Без новых network requests старый snapshot всё равно перестаёт быть свежим.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const stale = load.status === 'ready' && now - Date.parse(load.value.observed_at) > 120_000;
  return <section className="page" aria-labelledby="platform-overview-title">
    <div className="page-head">
      <div><h1 id="platform-overview-title">{t('platformOverview.title')}</h1><p className="page-lead">{t('platformOverview.lead')}</p></div>
      <button type="button" className="platform-secondary-action" disabled={load.status === 'loading'} onClick={() => setRevision((v) => v + 1)}>{t('platformOverview.refresh')}</button>
    </div>
    {load.status === 'loading' && <p role="status">{t('platformOverview.loading')}</p>}
    {load.status === 'error' && <p className="form-alert" role="alert">{t('platformOverview.unavailable')}</p>}
    {load.status === 'ready' && <>
      <p className="platform-description" role="status">{t('platformOverview.observedAt', { time: formatDate(locale, load.value.observed_at, true) })} · {t(stale ? 'platformOverview.stale' : 'platformOverview.inventoryOnly')}</p>
      <div className="summary-tiles">
        <OverviewTile title={t('platformOverview.organizations')} value={load.value.organizations.active} note={t('platformOverview.organizationStates', { suspended: load.value.organizations.suspended, archived: load.value.organizations.archived })} link="/organizations" linkText={t('platformOverview.openClients')} onNavigate={onNavigate} />
        <OverviewTile title={t('platformOverview.hosts')} value={load.value.hosts.total - load.value.hosts.retired} note={t('platformOverview.freshAgents', { count: load.value.hosts.fresh_agents, retired: load.value.hosts.retired })} onNavigate={onNavigate} />
        <OverviewTile title={t('platformOverview.clouds')} value={load.value.deployments.active} note={t('platformOverview.cloudStates', { maintenance: load.value.deployments.maintenance, fresh: load.value.deployments.fresh_observations })} link="/organizations" linkText={t('platformOverview.openClients')} onNavigate={onNavigate} />
      </div>
      <section className="card" aria-labelledby="platform-coverage-title">
        <div className="card-head"><h2 id="platform-coverage-title">{t('platformOverview.coverageTitle')}</h2><StatusBadge tone="neutral" label={t('platformOverview.unknown')} /></div>
        <p className="card-empty">{t('platformOverview.coverageHint')}</p>
        <ul className="attention-list">
          {(['runtime_health', 'backups', 'releases', 'test_environments', 'monitoring'] as const).map((key) => <li key={key}><div className="attention-text"><strong>{t(`platformOverview.coverage.${key}`)}</strong><span>{t('platformOverview.unknown')}</span></div></li>)}
        </ul>
      </section>
      <p className="platform-description">{t('platformOverview.operationCounts', load.value.operations)}</p>
    </>}
  </section>;
}

function OverviewTile({ title, value, note, link, linkText, onNavigate }: {
  title: string; value: number; note: string; link?: string; linkText?: string; onNavigate: (path: string) => void;
}) {
  return <section className="card">
    <div className="card-head"><h2>{title}</h2></div>
    <div className="card-empty platform-overview-stat"><strong className="summary-tile-value">{value}</strong><span>{note}</span></div>
    {link && <p className="card-foot"><AppLink to={link} onNavigate={onNavigate} className="section-link">{linkText} <span aria-hidden="true">→</span></AppLink></p>}
  </section>;
}
