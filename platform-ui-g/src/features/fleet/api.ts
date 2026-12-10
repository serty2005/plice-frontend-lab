import type { Fetcher } from '../session/api';

/** FleetNode содержит только безопасное наблюдение Edge, переданное сервером. */
export interface FleetNode {
  external_node_id: string;
  display_name: string;
  node_type: string;
  lifecycle_state: string;
  last_seen_at: string | null;
  reported_edge_version: string;
  sync_health: string;
  paired: boolean;
  observed_at: string;
}

/** getFleetNodes читает только authorized deployment scope, без pairing credentials. */
export async function getFleetNodes(organizationID: string, deploymentID: string, fetcher: Fetcher = fetch): Promise<FleetNode[]> {
  const response = await fetcher(`/platform/fleet/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}/nodes`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('FLEET_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('nodes' in value) || !Array.isArray(value.nodes) || !value.nodes.every(isNode)) throw new Error('FLEET_UNAVAILABLE');
  return value.nodes;
}

function isNode(value: unknown): value is FleetNode {
  if (!value || typeof value !== 'object') return false;
  const node = value as Record<string, unknown>;
  return ['external_node_id', 'display_name', 'node_type', 'lifecycle_state', 'reported_edge_version', 'sync_health', 'observed_at'].every((key) => typeof node[key] === 'string')
    && typeof node.paired === 'boolean' && (node.last_seen_at === null || typeof node.last_seen_at === 'string');
}
