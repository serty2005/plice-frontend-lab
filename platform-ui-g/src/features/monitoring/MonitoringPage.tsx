import { useCursorPage } from '../../shared/useCursorPage';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { StatusBadge } from '../../shared/StatusBadge';
import { getIncidentPage, type IncidentReceipt } from './incidentApi';

/** MonitoringPage displays stored receipts without claiming live source coverage. */
export function MonitoringPage() {
  const { locale, t } = useI18n();
  const pager = useCursorPage(getIncidentPage, {});
  const { state } = pager;
  return <section className="page" aria-labelledby="monitoring-title">
    <header className="page-head">
      <div><h1 id="monitoring-title">{t('monitoring.title')}</h1><p className="page-lead">{t('monitoring.hint')}</p></div>
      <button type="button" className="platform-secondary-action" disabled={pager.busy} onClick={pager.refresh}>{t('platformOverview.refresh')}</button>
    </header>
    <p role="status">{t('monitoring.coverageUnknown')}</p>
    {state.status === 'loading' && <p role="status">{t('monitoring.loading')}</p>}
    {state.status === 'error' && <p role="alert">{t('monitoring.unavailable')}</p>}
    {state.status === 'ready' && <>
      <p className="card-note">{t('operationsFeed.snapshot', { time: formatDate(locale, state.value.observedAt, true), page: pager.page })}</p>
      {state.value.items.length === 0 ? <p>{t('monitoring.empty')}</p> : <IncidentTable items={state.value.items} />}
    </>}
    <nav className="registry-pagination" aria-label={t('monitoring.pages')}>
      <button type="button" className="platform-secondary-action" disabled={pager.busy || pager.page === 1} onClick={pager.previous}>{t('platformRegistry.previous')}</button>
      <button type="button" className="platform-secondary-action" disabled={pager.busy || state.status !== 'ready' || !state.value.nextCursor} onClick={pager.next}>{t('platformRegistry.next')}</button>
    </nav>
  </section>;
}

function IncidentTable({ items }: { items: IncidentReceipt[] }) {
  const { locale, t } = useI18n();
  return <div className="card table-scroll" tabIndex={0} role="region" aria-label={t('monitoring.table')}>
    <table className="data-table">
      <caption className="visually-hidden">{t('monitoring.table')}</caption>
      <thead><tr>{(['binding', 'state', 'severity', 'opened', 'resolved', 'recorded', 'updated'] as const).map((key) =>
        <th key={key} scope="col">{t(`monitoring.columns.${key}`)}</th>)}</tr></thead>
      <tbody>{items.map((item) => <tr key={item.incident_id}>
        <td><code>{item.organization_id}</code><br /><code>{item.deployment_id}</code></td>
        <td><StatusBadge tone="neutral" label={t(`monitoring.states.${item.state}`)} /></td>
        <td>{t(`monitoring.severity.${item.severity}`)}</td>
        <td><time dateTime={item.opened_at}>{formatDate(locale, item.opened_at, true)}</time></td>
        <td>{item.resolved_at ? <time dateTime={item.resolved_at}>{formatDate(locale, item.resolved_at, true)}</time> : '—'}</td>
        <td><time dateTime={item.recorded_at}>{formatDate(locale, item.recorded_at, true)}</time></td>
        <td><time dateTime={item.updated_at}>{formatDate(locale, item.updated_at, true)}</time></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
