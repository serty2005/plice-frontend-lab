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

// Canonical request fingerprint: a correct server binds an idempotency key to the
// exact request that first used it, so a replay with a different method, path or body
// is a client mistake, not a safe retry.
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value ?? null);
}
function fingerprint(method, path, body) {
  return `${method} ${path} ${canonical(body && typeof body === 'object' && !Array.isArray(body) ? body : {})}`;
}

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

const LICENSE_MODULES = ['cloud-subscription', 'table-mode', 'kitchen-mode', 'waiter-space', 'telegram-worker', 'ticket-mode', 'guests', 'delivery'];

function buildDeploymentCard({ org, dep, host, name }) {
  const base = Date.now();
  const ago = (ms) => stamp(base - ms), ahead = (ms) => stamp(base + ms), DAY = 86_400_000;
  const deployments = [{ deployment_id: dep, display_name: name, deployment_class: 'production', lifecycle_state: 'active', country_code: 'ID', public_fqdn: 'harbor-line.example.test' }];
  const stage = (kind, code, ms) => ({ stage: kind, status: 'complete', evidence_code: code, observed_at: ago(ms) });
  const stages = [stage('organization', 'organization.active', 9e6), stage('deployment', 'deployment.active', 8e6), stage('host_bootstrap', 'host.registered', 7e6), stage('agent_enrollment', 'agent.enrolled_and_verified', 6e6), stage('release', 'release.applied', 5e6), stage('license', 'license.active', 4e6), stage('ingress', 'ingress.public_ready', 3e6), stage('backup', 'backup.verified', 2e6), stage('ready', 'ready.confirmed', 1e6)];
  const projection = { organization_id: org, organization_stage: stage('organization', 'organization.active', 9e6), deployments: [{ deployment_id: dep, display_name: name, host_id: host, ready: true, cloud_access_ready: true, stages }] };
  const entitlements = Object.fromEntries(LICENSE_MODULES.map((module, i) => [module, i % 3 !== 2]));
  const license = { configured: true, desired: { status: 'active', entitlements, issued_at: ago(60 * DAY), expires_at: ahead(120 * DAY) }, desired_version: 3, observed_version: 3, observed_status: 'active', reconciled: true };
  const NODE_TYPES = ['pos-terminal', 'kitchen-display', 'receipt-printer', 'customer-display', 'waiter-tablet'];
  const HEALTH = ['healthy', 'stale', 'unknown'], LIFECYCLE = ['active', 'active', 'active', 'retired'];
  const nodes = Array.from({ length: 24 }, (_, i) => ({
    external_node_id: `node-${String(i + 1).padStart(4, '0')}`, display_name: `${NODE_TYPES[i % NODE_TYPES.length]} ${String(i + 1).padStart(2, '0')}`,
    node_type: NODE_TYPES[i % NODE_TYPES.length], lifecycle_state: LIFECYCLE[i % LIFECYCLE.length], last_seen_at: i % 5 === 0 ? null : ago(i * 60_000),
    reported_edge_version: `2.4.${i % 7}`, sync_health: HEALTH[i % HEALTH.length], paired: i % 4 !== 0, observed_at: ago(i * 1000),
  }));
  const OP_TYPES = ['deployment.restart', 'deployment.backup.create', 'deployment.backup.verify', 'host.reconcile', 'deployment.credentials.rotate', 'deployment.diagnostics.collect'];
  const OP_STATUS = ['succeeded', 'running', 'queued', 'failed', 'blocked'];
  const operations = Array.from({ length: 36 }, (_, i) => {
    const status = OP_STATUS[i % OP_STATUS.length], created = (36 - i) * 3_600_000;
    return {
      operation_id: id('019a7306', i + 1), operation_type: OP_TYPES[i % OP_TYPES.length], status, created_at: ago(created), updated_at: ago(created - 1000),
      deployment_id: dep, ...(i % 3 === 0 ? { host_id: host } : {}), target_type: 'deployment',
      ...(status === 'failed' || status === 'blocked' ? { error_code: 'OPERATION_FAILED', finished_at: ago(created - 2000) } : status === 'succeeded' ? { finished_at: ago(created - 2000) } : {}),
      actor: i % 2 ? { kind: 'system' } : { kind: 'user', email: 'operator@example.test' },
    };
  });
  const REQ_STATUS = ['pending', 'approved', 'rejected'];
  const requests = Array.from({ length: 6 }, (_, i) => {
    const status = REQ_STATUS[i % REQ_STATUS.length];
    const row = { request_id: id('019a7406', i + 1), organization_id: org, deployment_id: dep, deployment_name: name, status, version: i + 1, entitlements, comment: `License request ${i + 1}`, created_by: 'operator@example.test', created_at: ago((6 - i) * DAY) };
    if (status !== 'pending') { row.decision_reason = status === 'approved' ? 'Approved' : 'Declined'; row.decided_by = 'platform@example.test'; row.decided_at = ago((6 - i) * DAY - 3_600_000); }
    if (status === 'approved') { row.approved_entitlements = entitlements; row.approved_issued_at = ago(DAY); row.approved_expires_at = ahead(180 * DAY); row.license_version = i + 1; row.operation_id = id('019a7506', i + 1); }
    return row;
  });
  const HOST_AGENT = ['online', 'online', 'degraded'];
  const hosts = Array.from({ length: 2 }, (_, i) => ({
    host_id: id('019a7209', i + 1), display_name: `Edge host ${String(i + 1).padStart(2, '0')}`,
    agent_id: `agent-${String(i + 1).padStart(4, '0')}`, agent_status: HOST_AGENT[i % HOST_AGENT.length],
    lifecycle_state: 'active', health_status: i % 2 ? 'stale' : 'healthy',
  }));
  return { org, dep, deployments, projection, license, nodes, operations, requests, hosts };
}

