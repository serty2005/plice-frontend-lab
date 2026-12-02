import { createContext, useContext, type ReactNode } from 'react';

import type { PricingPolicy } from '../../types';

type CommandResult = { success: boolean; errorKey?: string };

/** Deterministic pricing policies and mutation commands. */
export type PricingContextValue = {
  /** Деньги текущего заказа можно показывать после свежего scoped backend pricing read. */
  currentOrderPricingReady: boolean;
  applyPricingPolicy: (policyId: string, orderLineId?: string, reason?: string) => Promise<CommandResult>;
  pricingPolicies: PricingPolicy[];
  removePricingDiscount: (discountId: string, reason?: string) => Promise<CommandResult>;
};

const PricingContext = createContext<PricingContextValue | undefined>(undefined);

/** Provides pricing state and commands to pricing consumers. */
export function PricingProvider({ value, children }: { value: PricingContextValue; children: ReactNode }) {
  return <PricingContext.Provider value={value}>{children}</PricingContext.Provider>;
}

/** Returns the pricing feature's policies and mutation commands. */
export function usePricing(): PricingContextValue {
  const context = useContext(PricingContext);
  if (!context) throw new Error('usePricing must be used within a PricingProvider');
  return context;
}
