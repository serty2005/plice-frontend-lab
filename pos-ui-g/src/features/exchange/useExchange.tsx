import { createContext, useContext, type ReactNode } from 'react';

import type { BackendSyncStatus } from '../../shared/api/schemas';
import type { POSInvalidationEvent, POSInvalidationScope } from '../../shared/api/client';

/** Exchange health, outbox actions and SSE invalidation subscription API. */
export type ExchangeContextValue = {
  outboxCount: number;
  syncDetails?: BackendSyncStatus | null;
  refreshSyncStatus?: () => Promise<void>;
  syncOutbox: () => Promise<void>;
  syncStatus: 'online' | 'offline';
  syncRevision: number;
  subscribeInvalidation: (
    scopes: POSInvalidationScope[],
    handler: (event: POSInvalidationEvent) => void,
  ) => () => void;
};

const ExchangeContext = createContext<ExchangeContextValue | undefined>(undefined);

/** Provides exchange read models and invalidation delivery to feature hooks. */
export function ExchangeProvider({ value, children }: { value: ExchangeContextValue; children: ReactNode }) {
  return <ExchangeContext.Provider value={value}>{children}</ExchangeContext.Provider>;
}

/** Returns exchange status and the scoped SSE invalidation subscription. */
export function useExchange(): ExchangeContextValue {
  const context = useContext(ExchangeContext);
  if (!context) throw new Error('useExchange must be used within an ExchangeProvider');
  return context;
}
