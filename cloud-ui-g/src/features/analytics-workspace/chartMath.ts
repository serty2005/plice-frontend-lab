/** Float используется только для координат и процентов, суммы остаются bigint. */
export function ratio(value: bigint, total: bigint) {
  return total === 0n ? null : Number(value * 10000n / total) / 100;
}

/** Ограниченная дробь сохраняет точные суммы за пределами Number.MAX_SAFE_INTEGER. */
export function chartFraction(value: bigint, max: bigint) {
  return max === 0n ? 0 : Number(value * 100000n / max) / 100000;
}
