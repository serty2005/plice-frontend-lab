import type { MenuItem } from './schemas';

// indexLinkedMenuItems выбирает единственную legacy cash-цель Catalog workflow.
// Независимый snapshot не заменяет её из-за общего Catalog ID. Несколько legacy
// UUID неоднозначны; backend также отклоняет такой bulk, не создавая fallback.
export function indexLinkedMenuItems(items: readonly MenuItem[]): Map<string, MenuItem> {
  const index = new Map<string, MenuItem>();
  const ambiguous = new Set<string>();
  for (const item of items) {
    const id = item.catalog_item_id;
    if (id === null || item.sale_properties !== undefined || item.source_connection_id !== '' || ambiguous.has(id)) continue;
    if (index.has(id)) {
      index.delete(id);
      ambiguous.add(id);
    } else {
      index.set(id, item);
    }
  }
  return index;
}
