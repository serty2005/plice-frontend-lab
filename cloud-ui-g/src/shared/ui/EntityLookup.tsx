import { ChevronDown, LoaderCircle, MoreHorizontal, Plus, X } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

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
  /**
   * Подсказка к пункту списка. Показывается при наведении, при переходе по
   * пунктам клавишами и по долгому нажатию на сенсорном экране; связана с
   * пунктом через aria-describedby.
   */
  getItemDescription?: (item: T) => string | undefined;
  placeholder: string;
  inputLabel: string;
  describedBy?: string;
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
  /** Полностью заменяет border/bg/text-цвет anchor-контрола (например, для темного sidebar); по умолчанию — стандартная светлая Cloud-тема. */
  controlClassName?: string;
  popoverClassName?: string;
};

type Row<T> = { item: T; source: 'featured' | 'result'; key: EntityLookupKey };

type Rect = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left' | 'width' | 'height'>;

// Долгое нажатие на сенсорном экране показывает подсказку вместо выбора пункта.
const LONG_PRESS_MS = 500;

/**
 * Позиция подсказки пункта: справа от списка, при нехватке места — слева, а на
 * узком экране — под пунктом. Чистая геометрия, проверяется без layout.
 */
export function resolveItemTooltipPosition({ option, panel, tooltip, viewportWidth, viewportHeight, gap = 6, padding = 8 }: {
  option: Rect; panel: Rect; tooltip: Pick<Rect, 'width' | 'height'>; viewportWidth: number; viewportHeight: number; gap?: number; padding?: number;
}) {
  const clampTop = (top: number) => Math.min(Math.max(padding, top), Math.max(padding, viewportHeight - padding - tooltip.height));
  if (panel.right + gap + tooltip.width <= viewportWidth - padding) return { left: panel.right + gap, top: clampTop(option.top) };
  if (panel.left - gap - tooltip.width >= padding) return { left: panel.left - gap - tooltip.width, top: clampTop(option.top) };
  const below = option.bottom + gap;
  const top = below + tooltip.height <= viewportHeight - padding ? below : option.top - gap - tooltip.height;
  return { left: Math.min(Math.max(padding, option.left), Math.max(padding, viewportWidth - padding - tooltip.width)), top: clampTop(top) };
}

/**
 * Универсальный controlled lookup. Подтвержденное value никогда не выводится
 * из поискового query: consumer получает изменение только после явного выбора.
 */
