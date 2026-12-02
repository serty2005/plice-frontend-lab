import { hasEntitlement } from '../shared/licenseModules';
import { permissions } from '../types';

/**
 * Раскладка Edge UI по правам роли (design the original product change §2, ADR-044).
 *
 * Вход — только права actor context и лицензии: role_id и имя роли не используются,
 * потому что роль в Cloud можно скопировать, переименовать и изменить. Раскладка
 * только компонует разделы; каждое действие внутри по-прежнему гейтится точным
 * правом и авторитетно проверяется backend.
 */
export type RoleLayoutKind = 'legacy' | 'manager' | 'kitchen' | 'delivery' | 'documents' | 'checker';

export type RoleLayoutSurface = 'desktop' | 'waiter';

export type RoleLayoutTabId =
  | 'shift' | 'sale' | 'money' | 'reports' | 'settings'
  | 'queue' | 'ready' | 'stop_list' | 'recipes' | 'documents'
  | 'delivery_queue' | 'delivery_finance'
  | 'checker';

export type RoleLayoutSegmentId =
  | 'floor' | 'order'
  | 'checks' | 'cash_shift'
  | 'reports' | 'control'
  | 'print' | 'theme' | 'adapters' | 'connections';

/** Режим текущего бокового меню, доступный из раскладки через «Ещё». */
export type RoleLayoutModeId = 'pos' | 'kds' | 'documents' | 'delivery' | 'connections' | 'settings';

/** Раздел из таблицы требований design §2.4: единица свойства «ничего не теряем». */
export type RoleLayoutDestination =
  | 'floor' | 'order' | 'activity' | 'reports' | 'cash'
  | 'kds_orders' | 'stop_list' | 'recipes' | 'kitchen_other' | 'documents'
  | 'delivery' | 'settings' | 'connections';

export interface RoleLayoutTab {
  id: RoleLayoutTabId;
  segments: RoleLayoutSegmentId[];
}

export interface RoleLayoutOverflowItem {
  mode: RoleLayoutModeId;
  /** Подразделы режима, которые не показаны вкладками раскладки. */
  destinations: RoleLayoutDestination[];
}

export interface RoleLayout {
  kind: RoleLayoutKind;
  tabs: RoleLayoutTab[];
  startTab: RoleLayoutTabId | null;
  overflow: RoleLayoutOverflowItem[];
}

export interface RoleLayoutInput {
  permissions: readonly string[];
  entitlements: Record<string, boolean>;
  surface: RoleLayoutSurface;
}

const paymentPermissions = [permissions.PAYMENT_CASH, permissions.PAYMENT_CARD, permissions.PAYMENT_OTHER];
const supportPermissions = [permissions.SYNC_GAP_VIEW, permissions.SYNC_GAP_DIAGNOSE, permissions.SYNC_GAP_RESOLVE];
const stockPermissions = [
  permissions.INVENTORY_STOCK_RECEIPT,
  permissions.INVENTORY_STOCK_INVENTORY_COUNT,
  permissions.INVENTORY_STOCK_WRITE_OFF,
  permissions.INVENTORY_STOCK_TRANSFER,
  permissions.INVENTORY_PRODUCTION_COMPLETE,
];

/** Права текущей вкладки «Касса» legacy-раскладки: личная/кассовая смена и движения ящика. */
export const cashAccessPermissions: readonly string[] = [
  permissions.EMPLOYEE_SHIFT_OPEN,
  permissions.EMPLOYEE_SHIFT_CLOSE,
  permissions.CASH_SESSION_VIEW,
  permissions.CASH_SESSION_OPEN,
  permissions.CASH_SESSION_CLOSE,
  permissions.CASH_DRAWER_RECORD,
];

const legacyLayout: RoleLayout = { kind: 'legacy', tabs: [], startTab: null, overflow: [] };

/** Порядок режимов совпадает с текущим боковым меню, чтобы «Ещё» выглядело привычно. */
const modeDestinations: Array<[RoleLayoutModeId, RoleLayoutDestination[]]> = [
  ['pos', ['floor', 'order', 'activity', 'reports', 'cash']],
  ['kds', ['kds_orders', 'stop_list', 'recipes', 'kitchen_other']],
  ['documents', ['documents']],
  ['delivery', ['delivery']],
  ['connections', ['connections']],
  ['settings', ['settings']],
];

