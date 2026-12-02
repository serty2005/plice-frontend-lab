import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

export const modifierGroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: lifecycleStatusSchema,
  required: z.boolean(),
  min_count: z.number(),
  max_count: z.number(),
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type ModifierGroup = z.infer<typeof modifierGroupSchema>;

export const modifierOptionSchema = z.object({
  id: z.string(),
  modifier_group_id: z.string(),
  linked_catalog_item_id: z.string().optional(),
  name: z.string(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type ModifierOption = z.infer<typeof modifierOptionSchema>;

/** Назначение общей группы ресторану и её версия защищают изменение от lost update. */
export const modifierAssignmentSchema = z.object({
  id: z.string(), modifier_group_id: z.string(), restaurant_id: z.string(),
  active: z.boolean(), version: z.number(), created_at: z.string(), updated_at: z.string(),
});
export type ModifierAssignment = z.infer<typeof modifierAssignmentSchema>;

/** Только существующая запись цены делает опцию доступной; нулевая сумма допустима. */
export const modifierOptionPriceSchema = z.object({
  id: z.string(), modifier_option_id: z.string(), restaurant_id: z.string(),
  price_minor: z.number(), currency: z.string(), version: z.number(), created_at: z.string(), updated_at: z.string(),
});
export type ModifierOptionPrice = z.infer<typeof modifierOptionPriceSchema>;

export const modifierBindingSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  modifier_group_id: z.string(),
  target_type: z.enum(['menu_item', 'catalog_item', 'folder', 'tag']),
  target_id: z.string(),
  sort_order: z.number(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type ModifierBinding = z.infer<typeof modifierBindingSchema>;
