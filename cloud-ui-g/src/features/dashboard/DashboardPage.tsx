import { useI18n } from "../../shared/i18n/I18nProvider";
import { useOptionalUserProfile } from "../../shared/profile/UserProfileProvider";
import {
  useReportingScope,
  type ReportingScope,
} from "../../shared/navigation/ReportingScope";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import Button from "../../shared/ui/Button";
import EmptyState from "../../shared/ui/EmptyState";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import { listSalesPoints } from "../topology";
import type { Restaurant } from "../organization";
import type { Currency } from "../reference";
import {
  ExpenseReport,
  financeApi,
  selectFinanceEntities,
  useFinanceData,
} from "../finance";
import type { CloudRouteId } from "../../app/routes";
import { lazy, Suspense, useEffect, useState } from "react";
import LaunchReadinessPanel from "./LaunchReadinessPanel";
import type { CanNavigate } from "./LaunchReadinessPanel";
import { currentBusinessDate } from "./salesAnalyticsScope";
import Modal from "../../shared/ui/Modal";
import SettlementSummary from "./SettlementSummary";
import SalesOverviewPanel from "./SalesOverviewPanel";
import SalesAnalyticsBlocks from "./SalesAnalyticsBlocks";
import { LivePeriodPicker } from "../analytics-workspace";

const AnalyticsWorkspace = import.meta.env.VITE_ANALYTICS_DEMO === 'true'
  ? lazy(() => import('../analytics-workspace').then(module => ({default: module.AnalyticsWorkspace})))
  : null;

type Scope = ReturnType<typeof useReportingScope>;

type Props = {
  restaurantId: string;
  restaurants: Restaurant[];
  currencies: Currency[];
  allowedCapabilities?: readonly string[] | null;
  canNavigate?: CanNavigate;
  onNavigate?: (
    route: CloudRouteId,
    section?: string,
    tab?: string,
    scope?: ReportingScope,
  ) => void;
  isSystemAccount?: boolean;
};
// Старые предпочтения остаются в localStorage; новый URL scope не удаляет их.
export const dashboardSettingsStorageKey =
  "myhoreca.cloud.dashboard.exhibition.v1";
/** Компактный обзор ведёт к выбранному отчёту с тем же адресуемым scope. */
export default function DashboardPage(props: Props) {
  const { t } = useI18n();
  const { restaurantId, canNavigate = () => false } = props;
  if (!canNavigate("reports", undefined, restaurantId || undefined))
    return null;
  if (!restaurantId)
    return (
      <EmptyState
        title={t("reports.restaurantRequiredTitle")}
        description={t("reports.restaurantRequiredDescription")}
      />
    );
  if (AnalyticsWorkspace) return <Suspense fallback={null}><AnalyticsWorkspace restaurantId={restaurantId} allowedRestaurantIds={props.restaurants.map(row=>row.id)} onOpenRevenue={(id,range)=>props.onNavigate?.('dashboard',undefined,'revenue',{dateFrom:range.from,dateTo:range.to,analyticsLocation:id})}/></Suspense>;
  return <DashboardWorkspace {...props} canNavigate={canNavigate} />;
}

function DashboardWorkspace({
  restaurantId,
  restaurants,
  currencies,
  allowedCapabilities = null,
  canNavigate,
  onNavigate,
}: Props & { canNavigate: CanNavigate }) {
  const { t } = useI18n();
  const [visible, setVisible] = useDashboardPreferences();
  const restaurant = restaurants.find((row) => row.id === restaurantId);
  const scope = useReportingScope(
    currentBusinessDate(
      new Date(),
      restaurant?.timezone,
      restaurant?.business_day_boundary_local_time,
    ),
  );
  const points = useFinanceData(restaurantId, true, () =>
    listSalesPoints(restaurantId),
  );
  return (
    <div className="space-y-5 min-w-0">
      {import.meta.env.VITE_ANALYTICS_LIVE !== 'true' ? <DashboardPreferences visible={visible} onChange={setVisible} /> : null}
      <OverviewFilters
        scope={scope}
        points={points.data ?? []}
        currencies={currencies}
        today={currentBusinessDate(new Date(), restaurant?.timezone, restaurant?.business_day_boundary_local_time)}
      />
      {points.error ? <SafeErrorBanner error={points.error} /> : null}
      <DashboardSales
        restaurantId={restaurantId}
        restaurantName={restaurant?.name}
        scope={scope}
        visible={visible}
        onNavigate={onNavigate}
      />
      {visible.includes("settlements") ? (
        <SettlementSummary
          filter={{
            restaurant_id: restaurantId,
            business_date_from: scope.dateFrom,
            business_date_to: scope.dateTo,
            sales_point_id: scope.salesPoint,
          }}
          currencies={currencies}
          currency={scope.currency}
          onOpen={() => onNavigate?.("reports", undefined, "settlements")}
        />
      ) : null}
      <FinanceOverview
        restaurantId={restaurantId}
        scope={scope}
        onNavigate={onNavigate}
      />
      {import.meta.env.VITE_ANALYTICS_LIVE === 'true' ? <LiveCashSessions restaurantId={restaurantId} scope={scope} /> : null}
      <DashboardReadiness
        restaurantId={restaurantId}
        allowedCapabilities={allowedCapabilities}
        canNavigate={canNavigate}
        onNavigate={onNavigate}
      />
      <p className="text-xs text-pos-text-muted">{t("finance.noProfit")}</p>
    </div>
  );
}

