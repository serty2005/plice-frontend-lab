import type { ModifierAssignment, ModifierGroup, ModifierOption, ModifierOptionPrice } from './schemas';

/** Ресторанный выбор для UI: общие определения не означают назначение или бесплатную цену. */
export function effectiveRestaurantModifiers(
  restaurantId: string,
  groups: ModifierGroup[],
  options: ModifierOption[],
  assignments: ModifierAssignment[],
  prices: ModifierOptionPrice[],
) {
  const assignedIds = new Set(assignments.filter(item => item.restaurant_id === restaurantId && item.active).map(item => item.modifier_group_id));
  const effectiveGroups = groups.filter(item => item.status === 'published' && assignedIds.has(item.id));
  const groupIds = new Set(effectiveGroups.map(item => item.id));
  const priceByOption = new Map(prices.filter(item => item.restaurant_id === restaurantId).map(item => [item.modifier_option_id, item]));
  const effectiveOptions = options.flatMap(option => {
    const price = priceByOption.get(option.id);
    return option.status === 'published' && groupIds.has(option.modifier_group_id) && price
      ? [{ ...option, price_minor: price.price_minor, currency: price.currency }]
      : [];
  });
  return { groups: effectiveGroups, options: effectiveOptions };
}
