import type { CloudRoute, CloudRouteId } from './routes';
import type { ProductModuleId } from '../shared/licenseModules';
import type { CloudIdentity } from '../shared/api/types';
export type NavigationItem = { route: CloudRoute; labelKey: string };
export type NavigationGroup = { id: string; labelKey: string; collapsible?: boolean; children: NavigationItem[] };

/** Шесть продуктовых групп; restaurant scope означает явный контекст, а не первый ресторан. */
export const navigationGroups: NavigationGroup[] = [
 { id: 'work', labelKey: 'workspace.groups.work', children: [
  { route: { id: 'dashboard', scope: 'global' }, labelKey: 'nav.dashboard' },
  { route: { id: 'finance', scope: 'global' }, labelKey: 'finance.title' },
  { route: { id: 'reports', scope: 'global' }, labelKey: 'nav.reports' },
  { route: { id: 'stop-list', scope: 'restaurant' }, labelKey: 'workspace.stopList' },
  { route: { id: 'delivery', scope: 'restaurant' }, labelKey: 'workspace.delivery' },
 ] },
 { id: 'menu', labelKey: 'workspace.groups.menu', children: [
  { route: { id: 'catalog', scope: 'global' }, labelKey: 'nav.catalog' },
  { route: { id: 'pricing-taxes', scope: 'global' }, labelKey: 'nav.discountsTaxes' },
 ] },
 { id: 'warehouse', labelKey: 'workspace.groups.warehouse', children: [
  { route: { id: 'inventory', scope: 'restaurant' }, labelKey: 'nav.inventory' },
  { route: { id: 'recipes', scope: 'restaurant' }, labelKey: 'workspace.recipes' },
  { route: { id: 'suppliers', scope: 'global' }, labelKey: 'workspace.suppliers' },
 ] },
 { id: 'team', labelKey: 'workspace.groups.team', children: [
  { route: { id: 'staff-permissions', scope: 'global' }, labelKey: 'nav.staffPermissions' },
  { route: { id: 'roles', scope: 'global' }, labelKey: 'workspace.roles' },
  { route: { id: 'platform-access', scope: 'global' }, labelKey: 'platformAccess.title' },
 ] },
 { id: 'settings', labelKey: 'workspace.groups.settings', children: [
  { route: { id: 'restaurants', scope: 'global' }, labelKey: 'nav.restaurantDirectory' },
  { route: { id: 'delivery-server', scope: 'global' }, labelKey: 'nav.deliveryServer' },
  { route: { id: 'references', scope: 'global' }, labelKey: 'nav.references' },
  { route: { id: 'receipt-templates', scope: 'global' }, labelKey: 'nav.receiptTemplates' },
 ] },
 { id: 'system', labelKey: 'workspace.groups.system', collapsible: true, children: [
  { route: { id: 'edge-sync', scope: 'global' }, labelKey: 'nav.edgeSync' },
  { route: { id: 'licenses', scope: 'global' }, labelKey: 'nav.licenses' },
 ] },
];
export const navigationItems = navigationGroups.flatMap((group) => group.children);
export const navigationById = new Map<CloudRouteId, NavigationItem>(navigationItems.map((item) => [item.route.id, item]));

/** Поля действующего Cloud RBAC, необходимые для навигации. */
export type NavigationActor = Pick<CloudIdentity, 'organization_manage' | 'organization_integrations' | 'is_system_account' | 'edge_devices_manage' | 'inventory_view' | 'recipe_view' | 'restaurant_ids' | 'all_restaurants' | 'must_change_password' | 'finance_view' | 'finance_manage' | 'legal_entities_view' | 'legal_entities_manage'>;

