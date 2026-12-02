import { RestaurantSection } from '../topology';

export type InventoryReadiness = {
  ready: boolean;
  hasActiveWorkshop: boolean;
  hasWarehouse: boolean;
  hasRoutingTag: boolean;
};

// Списание продажи возможно только через одну и ту же активную кухонную
// секцию: она одновременно задаёт Cloud-authoritative склад и Edge routing-tag.
// Раздельные частично настроенные секции не образуют рабочий маршрут.
export function inventoryReadiness(sections: RestaurantSection[]): InventoryReadiness {
  const activeWorkshops = sections.filter(
    (section) => section.mode === 'kitchen_workshop' && section.is_active,
  );
  const workshopsWithWarehouse = activeWorkshops.filter(
    (section) => Boolean(section.warehouse_id.trim()),
  );
  const ready = workshopsWithWarehouse.some(
    (section) => Boolean(section.access_tag_id.trim()),
  );

  return {
    ready,
    hasActiveWorkshop: activeWorkshops.length > 0,
    hasWarehouse: workshopsWithWarehouse.length > 0,
    hasRoutingTag: ready,
  };
}
