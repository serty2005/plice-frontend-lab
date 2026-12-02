import { salesOverviewSchema, providerCommissionReportRowSchema, type ProviderCommissionReportRow } from './schemas';
import { settlementReportSchema, type SettlementReport } from './schemas';
import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { Category } from '../menu';
import { financialOperationProjectionSchema, FinancialOperationProjection, categorySalesSummarySchema, CategorySalesSummary, topSoldItemSchema, TopSoldItem, hourlyAverageRevenueSchema, HourlyAverageRevenue, cashSessionSummarySchema, CashSessionSummary, stockMoveSummarySchema, StockMoveSummary, salesKitchenSummarySchema, SalesKitchenSummary, kitchenTimingSummarySchema, KitchenTimingSummary, checkerActivationSummarySchema, CheckerActivationSummary } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export type FinancialOperationFilter = {
  restaurant_id: string;
  business_date_from?: string;
  business_date_to?: string;
  operation_type?: 'cancellation' | 'refund' | '';
  shift_id?: string;
  original_shift_id?: string;
  check_id?: string;
  limit?: number;
  offset?: number;
};

export type ReportingSalesFilter = {
  restaurant_id: string;
  business_date_from?: string;
  business_date_to?: string;
  sales_point_id?: string;
  limit?: number;
  offset?: number;
};

export type SummaryGroupBy = 'business_date' | 'event_type' | 'source_event_type' | 'catalog_item';

export type StockSummaryGroupBy = 'business_date' | 'catalog_item' | 'warehouse';

export type KitchenTimingGroupBy = 'business_date' | 'station';

export type OlapSummaryFilter = {
  restaurant_id: string;
  business_date_from?: string;
  business_date_to?: string;
  group_by?: SummaryGroupBy;
  limit?: number;
  offset?: number;
};

export type StockMoveSummaryFilter = {
  restaurant_id: string;
  business_date_from?: string;
  business_date_to?: string;
  catalog_item_id?: string;
  warehouse_id?: string;
  source_event_type?: string;
  group_by?: StockSummaryGroupBy;
  limit?: number;
  offset?: number;
};

export type KitchenTimingSummaryFilter = {
  restaurant_id: string;
  business_date_from?: string;
  business_date_to?: string;
  station_id?: string;
  group_by?: KitchenTimingGroupBy;
  limit?: number;
  offset?: number;
};

export function listFinancialOperations(filter: FinancialOperationFilter): Promise<FinancialOperationProjection[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.operation_type) params.set('operation_type', filter.operation_type);
  if (filter.shift_id?.trim()) params.set('shift_id', filter.shift_id.trim());
  if (filter.original_shift_id?.trim()) params.set('original_shift_id', filter.original_shift_id.trim());
  if (filter.check_id?.trim()) params.set('check_id', filter.check_id.trim());
  params.set('limit', String(filter.limit ?? 50));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/reporting/financial-operations?${params.toString()}`, z.array(financialOperationProjectionSchema));
}

export function listCheckerActivationSummary(restaurantId: string, occurredFrom?: string, occurredTo?: string) {
  const params = new URLSearchParams({ restaurant_id: restaurantId });
  if (occurredFrom) params.set('occurred_from', occurredFrom);
  if (occurredTo) params.set('occurred_to', occurredTo);
  return request(`/reporting/checker-activations?${params.toString()}`, z.array(checkerActivationSummarySchema));
}

export function listCategorySalesSummary(filter: ReportingSalesFilter): Promise<CategorySalesSummary[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.sales_point_id?.trim()) params.set('sales_point_id', filter.sales_point_id.trim());
  params.set('limit', String(filter.limit ?? 50));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/reporting/sales-breakdown/categories?${params.toString()}`, z.array(categorySalesSummarySchema));
}

export function listTopSoldItems(filter: ReportingSalesFilter): Promise<TopSoldItem[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.sales_point_id?.trim()) params.set('sales_point_id', filter.sales_point_id.trim());
  params.set('limit', String(filter.limit ?? 50));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/reporting/sales-breakdown/items?${params.toString()}`, z.array(topSoldItemSchema));
}

export function listHourlyAverageRevenue(filter: ReportingSalesFilter): Promise<HourlyAverageRevenue[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.sales_point_id?.trim()) params.set('sales_point_id', filter.sales_point_id.trim());
  params.set('limit', String(filter.limit ?? 24));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/reporting/sales-hourly?${params.toString()}`, z.array(hourlyAverageRevenueSchema));
}

