import { useCallback, useEffect, useRef, useState } from 'react';
import { eventStatuses, eventWorkflows, getEventFeed, getNativeAttempt, getReconciliation, type EventFeedQuery, type NativeObservation, type OperationsEvent, type Reconciliation } from './eventFeedApi';
import { useCursorPage } from '../../shared/useCursorPage';
import { StatusBadge, type StatusTone } from '../../shared/StatusBadge';
import { formatDate } from '../../shared/format';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { WorkflowDispatchPanel } from './WorkflowDispatchPanel';

type Directory = ReturnType<typeof useEventDirectory>;
type AttemptReadState<T> = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; value: T };

function useAttemptRead<T>(load: () => Promise<T>, readOnMount: boolean) {
  const [version, setVersion] = useState(readOnMount ? 1 : 0);
  const [state, setState] = useState<AttemptReadState<T>>({ status: 'idle' });
  useEffect(() => {
    if (version === 0) return;
    let ignore = false;
    setState({ status: 'loading' });
    void load().then((value) => { if (!ignore) setState({ status: 'ready', value }); }, () => { if (!ignore) setState({ status: 'error' }); });
    return () => { ignore = true; };
  }, [load, version]);
  return { state, read: () => setVersion((value) => value + 1) };
}

function useObservationClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function useEventDirectory(initial: EventFeedQuery) {
  const load = useCallback((query: EventFeedQuery) => getEventFeed(query), []);
  return useCursorPage(load, initial);
}

function callbackTone(status: string): StatusTone {
  if (['failed', 'blocked', 'canceled'].includes(status)) return 'danger';
  // Callback completed не является подтверждённым бизнес-успехом.
  return status === 'unknown' ? 'neutral' : 'info';
}

/** PlatformOperationsPage использует только global BFF feed; scoped timeline сохранён. */
export function PlatformOperationsPage({ userID, csrf }: { userID: string; csrf: string }) {
  const { t } = useI18n();
  const directory = useEventDirectory({ limit: 25 });
  const [selected, setSelected] = useState<OperationsEvent | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (!selected) trigger.current?.focus(); }, [selected]);
  return <section className="page" aria-labelledby="platform-operations-title">
    <header className="page-head"><div><h1 id="platform-operations-title">{t('operationsFeed.title')}</h1><p className="page-lead">{t('operationsFeed.hint')}</p></div></header>
    <div className="operations-event-list page" hidden={selected !== null}>
      <WorkflowDispatchPanel userID={userID} csrf={csrf} />
      <EventFeedControls directory={directory} />
      <EventFeedResults directory={directory} onSelect={(event, button) => { trigger.current = button; setSelected(event); }} />
    </div>
    {selected && <AttemptHistory key={`${selected.source_id}:${selected.run_id}:${selected.attempt_id}`}
      selected={selected} onClose={() => setSelected(null)} />}
  </section>;
}

