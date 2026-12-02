import type { Fetcher } from '../session/api';
import { boundedCounts as counts } from '../../shared/boundedCounts';

/** PlatformOverview — bounded server snapshot; inventory не является runtime health. */
export interface PlatformOverview {
  schema_version: 1;
  observed_at: string;
  organizations: { active: number; suspended: number; archived: number };
  hosts: { total: number; retired: number; fresh_agents: number };
  deployments: { active: number; maintenance: number; fresh_observations: number };
  operations: { queued: number; running: number; blocked: number; failed: number };
  coverage: Record<'runtime_health' | 'backups' | 'releases' | 'test_environments' | 'monitoring', 'unknown'>;
}

/** getPlatformOverview не вызывает customer APIs и не инициирует operations на чтении. */
export async function getPlatformOverview(fetcher: Fetcher = fetch): Promise<PlatformOverview> {
  const response = await fetcher('/platform/operations/v1/overview', { credentials: 'same-origin' });
  if (!response.ok) throw new Error('PLATFORM_OVERVIEW_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isOverview(value)) throw new Error('PLATFORM_OVERVIEW_UNAVAILABLE');
  return value;
}

function isOverview(value: unknown): value is PlatformOverview {
  if (!value || typeof value !== 'object') return false;
  const v = value as PlatformOverview;
  if (v.schema_version !== 1 || typeof v.observed_at !== 'string' || !Number.isFinite(Date.parse(v.observed_at)) || Date.parse(v.observed_at) > Date.now() + 30_000) return false;
  if (!counts(v.organizations, ['active', 'suspended', 'archived']) || !counts(v.hosts, ['total', 'retired', 'fresh_agents'])
    || !counts(v.deployments, ['active', 'maintenance', 'fresh_observations']) || !counts(v.operations, ['queued', 'running', 'blocked', 'failed'])) return false;
  if (!v.coverage || !['runtime_health', 'backups', 'releases', 'test_environments', 'monitoring'].every((key) => (v.coverage as Record<string, unknown>)[key] === 'unknown')) return false;
  return v.hosts.retired <= v.hosts.total && v.hosts.fresh_agents <= v.hosts.total - v.hosts.retired
    && v.deployments.fresh_observations <= v.deployments.active + v.deployments.maintenance;
}