function buildDeployment() {
  return buildDeploymentCard({ org: id('019a7006', 1), dep: id('019a7106', 1), host: id('019a7206', 1), name: 'Harbor Line Flagship' });
}

// A correct server resolves one deployment card against several (org, dep) pairs.
function cardGet(path, card) {
  const decode = decodeURIComponent;
  let m;
  if ((m = /^\/platform\/deployments\/v1\/organizations\/([^/]+)\/deployments$/.exec(path)) && decode(m[1]) === card.org) return { status: 200, body: { deployments: structuredClone(card.deployments) } };
  if ((m = /^\/platform\/implementation\/v1\/organizations\/([^/]+)\/projection$/.exec(path)) && decode(m[1]) === card.org) return { status: 200, body: structuredClone(card.projection) };
  if ((m = /^\/platform\/fleet\/v1\/organizations\/([^/]+)\/deployments\/([^/]+)\/nodes$/.exec(path)) && decode(m[1]) === card.org && decode(m[2]) === card.dep) return { status: 200, body: { nodes: structuredClone(card.nodes) } };
  if ((m = /^\/platform\/licenses\/v1\/organizations\/([^/]+)\/deployments\/([^/]+)\/license$/.exec(path)) && decode(m[1]) === card.org && decode(m[2]) === card.dep) return { status: 200, body: structuredClone(card.license) };
  if ((m = /^\/platform\/licenses\/v1\/organizations\/([^/]+)\/deployments\/([^/]+)\/requests$/.exec(path)) && decode(m[1]) === card.org && decode(m[2]) === card.dep) return { status: 200, body: { requests: structuredClone(card.requests) } };
  if ((m = /^\/platform\/operations\/v1\/organizations\/([^/]+)\/operations$/.exec(path)) && decode(m[1]) === card.org) return { status: 200, body: { operations: structuredClone(card.operations) } };
  if ((m = /^\/platform\/hosts\/v1\/organizations\/([^/]+)\/deployments\/([^/]+)\/hosts$/.exec(path)) && decode(m[1]) === card.org && decode(m[2]) === card.dep) return { status: 200, body: { hosts: structuredClone(card.hosts ?? []) } };
  return undefined;
}

function isEntitlements(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every((enabled) => typeof enabled === 'boolean');
}

