import React, { useCallback, useId, useRef, useState, useEffect } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { useI18n } from '../i18n/I18nProvider';
import { ChevronLeft, ChevronRight, Minus, Plus, Search, X, Info, AlertTriangle, CircleAlert, CheckCircle } from 'lucide-react';
import { PosTouchInput } from '../keyboard/PosTouchInput';

export { PosTouchInput } from '../keyboard/PosTouchInput';

// PosButton component for direct touch-first targets
interface PosButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'financial' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'critical';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const PosButton: React.FC<PosButtonProps> = ({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  fullWidth = false,
  className = '',
  ...props
}) => {
  const baseStyle = 'min-w-12 inline-flex items-center justify-center font-semibold rounded-[var(--pos-radius-control)] tracking-normal transition-all cursor-pointer border border-transparent select-none shrink-0 outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';

  const variantStyles = {
    primary: 'bg-[var(--pos-action-primary)] hover:bg-[var(--pos-action-primary-hover)] text-[var(--pos-on-action)]',
    secondary: 'bg-[var(--pos-action-secondary)] hover:bg-[var(--pos-action-secondary-hover)] border-[var(--pos-border)] text-[var(--pos-text-primary)]',
    danger: 'bg-[var(--pos-status-danger)] hover:opacity-90 text-[var(--pos-on-action)]',
    success: 'bg-[var(--pos-status-success)] hover:opacity-90 text-[var(--pos-on-action)]',
    warning: 'bg-[var(--pos-status-warning)] hover:opacity-90 text-[var(--pos-on-action)]',
    financial: 'bg-[var(--pos-status-success)] hover:opacity-95 text-[var(--pos-on-action)] shadow-sm font-bold',
    ghost: 'bg-transparent text-[var(--pos-text-secondary)] hover:bg-[var(--pos-surface-raised)] border-none'
  };

  const sizeStyles = {
    sm: 'min-h-12 px-3 py-2 text-sm',
    md: 'min-h-[52px] px-5 py-2 text-base',
    lg: 'min-h-[64px] px-6 py-3 text-lg',
    critical: 'min-h-[64px] px-6 py-3 text-lg font-bold'
  };

  const widthStyle = fullWidth ? 'w-full' : '';
  const disabledStyle = props.disabled ? 'opacity-40 cursor-not-allowed filter saturate-50' : '';

  return (
    <button
      type="button"
      className={`${baseStyle} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyle} ${disabledStyle} ${className}`}
      {...props}
    >
      {icon && <span className="mr-2 inline-flex items-center">{icon}</span>}
      {children}
    </button>
  );
};

interface PosIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  label: string;
  variant?: 'neutral' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export const PosIconButton: React.FC<PosIconButtonProps> = ({
  icon,
  label,
  variant = 'neutral',
  size = 'md',
  className = '',
  ...props
}) => {
  const variantStyles = {
    neutral: 'border-[var(--pos-border)] bg-[var(--pos-surface-raised)] text-[var(--pos-text-primary)] hover:bg-[var(--pos-border)]',
    danger: 'border-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)] text-[var(--pos-status-danger)] hover:bg-[var(--pos-status-danger)] hover:text-[var(--pos-on-action)]',
    ghost: 'border-transparent bg-transparent text-[var(--pos-text-muted)] hover:text-[var(--pos-text-primary)] hover:bg-[var(--pos-surface-raised)]',
  };
  const sizeStyles = {
    sm: 'min-w-12 min-h-12',
    md: 'min-w-12 min-h-12',
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center border rounded-[var(--pos-radius-control)] cursor-pointer select-none transition-colors outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)] disabled:opacity-40 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {icon}
    </button>
  );
};

interface PosSelectableChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  fullWidth?: boolean;
  tone?: 'default' | 'danger';
}

