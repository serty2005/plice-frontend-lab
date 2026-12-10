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

  // Reusing a key for a different workflow is a client mistake, not a safe retry.
  const reused = await handle({ method: 'POST', path: `/platform/operations/v1/workflows/${catalog.workflows[1]}/runs`, body: { idempotency_key: key, scope: 'platform', expected_revision: catalog.definition_sha }, settings, state });
  assert.equal(reused.status, 409);
  assert.equal(reused.body.error_code, 'IDEMPOTENCY_KEY_REUSED');

  const stored = (await get(`/platform/operations/v1/workflow-runs/${receipt.body.operation_id}`)).body;
  assert.equal(stored.operation_id, receipt.body.operation_id);

  const readOnly = await handle({ method: 'POST', path: `/platform/operations/v1/workflows/${catalog.workflows[0]}/runs`, body: { idempotency_key: key, scope: 'platform', expected_revision: catalog.definition_sha }, settings: { dataset: 'large' }, state: createState({ dataset: 'large' }) });
  assert.equal(readOnly.status, 403);
});

test('deployment detail serves projection, license, fleet, operations and requests', async () => {
  const settings = { dataset: 'platform-deployment', role: 'admin' }, state = createState(settings);
  const org = '019a7006-0000-7000-8000-000000000001', dep = '019a7106-0000-7000-8000-000000000001';
  const get = async (path) => handle({ method: 'GET', path, settings, state });

  const list = (await get(`/platform/deployments/v1/organizations/${org}/deployments`)).body;
  assert.equal(list.deployments.length, 1);
  assert.equal(list.deployments[0].deployment_id, dep);

  const projection = (await get(`/platform/implementation/v1/organizations/${org}/projection`)).body;
  assert.equal(projection.organization_id, org);
  const deployment = projection.deployments.find((row) => row.deployment_id === dep);
  assert.ok(deployment.ready && deployment.cloud_access_ready);
  assert.ok(deployment.stages.every((stage) => stage.status === 'complete'));

  const license = (await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/license`)).body;
  assert.ok(license.configured && license.reconciled);
  assert.equal(license.desired.status, 'active');
  assert.equal(license.desired_version, license.observed_version);
  assert.ok(Date.parse(license.desired.expires_at) > Date.parse(license.desired.issued_at));

  const nodes = (await get(`/platform/fleet/v1/organizations/${org}/deployments/${dep}/nodes`)).body.nodes;
  assert.equal(nodes.length, 24);
  assert.equal(new Set(nodes.map((node) => node.external_node_id)).size, 24);
  assert.ok(new Set(nodes.map((node) => node.node_type)).size > 1);
  assert.ok(new Set(nodes.map((node) => node.sync_health)).size > 1);
  assert.ok(nodes.some((node) => node.last_seen_at === null) && nodes.some((node) => node.last_seen_at));

  const operations = (await get(`/platform/operations/v1/organizations/${org}/operations`)).body.operations;
  assert.ok(operations.length >= 24);
  assert.ok(operations.every((item) => item.deployment_id === dep));
  assert.ok(new Set(operations.map((item) => item.status)).size > 1);

  const requests = (await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/requests`)).body.requests;
  assert.ok(requests.length > 0);
  assert.ok(new Set(requests.map((item) => item.status)).size > 1);
  assert.ok(requests.every((item) => item.deployment_id === dep && item.version > 0));

  const foreign = (await get(`/platform/fleet/v1/organizations/${org}/deployments/019a7106-0000-7000-8000-000000000999/nodes`));
  assert.equal(foreign, undefined);
});

