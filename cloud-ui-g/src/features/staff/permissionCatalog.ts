import type { ProductModuleId } from '../../shared/licenseModules';

export type PermissionGroupId = 'organization' | 'cloud' | 'shift' | 'cash' | 'sales' | 'delivery' | 'guests' | 'recipes' | 'inventory' | 'pricing' | 'payments' | 'print' | 'checker' | 'kitchen' | 'sync';

// PermissionDefinition задаёт строку каталога и требования только к её показу.
export type PermissionDefinition = {
  id: string;
  group: PermissionGroupId;
  code: string;
  labelKey: string;
  capabilities: readonly ProductModuleId[];
};

// permissionCatalog предоставляет полный canonical backend-каталог для выбора прав.
// Видимость строк не меняет canonical IDs, пресеты и сохранённые наборы прав.
export const permissionCatalog: PermissionDefinition[] = [
  { id: 'cloud.legal_entities.view', group: 'cloud', code: 'LEV', labelKey: 'finance.permissions.entitiesView', capabilities: ['cloud-subscription'] },
  { id: 'cloud.legal_entities.manage', group: 'cloud', code: 'LEM', labelKey: 'finance.permissions.entitiesManage', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.delete', group: 'cloud', code: 'FDL', labelKey: 'finance.permissions.delete', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.view', group: 'cloud', code: 'FVI', labelKey: 'finance.permissions.view', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.manage', group: 'cloud', code: 'FMA', labelKey: 'finance.permissions.manage', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.capture', group: 'cloud', code: 'FCA', labelKey: 'finance.permissions.capture', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.approve', group: 'cloud', code: 'FAP', labelKey: 'finance.permissions.approve', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.post', group: 'cloud', code: 'FPO', labelKey: 'finance.permissions.post', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.pay', group: 'cloud', code: 'FPA', labelKey: 'finance.permissions.pay', capabilities: ['cloud-subscription'] },
  { id: 'cloud.finance.reverse', group: 'cloud', code: 'FRE', labelKey: 'finance.permissions.reverse', capabilities: ['cloud-subscription'] },
  { id: 'organization.manage', group: 'organization', code: 'ORG', labelKey: 'staff.permissions.items.organizationManage', capabilities: [] },
  // Серверные настройки доставки и подключение хаба (the original product change); organization.manage включает это право.
  { id: 'organization.integrations', group: 'organization', code: 'INT', labelKey: 'staff.permissions.items.organizationIntegrations', capabilities: [] },
  { id: 'cloud.templates.manage', group: 'cloud', code: 'TPL', labelKey: 'staff.permissions.items.cloudTemplatesManage', capabilities: ['cloud-subscription'] },
  { id: 'cloud.edge_devices.manage', group: 'cloud', code: 'EDG', labelKey: 'staff.permissions.items.cloudEdgeDevicesManage', capabilities: ['cloud-subscription'] },
  { id: 'cloud.employee_passwords.manage', group: 'cloud', code: 'PWD', labelKey: 'staff.permissions.items.cloudEmployeePasswordsManage', capabilities: ['cloud-subscription'] },
  { id: 'cloud.employees.restore', group: 'cloud', code: 'RST', labelKey: 'staff.permissions.items.cloudEmployeesRestore', capabilities: ['cloud-subscription'] },
  // Гранулярные Cloud-права складского контура: без них раздел «Складской учёт»
  // доступен только через organization.manage (полный админ).
  { id: 'cloud.inventory.view', group: 'inventory', code: 'IVW', labelKey: 'staff.permissions.items.cloudInventoryView', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.capture', group: 'inventory', code: 'ICP', labelKey: 'staff.permissions.items.cloudInventoryCapture', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.approve', group: 'inventory', code: 'IAP', labelKey: 'staff.permissions.items.cloudInventoryApprove', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.post', group: 'inventory', code: 'IPO', labelKey: 'staff.permissions.items.cloudInventoryPost', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.unpost', group: 'inventory', code: 'IUN', labelKey: 'staff.permissions.items.cloudInventoryUnpost', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.delete', group: 'inventory', code: 'IDL', labelKey: 'staff.permissions.items.cloudInventoryDelete', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.inventory.warehouses_manage', group: 'inventory', code: 'IWH', labelKey: 'staff.permissions.items.cloudInventoryWarehousesManage', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  // Cloud-база гостей (DG-01): чтение и изменение профилей. Backend дополнительно
  // требует лицензии cloud-subscription + guests; право без лицензии ничего не открывает.
  { id: 'guests.read', group: 'guests', code: 'GRD', labelKey: 'staff.permissions.items.guestsRead', capabilities: ['cloud-subscription', 'guests'] },
  { id: 'guests.write', group: 'guests', code: 'GWR', labelKey: 'staff.permissions.items.guestsWrite', capabilities: ['cloud-subscription', 'guests'] },
  { id: 'cloud.recipe.view', group: 'recipes', code: 'RVW', labelKey: 'staffAccess.items.recipeView', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.recipe.edit', group: 'recipes', code: 'RED', labelKey: 'staffAccess.items.recipeEdit', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.recipe.submit', group: 'recipes', code: 'RSB', labelKey: 'staffAccess.items.recipeSubmit', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'cloud.recipe.review', group: 'recipes', code: 'RRV', labelKey: 'staffAccess.items.recipeReview', capabilities: ['cloud-subscription', 'kitchen-mode'] },
  { id: 'pos.employee_shift.open', group: 'shift', code: 'SOP', labelKey: 'staff.permissions.items.employeeShiftOpen', capabilities: [] },
  { id: 'pos.employee_shift.close', group: 'shift', code: 'SCL', labelKey: 'staff.permissions.items.employeeShiftClose', capabilities: [] },
  { id: 'pos.employee_shift.view_current', group: 'shift', code: 'SVW', labelKey: 'staff.permissions.items.employeeShiftViewCurrent', capabilities: [] },
  { id: 'pos.employee_shift.recent', group: 'shift', code: 'SREC', labelKey: 'staff.permissions.items.employeeShiftRecent', capabilities: [] },
  { id: 'pos.cash_session.open', group: 'cash', code: 'COP', labelKey: 'staff.permissions.items.cashSessionOpen', capabilities: [] },
  { id: 'pos.cash_session.close', group: 'cash', code: 'CCL', labelKey: 'staff.permissions.items.cashSessionClose', capabilities: [] },
  { id: 'pos.cash_session.view_current', group: 'cash', code: 'CVW', labelKey: 'staff.permissions.items.cashSessionViewCurrent', capabilities: [] },
  { id: 'pos.cash_drawer.record_event', group: 'cash', code: 'CDR', labelKey: 'staff.permissions.items.cashDrawerEvent', capabilities: [] },
  { id: 'pos.shift.summary.view', group: 'cash', code: 'SSUM', labelKey: 'staff.permissions.items.shiftSummaryView', capabilities: [] },
  { id: 'pos.catalog.view', group: 'sales', code: 'CAT', labelKey: 'staff.permissions.items.catalogView', capabilities: [] },
  { id: 'pos.floor.view', group: 'sales', code: 'FLR', labelKey: 'staff.permissions.items.floorView', capabilities: ['table-mode'] },
  { id: 'pos.menu.view', group: 'sales', code: 'MNU', labelKey: 'staff.permissions.items.menuView', capabilities: [] },
  { id: 'pos.order.create', group: 'sales', code: 'OCR', labelKey: 'staff.permissions.items.orderCreate', capabilities: [] },
  { id: 'pos.order.view', group: 'sales', code: 'OVW', labelKey: 'staff.permissions.items.orderView', capabilities: [] },
  { id: 'pos.guests.view', group: 'guests', code: 'GSV', labelKey: 'staff.permissions.items.posGuestsView', capabilities: ['guests'] },
  { id: 'pos.guests.manage', group: 'guests', code: 'GSM', labelKey: 'staff.permissions.items.posGuestsManage', capabilities: ['guests'] },
  { id: 'pos.guests.transfer', group: 'guests', code: 'GST', labelKey: 'staff.permissions.items.posGuestsTransfer', capabilities: ['guests'] },
  { id: 'pos.delivery.create', group: 'delivery', code: 'DLC', labelKey: 'staff.permissions.items.posDeliveryCreate', capabilities: ['delivery'] },
  { id: 'pos.delivery.prep_override', group: 'delivery', code: 'DPO', labelKey: 'staff.permissions.items.posDeliveryPrepOverride', capabilities: ['delivery'] },
  { id: 'pos.delivery.manage', group: 'delivery', code: 'DLM', labelKey: 'staff.permissions.items.posDeliveryManage', capabilities: ['delivery'] },
  { id: 'pos.delivery.price.approve', group: 'delivery', code: 'DLP', labelKey: 'staff.permissions.items.posDeliveryPriceApprove', capabilities: ['delivery'] },
  { id: 'pos.payments.external.confirm', group: 'delivery', code: 'EPC', labelKey: 'staff.permissions.items.posExternalPaymentConfirm', capabilities: ['delivery'] },
  { id: 'pos.order.add_line', group: 'sales', code: 'OAD', labelKey: 'staff.permissions.items.orderAddLine', capabilities: [] },
  { id: 'pos.order.change_quantity', group: 'sales', code: 'OQT', labelKey: 'staff.permissions.items.orderChangeQuantity', capabilities: [] },
  { id: 'pos.order.void_line', group: 'sales', code: 'OVL', labelKey: 'staff.permissions.items.orderVoidLine', capabilities: [] },
  { id: 'pos.order.close', group: 'sales', code: 'OCL', labelKey: 'staff.permissions.items.orderClose', capabilities: [] },
  { id: 'pos.order.delete', group: 'sales', code: 'ODE', labelKey: 'staffAccess.items.orderDelete', capabilities: [] },
  { id: 'pos.order.menu_refresh', group: 'sales', code: 'OMR', labelKey: 'staffAccess.items.orderMenuRefresh', capabilities: [] },
  { id: 'pos.pricing.view', group: 'pricing', code: 'PRV', labelKey: 'staff.permissions.items.pricingView', capabilities: [] },
  { id: 'pos.pricing.discount.apply', group: 'pricing', code: 'PDA', labelKey: 'staff.permissions.items.pricingDiscountApply', capabilities: [] },
  { id: 'pos.pricing.discount.remove', group: 'pricing', code: 'PDR', labelKey: 'staffAccess.items.discountRemove', capabilities: [] },
  { id: 'pos.pricing.surcharge.apply', group: 'pricing', code: 'PSA', labelKey: 'staff.permissions.items.pricingSurchargeApply', capabilities: [] },
  { id: 'pos.precheck.issue', group: 'payments', code: 'PCI', labelKey: 'staff.permissions.items.precheckIssue', capabilities: [] },
  { id: 'pos.precheck.view', group: 'payments', code: 'PCV', labelKey: 'staff.permissions.items.precheckView', capabilities: ['table-mode'] },
  { id: 'pos.precheck.reprint', group: 'payments', code: 'PPR', labelKey: 'staff.permissions.items.precheckReprint', capabilities: ['table-mode'] },
  { id: 'pos.precheck.cancel.request', group: 'payments', code: 'PCQ', labelKey: 'staff.permissions.items.precheckCancelRequest', capabilities: ['table-mode'] },
  { id: 'pos.precheck.cancel', group: 'payments', code: 'PCA', labelKey: 'staff.permissions.items.precheckCancel', capabilities: [] },
  { id: 'pos.payment.cash', group: 'payments', code: 'PAYC', labelKey: 'staff.permissions.items.paymentCash', capabilities: [] },
  { id: 'pos.payment.card.manual', group: 'payments', code: 'PAYM', labelKey: 'staff.permissions.items.paymentCardManual', capabilities: [] },
  { id: 'pos.payment.other', group: 'payments', code: 'PAYO', labelKey: 'staff.permissions.items.paymentOther', capabilities: [] },
  { id: 'pos.payment.refund', group: 'payments', code: 'REF', labelKey: 'staff.permissions.items.paymentRefund', capabilities: [] },
  { id: 'pos.check.view', group: 'payments', code: 'CHV', labelKey: 'staff.permissions.items.checkView', capabilities: [] },
  { id: 'pos.check.reprint', group: 'payments', code: 'CHR', labelKey: 'staff.permissions.items.checkReprint', capabilities: [] },
  { id: 'pos.print.status', group: 'print', code: 'PST', labelKey: 'staff.permissions.items.printStatus', capabilities: [] },
  { id: 'pos.print.retry', group: 'print', code: 'PRT', labelKey: 'staff.permissions.items.printRetry', capabilities: [] },
  { id: 'pos.print_routing.view', group: 'print', code: 'PRV', labelKey: 'staff.permissions.items.printRoutingView', capabilities: [] },
  { id: 'pos.print_routing.manage', group: 'print', code: 'PRM', labelKey: 'staff.permissions.items.printRoutingManage', capabilities: [] },
  { id: 'pos.checker.use', group: 'checker', code: 'CKU', labelKey: 'staff.permissions.items.checkerUse', capabilities: ['ticket-mode'] },
  { id: 'pos.order.cancel_unconfirmed', group: 'print', code: 'OCU', labelKey: 'staff.permissions.items.orderCancelUnconfirmed', capabilities: [] },
  { id: 'pos.kitchen.view', group: 'kitchen', code: 'KDS', labelKey: 'staff.permissions.items.kitchenView', capabilities: ['kitchen-mode'] },
  { id: 'pos.kitchen.status.change', group: 'kitchen', code: 'KSC', labelKey: 'staff.permissions.items.kitchenStatusChange', capabilities: ['kitchen-mode'] },
  { id: 'pos.kitchen.catalog.view', group: 'kitchen', code: 'KCV', labelKey: 'staff.permissions.items.kitchenCatalogView', capabilities: ['kitchen-mode'] },
  { id: 'pos.kitchen.recipe.view', group: 'kitchen', code: 'KRV', labelKey: 'staff.permissions.items.kitchenRecipeView', capabilities: ['kitchen-mode'] },
  { id: 'pos.kitchen.recipe.suggest', group: 'kitchen', code: 'RSG', labelKey: 'staff.permissions.items.kitchenRecipeSuggest', capabilities: ['kitchen-mode'] },
  { id: 'pos.kitchen.catalog.suggest', group: 'kitchen', code: 'CSG', labelKey: 'staff.permissions.items.kitchenCatalogSuggest', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stock.receipt', group: 'inventory', code: 'KSR', labelKey: 'staff.permissions.items.kitchenStockReceipt', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stock.inventory_count', group: 'inventory', code: 'KIN', labelKey: 'staff.permissions.items.kitchenStockInventoryCount', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stock.write_off', group: 'inventory', code: 'KWO', labelKey: 'staff.permissions.items.kitchenStockWriteOff', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stock.transfer', group: 'inventory', code: 'KTR', labelKey: 'staff.permissions.items.kitchenStockTransfer', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.production.complete', group: 'inventory', code: 'KPC', labelKey: 'staff.permissions.items.kitchenProductionComplete', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stop_list.view', group: 'inventory', code: 'SLV', labelKey: 'staff.permissions.items.kitchenStopListView', capabilities: ['kitchen-mode'] },
  { id: 'pos.inventory.stop_list.update', group: 'inventory', code: 'SLU', labelKey: 'staff.permissions.items.kitchenStopListUpdate', capabilities: ['kitchen-mode'] },
  { id: 'pos.sync.view', group: 'sync', code: 'SYN', labelKey: 'staff.permissions.items.syncView', capabilities: [] },
  { id: 'pos.sync.retry_failed', group: 'sync', code: 'RTRY', labelKey: 'staff.permissions.items.syncRetryFailed', capabilities: [] },
  { id: 'sync.gap.view', group: 'sync', code: 'GAPV', labelKey: 'staff.permissions.items.syncGapView', capabilities: [] },
  { id: 'sync.gap.diagnose', group: 'sync', code: 'GAPD', labelKey: 'staff.permissions.items.syncGapDiagnose', capabilities: [] },
  { id: 'sync.gap.resolve', group: 'sync', code: 'GAPR', labelKey: 'staff.permissions.items.syncGapResolve', capabilities: [] },
];

export const permissionGroupIds: PermissionGroupId[] = ['sales', 'delivery', 'payments', 'pricing', 'shift', 'cash', 'guests', 'kitchen', 'recipes', 'inventory', 'print', 'checker', 'cloud', 'organization', 'sync'];

export const knownPermissionIds = new Set(permissionCatalog.map((permission) => permission.id));
export const allPermissionIds = permissionCatalog.map((permission) => permission.id);

// selectVisiblePermissions принимает готовый allowed provider; зависимости, сроки и RBAC проверяются отдельно.
export function selectVisiblePermissions(allowed: readonly string[] | null): PermissionDefinition[] {
  return permissionCatalog.filter(permission => permission.capabilities.every(id => allowed?.includes(id)));
}
