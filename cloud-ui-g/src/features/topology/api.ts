import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { Restaurant } from '../organization';
import { Warehouse } from '../inventory';
import { floorPlanSchema, FloorPlan, tableSchema, RestaurantTable, TableLayout, restaurantSectionSchema, RestaurantSection, temporalReferenceMutationSchema, TemporalReferenceMutation, salesPointSchema, SalesPoint } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listFloorPlans(restaurantId: string): Promise<FloorPlan[]> {
  return request(`/master-data/floor/floor-plans?${query(restaurantId)}`, z.array(floorPlanSchema));
}

export function createFloorPlan(payload: Payload): Promise<FloorPlan> {
  return post('/master-data/floor/floor-plans', floorPlanSchema, payload);
}

export function updateFloorPlan(id: string, payload: Payload): Promise<FloorPlan> {
  return patch(`/master-data/floor/floor-plans/${encodeURIComponent(id)}`, floorPlanSchema, payload);
}

export function archiveFloorPlan(id: string): Promise<FloorPlan> {
  return post(`/master-data/floor/floor-plans/${encodeURIComponent(id)}/archive`, floorPlanSchema, {});
}

export function listTables(restaurantId: string): Promise<RestaurantTable[]> {
  return request(`/master-data/floor/tables?${query(restaurantId)}`, z.array(tableSchema));
}

export function listRestaurantSections(restaurantId: string): Promise<RestaurantSection[]> {
  return request(`/master-data/restaurant-sections?${query(restaurantId)}`, z.array(restaurantSectionSchema));
}

export function createRestaurantSection(payload: Payload): Promise<RestaurantSection> {
  return post('/master-data/restaurant-sections', restaurantSectionSchema, payload);
}

export function updateRestaurantSection(id: string, payload: Payload): Promise<RestaurantSection> {
  return patch(`/master-data/restaurant-sections/${encodeURIComponent(id)}`, restaurantSectionSchema, payload);
}

export function createSectionWarehouseVersion(payload: Payload): Promise<TemporalReferenceMutation> {
  return post('/master-data/inventory/section-warehouse-versions', temporalReferenceMutationSchema, payload);
}

export function archiveRestaurantSection(id: string): Promise<RestaurantSection> {
  return post(`/master-data/restaurant-sections/${encodeURIComponent(id)}/archive`, restaurantSectionSchema, {});
}

export function listSalesPoints(restaurantId: string): Promise<SalesPoint[]> {
  return request(`/master-data/sales-points?${query(restaurantId)}`, z.array(salesPointSchema));
}

export function createSalesPoint(payload: Payload): Promise<SalesPoint> {
  return post('/master-data/sales-points', salesPointSchema, payload);
}

export function updateSalesPoint(id: string, payload: Payload): Promise<SalesPoint> {
  return patch(`/master-data/sales-points/${encodeURIComponent(id)}`, salesPointSchema, payload);
}

export function archiveSalesPoint(id: string): Promise<SalesPoint> {
  return post(`/master-data/sales-points/${encodeURIComponent(id)}/archive`, salesPointSchema, {});
}

export function createTable(payload: Payload): Promise<RestaurantTable> {
  return post('/master-data/floor/tables', tableSchema, payload);
}

export function updateTable(id: string, payload: Payload): Promise<RestaurantTable> {
  return patch(`/master-data/floor/tables/${encodeURIComponent(id)}`, tableSchema, payload);
}

export function archiveTable(id: string): Promise<RestaurantTable> {
  return post(`/master-data/floor/tables/${encodeURIComponent(id)}/archive`, tableSchema, {});
}

// updateTableLayout использует cloud_version CAS; неизвестный результат не повторяется автоматически.
export function updateTableLayout(id: string, layout: TableLayout, expectedVersion: number): Promise<RestaurantTable> {
  return patch(`/master-data/floor/tables/${encodeURIComponent(id)}/layout`, tableSchema, { ...layout, expected_version: expectedVersion });
}

export type TableLayoutChange = { id: string; layout: TableLayout; expectedVersion: number };

// updateTableLayouts сохраняет геометрию нескольких столов одним атомарным пакетом:
// конфликт версии любого стола отклоняет весь пакет (FLOOR_LAYOUT_CONFLICT) без
// частичного сохранения. Неизвестный результат не повторяется автоматически.
export function updateTableLayouts(restaurantId: string, changes: TableLayoutChange[]): Promise<RestaurantTable[]> {
  return patch('/master-data/floor/tables/layouts', z.array(tableSchema), {
    restaurant_id: restaurantId,
    tables: changes.map(change => ({ id: change.id, ...change.layout, expected_version: change.expectedVersion })),
  });
}
