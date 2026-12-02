import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { canUsePermission } from '../../context/featureProviderHelpers';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useAuth } from '../../features/auth/useAuth';
import { useExchange } from '../../features/exchange/useExchange';
import { ApiError, createApiClient, type KitchenTicketAction } from '../../shared/api/client';
import type { BackendKitchenOrderQueueItem } from '../../shared/api/schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { hasEntitlement } from '../../shared/licenseModules';
import { permissions } from '../../types';
import { localizedError } from './kitchenHelpers';

export interface KitchenTicketStep {
  ticketId: string;
  action: KitchenTicketAction;
}

export interface KitchenOrderQueueState {
  orders: BackendKitchenOrderQueueItem[];
  /** Время ответа по часам терминала: опора для сдвига часов относительно Edge. */
  receivedAt: number;
  loading: boolean;
  busy: boolean;
  canView: boolean;
  canChange: boolean;
  refresh: () => Promise<void>;
  /** Выполняет шаги по одному тикету; первая ошибка останавливает остальные. */
  runActions: (steps: KitchenTicketStep[]) => Promise<void>;
}

/**
 * Очередь KDS `GET /kitchen/order-queue` с перечитыванием по SSE `kitchen`/`all`.
 *
 * Backend меняет статус только одного тикета за запрос, поэтому групповое действие
 * карточки — последовательность команд с отдельным `command_id` у каждой. Повтор после
 * ошибки не делается: оставшиеся строки повар видит после перечитывания очереди.
 * `enabled = false` не читает очередь и не подписывается на события.
 */
export function useKitchenOrderQueue(enabled = true): KitchenOrderQueueState {
  const { t, messages } = useI18n();
  const { authSnapshot, currentOperator, entitlements } = useAuth();
  const { subscribeInvalidation } = useExchange();
  const { pushNotification, acknowledgeNotification } = useInfoCenter();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [snapshot, setSnapshot] = useState<{ orders: BackendKitchenOrderQueueItem[]; receivedAt: number }>({ orders: [], receivedAt: 0 });
  const [loading, setLoading] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const operatorPermissions = currentOperator?.permissions ?? [];
  const canView = hasEntitlement(entitlements, 'kitchen-mode') && canUsePermission(operatorPermissions, permissions.KITCHEN_VIEW);
  const canChange = canUsePermission(operatorPermissions, permissions.KITCHEN_STATUS_CHANGE);
  const mounted = useRef(true);
  // StrictMode повторно монтирует эффекты: флаг восстанавливается при каждом монтировании.
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const notify = useCallback((id: string, error: unknown) => {
    pushNotification({
      id,
      level: 'danger',
      scope: 'shell',
      page: 'orders',
      title: t('kitchen.title'),
      message: localizedError(messages, error),
      source: 'kitchen',
      errorCode: id.endsWith('-load-error') ? 'KITCHEN_READ_FAILED' : 'KITCHEN_OPERATION_FAILED',
      supportDetails: error instanceof ApiError && error.correlationId
        ? { correlation_id: error.correlationId }
        : undefined,
    });
  }, [messages, pushNotification, t]);

  const load = useCallback(async () => {
    const queue = await api.listKitchenOrderQueue({ limit: 100 });
    if (mounted.current) setSnapshot({ orders: queue.orders, receivedAt: Date.now() });
  }, [api]);

  const refresh = useCallback(async () => {
    if (!enabled || !canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      await load();
      acknowledgeNotification('kitchen-orders-load-error');
    } catch (error) {
      notify('kitchen-orders-load-error', error);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [acknowledgeNotification, canView, enabled, load, notify]);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(() => {
    if (!enabled) return undefined;
    void refreshRef.current();
    return subscribeInvalidation(['kitchen', 'all'], () => { void refreshRef.current(); });
  }, [enabled, canView, subscribeInvalidation]);

  const runActions = useCallback(async (steps: KitchenTicketStep[]) => {
    if (!canChange || steps.length === 0) return;
    setBusy(true);
    try {
      for (const step of steps) await api.changeKitchenTicketStatus(step.ticketId, step.action);
      await load();
      acknowledgeNotification('kitchen-orders-error');
    } catch (error) {
      notify('kitchen-orders-error', error);
      // Часть шагов могла пройти: очередь перечитывается, чтобы не показывать старый статус.
      await load().catch(() => undefined);
    } finally {
      if (mounted.current) setBusy(false);
    }
  }, [acknowledgeNotification, api, canChange, load, notify]);

  return { orders: snapshot.orders, receivedAt: snapshot.receivedAt, loading, busy, canView, canChange, refresh, runActions };
}