function readVisibleBlocks(): string[] {
  try {
    const value = JSON.parse(
      localStorage.getItem(dashboardSettingsStorageKey) ?? "null",
    );
    return Array.isArray(value?.visibleBlocks)
      ? value.visibleBlocks
      : ["categorySales", "hourlyRevenue", "settlements"];
  } catch {
    return ["categorySales", "hourlyRevenue", "settlements"];
  }
}

function useDashboardPreferences() {
  const [visible, setVisible] = useState(readVisibleBlocks);
  useEffect(() => {
    let previous = {};
    try {
      previous =
        JSON.parse(localStorage.getItem(dashboardSettingsStorageKey) ?? "{}") ??
        {};
    } catch {}
    localStorage.setItem(
      dashboardSettingsStorageKey,
      JSON.stringify({ ...previous, visibleBlocks: visible }),
    );
  }, [visible]);
  return [visible, setVisible] as const;
}

function DashboardPreferences({
  visible,
  onChange,
}: {
  visible: string[];
  onChange: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}>
          {t("dashboard.settings.title")}
        </Button>
      </div>
      <Modal
        open={open}
        title={t("dashboard.settings.title")}
        closeLabel={t("common.cancel")}
        onClose={() => setOpen(false)}
      >
        <div className="space-y-3">
          {[
            ["categorySales", "finance.salesMix"],
            ["hourlyRevenue", "finance.trend"],
            ["settlements", "settlementReport.title"],
          ].map(([id, key]) => (
            <label key={id} className="flex gap-2 items-center">
              <input
                type="checkbox"
                checked={visible.includes(id)}
                onChange={(event) =>
                  onChange((current) =>
                    event.target.checked
                      ? [...current, id]
                      : current.filter((value) => value !== id),
                  )
                }
              />
              {t(key)}
            </label>
          ))}
        </div>
      </Modal>
    </>
  );
}