/**
 * Что раскрывает вкладка и сегмент: по этому множеству считается «Ещё». `null` — новый
 * экран раскладки без раздела в текущем боковом меню: он ничего не заменяет.
 */
const segmentDestination: Record<RoleLayoutSegmentId, RoleLayoutDestination | null> = {
  floor: 'floor',
  order: 'order',
  checks: 'activity',
  cash_shift: 'cash',
  reports: 'reports',
  // «Контроль» — журнал возвратов и отмен (design §2.7); раньше его не было.
  control: null,
  print: 'settings',
  theme: 'settings',
  adapters: 'settings',
  connections: 'connections',
};

const tabDestinations: Record<RoleLayoutTabId, RoleLayoutDestination[]> = {
  // «Смена» собирает сводку из чужих разделов, но сама ни один из них не открывает.
  shift: [],
  sale: [],
  money: [],
  reports: [],
  settings: [],
  queue: ['kds_orders'],
  ready: ['kds_orders'],
  stop_list: ['stop_list'],
  recipes: ['recipes', 'kitchen_other'],
  documents: ['documents'],
  delivery_queue: ['delivery'],
  delivery_finance: ['delivery'],
  // Экран «Проверка» — это ссылка и QR `/mobile/checker` из экрана подключений.
  checker: ['connections'],
};

/**
 * Разделы, доступные по правилам текущего бокового меню и по правам из design §2.4.
 * Пункты, которые сейчас видны без права и заканчиваются отказом backend, сюда не входят.
 */
export function availableDestinations({ permissions: granted, entitlements, surface }: RoleLayoutInput): Set<RoleLayoutDestination> {
  const has = (permission: string) => granted.includes(permission);
  const hasAny = (list: readonly string[]) => list.some(has);
  const kitchenMode = hasEntitlement(entitlements, 'kitchen-mode');
  const result = new Set<RoleLayoutDestination>();
  if (hasEntitlement(entitlements, 'table-mode') && has(permissions.FLOOR_VIEW)) result.add('floor');
  if (hasAny([permissions.ORDER_VIEW, permissions.ORDER_CREATE])) result.add('order');
  if (has(permissions.CHECK_VIEW)) result.add('activity');
  if (has(permissions.ORDER_VIEW)) result.add('reports');
  if (hasAny(cashAccessPermissions)) result.add('cash');
  if (kitchenMode && has(permissions.KITCHEN_VIEW)) result.add('kds_orders');
  if (kitchenMode && has(permissions.CATALOG_VIEW) && has(permissions.INVENTORY_STOP_LIST_VIEW)) result.add('stop_list');
  if (kitchenMode && has(permissions.CATALOG_VIEW) && has(permissions.KITCHEN_RECIPE_VIEW)) result.add('recipes');
  // Предложения доступны отдельно, даже если права на техкарты нет.
  if (kitchenMode && has(permissions.CATALOG_VIEW) && hasAny([permissions.KITCHEN_CATALOG_SUGGEST, permissions.KITCHEN_VIEW])) result.add('kitchen_other');
  if (kitchenMode && has(permissions.CATALOG_VIEW) && hasAny(stockPermissions)) result.add('documents');
  if (hasEntitlement(entitlements, 'delivery') && has(permissions.DELIVERY_MANAGE)) result.add('delivery');
  result.add('settings');
  if (surface === 'desktop') result.add('connections');
  return result;
}

/** Множество разделов, которые раскладка показывает вкладками, сегментами и в «Ещё». */
export function reachableDestinations(layout: RoleLayout): Set<RoleLayoutDestination> {
  const result = new Set<RoleLayoutDestination>();
  for (const tab of layout.tabs) {
    tabDestinations[tab.id].forEach((destination) => result.add(destination));
    tab.segments.forEach((segment) => {
      const destination = segmentDestination[segment];
      if (destination) result.add(destination);
    });
  }
  layout.overflow.forEach((item) => item.destinations.forEach((destination) => result.add(destination)));
  return result;
}