test('license queue lists requests, decides once and refuses stale versions', async () => {
  const settings = { dataset: 'platform-licenses', role: 'admin' }, state = createState(settings);
  const get = async (path) => handle({ method: 'GET', path, settings, state });
  const post = (path, body) => handle({ method: 'POST', path, body, settings, state });

  const requests = (await get('/platform/licenses/v1/requests')).body.requests;
  assert.ok(requests.length >= 12);
  assert.ok(new Set(requests.map((row) => row.status)).size > 1);
  const pending = requests.find((row) => row.status === 'pending');
  assert.ok(pending);

  const snapshot = (await get(`/platform/licenses/v1/organizations/${pending.organization_id}/deployments/${pending.deployment_id}/license`)).body;
  assert.ok(snapshot.configured && snapshot.desired.status === 'active');

  const decision = (decision, key, version, extra = {}) => post(`/platform/licenses/v1/requests/${pending.request_id}/decision`, { decision, reason: 'Reviewed for the exercise', expected_version: version, idempotency_key: key, ...extra });
  const entitlements = pending.entitlements;
  const key = '019a7409-0000-7000-8000-000000000001';
  const first = await decision('approved', key, pending.version, { entitlements, issued_at: snapshot.desired.issued_at, expires_at: snapshot.desired.expires_at });
  assert.equal(first.status, 200);
  assert.equal(first.body.request.status, 'approved');
  assert.equal(first.body.request.version, pending.version + 1);
  assert.equal(first.body.request.license_version, snapshot.desired_version + 1);

  // An identical replay is the safe retry the idempotency key promises.
  const replay = await decision('approved', key, pending.version, { entitlements, issued_at: snapshot.desired.issued_at, expires_at: snapshot.desired.expires_at });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.request.operation_id, first.body.request.operation_id);

  // Reusing the key with a different body must be refused, not silently confirmed.
  const conflict = await decision('rejected', key, pending.version, { entitlements });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.error_code, 'IDEMPOTENCY_KEY_REUSED');

  // The approval is applied to the deployment's license, so a later read is current.
  const updated = (await get(`/platform/licenses/v1/organizations/${pending.organization_id}/deployments/${pending.deployment_id}/license`)).body;
  assert.deepEqual(updated.desired.entitlements, entitlements);
  assert.equal(updated.desired_version, snapshot.desired_version + 1);
  assert.equal(updated.observed_version, updated.desired_version);

  const stale = await decision('rejected', '019a7409-0000-7000-8000-000000000002', pending.version);
  assert.equal(stale.status, 409);

  const missing = await post('/platform/licenses/v1/requests/019a7408-0000-7000-8000-000000009999/decision', { decision: 'approved', reason: 'none', expected_version: 1, idempotency_key: '019a7409-0000-7000-8000-000000000003', entitlements });
  assert.equal(missing.status, 404);

  const readOnly = await handle({ method: 'POST', path: `/platform/licenses/v1/requests/${pending.request_id}/decision`, body: { decision: 'approved', reason: 'x', expected_version: 1, idempotency_key: key }, settings: { dataset: 'large' }, state: createState({ dataset: 'large' }) });
  assert.equal(readOnly.status, 403);
});

