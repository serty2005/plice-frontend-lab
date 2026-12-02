import type { Fetcher } from '../session/api';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const limit = 25;

/** IncidentReceipt is stored evidence about a deployment, not current monitor health. */
export interface IncidentReceipt {
  incident_id: string; organization_id: string; deployment_id: string;
  state: 'open' | 'resolved'; severity: 'info' | 'warning' | 'critical';
  opened_at: string; resolved_at: string | null; recorded_at: string; updated_at: string;
}

/** IncidentPage is a single bounded page without inferred totals or healthy status. */
export interface IncidentPage { items: IncidentReceipt[]; observedAt: string; nextCursor: string }

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function instant(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,9})?(Z|[+-]\d\d:\d\d)$/.test(value) &&
    Number.isFinite(Date.parse(value));
}

function validIncident(item: unknown): item is IncidentReceipt {
  return record(item) && [item.incident_id, item.organization_id, item.deployment_id]
    .every((id) => typeof id === 'string' && uuid.test(id)) &&
    ['info', 'warning', 'critical'].some((severity) => severity === item.severity) &&
    instant(item.opened_at) && instant(item.recorded_at) && instant(item.updated_at) && validResolution(item);
}

function validResolution(item: Record<string, unknown>): boolean {
  return item.state === 'open' && item.resolved_at === null || item.state === 'resolved' && instant(item.resolved_at);
}

/** getIncidentPage never polls native Monitoring or automatically follows cursors. */
export async function getIncidentPage({ cursor }: { cursor?: string }, fetcher: Fetcher = fetch): Promise<IncidentPage> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set('cursor', cursor);
  const response = await fetcher(`/platform/observability/v1/incidents?${query}`, { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error('PLATFORM_INCIDENTS_UNAVAILABLE');
  return parseIncidentPage(await response.json());
}

function parseIncidentPage(wire: unknown): IncidentPage {
  if (!record(wire) || wire.schema_version !== 1 || wire.coverage !== 'unknown' || !instant(wire.observed_at)) {
    throw new Error('PLATFORM_INCIDENTS_UNAVAILABLE');
  }
  return { items: incidentItems(wire.incidents), observedAt: wire.observed_at, nextCursor: incidentCursor(wire.next_cursor) };
}

function incidentItems(items: unknown): IncidentReceipt[] {
  if (!Array.isArray(items) || items.length > limit || !items.every(validIncident)) throw new Error('PLATFORM_INCIDENTS_UNAVAILABLE');
  return items;
}

function incidentCursor(value: unknown): string {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('PLATFORM_INCIDENTS_UNAVAILABLE');
  return value;
}