/** Выбирает раскладку по фиксированному приоритету сигнатур design §2.2. */
export function resolveRoleLayoutKind({ permissions: granted, entitlements, surface }: RoleLayoutInput): RoleLayoutKind {
  const has = (permission: string) => granted.includes(permission);
  const hasAny = (list: readonly string[]) => list.some(has);
  const kitchenMode = hasEntitlement(entitlements, 'kitchen-mode');
  const canPay = hasAny(paymentPermissions);
  // 1. Поддержке нужен полный текущий набор режимов.
  if (hasAny(supportPermissions)) return 'legacy';
  // 2. /mobile/waiter остаётся как есть.
  if (surface === 'waiter') return 'legacy';
  // 3. Право утверждать отмену пречека вместе с оплатой — признак управленческой роли.
  if (has(permissions.PRECHECK_CANCEL) && canPay) return 'manager';
  // 4. Кассовые роли сохраняют текущую POS-раскладку (решение владельца 24.10.2026).
  if (canPay) return 'legacy';
  if (kitchenMode && has(permissions.KITCHEN_VIEW)) return 'kitchen';
  if (hasEntitlement(entitlements, 'delivery') && has(permissions.DELIVERY_MANAGE)) return 'delivery';
  // 7. Официант за общим терминалом сохраняет текущие вкладки POS.
  if (has(permissions.ORDER_CREATE)) return 'legacy';
  if (kitchenMode && has(permissions.CATALOG_VIEW) && hasAny(stockPermissions)) return 'documents';
  if (hasEntitlement(entitlements, 'ticket-mode') && has(permissions.CHECKER_USE) && !has(permissions.ORDER_VIEW)) return 'checker';
  return 'legacy';
}

function layoutTabs(kind: RoleLayoutKind, available: Set<RoleLayoutDestination>): RoleLayoutTab[] {
  const segments = (pairs: Array<[RoleLayoutSegmentId, boolean]>) => pairs.filter(([, allowed]) => allowed).map(([id]) => id);
  const tab = (id: RoleLayoutTabId, allowed: boolean, tabSegments: RoleLayoutSegmentId[] = []): RoleLayoutTab[] => (allowed ? [{ id, segments: tabSegments }] : []);
  switch (kind) {
    case 'manager': {
      const sale = segments([['floor', available.has('floor')], ['order', available.has('order')]]);
      const money = segments([['checks', available.has('activity')], ['cash_shift', available.has('cash')]]);
      // «Контроль» читает GET /financial-operations: то же право pos.check.view, что и «Чеки».
      const reports = segments([['reports', available.has('reports')], ['control', available.has('activity')]]);
      const settings = segments([['print', true], ['theme', true], ['adapters', true], ['connections', available.has('connections')]]);
      // «Смена» — стартовая вкладка; каждая плитка внутри гейтится своим правом и лицензией.
      return [
        ...tab('shift', true),
        ...tab('sale', sale.length > 0, sale),
        ...tab('money', money.length > 0, money),
        ...tab('reports', reports.length > 0, reports),
        ...tab('settings', true, settings),
      ];
    }
    case 'kitchen':
      return [
        ...tab('queue', available.has('kds_orders')),
        ...tab('ready', available.has('kds_orders')),
        ...tab('stop_list', available.has('stop_list')),
        ...tab('recipes', available.has('recipes')),
        ...tab('documents', available.has('documents')),
      ];
    case 'delivery':
      return [...tab('delivery_queue', available.has('delivery')), ...tab('delivery_finance', available.has('delivery'))];
    case 'documents':
      return tab('documents', available.has('documents'));
    case 'checker':
      return tab('checker', available.has('connections'));
    default:
      return [];
  }
}

/**
 * Полная раскладка: вкладки (≤ 5) с сегментами, стартовая вкладка и «Ещё».
 * «Ещё» = доступные разделы минус показанные вкладками, сгруппированные по режимам
 * текущего бокового меню; поэтому включение раскладки ничего не отнимает.
 */
export function resolveRoleLayout(input: RoleLayoutInput): RoleLayout {
  const kind = resolveRoleLayoutKind(input);
  if (kind === 'legacy') return legacyLayout;
  const available = availableDestinations(input);
  const tabs = layoutTabs(kind, available);
  if (tabs.length === 0) return legacyLayout;
  const shown = reachableDestinations({ kind, tabs, startTab: null, overflow: [] });
  const overflow = modeDestinations
    .map(([mode, destinations]) => ({ mode, destinations: destinations.filter((destination) => available.has(destination) && !shown.has(destination)) }))
    .filter((item) => item.destinations.length > 0);
  return { kind, tabs, startTab: tabs[0].id, overflow };
}
