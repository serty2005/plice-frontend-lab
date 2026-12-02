import { RestaurantSection } from '../topology';
import { hasEntitlement, type ProductModuleId } from '../../shared/licenseModules';

// SectionMode — машинные режимы ресторанной секции из Cloud API.
export type SectionMode = RestaurantSection['mode'];

// Таблица связывает операторские режимы секций с текущими canonical entitlement.
// Системная default-секция остается backend-зависимостью базовой кассы и не входит в UI.
export const sectionModeEntitlements = {
  hall_section: 'table-mode',
  kitchen_workshop: 'kitchen-mode',
  entrance: 'ticket-mode',
} as const satisfies Readonly<Record<SectionMode, ProductModuleId>>;

const sectionModes = Object.keys(sectionModeEntitlements) as SectionMode[];

// sectionModesForEntitlements возвращает только режимы, доступные оператору
// для создания и выбора в текущем entitlement snapshot.
export function sectionModesForEntitlements(entitlements: Record<string, boolean>): SectionMode[] {
  return sectionModes.filter((mode) => hasEntitlement(entitlements, sectionModeEntitlements[mode]));
}

// isSectionVisible применяет лицензионную видимость и безусловно исключает
// техническую default-секцию, не меняя полученную от backend модель.
export function isSectionVisible(section: RestaurantSection, entitlements: Record<string, boolean>): boolean {
  return !section.is_default && hasEntitlement(entitlements, sectionModeEntitlements[section.mode]);
}
