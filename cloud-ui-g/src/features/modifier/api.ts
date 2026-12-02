import { z } from 'zod';
import { request } from '../../shared/api/client';
import { modifierGroupSchema, ModifierGroup, modifierOptionSchema, ModifierOption, modifierBindingSchema, ModifierBinding, modifierAssignmentSchema, modifierOptionPriceSchema } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }

export function listModifierGroups(): Promise<ModifierGroup[]> {
  return request('/master-data/modifiers/groups', z.array(modifierGroupSchema));
}

export function createModifierGroup(payload: Payload): Promise<ModifierGroup> {
  return post('/master-data/modifiers/groups', modifierGroupSchema, payload);
}

export function updateModifierGroup(id: string, payload: Payload): Promise<ModifierGroup> {
  return patch(`/master-data/modifiers/groups/${encodeURIComponent(id)}`, modifierGroupSchema, payload);
}

export function listModifierOptions(): Promise<ModifierOption[]> {
  return request('/master-data/modifiers/options', z.array(modifierOptionSchema));
}

export function createModifierOption(payload: Payload): Promise<ModifierOption> {
  return post('/master-data/modifiers/options', modifierOptionSchema, payload);
}

export function updateModifierOption(id: string, payload: Payload): Promise<ModifierOption> {
  return patch(`/master-data/modifiers/options/${encodeURIComponent(id)}`, modifierOptionSchema, payload);
}

export function listModifierBindings(restaurantId: string): Promise<ModifierBinding[]> {
  return request(`/master-data/modifiers/bindings?${query(restaurantId)}`, z.array(modifierBindingSchema));
}

export function createModifierBinding(payload: Payload): Promise<ModifierBinding> {
  return post('/master-data/modifiers/bindings', modifierBindingSchema, payload);
}

export function updateModifierBinding(id: string, payload: Payload): Promise<ModifierBinding> {
  return patch(`/master-data/modifiers/bindings/${encodeURIComponent(id)}`, modifierBindingSchema, payload);
}

/** Читает назначения только явно выбранного ресторана. */
export function listModifierAssignments(restaurantId: string) {
  return request(`/master-data/modifiers/assignments?${query(restaurantId)}`, z.array(modifierAssignmentSchema));
}

/** expectedVersion равен нулю только при первом назначении. */
export function putModifierAssignment(groupId: string, restaurantId: string, active: boolean, expectedVersion: number) {
  return put(`/master-data/modifiers/groups/${encodeURIComponent(groupId)}/restaurants/${encodeURIComponent(restaurantId)}`, modifierAssignmentSchema, { active, expected_version: expectedVersion });
}

/** Отсутствие записи не преобразуется в бесплатную опцию. */
export function listModifierOptionPrices(restaurantId: string) {
  return request(`/master-data/modifiers/option-prices?${query(restaurantId)}`, z.array(modifierOptionPriceSchema));
}

/** Сервер фиксирует валюту ресторана и проверяет конкурентную версию цены. */
export function putModifierOptionPrice(optionId: string, restaurantId: string, priceMinor: number, expectedVersion: number) {
  return put(`/master-data/modifiers/options/${encodeURIComponent(optionId)}/prices/${encodeURIComponent(restaurantId)}`, modifierOptionPriceSchema, { price_minor: priceMinor, expected_version: expectedVersion });
}