type NavigationPermission = 'any' | 'manage' | 'integrations' | 'platform' | 'devices' | 'inventory' | 'recipes' | 'finance';
type NavigationRule = { capabilities: readonly ProductModuleId[]; permission: NavigationPermission };
const routeRules: Record<CloudRouteId, NavigationRule> = {
 finance: { capabilities: ['cloud-subscription'], permission: 'finance' },
 dashboard: { capabilities: ['cloud-subscription'], permission: 'any' },
 reports: { capabilities: ['cloud-subscription'], permission: 'any' },
 'stop-list': { capabilities: ['cloud-subscription', 'kitchen-mode'], permission: 'manage' },
 delivery: { capabilities: ['cloud-subscription', 'delivery'], permission: 'manage' },
 catalog: { capabilities: ['cloud-subscription'], permission: 'any' },
 'pricing-taxes': { capabilities: ['cloud-subscription'], permission: 'any' },
 inventory: { capabilities: ['cloud-subscription', 'kitchen-mode'], permission: 'inventory' },
 recipes: { capabilities: ['cloud-subscription', 'kitchen-mode'], permission: 'recipes' },
 suppliers: { capabilities: ['cloud-subscription', 'kitchen-mode'], permission: 'manage' },
 'staff-permissions': { capabilities: ['cloud-subscription'], permission: 'manage' },
 roles: { capabilities: ['cloud-subscription'], permission: 'manage' },
 'platform-access': { capabilities: [], permission: 'platform' },
 restaurants: { capabilities: ['cloud-subscription'], permission: 'any' },
 'delivery-server': { capabilities: [], permission: 'integrations' },
 references: { capabilities: [], permission: 'any' },
 'receipt-templates': { capabilities: ['cloud-subscription'], permission: 'any' },
 'edge-sync': { capabilities: ['cloud-subscription'], permission: 'devices' },
 licenses: { capabilities: [], permission: 'any' },
};
function permitted(permission: NavigationPermission, actor: NavigationActor): boolean {
 return {
  any: true,
  manage: actor.organization_manage,
  integrations: actor.organization_manage || actor.organization_integrations,
  platform: actor.organization_manage || actor.is_system_account,
  devices: actor.organization_manage || actor.edge_devices_manage || actor.is_system_account,
  inventory: actor.organization_manage || actor.inventory_view,
  finance: actor.organization_manage || Boolean(actor.finance_view),
  recipes: actor.organization_manage || actor.recipe_view,
 }[permission];
}

function canAccessRestaurant(actor: NavigationActor, restaurantId: string): boolean {
 return actor.organization_manage || actor.all_restaurants || actor.restaurant_ids.includes(restaurantId);
}

function allowsRule(rule: NavigationRule, allowed: readonly string[] | null, actor: NavigationActor | null): boolean {
 return actor !== null && !actor.must_change_password && permitted(rule.permission, actor)
  && rule.capabilities.every((capability) => allowed?.includes(capability) === true);
}

/** Проверяет server-resolved capabilities и действующие права до построения перехода. */
const unavailableInLab = new Set<CloudRouteId>(['platform-access', 'delivery-server', 'edge-sync', 'delivery']);

export function isRouteAccessible(route: CloudRouteId, allowed: readonly string[] | null, actor: NavigationActor | null, restaurantId = ''): boolean {
 if (unavailableInLab.has(route)) return false;
 const item = navigationById.get(route);
 return Boolean(item && allowsRule(routeRules[route], allowed, actor)
  && (item.route.scope !== 'restaurant' || (actor && (restaurantId
   ? canAccessRestaurant(actor, restaurantId)
   : actor.organization_manage || actor.all_restaurants || actor.restaurant_ids.length > 0))));
}

/** Формирует меню без пустых групп; отсутствие лицензии не отменяет разрешённый Hub revoke. */
export function navigationForAccess(allowed: readonly string[] | null, actor: NavigationActor | null, restaurantId = ''): NavigationGroup[] {
 return navigationGroups.map((group) => ({ ...group, children: group.children.filter((item) => isRouteAccessible(item.route.id, allowed, actor, restaurantId)) })).filter((group) => group.children.length > 0);
}
