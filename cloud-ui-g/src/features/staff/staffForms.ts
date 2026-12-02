import { Employee } from './';

export type EmployeeStatus = 'active' | 'suspended' | 'archived';

export type RoleFormValues = {
  name: string;
  active: boolean;
  permission_ids: string[];
  parent_role_id?: string;
};

export type RoleUpdateValues = {
  expected_cloud_version: number;
  name?: string;
  parent_role_id?: string;
  permission_change?: { permission_id: string; allowed: boolean };
};

export type EmployeeCreateFormValues = {
  name: string;
  role_id: string;
  restaurant_ids: string[];
	pin: string;
	login: string;
	password: string;
	telegram_login: string;
};

export type EmployeeUpdateFormValues = {
  name: string;
  role_id: string;
  restaurant_ids: string[];
  status: EmployeeStatus;
  telegram_login: string;
};

export const defaultRoleValues: RoleFormValues = {
  name: '',
  active: true,
  permission_ids: [],
};

export const defaultEmployeeCreateValues: EmployeeCreateFormValues = {
  name: '',
  role_id: '',
  restaurant_ids: [],
	pin: '',
	login: '',
	password: '',
	telegram_login: '',
};

export const defaultEmployeeUpdateValues: EmployeeUpdateFormValues = {
  name: '',
  role_id: '',
  restaurant_ids: [],
  status: 'active',
  telegram_login: '',
};

// permissionsJsonFromIds кодирует deterministic object shape, который backend валидирует как permissions_json.
export function permissionsJsonFromIds(permissionIds: string[]): string {
  const ids = Array.from(new Set(permissionIds.map((id) => id.trim()).filter(Boolean))).sort();
  if (ids.length === 0) return '{}';
  return JSON.stringify(Object.fromEntries(ids.map((id) => [id, true])));
}

// parsePermissionIds объединяет object и legacy grants так же, как backend reader.
export function parsePermissionIds(body: string): string[] {
  try {
    const parsed = JSON.parse(body) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
    const record = parsed as Record<string, unknown>;
    const legacy = Array.isArray(record.permissions) ? record.permissions.filter((value): value is string => typeof value === 'string') : [];
    const ids = [...legacy, ...Object.entries(record).filter(([, value]) => value === true).map(([key]) => key)];
    return Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean))).sort();
  } catch {
    return [];
  }
}

// employeeToUpdateValues готовит редактирование карточки без PIN material.
export function employeeToUpdateValues(employee: Employee): EmployeeUpdateFormValues {
  return {
    name: employee.name,
    role_id: employee.role_id,
    restaurant_ids: employee.restaurant_ids ?? [],
    status: employee.status,
    telegram_login: employee.telegram_login ?? '',
  };
}

// buildCreateRolePayload формирует tenant-level роль без restaurant ownership.
export function buildCreateRolePayload(values: RoleFormValues) {
  return {
    name: values.name.trim(),
    permissions_json: permissionsJsonFromIds(values.permission_ids),
    ...(values.parent_role_id ? { parent_role_id: values.parent_role_id } : {}),
  };
}

// buildUpdateRolePayload отправляет metadata либо delta, не пересобирая сохранённые права.
export function buildUpdateRolePayload(values: RoleUpdateValues) {
  return {
    expected_cloud_version: values.expected_cloud_version,
    ...(values.name !== undefined ? { name: values.name.trim() } : {}),
    ...(values.permission_change ? { permission_change: values.permission_change } : {}),
    ...(values.parent_role_id !== undefined ? { parent_role_id: values.parent_role_id } : {}),
  };
}

// buildCreateEmployeePayload отправляет plaintext PIN только если оператор выбрал
// доступ к Edge; Cloud credentials передаются отдельной командой после создания.
export function buildCreateEmployeePayload(values: EmployeeCreateFormValues) {
  return {
    name: values.name.trim(),
    role_id: values.role_id,
    restaurant_ids: values.restaurant_ids,
		pin: values.pin.trim() || undefined,
    telegram_login: values.telegram_login.trim() || undefined,
  };
}

// buildUpdateEmployeePayload намеренно не принимает PIN, чтобы не слить credential в обычный PATCH.
export function buildUpdateEmployeePayload(values: EmployeeUpdateFormValues) {
  return {
    name: values.name.trim(),
    role_id: values.role_id,
    restaurant_ids: values.restaurant_ids,
    status: values.status,
    telegram_login: values.telegram_login.trim(),
  };
}
