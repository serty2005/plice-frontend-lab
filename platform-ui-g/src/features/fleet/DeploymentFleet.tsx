import type { FleetNode } from './api';
import { StatusBadge } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';

export type FleetState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: FleetNode[] };

/** DeploymentFleet показывает durable Edge observations сервера без локального вывода readiness;
 * загрузкой владеет карточка сервера, чтобы обзор и вкладка «Устройства» читали одни данные. */
export function DeploymentFleet({ state, onRefresh }: { state: FleetState; onRefresh: () => void }) {
  const { locale, t } = useI18n();
  const stale = state.status === 'ready' ? state.value.filter((node) => node.lifecycle_state === 'active' && node.sync_health === 'stale').length : 0;
  return <section className="card" aria-labelledby="deployment-fleet-title">
    <div className="card-head">
      <div><h3 id="deployment-fleet-title">{t('fleet.title')}</h3><p className="card-note">{t('server.devicesHint')}</p></div>
      <button className="platform-secondary-action button-sm" type="button" onClick={onRefresh} disabled={state.status === 'loading'}>{t('implementation.reload')}</button>
    </div>
    {state.status === 'loading' && <p className="card-empty" role="status">{t('fleet.loading')}</p>}
    {state.status === 'error' && <p className="card-empty" role="alert">{t('fleet.unavailable')}</p>}
    {state.status === 'ready' && state.value.length === 0 && <p className="card-empty">{t('fleet.empty')}</p>}
    {state.status === 'ready' && state.value.length > 0 && <div className="table-scroll" role="region" aria-label={t('fleet.title')} tabIndex={0}><table className="data-table">
      <caption className="visually-hidden">{t('fleet.title')}</caption>
      <thead><tr>{['node', 'lifecycle', 'version', 'sync', 'pairing', 'lastSeen'].map((key) => <th scope="col" key={key}>{t(`fleet.${key}`)}</th>)}</tr></thead>
      <tbody>{state.value.map((node) => <tr key={node.external_node_id}>
        <td><strong>{node.display_name}</strong></td>
        <td>{t(`fleetLifecycles.${node.lifecycle_state}`)}</td>
        <td>{node.reported_edge_version || '—'}</td>
        <td><StatusBadge tone={node.sync_health === 'healthy' ? 'success' : node.sync_health === 'stale' ? 'warning' : 'neutral'} label={t(`fleetSync.${node.sync_health}`)} /></td>
        <td>{t(node.paired ? 'fleet.paired' : 'fleet.unpaired')}</td>
        <td>{node.last_seen_at ? formatDate(locale, node.last_seen_at, true) : '—'}</td>
      </tr>)}</tbody>
    </table></div>}
    {stale > 0 && <div className="help-box">
      <strong>{t('server.staleHelpTitle')}</strong>
      <ol><li>{t('server.staleHelp1')}</li><li>{t('server.staleHelp2')}</li><li>{t('server.staleHelp3')}</li></ol>
    </div>}
  </section>;
}