export const PosSelectableChip: React.FC<PosSelectableChipProps> = ({
  active = false,
  fullWidth = false,
  tone = 'default',
  className = '',
  children,
  ...props
}) => {
  const activeStyle = tone === 'danger'
    ? 'bg-[var(--pos-status-danger)] border-[var(--pos-status-danger)] text-[var(--pos-on-action)]'
    : 'bg-[var(--pos-action-primary)] border-[var(--pos-action-primary)] text-[var(--pos-on-action)]';
  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      type="button"
      aria-pressed={active}
      className={`min-w-12 min-h-12 px-4 py-2 border font-sans text-xs font-bold rounded-[var(--pos-radius-control)] cursor-pointer select-none transition-all outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)] disabled:opacity-40 disabled:cursor-not-allowed ${widthStyle} ${
        active
          ? activeStyle
          : 'bg-[var(--pos-surface)] text-[var(--pos-text-secondary)] border-[var(--pos-border)] hover:bg-[var(--pos-surface-raised)] hover:text-[var(--pos-text-primary)]'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

interface PosSearchInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  clearLabel: string;
  className?: string;
  onClear?: () => void;
}

export const PosSearchInput: React.FC<PosSearchInputProps> = ({
  id,
  value,
  onChange,
  placeholder,
  clearLabel,
  className = '',
  onClear,
}) => {
  const handleClear = () => {
    onChange('');
    onClear?.();
  };

  return (
    <div className={`relative w-full ${className}`}>
      <span className="absolute inset-y-0 left-3 flex items-center text-[var(--pos-text-muted)] pointer-events-none">
        <Search className="w-4 h-4" />
      </span>
      <PosTouchInput
        id={id}
        keyboardKind="text"
        placeholder={placeholder}
        label={placeholder}
        className="w-full h-[52px] pl-10 pr-14 border border-[var(--pos-border)] bg-[var(--pos-surface)] text-[var(--pos-text-primary)] font-sans text-base focus:outline-none focus:border-[var(--pos-border-strong)] rounded-[var(--pos-radius-control)]"
        value={value}
        onChange={onChange}
      />
      {value && (
        <PosIconButton
          variant="ghost"
          size="sm"
          label={clearLabel}
          onClick={handleClear}
          className="absolute inset-y-0 right-1"
          icon={<X className="w-3.5 h-3.5" />}
        />
      )}
    </div>
  );
};

interface PosBottomNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  disabled?: boolean;
}

interface PosBottomNavProps {
  items: PosBottomNavItem[];
  activeId: string;
  onChange: (id: string) => void;
  idPrefix?: string;
  horizontal?: boolean;
  className?: string;
}

export const PosBottomNav: React.FC<PosBottomNavProps> = ({
  items,
  activeId,
  onChange,
  idPrefix = 'nav',
  horizontal = false,
  className = '',
}) => {
  return (
    <div className={`flex w-full h-[var(--pos-bottom-nav-height)] shrink-0 overflow-hidden ${className}`}>
      {items.map((item) => {
        const active = item.id === activeId;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            id={`${idPrefix}-${item.id}`}
            type="button"
            disabled={item.disabled}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.id)}
            className={`flex-1 min-w-0 h-full min-h-12 font-sans text-center flex ${horizontal ? 'flex-row' : 'flex-col md:flex-row'} items-center justify-center gap-1 px-1 border-t-2 select-none cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              active
                ? 'bg-[var(--pos-surface-raised)] border-t-[var(--pos-action-primary)] text-[var(--pos-text-primary)] font-black'
                : 'bg-transparent border-t-transparent text-[var(--pos-text-muted)] hover:text-[var(--pos-text-primary)]'
            }`}
          >
            {/* Бейдж сидит на иконке (макет v3): в потоке он переполнял узкую кнопку телефона. */}
            <span className="relative inline-flex shrink-0">
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[var(--pos-text-primary)]' : 'text-[var(--pos-text-muted)]'}`} />
              {item.badge !== undefined && (
                <span className="absolute -top-2 left-3 min-w-[18px] h-[18px] rounded-full bg-[var(--pos-action-primary)] px-1 text-center text-[11px] font-bold leading-[18px] text-[var(--pos-on-action)] tabular-nums">
                  {item.badge}
                </span>
              )}
            </span>
            <span className="min-w-0 px-1 text-[11px] leading-tight md:text-sm font-medium tracking-normal md:tracking-normal whitespace-normal">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

