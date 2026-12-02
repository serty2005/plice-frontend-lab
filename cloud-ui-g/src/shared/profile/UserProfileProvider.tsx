import { createContext, useContext, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { fallbackLocale, isSupportedLocale, type Locale } from '../i18n/locales';
import type { CloudIdentity } from '../api/types';

const localeStorageKey = 'myhoreca.cloud.profile.locale';
const themeStorageKey = 'myhoreca.cloud.profile.theme';
type Theme = 'light' | 'dark';

type UserProfileContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  identity: CloudIdentity | null;
  setIdentity: Dispatch<SetStateAction<CloudIdentity | null>>;
};

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

function readStoredLocale(): Locale {
  if (typeof localStorage === 'undefined') return fallbackLocale;
  const stored = localStorage.getItem(localeStorageKey);
  return isSupportedLocale(stored) ? stored : fallbackLocale;
}

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);
  const [theme, setThemeState] = useState<Theme>(() => { const stored = localStorage.getItem(themeStorageKey); return stored === 'dark' || stored === 'light' ? stored : window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; });
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.lang = locale; }, [theme, locale]);
  const [identity, setIdentity] = useState<CloudIdentity | null>(null);

  const value = useMemo<UserProfileContextValue>(() => ({
    locale,
    setLocale: (nextLocale) => {
      setLocaleState(nextLocale);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(localeStorageKey, nextLocale);
      }
    },
    theme,
    setTheme: (nextTheme) => { setThemeState(nextTheme); localStorage.setItem(themeStorageKey, nextTheme); },
    identity,
    setIdentity,
  }), [identity, locale, theme]);

  return (
    <UserProfileContext.Provider value={value}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const context = useContext(UserProfileContext);
  if (!context) {
    throw new Error('UserProfileProvider is not mounted');
  }
  return context;
}

export function useOptionalUserProfile() {
  return useContext(UserProfileContext);
}

export const userProfileLocaleStorageKey = localeStorageKey;
