import { useI18n } from "../../shared/i18n/I18nProvider";
import { useUserProfile } from "../../shared/profile/UserProfileProvider";
import { useWorkspaceTab } from "../../shared/navigation/WorkspaceTabs";
import {
  ReportingScopeContext,
  useReportingScope,
} from "../../shared/navigation/ReportingScope";
import type { CloudIdentity } from "../../shared/api/types";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import Tabs from "../../shared/ui/Tabs";
import Button from "../../shared/ui/Button";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import type { Restaurant } from "../organization";
import type { Currency } from "../reference";
import { financeApi, type LegalEntity } from "./api";
import { useFinanceData } from "./useFinanceData";
import FinanceDirectory from "./FinanceDirectory";
import ExpensesWorkspace from "./ExpensesWorkspace";
import ExpenseReport from "./ExpenseReport";

type Props = {
  restaurantId: string;
  restaurants: Restaurant[];
  currencies: Currency[];
  directory?: "legal-entities" | "expense-categories";
  reportOnly?: boolean;
  onOpenExpense?: (id: string, legalEntityId?: string) => void;
};
type Access = {
  identity: CloudIdentity;
  companyWide: boolean;
  canManage: boolean;
};

/** Finance использует действующую identity и не монтирует закрытые loaders. */
export default function FinancePage(props: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile();
  if (!identity) return null;
  if (props.directory === "legal-entities")
    return <LegalEntityDirectory {...props} identity={identity} />;
  if (!identity.organization_manage && !identity.finance_view) return null;
  const access = financeAccess(identity);
  if (props.directory === "expense-categories")
    return (
      <FinanceDirectory
        kind="expense-categories"
        canManage={access.canManage}
        restaurants={props.restaurants}
        currencies={props.currencies}
      />
    );
  if (!access.companyWide && !props.restaurantId)
    return <p>{t("finance.contextRequired")}</p>;
  return <FinanceScopePage {...props} {...access} />;
}

function LegalEntityDirectory(props: Props & { identity: CloudIdentity }) {
  if (!hasLegalEntityView(props.identity)) return null;
  return (
    <FinanceDirectory
      kind="legal-entities"
      canManage={Boolean(
        props.identity.organization_manage ||
        props.identity.legal_entities_manage,
      )}
      restaurants={props.restaurants}
      currencies={props.currencies}
    />
  );
}

function hasLegalEntityView(identity: CloudIdentity) {
  return Boolean(identity.organization_manage || identity.legal_entities_view);
}

function financeAccess(identity: CloudIdentity): Access {
  return {
    identity,
    companyWide: identity.organization_manage || identity.all_restaurants,
    canManage: Boolean(identity.organization_manage || identity.finance_manage),
  };
}

