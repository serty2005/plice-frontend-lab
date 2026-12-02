import { createContext, useContext, type ReactNode } from 'react';

import type { GuestProfile, GuestSearchPage, GuestTransferPreview, GuestTransferResult, GuestVisitPage, MenuRefreshDiff } from '../../shared/api/schemas';
import type { MenuItem, Order, SelectedModifier } from '../../types';

type CommandResult = { success: boolean; errorKey?: string };

/** Order state and mutation commands owned by the sales/order feature. */
export type OrderContextValue = {
  activeOrders: Order[];
  // Меню источника и блокировка относятся к выбранному системному заказу.
  orderMenuItems?: MenuItem[];
  compositionBlocked?: boolean;
  lineDetailsEditable?: boolean;
  addOrderGuest: (orderId: string, displayLabel: string) => Promise<void>;
  assignOrderLineGuest: (orderId: string, lineId: string, guestId: string) => Promise<void>;
  searchGuests: (query: string, after?: string) => Promise<GuestSearchPage>;
  createGuestProfile: (displayName: string, phone: string) => Promise<GuestProfile>;
  getGuestVisits: (profileId: string, offset?: number) => Promise<GuestVisitPage>;
  setOrderGuestProfile: (orderId: string, guestId: string, profileId: string, displayLabel: string) => Promise<void>;
  previewGuestTransfer: (orderId: string, guestId: string) => Promise<GuestTransferPreview>;
  transferGuestForPayment: (preview: GuestTransferPreview, commandId: string) => Promise<GuestTransferResult>;
  addMenuItemToOrder: (item: MenuItem, selectedModifiers: SelectedModifier[]) => Promise<CommandResult>;
  allowLiveMenuRefresh: boolean;
  allowMultipleOrdersPerTable: boolean;
  applyMenuRefresh: () => Promise<boolean>;
  changeLineQuantity: (lineId: string, newQty: number) => Promise<CommandResult>;
  createCounterOrder: () => Promise<void>;
  createOrderForTable: (tableId: string, guestsCount: number) => Promise<void>;
  currentOrder: Order | null;
  deleteOrder: (managerPin: string, reason: string) => Promise<boolean>;
  dryRunMenuRefresh: () => Promise<MenuRefreshDiff | null>;
  editOrderLineModifiers: (lineId: string, selectedModifiers: SelectedModifier[]) => Promise<CommandResult>;
  maxOpenOrders: number;
  removeOrderLine: (lineId: string, reason?: string) => Promise<boolean>;
  // Загружает scoped заказ вне текущего floor scope и выбирает его для общего checkout.
  selectActiveOrder: (orderId: string, refresh?: boolean) => Promise<boolean>;
  tableModeEnabled: boolean;
  updateCommentAndCourse: (lineId: string, comment: string, course: number) => Promise<void>;
};

const OrderContext = createContext<OrderContextValue | undefined>(undefined);

/** Provides order state and mutation commands to order consumers. */
export function OrderProvider({ value, children }: { value: OrderContextValue; children: ReactNode }) {
  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

/** Returns the sales/order feature state and mutation commands. */
export function useOrder(): OrderContextValue {
  const context = useContext(OrderContext);
  if (!context) throw new Error('useOrder must be used within an OrderProvider');
  return context;
}
