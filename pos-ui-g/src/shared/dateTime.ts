import type { Locale } from './i18n/locales';

/** UI-локаль выбирает формат отображения, не валюту или business timezone. */
export function intlLocale(locale: Locale): string {
  return { en: 'en-US', ru: 'ru-RU', id: 'id-ID' }[locale];
}

// Backend отдает временные метки как raw ISO-8601 строки (часто с наносекундами) —
// оператору нужен локальный человекочитаемый вид, а не сырая строка. Форматирование
// использует выбранную UI-локаль; business date/timezone остаются restaurant-owned.
export function formatDateTime(value?: string | null, locale: Locale = 'ru'): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(intlLocale(locale), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function formatDate(value?: string | null, locale: Locale = 'ru'): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(intlLocale(locale));
}

export function formatTime(value?: string | null, locale: Locale = 'ru'): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' });
}
