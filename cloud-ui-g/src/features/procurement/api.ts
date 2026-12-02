import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { supplierSchema, Supplier, supplierPriceListItemSchema, SupplierPriceListItem } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listSuppliers(): Promise<Supplier[]> {
  return request('/master-data/suppliers', z.array(supplierSchema));
}

export function getSupplier(id: string): Promise<Supplier> {
  return request(`/master-data/suppliers/${encodeURIComponent(id)}`, supplierSchema);
}

export function createSupplier(payload: Payload): Promise<Supplier> {
  return post('/master-data/suppliers', supplierSchema, payload);
}

export function updateSupplier(id: string, payload: Payload): Promise<Supplier> {
  return patch(`/master-data/suppliers/${encodeURIComponent(id)}`, supplierSchema, payload);
}

export function archiveSupplier(id: string): Promise<Supplier> {
  return post(`/master-data/suppliers/${encodeURIComponent(id)}/archive`, supplierSchema, {});
}

export function listSupplierPriceListItems(supplierId: string): Promise<SupplierPriceListItem[]> {
  return request(`/master-data/suppliers/${encodeURIComponent(supplierId)}/price-list-items`, z.array(supplierPriceListItemSchema));
}

export function addSupplierPriceListItems(supplierId: string, payload: Payload): Promise<SupplierPriceListItem[]> {
  return post(`/master-data/suppliers/${encodeURIComponent(supplierId)}/price-list-items`, z.array(supplierPriceListItemSchema), payload);
}
