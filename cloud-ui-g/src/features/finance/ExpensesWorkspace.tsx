import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useI18n } from "../../shared/i18n/I18nProvider";
import {
  useDraftGuard,
  useNavigationGuard,
} from "../../shared/navigation/DraftGuard";
import { useReportingScope } from "../../shared/navigation/ReportingScope";
import type { CloudIdentity } from "../../shared/api/types";
import Button from "../../shared/ui/Button";
import DataTable from "../../shared/ui/DataTable";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import Modal from "../../shared/ui/Modal";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import type { Restaurant } from "../organization";
import type { Currency } from "../reference";
import {
  financeApi,
  expenseSchema,
  paymentSchema,
  type Expense,
  type ExpensePayment,
  type FinanceQuery,
  type LegalEntity,
} from "./api";
import { formatExactMoney, parseExactMoney, exactMoneyInput } from "./money";
import { useFinanceData } from "./useFinanceData";
import { useFinanceCommand } from "./useFinanceCommand";
import {
  initialExpenseDraft,
  changeExpenseDraft,
  expenseBody,
  expenseEntities,
  type ExpenseDraft,
} from "./expenseDraft";
import {
  parseExpenseSort,
  toggleExpenseSort,
  type ExpenseSortKey,
} from "./expenseSort";

type Props = {
  entityId: string;
  restaurantId: string;
  companyWide: boolean;
  identity: CloudIdentity;
  restaurants: Restaurant[];
  entities: LegalEntity[];
  currencies: Currency[];
};
type Dataset<T> = ReturnType<typeof useFinanceData<T>>;
/** Журнал и карточка показывают серверные начисления, оплаты и долг раздельно. */
export default function ExpensesWorkspace(props: Props) {
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  const { requestNavigation } = useNavigationGuard();
  const context = props.companyWide
    ? {}
    : { context_restaurant_id: props.restaurantId };
  const query: FinanceQuery = {
    legal_entity_id: props.entityId,
    restaurant_id: props.restaurantId || undefined,
    ...context,
    business_date_from: scope.dateFrom,
    business_date_to: scope.dateTo,
    currency_code: scope.currency,
    sort: parseExpenseSort(scope.expenseSort)
      .map((sort) => `${sort.key}:${sort.direction}`)
      .join(","),
  };
  const queryKey = JSON.stringify(query);
  const [page, setPage] = useState({ key: queryKey, offset: 0 });
  const offset = page.key === queryKey ? page.offset : 0;
  const setOffset = (nextOffset: number) =>
    setPage({ key: queryKey, offset: nextOffset });
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [correction, setCorrection] = useState<Expense | null>(null);
  const enabled = Boolean(props.companyWide || props.restaurantId);
  const list = useFinanceData(JSON.stringify([query, offset]), enabled, () =>
    financeApi.expenses({ ...query, limit: 50, offset }),
  );
  const detail = useFinanceData(
    JSON.stringify([props.entityId, scope.document, context]),
    enabled && Boolean(scope.document),
    () => financeApi.expense(scope.document!, context),
  );
  const canCapture = Boolean(
    props.identity.organization_manage || props.identity.finance_capture,
  );
  const refresh = () => {
    list.reload();
    detail.reload();
  };
  const open = (id: string) => scope.set({ document: id });
  const create = () => {
    setCorrection(null);
    setEditing("new");
  };
  const correct = (expense: Expense) => {
    setCorrection(expense);
    setEditing("new");
  };
  const saved = (expense: Expense) => {
    setEditing(null);
    setCorrection(null);
    refresh();
    open(expense.id);
  };
  return (
    <section className="space-y-4 min-w-0">
      <ExpenseWorkspaceHeader
        document={scope.document}
        canCapture={canCapture}
        enabled={enabled}
        entities={
          props.companyWide
            ? props.entities
            : expenseEntities(props.entities, props.restaurantId)
        }
        currencies={props.currencies}
        onBack={() => scope.set({ document: "" })}
        onCreate={create}
      />
      <ExpenseContent
        {...props}
        document={scope.document}
        list={list}
        detail={detail}
        context={context}
        offset={offset}
        setOffset={setOffset}
        onOpen={open}
        onEdit={setEditing}
        onCorrection={correct}
        onRefresh={refresh}
      />
      <ExpenseEditorDialog
        {...props}
        editing={editing}
        correction={correction}
        context={context}
        canCapture={canCapture}
        onClose={() => requestNavigation(() => setEditing(null))}
        onSaved={saved}
      />
    </section>
  );
}
function ExpenseWorkspaceHeader({
  document,
  canCapture,
  enabled,
  entities,
  currencies,
  onBack,
  onCreate,
}: Pick<Props, "entities" | "currencies"> & {
  document?: string;
  canCapture: boolean;
  enabled: boolean;
  onBack: () => void;
  onCreate: () => void;
}) {
  const { t } = useI18n();
  const currencyReady =
    entities.some((entity) => entity.active) &&
    currencies.some((currency) => currency.active);
  return (
    <>
      <ExpenseHeader
        document={document}
        canCreate={canCapture && enabled && currencyReady}
        onBack={onBack}
        onCreate={onCreate}
      />
      {canCapture && enabled && !currencyReady ? (
        <p role="status" className="text-sm text-pos-text-muted">
          {t("finance.createRequirements")}
        </p>
      ) : null}
    </>
  );
}
function ExpenseHeader({
  document,
  canCreate,
  onBack,
  onCreate,
}: {
  document?: string;
  canCreate: boolean;
  onBack: () => void;
  onCreate: () => void;
}) {
  const { t } = useI18n();
  if (document) return <Button onClick={onBack}>{t("finance.back")}</Button>;
  return (
    <div className="ui-toolbar justify-between">
      <h2>{t("finance.expenses")}</h2>
      {canCreate ? (
        <Button variant="primary" onClick={onCreate}>
          {t("finance.create")}
        </Button>
      ) : null}
    </div>
  );
}
type ContentProps = Props & {
  document?: string;
  list: Dataset<Expense[]>;
  detail: Dataset<Expense>;
  context: FinanceQuery;
  offset: number;
  setOffset: (value: number) => void;
  onOpen: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onCorrection: (expense: Expense) => void;
  onRefresh: () => void;
};
function ExpenseContent(props: ContentProps) {
  const { t } = useI18n();
  const result = props.document ? props.detail : props.list;
  if (result.loading) return <LoadingSkeleton cards={2} />;
  if (result.error)
    return (
      <>
        <SafeErrorBanner error={result.error} />
        <Button onClick={props.onRefresh}>{t("finance.refresh")}</Button>
      </>
    );
  if (props.document) {
    if (!props.detail.data) return null;
    return (
      <ExpenseDetail
        {...props}
        expense={props.detail.data}
        onEdit={() => props.onEdit(props.detail.data!)}
        onCorrection={() => props.onCorrection(props.detail.data!)}
      />
    );
  }
  return (
    <ExpenseJournal
      rows={props.list.data ?? []}
      offset={props.offset}
      setOffset={props.setOffset}
      onOpen={props.onOpen}
    />
  );
}
function expenseName(expense: Expense) {
  return expense.description || expense.category_name;
}
function expenseRestaurant(
  restaurants: Restaurant[],
  id: string | null | undefined,
  general: string,
) {
  return (
    restaurants.find((restaurant) => restaurant.id === id)?.name ??
    (id || general)
  );
}
function ExpenseJournal({
  rows,
  offset,
  setOffset,
  onOpen,
}: {
  rows: Expense[];
  offset: number;
  setOffset: (value: number) => void;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  const sorts = parseExpenseSort(scope.expenseSort);
  const money = (value: string, expense: Expense) =>
    formatExactMoney(
      value,
      expense.currency_code,
      expense.currency_minor_unit_digits,
      locale,
    );
  return (
    <>
      <DataTable<Expense>
        rows={rows}
        rowKey={(expense) => expense.id}
        emptyLabel={t("finance.empty")}
        sorts={sorts}
        onSort={(key) =>
          scope.set({
            expenseSort: toggleExpenseSort(
              scope.expenseSort,
              key as ExpenseSortKey,
            ),
          })
        }
        columns={[
          {
            key: "recognition_date",
            sortable: true,
            header: t("finance.recognitionDate"),
            render: (expense) => expense.recognition_date,
          },
          {
            key: "description",
            header: t("finance.details"),
            render: (expense) => (
              <button
                className="ui-link text-left"
                onClick={() => onOpen(expense.id)}
              >
                {expenseName(expense)}
                <small className="block text-pos-text-muted">
                  {expense.number} · {expense.reference}
                </small>
              </button>
            ),
          },
          {
            key: "legal_entity_name",
            header: t("finance.entity"),
            sortable: true,
            render: (expense) => expense.legal_entity_name,
          },
          {
            key: "amount",
            header: t("finance.accrued"),
            align: "right",
            render: (expense) => money(expense.amount_minor, expense),
          },
          {
            key: "paid",
            header: t("finance.paid"),
            align: "right",
            render: (expense) => money(expense.paid_minor, expense),
          },
          {
            key: "outstanding",
            header: t("finance.outstanding"),
            align: "right",
            render: (expense) => money(expense.outstanding_minor, expense),
          },
          {
            key: "status",
            header: t("finance.status"),
            render: (expense) => t("finance." + expense.status),
          },
        ]}
      />
      <ExpensePagination
        offset={offset}
        count={rows.length}
        setOffset={setOffset}
      />
    </>
  );
}
function ExpensePagination({
  offset,
  count,
  setOffset,
}: {
  offset: number;
  count: number;
  setOffset: (value: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex gap-2">
      <Button
        disabled={offset === 0}
        onClick={() => setOffset(Math.max(0, offset - 50))}
      >
        {t("finance.previous")}
      </Button>
      <Button disabled={count < 50} onClick={() => setOffset(offset + 50)}>
        {t("finance.next")}
      </Button>
    </div>
  );
}
type EditorProps = Props & {
  expense: Expense | null;
  correction: Expense | null;
  context: FinanceQuery;
  onClose: () => void;
  onSaved: (expense: Expense) => void;
};
function ExpenseEditorDialog({
  editing,
  canCapture,
  ...props
}: Omit<EditorProps, "expense"> & {
  editing: Expense | "new" | null;
  canCapture: boolean;
}) {
  if (!editing || !canCapture) return null;
  const expense = editing === "new" ? null : editing;
  return (
    <ExpenseEditor
      {...props}
      key={expense ? expense.id + ":" + expense.revision : "new"}
      expense={expense}
    />
  );
}
function useExpenseEditorDraft(props: EditorProps) {
  const initial = initialExpenseDraft(
    props,
    new Date().toISOString().slice(0, 10),
  );
  const [draft, setDraft] = useState(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [validation, setValidation] = useState(false);
  const markSaved = useDraftGuard(JSON.stringify(draft) !== baseline);
  const [currencyChanged, setCurrencyChanged] = useState(false);
  const profileDigits =
    (props.expense ?? props.correction)?.currency_minor_unit_digits ??
    props.currencies.find(
      (currency) => currency.alpha_code === draft.currency_code,
    )?.minor_unit_digits;
  const profileKey = draft.currency_code + ":" + profileDigits;
  const previousProfile = useRef(profileKey);
  useEffect(() => {
    if (previousProfile.current !== profileKey) {
      setDraft((current) => ({ ...current, amount: "" }));
      setCurrencyChanged(true);
      previousProfile.current = profileKey;
    }
  }, [profileKey]);
  const update = (key: keyof ExpenseDraft, value: string) =>
    setDraft((current) => {
      const next = changeExpenseDraft(props, current, key, value);
      return next;
    });
  return {
    draft,
    setBaseline,
    validation,
    setValidation,
    markSaved,
    currencyChanged,
    update,
  };
}
function ExpenseEditor(props: EditorProps) {
  const { t } = useI18n();
  const {
    draft,
    setBaseline,
    validation,
    setValidation,
    markSaved,
    currencyChanged,
    update,
  } = useExpenseEditorDraft(props);
  const mutation = useFinanceCommand(expenseEditorKey(props, draft));
  const categories = useFinanceData("tenant-categories", true, (signal) =>
    financeApi.categories(signal),
  );
  const save = async () => {
    let body: Record<string, unknown>;
    try {
      body = { ...expenseBody(props, draft), ...props.context };
    } catch {
      setValidation(true);
      return;
    }
    setValidation(false);
    const saved = await mutation.run(
      expensePath(props.expense),
      props.expense ? "PATCH" : "POST",
      body,
      expenseSchema,
    );
    if (saved) {
      setBaseline(JSON.stringify(draft));
      markSaved();
      props.onSaved(saved);
    }
  };
  const close = () => {
    if (!mutation.pending) props.onClose();
  };
  return (
    <Modal
      open
      title={t("finance.details")}
      closeLabel={t("common.cancel")}
      onClose={close}
      width="lg"
      footer={
        <ExpenseEditorFooter
          pending={mutation.pending}
          loading={categories.loading}
          draft={draft}
          onClose={close}
        />
      }
    >
      <ExpenseEditorErrors
        mutationError={mutation.error}
        categoryError={categories.error}
        invalid={validation}
      />
      <form
        id="expense-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <ExpenseScopeFields
          draft={draft}
          update={update}
          categories={categories.data ?? []}
          restaurants={props.restaurants}
          entities={props.entities}
          correction={props.correction}
          companyWide={props.companyWide}
          expense={props.expense}
        />
        <ExpenseAmountFields
          draft={draft}
          update={update}
          pending={mutation.pending}
          currencies={props.currencies}
          fixed={expenseCurrencyFixed(props, draft)}
        />
        {currencyChanged ? (
          <p
            role="status"
            className="text-sm text-pos-text-muted sm:col-span-2"
          >
            {t("finance.currencyChanged")}
          </p>
        ) : null}
        <ExpenseDateFields
          draft={draft}
          update={update}
          pending={mutation.pending}
        />
        <ExpenseTextFields
          draft={draft}
          update={update}
          pending={mutation.pending}
        />
      </form>
    </Modal>
  );
}
function expenseEditorKey(props: EditorProps, draft: ExpenseDraft) {
  return (
    draft.legal_entity_id +
    ":" +
    (props.expense?.id ?? "new") +
    ":" +
    props.restaurantId
  );
}
function expenseCurrencyFixed(props: EditorProps, draft: ExpenseDraft) {
  return Boolean(props.expense || props.correction || draft.restaurant_id);
}
function ExpenseEditorFooter({
  pending,
  loading,
  draft,
  onClose,
}: {
  pending: boolean;
  loading: boolean;
  draft: ExpenseDraft;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Button disabled={pending} onClick={onClose}>
        {t("common.cancel")}
      </Button>
      <Button
        variant="primary"
        type="submit"
        form="expense-form"
        disabled={
          pending || loading || !draft.legal_entity_id || !draft.currency_code
        }
      >
        {t("finance.save")}
      </Button>
    </>
  );
}
function expensePath(expense: Expense | null) {
  return "expenses" + (expense ? "/" + expense.id : "");
}
function ExpenseEditorErrors({
  mutationError,
  categoryError,
  invalid,
}: {
  mutationError: unknown;
  categoryError: unknown;
  invalid: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {mutationError ? <SafeErrorBanner error={mutationError} /> : null}
      {categoryError ? <SafeErrorBanner error={categoryError} /> : null}
      {invalid ? (
        <p role="alert" className="text-pos-danger">
          {t("finance.invalidAmount")}
        </p>
      ) : null}
    </>
  );
}
type DraftFields = {
  draft: ExpenseDraft;
  update: (key: keyof ExpenseDraft, value: string) => void;
};
type ExpenseScopeProps = DraftFields & {
  categories: import("./api").ExpenseCategory[];
  restaurants: Restaurant[];
  companyWide: boolean;
  expense: Expense | null;
  correction: Expense | null;
  entities: LegalEntity[];
};
function ExpenseScopeFields(props: ExpenseScopeProps) {
  return (
    <>
      <ExpenseEntityField {...props} />
      <ExpenseCategoryField {...props} />
      <ExpenseRestaurantField {...props} />
    </>
  );
}
function ExpenseEntityField({
  draft,
  update,
  expense,
  correction,
  entities,
  restaurants,
  companyWide,
}: ExpenseScopeProps) {
  const { t } = useI18n();
  const source = expense ?? correction;
  const options = expenseEntities(entities, draft.restaurant_id);
  return (
    <Field label={t("finance.entity")} htmlFor="expense-entity">
      <select
        id="expense-entity"
        className={fieldControlClass()}
        value={draft.legal_entity_id}
        disabled={Boolean(source)}
        onChange={(event) => update("legal_entity_id", event.target.value)}
        required
      >
        <option value="">{t("finance.selectEntity")}</option>
        {source ? (
          <option value={source.legal_entity_id}>
            {source.legal_entity_name || source.legal_entity_id}
          </option>
        ) : (
          options.map((entity) => (
            <option key={entity.id} value={entity.id}>
              {entity.display_name || entity.legal_name}
            </option>
          ))
        )}
      </select>
    </Field>
  );
}
function ExpenseCategoryField({
  draft,
  update,
  categories,
  expense,
}: ExpenseScopeProps) {
  const { t } = useI18n();
  return (
    <Field label={t("finance.categories")} htmlFor="expense-category">
      <select
        id="expense-category"
        className={fieldControlClass()}
        value={draft.expense_category_id}
        onChange={(event) => update("expense_category_id", event.target.value)}
        required
      >
        <option value="">—</option>
        {categories
          .filter(
            (category) =>
              category.active || category.id === expense?.expense_category_id,
          )
          .map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
      </select>
    </Field>
  );
}
function ExpenseRestaurantField({
  draft,
  update,
  restaurants,
  companyWide,
  expense,
  correction,
}: ExpenseScopeProps) {
  const { t } = useI18n();
  const source = expense ?? correction;
  const choices = restaurants.filter(
    (restaurant) => !source || restaurant.currency === source.currency_code,
  );
  return (
    <Field label={t("finance.optionalRestaurant")} htmlFor="expense-restaurant">
      <select
        id="expense-restaurant"
        className={fieldControlClass()}
        value={draft.restaurant_id}
        onChange={(event) => update("restaurant_id", event.target.value)}
        disabled={!companyWide}
      >
        <option value="">{t("finance.general")}</option>
        {choices.map((restaurant) => (
          <option key={restaurant.id} value={restaurant.id}>
            {restaurant.name}
          </option>
        ))}
      </select>
    </Field>
  );
}
function ExpenseDraftInput({
  draft,
  update,
  pending,
  name,
  label,
  type = "text",
  required = true,
}: DraftFields & {
  pending: boolean;
  name: keyof ExpenseDraft;
  label: string;
  type?: string;
  required?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Field label={t("finance." + label)} htmlFor={"expense-" + name}>
      <input
        id={"expense-" + name}
        className={fieldControlClass()}
        type={type}
        inputMode={name === "amount" ? "decimal" : undefined}
        value={draft[name]}
        onChange={(event) => update(name, event.target.value)}
        required={required}
        disabled={pending}
      />
    </Field>
  );
}
function ExpenseAmountFields(
  fields: DraftFields & {
    pending: boolean;
    currencies: Currency[];
    fixed: boolean;
  },
) {
  const { t } = useI18n();
  return (
    <>
      <ExpenseDraftInput {...fields} name="amount" label="amount" />
      <Field label={t("finance.currency")} htmlFor="expense-currency">
        {fields.fixed ? (
          <input
            id="expense-currency"
            className={fieldControlClass()}
            value={fields.draft.currency_code}
            readOnly
          />
        ) : (
          <select
            id="expense-currency"
            className={fieldControlClass()}
            value={fields.draft.currency_code}
            onChange={(event) =>
              fields.update("currency_code", event.target.value)
            }
            disabled={fields.pending}
            required
          >
            <option value="">{t("finance.selectCurrency")}</option>
            {fields.currencies
              .filter((currency) => currency.active)
              .map((currency) => (
                <option key={currency.alpha_code} value={currency.alpha_code}>
                  {currency.alpha_code}
                </option>
              ))}
          </select>
        )}
      </Field>
    </>
  );
}
function ExpenseDateFields(fields: DraftFields & { pending: boolean }) {
  return (
    <ExpenseDraftInput
      {...fields}
      name="recognition_date"
      label="recognitionDate"
      type="date"
    />
  );
}
function ExpenseTextFields(fields: DraftFields & { pending: boolean }) {
  return (
    <>
      <ExpenseDraftInput {...fields} name="description" label="description" />
      <ExpenseDraftInput
        {...fields}
        name="reference"
        label="reference"
        required={false}
      />
    </>
  );
}

type Action =
  | "approve"
  | "post"
  | "reverse"
  | "pay"
  | "payment-reverse"
  | "cancel";
type DetailProps = Props & {
  expense: Expense;
  context: FinanceQuery;
  onRefresh: () => void;
  onEdit: () => void;
  onCorrection: () => void;
};
function allowedAction(identity: CloudIdentity, action: Action | "capture") {
  if (action === "cancel")
    return Boolean(identity.organization_manage || identity.finance_delete);
  return Boolean(
    identity.organization_manage ||
    identity["finance_" + (action === "payment-reverse" ? "reverse" : action)],
  );
}
function paymentId(payment: ExpensePayment | null) {
  return payment?.id ?? "";
}
function ExpenseDetail(props: DetailProps) {
  const [action, setAction] = useState<Action | null>(null);
  const canAct =
    props.companyWide || Boolean(props.expense.has_active_restaurant_link);
  const [payment, setPayment] = useState<ExpensePayment | null>(null);
  const [paymentOffset, setPaymentOffset] = useState(0);
  useEffect(() => {
    if (action && (!canAct || !allowedAction(props.identity, action))) {
      setAction(null);
      setPayment(null);
    }
  }, [action, props.identity, canAct]);
  const payments = useFinanceData(
    JSON.stringify([
      props.expense.id,
      props.expense.revision,
      props.context,
      paymentOffset,
    ]),
    true,
    () =>
      financeApi.payments(
        props.expense.id,
        paymentPage(props.context, paymentOffset),
      ),
  );
  const openPayment = (value: ExpensePayment) => {
    setPayment(value);
    setAction("payment-reverse");
  };
  const saved = () => {
    setAction(null);
    setPayment(null);
    props.onRefresh();
  };
  return (
    <>
      <section className="ui-section space-y-4">
        <div className="ui-toolbar justify-between">
          <ExpenseHeading expense={props.expense} />
          <div className="flex gap-2 flex-wrap">
            {canAct ? (
              <>
                <AccrualActions
                  identity={props.identity}
                  expense={props.expense}
                  onAction={setAction}
                  onEdit={props.onEdit}
                />
                <DraftDeleteAction
                  identity={props.identity}
                  expense={props.expense}
                  onAction={setAction}
                />
                <SettlementActions
                  identity={props.identity}
                  expense={props.expense}
                  onAction={setAction}
                  onCorrection={props.onCorrection}
                />
              </>
            ) : null}
          </div>
        </div>
        <ExpenseFacts expense={props.expense} restaurants={props.restaurants} />
      </section>
      <ExpensePayments
        expense={props.expense}
        identity={props.identity}
        payments={payments}
        offset={paymentOffset}
        setOffset={setPaymentOffset}
        onReverse={openPayment}
        canReverse={canAct}
      />
      {canAct && action && allowedAction(props.identity, action) ? (
        <ExpenseAction
          key={action + ":" + paymentId(payment)}
          entityId={props.expense.legal_entity_id}
          restaurantId={props.restaurantId}
          expense={props.expense}
          payment={payment}
          action={action}
          context={props.context}
          onClose={() => setAction(null)}
          onSaved={saved}
        />
      ) : null}
    </>
  );
}
function paymentPage(context: FinanceQuery, offset: number) {
  return { ...context, ...(offset ? { offset, limit: 50 } : {}) };
}
function ExpenseHeading({ expense }: { expense: Expense }) {
  const { t } = useI18n();
  return (
    <div>
      <h2>{expenseName(expense)}</h2>
      <p className="text-sm text-pos-text-muted">
        {expense.number} · {expense.reference} ·{" "}
        {t("finance." + expense.status)}
      </p>
    </div>
  );
}
type ActionButtons = {
  identity: CloudIdentity;
  expense: Expense;
  onAction: (action: Action) => void;
};
function AccrualActions({
  identity,
  expense,
  onAction,
  onEdit,
}: ActionButtons & { onEdit: () => void }) {
  const { t } = useI18n();
  return (
    <>
      {expense.status === "draft" && allowedAction(identity, "capture") ? (
        <Button onClick={onEdit}>{t("finance.edit")}</Button>
      ) : null}
      {expense.status === "draft" && allowedAction(identity, "approve") ? (
        <Button onClick={() => onAction("approve")}>
          {t("finance.approve")}
        </Button>
      ) : null}
      {expense.status === "approved" && allowedAction(identity, "post") ? (
        <Button variant="primary" onClick={() => onAction("post")}>
          {t("finance.post")}
        </Button>
      ) : null}
    </>
  );
}
function DraftDeleteAction({ identity, expense, onAction }: ActionButtons) {
  const { t } = useI18n();
  if (expense.status !== "draft" || !allowedAction(identity, "cancel"))
    return null;
  return (
    <Button variant="destructive" onClick={() => onAction("cancel")}>
      {t("finance.delete")}
    </Button>
  );
}

function SettlementActions({
  identity,
  expense,
  onAction,
  onCorrection,
}: ActionButtons & { onCorrection: () => void }) {
  const { t } = useI18n();
  return (
    <>
      {expense.status === "posted" &&
      allowedAction(identity, "pay") &&
      BigInt(expense.outstanding_minor) > 0n ? (
        <Button variant="primary" onClick={() => onAction("pay")}>
          {t("finance.pay")}
        </Button>
      ) : null}
      {expense.status === "posted" &&
      allowedAction(identity, "reverse") &&
      BigInt(expense.paid_minor) === 0n ? (
        <Button variant="destructive" onClick={() => onAction("reverse")}>
          {t("finance.reverse")}
        </Button>
      ) : null}
      {expense.status === "reversed" && allowedAction(identity, "capture") ? (
        <Button onClick={onCorrection}>{t("finance.correction")}</Button>
      ) : null}
    </>
  );
}
function ExpenseFacts({
  expense,
  restaurants,
}: {
  expense: Expense;
  restaurants: Restaurant[];
}) {
  const { t, locale } = useI18n();
  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["entity", expense.legal_entity_name],
          ["recognitionDate", expense.recognition_date],
          ["categories", expense.category_name],
          [
            "restaurant",
            expenseRestaurant(
              restaurants,
              expense.restaurant_id,
              t("finance.general"),
            ),
          ],
        ].map(([key, value]) => (
          <div key={key}>
            <dt className="text-xs text-pos-text-muted">
              {t("finance." + key)}
            </dt>
            <dd className="mt-1">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          [
            expense.status === "posted" || expense.status === "reversed"
              ? "accrued"
              : "amount",
            expense.amount_minor,
          ],
          ["paid", expense.paid_minor],
          ["outstanding", expense.outstanding_minor],
        ].map(([key, value]) => (
          <div key={key} className="border-l-2 border-pos-border pl-3">
            <p className="text-xs text-pos-text-muted">{t("finance." + key)}</p>
            <p className="mt-2 text-xl font-semibold tabular-nums">
              {formatExactMoney(
                value,
                expense.currency_code,
                expense.currency_minor_unit_digits,
                locale,
              )}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
function ExpensePayments({
  expense,
  identity,
  payments,
  offset,
  setOffset,
  onReverse,
  canReverse,
}: {
  canReverse: boolean;
  expense: Expense;
  identity: CloudIdentity;
  payments: Dataset<ExpensePayment[]>;
  offset: number;
  setOffset: (value: number) => void;
  onReverse: (payment: ExpensePayment) => void;
}) {
  const { t, locale } = useI18n();
  const money = (value: string) =>
    formatExactMoney(
      value,
      expense.currency_code,
      expense.currency_minor_unit_digits,
      locale,
    );
  return (
    <section className="ui-section space-y-3">
      <h3>{t("finance.payments")}</h3>
      {payments.loading ? <LoadingSkeleton cards={1} /> : null}
      {payments.error ? <SafeErrorBanner error={payments.error} /> : null}
      <DataTable<ExpensePayment>
        rows={payments.data ?? []}
        rowKey={(payment) => payment.id}
        emptyLabel={t("finance.empty")}
        columns={[
          {
            key: "date",
            header: t("finance.paymentDate"),
            render: (payment) => payment.payment_date,
          },
          {
            key: "amount",
            header: t("finance.amount"),
            align: "right",
            render: (payment) => money(payment.amount_minor),
          },
          {
            key: "reference",
            header: t("finance.reference"),
            render: (payment) => payment.reference,
          },
          {
            key: "status",
            header: t("finance.status"),
            render: (payment) => t("finance." + payment.status),
          },
          {
            key: "action",
            header: "",
            render: (payment) =>
              canReverse ? (
                <PaymentReverseAction
                  identity={identity}
                  payment={payment}
                  onReverse={onReverse}
                />
              ) : null,
          },
        ]}
      />
      <ExpensePagination
        offset={offset}
        count={payments.data?.length ?? 0}
        setOffset={setOffset}
      />
    </section>
  );
}
function PaymentReverseAction({
  identity,
  payment,
  onReverse,
}: {
  identity: CloudIdentity;
  payment: ExpensePayment;
  onReverse: (payment: ExpensePayment) => void;
}) {
  const { t } = useI18n();
  if (payment.status !== "posted" || !allowedAction(identity, "reverse"))
    return null;
  return (
    <Button variant="destructive" onClick={() => onReverse(payment)}>
      {t("finance.reversePayment")}
    </Button>
  );
}

type ActionProps = {
  entityId: string;
  restaurantId: string;
  expense: Expense;
  payment: ExpensePayment | null;
  action: Action;
  context: FinanceQuery;
  onClose: () => void;
  onSaved: () => void;
};
type ActionDraft = {
  date: string;
  amount: string;
  reason: string;
  reference: string;
};
function actionTitle(action: Action) {
  if (action === "payment-reverse") return "reversePayment";
  if (action === "cancel") return "delete";
  return action;
}
function actionPath(props: ActionProps) {
  if (props.action === "pay") return `expenses/${props.expense.id}/payments`;
  if (props.action === "payment-reverse")
    return `payments/${props.payment!.id}/reverse`;
  return `expenses/${props.expense.id}/${props.action}`;
}
function actionBody(
  props: ActionProps,
  draft: ActionDraft,
): Record<string, unknown> {
  const base = { expected_revision: props.expense.revision, ...props.context };
  if (props.action === "approve" || props.action === "cancel") return base;
  if (props.action === "pay")
    return {
      ...base,
      amount_minor: parseExactMoney(
        draft.amount,
        props.expense.currency_minor_unit_digits,
      ),
      payment_date: draft.date,
      reference: draft.reference,
    };
  if (props.action === "payment-reverse")
    return {
      ...props.context,
      expected_revision: props.payment!.revision,
      expense_expected_revision: props.expense.revision,
      accounting_date: draft.date,
      reason: draft.reason,
    };
  return {
    ...base,
    accounting_date: draft.date,
    ...(props.action === "reverse" ? { reason: draft.reason } : {}),
  };
}
function actionSchema(action: Action): z.ZodType<unknown> {
  return ["pay", "payment-reverse"].includes(action)
    ? paymentSchema
    : expenseSchema;
}
function actionDirty(draft: ActionDraft, initial: ActionDraft) {
  return Object.keys(draft).some(
    (key) =>
      draft[key as keyof ActionDraft] !== initial[key as keyof ActionDraft],
  );
}
function ExpenseAction(props: ActionProps) {
  const { t } = useI18n();
  const initial = {
    date: new Date().toISOString().slice(0, 10),
    amount: exactMoneyInput(
      props.expense.outstanding_minor,
      props.expense.currency_minor_unit_digits,
    ),
    reason: "",
    reference: "",
  };
  const [draft, setDraft] = useState<ActionDraft>(initial);
  const [validation, setValidation] = useState(false);
  const mutation = useFinanceCommand(
    props.expense.id + ":" + props.action + ":" + props.restaurantId,
  );
  useDraftGuard(actionDirty(draft, initial));
  const update = (name: keyof ActionDraft, value: string) =>
    setDraft((current) => ({ ...current, [name]: value }));
  const submit = async () => {
    let body: Record<string, unknown>;
    try {
      body = actionBody(props, draft);
    } catch {
      setValidation(true);
      return;
    }
    const saved = await mutation.run(
      actionPath(props),
      "POST",
      body,
      actionSchema(props.action),
    );
    if (saved !== null) props.onSaved();
  };
  const close = () => {
    if (!mutation.pending) props.onClose();
  };
  const title = actionTitle(props.action);
  return (
    <Modal
      open
      title={t("finance." + title)}
      closeLabel={t("common.cancel")}
      onClose={close}
      footer={
        <ActionFooter
          action={props.action}
          pending={mutation.pending}
          onClose={close}
        />
      }
    >
      <ExpenseEditorErrors
        mutationError={mutation.error}
        categoryError={null}
        invalid={validation}
      />
      <form
        id="finance-action-form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FinancialActionFields
          action={props.action}
          draft={draft}
          update={update}
        />
      </form>
    </Modal>
  );
}
function ActionFooter({
  action,
  pending,
  onClose,
}: {
  action: Action;
  pending: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Button disabled={pending} onClick={onClose}>
        {t("common.cancel")}
      </Button>
      <Button
        variant={
          action.includes("reverse") || action === "cancel"
            ? "destructive"
            : "primary"
        }
        type="submit"
        form="finance-action-form"
        disabled={pending}
      >
        {t("finance." + actionTitle(action))}
      </Button>
    </>
  );
}
type ActionFields = {
  draft: ActionDraft;
  update: (name: keyof ActionDraft, value: string) => void;
};
function FinancialActionFields({
  action,
  ...fields
}: ActionFields & {
  action: Action;
}) {
  const { t } = useI18n();
  return (
    <>
      {action === "cancel" ? (
        <p className="text-sm">{t("finance.deleteBody")}</p>
      ) : null}
      {action !== "approve" && action !== "cancel" ? (
        <Field
          label={t(
            action === "pay" ? "finance.paymentDate" : "finance.accountingDate",
          )}
          htmlFor="finance-action-date"
        >
          <input
            id="finance-action-date"
            className={fieldControlClass()}
            type="date"
            value={fields.draft.date}
            onChange={(event) => fields.update("date", event.target.value)}
            required
          />
        </Field>
      ) : null}
      {action === "pay" ? <PaymentFormFields {...fields} /> : null}
      {action.includes("reverse") ? (
        <Field label={t("finance.reason")} htmlFor="finance-reason">
          <input
            id="finance-reason"
            className={fieldControlClass()}
            value={fields.draft.reason}
            onChange={(event) => fields.update("reason", event.target.value)}
            required
          />
        </Field>
      ) : null}
    </>
  );
}
function PaymentFormFields({ draft, update }: ActionFields) {
  const { t } = useI18n();
  return (
    <>
      <p className="text-sm text-pos-text-muted">{t("finance.paymentNote")}</p>
      <Field label={t("finance.amount")} htmlFor="finance-payment-amount">
        <input
          id="finance-payment-amount"
          className={fieldControlClass()}
          inputMode="decimal"
          value={draft.amount}
          onChange={(event) => update("amount", event.target.value)}
          required
        />
      </Field>
      <Field label={t("finance.reference")} htmlFor="finance-payment-reference">
        <input
          id="finance-payment-reference"
          className={fieldControlClass()}
          value={draft.reference}
          onChange={(event) => update("reference", event.target.value)}
        />
      </Field>
    </>
  );
}
