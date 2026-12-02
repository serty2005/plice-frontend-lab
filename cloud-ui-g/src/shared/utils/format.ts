import { fallbackLocale, type Locale } from '../i18n/locales';

const intlLocales: Record<Locale, string> = { en: 'en-US', ru: 'ru-RU', id: 'id-ID' };

// Формат времени следует языку интерфейса; денежный формат определяется
// отдельным валютным профилем ресторана и от выбранного языка не зависит.
export function formatIsoDateTime(value: string, locale: Locale = fallbackLocale) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(intlLocales[locale], {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

// formatCount форматирует нефинансовые количества выбранной локали.
export function formatCount(value: number, locale: Locale = fallbackLocale) {
  return new Intl.NumberFormat(intlLocales[locale]).format(value);
}

export type CurrencySettings = {
  code: string;
  symbol: string;
  minorUnitDigits: number;
  locale: string;
};

export const defaultCurrencySettings: CurrencySettings = {
  code: 'IDR',
  symbol: 'Rp',
  minorUnitDigits: 0,
  locale: 'en-ID',
};

export type CurrencyFormatProfile = {
  alpha_code: string;
  symbol: string;
  minor_unit_digits: number;
  locale: string;
};

// currencySettingsForCode сохраняет правило отображения из справочника валют,
// включая zero-decimal валюты вроде IDR, для всех restaurant-scoped экранов.
export function currencySettingsForCode(code: string | undefined, currencies: CurrencyFormatProfile[]): CurrencySettings {
  const currency = currencies.find((item) => item.alpha_code === code);
  if (!currency) {
    if (!code || code === defaultCurrencySettings.code) return defaultCurrencySettings;
    return { ...defaultCurrencySettings, code, symbol: '', minorUnitDigits: 2, locale: 'en-US' };
  }
  return {
    code: currency.alpha_code,
    symbol: currency.symbol,
    minorUnitDigits: currency.minor_unit_digits,
    locale: currency.locale || defaultCurrencySettings.locale,
  };
}

export function formatMoneyMinor(value: number, currencySettings: CurrencySettings = defaultCurrencySettings) {
  const digits = clampMinorUnitDigits(currencySettings.minorUnitDigits);
  const divisor = 10 ** digits;
  const formatted = new Intl.NumberFormat(currencySettings.locale || defaultCurrencySettings.locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value / divisor);
  return currencySettings.symbol ? `${formatted} ${currencySettings.symbol}` : formatted;
}

export function parseMoneyMajorToMinor(input: string, currencySettings: CurrencySettings = defaultCurrencySettings) {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!normalized) return 0;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10 ** clampMinorUnitDigits(currencySettings.minorUnitDigits));
}

export function formatMoneyInputMajor(value: number, currencySettings: CurrencySettings = defaultCurrencySettings) {
  const digits = clampMinorUnitDigits(currencySettings.minorUnitDigits);
  const major = value / 10 ** digits;
  return digits === 0 ? String(Math.round(major)) : major.toFixed(digits);
}

function clampMinorUnitDigits(value: number) {
  return Math.max(0, Math.min(4, Math.trunc(value)));
}
