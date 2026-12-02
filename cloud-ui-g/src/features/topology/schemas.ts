import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

export const floorPlanSchema = z.object({
  section_ids: z.array(z.string()),
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type FloorPlan = z.infer<typeof floorPlanSchema>;

// TableLayout — Cloud-owned процентная геометрия, nullable целиком до размещения.
export const tableLayoutSchema = z.object({
  x_percent: z.string(), y_percent: z.string(), width_percent: z.string(), height_percent: z.string(),
  shape: z.enum(['rectangle', 'circle']), rotation_degrees: z.number().int(),
});
export type TableLayout = z.infer<typeof tableLayoutSchema>;

export const tableSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  floor_plan_id: z.string().optional().default(''),
  section_id: z.string(),
  name: z.string(),
  seats: z.number(),
  layout: tableLayoutSchema.nullable().optional().default(null),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type RestaurantTable = z.infer<typeof tableSchema>;

export const restaurantSectionSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  mode: z.enum(['hall_section', 'kitchen_workshop', 'entrance']),
  floor_plan_id: z.string().optional().default(''),
  warehouse_id: z.string().optional().default(''),
  access_tag_id: z.string().optional().default(''),
  is_default: z.boolean(),
  is_active: z.boolean(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type RestaurantSection = z.infer<typeof restaurantSectionSchema>;

export const temporalReferenceMutationSchema = z.object({
  effective_business_date_local: z.string(),
  source_revision: z.number(),
  replay_job: z.object({ id: z.string(), status: z.string() }).nullable().optional(),
});

export type TemporalReferenceMutation = z.infer<typeof temporalReferenceMutationSchema>;

export const salesPointSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  analytics_tag: z.string(),
  default_table_id: z.string(),
  edge_node_device_id: z.string().optional().default(''),
  is_active: z.boolean(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type SalesPoint = z.infer<typeof salesPointSchema>;