export default function EntityLookup<T>({
  id, value, items, featuredItems = [], getKey, getTextValue, getSearchText,
  renderItem, renderValue, onChange, onQueryChange, filterItems, onCreate,
  onOpenDetails, isItemDisabled, getItemDescription, placeholder, inputLabel, describedBy, openLabel,
  createLabel, detailsLabel, clearLabel, featuredLabel, resultsLabel,
  loadingLabel, emptyLabel, error, loading = false, disabled = false,
  readOnly = false, invalid = false, clearable = false, required = false,
  size = 'default', maxResults = 20, className = '', controlClassName,
  popoverClassName = '',
}: EntityLookupProps<T>) {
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
  const descriptionId = `${id}-item-description`;
  // Подсказка не показывается для пункта, подсвеченного автоматически при
  // открытии списка, — только после наведения, клавиш или долгого нажатия.
  const [describing, setDescribing] = useState(false);
  const longPress = useRef<{ timer: ReturnType<typeof setTimeout> | null; firedKey: EntityLookupKey | null }>({ timer: null, firedKey: null });

  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);
  useEffect(() => {
    if (!open) setQuery(selectedText);
  }, [open, selectedText]);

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
    setDescribing(false);
    setQuery(selectedText);
  };
  const select = (item: T) => {
    if (isItemDisabled?.(item)) return;
    onChange(item);
    setQuery(getTextValue(item));
    setOpen(false);
    setActiveKey(null);
    setDescribing(false);
  };
  const move = (where: 'next' | 'previous' | 'first' | 'last') => {
    if (!enabledRows.length) return;
    const current = enabledRows.findIndex((row) => row.key === activeKey);
    const index = where === 'first' ? 0 : where === 'last' ? enabledRows.length - 1
      : where === 'next' ? (current + 1 + enabledRows.length) % enabledRows.length
        : (current - 1 + enabledRows.length) % enabledRows.length;
    setActiveKey(enabledRows[index].key);
    setDescribing(true);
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
    // Action может синхронно открыть доменную modal. Portal списка закрывается
    // до callback, чтобы не остаться слоем z-60 поверх новой modal z-50.
    // Query сохраняем отдельно: close() намеренно восстанавливает selectedText.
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
  const actionLabel = value ? detailsLabel : createLabel;
  const showAction = Boolean(value ? onOpenDetails : onCreate);
  const height = size === 'touch' ? 'h-12' : 'h-7 max-[800px]:h-9';
  const activeId = activeKey === null ? undefined : `${listId}-option-${String(activeKey)}`;
  const activeRow = activeKey === null ? undefined : rows.find((row) => row.key === activeKey);
  const description = open && describing && activeRow && getItemDescription ? getItemDescription(activeRow.item) : undefined;
  const cancelLongPress = () => {
    if (longPress.current.timer) clearTimeout(longPress.current.timer);
    longPress.current.timer = null;
  };
  useEffect(() => cancelLongPress, []);

  return (
    <div className={className}>
      <div ref={anchorRef} className={`relative flex min-w-0 overflow-hidden rounded border ${height} ${disabled ? 'opacity-60' : ''} ${controlClassName ?? `bg-pos-surface text-pos-text-primary focus-within:border-pos-accent focus-within:ring-2 focus-within:ring-pos-accent-soft ${invalid ? 'border-pos-danger' : 'border-pos-border-strong'}`}`}>
        <input
          ref={inputRef} id={id} role="combobox" aria-label={inputLabel} aria-describedby={describedBy}
          aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={open ? activeId : undefined} aria-invalid={invalid || undefined}
          aria-required={required || undefined} aria-disabled={disabled || undefined}
          value={open ? query : selectedText} placeholder={placeholder} title={selectedText || placeholder}
          readOnly={readOnly} disabled={disabled} onKeyDown={onKeyDown}
          onFocus={() => { if (!readOnly) { setOpen(true); setQuery(''); } }}
          onClick={() => { if (!readOnly) setOpen(true); }}
          onChange={(event) => { setQuery(event.target.value); onQueryChange?.(event.target.value); setOpen(true); }}
          className={`entity-lookup-input min-w-0 flex-1 px-2.5 text-sm outline-none placeholder:text-pos-text-muted ${value && renderValue && !open ? 'text-transparent' : ''}`}
        />
        {value && renderValue && !open ? <div title={selectedText} className="pointer-events-none absolute inset-y-0 left-0 right-18 flex min-w-0 items-center truncate px-2.5 text-sm">{renderValue(value)}</div> : null}
        {clearable && value && !disabled && !readOnly && clearLabel ? (
          <button type="button" aria-label={clearLabel} title={clearLabel} className="grid w-9 shrink-0 place-items-center border-l border-pos-border hover:bg-pos-surface-raised" onClick={() => { onChange(null); setQuery(''); }}><X className="h-4 w-4" /></button>
        ) : null}
        <button type="button" aria-label={openLabel} title={openLabel} disabled={disabled || readOnly} className="grid w-9 shrink-0 place-items-center border-l border-pos-border hover:bg-pos-surface-raised disabled:cursor-not-allowed" onClick={() => { if (open) close(); else inputRef.current?.focus(); }}><ChevronDown className={`h-4 w-4 ${open ? 'rotate-180' : ''}`} /></button>
        {showAction && actionLabel ? (
          <button type="button" aria-label={actionLabel} title={actionLabel} disabled={disabled || readOnly || actionBusy} className="grid w-9 shrink-0 place-items-center border-l border-pos-border hover:bg-pos-surface-raised disabled:cursor-not-allowed" onPointerDown={(event) => event.preventDefault()} onClick={() => void runAction()}>
            {actionBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : value ? <MoreHorizontal className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
      <Popover open={open && !disabled && !readOnly} anchorRef={anchorRef} onClose={close} id={listId} role="listbox" matchAnchorWidth gap={-1} className={`rounded border border-pos-border-strong bg-pos-surface p-1 shadow-md data-[placement=bottom]:rounded-t-none data-[placement=top]:rounded-b-none ${popoverClassName}`}>
        {loading ? <p role="status" className="px-2 py-2 text-xs text-pos-text-secondary">{loadingLabel}</p>
          : error ? <p role="alert" className="px-2 py-2 text-xs text-pos-danger">{error}</p>
            : rows.length === 0 ? <p className="px-2 py-2 text-xs text-pos-text-secondary">{emptyLabel}</p>
              : <>
                {(['featured', 'result'] as const).map((source) => {
                  const section = rows.filter((row) => row.source === source);
                  if (!section.length) return null;
                  return <div key={source} role="group" aria-label={source === 'featured' ? featuredLabel : resultsLabel}>
                    <p className="px-2 pb-1 pt-2 text-[11px] font-semibold text-pos-text-muted">{source === 'featured' ? featuredLabel : resultsLabel}</p>
                    {section.map((row) => {
                      const itemDisabled = Boolean(isItemDisabled?.(row.item));
                      const selected = value !== null && getKey(value) === row.key;
                      const active = activeKey === row.key;
                      const state: EntityLookupItemState = { selected, active, disabled: itemDisabled, source };
                      return <button key={row.key} ref={(node) => { if (node) optionRefs.current.set(row.key, node); else optionRefs.current.delete(row.key); }} id={`${listId}-option-${String(row.key)}`} type="button" role="option" aria-selected={selected} aria-disabled={itemDisabled || undefined} disabled={itemDisabled} title={getItemDescription ? undefined : getTextValue(row.item)} aria-describedby={active && description ? descriptionId : undefined}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          longPress.current.firedKey = null;
                          if (event.pointerType !== 'touch' || !getItemDescription || itemDisabled) return;
                          cancelLongPress();
                          longPress.current.timer = setTimeout(() => {
                            longPress.current.timer = null;
                            longPress.current.firedKey = row.key;
                            setActiveKey(row.key);
                            setDescribing(true);
                          }, LONG_PRESS_MS);
                        }}
                        onPointerUp={cancelLongPress} onPointerCancel={cancelLongPress} onPointerLeave={cancelLongPress}
                        onMouseEnter={() => { if (!itemDisabled) { setActiveKey(row.key); setDescribing(true); } }}
                        onClick={() => {
                          // Отпускание после долгого нажатия только показывает подсказку.
                          if (longPress.current.firedKey === row.key) { longPress.current.firedKey = null; return; }
                          select(row.item);
                        }} className={`block w-full rounded-md px-2 py-1.5 text-left text-xs outline-none ${active ? 'bg-pos-accent-soft' : 'hover:bg-pos-surface-raised'} disabled:cursor-not-allowed disabled:opacity-50`}>
                        {renderItem ? renderItem(row.item, state) : <span className="block truncate font-medium">{getTextValue(row.item)}</span>}
                      </button>;
                    })}
                  </div>;
                })}
              </>}
      </Popover>
      {description && activeKey !== null ? <ItemTooltip id={descriptionId} listId={listId} option={optionRefs.current.get(activeKey) ?? null} text={description} /> : null}
    </div>
  );
}

function ItemTooltip({ id, listId, option, text }: { id: string; listId: string; option: HTMLElement | null; text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const panel = document.getElementById(listId);
    const tooltip = ref.current;
    if (!option || !panel || !tooltip) return;
    setPosition(resolveItemTooltipPosition({
      option: option.getBoundingClientRect(), panel: panel.getBoundingClientRect(), tooltip: tooltip.getBoundingClientRect(),
      viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
    }));
  }, [listId, option, text]);
  if (typeof document === 'undefined') return null;
  const style: CSSProperties = { position: 'fixed', top: position?.top ?? 0, left: position?.left ?? 0, visibility: position ? 'visible' : 'hidden' };
  // pointer-events-none: подсказка не перехватывает наведение и не закрывает список.
  return createPortal(<div ref={ref} id={id} role="tooltip" style={style} className="ui-popover pointer-events-none z-[61] max-w-xs px-3 py-2 text-xs">{text}</div>, document.body);
}
