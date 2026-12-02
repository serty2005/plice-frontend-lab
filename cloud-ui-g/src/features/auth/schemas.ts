import { z } from 'zod';

export const entitlementSnapshotSchema = z.object({
  tenant_id: z.string(),
  server_id: z.string(),
  version: z.number(),
  object_revision: z.number().optional().default(1),
  status: z.enum(['active', 'revoked']),
  entitlements: z.record(z.string(), z.boolean()),
  issued_at: z.string(),
  expires_at: z.string(),
});

export type EntitlementSnapshot = z.infer<typeof entitlementSnapshotSchema>;

// Проекция содержит только capabilities, разрешённые backend gate в указанной области.
export const capabilityProjectionSchema = z.object({
  scope: z.object({ tenant_id: z.string().trim().min(1), server_id: z.string().trim().min(1) }),
  generation: z.string().trim().min(1),
  server_now: z.iso.datetime({ offset: true }),
  valid_until: z.iso.datetime({ offset: true }),
  allowed: z.array(z.string().min(1)),
});
export type CapabilityProjection = z.infer<typeof capabilityProjectionSchema>;
