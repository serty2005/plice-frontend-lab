import { formatIsoDateTime } from "../../shared/utils/format";
import { useState } from "react";
import { useI18n } from "../../shared/i18n/I18nProvider";
import { useReportingScope } from "../../shared/navigation/ReportingScope";
import Button from "../../shared/ui/Button";
import DataTable from "../../shared/ui/DataTable";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import {
  financeApi,
  type FinanceQuery,
  type ExpenseReport as Report,
} from "./api";
import { formatExactMoney } from "./money";
import { useFinanceData } from "./useFinanceData";

type Props = {
  entityId: string;
  restaurantId: string;
  companyWide: boolean;
  onOpen: (id: string) => void;
  compact?: boolean;
  resolvedScope?: Scope;
};
type Scope = ReturnType<typeof useReportingScope>;
type Total = Report["totals"][number];

/** Pinned PG result объединяет полные итоги и детализацию одной generation. */
export default function ExpenseReport({
  entityId,
  restaurantId,
  companyWide,
  onOpen,
  compact = false,
  resolvedScope,
}: Props) {
  const { t } = useI18n();
  const fallbackScope = useReportingScope(
    new Date().toISOString().slice(0, 10),
  );
  // Встроенный отчёт наследует уже видимый период обзора, включая business boundary.
  const scope = resolvedScope ?? fallbackScope;
  const query = expenseReportQuery(entityId, restaurantId, companyWide, scope);
  const page = useExpenseReportPage(
    query,
    Boolean(
      entityId &&
        (companyWide || restaurantId) &&
        scope.dateFrom <= scope.dateTo,
    ),
  );
  return (
    <section className="space-y-4 min-w-0" aria-label={t("finance.report")}>
      {!compact ? (
        <ExpenseReportControls scope={scope} onRefresh={page.refresh} />
      ) : null}
      {page.result.loading ? <LoadingSkeleton cards={3} /> : null}
      {page.result.error ? (
        <>
          <SafeErrorBanner error={page.result.error} />
          <Button onClick={page.result.reload}>{t("finance.refresh")}</Button>
        </>
      ) : null}
      {page.result.data ? (
        <ExpenseReportContents
          report={page.result.data}
          compact={compact}
          offset={page.offset}
          onOpen={onOpen}
          onPage={page.changePage}
        />
      ) : null}
    </section>
  );
}

function expenseReportQuery(
  entityId: string,
  restaurantId: string,
  companyWide: boolean,
  scope: Scope,
): FinanceQuery {
  return {
    legal_entity_id: entityId,
    restaurant_id: restaurantId || undefined,
    ...(!companyWide ? { context_restaurant_id: restaurantId } : {}),
    business_date_from: scope.dateFrom,
    business_date_to: scope.dateTo,
    as_of_date: scope.asOf || scope.dateTo,
    currency_code: scope.currency,
    limit: 50,
  };
}

function useExpenseReportPage(query: FinanceQuery, enabled: boolean) {
  const key = JSON.stringify(query);
  const [page, setPage] = useState({ key, result: "", offset: 0 });
  const active = page.key === key ? page : { key, result: "", offset: 0 };
  const result = useFinanceData(JSON.stringify([query, active]), enabled, () =>
    financeApi.report({
      ...query,
      ...(active.result ? { result_id: active.result } : {}),
      offset: active.offset,
    }),
  );
  return {
    result,
    offset: active.offset,
    changePage: (resultId: string, offset: number) =>
      setPage({ key, result: resultId, offset }),
    refresh: () => {
      setPage({ key, result: "", offset: 0 });
      result.reload();
    },
  };
}

function ExpenseReportControls({
  scope,
  onRefresh,
}: {
  scope: Scope;
  onRefresh: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Field label={t("finance.asOf")} htmlFor="finance-as-of">
        <input
          id="finance-as-of"
          className={fieldControlClass()}
          type="date"
          value={scope.asOf || scope.dateTo}
          onChange={(event) => scope.set({ asOf: event.target.value })}
        />
      </Field>
      <Button onClick={onRefresh}>{t("finance.refresh")}</Button>
    </div>
  );
}

