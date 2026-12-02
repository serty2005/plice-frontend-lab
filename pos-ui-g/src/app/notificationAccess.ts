import { hashRuntimeOperation, posRuntimeNotificationId } from '../context/runtimeNotificationId';
import { runtimeOperationKey, runtimeOperationVariants } from '../context/featureProviderHelpers';
import { hasEntitlement } from '../shared/licenseModules';
import { permissions } from '../types';
import { canOpenOrderGuests } from '../components/menu/guestAccess';
import { availableDestinations } from './roleLayout';

/** Известный владелец module-specific уведомления. */
export type NoticeOwner = 'delivery' | 'guests' | 'floor' | 'waiter' | 'waiter_table' | 'waiter_kitchen' | 'kitchen' | 'documents' | 'kds' | 'table_order' | 'stop_list' | 'print_hall' | 'print_kitchen' | 'print_ticket';
/** Текущий доступ к известным источникам после license и RBAC projection. */
export type NoticeAccess = Record<NoticeOwner, boolean>;
/** Только стабильная metadata; пользовательский текст не участвует в фильтре. */
export type NoticeMetadata = { source?: string; page?: string; id?: string; key?: string; notificationId?: string; notificationSource?: string; notificationKey?: string };

const runtimeOwners = new Map<string, NoticeOwner>([
  ['floorLoadFailed', 'floor'], ['floorPlansLoadFailed', 'floor'],
  ['modifiersUpdateFailed', 'table_order'], ['precheckIssueFailed', 'table_order'],
  ['precheckCancelFailed', 'table_order'], ['precheckReprintFailed', 'table_order'], ['prechecksLoadFailed', 'table_order'],
]);
const runtimeIds = new Map<string, NoticeOwner>();
for (const [operation, owner] of runtimeOwners) {
  for (const id of [posRuntimeNotificationId(operation), ...runtimeOperationVariants(operation).map(hashRuntimeOperation)]) runtimeIds.set(id, owner);
}
const sourceOwners: Partial<Record<string, NoticeOwner>> = {
  delivery: 'delivery', 'delivery-new': 'delivery', guests: 'guests', kitchen: 'kitchen',
  'waiter.order': 'waiter', 'waiter.notice': 'waiter', 'waiter.precheck': 'waiter_table', 'waiter.stop_list': 'waiter_kitchen', 'order.stop_list': 'stop_list',
  'settings.print.hall': 'print_hall', 'settings.print.kitchen': 'print_kitchen', 'settings.print.ticket': 'print_ticket',
  'pos.runtime.floor': 'floor', 'pos.business_state.floor': 'floor',
  'pos.runtime.table_order': 'table_order', 'pos.business_state.table_order': 'table_order',
};
const pageOwners: Partial<Record<string, NoticeOwner>> = { delivery: 'delivery', guests: 'guests', floor: 'floor', waiter: 'waiter', kitchen: 'kitchen', stock: 'documents', documents: 'documents', kds: 'kds' };

/** Проекция использует действующие navigation/RBAC правила; graph и срок лицензии здесь не вычисляются. */
export function resolveNoticeAccess(granted: readonly string[], entitlements: Record<string, boolean>): NoticeAccess {
  const destinations = availableDestinations({ permissions: granted, entitlements, surface: 'desktop' });
  const kitchenDestinations = ['kitchen_other', 'recipes', 'stop_list'] as const;
  const kitchen = kitchenDestinations.some(destination => destinations.has(destination));
  const tableOrder = hasEntitlement(entitlements, 'table-mode') && destinations.has('order');
  const waiter = hasEntitlement(entitlements, 'waiter-space') && granted.includes(permissions.ORDER_VIEW);
  return {
    ...printNoticeAccess(granted, entitlements),
    delivery: destinations.has('delivery'), guests: canOpenOrderGuests(entitlements, granted),
    floor: destinations.has('floor'), waiter, kitchen,
    waiter_table: waiter && tableOrder, waiter_kitchen: waiter && hasEntitlement(entitlements, 'kitchen-mode'),
    documents: destinations.has('documents'), kds: kitchen || destinations.has('kds_orders'),
    table_order: tableOrder, stop_list: hasEntitlement(entitlements, 'kitchen-mode') && destinations.has('order'),
  };
}

/** Новый runtime producer пишет owner в source, сохраняя прежний ID и безопасный error contract. */
export function runtimeNotificationSource(operation: string, business: boolean): string | undefined {
  const owner = runtimeOwners.get(runtimeOperationKey(operation));
  return owner ? `${business ? 'pos.business_state' : 'pos.runtime'}.${owner}` : undefined;
}

/** Исторические ID сопоставляются только с известными operations; произвольный UI-текст не анализируется. */
function runtimeOwner(item: NoticeMetadata): NoticeOwner | undefined {
  const source = item.notificationSource || item.source;
  if (source && !['pos.runtime', 'pos.business_state'].includes(source)) return undefined;
  for (const id of [item.notificationKey, item.key, item.id, item.notificationId]) {
    const owner = id ? runtimeIds.get(id.replace(/^local:/, '')) : undefined;
    if (owner) return owner;
  }
  return undefined;
}

/** Неизвестный общий инцидент сохраняется; source имеет приоритет над общей page вроде order. */
export function canDisplayNotice(item: NoticeMetadata, access: NoticeAccess): boolean {
  const source = item.notificationSource || item.source;
  const owner = source === 'kitchen' && item.page === 'stock' ? 'documents' : sourceOwners[source || ''] ?? runtimeOwner(item) ?? pageOwners[item.page || ''];
  return owner === undefined || access[owner];
}

// Печатные notices не создают отдельный лицензирующий graph; права читаются из тех же printing surfaces.
function printNoticeAccess(granted: readonly string[], entitlements: Record<string, boolean>): Pick<NoticeAccess, 'print_hall' | 'print_kitchen' | 'print_ticket'> {
  const print = [permissions.PRINT_ROUTING_VIEW, permissions.PRINT_STATUS].some(permission => granted.includes(permission));
  return {
    print_hall: hasEntitlement(entitlements, 'table-mode') && print,
    print_kitchen: hasEntitlement(entitlements, 'kitchen-mode') && print,
    print_ticket: hasEntitlement(entitlements, 'ticket-mode') && print,
  };
}
