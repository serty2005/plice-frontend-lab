import type { CloudIdentity } from "../../shared/api/types";
import { hasEntitlement } from "../../shared/licenseModules";

// Каталог соответствует KnownNumeratorTargetTypes Cloud; это владельцы UI типов, не graph лицензий.
const numeratorTargets = [
  { id: "catalog_item_dish" },
  { id: "catalog_item_good" },
  { id: "catalog_item_semi_finished" },
  { id: "stock_document_purchase", module: "kitchen-mode" },
  { id: "stock_document_inventory_count", module: "kitchen-mode" },
  { id: "stock_document_waste", module: "kitchen-mode" },
  { id: "stock_document_adjustment", module: "kitchen-mode" },
  { id: "stock_document_transfer", module: "kitchen-mode" },
  { id: "delivery_order", module: "delivery" },
] as const;

/** selectVisibleNumeratorTargets задаёт единые строки и варианты создания по текущей projection. */
export function selectVisibleNumeratorTargets(
  entitlements: Record<string, boolean>,
  financeView: boolean,
): string[] {
  const finance =
    financeView && hasEntitlement(entitlements, "cloud-subscription")
      ? ["finance_expense"]
      : [];
  return [
    ...finance,
    ...numeratorTargets
      .filter(
        (target) =>
          !("module" in target) || hasEntitlement(entitlements, target.module),
      )
      .map((target) => target.id),
  ];
}

/** FinanceManage относится только к финансовому target; POS шаблоны сохраняют OrgManage. */
export function selectEditableNumeratorTargets(
  targets: string[],
  identity: CloudIdentity | null,
): string[] {
  if (!identity) return [];
  if (identity.organization_manage) return targets;
  return targets.filter(
    (target) => target === "finance_expense" && identity.finance_manage,
  );
}
