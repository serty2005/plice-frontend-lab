import { formatIsoDateTime } from "../../shared/utils/format";
import { salesTrendPoints } from "./salesTrend";
import { useState } from "react";
import { useI18n } from "../../shared/i18n/I18nProvider";
import Button from "../../shared/ui/Button";
import DataTable from "../../shared/ui/DataTable";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import {
  getSalesOverview,
  type SalesOverview,
  type SalesOverviewFilter,
} from "../analytics";
import { formatExactMoney, useFinanceData } from "../finance";
import { LiveSalesOverview, type LiveReportScope } from "../analytics-workspace";

type Props = {
  filter: SalesOverviewFilter;
  detail?: boolean;
  refreshKey?: number;
  showTrend?: boolean;
  showCategories?: boolean;
  onOpenReport?: (scope?: LiveReportScope) => void;
  live?: boolean;
  restaurantName?: string;
};
type Total = SalesOverview["totals"][number];
type Day = SalesOverview["daily"][number];

/** Обзор не складывает денежные страницы; totals и daily приходят из одного PG snapshot. */
export default function SalesOverviewPanel({
  filter,
  detail = false,
  refreshKey = 0,
  showTrend = true,
  showCategories = true,
  onOpenReport,
  live = false,
  restaurantName,
}: Props) {
  const { t } = useI18n();
  const [offset, setOffset] = useState(0);
  const key = JSON.stringify(filter);
  const [pageScope, setPageScope] = useState(key);
  const effectiveOffset = pageScope === key ? offset : 0;
  const result = useFinanceData(
    JSON.stringify([key, effectiveOffset, refreshKey]),
    Boolean(filter.restaurant_id),
    (signal) => getSalesOverview({ ...filter, offset: effectiveOffset, limit: 50 }, signal),
  );
  const changePage = (nextOffset: number) => {
    setPageScope(key);
    setOffset(nextOffset);
  };
  return (
    <section className={"space-y-4 min-w-0" + (live && !detail ? " aw-root aw-live" : "")} aria-label={t("finance.grossSales")}>
      <div className="flex justify-end">
        <Button onClick={result.reload} disabled={result.loading}>
          {t("finance.refresh")}
        </Button>
      </div>
      {result.loading ? <LoadingSkeleton cards={3} /> : null}
      {result.error ? (
        <>
          <SafeErrorBanner error={result.error} />
          <Button onClick={result.reload}>{t("finance.refresh")}</Button>
        </>
      ) : null}
      {result.data ? (
        <>
          <OverviewKpis totals={result.data.totals} onOpen={onOpenReport ? () => onOpenReport() : undefined} live={live && !detail} />
          <OverviewSource data={result.data} />
          {detail ? (
            <SalesDocuments
              data={result.data}
              offset={effectiveOffset}
              onPage={changePage}
            />
          ) : live ? <LiveSalesOverview key={key} data={result.data} filter={filter} restaurantName={restaurantName} onOpenReport={onOpenReport} /> : (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(250px,1fr)]">
              {showTrend ? (
                <OverviewTrend
                  data={result.data}
                  filter={filter}
                  onOpen={onOpenReport ? () => onOpenReport() : undefined}
                />
              ) : null}
              {showCategories ? (
                <OverviewMix categories={result.data.categories} />
              ) : null}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}

function OverviewKpis({
  totals,
  onOpen,
  live = false,
}: {
  totals: Total[];
  onOpen?: () => void;
  live?: boolean;
}) {
  const { t, locale } = useI18n();
  return (
    <div className={live ? "aw-kpis aw-live-kpis" : "grid gap-5 sm:grid-cols-3"}>
      {totals.flatMap((row) =>
        [
          {
            label: "grossSales",
            value: formatExactMoney(
              row.gross_minor,
              row.currency_code,
              row.currency_minor_unit_digits,
              locale,
            ),
          },
          {
            label: "checks",
            value: new Intl.NumberFormat(locale).format(row.check_count),
          },
          {
            label: "average",
            value:
              row.average_check_minor === null
                ? "—"
                : formatExactMoney(
                    row.average_check_minor,
                    row.currency_code,
                    row.currency_minor_unit_digits,
                    locale,
                  ),
          },
        ].map((item) => (
          <Metric
            key={
              row.currency_code +
              ":" +
              row.currency_minor_unit_digits +
              ":" +
              item.label
            }
            onOpen={onOpen}
            className="text-left border-l-2 border-pos-border pl-3 py-1 hover:border-pos-accent"
          >
            <p className="text-xs text-pos-text-muted">
              {t("finance." + item.label)}
            </p>
            <p className="mt-2 text-xl font-semibold tabular-nums break-words">
              {item.value}
            </p>
          </Metric>
        )),
      )}
    </div>
  );
}

function Metric({
  onOpen,
  children,
  className,
}: {
  onOpen?: () => void;
  children: import("react").ReactNode;
  className: string;
}) {
  return onOpen ? (
    <button type="button" className={className} onClick={onOpen}>
      {children}
    </button>
  ) : (
    <article className={className}>{children}</article>
  );
}

function OverviewSource({ data }: { data: SalesOverview }) {
  const { t, locale } = useI18n();
  return (
    <>
      <p className="text-xs text-pos-text-muted">
        {t("finance.sourceCoverage")}
        <br />
        {t("finance.computedAt")}:{" "}
        <time dateTime={data.computed_at}>
          {formatIsoDateTime(data.computed_at, locale)}
        </time>{" "}
        · {t("finance.lastReceivedAt")}:{" "}
        {data.last_received_at ? (
          <time dateTime={data.last_received_at}>
            {formatIsoDateTime(data.last_received_at, locale)}
          </time>
        ) : (
          "—"
        )}
      </p>
      {data.issues.length ? (
        <p className="text-xs text-pos-warning" role="status">
          {t("finance.profileIncomplete")}
        </p>
      ) : null}
    </>
  );
}

function OverviewTrend({
  data,
  filter,
  onOpen,
}: {
  data: SalesOverview;
  filter: Props["filter"];
  onOpen?: () => void;
}) {
  const { t } = useI18n();
  return (
    <section className="ui-section">
      <div className="ui-toolbar justify-between">
        <h2>{t("finance.trend")}</h2>
        {onOpen ? (
          <Button onClick={onOpen}>{t("finance.openReport")}</Button>
        ) : null}
      </div>
      {data.totals.map((total) => (
        <CurrencyTrend
          key={total.currency_code + ":" + total.currency_minor_unit_digits}
          total={total}
          daily={data.daily}
          filter={filter}
        />
      ))}
      {!data.daily.length ? (
        <p className="text-sm text-pos-text-muted py-8">{t("finance.empty")}</p>
      ) : null}
    </section>
  );
}

function CurrencyTrend({
  total,
  daily,
  filter,
}: {
  total: Total;
  daily: Day[];
  filter: Props["filter"];
}) {
  const { t, locale } = useI18n();
  const days = daily.filter(
    (day) =>
      day.currency_code === total.currency_code &&
      day.currency_minor_unit_digits === total.currency_minor_unit_digits,
  );
  const plot = salesTrendPoints(
    days,
    filter.business_date_from,
    filter.business_date_to,
  );
  return (
    <div>
      <p className="text-xs mt-3">{total.currency_code}</p>
      <svg
        viewBox="0 0 700 215"
        className="w-full"
        role="img"
        aria-label={t("finance.trend") + " " + total.currency_code}
      >
        <line
          x1="30"
          y1="170"
          x2="670"
          y2="170"
          stroke="currentColor"
          opacity=".15"
        />
        <polyline
          points={plot.map((day) => `${day.x},${day.y}`).join(" ")}
          fill="none"
          stroke="var(--color-pos-accent, #39705a)"
          strokeWidth="3"
        />
        {plot.map((day) => (
          <circle
            key={day.business_date_local}
            cx={day.x}
            cy={day.y}
            r="3"
            fill="var(--color-pos-accent, #39705a)"
          >
            <title>
              {day.business_date_local +
                " · " +
                formatExactMoney(
                  day.gross_minor,
                  total.currency_code,
                  total.currency_minor_unit_digits,
                  locale,
                )}
            </title>
          </circle>
        ))}
        <TrendDateLabels filter={filter} />
      </svg>
    </div>
  );
}

function TrendDateLabels({ filter }: { filter: Props["filter"] }) {
  return [filter.business_date_from, filter.business_date_to].map(
    (date, index) => (
      <text
        key={index}
        x={index ? 670 : 30}
        y="202"
        textAnchor={index ? "end" : "start"}
        fontSize="11"
        fill="currentColor"
      >
        {date}
      </text>
    ),
  );
}

function OverviewMix({
  categories,
}: {
  categories: SalesOverview["categories"];
}) {
  const { t, locale } = useI18n();
  return (
    <section className="ui-section space-y-3">
      <h2>{t("finance.salesMix")}</h2>
      {categories.map((row) => (
        <div
          key={
            row.category_id +
            ":" +
            row.currency_code +
            ":" +
            row.currency_minor_unit_digits
          }
        >
          <div className="flex justify-between gap-3 text-sm">
            <span>{row.category_name || t("finance.uncategorized")}</span>
            <b className="tabular-nums">
              {formatExactMoney(
                row.gross_minor,
                row.currency_code,
                row.currency_minor_unit_digits,
                locale,
              )}
            </b>
          </div>
          <div className="h-1 mt-2 bg-pos-surface-raised">
            <div
              className="h-1 bg-pos-accent"
              style={{
                width:
                  Math.max(0, Math.min(100, row.share_basis_points / 100)) +
                  "%",
              }}
            />
          </div>
        </div>
      ))}
      <p className="text-xs text-pos-text-muted">
        {t("finance.categoryCurrent")}
      </p>
    </section>
  );
}

function SalesDocuments({
  data,
  offset,
  onPage,
}: {
  data: SalesOverview;
  offset: number;
  onPage: (offset: number) => void;
}) {
  const { t, locale } = useI18n();
  return (
    <>
      <DataTable<SalesOverview["items"][number]>
        rows={data.items}
        rowKey={(row) => row.event_id}
        emptyLabel={t("finance.empty")}
        columns={[
          {
            key: "date",
            header: t("finance.recognitionDate"),
            render: (row) => row.business_date_local,
          },
          {
            key: "check",
            header: t("finance.checks"),
            render: (row) => (
              <span className="font-mono text-xs break-all">
                {row.check_id}
              </span>
            ),
          },
          {
            key: "amount",
            header: t("finance.grossSales"),
            align: "right",
            render: (row) =>
              formatExactMoney(
                row.gross_minor,
                row.currency_code,
                row.currency_minor_unit_digits,
                locale,
              ),
          },
        ]}
      />
      <div className="flex gap-2">
        <Button
          disabled={offset === 0}
          onClick={() => onPage(Math.max(0, offset - 50))}
        >
          {t("finance.previous")}
        </Button>
        <Button
          disabled={data.next_offset === null}
          onClick={() => onPage(data.next_offset!)}
        >
          {t("finance.next")}
        </Button>
      </div>
    </>
  );
}
