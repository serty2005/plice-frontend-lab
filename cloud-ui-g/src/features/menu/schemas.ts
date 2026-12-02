import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';
import { salePropertiesSchema } from '../../shared/api/saleProperties';

export const menuItemSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  catalog_item_id: z.string().min(1).nullable(),
  sale_properties: salePropertiesSchema.optional(),
  source_connection_id: z.string().optional().default(''),
  category_id: z.string().optional().default(''),
  tag_id: z.string().optional().default(''),
  tax_profile_id: z.string().optional().default(''),
  name: z.string(),
  price: z.number(),
  currency: z.string(),
  status: lifecycleStatusSchema,
  runtime_status: z.string().optional().default('available'),
  availability_json: z.string(),
  station_routing_key: z.string().optional().default(''),
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type MenuItem = z.infer<typeof menuItemSchema>;

export const categorySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  status: lifecycleStatusSchema,
  sort_order: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Category = z.infer<typeof categorySchema>;
