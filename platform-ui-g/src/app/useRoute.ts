import { useCallback, useSyncExternalStore } from 'react';
import { matchRoute, type MatchedRoute } from './routes';

/** readPath читает текущий pathname без полной перезагрузки страницы. */
export function readPath(): string {
  return window.location.pathname || '/';
}

/** subscribeToPopState — источник изменений для useSyncExternalStore: back/forward и programmatic navigate(). */
export function subscribeToPopState(callback: () => void): () => void {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

/** pushRoute переключает адресную строку через history.pushState и вручную триггерит popstate-подписчиков. */
export function pushRoute(nextPath: string): void {
  if (nextPath === readAddress()) return;
  window.history.pushState(null, '', nextPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

// Изменение query (?tab=operations) тоже должно обновлять routed экран.
function readAddress(): string { return readPath() + window.location.search; }

export interface RouteState {
  path: string;
  params: Record<string, string>;
  matched: MatchedRoute | null;
  navigate: (path: string) => void;
}

/** useRoute — минимальный client-side router на history.pushState/popstate без внешней зависимости. */
export function useRoute(): RouteState {
  const address = useSyncExternalStore(subscribeToPopState, readAddress, readAddress);
  const path = address.split('?')[0];
  const navigate = useCallback((nextPath: string) => {
    const pathname = nextPath.split('?')[0];
    if (matchRoute(pathname)) pushRoute(nextPath);
  }, []);
  const matched = matchRoute(path);
  return { path, params: matched?.params ?? {}, matched, navigate };
}
