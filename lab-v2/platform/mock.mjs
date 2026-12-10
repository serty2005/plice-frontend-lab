// Synthetic read-only projections, based on the Platform Playwright fixtures.
// A few datasets also accept the exact mutations their screen performs; those are
// a correct server's responses, so any defect a candidate finds lives in the UI.
const id = (prefix, n) => `${prefix}-0000-7000-8000-${String(n).padStart(12, '0')}`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const DEFINITION = '0123456789abcdef0123456789abcdef01234567';
const WORKFLOWS = ['infrastructure-status', 'ci-readiness', 'release-status', 'deployment-status', 'backup-assurance', 'storage-and-certificates', 'daily-release-preview', 'demo-readiness'];
const EVENT_STATUSES = ['started', 'waiting', 'running', 'completed', 'failed', 'blocked', 'canceled', 'unknown'];
const FRESHNESS = ['fresh', 'stale', 'unknown', 'historical'];
const stamp = (ms) => new Date(ms).toISOString();

function buildOperations(base) {
  const source = id('019a7005', 1);
  const events = Array.from({ length: 48 }, (_, i) => {
    const status = EVENT_STATUSES[i % EVENT_STATUSES.length];
    const error = status === 'failed' ? 'WORKFLOW_FAILED' : status === 'blocked' ? 'WORKFLOW_BLOCKED' : status === 'canceled' ? 'WORKFLOW_CANCELED' : '';
    const runID = `run-${String(i + 1).padStart(6, '0')}`;
    const occurred = base - (48 - i) * 60_000;
    return {
      event_id: id('019a7e00', i + 1), source_id: source, workflow_id: WORKFLOWS[i % WORKFLOWS.length],
      definition_sha: DEFINITION, run_id: runID, attempt_id: 'attempt-01', correlation_id: id('019a7c00', i + 1),
      sequence: i + 1, status, occurred_at: stamp(occurred), received_at: stamp(occurred + 1200),
      error_code: error, diagnostic_ref: error ? runID : '', freshness: FRESHNESS[i % FRESHNESS.length],
    };
  });
  return { source, definition: DEFINITION, events, byKey: new Map(), byOp: new Map(), seq: 0 };
}

function observation(checkedMs) {
  return { confirmation: 'confirmed', status: 'succeeded', reason: '', checked_at: stamp(checkedMs), started_at: stamp(checkedMs - 5000), finished_at: stamp(checkedMs) };
}

export function createState(settings = {}) {
  const count = ({ empty: 0, minimal: 1, large: 30, stress: 150, partial: 3, 'platform-xl': 500 })[settings.dataset] ?? 1;
  return {
    organizations: Array.from({ length: count }, (_, i) => ({ organization_id: id('019a7000', i + 19), display_name: settings.dataset === 'platform-xl' ? `${['Кофейня Север', 'Bistro Meridian', 'Семейный ресторан Уют', 'The Long Table Kitchen and Bakery'][i % 4]} ${String(i + 1).padStart(3, '0')}` : i ? `Example restaurant ${i + 1}` : 'Example restaurant', slug: `example-restaurant-${i + 1}`, status: 'active' })),
    operations: settings.dataset === 'platform-operations' ? buildOperations(Date.now()) : null,
  };
}
function page(rows, query, scoped = false) {
  const requested = Number(query.get('limit')) || 25;
  const limit = Math.max(1, Math.min(100, requested));
  const scope = JSON.stringify([query.get('q') || '', query.get('status') || '', query.get('sort') || 'name', query.get('order') || 'asc', limit]);
  const cursor = query.get('cursor') || '';
  let offset = 0;
  if (cursor && scoped) {
    try { const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString()); if (decoded.scope !== scope || !Number.isSafeInteger(decoded.offset) || decoded.offset < 0) return null; offset = decoded.offset; } catch { return null; }
  } else if (cursor) offset = /^\d+$/.test(cursor) ? Number(cursor) : 0;
  const next = offset + limit;
  return { items: rows.slice(offset, next), total: rows.length, next_cursor: next < rows.length ? scoped ? Buffer.from(JSON.stringify({ scope, offset: next })).toString('base64url') : String(next) : '' };
}
function feedPage(rows, query) {
  const limit = Math.max(1, Math.min(100, Number(query.get('limit')) || 25));
  const cursor = query.get('cursor') || '';
  const offset = /^\d+$/.test(cursor) ? Number(cursor) : 0;
  const next = offset + limit;
  return { items: rows.slice(offset, next), next_cursor: next < rows.length ? String(next) : '' };
}
export function isApi(path) { return path === '/platform' || path.startsWith('/platform/'); }