function OverviewFilters({
  scope,
  points,
  currencies,
  today,
}: {
  scope: Scope;
  points: Awaited<ReturnType<typeof listSalesPoints>>;
  currencies: Currency[];
  today: string;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-3 items-end border-y border-pos-border py-4">
      {import.meta.env.VITE_ANALYTICS_LIVE === 'true' ? <LivePeriodPicker range={{from:scope.dateFrom,to:scope.dateTo}} today={today} onChange={range=>scope.set({dateFrom:range.from,dateTo:range.to})} /> : null}
      <Field label={t("finance.dateFrom")} htmlFor="overview-date-from">
        <input
          id="overview-date-from"
          className={fieldControlClass()}
          type="date"
          value={scope.dateFrom}
          onChange={(event) => scope.set({ dateFrom: event.target.value })}
        />
      </Field>
      <Field label={t("finance.dateTo")} htmlFor="overview-date-to">
        <input
          id="overview-date-to"
          className={fieldControlClass()}
          type="date"
          value={scope.dateTo}
          onChange={(event) => scope.set({ dateTo: event.target.value })}
        />
      </Field>
      <Field
        label={t("reports.filters.salesPoint")}
        htmlFor="overview-sales-point"
      >
        <select
          id="overview-sales-point"
          className={fieldControlClass()}
          value={scope.salesPoint ?? ""}
          onChange={(event) => scope.set({ salesPoint: event.target.value })}
        >
          <option value="">{t("reports.filters.allSalesPoints")}</option>
          {points.map((point) => (
            <option key={point.id} value={point.id}>
              {point.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("finance.currency")} htmlFor="overview-currency">
        <select
          id="overview-currency"
          className={fieldControlClass()}
          value={scope.currency ?? ""}
          onChange={(event) => scope.set({ currency: event.target.value })}
        >
          <option value="">{t("finance.all")}</option>
          {currencies.map((currency) => (
            <option key={currency.alpha_code} value={currency.alpha_code}>
              {currency.alpha_code}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function DashboardSales({
  restaurantId,
  restaurantName,
  scope,
  visible,
  onNavigate,
}: Pick<Props, "restaurantId" | "onNavigate"> & {
  restaurantName?: string;
  scope: Scope;
  visible: string[];
}) {
  const { t } = useI18n();
  if (scope.dateFrom > scope.dateTo)
    return (
      <p role="alert" className="text-pos-danger">
        {t("finance.dateRangeInvalid")}
      </p>
    );
  return (
    <SalesOverviewPanel
      live={import.meta.env.VITE_ANALYTICS_LIVE === 'true'}
      restaurantName={restaurantName}
      filter={{
        restaurant_id: restaurantId,
        business_date_from: scope.dateFrom,
        business_date_to: scope.dateTo,
        sales_point_id: scope.salesPoint,
        currency_code: scope.currency,
      }}
      showTrend={visible.includes("hourlyRevenue")}
      showCategories={visible.includes("categorySales")}
      onOpenReport={(reportScope) => reportScope ? onNavigate?.("reports", undefined, "sales", reportScope) : onNavigate?.("reports", undefined, "sales")}
    />
  );
}

/** Legacy summary загружается только по явному открытию; смена scope убирает старые строки. */
function LiveCashSessions({ restaurantId, scope }: { restaurantId: string; scope: Scope }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <details onToggle={event => setOpen(event.currentTarget.open)}><summary className="ui-link cursor-pointer text-sm">{t('analyticsWorkspace.live.cashSessions')}</summary>
    {open ? <SalesAnalyticsBlocks key={JSON.stringify([restaurantId, scope.dateFrom, scope.dateTo, scope.salesPoint])} restaurantId={restaurantId} filter={{ business_date_from: scope.dateFrom, business_date_to: scope.dateTo, sales_point_id: scope.salesPoint }} visibleBlocks={['cashSessions']} showRestaurantHeader={false} /> : null}
  </details>;
}

function FinanceOverview(
  props: Pick<Props, "restaurantId" | "onNavigate"> & { scope: Scope },
) {
  const identity = useOptionalUserProfile()?.identity;
  if (!identity) return null;
  if (!identity.organization_manage && !identity.finance_view) return null;
  return (
    <FinanceOverviewContent
      {...props}
      companyWide={Boolean(
        identity.organization_manage || identity.all_restaurants,
      )}
      legalEntitiesView={Boolean(
        identity.organization_manage || identity.legal_entities_view,
      )}
    />
  );
}

function FinanceOverviewContent({
  restaurantId,
  scope,
  onNavigate,
  companyWide,
  legalEntitiesView,
}: Pick<Props, "restaurantId" | "onNavigate"> & {
  scope: Scope;
  companyWide: boolean;
  legalEntitiesView: boolean;
}) {
  const { t } = useI18n();
  const entities = useFinanceData(
    JSON.stringify([restaurantId, companyWide, legalEntitiesView]),
    true,
    (signal) =>
      financeApi.entities(
        companyWide ? {} : { context_restaurant_id: restaurantId },
        signal,
      ),
  );
  const eligible = selectFinanceEntities(
    entities.data,
    companyWide,
    legalEntitiesView,
    restaurantId,
  );
  const entity = eligible.find((row) => row.id === scope.legalEntity);
  return (
    <section className="ui-section space-y-4">
      <div className="ui-toolbar justify-between">
        <h2>{t("finance.expenses")}</h2>
        <Button
          onClick={() =>
            onNavigate?.("finance", undefined, "report", {
              dateFrom: scope.dateFrom,
              dateTo: scope.dateTo,
            })
          }
        >
          {t("finance.openReport")}
        </Button>
      </div>
      <OverviewEntityPicker
        entities={eligible}
        value={entity?.id ?? ""}
        onChange={(legalEntity) => scope.set({ legalEntity })}
      />
      {entities.error ? <SafeErrorBanner error={entities.error} /> : null}
      <SelectedExpenseReport
        entityId={entity?.id}
        restaurantId={restaurantId}
        companyWide={companyWide}
        scope={scope}
        onNavigate={onNavigate}
      />
    </section>
  );
}

function SelectedExpenseReport({
  entityId,
  restaurantId,
  companyWide,
  scope,
  onNavigate,
}: Pick<Props, "restaurantId" | "onNavigate"> & {
  entityId?: string;
  companyWide: boolean;
  scope: Scope;
}) {
  if (!entityId) return null;
  return (
    <ExpenseReport
      compact
      entityId={entityId}
      restaurantId={restaurantId}
      companyWide={companyWide}
      resolvedScope={scope}
      onOpen={(id) => {
        scope.set({ document: id });
        onNavigate?.("finance", undefined, "expenses");
      }}
    />
  );
}

function OverviewEntityPicker({
  entities,
  value,
  onChange,
}: {
  entities: Awaited<ReturnType<typeof financeApi.entities>>;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  return (
    <Field label={t("finance.entity")} htmlFor="overview-entity">
      <select
        id="overview-entity"
        className={fieldControlClass()}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t("finance.selectEntity")}</option>
        {entities.map((row) => (
          <option key={row.id} value={row.id}>
            {row.display_name || row.legal_name}
          </option>
        ))}
      </select>
    </Field>
  );
}

function DashboardReadiness({
  restaurantId,
  allowedCapabilities,
  canNavigate,
  onNavigate,
}: Pick<
  Props,
  "restaurantId" | "allowedCapabilities" | "canNavigate" | "onNavigate"
>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="ui-link cursor-pointer text-sm">
        {t("dashboard.readinessTitle")}
      </summary>
      {open ? (
        <LaunchReadinessPanel
          restaurantId={restaurantId}
          allowedCapabilities={allowedCapabilities}
          canNavigate={canNavigate}
          onNavigate={onNavigate}
        />
      ) : null}
    </details>
  );
}
