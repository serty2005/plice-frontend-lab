import { createContext, useContext, type ReactNode } from 'react';

import type {
  BackendCashSessionCloseSummary,
  BackendCashSessionOpeningPreview,
  BackendPrintRoutingSalesPoint,
} from '../../shared/api/schemas';
import type { CashDrawerEvent, CashSession } from '../../types';

type CommandResult = { success: boolean; errorKey?: string };

/** Cash-session read model and commands owned by the cash feature. */
export type CashContextValue = {
  activeSalesPoints: BackendPrintRoutingSalesPoint[];
  addCashDrawerEvent: (type: 'in' | 'out', amount: number, reason: string) => Promise<void>;
  assignedSalesPoints: BackendPrintRoutingSalesPoint[];
  cashDrawerEvents: CashDrawerEvent[];
  cashSession: CashSession | null;
  cashSessionCloseSummary: BackendCashSessionCloseSummary | null;
  cashSessionCloseSummaryError: string;
  cashSessionCloseSummaryLoading: boolean;
  cashSessionOpeningPreview: BackendCashSessionOpeningPreview | null;
  cashSessionOpeningPreviewError: string;
  cashSessionOpeningPreviewLoading: boolean;
  closeCashSession: (closingCashAmount: number, withdrawalMode: 'full' | 'partial', withdrawalAmount: number, varianceReason?: string, note?: string) => Promise<void>;
  openCashSession: (salesPointId?: string) => Promise<CommandResult>;
  refreshCashSessionCloseSummary: () => Promise<BackendCashSessionCloseSummary | null>;
  refreshCashSessionOpeningPreview: (salesPointId?: string) => Promise<BackendCashSessionOpeningPreview | null>;
  refreshSalesPoints: () => Promise<BackendPrintRoutingSalesPoint[]>;
  salesPointsError: string;
  salesPointsLoading: boolean;
};

const CashContext = createContext<CashContextValue | undefined>(undefined);

/** Provides cash-session state and commands to cash consumers. */
export function CashProvider({ value, children }: { value: CashContextValue; children: ReactNode }) {
  return <CashContext.Provider value={value}>{children}</CashContext.Provider>;
}

/** Returns the cash feature's state and mutation commands. */
export function useCash(): CashContextValue {
  const context = useContext(CashContext);
  if (!context) throw new Error('useCash must be used within a CashProvider');
  return context;
}
