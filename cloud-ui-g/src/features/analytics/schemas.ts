import { z } from 'zod';

export const financialOperationProjectionSchema = z.object({
  settlement_scope: z.enum(["restaurant", "external"]).optional(),
  compensation_id: z.string().optional(), origin_payment_id: z.string().optional(), evidence_id: z.string().optional(),
  operation_id: z.string(),
  edge_operation_id: z.string(),
  event_id: z.string(),
  receipt_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  node_device_id: z.string().optional(),
  client_device_id: z.string().optional(),
  actor_employee_id: z.string().optional(),
  session_id: z.string().optional(),
  shift_id: z.string(),
  original_shift_id: z.string(),
  check_id: z.string(),
  precheck_id: z.string(),
  operation_type: z.enum(['cancellation', 'refund']),
  operation_kind: z.string(),
  amount: z.number(),
  discount_total: z.number().optional().default(0),
  surcharge_total: z.number().optional().default(0),
  tax_total: z.number().optional().default(0),
  currency: z.string(),
  business_date_local: z.string(),
  inventory_disposition: z.string(),
  reason: z.string(),
  created_by_employee_id: z.string().optional(),
  approved_by_employee_id: z.string().optional(),
  operation_created_at: z.string(),
  occurred_at: z.string(),
  cloud_received_at: z.string(),
  raw_payload_sha256_hex: z.string(),
});

export type FinancialOperationProjection = z.infer<typeof financialOperationProjectionSchema>;

export const categorySalesSummarySchema = z.object({
  category_id: z.string().optional().default(''),
  category_name: z.string(),
  catalog_item_kind: z.string().optional().default(''),
  quantity: z.number(),
  revenue_minor: z.number(),
  currency: z.string(),
  share_basis_points: z.number(),
});

export type CategorySalesSummary = z.infer<typeof categorySalesSummarySchema>;

export const topSoldItemSchema = z.object({
  catalog_item_id: z.string(),
  menu_item_id: z.string().optional().default(''),
  name: z.string(),
  quantity: z.number(),
  revenue_minor: z.number(),
  currency: z.string(),
  share_basis_points: z.number(),
});

export type TopSoldItem = z.infer<typeof topSoldItemSchema>;

export const hourlyAverageRevenueSchema = z.object({
  hour_local: z.string(),
  check_count: z.number(),
  total_revenue_minor: z.number(),
  average_revenue_minor: z.number(),
  currency: z.string(),
});

export type HourlyAverageRevenue = z.infer<typeof hourlyAverageRevenueSchema>;

export const cashSessionSummarySchema = z.object({
  cash_session_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  shift_id: z.string(),
  sales_point_id: z.string(),
  business_date_local: z.string(),
  status: z.string(),
  opened_at: z.string(),
  closed_at: z.string().optional(),
  opened_by_employee_id: z.string(),
  closed_by_employee_id: z.string().optional(),
  opening_cash_amount: z.number(),
  expected_cash_amount: z.number(),
  actual_cash_amount: z.number().optional(),
  difference_amount: z.number().optional(),
  check_count: z.number(),
  order_count: z.number(),
  currency: z.string(),
});

export type CashSessionSummary = z.infer<typeof cashSessionSummarySchema>;

export const stockMoveSummarySchema = z.object({
  group_by: z.string(),
  group_key: z.string(),
  business_date_local: z.string().optional().default(''),
  catalog_item_id: z.string().optional().default(''),
  warehouse_id: z.string().optional().default(''),
  move_count: z.number(),
  in_quantity: z.string(),
  out_quantity: z.string(),
  net_quantity: z.string(),
  total_cost_minor: z.number(),
  first_occurred_at: z.string().optional(),
  last_occurred_at: z.string().optional(),
});

export type StockMoveSummary = z.infer<typeof stockMoveSummarySchema>;

export const salesKitchenSummarySchema = z.object({
  group_by: z.string(),
  group_key: z.string(),
  business_date_local: z.string().optional().default(''),
  event_type: z.string().optional().default(''),
  source_event_type: z.string().optional().default(''),
  catalog_item_id: z.string().optional().default(''),
  event_count: z.number(),
  stock_move_count: z.number(),
  sale_event_count: z.number(),
  kitchen_event_count: z.number(),
  out_quantity: z.string(),
  in_quantity: z.string(),
  net_quantity: z.string(),
  total_cost_minor: z.number(),
  first_occurred_at: z.string().optional(),
  last_occurred_at: z.string().optional(),
});

