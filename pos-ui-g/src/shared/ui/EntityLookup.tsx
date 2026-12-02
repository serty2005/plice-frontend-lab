import { ChevronDown, LoaderCircle, MoreHorizontal, Plus, X } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { isAndroidHost } from '../keyboard/hostInputPolicy';
import { useTouchKeyboardContext } from '../keyboard/TouchKeyboardContext';
import Popover from './Popover';

export type EntityLookupKey = string | number;
export type EntityLookupItemState = {
  selected: boolean;
  active: boolean;
  disabled: boolean;
  source: 'featured' | 'result';
};

export type EntityLookupProps<T> = {
  id: string;
  value: T | null;
  items: readonly T[];
  featuredItems?: readonly T[];
  getKey: (item: T) => EntityLookupKey;
  getTextValue: (item: T) => string;
  getSearchText?: (item: T) => string;
  renderItem?: (item: T, state: EntityLookupItemState) => ReactNode;
  renderValue?: (item: T) => ReactNode;
  onChange: (item: T | null) => void;
  onQueryChange?: (query: string) => void;
  filterItems?: (items: readonly T[], query: string) => readonly T[];
  onCreate?: (query: string) => void | T | null | Promise<void | T | null>;
  onOpenDetails?: (item: T) => void | Promise<void>;
  isItemDisabled?: (item: T) => boolean;
  placeholder: string;
  inputLabel: string;
  openLabel: string;
  createLabel?: string;
  detailsLabel?: string;
  clearLabel?: string;
  featuredLabel: string;
  resultsLabel: string;
  loadingLabel: string;
  emptyLabel: string;
  error?: string;
  loading?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  clearable?: boolean;
  required?: boolean;
  size?: 'default' | 'touch';
  maxResults?: number;
  className?: string;
  popoverClassName?: string;
};

type Row<T> = { item: T; source: 'featured' | 'result'; key: EntityLookupKey };

const CONTROL_WIDTH_PX: Record<'default' | 'touch', number> = { default: 48, touch: 48 };

/**
 * Универсальный controlled lookup — touch-first порт `cloud-ui-g/shared/ui/EntityLookup`
 * под визуальный язык POS Edge (semantic `--pos-*` tokens, rounded-[var(--pos-radius-control)], touch target 48px).
 * Подтвержденное value никогда не выводится из поискового query: consumer получает изменение
 * только после явного выбора. Текстовый ввод интегрирован с общей плавающей клавиатурой
 * (`TouchKeyboardContext`, тот же механизм, что и `PosTouchInput`) — компонент должен
 * монтироваться под `TouchKeyboardProvider`.
 */