function buildLicenseQueue() {
  const base = Date.now(), DAY = 86_400_000, ago = (ms) => stamp(base - ms), ahead = (ms) => stamp(base + ms);
  const names = ['Harbor Line Flagship', 'Northgate Canteen', 'Riverside Bakery', 'Summit Food Court'];
  const deployments = names.map((name, i) => ({ org: id('019a7007', i + 1), dep: id('019a7107', i + 1), name, organization_name: `Example organization ${i + 1}` }));
  const entitlementsFor = (seed) => Object.fromEntries(LICENSE_MODULES.map((module, i) => [module, (i + seed) % 3 !== 2]));
  const licenses = new Map(deployments.map((d, i) => [`${d.org}/${d.dep}`, { configured: true, desired: { status: 'active', entitlements: entitlementsFor(i), issued_at: ago(30 * DAY), expires_at: ahead(90 * DAY) }, desired_version: 2, observed_version: 2, observed_status: 'active', reconciled: true }]));
  const STATUS = ['pending', 'pending', 'approved', 'rejected', 'pending', 'approved'];
  const requests = Array.from({ length: 18 }, (_, i) => {
    const d = deployments[i % deployments.length], status = STATUS[i % STATUS.length], ent = entitlementsFor(i);
    const row = { request_id: id('019a7408', i + 1), organization_id: d.org, organization_name: d.organization_name, deployment_id: d.dep, deployment_name: d.name, status, version: 1, entitlements: ent, comment: `License change request ${i + 1}`, created_by: 'operator@example.test', created_at: ago((18 - i) * 3_600_000), issued_at: ago(DAY), expires_at: ahead(120 * DAY) };
    if (status !== 'pending') { row.version = 2; row.decision_reason = status === 'approved' ? 'Approved by platform' : 'Declined by platform'; row.decided_by = 'platform@example.test'; row.decided_at = ago((18 - i) * 3_600_000 - 1_800_000); }
    if (status === 'approved') { row.approved_entitlements = ent; row.approved_issued_at = ago(DAY); row.approved_expires_at = ahead(120 * DAY); row.license_version = 2; row.operation_id = id('019a7508', i + 1); }
    return row;
  });
  // The PLATFORM-07 queue links each row to its deployment card, so the same dataset
  // must serve the card endpoints. The card's license and its request list are the very
  // objects the queue holds (not separate synthetic copies), so a decision taken on the
  // queue is reflected — same id, new status/decision/version — when the card is opened.
  const cards = deployments.map((d, i) => {
    const card = buildDeploymentCard({ org: d.org, dep: d.dep, host: id('019a7207', i + 1), name: d.name });
    card.license = licenses.get(`${d.org}/${d.dep}`);
    card.requests = requests.filter((row) => row.organization_id === d.org && row.deployment_id === d.dep);
    return card;
  });
  return { deployments, licenses, requests, byId: new Map(requests.map((row) => [row.request_id, row])), byKey: new Map(), cards };
}

function decideRequest(path, body, queue) {
  const match = /^\/platform\/licenses\/v1\/requests\/([^/]+)\/decision$/.exec(path);
  if (!match) return { status: 404, body: { error_code: 'NOT_FOUND' } };
  const request = queue.byId.get(decodeURIComponent(match[1]));
  if (!request) return { status: 404, body: { error_code: 'NOT_FOUND' } };
  const input = body || {};
  if (!['approved', 'rejected'].includes(input.decision) || !UUID.test(input.idempotency_key ?? '') || typeof input.reason !== 'string' || input.reason.trim().length < 3 || !Number.isSafeInteger(input.expected_version)) return { status: 400, body: { error_code: 'INVALID_DECISION' } };
  const fp = fingerprint('POST', path, input);
  const stored = queue.byKey.get(input.idempotency_key);
  if (stored) {
    if (stored.fingerprint !== fp) return { status: 409, body: { error_code: 'IDEMPOTENCY_KEY_REUSED' } };
    return { status: 200, body: { request: structuredClone(stored.request) } };
  }
  if (request.status !== 'pending' || request.version !== input.expected_version) return { status: 409, body: { error_code: 'VERSION_CONFLICT' } };
  if (input.decision === 'approved' && !isEntitlements(input.entitlements)) return { status: 400, body: { error_code: 'INVALID_DECISION' } };
  request.status = input.decision;
  request.version += 1;
  request.decision_reason = input.reason;
  request.decided_by = 'fixture@example.test';
  request.decided_at = new Date().toISOString();
  if (input.decision === 'approved') {
    request.approved_entitlements = { ...input.entitlements };
    if (input.issued_at) request.approved_issued_at = input.issued_at;
    if (input.expires_at) request.approved_expires_at = input.expires_at;
    const license = queue.licenses.get(`${request.organization_id}/${request.deployment_id}`);
    if (license) {
      license.desired = {
        status: 'active',
        entitlements: { ...input.entitlements },
        issued_at: input.issued_at || license.desired.issued_at,
        expires_at: input.expires_at || license.desired.expires_at,
      };
      license.desired_version += 1;
      license.observed_version = license.desired_version;
      license.observed_status = 'active';
      license.reconciled = true;
    }
    // The decision reports the license version it produced: a correct server bumps the
    // deployment's desired_version by exactly one per approval and stamps that number.
    request.license_version = license ? license.desired_version : request.version;
    request.operation_id = id('019a7588', request.version);
  }
  queue.byKey.set(input.idempotency_key, { fingerprint: fp, request: structuredClone(request) });
  return { status: 200, body: { request: structuredClone(request) } };
}

