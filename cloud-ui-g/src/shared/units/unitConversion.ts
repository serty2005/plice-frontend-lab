import type { MeasurementUnit } from '../api/types';

// Общая конверсия единиц измерения для строк техкарты и складских документов.
// Хранение и авторитетное значение всегда остаются в канонической единице —
// эти функции только формируют варианты выбора и подсказку эквивалента для
// удобства ввода оператором, не подменяя backend-конверсию.

export type NormalizedUnitQuantity = {
  quantity: number;
  unit: string;
};

export type UnitEquivalent = {
  canonical: string;
  multiple: string;
};

// UNIT_SCALE — общий fixed-point масштаб (1e6) для точной арифметики над
// количествами без float. Экспортируется, т.к. переиспользуется в
// recipeEditorModel.ts для расчета справочного веса выхода техкарты.
export const UNIT_SCALE = 1_000_000n;
const weightScale = UNIT_SCALE;
const maxSafeInteger = BigInt(Number.MAX_SAFE_INTEGER);

export function normalizedUnitCode(value: string) {
  return value.trim().toUpperCase();
}

export function unitByCode(units: MeasurementUnit[], code: string) {
  const normalized = normalizedUnitCode(code);
  return units.find((unit) => normalizedUnitCode(unit.code) === normalized);
}

export function canonicalUnitCode(unit: MeasurementUnit | undefined, fallback: string) {
  return (unit?.canonical_unit_code || fallback).trim();
}

// multipleFactor фиксирует только утвержденные канонические кратности.
// Произвольная custom-единица без опубликованного factor не нормализуется на
// frontend: authoritative preview/backend вернет safe ошибку отсутствующей конверсии.
export function multipleFactor(fromUnit: string, toUnit: string): bigint | null {
  const pair = `${normalizedUnitCode(fromUnit)}>${normalizedUnitCode(toUnit)}`;
  if (normalizedUnitCode(fromUnit) === normalizedUnitCode(toUnit)) return 1n;
  if (pair === 'KG>G' || pair === 'L>ML') return 1000n;
  if (pair === 'PCS>PC') return 1n;
  return null;
}

export function parseDecimalScaled(value: string): bigint | null {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) return null;
  const [whole, fraction = ''] = normalized.split('.');
  return (BigInt(whole) * weightScale) + BigInt(fraction.padEnd(6, '0'));
}

export function formatDecimalScaled(value: bigint) {
  const whole = value / weightScale;
  const fraction = String(value % weightScale).padStart(6, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

// normalizeUnitQuantity приводит операторский ввод к целой канонической единице.
// Расчет выполняется exact fixed-point арифметикой; дробный канонический
// остаток не округляется.
export function normalizeUnitQuantity(value: string, unitCode: string, units: MeasurementUnit[]): NormalizedUnitQuantity | null {
  const entered = parseDecimalScaled(value);
  const code = normalizedUnitCode(unitCode);
  if (entered === null || entered <= 0n || !code) return null;
  const unit = unitByCode(units, code);
  const canonical = canonicalUnitCode(unit, code);
  const factor = multipleFactor(code, canonical);
  if (factor === null) return null;
  const canonicalScaled = entered * factor;
  if (canonicalScaled % weightScale !== 0n) return null;
  const quantity = canonicalScaled / weightScale;
  if (quantity <= 0n || quantity > maxSafeInteger) return null;
  return { quantity: Number(quantity), unit: canonical };
}

// unitOptionsFor возвращает единицы, конвертируемые в базовую/каноническую
// единицу заданного baseUnit (например, для базовой KG: KG, G), всегда
// сохраняя уже сохраненную на строке единицу, даже если она больше не входит
// в актуальный справочник.
export function unitOptionsFor(units: MeasurementUnit[], baseUnit: string, currentUnit = '') {
  const base = unitByCode(units, baseUnit);
  const canonical = canonicalUnitCode(base, baseUnit);
  const relevant = units.filter((unit) => unit.active
    && normalizedUnitCode(canonicalUnitCode(unit, unit.code)) === normalizedUnitCode(canonical)
    && multipleFactor(unit.code, canonical) !== null);
  const current = unitByCode(units, currentUnit);
  if (current && !relevant.some((unit) => normalizedUnitCode(unit.code) === normalizedUnitCode(current.code))) {
    return [current, ...relevant];
  }
  return relevant;
}

// unitEquivalent строит read-only подсказку "X kg = Y g" под селектором единицы.
export function unitEquivalent(value: string, unitCode: string, units: MeasurementUnit[]): UnitEquivalent | null {
  const normalized = normalizeUnitQuantity(value, unitCode, units);
  if (!normalized) return null;
  const multiple = units.find((unit) => unit.active
    && unit.is_multiple
    && normalizedUnitCode(canonicalUnitCode(unit, unit.code)) === normalizedUnitCode(normalized.unit)
    && (multipleFactor(unit.code, normalized.unit) ?? 1n) > 1n);
  if (!multiple) return null;
  const factor = multipleFactor(multiple.code, normalized.unit);
  if (!factor) return null;
  const multipleScaled = (BigInt(normalized.quantity) * weightScale) / factor;
  return {
    canonical: `${normalized.quantity} ${normalized.unit}`,
    multiple: `${formatDecimalScaled(multipleScaled)} ${normalizedUnitCode(multiple.code)}`,
  };
}
