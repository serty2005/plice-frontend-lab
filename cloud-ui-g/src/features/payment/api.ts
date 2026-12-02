import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { Restaurant } from '../organization';
import { managedPaymentMethodSchema, ManagedPaymentMethod, restaurantPaymentMethodSchema, RestaurantPaymentMethod } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listManagedPaymentMethods(): Promise<ManagedPaymentMethod[]> {
  return request('/master-data/payment-methods', z.array(managedPaymentMethodSchema));
}

export function createManagedPaymentMethod(payload: Payload): Promise<ManagedPaymentMethod> {
  return post('/master-data/payment-methods', managedPaymentMethodSchema, payload);
}

export function updateManagedPaymentMethod(id: string, payload: Payload): Promise<ManagedPaymentMethod> {
  return patch(`/master-data/payment-methods/${encodeURIComponent(id)}`, managedPaymentMethodSchema, payload);
}

export function archiveManagedPaymentMethod(id: string): Promise<ManagedPaymentMethod> {
  return post(`/master-data/payment-methods/${encodeURIComponent(id)}/archive`, managedPaymentMethodSchema, {});
}

export function listRestaurantPaymentMethods(restaurantId: string): Promise<RestaurantPaymentMethod[]> {
  return request(`/master-data/restaurants/${encodeURIComponent(restaurantId)}/payment-methods`, z.array(restaurantPaymentMethodSchema));
}

export function setRestaurantPaymentMethodEnabled(restaurantId: string, methodId: string, enabled: boolean): Promise<RestaurantPaymentMethod> {
  return put(`/master-data/restaurants/${encodeURIComponent(restaurantId)}/payment-methods/${encodeURIComponent(methodId)}`, restaurantPaymentMethodSchema, { enabled });
}