// Customer workspace: the client (non-admin) side of platform-ui-g. One selected
// organization owns one deployment card, served by the same per-deployment endpoints
// the admin card uses. caller_permissions is projected per organization via memberships,
// so the screens follow the authorization the real BFF would report.
// Global permissions a platform administrator holds, mirrored from
// platform-ui-g/src/features/session/permissions.ts so the admin shell renders
// every gated screen (license queue, hosts, releases, maintenance) under the mock session.
const PLATFORM_ADMIN_PERMISSIONS = [
  'organization.read', 'organization.manage_members', 'deployment.create', 'deployment.update',
  'deployment.release.change', 'deployment.update_policy.manage', 'deployment.release_update.approve',
  'deployment.restart', 'deployment.backup.create', 'deployment.restore', 'deployment.credentials.rotate',
  'deployment.diagnostics.collect', 'deployment.cloud_access', 'deployment.cloud_support_access',
  'deployment.decommission', 'host.enroll', 'host.revoke', 'host.read', 'host.labels.update',
  'host.capacity.update', 'host.verification.read', 'host.verification.rerun', 'host.ssh_access',
  'host.drain', 'host.maintenance', 'host.dedication.update', 'host.reservation.override', 'host.reclaim',
  'host.retire', 'host.reconcile', 'platform.ingress.read', 'platform.ingress.manage',
  'secrets.ssh_certificate.issue', 'secrets.break_glass.manage', 'license.manage', 'license.request',
  'support.grant', 'support.use', 'release.promote', 'provider.infrastructure.manage',
];

const CUSTOMER_ADMIN_PERMISSIONS = [
  'organization.read', 'organization.manage_members', 'deployment.create', 'deployment.update',
  'deployment.release.change', 'deployment.restart', 'deployment.backup.create', 'deployment.restore',
  'deployment.credentials.rotate', 'deployment.diagnostics.collect', 'deployment.cloud_access',
  'deployment.decommission', 'license.request', 'host.enroll',
];

function buildCustomer(settings) {
  const org = id('019a7009', 1), dep = id('019a7109', 1), host = id('019a7209', 1);
  const viewer = settings.dataset === 'platform-customer-viewer';
  const empty = settings.dataset === 'platform-customer-empty' || settings.dataset === 'platform-customer-empty-team';
  const emptyTeam = settings.dataset === 'platform-customer-empty-team';
  const welcome = settings.dataset === 'platform-customer-welcome';
  const organization = { organization_id: org, display_name: 'Example restaurant', slug: 'example-restaurant', status: 'active' };
  let card = null;
  if (welcome) card = null;
  else if (empty) {
    card = {
      org, dep, deployments: [], nodes: [], operations: [], requests: [], hosts: [],
      projection: { organization_id: org, organization_stage: { stage: 'organization', status: 'complete', evidence_code: 'organization.active', observed_at: new Date().toISOString() }, deployments: [] },
      license: { configured: false },
    };
  } else card = buildDeploymentCard({ org, dep, host, name: 'Harbor Line Flagship' });
  const callerPermissions = viewer ? ['organization.read'] : [...CUSTOMER_ADMIN_PERMISSIONS];
  const roles = viewer ? ['CustomerViewer'] : ['CustomerAdmin'];
  const memberships = welcome || emptyTeam ? [] : [
    { user_id: 'fixture', roles, email: 'fixture@example.test' },
    { user_id: 'owner', roles: ['CustomerAdmin'], email: 'owner@example.test' },
    { user_id: 'operator', roles: ['CustomerOperator'], email: 'operator@example.test' },
  ];
  return { org, organization, organizations: welcome ? [] : [organization], card, memberships, callerPermissions };
}

