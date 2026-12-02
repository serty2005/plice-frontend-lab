import { z } from "zod";
import { request } from "../../shared/api/client";
import { ApiError } from "../../shared/api/errors";

const minor = z.string().regex(/^-?\d+$/);
const resource = { id: z.string(), revision: z.number().int().positive() };
const profile = {
  currency_code: z.string(),
  currency_minor_unit_digits: z.number().int().min(0).max(4),
};
export const legalEntitySchema = z.object({
  ...resource,
  legal_name: z.string(),
  display_name: z.string(),
  binding_currency_code: z.string().nullable(),
  has_active_restaurant_links: z.boolean(),
  email: z.string().optional().default(""),
  address: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  tax_identifier_value: z.string().optional().default(""),
  active: z.boolean(),
  restaurant_links: z
    .array(
      z.object({
        ...resource,
        restaurant_id: z.string(),
        position: z.number().int().nonnegative().optional(),
        is_default: z.boolean().optional(),
        binding_revision: z.number().int().nonnegative().optional(),
        unlinked_at: z.string().nullish(),
        linked_at: z.string(),
      }),
    )
    .optional()
    .default([]),
});
/** Упорядоченный набор привязок использует отдельную CAS revision ресторана. */
export const restaurantLegalEntitiesSchema = z.object({
  restaurant_id: z.string(),
  legal_entity_ids: z.array(z.string()),
  revision: z.number().int().nonnegative(),
  default_legal_entity_id: z.string().nullish(),
  currency_code: z.string().nullish(),
});
export const categorySchema = z.object({
  ...resource,
  code: z.string(),
  name: z.string(),
  group: z.enum([
    "operating",
    "depreciation",
    "interest",
    "income_tax",
    "other",
  ]),
  active: z.boolean(),
});
export const accountSchema = z.object({
  ...resource,
  ...profile,
  legal_entity_id: z.string(),
  name: z.string(),
  kind: z.enum(["bank", "safe"]),
  description: z.string().optional().default(""),
  external_reference: z.string().optional().default(""),
  active: z.boolean(),
});
export const expenseSchema = z.object({
  ...resource,
  ...profile,
  legal_entity_id: z.string(),
  restaurant_id: z.string().nullish(),
  expense_category_id: z.string(),
  amount_minor: minor,
  paid_minor: minor,
  outstanding_minor: minor,
  recognition_date: z.string(),
  number: z.string(),
  legal_entity_name: z.string().optional(),
  has_active_restaurant_link: z.boolean().optional(),
  description: z.string(),
  reference: z.string(),
  status: z.enum(["draft", "approved", "posted", "reversed", "canceled"]),
  category_code: z.string(),
  category_name: z.string(),
  category_group: z.string(),
  correction_of_expense_id: z.string().nullish(),
  created_at: z.string(),
  approved_at: z.string().nullish(),
  posted_at: z.string().nullish(),
  reversed_at: z.string().nullish(),
});
/** Журнал и detail получают безопасное имя ЮЛ и текущую доступность ресторанных команд. */
export const expenseReadSchema = expenseSchema.extend({
  legal_entity_name: z.string(),
  has_active_restaurant_link: z.boolean(),
});
export const paymentSchema = z.object({
  ...resource,
  expense_id: z.string(),
  legal_entity_id: z.string(),
  money_account_id: z.string(),
  amount_minor: minor,
  currency_code: z.string(),
  payment_date: z.string(),
  reference: z.string(),
  status: z.enum(["posted", "reversed"]),
});
const amounts = {
  ...profile,
  accrued_minor: minor,
  reversed_minor: minor,
  paid_minor: minor,
  outstanding_minor: minor,
};
export const expenseReportSchema = z.object({
  result_id: z.string(),
  generation: z.string(),
  source_revision: z.string(),
  definition_version: z.literal("finance.expenses.v1"),
  quality: z.literal("manual_only"),
  computed_at: z.string(),
  scope: z.record(z.string(), z.unknown()),
  totals: z.array(z.object(amounts)),
  categories: z.array(
    z.object({
      ...amounts,
      expense_category_id: z.string(),
      category_code: z.string(),
      category_name: z.string(),
      category_group: z.string(),
    }),
  ),
  items: z.array(expenseSchema),
  total_count: z.number().int().nonnegative(),
  next_offset: z.number().nullable(),
});
/** Серверные модели Finance; денежные значения не преобразуются в Number. */
export type LegalEntity = z.infer<typeof legalEntitySchema>;
export type RestaurantLegalEntities = z.infer<
  typeof restaurantLegalEntitiesSchema
