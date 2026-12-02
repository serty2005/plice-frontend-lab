import { createContext, useContext, useState } from 'react';
import { useNavigationGuard } from './DraftGuard';

/** Shell сохраняет вкладку в URL; standalone feature fixtures используют локальное состояние. */
export const WorkspaceTabsContext = createContext<{ tab: string; onChange: (tab: string) => void } | null>(null);

/** Смена вкладки проходит тот же draft guard, что route/context/history. */
export function useWorkspaceTab<T extends string>(fallback: T, allowed: readonly T[]) {
  const addressed = useContext(WorkspaceTabsContext);
  const [local, setLocal] = useState<T>(fallback);
  const { requestNavigation } = useNavigationGuard();
  const active = addressed && allowed.includes(addressed.tab as T) ? addressed.tab as T : addressed ? fallback : local;
  return [active, (tab: T) => { if (addressed) addressed.onChange(tab); else requestNavigation(() => setLocal(tab)); }] as const;
}
