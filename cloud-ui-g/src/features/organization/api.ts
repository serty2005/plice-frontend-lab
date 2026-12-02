import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { posBehaviorSchema, restaurantSchema, type KitchenPrintTiming, type POSBehavior, Restaurant } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listRestaurants(): Promise<Restaurant[]> {
  return request('/restaurants', z.array(restaurantSchema));
}

export function getRestaurant(id: string): Promise<Restaurant> {
  return request(`/restaurants/${encodeURIComponent(id)}`, restaurantSchema);
}

export function createRestaurant(payload: Payload): Promise<Restaurant> {
  return post('/restaurants', restaurantSchema, payload);
}

export function updateRestaurant(id: string, payload: Payload): Promise<Restaurant> {
  return patch(`/restaurants/${encodeURIComponent(id)}`, restaurantSchema, payload);
}

export function archiveRestaurant(id: string): Promise<Restaurant> {
  return post(`/restaurants/${encodeURIComponent(id)}/archive`, restaurantSchema, {});
}

export function getPOSBehavior(restaurantId: string): Promise<POSBehavior> {
  return request(`/restaurants/${encodeURIComponent(restaurantId)}/pos-behavior`, posBehaviorSchema);
}

// expected_revision защищает от параллельной правки двумя операторами Cloud.
export function updatePOSBehavior(restaurantId: string, payload: { expected_revision: number; kitchen_print_timing?: KitchenPrintTiming; role_layouts_enabled?: boolean }): Promise<POSBehavior> {
  return patch(`/restaurants/${encodeURIComponent(restaurantId)}/pos-behavior`, posBehaviorSchema, payload);
}
