export interface RouteDefinition {
  path: string;
  titleKey: string;
}

export const routes: RouteDefinition[] = [
  { path: '/', titleKey: 'nav.overview' },
  { path: '/platform-overview', titleKey: 'platformOverview.title' },
  { path: '/platform-operations', titleKey: 'operationsFeed.title' },
  { path: '/platform-monitoring', titleKey: 'monitoring.title' },
  { path: '/deployments', titleKey: 'nav.deployments' },
  { path: '/deployments/:id', titleKey: 'nav.deploymentDetail' },
  { path: '/team', titleKey: 'nav.team' },
  { path: '/organizations', titleKey: 'nav.organizations' },
  { path: '/organizations/:organizationID/deployments/:id', titleKey: 'nav.deploymentDetail' },
  { path: '/licenses', titleKey: 'nav.customerLicenses' },
  { path: '/license-requests', titleKey: 'nav.licenses' },
];

export interface MatchedRoute {
  route: RouteDefinition;
  params: Record<string, string>;
}

function matchSegments(pattern: string, pathname: string): Record<string, string> | null {
  const patternSegments = pattern.split('/').filter(Boolean);
  const pathSegments = pathname.split('/').filter(Boolean);
  if (patternSegments.length !== pathSegments.length) return null;

  const params: Record<string, string> = {};
  for (let index = 0; index < patternSegments.length; index += 1) {
    const patternSegment = patternSegments[index];
    const pathSegment = pathSegments[index];
    if (patternSegment.startsWith(':')) {
      params[patternSegment.slice(1)] = decodeURIComponent(pathSegment);
    } else if (patternSegment !== pathSegment) {
      return null;
    }
  }
  return params;
}

/** matchRoute находит первый route pattern, точно совпадающий по количеству и значению сегментов пути. */
export function matchRoute(pathname: string): MatchedRoute | null {
  for (const route of routes) {
    const params = matchSegments(route.path, pathname);
    if (params) return { route, params };
  }
  return null;
}
