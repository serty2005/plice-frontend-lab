export type CurrencySettings = {
  code: string;
  symbol: string;
  minorUnitDigits: number;
  locale: string;
};

export const missingCurrencySettings: CurrencySettings = {
  code: '',
  symbol: '',
  minorUnitDigits: 0,
  locale: '',
};

export function formatMoneyMinor(value: number, currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  if (!Number.isSafeInteger(value)) {
    throw new Error('money minor value must be a safe integer');
  }
  const digits = clampMinorUnitDigits(currencySettings.minorUnitDigits);
  const locale = currencySettings.locale || undefined;
  const amount = BigInt(value);
  const negative = amount < 0n;
  const absolute = negative ? -amount : amount;
  const scale = 10n ** BigInt(digits);
  const integer = absolute / scale;
  const fraction = absolute % scale;
  const integerFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const minusSign = new Intl.NumberFormat(locale).formatToParts(-1).find((part) => part.type === 'minusSign')?.value ?? '-';
  let formatted = `${negative ? minusSign : ''}${integerFormatter.format(integer)}`;
  if (digits > 0) {
    const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).formatToParts(1.1)
      .find((part) => part.type === 'decimal')?.value ?? '.';
    const fractionText = new Intl.NumberFormat(locale, {
      useGrouping: false,
      minimumIntegerDigits: digits,
      maximumFractionDigits: 0,
    }).format(fraction);
    formatted += `${decimal}${fractionText}`;
  }
  return currencySettings.symbol ? `${formatted} ${currencySettings.symbol}` : formatted;
}

export function parseMoneyMajorToMinor(input: string, currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!normalized) return 0;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10 ** clampMinorUnitDigits(currencySettings.minorUnitDigits));
}

export function formatMoneyInputMajor(value: number, currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  const digits = clampMinorUnitDigits(currencySettings.minorUnitDigits);
  const major = value / 10 ** digits;
  return digits === 0 ? String(Math.round(major)) : major.toFixed(digits);
}

/**
 * Десятичный разделитель локали терминала. Нужен только для показа редактируемого
 * буфера суммы: разбор всегда принимает и точку, и запятую (см. parseMoneyMajorToMinor).
 */
export function moneyDecimalSeparator(currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  const parts = new Intl.NumberFormat(currencySettings.locale || undefined, { minimumFractionDigits: 1 }).formatToParts(1.1);
  return parts.find((part) => part.type === 'decimal')?.value ?? '.';
}

/**
 * Форматирует редактируемый буфер суммы для показа оператору: разделитель локали и
 * символ валюты. В отличие от formatMoneyMinor не дополняет строку до полного числа
 * знаков — оператор должен видеть ровно то, что набрал.
 */
export function formatMoneyInputDisplay(input: string, currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  const shown = input.replace('.', moneyDecimalSeparator(currencySettings));
  if (!shown) return '';
  return currencySettings.symbol ? `${shown} ${currencySettings.symbol}` : shown;
}

export function moneyInputStep(currencySettings: CurrencySettings) {
  assertCurrencySettings(currencySettings);
  return currencySettings.minorUnitDigits === 0 ? '1' : String(1 / 10 ** clampMinorUnitDigits(currencySettings.minorUnitDigits));
}

function clampMinorUnitDigits(value: number) {
  return Math.max(0, Math.min(4, Math.trunc(value)));
}

function assertCurrencySettings(currencySettings: CurrencySettings) {
  if (!currencySettings.code) {
    throw new Error('currency profile is not loaded');
  }
}