function FinanceScopePage(props: Props & Access) {
  const { t } = useI18n();
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  const tabs = ["expenses", "report"];
  const [tab, setTab] = useWorkspaceTab("expenses", tabs);
  const entities = useFinanceData(
    JSON.stringify([
      props.identity.employee_id,
      props.companyWide,
      hasLegalEntityView(props.identity),
      props.restaurantId,
    ]),
    true,
    (signal) =>
      financeApi.entities(
        props.companyWide ? {} : { context_restaurant_id: props.restaurantId },
        signal,
      ),
  );
  const effectiveTab = props.reportOnly ? "report" : tab;
  const entityId = financeFilterEntity(
    scope.legalEntity,
    effectiveTab,
    props,
    entities.data,
  );
  const open = (id: string) => {
    if (props.onOpenExpense) props.onOpenExpense(id, scope.legalEntity);
    else {
      setTab("expenses");
      scope.set({ document: id });
    }
  };
  return (
    <ReportingScopeContext.Provider value={{ scope, onChange: scope.set }}>
      <div className="space-y-4 min-w-0">
        <EntityPickerState result={entities} />
        {!props.reportOnly ? (
          <Tabs
            tabs={tabs.map((id) => ({ id, label: t("finance." + id) }))}
            activeId={tab}
            onChange={setTab}
          />
        ) : null}
        {effectiveTab === "report" || !scope.document ? (
          <FinanceFilters
            entities={entities.data ?? []}
            entityId={entityId}
            optional={effectiveTab === "expenses"}
          />
        ) : null}
        <FinanceDataset
          {...props}
          entities={entities.data ?? []}
          entityId={entityId}
          tab={effectiveTab}
          onOpen={open}
        />
      </div>
    </ReportingScopeContext.Provider>
  );
}
function EntityPickerState({
  result,
}: {
  result: ReturnType<typeof useFinanceData<LegalEntity[]>>;
}) {
  const { t } = useI18n();
  if (result.loading) return <LoadingSkeleton cards={2} />;
  if (!result.error) return null;
  return (
    <>
      <SafeErrorBanner error={result.error} />
      <Button onClick={result.reload}>{t("finance.refresh")}</Button>
    </>
  );
}
function FinanceFilters({
  entities,
  entityId,
  optional,
}: {
  entities: LegalEntity[];
  entityId: string;
  optional: boolean;
}) {
  const { t } = useI18n();
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  return (
    <div className="flex flex-wrap gap-3 items-end">
      <Field label={t("finance.entity")} htmlFor="finance-entity">
        <select
          id="finance-entity"
          className={fieldControlClass()}
          value={entityId}
          onChange={(event) =>
            scope.set({ legalEntity: event.target.value, document: "" })
          }
        >
          <option value="">
            {t(optional ? "finance.allEntities" : "finance.selectEntity")}
          </option>
          {entities.map((entity) => (
            <option key={entity.id} value={entity.id}>
              {entity.display_name || entity.legal_name}
            </option>
          ))}
        </select>
      </Field>
      <FinanceDateFilters />
    </div>
  );
}
function FinanceDateFilters() {
  const { t } = useI18n();
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  return (
    <>
      {(["dateFrom", "dateTo"] as const).map((field) => (
        <Field
          key={field}
          label={t("finance." + field)}
          htmlFor={
            field === "dateFrom" ? "finance-date-from" : "finance-date-to"
          }
        >
          <input
            id={field === "dateFrom" ? "finance-date-from" : "finance-date-to"}
            className={fieldControlClass()}
            type="date"
            value={scope[field]}
            onChange={(event) => scope.set({ [field]: event.target.value })}
          />
        </Field>
      ))}
    </>
  );
}
function FinanceDataset(
  props: Props &
    Access & {
      entities: LegalEntity[];
      entityId: string;
      tab: string;
      onOpen: (id: string) => void;
    },
) {
  const { t } = useI18n();
  const scope = useReportingScope(new Date().toISOString().slice(0, 10));
  if (scope.dateFrom > scope.dateTo)
    return (
      <p role="alert" className="text-pos-danger">
        {t("finance.dateRangeInvalid")}
      </p>
    );
  if (props.tab === "report")
    return props.entityId ? (
      <ExpenseReport
        entityId={props.entityId}
        restaurantId={props.restaurantId}
        companyWide={props.companyWide}
        onOpen={props.onOpen}
      />
    ) : null;
  return (
    <ExpensesWorkspace
      key={props.identity.employee_id + ":" + props.restaurantId}
      entityId={props.entityId}
      entities={props.entities}
      restaurantId={props.restaurantId}
      companyWide={props.companyWide}
      identity={props.identity}
      restaurants={props.restaurants}
      currencies={props.currencies}
    />
  );
}

function reportDefault(props: Props, entities: LegalEntity[]): string {
  return (
    props.restaurants
      .find((restaurant) => restaurant.id === props.restaurantId)
      ?.legal_entity_ids?.find((id) =>
        entities.some((entity) => entity.id === id),
      ) ?? ""
  );
}

function financeFilterEntity(
  explicit: string | undefined,
  tab: string,
  props: Props,
  entities: LegalEntity[] | null,
): string {
  if (explicit !== undefined) return explicit;
  return tab === "report" ? reportDefault(props, entities ?? []) : "";
}
