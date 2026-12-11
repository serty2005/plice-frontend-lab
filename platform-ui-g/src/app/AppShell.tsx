import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MobileNavigation, Sidebar, type NavItem, type ShellMode } from './Sidebar';
import { LanguageMenu, ProfileMenu } from './ShellMenus';
import { PliceMark } from '../shared/brand/PliceMark';
import { useI18n } from '../shared/i18n/I18nProvider';
import { OrganizationPicker } from '../features/organizations/OrganizationPicker';
import type { OrganizationDirectory } from '../features/organizations/useOrganizationDirectory';

export interface AppShellSession {
  email: string;
  emailVerified: boolean;
  roleLabel: string;
}

/** AppShell — каркас портала: тёмный сайдбар (бренд, организация, навигация), верхняя панель
 * (язык, профиль) и для режима платформы — индиговая тема с полосой режима. На ширине <768px
 * (см. index.css) сайдбар становится off-canvas drawer под hamburger-кнопкой. Открытие drawer и
 * выбор режима — UI state; RBAC-фильтрация navItems уже выполнена в PlatformApp. */
export function AppShell({ mode, navItems, activePath, onNavigate, session, modeAction, onExitPlatformMode, onSignOut, signingOut, organizationDirectory, selectedOrganizationID, onSelectOrganization, children }: {
  mode: ShellMode;
  navItems: NavItem[];
  activePath: string;
  onNavigate: (path: string) => void;
  session: AppShellSession;
  modeAction?: { label: string; onSelect: () => void };
  onExitPlatformMode: () => void;
  onSignOut: () => void;
  signingOut: boolean;
  organizationDirectory: OrganizationDirectory;
  selectedOrganizationID: string;
  onSelectOrganization: (organizationID: string) => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const [isNavOpen, setIsNavOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const navTriggerRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const closeOnDesktop = () => { if (media.matches) setIsNavOpen(false); };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    const heading = mainRef.current?.querySelector<HTMLElement>('h1, h2');
    const target = heading ?? mainRef.current;
    target?.setAttribute('tabindex', '-1');
    target?.focus({ preventScroll: true });
  }, [activePath]);

  useEffect(() => {
    if (!isNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), select:not(:disabled), input:not(:disabled)') ?? []).filter((element) => element.getClientRects().length > 0);
    // Visibility у drawer переключается CSS-переходом; фокус ставится после первого кадра.
    const focusFrame = requestAnimationFrame(() => focusable()[0]?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsNavOpen(false);
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      navTriggerRef.current?.focus();
    };
  }, [isNavOpen]);

  const navigate = (path: string) => {
    setIsNavOpen(false);
    onNavigate(path);
  };

  const showOrganizationPicker = mode === 'customer';

  return (
    <div className={`app${mode === 'platform' ? ' mode-platform' : ''}`}>
      {isNavOpen && <div className="sidebar-backdrop" aria-hidden="true" onClick={() => setIsNavOpen(false)} />}
      <aside ref={sidebarRef} id="app-sidebar" className={`sidebar${isNavOpen ? ' sidebar-open' : ''}`} role={isNavOpen ? 'dialog' : undefined} aria-modal={isNavOpen ? true : undefined} aria-label={isNavOpen ? t('nav.landmarkLabel') : undefined} onTransitionEnd={(event) => {
        // Chromium может отклонить фокус в ещё невидимой части transform-перехода.
        if (event.propertyName === 'transform' && isNavOpen && !sidebarRef.current?.contains(document.activeElement)) sidebarRef.current?.querySelector<HTMLButtonElement>('.drawer-close')?.focus();
      }}>
        <button type="button" className="drawer-close" aria-label={t('nav.closeMenu')} onClick={() => setIsNavOpen(false)}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <span className="sidebar-brand"><PliceMark className="sidebar-brand-mark" />{t('app.productName')}</span>
        {showOrganizationPicker && (
          <OrganizationPicker directory={organizationDirectory} selectedID={selectedOrganizationID} onSelect={onSelectOrganization} />
        )}
        <Sidebar navItems={navItems} activePath={activePath} mode={mode} onNavigate={navigate} />
      </aside>
      <div className="app-main" inert={isNavOpen}>
        <a className="skip-link" href="#main-content">{t('nav.skipContent')}</a>
        {mode === 'platform' && (
          <div className="modebar" role="note">
            <svg className="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /></svg>
            <span><b>{t('shell.modeTitle')}.</b> {t('shell.modeText')}</span>
            <button type="button" className="modebar-exit" onClick={onExitPlatformMode}>{t('shell.toCustomerMode')} <span aria-hidden="true">→</span></button>
          </div>
        )}
        <header className="topbar">
          <div className="topbar-start">
            <button
              ref={navTriggerRef}
              type="button"
              className="nav-toggle"
              aria-expanded={isNavOpen}
              aria-controls="app-sidebar"
              aria-label={isNavOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              onClick={() => setIsNavOpen((open) => !open)}
            >
              {isNavOpen ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
              )}
            </button>
            <span className="topbar-brand"><PliceMark className="topbar-brand-mark" />{t('app.productName')}</span>
          </div>
          <div className="topbar-user">
            <LanguageMenu />
            <ProfileMenu email={session.email} emailVerified={session.emailVerified} roleLabel={session.roleLabel} modeAction={modeAction} onSignOut={onSignOut} signingOut={signingOut} />
          </div>
        </header>
        <main ref={mainRef} id="main-content" className="main" tabIndex={-1}>{children}</main>
        {mode === 'customer' && <MobileNavigation navItems={navItems} activePath={activePath} onNavigate={navigate} />}
      </div>
    </div>
  );
}