function ExpenseReportContents({
  report,
  compact,
  offset,
  onOpen,
  onPage,
}: {
  report: Report;
  compact: boolean;
  offset: number;
  onOpen: Props["onOpen"];
  onPage: (resultId: string, offset: number) => void;
}) {
  const { t, locale } = useI18n();
  return (
    <>
      <ExpenseTotals totals={report.totals} />
      <p className="text-xs text-pos-text-muted">
        {t("finance.manualOnly")}
        <br />
        {t("finance.computedAt")}:{" "}
        <time dateTime={report.computed_at}>
          {formatIsoDateTime(report.computed_at, locale)}
        </time>
      </p>
      {!compact ? (
        <>
          <ExpenseCategories rows={report.categories} />
          <ExpenseDocuments rows={report.items} onOpen={onOpen} />
          <ExpenseReportPagination
            report={report}
            offset={offset}
            onPage={onPage}
          />
        </>
      ) : null}
    </>
  );
}

function ExpenseTotals({ totals }: { totals: Total[] }) {
  const { t, locale } = useI18n();
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {totals.flatMap((row) =>
        [
          { label: "accrued", value: row.accrued_minor },
          { label: "paid", value: row.paid_minor },
          { label: "outstanding", value: row.outstanding_minor },
        ].map((item) => (
          <article
            key={
              row.currency_code +
              ":" +
              row.currency_minor_unit_digits +
              ":" +
              item.label
            }
            className="border-l-2 border-pos-border px-3"
          >
            <p className="text-xs text-pos-text-muted">
              {t("finance." + item.label)}
            </p>
            <p className="mt-2 text-xl tabular-nums font-semibold">
              {reportMoney(item.value, row, locale)}
            </p>
          </article>
        )),
      )}
    </div>
  );
}

function reportMoney(
  value: string,
  row: Total,
  locale: ReturnType<typeof useI18n>["locale"],
) {
  return formatExactMoney(
    value,
    row.currency_code,
    row.currency_minor_unit_digits,
    locale,
  );
}

function ExpenseCategories({ rows }: { rows: Report["categories"] }) {
  const { t, locale } = useI18n();
  return (
    <DataTable<Report["categories"][number]>
      rows={rows}
      rowKey={(row) =>
        JSON.stringify([
          row.expense_category_id,
          row.category_code,
          row.category_name,
          row.category_group,
          row.currency_code,
          row.currency_minor_unit_digits,
        ])
      }
      emptyLabel={t("finance.empty")}
      columns={[
        {
          key: "category",
          header: t("finance.categories"),
          render: (row) => row.category_name,
        },
        {
          key: "accrued",
          header: t("finance.accrued"),
          align: "right",
          render: (row) => reportMoney(row.accrued_minor, row, locale),
        },
        {
          key: "paid",
          header: t("finance.paid"),
          align: "right",
          render: (row) => reportMoney(row.paid_minor, row, locale),
        },
        {
          key: "outstanding",
          header: t("finance.outstanding"),
          align: "right",
          render: (row) => reportMoney(row.outstanding_minor, row, locale),
        },
      ]}
    />
  );
}

function ExpenseDocuments({
  rows,
  onOpen,
}: {
  rows: Report["items"];
  onOpen: Props["onOpen"];
}) {
  const { t, locale } = useI18n();
  return (
    <DataTable<Report["items"][number]>
      rows={rows}
      rowKey={(row) => row.id}
      emptyLabel={t("finance.empty")}
      columns={[
        {
          key: "date",
          header: t("finance.recognitionDate"),
          render: (row) => row.recognition_date,
        },
        {
          key: "document",
          header: t("finance.details"),
          render: (row) => (
            <button
              className="ui-link text-left"
              onClick={() => onOpen(row.id)}
            >
              {row.description || row.category_name}
            </button>
          ),
        },
        {
          key: "amount",
          header: t("finance.amount"),
          align: "right",
          render: (row) =>
            formatExactMoney(
              row.amount_minor,
              row.currency_code,
              row.currency_minor_unit_digits,
              locale,
            ),
        },
      ]}
    />
  );
}

function ExpenseReportPagination({
  report,
  offset,
  onPage,
}: {
  report: Report;
  offset: number;
  onPage: (resultId: string, offset: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex gap-2">
      <Button
        disabled={offset === 0}
        onClick={() => onPage(report.result_id, Math.max(0, offset - 50))}
      >
        {t("finance.previous")}
      </Button>
      <Button
        disabled={report.next_offset === null}
        onClick={() => onPage(report.result_id, report.next_offset!)}
      >
        {t("finance.next")}
      </Button>
    </div>
  );
}
