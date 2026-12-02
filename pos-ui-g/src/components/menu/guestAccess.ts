import { permissions } from '../../types';

/** Один критерий входа в гостевой диалог для кнопки заказа и самого диалога. */
export function canOpenOrderGuests(entitlements: Record<string, boolean> | undefined, granted: readonly string[] = []): boolean {
  return entitlements?.guests === true && [permissions.ORDER_ADD_LINE, permissions.GUESTS_TRANSFER, permissions.GUESTS_VIEW, permissions.GUESTS_MANAGE].some(permission => granted.includes(permission));
}