interface PosSegmentedControlItem {
  id: string;
  label: React.ReactNode;
  disabled?: boolean;
}

interface PosSegmentedControlProps {
  items: PosSegmentedControlItem[];
  activeId: string;
  onChange: (id: string) => void;
  idPrefix?: string;
  className?: string;
  itemClassName?: string;
}

export const PosSegmentedControl: React.FC<PosSegmentedControlProps> = ({
  items,
  activeId,
  onChange,
  idPrefix = 'segment',
  className = '',
  itemClassName = '',
}) => {
  return (
    <div className={`flex gap-1.5 overflow-x-auto pos-scrollbar-thin ${className}`}>
      {items.map((item) => (
        <PosSelectableChip
          key={item.id}
          id={`${idPrefix}-${item.id}`}
          active={item.id === activeId}
          disabled={item.disabled}
          onClick={() => onChange(item.id)}
          className={itemClassName}
        >
          {item.label}
        </PosSelectableChip>
      ))}
    </div>
  );
};

interface PosStatusBadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
  className?: string;
}

export const PosStatusBadge: React.FC<PosStatusBadgeProps> = ({
  children,
  variant = 'neutral',
  className = '',
}) => {
  const styles = {
    success: 'bg-[var(--pos-success-soft)] text-[var(--pos-status-success)]',
    warning: 'bg-[var(--pos-warning-soft)] text-[var(--pos-status-warning)]',
    danger: 'bg-[var(--pos-danger-soft)] text-[var(--pos-status-danger)]',
    neutral: 'bg-[var(--pos-surface-raised)] text-[var(--pos-text-muted)]',
    info: 'bg-[var(--pos-info-soft)] text-[var(--pos-status-info)]',
  };

  return (
    <span className={`px-1.5 py-0.5 font-sans text-[11px] font-bold rounded-[var(--pos-radius-control)] ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};

interface PosInlineStatusBadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
  className?: string;
}

export const PosInlineStatusBadge: React.FC<PosInlineStatusBadgeProps> = ({
  children,
  variant = 'neutral',
  className = '',
}) => {
  const styles = {
    success: 'border-[var(--pos-status-success)] text-[var(--pos-status-success)] bg-[var(--pos-success-soft)]',
    warning: 'border-[var(--pos-status-warning)] text-[var(--pos-status-warning)] bg-[var(--pos-warning-soft)]',
    danger: 'border-[var(--pos-status-danger)] text-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)]',
    neutral: 'border-[var(--pos-border)] text-[var(--pos-text-secondary)] bg-[var(--pos-action-secondary)]',
    info: 'border-[var(--pos-status-info)] text-[var(--pos-status-info)] bg-[var(--pos-info-soft)]',
  };

  return (
    <span className={`inline-flex items-center border px-2 py-1 font-sans text-xs font-bold tracking-normal rounded-[var(--pos-radius-control)] ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};

interface PosSelectableTileProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'value'> {
  active?: boolean;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  value?: React.ReactNode;
  status?: React.ReactNode;
  statusVariant?: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  children?: React.ReactNode;
}

export const PosSelectableTile: React.FC<PosSelectableTileProps> = ({
  active = false,
  disabled = false,
  title,
  subtitle,
  value,
  status,
  statusVariant = 'neutral',
  leading,
  trailing,
  children,
  className = '',
  ...props
}) => {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      className={`w-full min-h-12 text-left border rounded-[var(--pos-radius-control)] cursor-pointer select-none transition-all focus:ring-2 focus:ring-[var(--pos-focus-ring)] outline-none disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-[var(--pos-selected-order)] border-l-4 border-l-[var(--pos-action-primary)] border-[var(--pos-border)] text-[var(--pos-text-primary)]'
          : 'bg-[var(--pos-surface)] border-[var(--pos-border)] text-[var(--pos-text-primary)] hover:bg-[var(--pos-surface-raised)] hover:border-[var(--pos-border-strong)]'
      } ${className}`}
      {...props}
    >
      {children ?? (
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {leading && <span className="shrink-0">{leading}</span>}
            <div className="min-w-0">
              {title && <span className="font-sans text-base font-semibold text-[var(--pos-text-primary)] break-words block">{title}</span>}
              {subtitle && <span className="font-sans text-xs text-[var(--pos-text-muted)] tracking-normal break-words block mt-0.5">{subtitle}</span>}
            </div>
          </div>
          {(value || status || trailing) && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:max-w-[50%]">
            {value && <span className="min-w-0 break-words font-sans text-sm font-semibold tabular-nums text-[var(--pos-text-primary)]">{value}</span>}
            {status && <PosInlineStatusBadge variant={statusVariant}>{status}</PosInlineStatusBadge>}
            {trailing}
          </div>}
        </div>
      )}
    </button>
  );
};

// Compact Context Button
interface PosContextButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const PosContextButton: React.FC<PosContextButtonProps> = ({
  children,
  active = false,
  className = '',
  ...props
}) => {
  return (
    <button
      type="button"
      className={`min-w-12 min-h-12 px-4 font-sans font-medium text-xs rounded-[var(--pos-radius-control)] border text-left flex items-center justify-between select-none cursor-pointer tracking-tight
        ${active
          ? 'bg-[var(--pos-action-primary)] text-[var(--pos-on-action)] border-[var(--pos-action-primary)]'
          : 'bg-[var(--pos-surface)] text-[var(--pos-text-secondary)] border-[var(--pos-border)] hover:bg-[var(--pos-bg)]'
        } ${props.disabled ? 'opacity-40 cursor-not-allowed' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

/** Диалог сохраняет владельца draft и при переходе compact ↔ rail не меняет DOM содержимого. */
interface PosDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'default' | 'wide';
  bodyClassName?: string;
  presentation?: 'auto' | 'sheet' | 'fullscreen';
  /** Короткое подтверждение/сетевой запрос может запретить внешнее закрытие. */
  dismissible?: boolean;
  busy?: boolean;
  /** Внешнее закрытие не теряет несохранённую форму; явный Cancel остаётся отказом от неё. */
  dirty?: boolean;
  /** Один экземпляр содержимого: compact-диалог становится rail на широком экране. */
  inlineAt?: 'lg';
  className?: string;
}

export const PosDialog: React.FC<PosDialogProps> = ({
  isOpen, onClose, title, closeLabel = title, children, footer, size = 'default',
  bodyClassName = 'p-4 sm:p-6', presentation = 'auto', dismissible = true,
  busy = false, dirty = false, inlineAt, className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const [discarding, setDiscarding] = useState(false);
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;
  const dismissRef = useRef(dismissible && !busy); dismissRef.current = dismissible && !busy;
  const close = useCallback(() => {
    if (!dismissRef.current) return;
    if (dirtyRef.current) setDiscarding(true);
    else closeRef.current();
  }, []);
  useEffect(() => { if (!isOpen) setDiscarding(false); }, [isOpen]);
  const [inline, setInline] = useState(() => Boolean(inlineAt && typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches));
  useEffect(() => {
    if (!inlineAt) return;
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setInline(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [inlineAt]);
  const titleId = useId();
  const modal = isOpen && !inline;
  useDialogFocus(modal, ref, close);
  if (!isOpen && !inlineAt) return null;
  return (
    <>
    <div className={`pos-dialog-wrap pos-dialog-${presentation} ${inlineAt ? 'pos-dialog-inline-lg' : ''} ${isOpen ? 'is-open' : ''} ${className}`}>
      <div className="pos-dialog-backdrop" onClick={close} aria-hidden="true" />
      <div ref={ref} tabIndex={modal ? -1 : undefined} role={modal ? 'dialog' : undefined}
        aria-modal={modal || undefined} aria-labelledby={modal ? titleId : undefined} aria-busy={busy || undefined}
        className={`pos-dialog-content ${size === 'wide' ? 'pos-dialog-wide' : ''}`}>
        <div className="pos-dialog-header">
          <h2 id={titleId} className="text-lg font-semibold min-w-0 break-words">{title}</h2>
          <PosIconButton label={closeLabel} variant="ghost" disabled={!dismissible || busy} onClick={close} icon={<X className="w-5 h-5" />} />
        </div>
        <div className={`pos-dialog-body pos-scrollbar-thin ${bodyClassName}`}>{children}</div>
        {footer && <div className="pos-dialog-footer">{footer}</div>}
      </div>
    </div>
    {discarding && <DiscardChangesDialog onClose={() => setDiscarding(false)} onDiscard={() => { setDiscarding(false); closeRef.current(); }} />}
    </>
  );
};

/** Короткое подтверждение использует тот же фокус и safe-area, что рабочий редактор. */
function DiscardChangesDialog({ onClose, onDiscard }: { onClose: () => void; onDiscard: () => void }) {
  const { t } = useI18n();
  return <PosDialog isOpen onClose={onClose} title={t('common.unsavedChanges')} closeLabel={t('common.cancel')} presentation="sheet" footer={
    <div className="flex flex-wrap gap-2 w-full justify-end">
      <PosButton onClick={onClose}>{t('common.cancel')}</PosButton>
      <PosButton variant="danger" onClick={onDiscard}>{t('common.discardChanges')}</PosButton>
    </div>
  }><p>{t('common.unsavedChangesDesc')}</p></PosDialog>;
}

// Section header
interface PosSectionHeaderProps {
  title: string;
  badge?: string;
  actions?: React.ReactNode;
}

export const PosSectionHeader: React.FC<PosSectionHeaderProps> = ({
  title,
  badge,
  actions
}) => {
  return (
    <div className="min-h-[64px] shrink-0 gap-3 flex-wrap py-2 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-4 sm:px-6 flex items-center justify-between select-none">
      <div className="flex items-center gap-3">
        <h2 className="font-sans text-lg font-semibold text-[var(--pos-text-primary)]">
          {title}
        </h2>
        {badge && (
          <span className="bg-[var(--pos-action-secondary)] border border-[var(--pos-border)] font-sans text-xs px-2 py-0.5 font-bold tracking-tight text-[var(--pos-text-secondary)]">
            {badge}
          </span>
        )}
      </div>
      {actions && <div className="flex gap-2 shrink-0">{actions}</div>}
    </div>
  );
};

interface PosRailHeaderProps {
  title: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PosRailHeader: React.FC<PosRailHeaderProps> = ({
  title,
  badge,
  actions,
  className = '',
}) => {
  return (
    <div className={`min-h-[64px] py-2 gap-2 border-b border-[var(--pos-border)] px-4 flex items-center justify-between bg-[var(--pos-surface-raised)] select-none shrink-0 ${className}`}>
      <div className="min-w-0 flex items-center gap-2">
        <span className="font-sans text-base font-semibold text-[var(--pos-text-primary)] truncate">
          {title}
        </span>
        {badge && <span className="shrink-0">{badge}</span>}
      </div>
      {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
    </div>
  );
};

// Tabs component
interface PosTabItem {
  id: string;
  label: string;
  count?: number;
}

interface PosTabsProps {
  id: string;
  items: PosTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  idPrefix?: string;
}

export const PosTabs: React.FC<PosTabsProps> = ({
  id,
  items,
  activeId,
  onChange,
  idPrefix = 'tab'
}) => {
  return (
    <div id={id} className="flex shrink-0 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] pos-scrollarea-x pos-scrollbar-thin max-w-full">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            id={`${idPrefix}-${item.id}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(item.id)}
            className={`min-w-12 min-h-[52px] px-4 font-sans text-sm tracking-normal font-bold border-r border-[var(--pos-border)] select-none cursor-pointer transition-all shrink-0 relative
              ${isActive
                ? 'bg-[var(--pos-surface-raised)] text-[var(--pos-text-primary)] border-b-2 border-b-[var(--pos-action-primary)]'
                : 'bg-transparent text-[var(--pos-text-muted)] hover:text-[var(--pos-text-primary)]'
              }`}
          >
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span className="ml-2 font-sans bg-[var(--pos-action-primary)] text-[var(--pos-on-action)] text-xs px-1.5 py-0.5 rounded-[var(--pos-radius-control)] font-bold">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// Stepper for Quantities
interface PosQuantityStepperProps {
  value: number;
  id: string;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export const PosQuantityStepper: React.FC<PosQuantityStepperProps> = ({
  value,
  id,
  onChange,
  decreaseLabel,
  increaseLabel,
  min = 1,
  max = 99,
  disabled = false
}) => {
  return (
    <div className="flex items-center border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] h-[52px]">
      <button
        id={`${id}-decrease`}
        type="button"
        aria-label={decreaseLabel}
        disabled={disabled || value <= min}
        className="w-12 h-full flex items-center justify-center border-r border-[var(--pos-border)] hover:bg-[var(--pos-border)] cursor-pointer select-none text-[var(--pos-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed"
        onClick={() => onChange(value - 1)}
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-12 text-center font-sans font-bold text-base text-[var(--pos-text-primary)]">
        {value}
      </span>
      <button
        id={`${id}-increase`}
        type="button"
        aria-label={increaseLabel}
        disabled={disabled || value >= max}
        className="w-12 h-full flex items-center justify-center border-l border-[var(--pos-border)] hover:bg-[var(--pos-border)] cursor-pointer select-none text-[var(--pos-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed"
        onClick={() => onChange(value + 1)}
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
};

// Information banner / Notification warning
interface PosBannerProps {
  type?: 'info' | 'warning' | 'danger' | 'success';
  message: string;
  action?: React.ReactNode;
}

export const PosBanner: React.FC<PosBannerProps> = ({
  type = 'info',
  message,
  action
}) => {
  const icons = { info: Info, warning: AlertTriangle, danger: CircleAlert, success: CheckCircle };
  const Icon = icons[type];
  return (
    <div role={type === 'danger' ? 'alert' : 'status'} className={`pos-banner pos-banner-${type}`}>
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

// Status Strip
interface PosStatusStripProps {
  title: string;
  message: string;
  variant?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}

export const PosStatusStrip: React.FC<PosStatusStripProps> = ({
  title,
  message,
  variant = 'neutral'
}) => {
  const borderColors = {
    neutral: 'border-l-[var(--pos-border-strong)] bg-[var(--pos-surface-raised)]',
    accent: 'border-l-[var(--pos-sync-pending)] bg-violet-50/10',
    success: 'border-l-[var(--pos-status-success)] bg-[var(--pos-success-soft)]',
    warning: 'border-l-[var(--pos-status-warning)] bg-[var(--pos-warning-soft)]',
    danger: 'border-l-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)]',
  };

  return (
    <div className={`border-l-4 px-4 py-2 border border-y-[var(--pos-border)] border-r-[var(--pos-border)] rounded-[var(--pos-radius-control)] flex flex-col gap-0.5 select-none ${borderColors[variant]}`}>
      <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">
        {title}
      </span>
      <span className="font-sans text-sm font-semibold text-[var(--pos-text-secondary)]">
        {message}
      </span>
    </div>
  );
};

// Pagination controls
interface PosPaginationProps {
  currentPage: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  onPrev: () => void;
  onNext: () => void;
  label?: string;
  prevLabel?: string;
  nextLabel?: string;
}

export const PosPagination: React.FC<PosPaginationProps> = ({
  currentPage,
  isFirstPage,
  isLastPage,
  onPrev,
  onNext,
  label = String(currentPage),
  prevLabel,
  nextLabel,
}) => {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between py-2 px-4 border border-[var(--pos-border)] bg-[var(--pos-surface)] select-none">
      <span className="font-sans text-xs font-bold text-[var(--pos-text-secondary)]">{label}</span>
      <div className="flex gap-1">
        <PosIconButton
          onClick={onPrev}
          disabled={isFirstPage}
          label={prevLabel ?? t('common.previous')}
          variant="neutral"
          icon={<ChevronLeft className="w-4 h-4" />}
        />
        <PosIconButton
          onClick={onNext}
          disabled={isLastPage}
          label={nextLabel ?? t('common.next')}
          variant="neutral"
          icon={<ChevronRight className="w-4 h-4" />}
        />
      </div>
    </div>
  );
};

// Empty State visualizer
interface PosEmptyStateProps {
  title: string;
  description: string;
  buttonLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const PosEmptyState: React.FC<PosEmptyStateProps> = ({
  title,
  description,
  buttonLabel,
  onAction,
  icon
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-6 border border-[var(--pos-border)] bg-[var(--pos-surface)] py-8 select-none max-w-lg mx-auto my-6">
      {icon && <div className="text-[var(--pos-text-muted)] mb-4 shrink-0">{icon}</div>}
      <h3 className="font-sans text-lg font-semibold text-[var(--pos-text-primary)] mb-2">
        {title}
      </h3>
      <p className="font-sans text-xs md:text-sm text-[var(--pos-text-muted)] mb-6 max-w-xs leading-relaxed">
        {description}
      </p>
      {buttonLabel && onAction && (
        <PosButton variant="primary" size="sm" onClick={onAction}>
          {buttonLabel}
        </PosButton>
      )}
    </div>
  );
};

// Metric and session indicators
interface PosMetricCardProps {
  title: string;
  value: string | number;
  highlight?: boolean;
  statusText?: string;
  statusVariant?: 'success' | 'warning' | 'danger' | 'info';
}

export const PosMetricCard: React.FC<PosMetricCardProps> = ({
  title,
  value,
  highlight = false,
  statusText,
  statusVariant = 'info'
}) => {
  const statusColors = {
    info: 'text-[var(--pos-status-info)] border-[var(--pos-status-info)]',
    success: 'text-[var(--pos-status-success)] border-[var(--pos-status-success)]',
    warning: 'text-[var(--pos-status-warning)] border-[var(--pos-status-warning)]',
    danger: 'text-[var(--pos-status-danger)] border-[var(--pos-status-danger)]'
  };

  return (
    <div className={`p-5 border border-[var(--pos-border)] rounded-[var(--pos-radius-control)] flex flex-col justify-between shrink-0 select-none bg-[var(--pos-surface)]`}>
      <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)] mb-3">
        {title}
      </span>
      <div className="flex items-baseline justify-between gap-2 mt-auto">
        <span className={`font-sans text-2xl font-bold tabular-nums tracking-tight text-[var(--pos-text-primary)]`}>
          {value}
        </span>
        {statusText && (
          <span className={`font-sans text-xs px-1.5 py-0.5 border font-semibold ${statusColors[statusVariant]}`}>
            {statusText}
          </span>
        )}
      </div>
    </div>
  );
};

// Skeletons for loaders
export const PosSkeleton: React.FC<{ type?: 'grid' | 'lines' | 'card' }> = ({ type = 'grid' }) => {
  if (type === 'lines') {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 bg-[var(--pos-action-secondary)] border border-[var(--pos-border)] w-full" />
        ))}
      </div>
    );
  }

  if (type === 'card') {
    return (
      <div className="animate-pulse border border-[var(--pos-border)] p-6 bg-[var(--pos-surface)] space-y-3">
        <div className="h-4 bg-[var(--pos-action-secondary)] w-1/3" />
        <div className="h-8 bg-[var(--pos-action-secondary)] w-1/2" />
        <div className="h-4 bg-[var(--pos-action-secondary)] w-2/3" />
      </div>
    );
  }

  return (
    <div className="animate-pulse grid grid-cols-2 shadow-sm md:grid-cols-3 lg:grid-cols-4 gap-4 p-2">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="h-[112px] bg-[var(--pos-surface-raised)] border border-[var(--pos-border)] rounded-[var(--pos-radius-control)]" />
      ))}
    </div>
  );
};

