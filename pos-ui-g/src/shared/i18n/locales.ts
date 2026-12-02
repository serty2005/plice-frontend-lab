export const fallbackLocale = 'en';
export const supportedLocales = ['en', 'ru', 'id'] as const;

export type Locale = (typeof supportedLocales)[number];

/** Самоназвания языков остаются узнаваемыми при смене языка интерфейса. */
export const localeLabels: Record<Locale, string> = {
  en: 'English',
  ru: 'Русский',
  id: 'Bahasa Indonesia',
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return supportedLocales.some((locale) => locale === value);
}
