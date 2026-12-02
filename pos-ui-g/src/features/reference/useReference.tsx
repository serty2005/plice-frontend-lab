import { createContext, useContext, type ReactNode } from 'react';

import type { CurrencySettings } from '../../shared/money';

/** Effective currency settings exposed by the Reference read model. */
export type ReferenceContextValue = {
  currencySettings: CurrencySettings;
  refreshCurrency: () => Promise<CurrencySettings>;
};

const ReferenceContext = createContext<ReferenceContextValue | undefined>(undefined);

/** Provides the Reference-owned currency projection. */
export function ReferenceProvider({ value, children }: { value: ReferenceContextValue; children: ReactNode }) {
  return <ReferenceContext.Provider value={value}>{children}</ReferenceContext.Provider>;
}

/** Returns the effective currency profile and refresh action. */
export function useReference(): ReferenceContextValue {
  const context = useContext(ReferenceContext);
  if (!context) throw new Error('useReference must be used within a ReferenceProvider');
  return context;
}
