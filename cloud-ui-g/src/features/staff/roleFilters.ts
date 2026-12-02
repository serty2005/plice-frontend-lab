import type { Role } from './schemas';

// Связь расширяет только выборку: права дочерней роли не наследуются от родителя.
export function roleFamilyIds(roles: Role[], selectedIds: string[]): Set<string> {
  const selected = new Set(selectedIds);
  const result = new Set(roles.filter(role => selected.has(role.id)).map(role => role.id));
  for (const role of roles) {
    if (selected.has(role.id) && role.parent_role_id && roles.some(parent => parent.id === role.parent_role_id)) result.add(role.parent_role_id);
    if (role.parent_role_id && selected.has(role.parent_role_id)) result.add(role.id);
  }
  return result;
}

// Обход защищён от некорректного циклического ответа; backend отдельно запрещает циклы.
export function roleDescendantIds(roles: Role[], roleId: string): Set<string> {
  const result = new Set<string>();
  const pending = [roleId];
  const visited = new Set([roleId]);
  while (pending.length) {
    const parentId = pending.pop();
    for (const role of roles) {
      if (role.parent_role_id !== parentId || visited.has(role.id)) continue;
      visited.add(role.id); result.add(role.id); pending.push(role.id);
    }
  }
  return result;
}

// Origin дополняется Cloud API и стабильным employee ID: настройки операторов не смешиваются.
export function roleColumnsStorageKey(apiBase: string, employeeId: string): string {
  return `myhoreca.cloud.roles.columns.v1:${encodeURIComponent(apiBase)}:${encodeURIComponent(employeeId)}`;
}

// null означает исходное представление всех ролей; [] — явный выбор пустого списка.
export function readRoleColumns(key: string | null): string[] | null {
  if (!key) return null;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return Array.isArray(parsed) && parsed.every(id => typeof id === 'string') ? [...new Set(parsed)] : null;
  } catch { return null; }
}
