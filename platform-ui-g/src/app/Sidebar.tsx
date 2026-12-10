import type { MouseEvent, ReactNode } from 'react';
import { useI18n } from '../shared/i18n/I18nProvider';
import { AppLink } from '../shared/AppLink';

/** ShellMode — каркас страницы: клиентский портал или режим платформы для глобального администратора. */
export type ShellMode = 'customer' | 'platform';

export interface NavItem {
  path: string;
  labelKey: string;
  icon: ReactNode;
  mode: ShellMode;
  group?: 'management';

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
const organizationsIcon = <svg {...iconProps}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h8M8 11h8M8 15h8" /></svg>;
const licenseIcon = <svg {...iconProps}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>;

export const NAV_ITEMS: NavItem[] = [
  { path: '/platform-overview', labelKey: 'platformOverview.title', mode: 'platform', icon: homeIcon },
  { path: '/organizations', labelKey: 'nav.organizations', mode: 'platform', icon: organizationsIcon },
  { path: '/platform-operations', labelKey: 'operationsFeed.title', mode: 'platform', icon: serversIcon },
  { path: '/platform-monitoring', labelKey: 'monitoring.title', mode: 'platform', icon: serversIcon },
  { path: '/license-requests', labelKey: 'nav.licenses', mode: 'platform', icon: licenseIcon },
];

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
