import type { BackendPrecheck } from '../shared/api/schemas';
import { en } from '../shared/i18n/en';
import { id } from '../shared/i18n/id';
import { ru } from '../shared/i18n/ru';

const runtimeOperationKeys = new Map<string, string>([
  ...Object.entries(ru.ops).map(([key, value]) => [value, key] as const),
  ...Object.entries(en.ops).map(([key, value]) => [value, key] as const),
  ...Object.entries(id.ops).map(([key, value]) => [value, key] as const),
]);

// Runtime incident ID не зависит от выбранного языка: один и тот же успешный
// retry должен завершать occurrence, созданный до или после смены locale.
export function runtimeOperationKey(operation: string): string {
  return runtimeOperationKeys.get(operation) ?? operation;
}

export function runtimeOperationVariants(operation: string): string[] {
  const key = runtimeOperationKey(operation) as keyof typeof ru.ops;
  if (!(key in ru.ops)) return [operation];
  return [ru.ops[key], en.ops[key], id.ops[key]];
}

export function activeIssuedPrecheck(prechecks: BackendPrecheck[]): BackendPrecheck | null {
  return prechecks
    .filter((precheck) => precheck.status === 'issued')
    .sort((a, b) => b.version - a.version)[0] ?? null;
}

// keepReferenceIfEqual сохраняет прежнюю ссылку, если новое значение совпадает по
// содержимому. Фоновый batch-refresh переопрашивает те же endpoints каждый цикл и
// получает эквивалентные, но новые объекты; эффекты POSFeatureProviders перезапускаются по
// идентичности значений (shift, активные заказы, actor), поэтому без этого каждая
// итерация цикла порождала повторные GET уже загруженных данных. Сравнение
// структурное: DTO backend — plain JSON без Date/Map/циклов.
export function keepReferenceIfEqual<T>(previous: T, next: T): T {
  if (previous === next) return previous;
  try {
    return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
  } catch {
    return next;
  }
}

export function canUsePermission(permissions: string[], permission: string): boolean {
  return permissions.includes(permission);
}

export function canUseAnyPermission(permissions: string[], requiredPermissions: string[]): boolean {
  return requiredPermissions.some((permission) => canUsePermission(permissions, permission));
}
