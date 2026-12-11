import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { supportedLocales } from '../shared/i18n/locales';
import { useI18n } from '../shared/i18n/I18nProvider';
import { StatusBadge } from '../shared/StatusBadge';

/** useDisclosure закрывает всплывающую панель по Escape и клику вне неё; это только UX-состояние. */
function useDisclosure() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return { open, setOpen, rootRef, triggerRef };
}

const chevron = <svg className="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

/** LanguageMenu переключает язык интерфейса; названия языков всегда показываются на самих этих языках. */
export function LanguageMenu() {
  const { locale, setLocale, t } = useI18n();
  const { open, setOpen, rootRef, triggerRef } = useDisclosure();
  const panelID = useId();
  return (
    <div className="shell-menu" ref={rootRef}>
      <button ref={triggerRef} type="button" className="shell-menu-trigger" aria-label={`${t('shell.language')}: ${locale.toUpperCase()}`} aria-expanded={open} aria-controls={panelID} onClick={() => setOpen((value) => !value)}>
        <svg className="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></svg>
        <span className="shell-menu-code">{locale.toUpperCase()}</span>
        {chevron}
      </button>
      {open && (
        <div id={panelID} className="shell-menu-panel" role="group" aria-label={t('shell.language')}>
          {supportedLocales.map((item) => (
            <button
              key={item}
              type="button"
              lang={item}
              className="shell-menu-item"
              aria-pressed={item === locale}
              onClick={() => { setLocale(item); setOpen(false); triggerRef.current?.focus(); }}
            >
              {t(`shell.languages.${item}`)}
              {item === locale && <svg className="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** initialsOf строит двухбуквенный аватар из почты; имя пользователя в платформе не хранится. */
export function initialsOf(email: string): string {
  const local = email.split('@')[0] ?? '';
  const letters = local.replace(/[^\p{L}\p{N}]/gu, '');
  return (letters.slice(0, 2) || '?').toUpperCase();
}

/** ProfileMenu показывает почту, роль текущего контекста, статус почты, переключатель режима и выход. */
export function ProfileMenu({ email, emailVerified, roleLabel, modeAction, onSignOut, signingOut }: {
  email: string;
  emailVerified: boolean;
  roleLabel: string;
  modeAction?: { label: string; onSelect: () => void };
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const { t } = useI18n();
  const { open, setOpen, rootRef, triggerRef } = useDisclosure();
  const panelID = useId();
  return (
    <div className="shell-menu" ref={rootRef}>
      <button ref={triggerRef} type="button" className="shell-menu-trigger profile-trigger" aria-label={`${t('shell.profile')}: ${initialsOf(email)} ${email}${roleLabel ? ' ' + roleLabel : ''}`} aria-expanded={open} aria-controls={panelID} onClick={() => setOpen((value) => !value)}>
        <span className="av av-sm" aria-hidden="true">{initialsOf(email)}</span>{' '}
        <span className="profile-text" aria-hidden="true">
          <span className="profile-email">{email}</span>{' '}
          {roleLabel && <span className="profile-role">{roleLabel}</span>}
        </span>
        {chevron}
      </button>
      {open && (
        <div id={panelID} className="shell-menu-panel profile-panel" role="group" aria-label={t('shell.profile')}>
          <div className="profile-summary">
            <span className="profile-email">{email}</span>
            {roleLabel && <span className="profile-role">{roleLabel}</span>}
            <StatusBadge tone={emailVerified ? 'success' : 'warning'} label={emailVerified ? t('session.verified') : t('session.notVerified')} />
          </div>
          {modeAction && <MenuButton onClick={() => { setOpen(false); modeAction.onSelect(); }}>{modeAction.label}</MenuButton>}
          <MenuButton onClick={onSignOut} disabled={signingOut}>{signingOut ? t('session.signingOut') : t('session.signOut')}</MenuButton>
        </div>
      )}
    </div>
  );
}

function MenuButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="shell-menu-item" onClick={onClick} disabled={disabled}>{children}</button>;
}
