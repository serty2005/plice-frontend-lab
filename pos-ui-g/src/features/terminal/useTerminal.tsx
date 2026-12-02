import { createContext, useContext, type ReactNode } from 'react';

import type { BackendProvisioningStatus, BackendStartupStatus } from '../../shared/api/schemas';
import type { POSThemeMode, POSThemeScheme, POSThemeSchemeId } from '../../context/theme';

/** Runtime read model and preferences owned by the terminal feature. */
export type TerminalContextValue = {
  theme: POSThemeMode;
  themeScheme: POSThemeSchemeId;
  themeSchemes: POSThemeScheme[];
  toggleTheme: () => void;
  setThemeMode: (mode: POSThemeMode) => void;
  setThemeScheme: (scheme: POSThemeSchemeId) => void;
  appVersion: string;
  isEdgePaired: boolean;
  provisioningStatus: BackendProvisioningStatus | null;
  provisioningLoading: boolean;
  provisioningError: string;
  provisioningLastPollAt: number;
  provisioningPollIntervalMs: number;
  startupStatus: BackendStartupStatus | null;
  refreshProvisioningStatus: () => Promise<void>;
};

const TerminalContext = createContext<TerminalContextValue | undefined>(undefined);

/** Provides terminal-owned read state while the remaining POS contexts are migrated. */
export function TerminalProvider({ value, children }: { value: TerminalContextValue; children: ReactNode }) {
  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>;
}

/** Returns terminal identity, provisioning and theme state. */
export function useTerminal(): TerminalContextValue {
  const context = useContext(TerminalContext);
  if (!context) throw new Error('useTerminal must be used within a TerminalProvider');
  return context;
}
