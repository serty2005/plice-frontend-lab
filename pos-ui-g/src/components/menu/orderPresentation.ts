import { canUseAnyPermission, canUsePermission } from '../../context/featureProviderHelpers';
import { hasEntitlement } from '../../shared/licenseModules';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { permissions, type Order, type PricingPolicy } from '../../types';
import { canOpenOrderGuests } from './guestAccess';

/** Commercial closure ограничивает расширение, но не принятый completion. */
export function orderCommercialPresentation(order: Order | null, compositionBlocked?: boolean) {
  const isGuestSettlement = order?.purpose === 'guest_settlement';
  return { isGuestSettlement, canExpandOrder: !compositionBlocked && !isGuestSettlement && order?.commercialExpansionAllowed !== false };
}

/** Reopen требует явной void reason даже при decrement-to-zero; блокировка
 * строки и удаления скидки остаётся прежним UX-слоем, не backend authority. */
export function orderLinePresentation(order: Order | null, compositionBlocked: boolean | undefined, isGuestSettlement: boolean) {
  return {
    requiresVoidReasonForLines: Boolean(order?.reversedFromOrderId || order?.reversalOperationId),
    lineLocked: !!compositionBlocked || order?.status === 'precheck_issued' || isGuestSettlement,
    discountRemovalDisabled: order?.status !== 'open' || isGuestSettlement,
  };
}

/** Видимость следует текущим permission/module/restaurant flags. Снимок строки
 * не выдаёт ни одного права и не расширяет commercial admission. */
export function orderAccessPresentation(operator: { permissions?: string[] } | null | undefined, entitlements: Record<string, boolean> | undefined, allowLiveMenuRefresh: boolean, canExpandOrder: boolean) {
  const operatorPermissions = operator?.permissions ?? [];
  return {
    operatorPermissions,
    canIssuePrecheck: canUsePermission(operatorPermissions, permissions.PRECHECK_ISSUE),
    canRequestPrecheckCancel: canUsePermission(operatorPermissions, permissions.PRECHECK_CANCEL_REQUEST),
    // Инициация требует просмотра; право удаления проверяется backend по PIN менеджера.
    canDeleteOrder: canUsePermission(operatorPermissions, permissions.ORDER_VIEW),
    canRefreshMenu: allowLiveMenuRefresh && canUsePermission(operatorPermissions, permissions.ORDER_MENU_REFRESH),
    canCapturePayment: canUseAnyPermission(operatorPermissions, [permissions.PAYMENT_CASH, permissions.PAYMENT_CARD, permissions.PAYMENT_OTHER]),
    kitchenModeEnabled: hasEntitlement(entitlements ?? {}, 'kitchen-mode'),
    canOpenGuests: canOpenOrderGuests(entitlements, operatorPermissions),
    canOpenDirectory: entitlements?.guests === true && canUseAnyPermission(operatorPermissions, [permissions.GUESTS_VIEW, permissions.GUESTS_MANAGE]),
    canApplyDiscount: canUsePermission(operatorPermissions, permissions.PRICING_DISCOUNT_APPLY),
    canRemoveDiscount: canExpandOrder && canUsePermission(operatorPermissions, permissions.PRICING_DISCOUNT_REMOVE),
    canApplySurcharge: canExpandOrder && canUsePermission(operatorPermissions, permissions.PRICING_SURCHARGE_APPLY),
  };
}

/** Дополнительное requiresPermission не заменяет право нужного kind. */
export function pricingPolicyAvailable(policy: PricingPolicy, granted: string[], canApplyDiscount: boolean, canApplySurcharge: boolean): boolean {
  const canApplyByKind = policy.kind === 'discount' ? canApplyDiscount : canApplySurcharge;
  if (!canApplyByKind) return false;
  return !policy.requiresPermission || canUsePermission(granted, policy.requiresPermission);
}

/** Непрочитанная backend pricing-сумма остаётся неизвестной, не нулём. */
export function displayOrderMoney(amount: number, pricingReady: boolean, currency: CurrencySettings): string {
  return pricingReady ? formatMoneyMinor(amount, currency) : '—';
}
