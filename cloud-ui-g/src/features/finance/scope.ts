import type { LegalEntity } from "./api";

/** Выбирает доступные для Finance UI юрлица из tenant directory; backend остаётся authority. */
export function selectFinanceEntities(
  entities: LegalEntity[] | null,
  companyWide: boolean,
  legalEntitiesView: boolean,
  restaurantId: string,
): LegalEntity[] {
  if (!entities) return [];
  // FinanceView-only projection уже ограничена сервером и может не содержать links.
  if (companyWide || !legalEntitiesView) return entities;
  return entities.filter(
    (entity) =>
      entity.active &&
      entity.restaurant_links.some((link) =>
        currentRestaurantLink(link, restaurantId),
      ),
  );
}

/** Чистая модель использует немедленные связи; снятая связь остаётся историей. */
export function isActiveRestaurantLink(
  link: LegalEntity["restaurant_links"][number],
): boolean {
  return !link.unlinked_at;
}
function currentRestaurantLink(
  link: LegalEntity["restaurant_links"][number],
  restaurantId: string,
): boolean {
  return link.restaurant_id === restaurantId && isActiveRestaurantLink(link);
}
