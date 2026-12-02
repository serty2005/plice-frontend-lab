import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { roleSchema, Role, employeeSchema, Employee } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listRoles(): Promise<Role[]> {
  return request('/master-data/roles', z.array(roleSchema));
}

export function createRole(payload: Payload): Promise<Role> {
  return post('/master-data/roles', roleSchema, payload);
}

export function updateRole(id: string, payload: Payload & { expected_cloud_version: number }): Promise<Role> {
  return patch(`/master-data/roles/${encodeURIComponent(id)}`, roleSchema, payload);
}

export function archiveRole(id: string): Promise<Role> {
  return post(`/master-data/roles/${encodeURIComponent(id)}/archive`, roleSchema, {});
}

export function listEmployees(): Promise<Employee[]> {
  return request('/master-data/employees', z.array(employeeSchema));
}

export function createEmployee(payload: Payload): Promise<Employee> {
  return post('/master-data/employees', employeeSchema, payload);
}

export function updateEmployee(id: string, payload: Payload): Promise<Employee> {
  return patch(`/master-data/employees/${encodeURIComponent(id)}`, employeeSchema, payload);
}

export function suspendEmployee(id: string): Promise<Employee> {
  return post(`/master-data/employees/${encodeURIComponent(id)}/suspend`, employeeSchema, {});
}

export function activateEmployee(id: string): Promise<Employee> {
  return post(`/master-data/employees/${encodeURIComponent(id)}/activate`, employeeSchema, {});
}

export function archiveEmployee(id: string): Promise<Employee> {
  return post(`/master-data/employees/${encodeURIComponent(id)}/archive`, employeeSchema, {});
}

export function assignEmployeeRole(id: string, roleId: string): Promise<Employee> {
  return post(`/master-data/employees/${encodeURIComponent(id)}/role`, employeeSchema, { role_id: roleId });
}

export function rotateEmployeePIN(id: string, pin: string): Promise<Employee> {
  return post(`/master-data/employees/${encodeURIComponent(id)}/pin`, employeeSchema, { pin });
}