export default function EntityLookup<T>({
  id, value, items, featuredItems = [], getKey, getTextValue, getSearchText,
  renderItem, renderValue, onChange, onQueryChange, filterItems, onCreate,
  onOpenDetails, isItemDisabled, placeholder, inputLabel, openLabel,
  createLabel, detailsLabel, clearLabel, featuredLabel, resultsLabel,
  loadingLabel, emptyLabel, error, loading = false, disabled = false,
  readOnly = false, invalid = false, clearable = false, required = false,
  size = 'touch', maxResults = 20, className = '', popoverClassName = '',
}: EntityLookupProps<T>) {
  const { activeField, openField, syncActiveValue, closeFieldIfActive } = useTouchKeyboardContext();
  const selectedText = value ? getTextValue(value) : '';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selectedText);
  const [activeKey, setActiveKey] = useState<EntityLookupKey | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const optionRefs = useRef(new Map<EntityLookupKey, HTMLButtonElement>());
  const listId = `${id}-listbox`;
  const isKeyboardActive = activeField?.id === id;

  useEffect(() => () => { mountedRef.current = false; }, []);
  // Safe unmount guard — тот же паттерн, что PosTouchInput: не оставляем плавающую
  // клавиатуру привязанной к уже размонтированному полю.
  useEffect(() => () => closeFieldIfActive(id), [id, closeFieldIfActive]);
  useEffect(() => {
    if (!open) setQuery(selectedText);
  }, [open, selectedText]);
  // Держит плавающую клавиатуру синхронизированной, если query меняется программно,
  // пока именно это поле активно.
  useEffect(() => {
    if (isKeyboardActive) syncActiveValue(id, query);
  }, [query, isKeyboardActive, id, syncActiveValue]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const defaultFilter = (source: readonly T[]) => !normalizedQuery ? source : source.filter((item) =>
    (getSearchText?.(item) ?? getTextValue(item)).toLocaleLowerCase().includes(normalizedQuery));
  const filtered = filterItems ? filterItems(items, query) : defaultFilter(items);
  const featured = !normalizedQuery
    ? (filterItems ? filterItems(featuredItems, query) : defaultFilter(featuredItems))
    : [];
  const rows = useMemo(() => {
    const seen = new Set<EntityLookupKey>();
    const next: Row<T>[] = [];
    for (const [source, collection] of [['featured', featured], ['result', filtered]] as const) {
      for (const item of collection) {
        const key = getKey(item);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ item, source, key });
        if (next.length >= maxResults) return next;
      }
    }
    return next;
  }, [featured, filtered, getKey, maxResults]);
  const enabledRows = rows.filter((row) => !isItemDisabled?.(row.item));

  useEffect(() => {
    if (!open) return;
    if (!enabledRows.some((row) => row.key === activeKey)) setActiveKey(enabledRows[0]?.key ?? null);
  }, [activeKey, enabledRows, open]);
  useEffect(() => {
    if (open && activeKey !== null) optionRefs.current.get(activeKey)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeKey, open]);

  const close = () => {
    setOpen(false);
    setActiveKey(null);
    setQuery(selectedText);
  };
  const select = (item: T) => {
    if (isItemDisabled?.(item)) return;
    onChange(item);
    setQuery(getTextValue(item));
    setOpen(false);
    setActiveKey(null);
  };
  const move = (where: 'next' | 'previous' | 'first' | 'last') => {
    if (!enabledRows.length) return;
    const current = enabledRows.findIndex((row) => row.key === activeKey);
    const index = where === 'first' ? 0 : where === 'last' ? enabledRows.length - 1
      : where === 'next' ? (current + 1 + enabledRows.length) % enabledRows.length
        : (current - 1 + enabledRows.length) % enabledRows.length;
    setActiveKey(enabledRows[index].key);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'Tab') { close(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); setOpen(true);
      move(event.key === 'ArrowDown' ? 'next' : event.key === 'ArrowUp' ? 'previous' : event.key === 'Home' ? 'first' : 'last');
      return;
    }
    if (event.key === 'Enter' && open && activeKey !== null) {
      const row = enabledRows.find((candidate) => candidate.key === activeKey);
      if (row) { event.preventDefault(); select(row.item); }
    }
  };
  const runAction = async () => {
    if (actionBusy) return;
    // Action может синхронно открыть доменный PosDialog. Portal списка закрывается
    // до callback, чтобы не остаться слоем z-60 поверх новой modal z-50.
    const actionQuery = query;
    setOpen(false);
    setActiveKey(null);
    setActionBusy(true);
    try {
      if (value && onOpenDetails) await onOpenDetails(value);
      else if (!value && onCreate) {
        const created = await onCreate(actionQuery);
        if (created !== undefined && created !== null && mountedRef.current) onChange(created as T);
      }
    } finally {
      if (mountedRef.current) setActionBusy(false);
    }
  };
  const handleQueryInput = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
    setOpen(true);
  };
  // Общий вход для focus/повторного клика: открывает список и привязывает
  // плавающую клавиатуру к этому полю (тот же контекст, что PosTouchInput).
  const activate = (resetQuery: string | null) => {
    if (disabled || readOnly) return;
    setOpen(true);
    const fieldValue = resetQuery === null ? query : resetQuery;
    if (resetQuery !== null) setQuery(resetQuery);
    // В Android-хосте текстовые поля работают со штатной IME (см. hostInputPolicy).
    if (isAndroidHost()) return;
    openField({ id, kind: 'text', value: fieldValue, onValueChange: handleQueryInput, label: inputLabel });
  };

  const actionLabel = value ? detailsLabel : createLabel;
  const showAction = Boolean(value ? onOpenDetails : onCreate);
  const height = 'min-h-[52px]';
  const controlWidth = 'min-w-12';
  const activeId = activeKey === null ? undefined : `${listId}-option-${String(activeKey)}`;
  const showClear = clearable && Boolean(value) && !disabled && !readOnly && Boolean(clearLabel);
  const showActionButton = showAction && Boolean(actionLabel);
  const trailingButtonCount = (showClear ? 1 : 0) + 1 /* chevron всегда */ + (showActionButton ? 1 : 0);
  const valueOverlayInset = trailingButtonCount * CONTROL_WIDTH_PX[size];

  return (
    <div className={className}>
      <div ref={anchorRef} className={`relative flex min-w-0 overflow-hidden rounded-[var(--pos-radius-control)] border bg-[var(--pos-surface)] text-[var(--pos-text-primary)] focus-within:border-[var(--pos-action-primary)] focus-within:ring-2 focus-within:ring-[var(--pos-focus-ring)] ${height} ${invalid ? 'border-[var(--pos-status-danger)]' : 'border-[var(--pos-border-strong)]'} ${disabled ? 'opacity-60' : ''}`}>
        <input
          ref={inputRef} id={id} role="combobox" aria-label={inputLabel}
          aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={open ? activeId : undefined} aria-invalid={invalid || undefined}
          aria-required={required || undefined} aria-disabled={disabled || undefined}
          value={open ? query : selectedText} placeholder={placeholder} title={selectedText || placeholder}
          readOnly={readOnly} disabled={disabled} onKeyDown={onKeyDown}
          onFocus={() => activate('')}
          onClick={() => { if (!disabled && !readOnly) setOpen(true); }}
          onChange={(event) => handleQueryInput(event.target.value)}
          className={`entity-lookup-input min-w-0 flex-1 bg-transparent px-3 font-sans text-base outline-none placeholder:text-[var(--pos-text-muted)] ${value && renderValue && !open ? 'text-transparent' : ''}`}
        />
        {value && renderValue && !open ? (
          <div title={selectedText} style={{ right: valueOverlayInset }} className="pointer-events-none absolute inset-y-0 left-0 flex min-w-0 items-center truncate px-3 text-sm">
            {renderValue(value)}
          </div>
        ) : null}
        {showClear ? (
          <button type="button" aria-label={clearLabel} title={clearLabel} className={`grid ${controlWidth} shrink-0 place-items-center border-l border-[var(--pos-border)] hover:bg-[var(--pos-surface-raised)]`} onClick={() => { onChange(null); setQuery(''); }}>
            <X className="h-4 w-4" />
          </button>
        ) : null}
        <button type="button" aria-label={openLabel} title={openLabel} disabled={disabled || readOnly} className={`grid ${controlWidth} shrink-0 place-items-center border-l border-[var(--pos-border)] hover:bg-[var(--pos-surface-raised)] disabled:cursor-not-allowed`} onClick={() => { if (open) close(); else inputRef.current?.focus(); }}>
          <ChevronDown className={`h-4 w-4 ${open ? 'rotate-180' : ''}`} />
        </button>
        {showActionButton ? (
          <button type="button" aria-label={actionLabel} title={actionLabel} disabled={disabled || readOnly || actionBusy} className={`grid ${controlWidth} shrink-0 place-items-center border-l border-[var(--pos-border)] hover:bg-[var(--pos-surface-raised)] disabled:cursor-not-allowed`} onPointerDown={(event) => event.preventDefault()} onClick={() => void runAction()}>
            {actionBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : value ? <MoreHorizontal className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
      <Popover open={open && !disabled && !readOnly} anchorRef={anchorRef} onClose={close} id={listId} role="listbox" matchAnchorWidth gap={-1} className={`rounded-[var(--pos-radius-control)] border border-[var(--pos-border-strong)] bg-[var(--pos-surface)] p-1 shadow-xl ${popoverClassName}`}>
        {loading ? <p role="status" className="px-3 py-2 text-xs text-[var(--pos-text-secondary)]">{loadingLabel}</p>
          : error ? <p role="alert" className="px-3 py-2 text-xs text-[var(--pos-status-danger)]">{error}</p>
            : rows.length === 0 ? <p className="px-3 py-2 text-xs text-[var(--pos-text-secondary)]">{emptyLabel}</p>
              : <>
                {(['featured', 'result'] as const).map((source) => {
                  const section = rows.filter((row) => row.source === source);
                  if (!section.length) return null;
                  return <div key={source} role="group" aria-label={source === 'featured' ? featuredLabel : resultsLabel}>
                    <p className="px-2 pb-1 pt-2 font-sans text-xs font-semibold text-[var(--pos-text-muted)]">{source === 'featured' ? featuredLabel : resultsLabel}</p>
                    {section.map((row) => {
                      const itemDisabled = Boolean(isItemDisabled?.(row.item));
                      const selected = value !== null && getKey(value) === row.key;
                      const active = activeKey === row.key;
                      const state: EntityLookupItemState = { selected, active, disabled: itemDisabled, source };
                      return <button key={row.key} ref={(node) => { if (node) optionRefs.current.set(row.key, node); else optionRefs.current.delete(row.key); }} id={`${listId}-option-${String(row.key)}`} type="button" role="option" aria-selected={selected} aria-disabled={itemDisabled || undefined} disabled={itemDisabled} title={getTextValue(row.item)} onPointerDown={(event) => event.preventDefault()} onMouseEnter={() => !itemDisabled && setActiveKey(row.key)} onClick={() => select(row.item)} className={`flex min-h-12 w-full items-center rounded-[var(--pos-radius-control)] border-l-2 px-3 text-left text-sm outline-none ${active ? 'border-l-[var(--pos-action-primary)] bg-[var(--pos-surface-raised)]' : 'border-l-transparent hover:bg-[var(--pos-surface-raised)]'} disabled:cursor-not-allowed disabled:opacity-40`}>
                        {renderItem ? renderItem(row.item, state) : <span className="block truncate font-medium">{getTextValue(row.item)}</span>}
                      </button>;
                    })}
                  </div>;
                })}
              </>}
      </Popover>
    </div>
  );
}
