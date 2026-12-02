import { z } from 'zod';
import { lifecycleStatusSchema } from '../../shared/api/types';

// Supplier — tenant-level справочник поставщиков (POS-163/POS-166/POS-172),
// не привязан к конкретному ресторану.
export const supplierSchema = z.object({
  id: z.string(),
  name: z.string(),
  legal_name: z.string().optional().default(''),
  tax_id: z.string().optional().default(''),
  contact_name: z.string().optional().default(''),
  contact_phone: z.string().optional().default(''),
  contact_email: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  status: lifecycleStatusSchema,
  cloud_version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().optional(),
});

export type Supplier = z.infer<typeof supplierSchema>;

// SupplierPriceListItem — immutable запись append-only журнала закупочных
// цен: новая строка на каждое изменение цены, существующие не обновляются.
export const supplierPriceListItemSchema = z.object({
  id: z.string(),
  supplier_id: z.string(),
  catalog_item_id: z.string(),
  unit_code: z.string(),
  purchase_price_minor: z.number(),
  currency_code: z.string(),
  effective_date: z.string(),
  created_by_employee_id: z.string().optional().default(''),
  created_at: z.string(),
});

export type SupplierPriceListItem = z.infer<typeof supplierPriceListItemSchema>;
