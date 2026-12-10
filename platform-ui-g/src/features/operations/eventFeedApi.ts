import type { Fetcher } from '../session/api';

/** Closed catalogs соответствуют observation-only inbox, не CP operation statuses. */
export const eventWorkflows = ['infrastructure-status', 'ci-readiness', 'release-status', 'deployment-status', 'backup-assurance', 'storage-and-certificates', 'daily-release-preview', 'demo-readiness'] as const;
export const eventStatuses = ['started', 'waiting', 'running', 'completed', 'failed', 'blocked', 'canceled', 'unknown'] as const;
const eventErrors = ['', 'SOURCE_UNAVAILABLE_OR_INVALID', 'PROFILE_INVALID', 'WORKFLOW_FAILED', 'WORKFLOW_BLOCKED', 'WORKFLOW_CANCELED'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const nativeID = /^[A-Za-z0-9._:-]{1,160}$/;

/** OperationsEvent — original safe callback receipt; native и CP result сюда не примешиваются. */
export interface OperationsEvent {
  event_id: string; source_id: string; workflow_id: string; definition_sha: string;
  run_id: string; attempt_id: string; correlation_id: string;
  sequence: number; status: string; occurred_at: string; received_at: string;
  error_code: string; diagnostic_ref: string; freshness: string;
}

/** EventFeedQuery не допускает произвольные sort, URL или Dagu params. */
export interface EventFeedQuery {
  limit?: number; cursor?: string; workflow_id?: string; status?: string;
  source_id?: string; run_id?: string; attempt_id?: string; from?: string; to?: string;
}

/** EventFeedPage — только одна страница без тяжёлого total COUNT retained inbox. */
export interface EventFeedPage { events: OperationsEvent[]; observedAt: string; nextCursor: string }

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return value as Record<string, unknown>;
}

function timestamp(value: unknown): value is string {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && positiveTime(value) && Date.parse(value) <= Date.now() + 30_000
    && new Date(value).toISOString().slice(0, 19) === value.slice(0, 19);
}

function positiveTime(value: string): boolean {
  const milliseconds = Date.parse(value);
  // Date теряет sub-millisecond точность, original ns строка остаётся неизменной.
  return milliseconds > 0 || milliseconds === 0 && /[1-9]/.test(value.slice(20, -1));
}

function member(value: unknown, choices: readonly string[]): value is string {
  return typeof value === 'string' && choices.includes(value);
}

function eventIdentity(row: Record<string, unknown>): boolean {
  return ['event_id', 'source_id', 'correlation_id'].every((key) => typeof row[key] === 'string' && uuid.test(row[key]))
    && typeof row.definition_sha === 'string' && /^[a-f0-9]{40}$/.test(row.definition_sha)
    && ['run_id', 'attempt_id'].every((key) => typeof row[key] === 'string' && nativeID.test(row[key]));
}

