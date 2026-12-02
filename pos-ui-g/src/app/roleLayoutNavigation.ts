import type { POSSection } from '../types';
import type { RoleLayout, RoleLayoutModeId, RoleLayoutSegmentId, RoleLayoutTabId } from './roleLayout';

/** Открытый экран раскладки: вкладка нижней навигации или режим из «Ещё». */
export type RoleLayoutView =
  | { kind: 'tab'; tab: RoleLayoutTabId }
  | { kind: 'mode'; mode: RoleLayoutModeId };

/** Сегмент второго уровня: сегмент вкладки или подраздел режима из «Ещё». */
export type RoleLayoutScreenSegment = RoleLayoutSegmentId | POSSection | 'orders' | 'kitchen';

export interface RoleLayoutScreen {
  key: string;
  view: RoleLayoutView;
  segments: RoleLayoutScreenSegment[];
}

const posSectionSegment: Record<POSSection, RoleLayoutSegmentId> = {
  floor: 'floor',
  order: 'order',
  activity: 'checks',
  cash: 'cash_shift',
  reports: 'reports',
};

const posSections: POSSection[] = ['floor', 'order', 'activity', 'reports', 'cash'];

export function roleLayoutViewKey(view: RoleLayoutView) {
  return view.kind === 'tab' ? `tab:${view.tab}` : `mode:${view.mode}`;
}

function screenFor(layout: RoleLayout, view: RoleLayoutView): RoleLayoutScreen | null {
  if (view.kind === 'tab') {
    const tab = layout.tabs.find((item) => item.id === view.tab);
    return tab ? { key: roleLayoutViewKey(view), view, segments: tab.segments } : null;
  }
  const overflow = layout.overflow.find((item) => item.mode === view.mode);
  if (!overflow) return null;
  let segments: RoleLayoutScreenSegment[] = [];
  if (view.mode === 'pos') segments = posSections.filter((section) => overflow.destinations.includes(section));
  if (view.mode === 'kds') {
    segments = [
      ...(overflow.destinations.includes('kds_orders') ? ['orders' as const] : []),
      ...(overflow.destinations.some((destination) => destination === 'stop_list' || destination === 'recipes' || destination === 'kitchen_other') ? ['kitchen' as const] : []),
    ];
  }
  // Настройки в «Ещё» тоже используют сегменты: у раскладки одна нижняя навигация.
  if (view.mode === 'settings') segments = ['print', 'theme', 'adapters'];
  return { key: roleLayoutViewKey(view), view, segments };
}

/** Проверяет запрошенный экран против текущей раскладки; иначе — стартовая вкладка. */
export function resolveRoleLayoutScreen(layout: RoleLayout, requested: RoleLayoutView | null): RoleLayoutScreen {
  const screen = requested ? screenFor(layout, requested) : null;
  if (screen) return screen;
  const start: RoleLayoutView = { kind: 'tab', tab: layout.startTab ?? layout.tabs[0].id };
  return screenFor(layout, start)!;
}

/** Выбранный сегмент запоминается на время сессии; неизвестный заменяется первым. */
export function activeRoleLayoutSegment(screen: RoleLayoutScreen, remembered: string | undefined): RoleLayoutScreenSegment | null {
  const match = screen.segments.find((segment) => segment === remembered);
  return match ?? screen.segments[0] ?? null;
}

/** Раздел POS, который показывает сегмент вкладки или режима «Ещё». */
export function roleLayoutSegmentSection(segment: RoleLayoutScreenSegment | null): POSSection | null {
  if (!segment) return null;
  if ((posSections as string[]).includes(segment)) return segment as POSSection;
  const entry = Object.entries(posSectionSegment).find(([, value]) => value === segment);
  return entry ? (entry[0] as POSSection) : null;
}

/**
 * Где раскладка показывает раздел POS. Экраны переключают раздел через общий
 * `currentSection` (стол → заказ, оплата → касса, чек → заказ); раскладка обязана
 * открыть вкладку или режим «Ещё», где этот раздел находится.
 */
export function locateRoleLayoutPosSection(layout: RoleLayout, section: POSSection): { view: RoleLayoutView; segment: RoleLayoutScreenSegment } | null {
  const segment = posSectionSegment[section];
  const tab = layout.tabs.find((item) => item.segments.includes(segment));
  if (tab) return { view: { kind: 'tab', tab: tab.id }, segment };
  const pos = layout.overflow.find((item) => item.mode === 'pos');
  if (pos?.destinations.includes(section)) return { view: { kind: 'mode', mode: 'pos' }, segment: section };
  return null;
}

/** Экран доставки раскладки: вкладка «Очередь» или режим из «Ещё». */
export function locateRoleLayoutDelivery(layout: RoleLayout): RoleLayoutView | null {
  if (layout.tabs.some((item) => item.id === 'delivery_queue')) return { kind: 'tab', tab: 'delivery_queue' };
  if (layout.overflow.some((item) => item.mode === 'delivery')) return { kind: 'mode', mode: 'delivery' };
  return null;
}