/**
 * Единая ширина правой (контекстной) секции экрана для всех разделов POS.
 * Эталон — панель адаптеров и принтеров в `Настройки`: она задает ширину,
 * при которой правая колонка вмещает строки статусов и действия без переносов.
 * Разделы подключают её к своему layout-контейнеру, а не переопределяют локально,
 * чтобы переключение между разделами не сдвигало границу основной области.
 */
export const POS_SIDE_PANEL_WIDTH = 'w-full lg:w-[390px] xl:w-[430px]';

/**
 * Тот же размер для экранов, где основная область и правая секция собраны grid'ом,
 * а не flex-колонками (KDS-вкладки, mobile waiter). Значения намеренно продублированы
 * литералами: Tailwind собирает классы статическим сканированием исходников и не видит
 * шаблон, собранный из переменной.
 */
export const POS_SIDE_PANEL_GRID = 'lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_430px]';

// Standard Action Rail Panel
export const PosActionRail: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => {
  return (
    <div className={`bg-[var(--pos-surface)] border-l border-[var(--pos-border)] w-full flex flex-col min-h-0 select-none ${className}`}>
      {children}
    </div>
  );
};

// PosDataRow for list items
interface PosDataRowProps {
  title: string;
  subtitle?: string;
  value: string | number;
  highlightValue?: boolean;
}

