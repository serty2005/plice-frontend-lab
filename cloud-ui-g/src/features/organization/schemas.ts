import { z } from "zod";

export const restaurantStatusSchema = z.enum(["active", "archived"]);

export const restaurantSchema = z.object({
  id: z.string(),
  name: z.string(),
  timezone: z.string(),
  country_code: z.string().optional(),
  currency: z.string(),
  legal_entity_ids: z.array(z.string()).optional(),
  legal_entities_revision: z.number().int().nonnegative().optional(),
  business_day_mode: z.string(),
  business_day_boundary_local_time: z.string(),
  status: restaurantStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type Restaurant = z.infer<typeof restaurantSchema>;

export const kitchenPrintTimingSchema = z.enum([
  "on_add",
  "on_payment_start",
  "on_order_closed",
]);
export type KitchenPrintTiming = z.infer<typeof kitchenPrintTimingSchema>;

// POS-поведение ресторана: kitchen_print_timing синхронизируется с Edge с приоритетом
// Edge (null — значение Edge ещё не получено), role_layouts_enabled принадлежит Cloud.
export const posBehaviorSchema = z.object({
  restaurant_id: z.string(),
  kitchen_print_timing: kitchenPrintTimingSchema.nullable(),
  kitchen_print_timing_source: z.enum(["cloud", "edge"]).optional(),
  kitchen_print_timing_node_device_id: z.string().optional(),
  kitchen_print_timing_changed_by: z.string().optional(),
  kitchen_print_timing_changed_at: z.string().optional(),
  role_layouts_enabled: z.boolean(),
  revision: z.number(),
});

export type POSBehavior = z.infer<typeof posBehaviorSchema>;