test('license queue opens the deployment card it links to', async () => {
  const settings = { dataset: 'platform-licenses', role: 'admin' }, state = createState(settings);
  const get = async (path) => handle({ method: 'GET', path, settings, state });

  const requests = (await get('/platform/licenses/v1/requests')).body.requests;
  const seen = new Set();
  for (const request of requests) {
    const key = `${request.organization_id}/${request.deployment_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const org = request.organization_id, dep = request.deployment_id;

    const list = await get(`/platform/deployments/v1/organizations/${org}/deployments`);
    assert.equal(list.status, 200);
    assert.ok(list.body.deployments.some((row) => row.deployment_id === dep));

    const projection = await get(`/platform/implementation/v1/organizations/${org}/projection`);
    assert.equal(projection.status, 200);
    assert.equal(projection.body.organization_id, org);

    const license = await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/license`);
    assert.equal(license.status, 200);
    assert.ok(license.body.configured);

    const nodes = await get(`/platform/fleet/v1/organizations/${org}/deployments/${dep}/nodes`);
    assert.equal(nodes.status, 200);
    assert.ok(nodes.body.nodes.length > 0);

    const operations = await get(`/platform/operations/v1/organizations/${org}/operations`);
    assert.equal(operations.status, 200);
    assert.ok(operations.body.operations.length > 0);

    const scopedRequests = await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/requests`);
    assert.equal(scopedRequests.status, 200);
    assert.ok(scopedRequests.body.requests.every((row) => row.deployment_id === dep));
  }
  assert.equal(seen.size, 4);
});

test('a decision taken in the queue is visible on the deployment card', async () => {
  const settings = { dataset: 'platform-licenses', role: 'admin' }, state = createState(settings);
  const get = async (path) => handle({ method: 'GET', path, settings, state });
  const post = (path, body) => handle({ method: 'POST', path, body, settings, state });

  const pending = (await get('/platform/licenses/v1/requests')).body.requests.find((row) => row.status === 'pending');
  assert.ok(pending);
  const org = pending.organization_id, dep = pending.deployment_id;

  // The same request id appears in the deployment-scoped list, still pending.
  const before = (await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/requests`)).body.requests.find((row) => row.request_id === pending.request_id);
  assert.ok(before && before.status === 'pending');

  const decided = await post(`/platform/licenses/v1/requests/${pending.request_id}/decision`, { decision: 'approved', reason: 'Reviewed for the exercise', expected_version: pending.version, idempotency_key: '019a740a-0000-7000-8000-000000000001', entitlements: pending.entitlements });
  assert.equal(decided.status, 200);

  // Opening the card afterwards shows that very request with the new status and version.
  const after = (await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/requests`)).body.requests.find((row) => row.request_id === pending.request_id);
  assert.ok(after);
  assert.equal(after.status, 'approved');
  assert.equal(after.version, pending.version + 1);
  assert.equal(after.decision_reason, 'Reviewed for the exercise');
});

test('approval bumps the license version by one and the decision records it; a rejection does not', async () => {
  const settings = { dataset: 'platform-licenses', role: 'admin' }, state = createState(settings);
  const get = async (path) => handle({ method: 'GET', path, settings, state });
  const post = (path, body) => handle({ method: 'POST', path, body, settings, state });
  const requests = (await get('/platform/licenses/v1/requests')).body.requests;

  // A deployment with at least two pending requests and a further one to reject.
  const byDep = new Map();
  for (const row of requests) {
    const list = byDep.get(row.deployment_id) ?? [];
    list.push(row);
    byDep.set(row.deployment_id, list);
  }
  let target;
  for (const [, list] of byDep) {
    if (list.filter((r) => r.status === 'pending').length >= 3) { target = list; break; }
  }
  assert.ok(target, 'dataset must provide three pending requests on one deployment');
  const pendings = target.filter((r) => r.status === 'pending');
  const { organization_id: org, deployment_id: dep } = pendings[0];
  const licenseVersion = async () => (await get(`/platform/licenses/v1/organizations/${org}/deployments/${dep}/license`)).body.desired_version;

  let n = 0;
  const decide = (request, decision) => post(`/platform/licenses/v1/requests/${request.request_id}/decision`, { decision, reason: 'Reviewed for the exercise', expected_version: request.version, idempotency_key: `019a740b-0000-7000-8000-${String(++n).padStart(12, '0')}`, entitlements: request.entitlements });

  const start = await licenseVersion();
  const firstApprove = await decide(pendings[0], 'approved');
  assert.equal(firstApprove.status, 200);
  assert.equal(await licenseVersion(), start + 1);
  assert.equal(firstApprove.body.request.license_version, start + 1);

  const secondApprove = await decide(pendings[1], 'approved');
  assert.equal(secondApprove.status, 200);
  assert.equal(await licenseVersion(), start + 2);
  assert.equal(secondApprove.body.request.license_version, start + 2);

  const reject = await decide(pendings[2], 'rejected');
  assert.equal(reject.status, 200);
  assert.equal(reject.body.request.status, 'rejected');
  assert.equal(await licenseVersion(), start + 2);
  assert.equal(reject.body.request.license_version, undefined);
});