function dispatchWorkflow(path, body, ops) {
  const match = /^\/platform\/operations\/v1\/workflows\/([^/]+)\/runs$/.exec(path);
  if (!match) return { status: 403, body: { error_code: 'LAB_READ_ONLY' } };
  const workflow = decodeURIComponent(match[1]);
  if (!WORKFLOWS.includes(workflow)) return { status: 404, body: { error_code: 'NOT_FOUND' } };
  const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  if (typeof payload.idempotency_key !== 'string' || !UUID.test(payload.idempotency_key) || payload.scope !== 'platform' || payload.expected_revision !== ops.definition) {
    return { status: 400, body: { error_code: 'VALIDATION_ERROR' } };
  }
  const existing = ops.byKey.get(payload.idempotency_key);
  if (existing) return { status: 200, body: structuredClone(existing) };
  ops.seq += 1;
  const now = stamp(Date.now());
  const receipt = {
    schema_version: 1, operation_type: 'operations.workflow.enqueue', operation_id: id('019a70aa', ops.seq),
    run_id: id('019a70bb', ops.seq), source_id: ops.source, workflow_id: workflow, definition_sha: ops.definition,
    dispatch_state: 'acknowledged', status: 'succeeded', error_code: '', attempt_id: null,
    execution_status: 'unknown', created_at: now, updated_at: now,
  };
  ops.byKey.set(payload.idempotency_key, receipt);
  ops.byOp.set(receipt.operation_id, receipt);
  return { status: 202, body: structuredClone(receipt) };
}

