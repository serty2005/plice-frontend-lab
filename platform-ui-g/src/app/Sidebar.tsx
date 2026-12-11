import type { MouseEvent, ReactNode } from 'react';
import { useI18n } from '../shared/i18n/I18nProvider';
import { AppLink } from '../shared/AppLink';
import { hasPermission, PERMISSION, type PermissionValue } from '../features/session/permissions';

/** ShellMode — каркас страницы: клиентский портал или режим платформы для глобального администратора. */
export type ShellMode = 'customer' | 'platform';

export interface NavItem {
  path: string;
  labelKey: string;
  icon: ReactNode;
  mode: ShellMode;
  group?: 'management';
  /** Пункт скрыт, пока caller_permissions не содержит это permission. Undefined = виден всем в своём режиме. */
  permission?: PermissionValue;
  /** Отдельная maintenance capability не превращается в generic caller permission. */
  maintenancePermission?: PermissionValue;
  /** Scoped provider-инструменты клиентского меню; глобальный администратор открывает их в режиме платформы. */
  hiddenForPlatformAdmin?: boolean;
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const homeIcon = <svg {...iconProps}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>;
const serversIcon = <svg {...iconProps}><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></svg>;
const teamIcon = <svg {...iconProps}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><circle cx="17.5" cy="9" r="2.4" /><path d="M16.5 14.8c2.6.2 4.5 2 4.5 5.2" /></svg>;
const organizationsIcon = <svg {...iconProps}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h8M8 11h8M8 15h8" /></svg>;
const licenseIcon = <svg {...iconProps}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>;

// Клиентские лицензии и глобальная очередь разделены; видимость следует серверным правам.
export const NAV_ITEMS: NavItem[] = [
  { path: '/', labelKey: 'nav.overview', mode: 'customer', icon: homeIcon },
  { path: '/deployments', labelKey: 'nav.deployments', mode: 'customer', permission: PERMISSION.ORGANIZATION_READ, icon: serversIcon },
  { path: '/licenses', labelKey: 'nav.customerLicenses', mode: 'customer', permission: PERMISSION.ORGANIZATION_READ, icon: licenseIcon },
  { path: '/team', labelKey: 'nav.team', mode: 'customer', permission: PERMISSION.ORGANIZATION_READ, icon: teamIcon },
  { path: '/platform-overview', labelKey: 'platformOverview.title', mode: 'platform', icon: homeIcon },
  { path: '/organizations', labelKey: 'nav.organizations', mode: 'platform', icon: organizationsIcon },
  { path: '/platform-operations', labelKey: 'operationsFeed.title', mode: 'platform', icon: serversIcon },
  { path: '/platform-monitoring', labelKey: 'monitoring.title', mode: 'platform', icon: serversIcon },
  { path: '/license-requests', labelKey: 'nav.licenses', mode: 'platform', permission: PERMISSION.LICENSE_MANAGE, icon: licenseIcon },
];

/** PLATFORM_PATHS — глобальные страницы, которые глобальный администратор видит в каркасе платформы. */
export const PLATFORM_PATHS = ['/platform-overview', '/platform-operations', '/platform-monitoring', '/organizations', '/license-requests'];

/** shellModeFor определяет каркас по странице: режим платформы существует только для platform_admin. */
export function shellModeFor(path: string, platformAdmin: boolean, search = ''): ShellMode {
  const legacyQueue = path === '/licenses' && new URLSearchParams(search).get('mode') !== 'customer';
  return platformAdmin && (PLATFORM_PATHS.some((base) => path === base || path.startsWith(`${base}/`)) || legacyQueue) ? 'platform' : 'customer';
}

/** visibleNavItems фильтрует пункты по режиму и server-projected caller_permissions; backend остаётся authority. */
export function visibleNavItems(items: NavItem[], callerPermissions: string[], platformAdmin = false, mode: ShellMode = 'customer', maintenancePermissions: string[] = []): NavItem[] {
  return items.filter((item) => item.mode === mode
    && (mode !== 'platform' || platformAdmin)
    && !(item.hiddenForPlatformAdmin && platformAdmin)
    && (!item.maintenancePermission || hasPermission(maintenancePermissions, item.maintenancePermission))
    && (!item.permission || hasPermission(callerPermissions, item.permission)))
    // Старые bookmarks /licenses администратора ведут в очередь; клиентское меню явно выбирает клиентский экран.
    .map((item) => platformAdmin && mode === 'customer' && item.path === '/licenses' ? { ...item, path: '/licenses?mode=customer' } : item);
}

function isActive(itemPath: string, activePath: string): boolean {
  itemPath = itemPath.split('?')[0];
  if (itemPath === '/') return activePath === '/';
  return activePath === itemPath || activePath.startsWith(`${itemPath}/`);
}

/** MobileNavigation использует те же разрешённые маршруты, что Sidebar; authority остаётся у backend. */
export function MobileNavigation({ navItems, activePath, onNavigate }: { navItems: NavItem[]; activePath: string; onNavigate: (path: string) => void }) {
  const { t } = useI18n();
  return <nav className="mobile-nav" aria-label={t('nav.mobileLabel')}>
    {navItems.filter((item) => item.group !== 'management').map((item) => <AppLink key={item.path} to={item.path} onNavigate={onNavigate} className="mobile-nav-item" aria-current={isActive(item.path, activePath) ? 'page' : undefined}>{item.icon}<span>{t(item.labelKey)}</span></AppLink>)}
  </nav>;
}

/** Sidebar рендерит nav-группы каркаса; выбор активного пункта основан только на текущем path. */
export function Sidebar({ navItems, activePath, mode, onNavigate }: { navItems: NavItem[]; activePath: string; mode: ShellMode; onNavigate: (path: string) => void }) {
  const { t } = useI18n();
  const primary = navItems.filter((item) => item.group !== 'management');
  const management = navItems.filter((item) => item.group === 'management');

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(path);
  };

  const renderItem = (item: NavItem) => {
    const active = isActive(item.path, activePath);
    return (
      <a
        key={`${item.mode}:${item.path}`}
        href={item.path}
        className={`nav-item${active ? ' active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={(event) => handleClick(event, item.path)}
      >
        {item.icon}
        {t(item.labelKey)}
      </a>
    );
  };

  return (
    <nav aria-label={t('nav.landmarkLabel')} className="nav">
      {mode === 'platform' && <div className="nav-label">{t('nav.platformGroup')}</div>}
      <div className="nav-group">{primary.map(renderItem)}</div>
      {management.length > 0 && (
        <div className="nav-group">
          <div className="nav-label">{t('nav.managementGroup')}</div>
          {management.map(renderItem)}
        </div>
      )}
    </nav>
  );
}