>;
export type ExpenseCategory = z.infer<typeof categorySchema>;
export type MoneyAccount = z.infer<typeof accountSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type ExpensePayment = z.infer<typeof paymentSchema>;
export type ExpenseReport = z.infer<typeof expenseReportSchema>;
export type FinanceQuery = Record<string, string | number | undefined>;

/** Сериализует только явные фильтры; restaurant label не подменяет context. */
export function financeQuery(query: FinanceQuery = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== "") params.set(key, String(value));
  return params.size ? `?${params}` : "";
}
const list = <T>(path: string, schema: z.ZodType<T>, query?: FinanceQuery) =>
  request(
    `/finance/${path}${financeQuery(query)}`,
    z.object({ items: z.array(schema) }),
  ).then((result) => result.items);

const catalogPageSize = 100;
/** Полный справочник сохраняет scope каждой страницы; отменённый loader не начинает новые GET. */
async function loadCatalog<T>(
  path: string,
  schema: z.ZodType<T>,
  query: FinanceQuery = {},
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  for (let offset = 0; offset <= 10_000; offset += catalogPageSize) {
    signal?.throwIfAborted();
    const page = await list(path, schema, {
      ...query,
      limit: catalogPageSize,
      offset,
    });
    signal?.throwIfAborted();
    items.push(...page);
    if (page.length < catalogPageSize) return items;
  }
  // Верхняя граница offset задана серверным API: частичный список не выдаётся за полный.
  throw new ApiError({
    status: 0,
    code: "FINANCE_CATALOG_TOO_LARGE",
    messageKey: "finance.errors.catalogTooLarge",
    category: "unexpected",
  });
}
/** Finance API повторно проверяет лицензию, полномочия и trusted scope на сервере. */
export const financeApi = {
  restaurantLegalEntities: (id: string) =>
    request(
      `/finance/restaurants/${encodeURIComponent(id)}/legal-entities`,
      restaurantLegalEntitiesSchema,
    ),
  entities: (query?: FinanceQuery, signal?: AbortSignal) =>
    loadCatalog("legal-entities", legalEntitySchema, query, signal),
  entity: (id: string) =>
    request(
      `/finance/legal-entities/${encodeURIComponent(id)}`,
      legalEntitySchema,
    ),
  categories: (signal?: AbortSignal) =>
    loadCatalog("expense-categories", categorySchema, {}, signal),
  accounts: (query?: FinanceQuery) =>
    list("money-accounts", accountSchema, query),
  expenses: (query?: FinanceQuery) =>
    list("expenses", expenseReadSchema, query),
  expense: (id: string, query?: FinanceQuery) =>
    request(
      `/finance/expenses/${encodeURIComponent(id)}${financeQuery(query)}`,
      expenseReadSchema,
    ),
  payments: (id: string, query?: FinanceQuery) =>
    list(`expenses/${encodeURIComponent(id)}/payments`, paymentSchema, query),
  report: (query: FinanceQuery) =>
    request(
      `/finance/reports/expenses${financeQuery(query)}`,
      expenseReportSchema,
    ),
};
/** Передаёт сохранённый idempotency key без автоматического повторения команды. */
export function financeCommand<T>(
  path: string,
  method: "POST" | "PATCH" | "PUT",
  body: Record<string, unknown>,
  schema: z.ZodType<T>,
  key: string,
): Promise<T> {
  return request(`/finance/${path}`, schema, {
    method,
    body: JSON.stringify(body),
    headers: { "Idempotency-Key": key },
  });
}
