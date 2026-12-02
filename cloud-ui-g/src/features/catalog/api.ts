import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { Restaurant } from '../organization';
import { catalogItemSchema, CatalogItem, catalogFolderSchema, CatalogFolder, folderParameterSchema, FolderParameter, catalogTagSchema, CatalogTag, analyticsCategorySchema, AnalyticsCategory, catalogItemTagSchema, CatalogItemTag } from './schemas';
import { Category } from '../menu';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listCatalogItems(restaurantId?: string): Promise<CatalogItem[]> {
  return request(`/master-data/catalog/items${optionalRestaurantQuery(restaurantId)}`, z.array(catalogItemSchema));
}

export function createCatalogItem(payload: Payload): Promise<CatalogItem> {
  return post('/master-data/catalog/items', catalogItemSchema, payload);
}

export function updateCatalogItem(id: string, payload: Payload): Promise<CatalogItem> {
  return patch(`/master-data/catalog/items/${encodeURIComponent(id)}`, catalogItemSchema, payload);
}

export function archiveCatalogItem(id: string): Promise<CatalogItem> {
  return post(`/master-data/catalog/items/${encodeURIComponent(id)}/archive`, catalogItemSchema, {});
}

export function listCatalogFolders(restaurantId?: string): Promise<CatalogFolder[]> {
  return request(`/master-data/catalog/folders${optionalRestaurantQuery(restaurantId)}`, z.array(catalogFolderSchema));
}

export function createCatalogFolder(payload: Payload): Promise<CatalogFolder> {
  return post('/master-data/catalog/folders', catalogFolderSchema, payload);
}

export function updateCatalogFolder(id: string, payload: Payload): Promise<CatalogFolder> {
  return patch(`/master-data/catalog/folders/${encodeURIComponent(id)}`, catalogFolderSchema, payload);
}

export function archiveCatalogFolder(id: string): Promise<CatalogFolder> {
  return post(`/master-data/catalog/folders/${encodeURIComponent(id)}/archive`, catalogFolderSchema, {});
}

export function listFolderParameters(restaurantId: string): Promise<FolderParameter[]> {
  return request(`/master-data/catalog/folder-parameters?${query(restaurantId)}`, z.array(folderParameterSchema));
}

export function createFolderParameter(payload: Payload): Promise<FolderParameter> {
  return post('/master-data/catalog/folder-parameters', folderParameterSchema, payload);
}

export function updateFolderParameter(id: string, payload: Payload): Promise<FolderParameter> {
  return patch(`/master-data/catalog/folder-parameters/${encodeURIComponent(id)}`, folderParameterSchema, payload);
}

export function listCatalogTags(restaurantId?: string): Promise<CatalogTag[]> {
  return request(`/master-data/catalog/tags${optionalRestaurantQuery(restaurantId)}`, z.array(catalogTagSchema));
}

export function listAnalyticsCategories(): Promise<AnalyticsCategory[]> {
  return request('/master-data/catalog/analytics-categories', z.array(analyticsCategorySchema));
}

export function createAnalyticsCategory(payload: Payload): Promise<AnalyticsCategory> {
  return post('/master-data/catalog/analytics-categories', analyticsCategorySchema, payload);
}

export function updateAnalyticsCategory(id: string, payload: Payload): Promise<AnalyticsCategory> {
  return patch(`/master-data/catalog/analytics-categories/${encodeURIComponent(id)}`, analyticsCategorySchema, payload);
}

export function createCatalogTag(payload: Payload): Promise<CatalogTag> {
  return post('/master-data/catalog/tags', catalogTagSchema, payload);
}

export function updateCatalogTag(id: string, payload: Payload): Promise<CatalogTag> {
  return patch(`/master-data/catalog/tags/${encodeURIComponent(id)}`, catalogTagSchema, payload);
}

export function assignCatalogItemTag(payload: Payload): Promise<CatalogItemTag> {
  return post('/master-data/catalog/item-tags', catalogItemTagSchema, payload);
}

export function listCatalogItemTags(restaurantId?: string): Promise<CatalogItemTag[]> {
  return request(`/master-data/catalog/item-tags${optionalRestaurantQuery(restaurantId)}`, z.array(catalogItemTagSchema));
}
