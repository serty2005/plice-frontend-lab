import { createContext, useContext, type ReactNode } from 'react';

import type { POSSection } from '../../types';

type LogEvent = { id: string; time: string; msg: string; type: 'info' | 'success'; source?: string };

/** Shell navigation and local operational log state, outside business contexts. */
export type POSNavigationContextValue = {
  addLogEvent: (msg: string, type?: 'info' | 'success', source?: string) => void;
  currentSection: POSSection;
  logEvents: LogEvent[];
  setCurrentSection: (section: POSSection) => void;
};

const POSNavigationContext = createContext<POSNavigationContextValue | undefined>(undefined);

/** Provides the platform-owned shell navigation state. */
export function POSNavigationProvider({ value, children }: { value: POSNavigationContextValue; children: ReactNode }) {
  return <POSNavigationContext.Provider value={value}>{children}</POSNavigationContext.Provider>;
}

/** Returns shell navigation and operational log state. */
export function usePOSNavigation(): POSNavigationContextValue {
  const context = useContext(POSNavigationContext);
  if (!context) throw new Error('usePOSNavigation must be used within a POSNavigationProvider');
  return context;
}
