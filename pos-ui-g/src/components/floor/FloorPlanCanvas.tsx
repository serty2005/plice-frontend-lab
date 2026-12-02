import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { PosIconButton } from '../../shared/ui';
import { useI18n } from '../../shared/i18n/I18nProvider';

type Point = { x: number; y: number };
/** Локальное положение камеры, не изменяющее координаты столов. */
export type FloorPlanView = Point & { scale: number };
const initialView: FloorPlanView = { x: 0, y: 0, scale: 1 };

/** Масштабирует только представление схемы; геометрия и команды столов не меняются. */
export function FloorPlanCanvas({ children, initial = initialView, onViewChange }: { children: ReactNode; initial?: FloorPlanView; onViewChange?: (view: FloorPlanView) => void }) {
  const { t } = useI18n();
  const viewport = useRef<HTMLDivElement>(null);
  const viewRef = useRef<FloorPlanView>(initial);
  const [view, setView] = useState(initial);
  const frame = useRef<number | null>(null);
  const moved = useRef(false);
  function update(next: FloorPlanView) {
    viewRef.current = next;
    if (frame.current === null) frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setView(viewRef.current);
      onViewChange?.(viewRef.current);
    });
  }
  function zoom(factor: number, anchor: Point) {
    const old = viewRef.current;
    const scale = Math.max(0.5, Math.min(4, old.scale * factor));
    const ratio = scale / old.scale;
    update({ scale, x: anchor.x - (anchor.x - old.x) * ratio, y: anchor.y - (anchor.y - old.y) * ratio });
  }
  useEffect(() => {
    const element = viewport.current!;
    const points = new Map<number, Point>();
    let origin: Point | null = null;
    let bounds = element.getBoundingClientRect();
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (points.size === 0) {
        moved.current = false;
        bounds = element.getBoundingClientRect();
        origin = { x: event.clientX, y: event.clientY };
      }
      points.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (points.size > 1) moved.current = true;
      // Capture на исходном элементе сохраняет обычный click кнопки стола.
      const target = event.target as Element;
      target.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const previous = points.get(event.pointerId);
      if (!previous) return;
      const next = { x: event.clientX, y: event.clientY };
      if (points.size === 1) {
        if (!moved.current && origin && Math.hypot(next.x - origin.x, next.y - origin.y) < 6) return;
        moved.current = true;
        update({ ...viewRef.current, x: viewRef.current.x + next.x - previous.x, y: viewRef.current.y + next.y - previous.y });
      } else {
        const other = [...points.entries()].find(([id]) => id !== event.pointerId)![1];
        const before = Math.hypot(previous.x - other.x, previous.y - other.y);
        const after = Math.hypot(next.x - other.x, next.y - other.y);
        if (before > 0) {
          const center = { x: (previous.x + other.x) / 2 - bounds.left, y: (previous.y + other.y) / 2 - bounds.top };
          zoom(after / before, center);
          update({ ...viewRef.current, x: viewRef.current.x + (next.x - previous.x) / 2, y: viewRef.current.y + (next.y - previous.y) / 2 });
        }
        moved.current = true;
      }
      points.set(event.pointerId, next);
    };
    const up = (event: PointerEvent) => { points.delete(event.pointerId); };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      zoom(Math.exp(-event.deltaY * 0.002), { x: event.clientX - rect.left, y: event.clientY - rect.top });
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);
  const centerZoom = (factor: number) => {
    const element = viewport.current!;
    zoom(factor, { x: element.clientWidth / 2, y: element.clientHeight / 2 });
  };
  return <div className="flex min-h-0 flex-1 flex-col gap-2">
    <div className="flex items-center gap-2">
      <PosIconButton label={t('floor.zoomOut')} icon={<Minus className="h-5 w-5" />} onClick={() => centerZoom(1 / 1.25)} />
      <output className="w-14 text-center text-sm tabular-nums" aria-label={t('floor.zoom')}>{Math.round(view.scale * 100)}%</output>
      <PosIconButton label={t('floor.zoomIn')} icon={<Plus className="h-5 w-5" />} onClick={() => centerZoom(1.25)} />
      <PosIconButton label={t('floor.resetView')} icon={<RotateCcw className="h-5 w-5" />} onClick={() => update(initialView)} />
      <span className="hidden text-xs text-[var(--pos-text-muted)] sm:block">{t('floor.gestureHint')}</span>
    </div>
    <div ref={viewport} id="floor-plan-viewport" style={{ containerType: 'size' }} role="region" aria-label={t('floor.scheme')} className="relative min-h-[320px] flex-1 touch-none overflow-hidden rounded-pos border border-[var(--pos-border)] bg-[var(--pos-surface-raised)]"
      onClickCapture={event => { if (moved.current && event.detail > 0) { event.preventDefault(); event.stopPropagation(); } }}>
      <div id="floor-plan-canvas" className="absolute left-0 top-0 origin-top-left" style={{ width: '100cqmin', height: '100cqmin', transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>{children}</div>
    </div>
  </div>;
}
