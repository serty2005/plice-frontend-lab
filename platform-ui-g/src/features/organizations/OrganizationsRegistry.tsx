import { useEffect, useState, type FormEvent } from 'react';
import { getOrganizationPage, type Organization, type OrganizationPage, type OrganizationPageQuery } from './api';
type LoadState<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error' };
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** OrganizationsRegistry читает одну серверную страницу; поиск и фильтры
 * применяются до count/pagination, а не к случайному подмножеству клиентов. */
export function OrganizationsRegistry() {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState<OrganizationPageQuery>({ limit: 25, sort: 'name', order: 'asc' });
  const [search, setSearch] = useState('');
  const [cursors, setCursors] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<LoadState<OrganizationPage>>({ status: 'loading' });
  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
    void getOrganizationPage(query).then(
      (value) => { if (!ignore) setState({ status: 'ready', value }); },
      () => { if (!ignore) setState({ status: 'error' }); },
    );
    return () => { ignore = true; };
  }, [query, refresh]);
  const reset = (update: Partial<OrganizationPageQuery>) => {
    setCursors([]);
    setQuery((current) => ({ ...current, ...update, cursor: undefined }));
  };
  const submitSearch = (event: FormEvent) => { event.preventDefault(); reset({ q: search.trim() }); };
  const busy = state.status === 'loading';
  return <section className="page" aria-labelledby="organizations-registry-title">
    <header className="page-head">
      <div><h1 id="organizations-registry-title">{t('organizations.registry')}</h1><p className="page-lead">{t('platformRegistry.lead')}</p></div>
      <button type="button" className="platform-secondary-action" disabled={busy} onClick={() => { reset({}); setRefresh((value) => value + 1); }}>{t('implementation.reload')}</button>
    </header>
    <form className="registry-controls" onSubmit={submitSearch} aria-label={t('platformRegistry.controls')}>
      <label><span>{t('platformRegistry.search')}</span><input type="search" maxLength={160} value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <button type="submit" className="platform-secondary-action">{t('platformRegistry.find')}</button>
      <label><span id="registry-status-label">{t('platformRegistry.filters')}</span><select aria-labelledby="registry-status-label" value={query.status || ''} onChange={(event) => reset({ status: event.target.value })}>
        <option value="">{t('servers.filterAll')}</option>
        {['active', 'suspended', 'archived'].map((status) => <option key={status} value={status}>{t(`organizationStatuses.${status}`)}</option>)}
      </select></label>
      <label><span id="registry-sort-label">{t('platformRegistry.sort')}</span><select aria-labelledby="registry-sort-label" value={query.sort} onChange={(event) => reset({ sort: event.target.value as 'name' | 'created_at' })}>
        <option value="name">{t('organizations.name')}</option><option value="created_at">{t('platformRegistry.created')}</option>
      </select></label>
      <label><span id="registry-order-label">{t('platformRegistry.order')}</span><select aria-labelledby="registry-order-label" value={query.order} onChange={(event) => reset({ order: event.target.value as 'asc' | 'desc' })}>
        <option value="asc">{t('platformRegistry.ascending')}</option><option value="desc">{t('platformRegistry.descending')}</option>
      </select></label>
    </form>
    <div aria-busy={busy}>
      {busy && <p role="status">{t('organizations.loading')}</p>}
      {state.status === 'error' && <p role="alert">{t('platformRegistry.readError')}</p>}
      {state.status === 'ready' && <>
        <p className="card-note" role="status">{t('platformRegistry.pageSummary', { count: state.value.organizations.length, total: state.value.total, page: cursors.length + 1 })} · {t('platformOverview.observedAt', { time: formatDate(locale, state.value.observedAt, true) })}</p>
        <OrganizationRows organizations={state.value.organizations} />
        <nav className="registry-pagination" aria-label={t('platformRegistry.pages')}>
          <button type="button" className="platform-secondary-action" disabled={cursors.length === 0} onClick={() => {
            setQuery((current) => ({ ...current, cursor: cursors.at(-1) || undefined }));
            setCursors((current) => current.slice(0, -1));
          }}>{t('platformRegistry.previous')}</button>
          <button type="button" className="platform-secondary-action" disabled={!state.value.nextCursor} onClick={() => {
            setCursors((current) => [...current, query.cursor || '']);
            setQuery((current) => ({ ...current, cursor: state.value.nextCursor }));
          }}>{t('platformRegistry.next')}</button>
        </nav>
      </>}
    </div>
  </section>;
}

function OrganizationRows({ organizations }: { organizations: Organization[] }) {
  const { t } = useI18n();
  if (organizations.length === 0) return <p>{t('platformRegistry.empty')}</p>;
  return <div className="card table-scroll" tabIndex={0} role="region" aria-label={t('organizations.registry')}>
    <table className="data-table"><caption className="visually-hidden">{t('organizations.registry')}</caption>
      <thead><tr><th scope="col">{t('organizations.name')}</th><th scope="col">{t('platformRegistry.filters')}</th></tr></thead>
      <tbody>{organizations.map((org) => <tr key={org.id}>
        <td><div className="registry-name"><span className="av av-org" aria-hidden="true">{org.name.slice(0, 2).toUpperCase()}</span><div><strong>{org.name}</strong><span className="card-note mono">{org.slug || org.id}</span></div></div></td>
        <td><StatusBadge tone={org.status === 'active' ? 'success' : org.status === 'suspended' ? 'warning' : 'neutral'} label={t(`organizationStatuses.${org.status}`)} /></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
