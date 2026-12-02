import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { entitlementSnapshotSchema, EntitlementSnapshot } from './schemas';
import { Employee } from '../staff';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

const cloudIdentitySchema = z.object({
  employee_id: z.string(), name: z.string(), login: z.string(), role_id: z.string(), role_name: z.string(),
  restaurant_ids: z.array(z.string()), all_restaurants: z.boolean(), organization_manage: z.boolean(),
  // Cloud-only право серверных настроек доставки; старый backend без поля означает отсутствие права.
  organization_integrations: z.boolean().optional().default(false),
  must_change_password: z.boolean(), is_system_account: z.boolean(), edge_devices_manage: z.boolean(),
  employee_passwords_manage: z.boolean().optional().default(false),
  employees_restore: z.boolean().optional().default(false),
  legal_entities_view: z.boolean().optional().default(false),
  legal_entities_manage: z.boolean().optional().default(false),
  finance_delete: z.boolean().optional().default(false),
  finance_view: z.boolean().optional().default(false),
  finance_manage: z.boolean().optional().default(false),
  finance_capture: z.boolean().optional().default(false),
  finance_approve: z.boolean().optional().default(false),
  finance_post: z.boolean().optional().default(false),
  finance_pay: z.boolean().optional().default(false),
  finance_reverse: z.boolean().optional().default(false),
  inventory_view: z.boolean().optional().default(false),
  inventory_capture: z.boolean().optional().default(false),
  inventory_approve: z.boolean().optional().default(false),
  inventory_post: z.boolean().optional().default(false),
  inventory_unpost: z.boolean().optional().default(false),
  inventory_delete: z.boolean().optional().default(false),
  inventory_warehouses_manage: z.boolean().optional().default(false),
  recipe_view: z.boolean().optional().default(false),
  recipe_edit: z.boolean().optional().default(false),
  recipe_submit: z.boolean().optional().default(false),
  recipe_review: z.boolean().optional().default(false),
  sync_gap_view: z.boolean().optional().default(false),
  sync_gap_diagnose: z.boolean().optional().default(false),
  sync_gap_resolve: z.boolean().optional().default(false),
});

export type CloudIdentity = {
  employee_id: string;
  name: string;
  login: string;
  role_id: string;
  role_name: string;
  restaurant_ids: string[];
  all_restaurants: boolean;
  organization_manage: boolean;
  organization_integrations: boolean;
  must_change_password: boolean;
  is_system_account: boolean;
  edge_devices_manage: boolean;
  employee_passwords_manage: boolean;
  employees_restore: boolean;
  legal_entities_view?: boolean;
  legal_entities_manage?: boolean;
  finance_delete?: boolean;
  finance_view?: boolean;
  finance_manage?: boolean;
  finance_capture?: boolean;
  finance_approve?: boolean;
  finance_post?: boolean;
  finance_pay?: boolean;
  finance_reverse?: boolean;
  inventory_view: boolean;
  inventory_capture: boolean;
  inventory_approve: boolean;
  inventory_post: boolean;
  inventory_unpost: boolean;
  inventory_delete: boolean;
  inventory_warehouses_manage: boolean;
  recipe_view: boolean;
  recipe_edit: boolean;
  recipe_submit: boolean;
  recipe_review: boolean;
  sync_gap_view: boolean;
  sync_gap_diagnose: boolean;
  sync_gap_resolve: boolean;
};

export function currentIdentity(): Promise<CloudIdentity> { return request('/auth/me', cloudIdentitySchema); }

export function loginCloud(login: string, password: string): Promise<CloudIdentity> { return request('/auth/login', cloudIdentitySchema, { method: 'POST', body: JSON.stringify({ login, password }) }); }

export function logoutCloud(): Promise<null> { return request('/auth/logout', z.null(), { method: 'POST' }); }

export function changeCloudPassword(currentPassword: string, newPassword: string): Promise<{ must_change_password: boolean }> { return request('/auth/change-password', z.object({ must_change_password: z.boolean() }), { method: 'POST', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) }); }

export function setEmployeeCloudCredentials(id: string, login: string, password: string, mustChangePassword = true): Promise<null> { return request(`/auth/employees/${encodeURIComponent(id)}/credentials`, z.null(), { method: 'POST', body: JSON.stringify({ login, password, must_change_password: mustChangePassword }) }); }

export function getEntitlements(): Promise<EntitlementSnapshot> {
  return request('/license/entitlements', entitlementSnapshotSchema);
}

// refreshEntitlements запускает живой запрос к License Server (не чаще 1
// раза в минуту на бэкенде, см. LICENSE_MANUAL_REFRESH_COOLDOWN_SECONDS).
// Повторный вызов в течение cooldown возвращает 429 с Retry-After.
export function refreshEntitlements(): Promise<EntitlementSnapshot> {
  return post('/license/refresh', entitlementSnapshotSchema, {});
}
