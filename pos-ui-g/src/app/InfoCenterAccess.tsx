import { useCallback, useMemo, type ReactNode } from 'react';
import { InfoCenterAccessProvider } from '../context/InfoCenterContext';
import { useAuth } from '../features/auth/useAuth';
import { canDisplayNotice, resolveNoticeAccess, type NoticeMetadata } from './notificationAccess';

const noPermissions: readonly string[] = [];
/** Фильтрует представление текущего actor scope, оставляя transport и raw history внешнему provider. */
export function InfoCenterAccess({ children }: { children: ReactNode }) {
  const { entitlements, currentOperator, actorScopeReady } = useAuth();
  const granted = actorScopeReady ? currentOperator?.permissions ?? noPermissions : noPermissions;
  const access = useMemo(() => resolveNoticeAccess(granted, entitlements), [granted, entitlements]);
  const canDisplay = useCallback((item: NoticeMetadata) => canDisplayNotice(item, access), [access]);
  return <InfoCenterAccessProvider canDisplay={canDisplay}>{children}</InfoCenterAccessProvider>;
}
