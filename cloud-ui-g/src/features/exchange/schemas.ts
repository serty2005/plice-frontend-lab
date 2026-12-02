import { z } from 'zod';

export const masterDataPackageSchema = z.object({
  stream_name: z.string(),
  node_device_id: z.string().optional().default(''),
  restaurant_id: z.string().optional().default(''),
  sync_mode: z.string(),
  full_snapshot_reason: z.string().optional().default(''),
  cloud_version: z.number(),
  checkpoint_token: z.string().optional().default(''),
  cloud_updated_at: z.string().optional(),
  payload_json: z.unknown(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type MasterDataPackage = z.infer<typeof masterDataPackageSchema>;

export const syncGapRecordSchema = z.object({
  id: z.string(),
  producer_id: z.string(),
  producer_epoch_id: z.string(),
  node_device_id: z.string(),
  restaurant_id: z.string(),
  from_sequence: z.number(),
  to_sequence: z.number(),
  status: z.string(),
  continuity_status: z.string(),
  highest_seen_sequence: z.number(),
  contiguous_received_through: z.number(),
  diagnostic_snapshot_id: z.string().optional().default(''),
  diagnostic_snapshot_json: z.unknown().optional(),
  incident_id: z.string(),
  resolved_by_employee_id: z.string().optional().default(''),
  resolution_reason: z.string().optional().default(''),
  resolution_command_id: z.string().optional().default(''),
  resolution_audit_id: z.string().optional().default(''),
  resolution_diagnostic_id: z.string().optional().default(''),
  created_at: z.string(),
  updated_at: z.string(),
  resolved_at: z.string().optional(),
});

export type SyncGapRecord = z.infer<typeof syncGapRecordSchema>;

// StreamDeliveryStatus сохраняет authoritative ACK и hash verification каждого
// потока: версии разных потоков нельзя сравнивать как одну общую ревизию.
export const streamDeliveryStatusSchema = z.object({
  stream_name: z.string(),
  package_id: z.string().optional(),
  status: z.enum(['pending', 'offered', 'applied', 'verified', 'failed']),
  verification_status: z.enum(['pending', 'verified', 'diverged']),
  cloud_revision: z.number(),
  edge_applied_revision: z.number(),
  lag: z.number(),
  last_offered_at: z.string().optional(),
  applied_at: z.string().optional(),
  verified_at: z.string().optional(),
  last_error_code: z.string().optional(),
  apply_rejection: z.object({
    package_id: z.string(),
    revision: z.number(),
    code: z.enum(['SYNC_PACKAGE_APPLY_FAILED', 'SYNC_SAME_REVISION_HASH_MISMATCH']),
    last_edge_applied_revision: z.number(),
    last_cloud_verified_revision: z.number().optional(),
    retry_pending: z.boolean(),
    received_at: z.string(),
  }).optional(),
});
export type StreamDeliveryStatus = z.infer<typeof streamDeliveryStatusSchema>;

export const deliveryStatusSchema = z.object({
  node_device_id: z.string(),
  restaurant_id: z.string(),
  status: z.enum(['pending', 'synced', 'error']),
  cloud_version: z.number(),
  edge_ack_version: z.number(),
  streams: z.array(streamDeliveryStatusSchema).default([]),
  lag: z.number(),
  last_sync_at: z.string().optional(),
  last_error_code: z.string().optional(),
  consecutive_failures: z.number(),
  next_retry_at: z.string().optional(),
  updated_at: z.string(),
});

export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;

export const distributionSummarySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  version: z.number(),
  status: z.string(),
  cloud_version: z.number(),
  published_at: z.string(),
  published_by: z.string(),
  package_sha256: z.string(),
  counts: z.record(z.string(), z.number()),
  deliveries: z.array(deliveryStatusSchema).default([]),
});

export type DistributionSummary = z.infer<typeof distributionSummarySchema>;
