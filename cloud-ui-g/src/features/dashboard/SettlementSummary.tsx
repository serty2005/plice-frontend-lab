import { useI18n } from "../../shared/i18n/I18nProvider";
import { getSettlementReport, type ReportingSalesFilter } from "../analytics";
import { formatExactMoney, useFinanceData } from "../finance";
import type { Currency } from "../reference";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import Button from "../../shared/ui/Button";
/** Компактные расчёты показываются отдельно от продаж и не являются доходом повторно. */
export default function SettlementSummary({
  filter,
  currencies,
  currency,
  onOpen,
}: {
  filter: ReportingSalesFilter;
  currencies: Currency[];
  currency?: string;
  onOpen: () => void;
}) {
  const { t, locale } = useI18n();
  const result = useFinanceData(
    JSON.stringify(filter),
    Boolean(filter.restaurant_id && !filter.sales_point_id),
    () => getSettlementReport(filter),
  );
  if (filter.sales_point_id) return null;
  return (
    <section
      className="ui-section space-y-3"
      aria-label={t("settlementReport.title")}
    >
      <div className="ui-toolbar justify-between">
        <h2>{t("settlementReport.title")}</h2>
        <Button onClick={onOpen}>{t("finance.openReport")}</Button>
      </div>
      {result.loading ? <LoadingSkeleton cards={1} /> : null}
      {result.error ? (
        <>
          <SafeErrorBanner error={result.error} />
          <Button onClick={result.reload}>{t("finance.refresh")}</Button>
        </>
      ) : null}
      {result.data?.settlements
        .filter((row) => !currency || row.currency === currency)
        .map((row) => {
          const currency = currencies.find(
            (c) => c.alpha_code === row.currency,
          );
          return (
            <div
              key={row.settlement_scope + ":" + row.method + ":" + row.currency}
              className="flex flex-wrap justify-between gap-3 text-sm"
            >
              <span>
                {t(
                  row.settlement_scope === "external"
                    ? "settlementReport.external"
                    : "settlementReport.restaurant",
                )}{" "}
                · {row.method}
              </span>
              <b className="tabular-nums">
                {currency
                  ? formatExactMoney(
                      String(row.net_minor),
                      row.currency,
                      currency.minor_unit_digits,
                      locale,
                    )
                  : t("finance.unknown")}
              </b>
            </div>
          );
        })}
      <p className="text-xs text-pos-text-muted">
        {t("finance.profileIncomplete")}
      </p>
    </section>
  );
}
