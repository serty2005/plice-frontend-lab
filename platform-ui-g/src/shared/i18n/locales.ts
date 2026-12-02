import { en } from './en';
import { id } from './id';
import { ru } from './ru';
import type { Messages } from './types';

export const fallbackLocale = 'en';
export const supportedLocales = ['ru', 'en', 'id'] as const;

export type Locale = (typeof supportedLocales)[number];

export const messages: Record<Locale, Messages> = { en, ru, id };

/** localeStorageKey — ключ per-viewer предпочтения языка; это только удобство, не состояние безопасности. */
export const localeStorageKey = 'plice.platform-ui.locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (supportedLocales as readonly string[]).includes(value);
}

/** detectLocale выбирает первый поддерживаемый язык браузера по основному subtag (ru-RU → ru), иначе en. */
export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const primary = language.toLowerCase().split('-')[0];
    // Устаревший ISO-код индонезийского языка "in" встречается в Android WebView.
    const normalized = primary === 'in' ? 'id' : primary;
    if (isLocale(normalized)) return normalized;
  }
  return fallbackLocale;
}

/** readStoredLocale читает сохранённый выбор; недоступное хранилище (private mode, политика) не ломает UI. */
export function readStoredLocale(storage: Pick<Storage, 'getItem'> | undefined): Locale | null {
  try {
    const value = storage?.getItem(localeStorageKey);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

/** storeLocale сохраняет выбор языка без гарантии: ошибка записи молча игнорируется. */
export function storeLocale(storage: Pick<Storage, 'setItem'> | undefined, locale: Locale): void {
  try {
    storage?.setItem(localeStorageKey, locale);
  } catch {
    // Хранилище недоступно: выбор действует до перезагрузки страницы.
  }
}

/** TranslateValues — значения для подстановки `{name}` в текст; это данные, а не разметка. */
export type TranslateValues = Record<string, string | number>;

/** translate возвращает текст по точечному ключу и подставляет `{name}` из values;
 * неизвестный ключ возвращается как есть, чтобы пропуск был заметен. */
export function translate(locale: Locale, key: string, values?: TranslateValues): string {
  let value: unknown = messages[locale] ?? messages[fallbackLocale];
  for (const segment of key.split('.')) {
    if (!value || typeof value !== 'object' || !(segment in value)) return key;
    value = (value as Record<string, unknown>)[segment];
  }
  if (typeof value !== 'string') return key;
  return values ? value.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match)) : value;
}