export const PosDataRow: React.FC<PosDataRowProps> = ({
  title,
  subtitle,
  value,
  highlightValue = false
}) => {
  return (
    <div className="py-3 px-4 border-b border-[var(--pos-border)] flex items-center justify-between hover:bg-[var(--pos-surface-raised)] transition-all">
      <div className="flex flex-col min-w-0">
        <span className="font-sans text-sm font-semibold text-[var(--pos-text-secondary)]">{title}</span>
        {subtitle && <span className="font-sans text-xs text-[var(--pos-text-muted)] tracking-tight mt-0.5">{subtitle}</span>}
      </div>
      <span className={`font-sans text-sm font-bold ${highlightValue ? 'text-[var(--pos-status-success)]' : 'text-[var(--pos-text-primary)]'}`}>
        {value}
      </span>
    </div>
  );
};

// PosFormRow for standard dialog layouts
interface PosFormRowProps {
  label: string;
  id: string;
  error?: string;
  children: React.ReactNode;
}

export const PosFormRow: React.FC<PosFormRowProps> = ({
  label,
  id,
  error,
  children
}) => {
  return (
    <div className="flex flex-col gap-1.5 mb-4">
      <label htmlFor={id} className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-secondary)] select-none">
        {label}
      </label>
      <div className="relative">
        {children}
      </div>
      {error && (
        <span className="font-sans text-xs font-semibold text-[var(--pos-status-danger)] animate-fade-in">
          {error}
        </span>
      )}
    </div>
  );
};
