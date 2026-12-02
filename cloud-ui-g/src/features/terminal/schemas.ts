import { z } from 'zod';

export const edgeDeviceStatusSchema = z.enum(['pending', 'assigned', 'rejected', 'expired', 'unassigned', 'revoked']);

// TST-10: Cloud-owned terminal lifecycle, независимый от edgeDeviceStatusSchema
// (connectivity/token state). active разрешает POS работу; deactivated временно
// запрещает sync, сохраняя assignment; archived необратим и скрывает terminal.
export const terminalLifecycleStateSchema = z.enum(['active', 'deactivated', 'archived']);

export const restaurantEdgeNodeSchema = z.object({
  id: z.string(),
  restaurant_id: z.string().optional().default(''),
  node_device_id: z.string(),
  display_name: z.string(),
  status: edgeDeviceStatusSchema,
  app_version: z.string().optional(),
  display_name_version: z.number().optional().default(1),
  lifecycle_state: terminalLifecycleStateSchema.optional().default('active'),
  deactivated_at: z.string().optional(),
  archived_at: z.string().optional(),
  last_seen_at: z.string().optional(),
  assigned_at: z.string().optional(),
  revoked_at: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type RestaurantEdgeNode = z.infer<typeof restaurantEdgeNodeSchema>;

export const unassignedEdgeNodeSchema = z.object({
  id: z.string(),
  node_device_id: z.string(),
  claimed_cloud_url: z.string(),
  display_name: z.string(),
  app_version: z.string(),
  status: edgeDeviceStatusSchema,
  first_seen_at: z.string(),
  last_seen_at: z.string(),
  assigned_restaurant_id: z.string().optional().default(''),
  assigned_at: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UnassignedEdgeNode = z.infer<typeof unassignedEdgeNodeSchema>;

export const assignDeviceResultSchema = z.object({
  node_device_id: z.string(),
  restaurant_id: z.string(),
  status: edgeDeviceStatusSchema,
  snapshot_url: z.string(),
  display_name: z.string().optional().default(''),
  display_name_version: z.number().optional().default(1),
  lifecycle_state: terminalLifecycleStateSchema.optional().default('active'),
});

export type AssignDeviceResult = z.infer<typeof assignDeviceResultSchema>;

export const assignmentStatusSchema = z.object({
  node_device_id: z.string(),
  status: edgeDeviceStatusSchema,
  restaurant_id: z.string().optional().default(''),
  cloud_url: z.string().optional().default(''),
  snapshot_url: z.string().optional().default(''),
  display_name: z.string().optional().default(''),
  display_name_version: z.number().optional().default(1),
  lifecycle_state: terminalLifecycleStateSchema.optional().default('active'),
});

export type AssignmentStatus = z.infer<typeof assignmentStatusSchema>;

export const pairingCodeResultSchema = z.object({
  pairing_code: z.string(),
  pairing_id: z.string(),
  restaurant_id: z.string(),
  display_name: z.string().optional().default(''),
  expires_at: z.string(),
});

export type PairingCodeResult = z.infer<typeof pairingCodeResultSchema>;

// TST-10: Cloud-owned rename/lifecycle actions.
export const renameTerminalResultSchema = restaurantEdgeNodeSchema;

export type RenameTerminalResult = z.infer<typeof renameTerminalResultSchema>;

export const terminalLifecycleResultSchema = restaurantEdgeNodeSchema;

export type TerminalLifecycleResult = z.infer<typeof terminalLifecycleResultSchema>;

export const edgeEventSchema = z.object({
  cloud_receipt_id: z.string(),
  idempotency_key: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  command_id: z.string(),
  event_id: z.string(),
  edge_event_id: z.string(),
  event_type: z.string(),
  aggregate_type: z.string(),
  aggregate_id: z.string(),
  envelope_version: z.string(),
  occurred_at: z.string(),
  cloud_received_at: z.string(),
  raw_payload_sha256_hex: z.string(),
});

export type EdgeEvent = z.infer<typeof edgeEventSchema>;

export type TerminalLifecycleState = z.infer<typeof terminalLifecycleStateSchema>;
