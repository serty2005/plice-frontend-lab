import { KitchenDocumentsSection } from './KitchenDocumentsSection';
import { KitchenManagementSection, type KitchenTab } from './KitchenManagementSection';
import { KitchenOrdersSection } from './KitchenOrdersSection';

type KitchenSection = 'orders' | 'stock' | 'kitchen';

/**
 * Сохраняет точку входа shell, но передаёт каждый рабочий сценарий отдельному
 * экрану: очередь, управление кухней или складские документы. `kitchenTabs`
 * задаёт раскладка роли, когда экраны управления кухней разнесены по вкладкам;
 * `layout` включает компоновку макета v3 для стоп-листа, техкарт и документов.
 */
export function POSKitchenSection({ section, documentsMode = false, kitchenTabs, layout = false }: { section: KitchenSection; documentsMode?: boolean; kitchenTabs?: KitchenTab[]; layout?: boolean }) {
  if (section === 'orders') return <KitchenOrdersSection />;
  if (section === 'stock' || documentsMode) return <KitchenDocumentsSection tiles={layout} />;
  return <KitchenManagementSection tabs={kitchenTabs} layout={layout} />;
}