export type SalesKitchenSummary = z.infer<typeof salesKitchenSummarySchema>;

export const kitchenTimingSummarySchema = z.object({
  group_by: z.string(),
  group_key: z.string(),
  business_date_local: z.string().optional().default(''),
  station_id: z.string().optional().default(''),
  ticket_count: z.number(),
  accepted_count: z.number(),
  started_count: z.number(),
  ready_count: z.number(),
  served_count: z.number(),
  avg_accept_to_ready_seconds: z.number(),
  avg_start_to_ready_seconds: z.number(),
  avg_ready_to_served_seconds: z.number(),
  first_status_changed_at: z.string().optional(),
  last_status_changed_at: z.string().optional(),
});

export type KitchenTimingSummary = z.infer<typeof kitchenTimingSummarySchema>;

export const checkerActivationSummarySchema = z.object({
  section_id: z.string(),
  section_name: z.string(),
  activation_count: z.number(),
  check_count: z.number(),
  denied_count: z.number(),
  last_occurred_at: z.string().nullable().optional(),
});

export type CheckerActivationSummary = z.infer<typeof checkerActivationSummarySchema>;

// Суммы приходят в minor units; frontend не суммирует Check и Payment.
export const settlementReportSchema = z.object({
  sales: z.array(z.object({ currency: z.string(), check_count: z.number().int().nonnegative().safe(), gross_minor: z.number().int().nonnegative().safe() })),
  settlements: z.array(z.object({
    settlement_scope: z.enum(['restaurant', 'external']), method: z.string(), currency: z.string(),
    captured_minor: z.number().int().nonnegative().safe(), refunded_minor: z.number().int().nonnegative().safe(),
    voided_minor: z.number().int().nonnegative().safe(), net_minor: z.number().int().safe(),
  })),
  pending_compensations_count: z.number().int().nonnegative().safe(),
});
export type SettlementReport = z.infer<typeof settlementReportSchema>;

/** Подтверждение документа сотрудником сохраняет явное происхождение суммы. */
export const providerCommissionReportRowSchema = z.object({
  order_id: z.string(), restaurant_id: z.string(), source_connection_id: z.string(), status: z.string(), currency: z.string(),
  guest_total_minor: z.number().int().safe().nonnegative(), estimated_provider_commission_minor: z.number().int().safe().nonnegative(), provider_commission_minor: z.number().int().safe().nonnegative(),
  confirmation: z.object({ id: z.string(), amount_minor: z.number().int().safe().nonnegative(), currency: z.string(), provider_id: z.string(), merchant_account_id: z.string(), document_reference: z.string(), confirmed_at: z.string(), recorded_at: z.string(), actor_employee_id: z.string(), source: z.literal('operator_verified_provider') }).nullable(),
});
export type ProviderCommissionReportRow = z.infer<typeof providerCommissionReportRowSchema>;


const exactSalesMoney = {currency_code:z.string(),currency_minor_unit_digits:z.number().int().min(0).max(4),gross_minor:z.string().regex(/^\d+$/)};
/** Полные gross итоги и строки одного snapshot принятых Cloud событий. */
export const salesOverviewSchema = z.object({
 definition_version:z.string(),quality:z.literal('accepted_events_snapshot'),computed_at:z.string(),last_received_at:z.string().nullable(),scope:z.record(z.string(),z.unknown()),
 totals:z.array(z.object({...exactSalesMoney,check_count:z.number().int().nonnegative().safe(),average_check_minor:z.string().nullable()})),
 daily:z.array(z.object({...exactSalesMoney,business_date_local:z.string(),check_count:z.number().int().nonnegative().safe(),average_check_minor:z.string().nullable()})),
 categories:z.array(z.object({...exactSalesMoney,category_id:z.string(),category_name:z.string(),share_basis_points:z.number().int()})).optional().default([]),
 items:z.array(z.object({...exactSalesMoney,check_id:z.string(),event_id:z.string(),restaurant_id:z.string(),sales_point_id:z.string(),business_date_local:z.string(),created_at:z.string()})),
 total_count:z.number().int().nonnegative(),next_offset:z.number().nullable(),issues:z.array(z.object({code:z.string(),count:z.number()})),
});
export type SalesOverview = z.infer<typeof salesOverviewSchema>;
