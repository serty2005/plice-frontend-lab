import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, handle } from './mock.mjs';

test('large registry and incident pages retain every linked record', async () => {
  const settings = { dataset: 'platform-xl', role: 'admin' }, state = createState(settings);
  const get = async (path, params = {}) => (await handle({ method: 'GET', path, query: new URLSearchParams({ limit: '25', ...params }), settings, state })).body;
  const collect = async (path, key, params = {}) => {
    const rows = []; let cursor = '';
    do { const result = await get(path, { ...params, ...(cursor ? { cursor } : {}) }); rows.push(...result[key]); cursor = result.next_cursor; } while (cursor);
    return rows;
  };
  const orgPath = '/platform/organizations/v1/organizations', incidentsPath = '/platform/observability/v1/incidents';
  const orgs = await collect(orgPath, 'organizations', { sort: 'name', order: 'asc' });
  assert.equal(orgs.length, 500); assert.equal(new Set(orgs.map(row => row.organization_id)).size, 500);
  assert.ok(orgs.some(row => /[А-Яа-я]/.test(row.display_name))); assert.ok(orgs.some(row => /[A-Za-z]/.test(row.display_name)));
  const descending = await collect(orgPath, 'organizations', { sort: 'name', order: 'desc' });
  assert.deepEqual(descending.map(row => row.organization_id), orgs.map(row => row.organization_id).reverse());
  const searched = await get(orgPath, { q: 'кофейня' }); assert.ok(searched.total > 0 && searched.total < 500); assert.ok(searched.organizations.every(row => row.display_name.toLowerCase().includes('кофейня')));
  const first = await get(orgPath, { sort: 'name', order: 'asc' });
  const invalid = await handle({ method: 'GET', path: orgPath, query: new URLSearchParams({ limit: '25', sort: 'name', order: 'asc', q: 'кофейня', cursor: first.next_cursor }), settings, state });
  assert.equal(invalid.status, 400);
  const incidents = await collect(incidentsPath, 'incidents'); assert.equal(incidents.length, 500); assert.equal(new Set(incidents.map(row => row.incident_id)).size, 500);
  const names = new Map(orgs.map(row => [row.organization_id, row.display_name]));
  for (const incident of incidents) { assert.ok(incident.deployment_id); assert.ok(names.has(incident.organization_id)); }
  const detail = await get(`${orgPath}/${incidents[0].organization_id}`); assert.equal(detail.display_name, names.get(incidents[0].organization_id));
});

test('operations feed pages, resolves a selected attempt and dispatches a workflow once', async () => {
  const settings = { dataset: 'platform-operations', role: 'admin' }, state = createState(settings);
  const get = async (path, params = {}) => handle({ method: 'GET', path, query: new URLSearchParams({ limit: '25', ...params }), settings, state });
  const feedPath = '/platform/operations/v1/event-feed';

  const events = [];
  let cursor = '';
  do { const body = (await get(feedPath, cursor ? { cursor } : {})).body; events.push(...body.events); cursor = body.next_cursor; } while (cursor);
  assert.equal(events.length, 48);
  assert.equal(new Set(events.map((event) => `${event.source_id}:${event.event_id}`)).size, 48);
  assert.ok(new Set(events.map((event) => event.status)).size >= 4);
  assert.ok(events.every((event) => event.sequence >= 1 && Date.parse(event.received_at) >= Date.parse(event.occurred_at)));

  const first = (await get(feedPath, { limit: '10' })).body;
  assert.equal(first.events.length, 10);
  assert.equal(first.next_cursor, '10');

  const failed = (await get(feedPath, { status: 'failed' })).body;
  assert.ok(failed.events.length > 0 && failed.events.every((event) => event.status === 'failed' && event.error_code === 'WORKFLOW_FAILED' && event.diagnostic_ref === event.run_id));

  const sample = events[4];
  const scoped = (await get(feedPath, { source_id: sample.source_id, run_id: sample.run_id, attempt_id: sample.attempt_id })).body;
  assert.equal(scoped.events.length, 1);
  assert.equal(scoped.events[0].event_id, sample.event_id);

  const base = `/platform/operations/v1/sources/${sample.source_id}/runs/${sample.run_id}/attempts/${sample.attempt_id}`;
  const attempt = (await get(base)).body;
  for (const key of ['source_id', 'workflow_id', 'definition_sha', 'run_id', 'attempt_id', 'correlation_id']) assert.equal(attempt[key], sample[key]);
  assert.equal(attempt.callback.status, sample.status);
  assert.equal(attempt.native.confirmation, 'confirmed');
  const reconciliation = (await get(`${base}/reconciliation`)).body;
  assert.equal(reconciliation.run_id, sample.run_id);
  assert.ok(Date.parse(reconciliation.last_confirmed.checked_at) <= Date.parse(reconciliation.latest.checked_at));

  const catalog = (await get('/platform/operations/v1/workflows')).body;
  assert.equal(catalog.workflows.length, 8);
  assert.equal(catalog.dispatch_enabled, true);
  assert.equal(catalog.blocker, null);

  const dispatch = (key) => handle({ method: 'POST', path: `/platform/operations/v1/workflows/${catalog.workflows[0]}/runs`, body: { idempotency_key: key, scope: 'platform', expected_revision: catalog.definition_sha }, settings, state });
  const key = '019a70cc-0000-7000-8000-000000000001';
  const receipt = await dispatch(key);
  assert.equal(receipt.status, 202);
  assert.equal(receipt.body.dispatch_state, 'acknowledged');
  const repeat = await dispatch(key);
  assert.equal(repeat.status, 200);
  assert.equal(repeat.body.operation_id, receipt.body.operation_id);
  const other = await dispatch('019a70cc-0000-7000-8000-000000000002');
  assert.notEqual(other.body.operation_id, receipt.body.operation_id);

  const stored = (await get(`/platform/operations/v1/workflow-runs/${receipt.body.operation_id}`)).body;
  assert.equal(stored.operation_id, receipt.body.operation_id);

  const readOnly = await handle({ method: 'POST', path: `/platform/operations/v1/workflows/${catalog.workflows[0]}/runs`, body: { idempotency_key: key, scope: 'platform', expected_revision: catalog.definition_sha }, settings: { dataset: 'large' }, state: createState({ dataset: 'large' }) });
  assert.equal(readOnly.status, 403);
});