export function listCashSessionSummary(filter: ReportingSalesFilter): Promise<CashSessionSummary[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.sales_point_id?.trim()) params.set('sales_point_id', filter.sales_point_id.trim());
  params.set('limit', String(filter.limit ?? 50));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/reporting/cash-session-summary?${params.toString()}`, z.array(cashSessionSummarySchema));
}

export function listSalesKitchenSummary(filter: OlapSummaryFilter): Promise<SalesKitchenSummary[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  params.set('group_by', filter.group_by ?? 'business_date');
  params.set('limit', String(filter.limit ?? 25));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/olap/sales-kitchen-summary?${params.toString()}`, z.array(salesKitchenSummarySchema));
}

export function listStockMoveSummary(filter: StockMoveSummaryFilter): Promise<StockMoveSummary[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.catalog_item_id?.trim()) params.set('catalog_item_id', filter.catalog_item_id.trim());
  if (filter.warehouse_id?.trim()) params.set('warehouse_id', filter.warehouse_id.trim());
  if (filter.source_event_type?.trim()) params.set('source_event_type', filter.source_event_type.trim());
  params.set('group_by', filter.group_by ?? 'catalog_item');
  params.set('limit', String(filter.limit ?? 25));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/olap/stock-move-summary?${params.toString()}`, z.array(stockMoveSummarySchema));
}

export function listKitchenTimingSummary(filter: KitchenTimingSummaryFilter): Promise<KitchenTimingSummary[]> {
  const params = new URLSearchParams();
  params.set('restaurant_id', filter.restaurant_id);
  if (filter.business_date_from) params.set('business_date_from', filter.business_date_from);
  if (filter.business_date_to) params.set('business_date_to', filter.business_date_to);
  if (filter.station_id?.trim()) params.set('station_id', filter.station_id.trim());
  params.set('group_by', filter.group_by ?? 'station');
  params.set('limit', String(filter.limit ?? 25));
  params.set('offset', String(filter.offset ?? 0));
  return request(`/olap/kitchen-timing-summary?${params.toString()}`, z.array(kitchenTimingSummarySchema));
}

/** Сводка ресторана за бизнес-даты; scope кассы к внешним деньгам не применяется. */
export function getSettlementReport(filter: ReportingSalesFilter): Promise<SettlementReport> {
  const params = new URLSearchParams({ restaurant_id: filter.restaurant_id, business_date_from: filter.business_date_from ?? '', business_date_to: filter.business_date_to ?? '' });
  return request(`/reporting/settlements?${params}`, settlementReportSchema);
}

/** Оценка и подтверждение в одной строке исходной заявки, независимо от кассы. */
export function listProviderCommissions(filter: ReportingSalesFilter, offset = 0): Promise<ProviderCommissionReportRow[]> {
  const params = new URLSearchParams({ restaurant_id: filter.restaurant_id, business_date_from: filter.business_date_from ?? '', business_date_to: filter.business_date_to ?? '', limit: '50', offset: String(offset) });
  return request(`/reporting/provider-commissions?${params}`, z.array(providerCommissionReportRowSchema));
}


/** Обзор и подробный sales report используют один серверный gross контракт. */
export type SalesOverviewFilter=ReportingSalesFilter & {business_date_from:string;business_date_to:string;currency_code?:string};
export function getSalesOverview(filter: SalesOverviewFilter, signal?: AbortSignal): Promise<import('./schemas').SalesOverview> {
 const params=new URLSearchParams({restaurant_id:filter.restaurant_id,business_date_from:filter.business_date_from,business_date_to:filter.business_date_to});
 if(filter.sales_point_id)params.set('sales_point_id',filter.sales_point_id);
 if(filter.currency_code)params.set('currency_code',filter.currency_code);
 params.set('limit',String(filter.limit??50));params.set('offset',String(filter.offset??0));
 return request(`/reporting/sales-overview?${params}`,salesOverviewSchema,{signal});
}
