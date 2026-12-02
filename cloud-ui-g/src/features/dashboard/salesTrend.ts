type Day = { business_date_local: string; gross_minor: string };
/** Календарные расстояния сохраняют пропуски дат; Number используется только для координат. */
export function salesTrendPoints(days: Day[], from: string, to: string) {
  const start = Date.parse(from + "T00:00:00Z");
  const span = Date.parse(to + "T00:00:00Z") - start;
  const max = days.reduce(
    (value, day) =>
      BigInt(day.gross_minor) > value ? BigInt(day.gross_minor) : value,
    1n,
  );
  return days.map((day) => ({
    ...day,
    x:
      span === 0
        ? 350
        : 30 +
          ((Date.parse(day.business_date_local + "T00:00:00Z") - start) * 640) /
            span,
    y: 170 - Number((BigInt(day.gross_minor) * 14000n) / max) / 100,
  }));
}
