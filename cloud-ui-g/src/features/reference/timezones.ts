import { useEffect, useState } from 'react';
import { z } from 'zod';
import { request } from '../../shared/api/client';

// Запись серверного справочника часовых поясов: группа IANA-зон с одинаковым
// расписанием смещений. Хранится и передаётся по-прежнему IANA-имя.
export const timezoneEntrySchema = z.object({
  id: z.string(),
  standard_offset_minutes: z.number().int(),
  observes_dst: z.boolean(),
  primary: z.string(),
  aliases: z.array(z.string()),
});
export type TimezoneEntry = z.infer<typeof timezoneEntrySchema>;

export function listTimezones(): Promise<TimezoneEntry[]> {
  return request('/timezones', z.array(timezoneEntrySchema));
}

// Справочник статический на время жизни сборки Cloud, поэтому один успешный
// ответ переиспользуется всеми формами. Ошибка не кешируется: следующий
// компонент запросит справочник заново.
let cached: Promise<TimezoneEntry[]> | null = null;

function loadTimezones() {
  if (!cached) {
    cached = listTimezones().catch((error: unknown) => {
      cached = null;
      throw error;
    });
  }
  return cached;
}

/** Сбрасывает кеш справочника; нужен тестам с разными ответами API. */
export function resetTimezoneCatalogCache() {
  cached = null;
}

export type TimezoneCatalogState = { entries: TimezoneEntry[]; loading: boolean; error: unknown };

/** Загружает справочник часовых поясов с общим кешем. */
export function useTimezoneCatalog(): TimezoneCatalogState {
  const [state, setState] = useState<TimezoneCatalogState>({ entries: [], loading: true, error: null });
  useEffect(() => {
    let alive = true;
    loadTimezones().then(
      (entries) => { if (alive) setState({ entries, loading: false, error: null }); },
      (error: unknown) => { if (alive) setState({ entries: [], loading: false, error }); },
    );
    return () => { alive = false; };
  }, []);
  return state;
}

/** Форматирует стандартное смещение: 420 → "UTC+07:00", −210 → "UTC−03:30". */
export function formatUtcOffset(minutes: number) {
  const sign = minutes < 0 ? '−' : '+';
  const absolute = Math.abs(minutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, '0');
  const rest = String(absolute % 60).padStart(2, '0');
  return `UTC${sign}${hours}:${rest}`;
}

/** Находит запись по основному или дополнительному IANA-имени. */
export function findTimezoneEntry(entries: readonly TimezoneEntry[], name: string) {
  const zone = name.trim();
  if (!zone) return undefined;
  return entries.find((entry) => entry.primary === zone || entry.aliases.includes(zone));
}
