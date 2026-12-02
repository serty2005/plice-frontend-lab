import { useRef } from 'react';

/** Блокирует повтор отправки до обновления React state; ошибок и retries не перехватывает. */
export function useSubmitLock() {
  const pending = useRef(false);
  return async (action: () => Promise<unknown>) => {
    if (pending.current) return;
    pending.current = true;
    try { await action(); } finally { pending.current = false; }
  };
}