function EventFeedControls({ directory }: { directory: Directory }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<EventFeedQuery>({});
  const input = (key: keyof EventFeedQuery, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  return <form className="registry-controls" aria-label={t('operationsFeed.filters')} onSubmit={(event) => { event.preventDefault(); directory.reset(draft); }}>
    <label><span>{t('operationsFeed.workflow')}</span><select value={draft.workflow_id || ''} onChange={(e) => input('workflow_id', e.target.value)}>
      <option value="">{t('servers.filterAll')}</option>{eventWorkflows.map((value) => <option key={value} value={value}>{t(`operationsFeed.workflows.${value}`)}</option>)}
    </select></label>
    <label><span>{t('operationsFeed.callback')}</span><select value={draft.status || ''} onChange={(e) => input('status', e.target.value)}>
      <option value="">{t('servers.filterAll')}</option>{eventStatuses.map((value) => <option key={value} value={value}>{t(`operationsFeed.statuses.${value}`)}</option>)}
    </select></label>
    {(['source_id', 'run_id', 'attempt_id', 'from', 'to'] as const).map((key) => <label key={key}><span>{t(`operationsFeed.fields.${key}`)}</span>
      <input maxLength={key === 'source_id' ? 36 : 160} value={draft[key] || ''} onChange={(e) => input(key, e.target.value)} placeholder={key === 'from' || key === 'to' ? '2026-11-17T00:00:00Z' : undefined} /></label>)}
    <button className="platform-secondary-action" type="submit">{t('platformRegistry.find')}</button>
    <button className="platform-secondary-action" type="button" disabled={directory.busy} onClick={directory.refresh}>{t('implementation.reload')}</button>
  </form>;
}

function EventFeedResults({ directory, onSelect }: { directory: Directory; onSelect?: (event: OperationsEvent, button: HTMLButtonElement) => void }) {
  const { locale, t } = useI18n();
  const now = useObservationClock();
  const { state } = directory;
  return <>
    {state.status === 'loading' && <p role="status">{t('operationsFeed.loading')}</p>}
    {state.status === 'error' && <p role="alert">{t('operationsFeed.unavailable')}</p>}
    {state.status === 'ready' && <>
      <p className="card-note">{t('operationsFeed.snapshot', { time: formatDate(locale, state.value.observedAt, true), page: directory.page })}</p>
      {now - Date.parse(state.value.observedAt) > 300_000 && <p role="status">{t('operationsFeed.stale')}</p>}
      {state.value.events.length === 0 ? <p>{t('operationsFeed.empty')}</p> : <div className="card table-scroll" tabIndex={0} role="region" aria-label={t('operationsFeed.table')}>
        <table className="data-table operations-event-table"><caption className="visually-hidden">{t('operationsFeed.table')}</caption>
          <thead><tr>{['workflow', 'binding', 'callback', 'sourceTime', 'receipt', 'freshness'].map((key) => <th scope="col" key={key}>{t(`operationsFeed.${key}`)}</th>)}</tr></thead>
          <tbody>{state.value.events.map((event) => <tr key={`${event.source_id}:${event.event_id}`}>
            <td>{onSelect ? <button className="platform-secondary-action button-sm" type="button" onClick={(click) => onSelect(event, click.currentTarget)}>{t(`operationsFeed.workflows.${event.workflow_id}`)}</button> : t(`operationsFeed.workflows.${event.workflow_id}`)}</td>
            <td><code>{event.run_id}</code><br /><code>{event.attempt_id}</code><br /><small>{t('operationsFeed.sequence', { value: event.sequence })} · <code title={event.source_id} aria-label={event.source_id}>{event.source_id.slice(0, 8)}…</code></small></td>
            <td><StatusBadge tone={callbackTone(event.status)} label={t(`operationsFeed.statuses.${event.status}`)} />{event.error_code && <p className="card-note">{t(`operationsFeed.errors.${event.error_code}`)}</p>}</td>
            <td><time dateTime={event.occurred_at}>{formatDate(locale, event.occurred_at, true)}</time></td>
            <td><time dateTime={event.received_at}>{formatDate(locale, event.received_at, true)}</time></td>
            <td>{t(`operationsFeed.freshnessStates.${event.freshness === 'fresh' && now - Date.parse(event.occurred_at) > 300_000 ? 'stale' : event.freshness}`)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </>}
    <nav className="registry-pagination" aria-label={t('operationsFeed.pages')}>
      <button className="platform-secondary-action" type="button" disabled={directory.busy || directory.page === 1} onClick={directory.previous}>{t('platformRegistry.previous')}</button>
      <button className="platform-secondary-action" type="button" disabled={directory.busy || state.status !== 'ready' || !state.value.nextCursor} onClick={directory.next}>{t('platformRegistry.next')}</button>
    </nav>
  </>;
}

function AttemptHistory({ selected, onClose }: { selected: OperationsEvent; onClose: () => void }) {
  const { t } = useI18n();
  const now = useObservationClock();
  const directory = useEventDirectory({ limit: 25, source_id: selected.source_id, run_id: selected.run_id, attempt_id: selected.attempt_id });
  const title = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => { title.current?.focus(); }, []);
  return <section className="page" aria-labelledby="attempt-history-title">
    <header className="page-head"><h2 id="attempt-history-title" tabIndex={-1} ref={title}>{t('operationsFeed.attemptTitle')}</h2><button type="button" className="platform-secondary-action" onClick={onClose}>{t('operationsFeed.close')}</button></header>
    {directory.state.status === 'ready' && <><dl className="definition-list">
      <dt>{t('operationsFeed.fields.source_id')}</dt><dd><code>{selected.source_id}</code></dd>
      <dt>{t('operationsFeed.binding')}</dt><dd><code>{selected.run_id} / {selected.attempt_id}</code></dd>
      <dt>{t('operationsFeed.correlation')}</dt><dd><code>{selected.correlation_id}</code></dd>
      <dt>{t('operationsFeed.definition')}</dt><dd><code>{selected.definition_sha}</code></dd>
      <dt>{t('operationsFeed.authority')}</dt><dd>{t('operationsFeed.noAuthority')}</dd>
      <dt>{t('operationsFeed.diagnostic')}</dt><dd><code>{selected.diagnostic_ref || '—'}</code> · <span>{t('operationsFeed.openDiagnostics')}</span></dd>
    </dl>
    <div className="operations-observations">
      <BackgroundConfirmation event={selected} now={now} />
      <NativeConfirmation event={selected} now={now} />
    </div>
    <h3>{t('operationsFeed.timeline')}</h3>
    <p className="card-note">{t('operationsFeed.timelineHint')}</p>
    </>}
    <EventFeedResults directory={directory} />
    <div className="registry-controls"><button className="platform-secondary-action" type="button" disabled={directory.busy} onClick={directory.refresh}>{t('implementation.reload')}</button></div>
  </section>;
}

function NativeConfirmation({ event, now }: { event: OperationsEvent; now: number }) {
  const { t } = useI18n();
  const load = useCallback(() => getNativeAttempt(event), [event]);
  const { state, read } = useAttemptRead(load, false);
  return <section aria-labelledby="native-confirmation-title">
    <h3 id="native-confirmation-title">{t('operationsFeed.nativeTitle')}</h3>
    <p>{t('operationsFeed.nativeHint')}</p>
    <button className="platform-secondary-action" type="button" disabled={state.status === 'loading'} onClick={read}>{t('operationsFeed.readNative')}</button>
    {state.status === 'loading' && <p role="status">{t('operationsFeed.loading')}</p>}
    {state.status === 'error' && <p role="alert">{t('operationsFeed.nativeUnavailable')}</p>}
    {state.status === 'idle' && <p>{t('operationsFeed.nativeUnknown')}</p>}
    {state.status === 'ready' && <><dl className="definition-list">
      <dt>{t('operationsFeed.callback')}</dt><dd>{t(`operationsFeed.statuses.${state.value.callback.status}`)}</dd>
    </dl><NativeObservationDetails value={state.value.native} now={now} /></>}
  </section>;
}

function BackgroundConfirmation({ event, now }: { event: OperationsEvent; now: number }) {
  const { t } = useI18n();
  const load = useCallback(() => getReconciliation(event), [event]);
  const { state, read } = useAttemptRead(load, true);
  return <section aria-labelledby="background-confirmation-title">
    <h3 id="background-confirmation-title">{t('operationsFeed.backgroundTitle')}</h3>
    <p>{t('operationsFeed.backgroundHint')}</p>
    <button className="platform-secondary-action" type="button" disabled={state.status === 'loading'} onClick={read}>{t('operationsFeed.reloadBackground')}</button>
    {(state.status === 'idle' || state.status === 'loading') && <p role="status">{t('operationsFeed.loading')}</p>}
    {state.status === 'error' && <p role="alert">{t('operationsFeed.backgroundUnavailable')}</p>}
    {state.status === 'ready' && <BackgroundResult value={state.value} now={now} />}
  </section>;
}

function BackgroundResult({ value, now }: { value: Reconciliation; now: number }) {
  const { t } = useI18n();
  if (value.latest === null) return <p>{t('operationsFeed.backgroundMissing')}</p>;
  return <>
    <NativeObservationDetails value={value.latest} now={now} />
    {value.lastConfirmed && value.latest.confirmation !== 'confirmed' && <section aria-labelledby="previous-confirmation-title">
      <h4 id="previous-confirmation-title">{t('operationsFeed.previousConfirmation')}</h4>
      <p className="card-note">{t('operationsFeed.previousConfirmationHint')}</p>
      <NativeObservationDetails value={value.lastConfirmed} now={now} />
    </section>}
  </>;
}

function NativeObservationDetails({ value, now }: { value: NativeObservation; now: number }) {
  const { t } = useI18n();
  return <dl className="definition-list">
    <dt>{t('operationsFeed.nativeTitle')}</dt><dd>{t(`operationsFeed.nativeStatuses.${value.status}`)}{value.reason && <> · {t(`operationsFeed.nativeReasons.${value.reason}`)}</>}</dd>
    <dt>{t('operationsFeed.checkedAt')}</dt><dd><ObservationTime value={value.checked_at} /></dd>
    {now - Date.parse(value.checked_at) > 300_000 && <><dt>{t('operationsFeed.freshness')}</dt><dd>{t('operationsFeed.stale')}</dd></>}
    <dt>{t('operationsFeed.startedAt')}</dt><dd><ObservationTime value={value.started_at} /></dd>
    <dt>{t('operationsFeed.finishedAt')}</dt><dd><ObservationTime value={value.finished_at} /></dd>
  </dl>;
}

function ObservationTime({ value }: { value: string | null }) {
  const { locale } = useI18n();
  return value ? <time dateTime={value}>{formatDate(locale, value, true)}</time> : <>—</>;
}
