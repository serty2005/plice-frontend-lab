import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

export const ticketValidityModeSchema = z.enum(['cash_session', 'business_date', 'absolute_date']);

export type TicketValidityMode = z.infer<typeof ticketValidityModeSchema>;

export const catalogItemStockRoleSchema = z.enum(['stock_leaf', 'recipe_required', 'non_inventory']);

export type CatalogItemStockRole = z.infer<typeof catalogItemStockRoleSchema>;

export const catalogItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['dish', 'good', 'semi_finished', 'service']),
  folder_id: z.string().optional().default(''),
  name: z.string(),
  sku: z.string(),
  base_unit: z.string(),
  base_unit_weight_grams: z.string().optional().default(''),
  stock_role: catalogItemStockRoleSchema,
  quarantined: z.boolean().optional().default(false),
  stock_base_unit_code: z.string(),
  accounting_category: z.string().optional().default(''),
  qr_confirmation_enabled: z.boolean().optional().default(false),
  single_unit_per_line: z.boolean().optional().default(false),
  validity_mode: ticketValidityModeSchema.optional(),
  validity_expires_at: z.string().optional(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type CatalogItem = z.infer<typeof catalogItemSchema>;

export const catalogFolderSchema = z.object({
  id: z.string(),
  parent_id: z.string().optional().default(''),
  name: z.string(),
  sort_order: z.number(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type CatalogFolder = z.infer<typeof catalogFolderSchema>;

export const folderParameterSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  folder_id: z.string(),
  parameter_key: z.string(),
  value_type: z.string(),
  value_json: z.string(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type FolderParameter = z.infer<typeof folderParameterSchema>;

export const catalogTagSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type CatalogTag = z.infer<typeof catalogTagSchema>;

export const analyticsCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type AnalyticsCategory = z.infer<typeof analyticsCategorySchema>;

export const catalogItemTagSchema = z.object({
  catalog_item_id: z.string(),
  tag_id: z.string(),
  cloud_version: z.number(),
  created_at: z.string(),
});

export type CatalogItemTag = z.infer<typeof catalogItemTagSchema>;
