import { createContext, useContext, useRef, type ReactNode } from 'react';
import type { Restaurant } from '../organization';

export type CreateOutcome = 'idle' | 'accepted' | 'rejected' | 'unknown';
export type CreationAttempt = { created: Restaurant | null; uncertain: boolean; reviewed: boolean; outcome: CreateOutcome };
export const emptyCreationAttempt = (): CreationAttempt => ({ created: null, uncertain: false, reviewed: false, outcome: 'idle' });
const CreationContext = createContext<{ current: CreationAttempt } | null>(null);

/** Живёт в авторизованной оболочке, выше ключа ресторанного workspace. */
export function RestaurantCreationProvider({ children }: { children: ReactNode }) {
  const attempt = useRef(emptyCreationAttempt());
  return <CreationContext.Provider value={attempt}>{children}</CreationContext.Provider>;
}

export function useCreationAttempt() {
  const shared = useContext(CreationContext);
  const local = useRef(emptyCreationAttempt());
  return shared ?? local;
}
