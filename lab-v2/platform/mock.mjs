// Synthetic read-only projections, based on the Platform Playwright fixtures.
const id = (prefix, n) => `${prefix}-0000-7000-8000-${String(n).padStart(12, '0')}`;
export function createState(settings = {}) {
  const count = ({ empty: 0, minimal: 1, large: 30, stress: 150, partial: 3 })[settings.dataset] ?? 1;
  return {
    organizations: Array.from({ length: count }, (_, i) => ({ organization_id: id('019a7000', i + 19), display_name: i ? `Example restaurant ${i + 1}` : 'Example restaurant', slug: `example-restaurant-${i + 1}`, status: 'active' })),
  };
}
function page(rows, query) {
  const requested = Number(query.get('limit')) || 25;
  const limit = Math.max(1, Math.min(100, requested));
  const cursor = query.get('cursor') || '0';
  const offset = /^\d+$/.test(cursor) ? Number(cursor) : 0;
  return { items: rows.slice(offset, offset + limit), total: rows.length, next_cursor: offset + limit < rows.length ? String(offset + limit) : '' };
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
      const result = page(rows, query);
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
    default:
      return undefined;
  }
  return { status: 200, body };
}
