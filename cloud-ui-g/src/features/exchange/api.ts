import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { masterDataPackageSchema, MasterDataPackage, syncGapRecordSchema, SyncGapRecord, deliveryStatusSchema, DeliveryStatus, distributionSummarySchema, DistributionSummary } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function getMasterDataPackage(streamName: string, nodeDeviceId: string): Promise<MasterDataPackage | null> {
  return requestOptional(
    `/provisioning/master-data/${encodeURIComponent(streamName)}?node_device_id=${encodeURIComponent(nodeDeviceId)}`,
    masterDataPackageSchema,
  );
}

export function getDistributionState(restaurantId: string): Promise<DistributionSummary | null> {
  return requestOptional(
    `/restaurants/${encodeURIComponent(restaurantId)}/master-data/publication-state`,
    distributionSummarySchema,
  );
}

export function listDeliveryStatuses(restaurantId: string) {
  return request(
    `/restaurants/${encodeURIComponent(restaurantId)}/master-data/delivery-status`,
    z.array(deliveryStatusSchema),
  );
}

export function listSyncGaps(restaurantId: string, nodeDeviceId = '', status = 'open', limit = 50): Promise<SyncGapRecord[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', restaurantId);
  params.set('status', status);
  params.set('limit', String(limit));
  if (nodeDeviceId.trim()) params.set('node_device_id', nodeDeviceId.trim());
  return request(`/sync/gaps?${params.toString()}`, z.array(syncGapRecordSchema));
}

export function createSyncGapDiagnostic(gapId: string, payload: Payload): Promise<SyncGapRecord> {
  return post(`/sync/gaps/${encodeURIComponent(gapId)}/diagnostics`, syncGapRecordSchema, payload);
}

export function resolveSyncGap(gapId: string, payload: Payload): Promise<SyncGapRecord> {
  return post(`/sync/gaps/${encodeURIComponent(gapId)}/resolve`, syncGapRecordSchema, payload);
}