export function createState(settings = {}) {
  const customer = typeof settings.dataset === 'string' && settings.dataset.startsWith('platform-customer') ? buildCustomer(settings) : null;
  const count = ({ empty: 0, minimal: 1, large: 30, stress: 150, partial: 3, 'platform-xl': 500 })[settings.dataset] ?? 1;
  return {
    organizations: customer ? customer.organizations : Array.from({ length: count }, (_, i) => ({ organization_id: id('019a7000', i + 19), display_name: settings.dataset === 'platform-xl' ? `${['Кофейня Север', 'Bistro Meridian', 'Семейный ресторан Уют', 'The Long Table Kitchen and Bakery'][i % 4]} ${String(i + 1).padStart(3, '0')}` : i ? `Example restaurant ${i + 1}` : 'Example restaurant', slug: `example-restaurant-${i + 1}`, status: 'active' })),
    operations: settings.dataset === 'platform-operations' ? buildOperations(Date.now()) : null,
    deployment: settings.dataset === 'platform-deployment' ? buildDeployment() : null,
    licenseQueue: settings.dataset === 'platform-licenses' ? buildLicenseQueue() : null,
    customer,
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
  const fp = fingerprint('POST', path, payload);
  const existing = ops.byKey.get(payload.idempotency_key);
  if (existing) {
    if (existing.fingerprint !== fp) return { status: 409, body: { error_code: 'IDEMPOTENCY_KEY_REUSED' } };
    return { status: 200, body: structuredClone(existing.receipt) };
  }
  ops.seq += 1;
  const now = stamp(Date.now());
  const receipt = {
    schema_version: 1, operation_type: 'operations.workflow.enqueue', operation_id: id('019a70aa', ops.seq),
    run_id: id('019a70bb', ops.seq), source_id: ops.source, workflow_id: workflow, definition_sha: ops.definition,
    dispatch_state: 'acknowledged', status: 'succeeded', error_code: '', attempt_id: null,
    execution_status: 'unknown', created_at: now, updated_at: now,
  };
  ops.byKey.set(payload.idempotency_key, { fingerprint: fp, receipt });
  ops.byOp.set(receipt.operation_id, receipt);
  return { status: 202, body: structuredClone(receipt) };
}

export async function handle({ method, path, body: requestBody, query = new URLSearchParams(), settings = {}, state = createState(settings) }) {
  if (!isApi(path)) return undefined;
  if (method !== 'GET') {
    if (method === 'POST' && state.operations && settings.dataset === 'platform-operations') return dispatchWorkflow(path, requestBody, state.operations);
    if (method === 'POST' && state.licenseQueue && settings.dataset === 'platform-licenses') return decideRequest(path, requestBody, state.licenseQueue);
    return { status: 403, body: { error_code: 'LAB_READ_ONLY' } };
  }
  const now = new Date().toISOString();
  let body;
  switch (path) {
    case '/platform/bff/v1/session': {
      const admin = settings.role === 'admin';
      body = { user_id: 'fixture', email: 'fixture@example.test', name: 'Fixture', email_verified: true, csrf_token: 'fixture', platform_admin: admin, caller_permissions: admin ? [...PLATFORM_ADMIN_PERMISSIONS] : [], maintenance_permissions: admin ? ['deployment.update_policy.manage', 'deployment.release_update.approve'] : [] };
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
    case '/platform/licenses/v1/requests': {
      if (!state.licenseQueue) return undefined;
      body = { requests: structuredClone(state.licenseQueue.requests) };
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
      const customer = state.customer;
      if (customer) {
        const members = /^\/platform\/organizations\/v1\/organizations\/([^/]+)\/memberships$/.exec(path);
        if (members) {
          if (decodeURIComponent(members[1]) !== customer.org) return { status: 404, body: { error_code: 'NOT_FOUND' } };
          return { status: 200, body: { memberships: structuredClone(customer.memberships), caller_permissions: [...customer.callerPermissions] } };
        }
        const orgByID = /^\/platform\/organizations\/v1\/organizations\/([^/]+)$/.exec(path);
        if (orgByID) {
          if (decodeURIComponent(orgByID[1]) !== customer.org) return { status: 404, body: { error_code: 'NOT_FOUND' } };
          return { status: 200, body: structuredClone(customer.organization) };
        }
      }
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
      const cards = state.deployment ? [state.deployment] : state.licenseQueue ? state.licenseQueue.cards : state.customer && state.customer.card ? [state.customer.card] : [];
      for (const card of cards) {
        const res = cardGet(path, card);
        if (res) return res;
      }
      // Direct-URL org resolution (admin PlatformOrganizationRoute → getOrganization).
      // The registry list carries full org records; deployment and license-queue cards
      // reference an org by id, so synthesize a minimal record for those.
      const match = /^\/platform\/organizations\/v1\/organizations\/([^/]+)$/.exec(path);
      if (!match) return undefined;
      const wanted = decodeURIComponent(match[1]);
      const listed = state.organizations.find(item => item.organization_id === wanted);
      if (listed) return { status: 200, body: structuredClone(listed) };
      if (cards.some(card => card.org === wanted)) {
        const named = state.licenseQueue ? state.licenseQueue.deployments.find(d => d.org === wanted)?.organization_name : null;
        return { status: 200, body: { organization_id: wanted, display_name: named ?? 'Example restaurant', slug: 'example-restaurant', status: 'active' } };
      }
      if (settings.dataset === 'platform-xl') return { status: 404, body: { error_code: 'NOT_FOUND' } };
      return undefined;
    }
  }
  return { status: 200, body };
}
