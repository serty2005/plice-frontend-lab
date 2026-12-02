import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { CatalogItem } from '../catalog';
import { RecipeVersion, recipeVersionViewSchema, RecipeVersionView, recipeFeedItemSchema, RecipeFeedItem, recipePreviewResultSchema, RecipePreviewResult, recipeApprovalResultSchema, RecipeApprovalResult } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listRecipeFeed(restaurantId: string, filters: { state?: string; query?: string; owner_kind?: string } = {}): Promise<RecipeFeedItem[]> {
  const params = new URLSearchParams({ restaurant_id: restaurantId, limit: '100' });
  if (filters.state) params.set('state', filters.state);
  if (filters.query) params.set('query', filters.query);
  if (filters.owner_kind) params.set('owner_kind', filters.owner_kind);
  return request(`/master-data/recipes/feed?${params}`, z.array(recipeFeedItemSchema));
}

export function getRecipeVersion(id: string): Promise<RecipeVersionView> {
  return request(`/master-data/recipes/versions/${encodeURIComponent(id)}`, recipeVersionViewSchema);
}

// listRecipeVersions возвращает историю версий владельца: активную, архивные и
// рабочую. Порядок и применимость версии определяет backend.
export function listRecipeVersions(restaurantId: string, ownerCatalogItemId: string): Promise<RecipeVersionView[]> {
  const params = new URLSearchParams({ restaurant_id: restaurantId, owner_catalog_item_id: ownerCatalogItemId, limit: '100' });
  return request(`/master-data/recipes/versions?${params}`, z.array(recipeVersionViewSchema));
}

export function createRecipeVersionDraft(payload: Payload): Promise<RecipeVersionView> {
  return post('/master-data/recipes/versions/drafts', recipeVersionViewSchema, payload);
}

export function updateRecipeVersionDraft(id: string, payload: Payload): Promise<RecipeVersionView> {
  return patch(`/master-data/recipes/versions/${encodeURIComponent(id)}`, recipeVersionViewSchema, payload);
}

export function previewRecipeVersion(payload: Payload): Promise<RecipePreviewResult> {
  return post('/master-data/recipes/versions/preview', recipePreviewResultSchema, payload);
}

export function submitRecipeVersion(id: string, reason = ''): Promise<unknown> {
  return post(`/master-data/recipes/versions/${encodeURIComponent(id)}/submit`, z.unknown(), { reason });
}

export function approveRecipeVersion(id: string, payload: Payload): Promise<RecipeApprovalResult> {
  return post(`/master-data/recipes/versions/${encodeURIComponent(id)}/approve`, recipeApprovalResultSchema, payload);
}

export function requestChangesRecipeVersion(id: string, payload: Payload): Promise<RecipeVersionView> {
  return post(`/master-data/recipes/versions/${encodeURIComponent(id)}/request-changes`, recipeVersionViewSchema, payload);
}

export function rejectRecipeVersion(id: string, payload: Payload): Promise<RecipeVersionView> {
  return post(`/master-data/recipes/versions/${encodeURIComponent(id)}/reject`, recipeVersionViewSchema, payload);
}
