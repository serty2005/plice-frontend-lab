import { useEffect, useState } from 'react';
import { loadServerSummaries, type ServerSummary } from './summary';
import { ServerCard } from './ServerCard';
import { AppLink } from '../../shared/AppLink';
import { useI18n } from '../../shared/i18n/I18nProvider';

type Filter = 'all' | 'running' | 'launching' | 'attention';
const filters: Array<[Filter, string]> = [['all', 'servers.filterAll'], ['running', 'servers.filterRunning'], ['launching', 'servers.filterLaunching'], ['attention', 'servers.filterAttention']];

function matches(summary: ServerSummary, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'attention') return summary.state === 'attention' || summary.state === 'maintenance';
  return summary.state === filter;
}

/** ServersPage — маршрут "/deployments": карточки серверов организации с клиентским фильтром.
 * Данные — только server projections; фильтр не меняет запросы к backend. */
export function ServersPage({ organizationID, csrfToken, canCreateDeployment, canOpenCloud, canSupportCloud, canRequestLicense, onNavigate, headingLevel = 1 }: {
  organizationID: string;
  csrfToken: string;
  canCreateDeployment: boolean;
  canOpenCloud: boolean;
  canSupportCloud: boolean;
  canRequestLicense: boolean;
  onNavigate: (path: string) => void;
  headingLevel?: 1 | 2;
}) {
  const { t } = useI18n();
  const [state, setState] = useState<{ status: 'loading' } | { status: 'error' } | { status: 'ready'; value: ServerSummary[] }>({ status: 'loading' });
  const [filter, setFilter] = useState<Filter>('all');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let stale = false;
    setState({ status: 'loading' });
    void loadServerSummaries(organizationID).then((value) => !stale && setState({ status: 'ready', value }), () => !stale && setState({ status: 'error' }));
    return () => { stale = true; };
  }, [organizationID, reload]);

  const now = new Date();
  const visible = state.status === 'ready' ? state.value.filter((summary) => matches(summary, filter)) : [];

  return (
    <section className="page" aria-labelledby="servers-title">
      <div className="page-head">
        <div>
          {headingLevel === 1 ? <h1 id="servers-title">{t('deployments.title')}</h1> : <h2 id="servers-title">{t('deployments.title')}</h2>}
          <p className="page-lead">{t('servers.lead')}</p>
        </div>
      </div>

      {state.status === 'loading' && <p className="platform-description" role="status">{t('deployments.loading')}</p>}
      {state.status === 'error' && <div className="form-alert" role="alert">{t('deployments.unavailable')} <button type="button" className="link-button" onClick={() => setReload((value) => value + 1)}>{t('session.retry')}</button></div>}
      {state.status === 'ready' && state.value.length === 0 && <p className="platform-description">{t('deployments.empty')}</p>}
      {state.status === 'ready' && state.value.length > 0 && <>
        <div className="filter-chips" role="group" aria-label={t('servers.filters')}>
          {filters.map(([id, key]) => {
            const count = state.value.filter((summary) => matches(summary, id)).length;
            return <button key={id} type="button" className="filter-chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>{t(key)} · {count}</button>;
          })}
        </div>
        {visible.length === 0 && <p className="platform-description">{t('servers.filterEmpty')}</p>}
        <ul className="server-grid" aria-label={t('servers.list')}>
          {visible.map((summary) => <li key={summary.deployment.id}><ServerCard summary={summary} csrfToken={csrfToken} canOpenCloud={canOpenCloud} canSupportCloud={canSupportCloud} canRequestLicense={canRequestLicense} onNavigate={onNavigate} now={now} /></li>)}
        </ul>
      </>}
    </section>
  );
}
