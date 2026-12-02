import { z } from 'zod';

export const inventoryReplayJobSummarySchema = z.object({
  id: z.string(),
  status: z.string(),
  trigger_type: z.string(),
  trigger_command_id: z.string().optional().default(''),
  trigger_reference_id: z.string().optional().default(''),
  target_source_revision: z.number(),
  dirty_business_date_local: z.string().optional().default(''),
  dirty_occurred_at: z.string().optional(),
});

// Полная безопасная проекция existing replay feed; internal failure causes
// в ответ не входят, оператор видит только стабильные codes/message keys.
export const inventoryReplayJobSchema = inventoryReplayJobSummarySchema.extend({
  restaurant_id: z.string(), generation_id: z.string().optional().default(''),
  dirty_from: z.object({ business_date_local: z.string().optional().default(''), occurred_at: z.string().optional().default('') }),
  affected_document_count: z.number(), affected_catalog_item_count: z.number(),
  affected_warehouse_count: z.number(), attempts: z.number(),
  failure_code: z.string().optional().default(''), failure_message_key: z.string().optional().default(''),
  created_at: z.string(), started_at: z.string().optional().default(''), finished_at: z.string().optional().default(''),
});
export type InventoryReplayJob = z.infer<typeof inventoryReplayJobSchema>;

export const inventoryCalculationSummarySchema = z.object({
  restaurant_id: z.string(),
  source_revision: z.number(),
  active_source_revision: z.number(),
  status: z.string(),
  dirty_business_date_local: z.string().optional().default(''),
  dirty_occurred_at: z.string().optional(),
  last_failure_code: z.string().optional().default(''),
  last_failure_message_key: z.string().optional().default(''),
  updated_at: z.string(),
});

export const stopListEntrySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  catalog_item_id: z.string(),
  available_quantity: z.number().nullable().optional(),
  source: z.string(),
  reason: z.string().optional().default(''),
  active: z.boolean(),
  cloud_version: z.number().optional(),
  updated_at: z.string(),
});

export type StopListEntry = z.infer<typeof stopListEntrySchema>;

export const warehouseSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  is_default: z.boolean(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Warehouse = z.infer<typeof warehouseSchema>;

export const inventoryDocumentHeaderSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  warehouse_id: z.string(),
  destination_warehouse_id: z.string().optional().default(''),
  type: z.enum(['SALE', 'RETURN', 'WASTE', 'PRODUCTION', 'PURCHASE', 'INVENTORY_COUNT', 'TRANSFER']),
  status: z.enum(['unposted', 'posted', 'deleted']),
  origin: z.enum(['edge', 'cloud', 'system']),
  source_event_id: z.string().optional().default(''),
  source_event_type: z.string().optional().default(''),
  source_aggregate_id: z.string().optional().default(''),
  captured_by_employee_id: z.string().optional().default(''),
  captured_by_device_id: z.string().optional().default(''),
  approved_by_employee_id: z.string().optional().default(''),
  approved_at: z.string().optional(),
  is_system_approval: z.boolean(),
  posted_by_employee_id: z.string().optional().default(''),
  posted_at: z.string().optional(),
  deleted_at: z.string().optional(),
  business_date_local: z.string(),
  occurred_at: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  active_posting_cycle_id: z.string().optional().default(''),
  current_revision_number: z.number(),
  approved_revision_number: z.number().nullable().optional(),
  content_hash: z.string().optional().default(''),
  check_id: z.string().optional().default(''),
  order_id: z.string().optional().default(''),
  order_line_id: z.string().optional().default(''),
  kitchen_section_id: z.string().optional().default(''),
  source_warehouse_id: z.string().optional().default(''),
  supplier_id: z.string().optional().default(''),
  supplier_name_snapshot: z.string().optional().default(''),
  external_number: z.string().optional().default(''),
  external_date: z.string().optional().default(''),
  currency_code: z.string().optional().default(''),
  reason_code: z.string().optional().default(''),
  reason_text: z.string().optional().default(''),
  count_scope: z.string().optional().default(''),
});

export type InventoryDocumentHeader = z.infer<typeof inventoryDocumentHeaderSchema>;

export const inventoryDocumentLineSchema = z.object({
  id: z.string(),
  document_id: z.string(),
  document_revision_number: z.number(),
  line_number: z.number(),
  catalog_item_id: z.string(),
  entered_quantity: z.string(),
  entered_unit_code: z.string(),
  unit_cost_minor: z.number(),
  total_cost_minor: z.number(),
  currency_code: z.string().optional().default(''),
  supplier_line_ref: z.string().optional().default(''),
  reason_code: z.string().optional().default(''),
  created_at: z.string(),
  line_kind: z.enum(['entered', 'sold_item', 'sold_modifier', 'production_output']).optional().default('entered'),
  order_line_id: z.string().optional().default(''),
  modifier_option_id: z.string().optional().default(''),
});

export type InventoryDocumentLine = z.infer<typeof inventoryDocumentLineSchema>;

export const inventoryPostingCycleSchema = z.object({
  id: z.string(),
  document_id: z.string(),
  document_revision_number: z.number(),
  cycle_number: z.number(),
  posted_by_employee_id: z.string().optional().default(''),
  is_system_posting: z.boolean(),
  posted_at: z.string(),
  reversal_of_cycle_id: z.string().optional().default(''),
  ledger_entry_count: z.number(),
  created_at: z.string(),
});

export type InventoryPostingCycle = z.infer<typeof inventoryPostingCycleSchema>;

