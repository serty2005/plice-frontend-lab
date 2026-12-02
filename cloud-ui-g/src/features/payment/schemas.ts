import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

// ManagedPaymentMethod — tenant-level Cloud master-data (POS-172), не
// привязан к конкретному ресторану. Built-in cash, card and other methods
// live only on Edge and are intentionally absent here. Точечное включение
// по ресторану — отдельная сущность RestaurantPaymentMethod.
export const managedPaymentMethodSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  kind: z.enum(['cash', 'card', 'other']),
  status: lifecycleStatusSchema,
  requires_provider: z.boolean(),
  provider_id: z.string().optional().default(''),
  accounting_tag: z.string().optional().default(''),
  affects_cash_drawer: z.boolean(),
  sort_order: z.number(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ManagedPaymentMethod = z.infer<typeof managedPaymentMethodSchema>;

// RestaurantPaymentMethod объединяет tenant-level способ оплаты с его
// enabled-статусом для конкретного ресторана (POS-172).
export const restaurantPaymentMethodSchema = managedPaymentMethodSchema.extend({
  restaurant_enabled: z.boolean(),
});

export type RestaurantPaymentMethod = z.infer<typeof restaurantPaymentMethodSchema>;
