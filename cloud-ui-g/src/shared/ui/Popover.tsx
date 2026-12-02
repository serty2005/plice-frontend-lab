import { createPortal } from 'react-dom';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';

type Rect = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left' | 'width' | 'height'>;

type PositionInput = {
  anchor: Rect;
  panel: Rect;
  viewportWidth: number;
  viewportHeight: number;
  align?: 'start' | 'end';
  gap?: number;
  padding?: number;
};

export type PopoverPosition = {
  top: number;
  left: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
};

// Чистая геометрия вынесена отдельно, чтобы flip/clamp можно было проверять без
// браузерного layout. Верх выбирается только когда снизу теснее, чем сверху.
export function resolvePopoverPosition({
  anchor,
  panel,
  viewportWidth,
  viewportHeight,
  align = 'start',
  gap = 4,
  padding = 8,
}: PositionInput): PopoverPosition {
  const availableBelow = Math.max(0, viewportHeight - anchor.bottom - gap - padding);
  const availableAbove = Math.max(0, anchor.top - gap - padding);
  const placement = panel.height > availableBelow && availableAbove > availableBelow ? 'top' : 'bottom';
  const maxHeight = placement === 'top' ? availableAbove : availableBelow;
  const unclampedTop = placement === 'top'
    ? anchor.top - gap - Math.min(panel.height, maxHeight)
    : anchor.bottom + gap;
  const preferredLeft = align === 'end' ? anchor.right - panel.width : anchor.left;
  const maxLeft = Math.max(padding, viewportWidth - padding - panel.width);

  return {
    top: Math.max(padding, unclampedTop),
    left: Math.min(Math.max(padding, preferredLeft), maxLeft),
    maxHeight,
    placement,
  };
}

type Props = {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  id?: string;
  role?: string;
  as?: 'div' | 'ul';
  align?: 'start' | 'end';
  gap?: number;
  matchAnchorWidth?: boolean;
  className?: string;
};

/** Portal-панель поверх Modal: слой z-[60] намеренно выше modal layer z-50. */
export default function Popover({
  open,
  anchorRef,
  onClose,
  children,
  id,
  role,
  as = 'div',
  align = 'start',
  gap = 4,
  matchAnchorWidth = false,
  className = '',
}: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  onCloseRef.current = onClose;

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    setPosition(resolvePopoverPosition({
      anchor: anchor.getBoundingClientRect(),
      panel: panel.getBoundingClientRect(),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align,
      gap,
    }));
  }, [align, anchorRef, gap]);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition, children]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const anchor = anchorRef.current;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel?.contains(target) && !anchor?.contains(target)) onCloseRef.current();
    };
    const closeOnFocusLoss = (event: FocusEvent) => {
      const target = event.target as Node;
      if (!panel?.contains(target) && !anchor?.contains(target)) onCloseRef.current();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
      anchor?.focus();
    };
    const recalculate = () => updatePosition();

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOnFocusLoss);
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', recalculate);
    window.addEventListener('scroll', recalculate, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(recalculate);
    if (panel) observer?.observe(panel);
    if (anchor) observer?.observe(anchor);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOnFocusLoss);
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', recalculate);
      window.removeEventListener('scroll', recalculate, true);
      observer?.disconnect();
    };
  }, [anchorRef, open, updatePosition]);

  if (!open || typeof document === 'undefined') return null;

  const Panel = as;
  const style: CSSProperties = {
    position: 'fixed',
    top: position?.top ?? 0,
    left: position?.left ?? 0,
    maxHeight: position?.maxHeight,
    width: matchAnchorWidth ? anchorRef.current?.getBoundingClientRect().width : undefined,
    visibility: position ? 'visible' : 'hidden',
  };

  return createPortal(
    <Panel
      ref={panelRef as never}
      id={id}
      role={role}
      data-popover-open="true"
      data-placement={position?.placement}
      style={style}
      className={`z-[60] overflow-y-auto ${className}`}
    >
      {children}
    </Panel>,
    document.body,
  );
}
