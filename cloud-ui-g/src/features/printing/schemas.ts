import { z } from 'zod';

export const printerTypeSchema = z.enum(['tcp', 'usb']);

export type PrinterType = z.infer<typeof printerTypeSchema>;

export const printerCodepageSchema = z.enum(['', 'cp437', 'cp866']);

export type PrinterCodepage = z.infer<typeof printerCodepageSchema>;

export const paperCutTypeSchema = z.enum(['full', 'partial']);

export type PaperCutType = z.infer<typeof paperCutTypeSchema>;

export const printerSchema = z.object({
  id: z.string(),
  org_id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  type: printerTypeSchema,
  address: z.string().optional().default(''),
  port: z.number().nullable().optional(),
  codepage: printerCodepageSchema,
  paper_cut_type: paperCutTypeSchema,
  cpl: z.number(),
  is_active: z.boolean(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Printer = z.infer<typeof printerSchema>;

export const printerConflictSchema = z.object({
  id: z.string(), printer_id: z.string(), restaurant_id: z.string(), mutation_id: z.string(),
  node_device_id: z.string(), base_revision: z.number(), cloud_revision: z.number(),
  cloud_snapshot: z.unknown(), edge_snapshot: z.unknown(), status: z.enum(['open', 'resolved']),
  resolution: z.enum(['cloud', 'edge', 'merge']).optional(), resolved_revision: z.number().optional(),
  resolved_by: z.string().optional(), created_at: z.string(), resolved_at: z.string().optional(),
});

export type PrinterConflict = z.infer<typeof printerConflictSchema>;

export const receiptTemplateDocumentTypeSchema = z.enum([
  'precheck',
  'check_nonfiscal',
  'ticket',
  'kitchen_service',
  'report',
  'cash_in_out',
  'acceptance',
]);

export type ReceiptTemplateDocumentType = z.infer<typeof receiptTemplateDocumentTypeSchema>;

export const receiptTemplateSchema = z.object({
  id: z.string(),
  org_id: z.string(),
  restaurant_id: z.string().optional().default(''),
  document_type: receiptTemplateDocumentTypeSchema,
  name: z.string(),
  description: z.string().optional().default(''),
  content: z.string(),
  level: z.number(),
  cpl: z.number(),
  printer_class: z.string(),
  is_default: z.boolean(),
  is_system: z.boolean().optional().default(false),
  version: z.number(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ReceiptTemplate = z.infer<typeof receiptTemplateSchema>;

/** Только чтение принятого назначения с Edge; адреса принтера не раскрываются. */
export const sectionPrintRouteSchema = z.object({
 id:z.string(),restaurant_id:z.string(),section_id:z.string(),printer_id:z.string(),printer_name:z.string(),node_device_id:z.string(),edge_name:z.string(),origin:z.literal('edge_override'),is_active:z.boolean(),source_updated_at:z.string(),cloud_received_at:z.string(),
});
export type SectionPrintRoute = z.infer<typeof sectionPrintRouteSchema>;
