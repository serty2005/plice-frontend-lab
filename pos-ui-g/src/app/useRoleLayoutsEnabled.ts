import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '../features/auth/useAuth';
import { useExchange } from '../features/exchange/useExchange';
import { createApiClient } from '../shared/api/client';

/**
 * Флаг ресторана `role_layouts_enabled` (Cloud владеет, Edge хранит read-only копию).
 *
 * Читается при каждом монтировании shell, то есть после каждого входа по PIN, и
 * перечитывается после обновления потока `restaurants` (SSE scope `all`). Пока значение
 * не прочитано, действует текущая раскладка: флаг только включает компоновку, а не права.
 */
export function useRoleLayoutsEnabled(): boolean {
  const { authSnapshot } = useAuth();
  const { subscribeInvalidation } = useExchange();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getUISettings()
        .then((settings) => { if (active) setEnabled(settings.role_layouts_enabled); })
        // Сбой повторного чтения не переключает раскладку посреди работы.
        .catch(() => undefined);
    };
    load();
    const unsubscribe = subscribeInvalidation(['all'], load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [api, subscribeInvalidation]);

  return enabled;
}
