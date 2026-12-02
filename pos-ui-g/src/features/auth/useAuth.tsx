import { createContext, useContext, type ReactNode } from 'react';

import type { AuthSnapshot } from '../../shared/api/client';
import type { EmployeeShift } from '../../types';

/** Session and PIN state owned by the authentication feature. */
export type AuthContextValue = {
  authSnapshot: AuthSnapshot;
  currentOperator: EmployeeShift | null;
  /** Права сотрудника подтверждены для текущей области сессии. */
  actorScopeReady: boolean;
  entitlements: Record<string, boolean>;
  entitlementsReady: boolean;
  isPinLocked: boolean;
  logout: () => Promise<void>;
  pinLogin: (pin: string) => Promise<boolean>;
  pinRateLimitedUntil: number | null;
  pinLoginRejected: boolean;
  setPinLocked: (locked: boolean) => void;
};

const unavailableEntitlements: Record<string, boolean> = Object.freeze({});

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Provides authentication state without coupling consumers to the POS legacy context. */
export function AuthProvider({ value, children }: { value: AuthContextValue; children: ReactNode }) {
  return <AuthContext.Provider value={{ ...value, entitlements: value.entitlementsReady ? value.entitlements : unavailableEntitlements }}>{children}</AuthContext.Provider>;
}

/** Returns the authentication feature's session and PIN actions. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
