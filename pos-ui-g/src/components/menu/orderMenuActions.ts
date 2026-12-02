import type { useInfoCenter } from '../../context/InfoCenterContext';
import type { OrderContextValue } from '../../features/order/useOrder';
import type { useI18n } from '../../shared/i18n/I18nProvider';
import type { MenuItem } from '../../types';

type MenuActionOptions = {
  canExpandOrder: boolean;
  tableModeEnabled: boolean;
  kitchenModeEnabled: boolean;
  addMenuItemToOrder: OrderContextValue['addMenuItemToOrder'];
  showModifiers: (item: MenuItem) => void;
  pushNotification: ReturnType<typeof useInfoCenter>['pushNotification'];
  t: ReturnType<typeof useI18n>['t'];
};

/** Click сохраняет admission, module visibility и прежний выбор add/modifiers.
 * Принятие новой строки выполняет order feature, не tile/presentation helper. */
export function chooseOrderMenuItem(item: MenuItem, options: MenuActionOptions): void {
  if (!options.canExpandOrder) return;
  if (!item.isAvailable || item.stopListBlocked) {
    notifyUnavailableItem(item, options);
    return;
  }
  if (options.tableModeEnabled && item.modifierGroups && item.modifierGroups.length > 0) options.showModifiers(item);
  else options.addMenuItemToOrder(item, []);
}

function notifyUnavailableItem(item: MenuItem, options: MenuActionOptions) {
  options.pushNotification({
    id: `order-stop-list-${item.id}`,
    level: 'warning', scope: 'shell', page: 'order',
    title: options.t(options.kitchenModeEnabled ? 'menu.stopListAlertTitle' : 'menu.itemUnavailable'),
    message: options.kitchenModeEnabled ? options.t('menu.stopListAlertMessage', { name: item.name }) : options.t('menu.itemUnavailableMessage'),
    source: options.kitchenModeEnabled ? 'order.stop_list' : 'order.availability',
  });
}
