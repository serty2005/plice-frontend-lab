import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en } from './en';
import { id } from './id';
import { fallbackLocale, isSupportedLocale, type Locale } from './locales';
import { ru, type Messages } from './ru';

const messagesByLocale: Record<Locale, Messages> = { ru, en, id };

const localeStorageKey = 'mh-pos.locale';

// Локаль хранится per-user так же, как theme mode/scheme (см. context/theme.ts):
// localStorage на этом терминале, без обращения к Edge SQLite.
export function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return fallbackLocale;
  try {
    const stored = localStorage.getItem(localeStorageKey);
    return isSupportedLocale(stored) ? stored : fallbackLocale;
  } catch {
    // Запрет browser storage не должен блокировать вход или работу кассы.
    return fallbackLocale;
  }
}

export function writeStoredLocale(locale: Locale): void {
  try {
    localStorage.setItem(localeStorageKey, locale);
  } catch {
    // При недоступном storage выбранный язык действует в текущем React-сеансе.
  }
}

type InterpolationParams = Record<string, string | number>;

function resolvePath(messages: Messages, key: string): unknown {
  let current: unknown = messages;
  for (const segment of key.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

// Плейсхолдеры вида {count}/{name} — единственная форма интерполяции словаря
// (см. ru.ts/en.ts/id.ts); отсутствующий параметр оставляет плейсхолдер видимым,
// чтобы ошибка была заметна, а не скрывалась пустой строкой.
function interpolate(template: string, params?: InterpolationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const value = params[token];
    return value === undefined ? match : String(value);
  });
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Типизированный доступ к нестроковым узлам словаря (массивы quick-reasons, enum-карты) в обход t(). */
  messages: Messages;
  t: (key: string, params?: InterpolationParams) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readStoredLocale());

  useEffect(() => {
    writeStoredLocale(locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const messages = messagesByLocale[locale];
    return {
      locale,
      setLocale: setLocaleState,
      messages,
      t: (key, params) => {
        const raw = resolvePath(messages, key);
        return typeof raw === 'string' ? interpolate(raw, params) : key;
      },
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('I18nProvider is not mounted');
  }
  return context;
}
