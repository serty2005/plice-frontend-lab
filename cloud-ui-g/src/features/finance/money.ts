import type { Locale } from "../../shared/i18n/locales";

/** Разбирает введённые major units без округления и потери точности. */
export function parseExactMoney(input: string, digits: number): string {
  const normalized = input.trim().replace(/\s/g, "").replace(",", ".");
  if (
    !Number.isInteger(digits) ||
    digits < 0 ||
    digits > 4 ||
    !/^\d+(?:\.\d+)?$/.test(normalized)
  )
    throw new Error("FINANCE_AMOUNT_INVALID");
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > digits) throw new Error("FINANCE_AMOUNT_INVALID");
  const amount = BigInt(whole + fraction.padEnd(digits, "0"));
  if (amount <= 0n || amount > 9223372036854775807n)
    throw new Error("FINANCE_AMOUNT_INVALID");
  return amount.toString();
}

/** Форматирует historical minor units через BigInt, включая суммы больше 2^53. */
export function formatExactMoney(
  amount: string,
  currency: string,
  digits: number,
  locale: Locale = "en",
): string {
  const value = BigInt(amount);
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const factor = 10n ** BigInt(digits);
  const formatter = new Intl.NumberFormat(
    locale === "ru" ? "ru-RU" : locale === "id" ? "id-ID" : "en-US",
  );
  const integer = formatter.format(absolute / factor);
  const separator = locale === "en" ? "." : ",";
  return `${negative ? "−" : ""}${integer}${digits ? separator + (absolute % factor).toString().padStart(digits, "0") : ""} ${currency}`;
}

/** Возвращает точную decimal строку для редактирования суммы документа. */
export function exactMoneyInput(amount: string, digits: number): string {
  const padded = amount.padStart(digits + 1, "0");
  return digits
    ? `${padded.slice(0, -digits)}.${padded.slice(-digits)}`
    : padded;
}
