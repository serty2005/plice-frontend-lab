import { useEffect, useRef } from 'react';

/** Старый callback не начинает следующий запрос после закрытия или смены области UI. */
export function useRequestLifetime(scope: string) {
  const active = useRef({ scope });
  if (active.current.scope !== scope) active.current = { scope };
  const own = active.current;
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  return () => mounted.current && active.current === own;
}
