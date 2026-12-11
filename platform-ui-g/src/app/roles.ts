import type { ShellMode } from './Sidebar';

/** roleLabelKeys возвращает i18n-ключи подписи роли для профиля. Это только отображение:
 * права в UI берутся из caller_permissions, а не из названия роли. */
export function roleLabelKeys({ mode, platformAdmin, roles }: { mode: ShellMode; platformAdmin: boolean; roles: readonly string[] }): string[] {
  if (mode === 'platform') return ['roles.platformAdmin'];
  if (roles.length > 0) return roles.map((role) => `roles.${role}`);
  return platformAdmin ? ['roles.platformAdmin'] : [];
}
