export const fallbackLocale = 'en';
export const supportedLocales = ['en', 'ru', 'id'] as const;

export type Locale = (typeof supportedLocales)[number];

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return supportedLocales.some((locale) => locale === value);
}
