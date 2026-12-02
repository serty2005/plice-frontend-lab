import { useEffect, useState } from 'react';

/** Время считаем только по исходному opened_at; форматированный текст не является timestamp. */
export function elapsedMinutes(openedAtIso: string | undefined, now: number): number | undefined {
  if (!openedAtIso || !/^\d{4}-\d{2}-\d{2}T/.test(openedAtIso)) return undefined;
  const openedAt = Date.parse(openedAtIso);
  if (!Number.isFinite(openedAt)) return undefined;
  return Math.max(0, Math.floor((now - openedAt) / 60_000));
}

/** Один clock на экран обновляет все столы без изменения order/draft state. */
export function useElapsedClock(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
