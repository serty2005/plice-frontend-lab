/** Канонические адресуемые рабочие области Cloud; настройки точки — sections restaurants. */
export const cloudRouteIds = ['dashboard','finance','reports','stop-list','delivery','catalog','pricing-taxes','inventory','recipes','suppliers','staff-permissions','roles','platform-access','restaurants','delivery-server','references','receipt-templates','edge-sync','licenses'] as const;
export type CloudRouteId = (typeof cloudRouteIds)[number];
export type CloudRouteScope = 'global' | 'restaurant';
export type CloudRoute = { id: CloudRouteId; scope: CloudRouteScope };
export const defaultRoute: CloudRoute = { id: 'dashboard', scope: 'global' };
export const restaurantSections = ['main','floor','kitchen','pos','payment','pricing','delivery','print','notify','sync'] as const;
export type RestaurantSectionId = (typeof restaurantSections)[number];
export type WorkspaceLocation = { route: CloudRouteId; restaurant: string; section: RestaurantSectionId; tab: string; dateFrom?: string; dateTo?: string; asOf?: string; salesPoint?: string; currency?: string; legalEntity?: string; document?: string; expenseSort?: string; analyticsLocation?: string };

/** Неизвестные адреса не превращаются в legacy aliases; контекст никогда не выбирается автоматически. */
export function readWorkspaceLocation(search = window.location.search): WorkspaceLocation {
  const params = new URLSearchParams(search); const scope: Partial<WorkspaceLocation> = {}; for (const key of ['dateFrom','dateTo','asOf','salesPoint','currency','legalEntity','document','expenseSort','analyticsLocation'] as const) if (params.get(key)) scope[key] = params.get(key)!; const route = params.get('route'); const section = params.get('section');
  return { route: cloudRouteIds.includes(route as CloudRouteId) ? route as CloudRouteId : defaultRoute.id, restaurant: params.get('restaurant') ?? '', section: restaurantSections.includes(section as RestaurantSectionId) ? section as RestaurantSectionId : 'main', tab: params.get('tab') ?? '', ...scope };
}

/** URL содержит только контекст, без draft, credential и командных payload. */
export function workspaceUrl(location: WorkspaceLocation) {
  const params = new URLSearchParams(); params.set('route', location.route);
  if (location.restaurant) params.set('restaurant', location.restaurant);
  if (location.route === 'restaurants') params.set('section', location.section);
  if (location.tab) params.set('tab', location.tab);
  for (const key of ['dateFrom','dateTo','asOf','salesPoint','currency','legalEntity','document','expenseSort','analyticsLocation'] as const) if (location[key]) params.set(key, location[key]);
  return `${window.location.pathname}?${params}${window.location.hash}`;
}
