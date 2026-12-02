import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { detectLocale, readStoredLocale, storeLocale, translate, type Locale, type TranslateValues } from './locales';

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: TranslateValues) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** initialLocale: явный выбор пользователя важнее языка браузера. */
function initialLocale(): Locale {
  return readStoredLocale(browserStorage()) ?? detectLocale(typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]);
}

/** I18nProvider хранит язык интерфейса на стороне браузера; сервер о выборе языка не знает. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storeLocale(browserStorage(), next);
  }, []);

  const value = useMemo<I18nContextValue>(() => ({ locale, setLocale, t: (key, values) => translate(locale, key, values) }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** useI18n возвращает переводчик активной локали для пользовательского текста. */
export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('I18nProvider is not mounted');
  return context;
}
