export type ExpenseSortKey = "legal_entity_name" | "recognition_date";
export type ExpenseSort = { key: ExpenseSortKey; direction: "asc" | "desc" };
const keys: ExpenseSortKey[] = ["legal_entity_name", "recognition_date"];
/** URL хранит только разрешённый упорядоченный server sort; ID tie-breaker добавляет сервер. */
export function parseExpenseSort(value = ""): ExpenseSort[] {
  const result: ExpenseSort[] = [];
  for (const token of value.split(",")) {
    const parts = token.split(":");
    if (parts.length !== 2) return defaultSort();
    const [key, direction] = parts;
    if (
      !keys.includes(key as ExpenseSortKey) ||
      !["asc", "desc"].includes(direction) ||
      result.some((sort) => sort.key === key)
    )
      return defaultSort();
    result.push({
      key: key as ExpenseSortKey,
      direction: direction as "asc" | "desc",
    });
  }
  return result;
}
function defaultSort(): ExpenseSort[] {
  return [{ key: "recognition_date", direction: "desc" }];
}
/** Новый столбец становится первым; переключение направления сохраняет независимый второй ключ. */
export function toggleExpenseSort(
  value: string | undefined,
  key: ExpenseSortKey,
): string {
  const sorts = parseExpenseSort(value);
  const current = sorts.find((sort) => sort.key === key);
  const next = current
    ? sorts.map((sort) =>
        sort.key === key
          ? { ...sort, direction: sort.direction === "asc" ? "desc" : "asc" }
          : sort,
      )
    : [{ key, direction: "asc" }, ...sorts];
  return next.map((sort) => `${sort.key}:${sort.direction}`).join(",");
}
