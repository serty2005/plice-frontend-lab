import { createContext, useContext, type ReactNode } from 'react';

import type { BackendPaymentMethodRef } from '../../shared/api/schemas';

/** Payment-method read model consumed by checkout UI. */
export type PaymentContextValue = { paymentMethods: BackendPaymentMethodRef[] };

const PaymentContext = createContext<PaymentContextValue | undefined>(undefined);

/** Provides managed payment methods to payment consumers. */
export function PaymentProvider({ value, children }: { value: PaymentContextValue; children: ReactNode }) {
  return <PaymentContext.Provider value={value}>{children}</PaymentContext.Provider>;
}

/** Returns the payment feature's managed payment methods. */
export function usePayment(): PaymentContextValue {
  const context = useContext(PaymentContext);
  if (!context) throw new Error('usePayment must be used within a PaymentProvider');
  return context;
}
