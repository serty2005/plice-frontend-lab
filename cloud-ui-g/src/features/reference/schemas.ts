import { z } from 'zod';

export const currencySchema = z.object({
  currency_code: z.number(),
  alpha_code: z.string(),
  display_name: z.string(),
  symbol: z.string(),
  minor_unit_digits: z.number(),
  locale: z.string(),
  curr_basic_name: z.string(),
  curr_add_name: z.string(),
  show_add: z.boolean(),
  show_currency_basic_name: z.boolean(),
  active: z.boolean(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Currency = z.infer<typeof currencySchema>;

export const measurementUnitSchema = z.object({
  code: z.string(),
  dimension: z.string().optional().default(''),
  canonical_unit_code: z.string().optional().default(''),
  is_multiple: z.boolean().optional().default(false),
  precision_digits: z.number().optional().default(0),
  display_name: z.string().optional().default(''),
  active: z.boolean(),
  is_system: z.boolean(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type MeasurementUnit = z.infer<typeof measurementUnitSchema>;

export const numeratorConfigSchema = z.object({
  id: z.string(),
  target_type: z.string(),
  restaurant_id: z.string().optional().default(''),
  template: z.string(),
  reset_policy: z.enum(['never', 'yearly', 'monthly']),
  active: z.boolean(),
  // Ревизия растёт при смене шаблона/политики/блока и фиксируется в выданных узлам блоках.
  revision: z.number().optional().default(1),
  // Параметры блочной выдачи есть только у delivery_order.
  block_size: z.number().nullish().transform((value) => value ?? null),
  block_low_water: z.number().nullish().transform((value) => value ?? null),
  created_at: z.string(),
  updated_at: z.string(),
});

export const numberPreviewSchema = z.object({
  code: z.string(),
  short_code: z.string(),
  period_bucket: z.string().optional().default(''),
});
export type NumberPreview = z.infer<typeof numberPreviewSchema>;

export type NumberPreviewRequest = {
  target_type: string;
  template: string;
  restaurant_id?: string;
  order_type?: 'D' | 'P';
  sequence?: number;
};

export type NumeratorConfig = z.infer<typeof numeratorConfigSchema>;
