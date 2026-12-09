// Synthetic read-only projections, based on the Platform Playwright fixtures.
const id = (prefix, n) => `${prefix}-0000-7000-8000-${String(n).padStart(12, '0')}`;
export function createState(settings = {}) {
  const count = ({ empty: 0, minimal: 1, large: 30, stress: 150, partial: 3, 'platform-xl': 500 })[settings.dataset] ?? 1;
  return {
    organizations: Array.from({ length: count }, (_, i) => ({ organization_id: id('019a7000', i + 19), display_name: settings.dataset === 'platform-xl' ? `${['Кофейня Север', 'Bistro Meridian', 'Семейный ресторан Уют', 'The Long Table Kitchen and Bakery'][i % 4]} ${String(i + 1).padStart(3, '0')}` : i ? `Example restaurant ${i + 1}` : 'Example restaurant', slug: `example-restaurant-${i + 1}`, status: 'active' })),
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
export function isApi(path) { return path === '/platform' || path.startsWith('/platform/'); }

export async function handle({ method, path, query = new URLSearchParams(), settings = {}, state = createState(settings) }) {
  if (!isApi(path)) return undefined;
  if (method !== 'GET') return { status: 403, body: { error_code: 'LAB_READ_ONLY' } };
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
      const stamp = '2026-11-18T08:01:00Z';
      const rows = state.organizations.map((organization, index) => ({
        incident_id: id('019ab000', index + 1), organization_id: organization.organization_id,
        deployment_id: id('019ab100', index + 1), state: 'open', severity: index % 2 ? 'info' : 'warning',
        opened_at: stamp, resolved_at: null, recorded_at: stamp, updated_at: stamp,
      }));
      const result = page(settings.scenario === 'empty' ? [] : rows, query);
      body = { schema_version: 1, coverage: 'unknown', incidents: result.items, observed_at: stamp, next_cursor: result.next_cursor };
      break;
    }
    default: {
      const match = /^\/platform\/organizations\/v1\/organizations\/([^/]+)$/.exec(path);
      if (!match || settings.dataset !== 'platform-xl') return undefined;
      const organization = state.organizations.find(item => item.organization_id === decodeURIComponent(match[1]));
      return organization ? { status: 200, body: structuredClone(organization) } : { status: 404, body: { error_code: 'NOT_FOUND' } };
    }
  }
  return { status: 200, body };
}