function parseEvent(value: unknown): OperationsEvent {
  const row = record(value);
  if (!eventIdentity(row) || !member(row.workflow_id, eventWorkflows) || !member(row.status, eventStatuses) || !eventObservation(row)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  // Все projected fields проверены выше; неизвестные provider fields не рендерятся.
  return row as unknown as OperationsEvent;
}

function eventObservation(row: Record<string, unknown>): boolean {
  return typeof row.sequence === 'number' && Number.isSafeInteger(row.sequence) && row.sequence >= 1
    && timestamp(row.occurred_at) && timestamp(row.received_at) && member(row.error_code, eventErrors)
    && (row.diagnostic_ref === '' || row.diagnostic_ref === row.run_id)
    && member(row.freshness, ['fresh', 'stale', 'unknown', 'historical']);
}

interface FeedEnvelope extends Record<string, unknown> { events: unknown[]; observed_at: string; next_cursor: string }

function feedEnvelope(page: Record<string, unknown>, limit: number): page is FeedEnvelope {
  return Number.isInteger(limit) && limit >= 1 && limit <= 100 && page.schema_version === 1
    && Array.isArray(page.events) && page.events.length <= limit
    && timestamp(page.observed_at) && typeof page.next_cursor === 'string' && page.next_cursor.length <= 2048;
}

/** parseEventFeed отказывает при malformed/oversized page, не превращает её в Healthy/empty. */
export function parseEventFeed(wire: unknown, limit: number): EventFeedPage {
  const page = record(wire);
  if (!feedEnvelope(page, limit)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  const events = page.events.map(parseEvent);
  if (new Set(events.map((event) => `${event.source_id}:${event.event_id}`)).size !== events.length) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return { events, observedAt: page.observed_at, nextCursor: page.next_cursor };
}

/** getEventFeed не продолжает cursor автоматически и никогда не вызывает Dagu. */
export async function getEventFeed(query: EventFeedQuery, fetcher: Fetcher = fetch): Promise<EventFeedPage> {
  const params = new URLSearchParams();
  const normalized = { limit: 25, ...query };
  for (const [key, value] of Object.entries(normalized)) if (value !== undefined && value !== '') params.set(key, String(value));
  const response = await fetcher(`/platform/operations/v1/event-feed?${params}`, { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  const page = parseEventFeed(await response.json(), normalized.limit);
  if (!page.events.every((event) => matchesFeedSelectors(event, query))) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return page;
}

function matchesFeedSelectors(event: OperationsEvent, query: EventFeedQuery): boolean {
  return (['source_id', 'workflow_id', 'status', 'run_id', 'attempt_id'] as const)
    .every((key) => !query[key] || query[key] === event[key]);
}
/** NativeAttempt сохраняет callback projection отдельно от native confirmation. */
export interface NativeAttempt {
  callback: { sequence: number; status: string; occurred_at: string | null; received_at: string | null };
  native: NativeObservation;
}

/** NativeObservation сохраняет исходное время отдельного native read, не callback receipt. */
export interface NativeObservation {
  confirmation: string; status: string; reason: string; checked_at: string; started_at: string | null; finished_at: string | null;
}

/** Reconciliation различает последнее чтение, прежнее подтверждение и отсутствие cache. */
export interface Reconciliation { latest: NativeObservation | null; lastConfirmed: NativeObservation | null }

function nullableTimestamp(value: unknown): boolean { return value === null || timestamp(value); }

function validCallback(callback: Record<string, unknown>): boolean {
  return member(callback.status, eventStatuses) && typeof callback.sequence === 'number'
    && Number.isSafeInteger(callback.sequence) && callback.sequence >= 0
    && nullableTimestamp(callback.occurred_at) && nullableTimestamp(callback.received_at);
}

function validNativeTimes(native: Record<string, unknown>): boolean {
  return timestamp(native.checked_at) && nullableTimestamp(native.started_at) && nullableTimestamp(native.finished_at);
}

function validNativeConfirmation(native: Record<string, unknown>): boolean {
  if (native.confirmation === 'confirmed') return native.reason === ''
    && member(native.status, ['not_started', 'running', 'failed', 'aborted', 'succeeded', 'queued', 'partially_succeeded', 'waiting', 'rejected']);
  return native.confirmation === 'unavailable' && native.status === 'unknown'
    && member(native.reason, ['source_unavailable', 'identity_unconfirmed']) && native.started_at === null && native.finished_at === null;
}

function parseNative(wire: unknown, event: OperationsEvent): NativeAttempt {
  const value = record(wire);
  for (const key of ['source_id', 'workflow_id', 'definition_sha', 'run_id', 'attempt_id', 'correlation_id'] as const) {
    if (value[key] !== event[key]) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  }
  const callback = record(value.callback), native = parseNativeObservation(value.native);
  if (value.schema_version !== 1 || !validCallback(callback)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return { callback, native } as unknown as NativeAttempt;
}

function parseNativeObservation(wire: unknown): NativeObservation {
  const value = record(wire);
  if (!validNativeTimes(value) || !validNativeConfirmation(value)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return value as unknown as NativeObservation;
}

function exactAttemptPath(event: OperationsEvent): string {
  if (![event.run_id, event.attempt_id].every((id) => /^[A-Za-z0-9_-]{1,160}$/.test(id) && id !== 'latest')) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return `/platform/operations/v1/sources/${encodeURIComponent(event.source_id)}/runs/${encodeURIComponent(event.run_id)}/attempts/${encodeURIComponent(event.attempt_id)}`;
}

/** getNativeAttempt читает только выбранный immutable binding, без retry или mutations. */
export async function getNativeAttempt(event: OperationsEvent, fetcher: Fetcher = fetch): Promise<NativeAttempt> {
  const response = await fetcher(exactAttemptPath(event), { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return parseNative(await response.json(), event);
}

function originalTimeKey(value: string): string {
  // Date.parse теряет ns; здесь сравниваются уже validated UTC строки.
  const [second, fraction = ''] = value.slice(0, -1).split('.');
  return `${second}.${fraction.padEnd(9, '0')}`;
}

function validReconciliationPair(latest: NativeObservation | null, confirmed: NativeObservation | null): boolean {
  return confirmed === null || latest !== null && confirmed.confirmation === 'confirmed'
    && originalTimeKey(confirmed.checked_at) <= originalTimeKey(latest.checked_at);
}

/** parseReconciliation не допускает foreign cache, fabricated null или потерю original ns. */
export function parseReconciliation(wire: unknown, event: OperationsEvent): Reconciliation {
  const value = record(wire);
  if (value.schema_version !== 1 || !(['source_id', 'definition_sha', 'run_id', 'attempt_id'] as const).every((key) => value[key] === event[key])) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  const latest = value.latest === null ? null : parseNativeObservation(value.latest);
  const lastConfirmed = value.last_confirmed === null ? null : parseNativeObservation(value.last_confirmed);
  if (!validReconciliationPair(latest, lastConfirmed)) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return { latest, lastConfirmed };
}

/** getReconciliation читает только SQL cache; не запускает poll, native read или workflow. */
export async function getReconciliation(event: OperationsEvent, fetcher: Fetcher = fetch): Promise<Reconciliation> {
  const response = await fetcher(`${exactAttemptPath(event)}/reconciliation`, { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error('OPERATIONS_FEED_UNAVAILABLE');
  return parseReconciliation(await response.json(), event);
}
