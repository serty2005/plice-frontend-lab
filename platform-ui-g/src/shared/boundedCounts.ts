/** boundedCounts проверяет safe integer counters без преобразования wire values. */
export function boundedCounts<const Keys extends readonly string[]>(value: unknown, fields: Keys): value is Record<Keys[number], number> {
  return !!value && typeof value === 'object' && fields.every((field) => {
    const count = (value as Record<string, unknown>)[field];
    return typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 && count <= 1_000_000_000;
  });
}
