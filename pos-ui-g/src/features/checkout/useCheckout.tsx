import { createContext, useContext, type ReactNode } from 'react';

import type { PaymentDraft } from '../../shared/paymentSplit';
import type { ClosedOrder } from '../../types';
import type { PaymentRecovery } from './paymentRecovery';

/** One line of a not-yet-captured split payment. */
export type PaymentPart = { draftId?: string; method: string; amount: number };

/** Result of a split-payment attempt, preserving confirmed parts on partial completion. */
export type SplitPaymentResult = {
  state: 'confirmed' | 'partial' | 'unknown' | 'failed';
  capturedAmount: number;
  change: number;
  errorKey?: string;
};

/** Locally selected payment drafts for the active order. */
export type PaymentDraftState = {
  drafts: PaymentDraft[];
  selectedDraftId: string | null;
};

/** Checkout, precheck and closed-order workflow state. */
export type CheckoutContextValue = {
  cancelPrecheck: (managerPin: string, reason: string) => Promise<boolean>;
  clearPaymentDrafts: (orderId?: string) => void;
  closedOrders: ClosedOrder[];
  closedOrdersBusinessDate: string;
  closedOrdersError: string;
  closedOrdersHasNextPage: boolean;
  closedOrdersLoading: boolean;
  closedOrdersPage: number;
  closedOrdersPageSize: number;
  issuePrecheck: () => Promise<boolean>;
  loadClosedOrdersPage: (page: number, businessDate?: string) => Promise<void>;
  paymentDrafts: PaymentDraftState | null;
  paymentRecovery: PaymentRecovery | null;
  paymentRecoveryBusy: boolean;
  recoverPayment: (replay?: boolean) => Promise<boolean>;
  payOrderSplit: (parts: PaymentPart[], changeAmount?: number) => Promise<SplitPaymentResult>;
  refundCheck: (checkId: string, reason: string, disposition: 'waste' | 'return') => Promise<{ success: boolean; reopenedOrderId?: string }>;
  reprintCheck: (checkId: string) => Promise<void>;
  reprintPrecheck: () => Promise<void>;
  savePaymentDrafts: (state: PaymentDraftState) => void;
};

const CheckoutContext = createContext<CheckoutContextValue | undefined>(undefined);

/** Provides checkout workflow state without a cross-domain POS context. */
export function CheckoutProvider({ value, children }: { value: CheckoutContextValue; children: ReactNode }) {
  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}

/** Returns the checkout feature's workflow state and commands. */
export function useCheckout(): CheckoutContextValue {
  const context = useContext(CheckoutContext);
  if (!context) throw new Error('useCheckout must be used within a CheckoutProvider');
  return context;
}