export async function handle({ method, path, body: requestBody, query = new URLSearchParams(), settings = {}, state = createState(settings) }) {
  if (!isApi(path)) return undefined;
  if (method !== 'GET') {
    if (method === 'POST' && state.operations && settings.dataset === 'platform-operations') return dispatchWorkflow(path, requestBody, state.operations);
    return { status: 403, body: { error_code: 'LAB_READ_ONLY' } };
  }
  const now = new Date().toISOString();
  let body;
  switch (path) {
    case '/platform/bff/v1/session': {
      const admin = settings.role === 'admin';
      body = { user_id: 'fixture', email: 'fixture@example.test', name: 'Fixture', email_verified: true, csrf_token: 'fixture', platform_admin: admin, caller_permissions: admin ? ['organization.read'] : [], maintenance_permissions: [] };
      break;
    }
    case '/platform/operations/v1/overview':
      body = { schema_version: 1, observed_at: now, organizations: { active: 2, suspended: 1, archived: 3 }, hosts: { total: 4, retired: 3, fresh_agents: 0 }, deployments: { active: 2, maintenance: 1, fresh_observations: 1 }, operations: { queued: 1, running: 2, blocked: 3, failed: 7 }, coverage: { runtime_health: 'unknown', backups: 'unknown', releases: 'unknown', test_environments: 'unknown', monitoring: 'unknown' } };
      break;
    case '/platform/operations/v1/workflows': {
      if (!state.operations) return undefined;
      body = { schema_version: 1, source_id: state.operations.source, definition_sha: state.operations.definition, dispatch_enabled: true, blocker: null, workflows: [...WORKFLOWS] };
      break;
    }
    case '/platform/operations/v1/event-feed': {
      if (!state.operations) return undefined;
      let rows = state.operations.events;
      for (const key of ['source_id', 'workflow_id', 'status', 'run_id', 'attempt_id']) {
        const value = query.get(key);
        if (value) rows = rows.filter((event) => event[key] === value);
      }
      const result = feedPage(rows, query);
      body = { schema_version: 1, events: result.items.map((event) => structuredClone(event)), observed_at: now, next_cursor: result.next_cursor };
      break;
    }
    case '/platform/organizations/v1/organizations': {
      const rows = state.organizations.filter(item => (!query.get('q') || item.display_name.toLowerCase().includes(query.get('q').toLowerCase()) || item.slug.includes(query.get('q').toLowerCase())) && (!query.get('status') || item.status === query.get('status')));
      if (settings.dataset === 'platform-xl') {
        const direction = query.get('order') === 'desc' ? -1 : 1;
        rows.sort((a, b) => direction * (query.get('sort') === 'created_at' ? a.organization_id.localeCompare(b.organization_id) : a.display_name.localeCompare(b.display_name) || a.organization_id.localeCompare(b.organization_id)));
      }
      const result = page(rows, query, settings.dataset === 'platform-xl');
      if (!result) return { status: 400, body: { error_code: 'INVALID_CURSOR' } };
      body = { organizations: result.items, total: result.total, next_cursor: result.next_cursor, observed_at: now };
      break;
    }
    case '/platform/observability/v1/incidents': {
      const at = '2026-11-18T08:01:00Z';
      const rows = state.organizations.map((organization, index) => ({
        incident_id: id('019ab000', index + 1), organization_id: organization.organization_id,
        deployment_id: id('019ab100', index + 1), state: 'open', severity: index % 2 ? 'info' : 'warning',
        opened_at: at, resolved_at: null, recorded_at: at, updated_at: at,
      }));
      const result = page(settings.scenario === 'empty' ? [] : rows, query);
      body = { schema_version: 1, coverage: 'unknown', incidents: result.items, observed_at: at, next_cursor: result.next_cursor };
      break;
    }
    default: {
      const ops = state.operations;
      if (ops) {
        const attempt = /^\/platform\/operations\/v1\/sources\/([^/]+)\/runs\/([^/]+)\/attempts\/([^/]+)(\/reconciliation)?$/.exec(path);
        if (attempt) {
          const [, rawSource, rawRun, rawAttempt, reconcile] = attempt;
          const source = decodeURIComponent(rawSource), runID = decodeURIComponent(rawRun), attemptID = decodeURIComponent(rawAttempt);
          const event = ops.events.find((row) => row.source_id === source && row.run_id === runID && row.attempt_id === attemptID);
          if (!event) return { status: 404, body: { error_code: 'NOT_FOUND' } };
          const nowMs = Date.now();
          if (reconcile) return { status: 200, body: { schema_version: 1, source_id: source, definition_sha: event.definition_sha, run_id: runID, attempt_id: attemptID, latest: observation(nowMs), last_confirmed: observation(nowMs - 60_000) } };
          return { status: 200, body: {
            schema_version: 1, source_id: source, workflow_id: event.workflow_id, definition_sha: event.definition_sha,
            run_id: runID, attempt_id: attemptID, correlation_id: event.correlation_id,
            callback: { sequence: event.sequence, status: event.status, occurred_at: event.occurred_at, received_at: event.received_at },
            native: observation(nowMs),
          } };
        }
        const run = /^\/platform\/operations\/v1\/workflow-runs\/([^/]+)$/.exec(path);
        if (run) {
          const receipt = ops.byOp.get(decodeURIComponent(run[1]));
          return receipt ? { status: 200, body: structuredClone(receipt) } : { status: 404, body: { error_code: 'NOT_FOUND' } };
        }
      }
      const match = /^\/platform\/organizations\/v1\/organizations\/([^/]+)$/.exec(path);
      if (!match || settings.dataset !== 'platform-xl') return undefined;
      const organization = state.organizations.find(item => item.organization_id === decodeURIComponent(match[1]));
      return organization ? { status: 200, body: structuredClone(organization) } : { status: 404, body: { error_code: 'NOT_FOUND' } };
    }
  }
  return { status: 200, body };
}
