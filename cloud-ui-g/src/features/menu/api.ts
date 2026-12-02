import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { CatalogItem } from '../catalog';
import { menuItemSchema, MenuItem, categorySchema, Category } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listMenuItems(restaurantId: string): Promise<MenuItem[]> {
  return request(`/master-data/menu/items?${query(restaurantId)}`, z.array(menuItemSchema));
}

// listMenuItemsByCatalogItem использует tenant-level read model backend, а не
// fan-out запросов по ресторанам из UI.
export function listMenuItemsByCatalogItem(catalogItemId: string): Promise<MenuItem[]> {
  return request(`/master-data/menu/items?catalog_item_id=${encodeURIComponent(catalogItemId)}`, z.array(menuItemSchema));
}

export function listMenuCategories(restaurantId: string): Promise<Category[]> {
  return request(`/master-data/menu/categories?${query(restaurantId)}`, z.array(categorySchema));
}

export function createMenuCategory(payload: Payload): Promise<Category> {
  return post('/master-data/menu/categories', categorySchema, payload);
}

export function updateMenuCategory(id: string, payload: Payload): Promise<Category> {
  return patch(`/master-data/menu/categories/${encodeURIComponent(id)}`, categorySchema, payload);
}

export function archiveMenuCategory(id: string): Promise<Category> {
  return post(`/master-data/menu/categories/${encodeURIComponent(id)}/archive`, categorySchema, {});
}

export function createMenuItem(payload: Payload): Promise<MenuItem> {
  return post('/master-data/menu/items', menuItemSchema, payload);
}

export function updateMenuItem(id: string, payload: Payload): Promise<MenuItem> {
  return patch(`/master-data/menu/items/${encodeURIComponent(id)}`, menuItemSchema, payload);
}

export function archiveMenuItem(id: string): Promise<MenuItem> {
  return post(`/master-data/menu/items/${encodeURIComponent(id)}/archive`, menuItemSchema, {});
}

// Документ «Изменение меню» (POS-167): атомарный batch create/update
// нескольких menu items. currency_code в payload не передается — сервер
// всегда выставляет валюту ресторана (тот же принцип, что и PURCHASE
// документы, POS-165).
export function bulkChangeMenuItems(payload: Payload): Promise<MenuItem[]> {
  return post('/master-data/menu/items/bulk-change', z.array(menuItemSchema), payload);
}
