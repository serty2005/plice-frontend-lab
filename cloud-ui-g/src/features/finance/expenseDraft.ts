import type { Restaurant } from "../organization";
import type { Currency } from "../reference";
import type { Expense, LegalEntity } from "./api";
import { exactMoneyInput, parseExactMoney } from "./money";
import { isActiveRestaurantLink } from "./scope";

export type ExpenseDraft = {
  legal_entity_id: string;
  restaurant_id: string;
  expense_category_id: string;
  currency_code: string;
  amount: string;
  recognition_date: string;
  description: string;
  reference: string;
};
export type ExpenseDraftContext = {
  expense: Expense | null;
  correction: Expense | null;
  entityId: string;
  companyWide: boolean;
  restaurantId: string;
  entities: LegalEntity[];
  restaurants: Restaurant[];
  currencies: Currency[];
};
/** Связи ограничивают создание tagged документа, а не чтение исторического журнала. */
export function expenseEntities(entities: LegalEntity[], restaurantId: string): LegalEntity[] {
  const active = entities.filter((entity) => entity.active);
  return restaurantId ? active.filter((entity) => Boolean(currentEntityLink(entity, restaurantId))) : active;
}
function currentEntityLink(entity: LegalEntity, restaurantId: string) {
  return entity.restaurant_links.find((link) => link.restaurant_id === restaurantId && isActiveRestaurantLink(link));
}
function defaultEntity(props: ExpenseDraftContext, restaurantId: string): string {
  const eligible = expenseEntities(props.entities, restaurantId);
  if (!restaurantId) return eligible.find((entity) => entity.id === props.entityId)?.id ?? "";
  return orderedEntityDefault(props, eligible, restaurantId);
}
function orderedEntityDefault(props: ExpenseDraftContext, eligible: LegalEntity[], restaurantId: string): string {
  // Свежий default из справочника имеет приоритет над закешированным RestaurantDTO.
  const fresh = eligible.find((entity) => currentEntityLink(entity, restaurantId)?.is_default);
  if (fresh) return fresh.id;
  const order = props.restaurants.find((restaurant) => restaurant.id === restaurantId)?.legal_entity_ids ?? [];
  return order.find((id) => eligible.some((entity) => entity.id === id)) ?? "";
}
/** Только новый документ получает текущий ordered default; существующий снимок неизменяем. */
export function initialExpenseDraft(
  props: ExpenseDraftContext,
  today: string,
): ExpenseDraft {
  const source = props.expense ?? props.correction;
  if (source)
    return {
      legal_entity_id: source.legal_entity_id,
      restaurant_id: source.restaurant_id ?? "",
      expense_category_id: source.expense_category_id,
      currency_code: source.currency_code,
      amount: exactMoneyInput(
        source.amount_minor,
        source.currency_minor_unit_digits,
      ),
      recognition_date: props.expense ? source.recognition_date : today,
      description: source.description,
      reference: source.reference,
    };
  return {
    legal_entity_id: defaultEntity(props, props.restaurantId),
    restaurant_id: props.restaurantId,
    expense_category_id: "",
    currency_code:
      props.restaurants.find(
        (restaurant) => restaurant.id === props.restaurantId,
      )?.currency ?? "",
    amount: "",
    recognition_date: today,
    description: "",
    reference: "",
  };
}
/** Смена валюты очищает введённую сумму: UI не делает FX или rescale. */
export function changeExpenseDraft(
  props: ExpenseDraftContext,
  draft: ExpenseDraft,
  key: keyof ExpenseDraft,
  value: string,
): ExpenseDraft {
  const next = { ...draft, [key]: value };
  if (key === "restaurant_id") {
    if (
      !expenseEntities(props.entities, value).some((entity) => entity.id === draft.legal_entity_id)
    )
      next.legal_entity_id = defaultEntity(props, value);
    next.currency_code = value
      ? (props.restaurants.find((restaurant) => restaurant.id === value)
          ?.currency ?? "")
      : "";
  }
  const source = props.expense ?? props.correction;
  if (source) {
    next.legal_entity_id = source.legal_entity_id;
    next.currency_code = source.currency_code;
  }
  if (next.currency_code !== draft.currency_code) next.amount = "";
  return next;
}
/** Код/разрядность берутся из server snapshot; snapshot metadata correction валидирует backend. */
export function expenseBody(props: ExpenseDraftContext, draft: ExpenseDraft) {
  const digits = expenseProfileDigits(props, draft);
  validateDraftEntity(props, draft);
  const { amount, currency_code, ...fields } = draft;
  return {
    ...fields,
    restaurant_id: draft.restaurant_id || null,
    amount_minor: parseExactMoney(amount, digits),
    ...expenseMutationMetadata(props, draft),
  };
}
function expenseProfileDigits(
  props: ExpenseDraftContext,
  draft: ExpenseDraft,
): number {
  const source = props.expense ?? props.correction;
  const profile = props.currencies.find(
    (currency) =>
      currency.alpha_code === draft.currency_code && currency.active,
  );
  const digits =
    source?.currency_minor_unit_digits ?? profile?.minor_unit_digits;
  if (digits === undefined) throw new Error("FINANCE_AMOUNT_INVALID");
  return digits;
}
function validateDraftEntity(props: ExpenseDraftContext, draft: ExpenseDraft) {
  if (!draft.legal_entity_id) throw new Error("FINANCE_ENTITY_INVALID");
  if (props.expense || props.correction) return;
  if (
    !expenseEntities(props.entities, draft.restaurant_id).some((entity) => entity.id === draft.legal_entity_id)
  )
    throw new Error("FINANCE_ENTITY_INVALID");
}
function expenseMutationMetadata(
  props: ExpenseDraftContext,
  draft: ExpenseDraft,
) {
  return {
    ...(!props.expense && !draft.restaurant_id
      ? { currency_code: draft.currency_code }
      : {}),
    ...(props.expense ? { expected_revision: props.expense.revision } : {}),
    ...(props.correction
      ? { correction_of_expense_id: props.correction.id }
      : {}),
  };
}
