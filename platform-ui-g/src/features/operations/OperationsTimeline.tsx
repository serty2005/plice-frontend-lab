import { useEffect, useState } from 'react';
import { getOperations, type OperationTimelineItem } from './api';
import { operationStatusTone } from './statusTone';
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

type LoadState = { status: 'loading' } | { status: 'ready'; value: OperationTimelineItem[] } | { status: 'error' };

/** OperationsTimeline фильтрует bounded organization projection по exact deployment_id, без raw ошибок. */
export function OperationsTimeline({ organizationID, deploymentID }: { organizationID: string; deploymentID?: string }) {
  const { locale, t } = useI18n();
  const [operations, setOperations] = useState<LoadState>({ status: 'loading' });
  const [filter, setFilter] = useState('all');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let stale = false;
    setOperations({ status: 'loading' });
    void getOperations(organizationID).then((value) => !stale && setOperations({ status: 'ready', value }), () => !stale && setOperations({ status: 'error' }));
    return () => { stale = true; };
  }, [organizationID, refresh]);
  const scope = operations.status === 'ready' ? operations.value.filter((item) => !deploymentID || item.deploymentID === deploymentID) : [];
  const visible = scope.filter((item) => filter === 'all' || filter === 'failed' && item.status === 'failed' || filter === 'succeeded' && item.status === 'succeeded');
  return <section className="card operations-timeline" aria-labelledby="operations-timeline-title">
    <div className="card-head"><div><h2 id="operations-timeline-title">{t('operations.title')}</h2><p className="card-note">{t(deploymentID ? 'operationLog.boundedServer' : 'operationLog.boundedOrganization')}</p></div><button type="button" className="platform-secondary-action button-sm" onClick={() => setRefresh((value) => value + 1)}>{t('implementation.reload')}</button></div>
    {operations.status === 'loading' && <p className="card-empty" role="status">{t('operations.loading')}</p>}
    {operations.status === 'error' && <p className="card-empty" role="alert">{t('operations.unavailable')}</p>}
    {operations.status === 'ready' && <>
      <div className="filter-chips card-body" role="group" aria-label={t('operationLog.filters')}>{['all', 'succeeded', 'failed'].map((status) => <button type="button" className="filter-chip" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>{t(status === 'all' ? 'servers.filterAll' : `operationStatuses.${status}`)}</button>)}</div>
      {visible.length === 0 ? <p className="card-empty">{t('operationLog.empty')}</p> : <div className="table-scroll" tabIndex={0} role="region" aria-label={t('operations.title')}><table className="data-table operations-table"><caption className="visually-hidden">{t('operations.title')}</caption><thead><tr>{['operations.type', 'operationLog.actor', 'operationLog.created', 'operationLog.finished', 'operations.status'].map((key) => <th scope="col" key={key}>{t(key)}</th>)}</tr></thead><tbody>{visible.map((operation) => <tr key={operation.id}>
        <td>{t(`operationTypes.${operation.type}`)}{operation.errorCode && <p className="card-note">{t('operationLog.failedHint')}</p>}</td><td>{operation.actor?.kind === 'user' && operation.actor.email ? operation.actor.email : t(operation.actor?.kind === 'system' ? 'operationLog.system' : 'operationLog.unknownActor')}</td><td>{formatDate(locale, operation.createdAt, true)}</td><td>{operation.finishedAt ? formatDate(locale, operation.finishedAt, true) : '—'}</td><td><StatusBadge tone={operationStatusTone(operation.status)} label={t(`operationStatuses.${operation.status}`)} /></td>
      </tr>)}</tbody></table></div>}
    </>}
  </section>;
}
