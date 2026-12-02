import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

export const pricingPolicySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  kind: z.enum(['discount', 'surcharge']),
  scope: z.string(),
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number().optional().default(0),
  value_basis_points: z.number().optional().default(0),
  application_index: z.number(),
  calculation_mode: z.enum(['ordered', 'named_basis']).optional().default('ordered'),
  calculation_basis: z.string().optional().default(''),
  application_phase: z.string().optional().default(''),
  include_previous_fees: z.boolean().optional().default(false),
  fee_tax_behavior: z.enum(['none', 'inherit_line_profile']).optional().default('none'),
  manual: z.boolean(),
  requires_permission: z.string().optional().default(''),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type PricingPolicy = z.infer<typeof pricingPolicySchema>;

export const deliveryScheduleIntervalSchema = z.object({
  weekday: z.number(),
  start: z.string(),
  end: z.string(),
});

export const deliveryScheduleExceptionSchema = z.object({
  date: z.string(),
  closed: z.boolean(),
  intervals: z.array(deliveryScheduleIntervalSchema).optional().default([]),
});

// Конфигурация приёма delivery/pickup (DG-05) приходит плоскими полями той же
// настройки ресторана; значения по умолчанию совпадают с backend defaults.
export const restaurantDeliverySettingsSchema = z.object({
  restaurant_id: z.string(),
  revision: z.number(),
  delivery_fee_enabled: z.boolean(),
  delivery_fee_policy_id: z.string().optional().default(''),
  split_discounts_proportionally: z.boolean().optional().default(false),
  delivery_auto_accept_enabled: z.boolean().optional().default(false),
  ordering_enabled: z.boolean().optional().default(false),
  ordering_paused: z.boolean().optional().default(false),
  fulfillment_modes: z.array(z.enum(['delivery', 'pickup'])).optional().default([]),
  pickup_preparation_minutes: z.number().nullable().optional().default(null),
  // Пороги очереди и пределы перегрузки (минуты 0…1440, null — правило выключено).
  alert_intake_wait_warn_minutes: z.number().nullable().optional().default(null),
  alert_release_late_minutes: z.number().nullable().optional().default(null),
  alert_prepare_warn_minutes: z.number().nullable().optional().default(null),
  alert_courier_wait_warn_minutes: z.number().nullable().optional().default(null),
  alert_pickup_wait_warn_minutes: z.number().nullable().optional().default(null),
  alert_handover_overdue_grace_minutes: z.number().nullable().optional().default(null),
  prep_override_max_extra_minutes: z.number().nullable().optional().default(null),
  prep_override_max_duration_minutes: z.number().nullable().optional().default(null),
  schedule: z.object({
    intervals: z.array(deliveryScheduleIntervalSchema).optional().default([]),
    date_exceptions: z.array(deliveryScheduleExceptionSchema).optional().default([]),
  }).optional().default({ intervals: [], date_exceptions: [] }),
  updated_at: z.string(),
});

export type DeliveryScheduleInterval = z.infer<typeof deliveryScheduleIntervalSchema>;
export type DeliveryScheduleException = z.infer<typeof deliveryScheduleExceptionSchema>;

export type RestaurantDeliverySettings = z.infer<typeof restaurantDeliverySettingsSchema>;

export const taxProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  tax_exempt: z.boolean(),
  currency_code: z.string().optional().default(''),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type TaxProfile = z.infer<typeof taxProfileSchema>;

export const taxRuleSchema = z.object({
  id: z.string(),
  tax_profile_id: z.string(),
  name: z.string(),
  kind: z.enum(['percentage', 'fixed']),
  mode: z.enum(['exclusive', 'inclusive']),
  rate_basis_points: z.number(),
  amount_minor: z.number().optional().default(0),
  calculation_moment: z.enum(['before_discounts_surcharges', 'after_discounts_surcharges', 'final_order_total']),
  priority: z.number(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type TaxRule = z.infer<typeof taxRuleSchema>;

export const pricingAssignmentSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  pricing_policy_id: z.string(),
  enabled: z.boolean(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type PricingAssignment = z.infer<typeof pricingAssignmentSchema>;

export const taxProfileAssignmentSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  tax_profile_id: z.string(),
  enabled: z.boolean(),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type TaxProfileAssignment = z.infer<typeof taxProfileAssignmentSchema>;

export const pricingPolicyPackageSchema = z.object({
  node_device_id: z.string(),
  restaurant_id: z.string(),
  sync_mode: z.string(),
  full_snapshot_reason: z.string().optional().default(''),
  cloud_version: z.number(),
  payload_json: z.object({
    tax_profiles: z.array(z.record(z.string(), z.unknown())).default([]),
    tax_rules: z.array(z.record(z.string(), z.unknown())).default([]),
    service_charge_rules: z.array(z.record(z.string(), z.unknown())).default([]),
    pricing_policies: z.array(z.record(z.string(), z.unknown())).default([]),
  }),
});

export type PricingPolicyPackage = z.infer<typeof pricingPolicyPackageSchema>;

// Справочник причин отмены доставки (tenant-level): код стабилен, названия на трёх языках,
// stock_disposition — признак решения о списании (в v1 без сторно склада).
export const deliveryCancelReasonSchema = z.object({
  id: z.string(),
  code: z.string(),
  name_ru: z.string(),
  name_en: z.string(),
  name_id: z.string(),
  stock_disposition: z.enum(['write_off', 'no_write_off', 'ask']),
  requires_comment: z.boolean(),
  active: z.boolean(),
  sort_order: z.number(),
  cloud_version: z.number(),
});
export type DeliveryCancelReason = z.infer<typeof deliveryCancelReasonSchema>;
