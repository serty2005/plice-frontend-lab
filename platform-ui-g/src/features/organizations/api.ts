import type { Fetcher } from '../session/api';

/** Organization — безопасная projection организации, доступной текущей сессии. */
export interface Organization {
  id: string;
  name: string;
  status: string;
  slug?: string;
}

/** Membership — active PlatformCP role assignments without OIDC or secrets. */
export interface Membership {
  userId: string;
  roles: string[];
  email?: string;
}

export interface CreateFirstOrganizationInput {
  name: string;
  idempotencyKey: string;
  csrfToken: string;
}

/** OrganizationPage — одна scoped страница; total относится к текущему фильтру. */
export interface OrganizationPage {
  organizations: Organization[];
  total: number;
  nextCursor: string;
  observedAt: string;
}

/** OrganizationPageQuery задаёт только закрытые read selectors, не scope authority. */
export interface OrganizationPageQuery {
  limit: number;
  q?: string;
  status?: string;
  sort?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  cursor?: string;
}

/** getOrganizationPage не читает следующие страницы автоматически. */
export async function getOrganizationPage(query: OrganizationPageQuery, fetcher: Fetcher = fetch): Promise<OrganizationPage> {
  const selectors = new URLSearchParams({ limit: String(query.limit) });
  for (const name of ['q', 'status', 'sort', 'order', 'cursor'] as const) {
    if (query[name]) selectors.set(name, query[name]);
  }
  const response = await fetcher(`/platform/organizations/v1/organizations?${selectors}`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('ORGANIZATIONS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isOrganizationPageResponse(value, query.limit)) throw new Error('ORGANIZATIONS_UNAVAILABLE');
  return { organizations: value.organizations.map(organizationProjection), total: value.total, nextCursor: value.next_cursor, observedAt: value.observed_at };
}

/** getOrganization читает exact authorized target без полного registry. */
export async function getOrganization(id: string, fetcher: Fetcher = fetch): Promise<Organization> {
  const response = await fetcher(`/platform/organizations/v1/organizations/${encodeURIComponent(id)}`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('ORGANIZATIONS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isOrganizationResponse(value)) throw new Error('ORGANIZATIONS_UNAVAILABLE');
  return organizationProjection(value);
}

/** MembershipsResult объединяет member projection и caller_permissions одного BFF-ответа. */
export interface MembershipsResult {
  memberships: Membership[];
  callerPermissions: string[];
}

/** getMemberships читает membership projection и caller_permissions в уже выбранном organization scope. */
export async function getMemberships(organizationID: string, fetcher: Fetcher = fetch): Promise<MembershipsResult> {
  const response = await fetcher(`/platform/organizations/v1/organizations/${encodeURIComponent(organizationID)}/memberships`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('MEMBERSHIPS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isMembershipsResponse(value)) throw new Error('MEMBERSHIPS_UNAVAILABLE');
  return {
    memberships: value.memberships.map((membership) => ({ userId: membership.user_id, roles: membership.roles, ...(membership.email === undefined ? {} : { email: membership.email }) })),
    callerPermissions: value.caller_permissions,
  };
}

/** createFirstOrganization запускает server-authorized bootstrap для подтверждённой BFF identity. */
export async function createFirstOrganization(input: CreateFirstOrganizationInput, fetcher: Fetcher = fetch): Promise<Organization> {
  const response = await fetcher('/platform/organizations/v1/organizations', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': input.csrfToken },
    body: JSON.stringify({ display_name: input.name, idempotency_key: input.idempotencyKey }),
  });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('ORGANIZATION_BOOTSTRAP_REJECTED');
  if (!response.ok) throw new Error('ORGANIZATION_BOOTSTRAP_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isOrganizationResponse(value)) throw new Error('ORGANIZATION_BOOTSTRAP_UNAVAILABLE');
  return organizationProjection(value);
}

type OrganizationsResponse = { organizations: OrganizationResponse[] };
type OrganizationPageResponse = OrganizationsResponse & { total: number; next_cursor: string; observed_at: string };
type OrganizationResponse = { organization_id: string; display_name: string; status: string; slug?: string };
type MembershipsResponse = { memberships: Array<{ user_id: string; roles: string[]; email?: string }>; caller_permissions: string[] };

function isOrganizationsResponse(value: unknown): value is OrganizationsResponse {
  return !!value && typeof value === 'object' && Array.isArray((value as { organizations?: unknown }).organizations) && (value as { organizations: unknown[] }).organizations.every(isOrganizationResponse);
}

function isOrganizationPageResponse(value: unknown, limit: number): value is OrganizationPageResponse {
  if (!isOrganizationsResponse(value)) return false;
  const page = value as Partial<OrganizationPageResponse>;
  if (!Number.isSafeInteger(page.total) || page.total! < value.organizations.length || value.organizations.length > limit) return false;
  if (typeof page.next_cursor !== 'string' || page.next_cursor.length > 2048) return false;
  if (typeof page.observed_at !== 'string' || !Number.isFinite(Date.parse(page.observed_at))) return false;
  return value.organizations.every((item) => ['active', 'suspended', 'archived'].includes(item.status));
}

function isMembershipsResponse(value: unknown): value is MembershipsResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as { memberships?: unknown; caller_permissions?: unknown };
  return Array.isArray(item.memberships)
    && item.memberships.every((entry) => !!entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).user_id === 'string' && ((entry as Record<string, unknown>).email === undefined || typeof (entry as Record<string, unknown>).email === 'string') && Array.isArray((entry as Record<string, unknown>).roles) && (entry as { roles: unknown[] }).roles.every((role) => typeof role === 'string'))
    && Array.isArray(item.caller_permissions) && item.caller_permissions.every((permission) => typeof permission === 'string');
}

function isOrganizationResponse(value: unknown): value is OrganizationResponse {
  return !!value && typeof value === 'object' && ['organization_id', 'display_name', 'status'].every((key) => typeof (value as Record<string, unknown>)[key] === 'string') && ((value as Record<string, unknown>).slug === undefined || typeof (value as Record<string, unknown>).slug === 'string');
}

function organizationProjection(value: OrganizationResponse): Organization {
  return { id: value.organization_id, name: value.display_name, status: value.status, ...(value.slug === undefined ? {} : { slug: value.slug }) };
}