export const inventoryDocumentDetailSchema = z.object({
  header: inventoryDocumentHeaderSchema,
  lines: z.array(inventoryDocumentLineSchema),
  posting_cycles: z.array(inventoryPostingCycleSchema),
});

export type InventoryDocumentDetail = z.infer<typeof inventoryDocumentDetailSchema>;

export const inventoryDocumentRevisionMetadataSchema = z.object({
  revision_number: z.number(),
  content_hash: z.string(),
  created_at: z.string(),
});

// PATCH append revision возвращает current detail и metadata именно созданной
// immutable revision; approval_reset сообщает UI о снятом active approval.
export const inventoryDocumentRevisionUpdateSchema = inventoryDocumentDetailSchema.extend({
  revision: inventoryDocumentRevisionMetadataSchema,
  approval_reset: z.boolean(),
});

export type InventoryDocumentRevisionUpdate = z.infer<typeof inventoryDocumentRevisionUpdateSchema>;

export const inventoryRecipeSnapshotRefSchema = z.object({
  catalog_item_id: z.string(),
  recipe_version_id: z.string(),
  content_hash: z.string(),
  yield_quantity: z.string(),
  yield_unit: z.string(),
});

export type InventoryRecipeSnapshotRef = z.infer<typeof inventoryRecipeSnapshotRefSchema>;

export const inventoryLedgerEntrySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  warehouse_id: z.string().optional().default(''),
  stock_document_id: z.string(),
  source_event_id: z.string(),
  source_event_type: z.string(),
  catalog_item_id: z.string(),
  order_line_id: z.string().optional().default(''),
  movement_type: z.string(),
  quantity: z.string(),
  unit_code: z.string(),
  unit_cost_minor: z.number(),
  total_cost_minor: z.number(),
  costing_status: z.string(),
  occurred_at: z.string(),
  business_date_local: z.string(),
  created_at: z.string(),
  recipe_snapshot_refs: z.array(inventoryRecipeSnapshotRefSchema).optional().default([]),
});

export type InventoryLedgerEntry = z.infer<typeof inventoryLedgerEntrySchema>;

export const inventoryStockBalanceSchema = z.object({
  restaurant_id: z.string(),
  warehouse_id: z.string(),
  catalog_item_id: z.string(),
  quantity_on_hand: z.string(),
  unit_code: z.string(),
  costing_status: z.string(),
  needs_recalculation: z.boolean(),
  last_movement_at: z.string(),
  business_date_to: z.string(),
});

export type InventoryStockBalance = z.infer<typeof inventoryStockBalanceSchema>;

export const inventoryValuationStateSchema = z.object({
  restaurant_id: z.string(),
  warehouse_id: z.string(),
  catalog_item_id: z.string(),
  unit_code: z.string(),
  quantity_on_hand: z.string(),
  total_value_minor: z.string(),
  average_unit_cost_minor: z.string(),
  cost_basis_complete: z.boolean().optional().default(false),
  frozen_unit_cost_minor: z.string(),
  is_frozen: z.boolean(),
  last_ledger_entry_id: z.string(),
  last_occurred_at: z.string().nullable().optional(),
  revision_count: z.number(),
  updated_at: z.string(),
});

export type InventoryValuationState = z.infer<typeof inventoryValuationStateSchema>;

export const inventoryRecalculationJobSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  trigger_type: z.string(),
  trigger_event_id: z.string().optional().default(''),
  trigger_command_id: z.string().optional().default(''),
  status: z.string(),
  business_date_from: z.string(),
  business_date_to: z.string(),
  affected_catalog_item_count: z.number(),
  affected_warehouse_count: z.number(),
  total_steps: z.number(),
  completed_steps: z.number(),
  failure_code: z.string().optional().default(''),
  failure_message_key: z.string().optional().default(''),
  created_at: z.string(),
  started_at: z.string().nullable().optional(),
  finished_at: z.string().nullable().optional(),
  updated_at: z.string(),
});

export type InventoryRecalculationJob = z.infer<typeof inventoryRecalculationJobSchema>;

export const inventoryProblemSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  source: z.enum(['event_queue', 'document_processing']),
  event_id: z.string(),
  event_type: z.string(),
  aggregate_id: z.string().optional().default(''),
  stock_document_id: z.string().optional().default(''),
  attempts: z.number().optional().default(0),
  max_attempts: z.number().optional().default(0),
  failure_code: z.string(),
  message_key: z.string(),
  occurred_at: z.string(),
  failed_at: z.string(),
});

export type InventoryProblem = z.infer<typeof inventoryProblemSchema>;

// Состояние пересчета живого склада ресторана. is_stale — backend-производное
// значение: UI не выводит его из revision-полей самостоятельно.
export const inventoryCalculationStateSchema = z.object({
  restaurant_id: z.string(),
  source_revision: z.number(),
  active_generation_id: z.string().optional().default(''),
  active_source_revision: z.number(),
  dirty_from: z.object({
    business_date_local: z.string().optional().default(''),
    occurred_at: z.string().optional().default(''),
  }).optional().default({ business_date_local: '', occurred_at: '' }),
  status: z.string(),
  last_successful_at: z.string().optional().default(''),
  last_failure_code: z.string().optional().default(''),
  last_failure_message_key: z.string().optional().default(''),
  updated_at: z.string().optional().default(''),
  is_stale: z.boolean().optional().default(false),
});

export type InventoryCalculationState = z.infer<typeof inventoryCalculationStateSchema>;
