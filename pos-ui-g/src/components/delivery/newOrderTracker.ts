import type { WorklistItem } from '../../shared/api/deliverySchemas';

/** Трекер сохраняет только идентификаторы; один delivery_order_id объединяет заявку и её исполнение. */
export type NewOrderTracker = { seen: string[]; unread: string[] };
export const itemKey = (item: Pick<WorklistItem, 'kind' | 'id'>) => `${item.kind}:${item.id}`;
const identity = (item: WorklistItem) => item.delivery_order_id || itemKey(item);
const eligible = (item: WorklistItem) => item.origin === 'system' && (item.kind === 'intake'
  ? ['awaiting_operator', 'awaiting_price_approval'].includes(item.state)
  : ['scheduled', 'preparing'].includes(item.state));

/** Первый успешный снимок — бэклог без звука. Обработанные/открытые заявки снимаются со счётчика. */
export function trackNewOrders(previous: NewOrderTracker, items: WorklistItem[], initial: boolean) {
  const seen = new Set(previous.seen);
  const unread = new Set(previous.unread);
  const candidates = items.filter(eligible);
  const active = new Set(candidates.map(itemKey));
  const fresh: WorklistItem[] = [];
  for (const item of candidates) {
    const id = identity(item);
    if (!seen.has(id)) {
      unread.add(itemKey(item));
      if (!initial) fresh.push(item);
    }
    seen.add(id);
  }
  return { tracker: { seen: [...seen], unread: [...unread].filter((id) => active.has(id)) }, fresh };
}

/** Повреждённое/недоступное sessionStorage не мешает приёму заказа; PII не загружается. */
export function readTracker(storage: Storage, key: string): NewOrderTracker {
  try {
    const value = JSON.parse(storage.getItem(key) || '{}');
    const ids = (entry: unknown): string[] => Array.isArray(entry) ? entry.filter((id): id is string => typeof id === 'string') : [];
    return { seen: ids(value.seen), unread: ids(value.unread) };
  } catch { return { seen: [], unread: [] }; }
}
