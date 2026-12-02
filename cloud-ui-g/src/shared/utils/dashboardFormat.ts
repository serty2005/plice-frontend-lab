// Форматирование по «сырому» ISO-коду валюты (ресторан/фильтр отчётности), а не через
// справочник CurrencySettings — см. shared/utils/format.ts:formatMoneyMinor для форм,
// работающих со справочником валют. Это разные сценарии, не дублирование.
export function formatMoneyMinorByCurrencyCode(value: number, currency: string) {
  try {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value / 100);
  } catch {
    return `${new Intl.NumberFormat('ru-RU').format(value / 100)} ${currency}`.trim();
  }
}

export function formatShare(value: number) {
  return `${(value / 100).toFixed(2)}%`;
}

export function formatLabelValue(label: string, value: string) {
  return `${label}: ${value}`;
}
