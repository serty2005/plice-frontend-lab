import type { Fetcher } from '../session/api';

/** Organization — безопасная projection организации, доступной текущей сессии. */
export interface Organization {
  id: string;
  name: string;
  status: string;
  slug?: string;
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

type OrganizationsResponse = { organizations: OrganizationResponse[] };
type OrganizationPageResponse = OrganizationsResponse & { total: number; next_cursor: string; observed_at: string };
type OrganizationResponse = { organization_id: string; display_name: string; status: string; slug?: string };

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

function isOrganizationResponse(value: unknown): value is OrganizationResponse {
  return !!value && typeof value === 'object' && ['organization_id', 'display_name', 'status'].every((key) => typeof (value as Record<string, unknown>)[key] === 'string') && ((value as Record<string, unknown>).slug === undefined || typeof (value as Record<string, unknown>).slug === 'string');
}

function organizationProjection(value: OrganizationResponse): Organization {
  return { id: value.organization_id, name: value.display_name, status: value.status, ...(value.slug === undefined ? {} : { slug: value.slug }) };
}
