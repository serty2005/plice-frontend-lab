import { z } from 'zod';

export const salePropertiesSchema = z.object({
  version: z.literal(1),
  unit_code: z.string().min(1),
  item_type: z.enum(['dish', 'good', 'semi_finished', 'service']),
  financial_line_kind: z.literal('item'),
  single_unit_per_line: z.boolean(),
  qr_confirmation_enabled: z.boolean(),
  validity_mode: z.enum(['cash_session', 'business_date', 'absolute_date']).optional(),
  validity_expires_at: z.string().optional(),
});
