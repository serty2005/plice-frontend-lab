import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  ChevronRight,
  SlidersHorizontal,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

import { useAuth } from '../../features/auth/useAuth';
import { useCheckout } from '../../features/checkout/useCheckout';
import { useOrder } from '../../features/order/useOrder';
import { usePricing } from '../../features/pricing/usePricing';
import { useReference } from '../../features/reference/useReference';
import { useCatalog } from '../../features/catalog/useCatalog';
import { useTopology } from '../../features/topology/useTopology';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { createApiClient } from '../../shared/api/client';
import { hasEntitlement } from '../../shared/licenseModules';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatDateTime } from '../../shared/dateTime';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import {
  PosButton,
  PosDialog,
  PosEmptyState,
  PosInlineStatusBadge,
  PosIconButton,
  PosQuantityStepper,
  PosSearchInput,
  PosSelectableChip,
  PosSelectableTile,
  PosTouchInput,
  POS_SIDE_PANEL_WIDTH,
} from '../../shared/ui';
import type { MenuItem, OrderLine, SelectedModifier, Table } from '../../types';
import { permissions } from '../../types';
import { PosTableTile } from '../../shared/ui/PosTableTile';
import { OrderGuestsDialog } from '../menu/OrderGuestsDialog';
import { elapsedMinutes, useElapsedClock } from '../floor/elapsedTime';
import { ModifierSelectionDialog } from '../../shared/dialogs/ModifierSelectionDialog';

export const POSWaiterSection: React.FC = () => {
  const { authSnapshot } = useAuth();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [access, setAccess] = useState<'loading' | 'allowed' | 'denied'>('loading');

  useEffect(() => {
    let active = true;
    void api.getWaiterContext().then(() => { if (active) setAccess('allowed'); }).catch(() => { if (active) setAccess('denied'); });
    return () => { active = false; };
  }, [api]);

  if (access !== 'allowed') return null;
  return <POSWaiterRuntime />;
};

export const POSWaiterRuntime: React.FC = () => {
  const {
    activeOrders,
    changeLineQuantity,
    createOrderForTable,
    currentOrder,
    addMenuItemToOrder,
    removeOrderLine,
    selectActiveOrder,
  } = useOrder();
  const { currentOperator, entitlements, entitlementsReady } = useAuth();
  const { issuePrecheck, reprintPrecheck } = useCheckout();
  const { currencySettings } = useReference();
  const { currentOrderPricingReady } = usePricing();
  const displayMoney = (amount: number) => currentOrderPricingReady ? formatMoneyMinor(amount, currencySettings) : '—';
  const { menuItems, catalogFolders = [] } = useCatalog();
  const { activeFloorPlanId, floorPlans, selectedTableId, setActiveFloorPlanId, setSelectedTableId, tables } = useTopology();
  const { pushNotification, acknowledgeNotification } = useInfoCenter();
  const { t, locale } = useI18n();

  const [guestCount, setGuestCount] = useState<number>(2);
  const [tab, setTab] = useState<'tables' | 'menu' | 'order'>('tables');
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedItemForModifiers, setSelectedItemForModifiers] = useState<MenuItem | null>(null);
  const [lineForVoid, setLineForVoid] = useState<OrderLine | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');
  const [voidError, setVoidError] = useState<string>('');
  const [voidBusy, setVoidBusy] = useState(false);
  const now = useElapsedClock();

  const operatorPermissions = currentOperator?.permissions ?? [];
  const tableModeEnabled = entitlementsReady === true && hasEntitlement(entitlements, 'table-mode');
  const canViewTables = tableModeEnabled && canUsePermission(operatorPermissions, permissions.FLOOR_VIEW);
  const canViewMenu = canUsePermission(operatorPermissions, permissions.MENU_VIEW);
  const canViewOrder = canUsePermission(operatorPermissions, permissions.ORDER_VIEW);
  const allowedTabs = (['tables', 'menu', 'order'] as const).filter(value => value === 'tables' ? canViewTables : value === 'menu' ? canViewMenu : canViewOrder);
  const activeTab = allowedTabs.includes(tab) ? tab : allowedTabs[0];
  useEffect(() => {
    if (activeTab && activeTab !== tab) setTab(activeTab);
    if (!canViewTables) setNewOrderOpen(false);
    if (!canViewMenu || !tableModeEnabled) setSelectedItemForModifiers(null);
    if (!canViewOrder) { setGuestsOpen(false); setLineForVoid(null); }
  }, [activeTab, tab, canViewTables, canViewMenu, canViewOrder, tableModeEnabled]);
  const canCreateOrder = canUsePermission(operatorPermissions, permissions.ORDER_CREATE);
  const canAddLine = canUsePermission(operatorPermissions, permissions.ORDER_ADD_LINE);
  const canChangeQuantity = canUsePermission(operatorPermissions, permissions.ORDER_CHANGE_QTY);
  const canVoidLine = canUsePermission(operatorPermissions, permissions.ORDER_VOID_LINE);
  const canIssuePrecheck = canUsePermission(operatorPermissions, permissions.PRECHECK_ISSUE);
  const canReprintPrecheck = canUsePermission(operatorPermissions, permissions.PRECHECK_REPRINT);
  const isGuestSettlement = currentOrder?.purpose === 'guest_settlement';
  const isOrderLocked = currentOrder?.status === 'precheck_issued' || isGuestSettlement;
  const precheckLocked = tableModeEnabled && currentOrder?.status === 'precheck_issued';
  const lockedReason = t(precheckLocked ? 'waiter.lockedReason' : 'status.locked');
  const canExpandOrder = !isGuestSettlement && currentOrder?.commercialExpansionAllowed !== false;
  const canOpenGuests = entitlements.guests === true
    && [permissions.ORDER_ADD_LINE, permissions.GUESTS_TRANSFER, permissions.GUESTS_VIEW, permissions.GUESTS_MANAGE].some((permission) => operatorPermissions.includes(permission));
  useEffect(() => { if (!canOpenGuests) setGuestsOpen(false); }, [canOpenGuests]);
  const selectedTable = canViewTables ? tables.find((table) => table.id === selectedTableId) ?? null : null;
  const visibleTables = tables.filter((table) => table.floorPlanId === activeFloorPlanId);

  useEffect(() => {
    // Отзыв table-mode скрывает notice через projection, не подтверждая raw историю.
    if (!canViewOrder || !tableModeEnabled) return;
    if (precheckLocked) {
      pushNotification({
        id: 'waiter-order-locked',
        level: 'warning',
        scope: 'shell',
        page: 'waiter',
        title: t('waiter.lockedTitle'),
        message: t('waiter.lockedReason'),
        source: 'waiter.precheck',
      });
      return;
    }
    acknowledgeNotification('waiter-order-locked');
  }, [acknowledgeNotification, canViewOrder, tableModeEnabled, precheckLocked, pushNotification, t]);

  const filteredMenuItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => !item.sourceConnectionId && !item.quarantined && (!query || item.name.toLowerCase().includes(query)));
  }, [menuItems, searchQuery]);

  const categories = catalogFolders.filter((folder) => folder.active && filteredMenuItems.some((item) => item.folderId === folder.id)).sort((a, b) => a.sortOrder - b.sortOrder);
  const selectedCategory = categories.some((folder) => folder.id === category) ? category : '';
  const visibleMenuItems = searchQuery ? filteredMenuItems : filteredMenuItems.filter((item) => !selectedCategory || item.folderId === selectedCategory);

  const handleFloorPlanSelect = (floorPlanId: string) => {
    setActiveFloorPlanId(floorPlanId);
  };

  const handleTableSelect = (table: Table) => {
    setSelectedTableId(table.id);
    if (table.status === 'occupied') {
      setTab('order');
    } else {
      if (!canCreateOrder) return;
      setGuestCount(2);
      setNewOrderOpen(true);
    }
  };

  const handleCreateOrder = async () => {
    if (!selectedTable || !canCreateOrder || creating) return;
    setCreating(true);
    try {
      await createOrderForTable(selectedTable.id, guestCount);
      setNewOrderOpen(false);
      setTab('menu');
    } finally { setCreating(false); }
  };

  const handleMenuItemClick = async (item: MenuItem) => {
    if (!currentOrder) {
      pushWaiterNotice(t('waiter.noOrderDesc'));
      return;
    }
    if (isOrderLocked) {
      pushWaiterNotice(lockedReason, precheckLocked ? 'waiter.precheck' : 'waiter.notice');
      return;
    }
    if (!canAddLine || !canExpandOrder) {
      pushWaiterNotice(t('waiter.permissionDenied'));
      return;
    }
    if (!item.isAvailable || item.stopListBlocked) {
      const kitchen = hasEntitlement(entitlements, 'kitchen-mode');
      pushWaiterNotice(t(kitchen ? 'waiter.stopListBlocked' : 'menu.itemUnavailableMessage'), kitchen ? 'waiter.stop_list' : 'waiter.notice');
      return;
    }
    if (tableModeEnabled && item.modifierGroups?.length) {
      setSelectedItemForModifiers(item);
      return;
    }
    await addMenuItemToOrder(item, []);
  };

  const handleModifierSubmit = async (selections: SelectedModifier[]) => {
    if (!tableModeEnabled || !selectedItemForModifiers || !canExpandOrder || isOrderLocked) return;
    await addMenuItemToOrder(selectedItemForModifiers, selections);
    setSelectedItemForModifiers(null);
  };

  const openVoidDialog = (line: OrderLine) => {
    setLineForVoid(line);
    setVoidReason('');
    setVoidError('');
  };

  const submitVoidLine = async () => {
    if (voidBusy || isOrderLocked || !canVoidLine) return;
    const reason = voidReason.trim();
    if (reason.length < 4) {
      setVoidError(t('waiter.voidReasonRequired'));
      return;
    }
    if (!lineForVoid) return;
    setVoidBusy(true);
    try {
      if (!await removeOrderLine(lineForVoid.id, reason)) return;
      setLineForVoid(null);
      setVoidReason('');
      setVoidError('');
    } finally { setVoidBusy(false); }
  };

  const pushWaiterNotice = (message: string, source: 'waiter.notice' | 'waiter.precheck' | 'waiter.stop_list' = 'waiter.notice') => {
    pushNotification({
      id: source === 'waiter.notice' ? 'waiter-local-notice' : source,
      level: 'warning',
      scope: 'shell',
      page: 'waiter',
      title: t('waiter.title'),
      message,
      source,
    });
  };

  return (
    <div id="waiter-mobile-runtime" className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--pos-bg)]">
      <div className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 [@media(max-height:540px)]:min-h-12 [@media(max-height:540px)]:py-0">
        <h2 className="min-w-0 flex-1 break-words text-[15px] font-semibold text-[var(--pos-text-primary)]">{canViewOrder && currentOrder ? `${canViewTables && currentOrder.tableName || t('common.order')} #${currentOrder.shortId}` : selectedTable ? `${t('common.table')} ${selectedTable.number}` : t('waiter.noOrderTitle')}</h2>
        {canViewOrder && currentOrder && <span className="text-base font-semibold tabular-nums">{displayMoney(currentOrder.total)}</span>}
        {canViewOrder && currentOrder && <PosIconButton id="waiter-context-order-btn" label={t('menu.openOrder')} variant="ghost" onClick={() => setTab('order')} icon={<ReceiptText className="h-5 w-5" />} />}
      </div>
      {!currentOperator ? <PosEmptyState title={t('waiter.noShiftTitle')} description={t('waiter.noShiftDesc')} icon={<ShieldAlert className="h-12 w-12" />} /> : (
        <div className="flex min-h-0 min-w-0 flex-1">
          {canViewTables && <section aria-label={t('waiter.tabTables')} className={`${activeTab === 'tables' ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-1 flex-col`}>
            <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 pos-scrollbar-thin">
              {floorPlans.map((floorPlan) => <PosSelectableChip key={floorPlan.id} id={`waiter-floorPlan-${floorPlan.id}`} active={floorPlan.id === activeFloorPlanId} onClick={() => handleFloorPlanSelect(floorPlan.id)} className="shrink-0">{floorPlan.name}</PosSelectableChip>)}
            </div>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3 sm:p-4 pos-scrollbar-thin">
              <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(164px,1fr))] gap-3">
                {visibleTables.map((table) => {
                  const orders = activeOrders.filter((order) => order.tableId === table.id);
                  const precheck = orders.some((order) => order.status === 'precheck_issued');
                  const elapsed = orders.map((order) => elapsedMinutes(order.openedAtIso, now)).filter((minutes): minutes is number => minutes !== undefined);
                  const busy = table.status === 'occupied';
                  return <PosTableTile key={table.id} id={`waiter-table-${table.id}`} caption={t('common.table')} label={String(table.number)} selected={table.id === selectedTableId} disabled={!busy && !canCreateOrder} status={busy ? precheck ? 'precheck' : 'occupied' : table.status} statusLabel={t(busy ? precheck ? 'status.precheck_issued' : 'status.occupied' : table.status === 'reserved' ? 'status.reserved' : 'status.free')} amount={busy && table.activeOrderSum !== undefined ? formatMoneyMinor(table.activeOrderSum, currencySettings) : undefined} guests={table.guestsCount} guestsLabel={t('waiter.guests')} elapsed={busy && elapsed.length > 0 ? t('floor.elapsedMinutes', { minutes: Math.max(...elapsed) }) : undefined} onClick={() => handleTableSelect(table)} />;
                })}
              </div>
              {canViewOrder && <section>
                <WaiterSectionHeader icon={<ReceiptText className="h-5 w-5" />} title={t('waiter.activeOrders')} badge={String(activeOrders.length)} />
                {activeOrders.length === 0 ? <p className="p-3 text-sm text-[var(--pos-text-muted)]">{t('waiter.noActiveOrders')}</p> : activeOrders.map((order) => (
                  <PosSelectableTile key={order.id} id={`waiter-active-order-${order.id}`} active={currentOrder?.id === order.id} onClick={() => { selectActiveOrder(order.id); setTab('order'); }} className="min-h-16 border-none p-3">
                    <span className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
                      <span className="min-w-0"><span className="block text-[15px] font-semibold">{order.tableName || `${t('common.order')} #${order.shortId}`}</span><span className="text-xs text-[var(--pos-text-muted)]">{order.lines.length} {t('floor.positionsShort')} · {formatDateTime(order.openedAtIso ?? order.openedAt, locale)}</span></span>
                      <span className="text-[15px] font-semibold tabular-nums">{order.payableTotal !== undefined ? formatMoneyMinor(order.payableTotal, currencySettings) : '—'}</span>
                    </span>
                  </PosSelectableTile>
                ))}
              </section>}
            </div>
          </section>}
          {canViewMenu && <section aria-label={t('waiter.tabMenu')} className={`${activeTab === 'menu' ? 'flex' : activeTab === 'order' ? 'hidden lg:flex' : 'hidden'} min-h-0 min-w-0 flex-1 flex-col`}>
            {/* Низкий viewport прокручивает поиск, блюда и дублирующий CTA вместе. */}
            <div className="flex min-h-0 flex-1 flex-col [@media(max-height:540px)]:block [@media(max-height:540px)]:overflow-y-auto pos-scrollbar-thin">
              <div className="shrink-0 space-y-2 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3">
                <PosSearchInput id="waiter-menu-search" value={searchQuery} onChange={setSearchQuery} placeholder={t('waiter.searchMenu')} clearLabel={t('common.clearSearch')} />
                {!searchQuery && categories.length > 0 && <div className="flex gap-2 overflow-x-auto pos-scrollbar-thin" role="tablist" aria-label={t('menu.categories')}>
                  <PosSelectableChip active={!selectedCategory} onClick={() => setCategory('')}>{t('common.all')}</PosSelectableChip>
                  {categories.map((folder) => <PosSelectableChip key={folder.id} active={selectedCategory === folder.id} onClick={() => setCategory(folder.id)} className="shrink-0">{folder.name}</PosSelectableChip>)}
                </div>}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 pos-scrollbar-thin [@media(max-height:540px)]:flex-none [@media(max-height:540px)]:overflow-visible">
                {visibleMenuItems.length === 0 ? <PosEmptyState title={t('waiter.noMenuItems')} description={t('menu.noItemsDesc')} /> : <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(156px,1fr))] gap-3">
                  {visibleMenuItems.map((item) => {
                    const disabled = !currentOrder || isOrderLocked || !canAddLine || !canExpandOrder || !item.isAvailable || item.stopListBlocked;
                    const inOrder = canViewOrder ? currentOrder?.lines.filter((line) => line.itemId === item.id).reduce((sum, line) => sum + line.quantity, 0) ?? 0 : 0;
                    return <PosSelectableTile key={item.id} id={`waiter-menu-item-${item.id}`} disabled={disabled} onClick={() => void handleMenuItemClick(item)} className="min-h-[112px] p-3">
                      <span className="flex h-full w-full flex-col justify-between gap-3 text-left">
                        <span className="min-w-0 break-words line-clamp-2 text-[15px] font-semibold leading-snug">{item.name}</span>
                        <span className="flex flex-wrap items-center justify-between gap-1"><span className="text-[15px] font-semibold tabular-nums">{formatMoneyMinor(item.price, currencySettings)}</span><span className="flex items-center gap-1">{inOrder > 0 && <PosInlineStatusBadge variant="info">{inOrder}</PosInlineStatusBadge>}{tableModeEnabled && item.modifierGroups?.length ? <SlidersHorizontal aria-label={t('menu.modifierShort')} className="h-4 w-4" /> : null}{item.stopListBlocked && <PosInlineStatusBadge variant="danger">{t(hasEntitlement(entitlements, 'kitchen-mode') ? 'menu.stopListBlocked' : 'menu.itemUnavailable')}</PosInlineStatusBadge>}</span></span>
                      </span>
                    </PosSelectableTile>;
                  })}
                </div>}
              </div>
              {canViewOrder && currentOrder && <div className="shrink-0 p-3 lg:hidden"><PosButton id="waiter-open-order-btn" fullWidth variant="primary" onClick={() => setTab('order')} icon={<ReceiptText className="h-5 w-5" />}><span className="min-w-0 flex-1 text-left">{t('menu.openOrder')} · {currentOrder.lines.length}</span><span className="tabular-nums">{displayMoney(currentOrder.total)}</span><ChevronRight className="h-5 w-5" /></PosButton></div>}
            </div>
          </section>}
          {canViewOrder && <aside aria-label={t('waiter.tabOrder')} className={`${activeTab === 'order' ? 'flex' : activeTab === 'menu' ? 'hidden lg:flex' : 'hidden'} ${POS_SIDE_PANEL_WIDTH} min-h-0 min-w-0 flex-col border-l border-[var(--pos-border)] bg-[var(--pos-surface)] shrink-0`}>
            {/* Контекст заказа уже есть над панелью: на низком экране освобождаем место для прокрутки строк. */}
            <div className="shrink-0 [@media(max-height:540px)]:hidden"><WaiterSectionHeader icon={<ReceiptText className="h-5 w-5" />} title={t('menu.currentOrder')} badge={currentOrder ? String(currentOrder.lines.length) : undefined} /></div>
            {!currentOrder ? <PosEmptyState title={t('waiter.noOrderTitle')} description={t('waiter.noOrderDesc')} icon={<ReceiptText className="h-12 w-12" />} /> : <>
              <div className="min-h-0 flex-1 overflow-y-auto pos-scrollbar-thin">
                {currentOrder.lines.length === 0 ? <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t('waiter.orderEmpty')}</p> : currentOrder.lines.map((line) => <WaiterOrderLine key={line.id} line={line} tableModeEnabled={tableModeEnabled} lockedReason={lockedReason} pricingReady={currentOrderPricingReady} locked={isOrderLocked} canChangeQuantity={canChangeQuantity} canVoidLine={canVoidLine} maxQuantity={canExpandOrder ? undefined : line.quantity} currencySettings={currencySettings} onQuantityChange={(value) => changeLineQuantity(line.id, value)} onVoid={() => openVoidDialog(line)} />)}
                <div className="space-y-2 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-3">
                  <TotalRow label={t('common.subtotal')} value={displayMoney(currentOrder.subtotal)} />
                  <TotalRow label={t('common.tax')} value={displayMoney(currentOrder.tax)} />
                  <TotalRow label={t('pricing.surcharge')} value={displayMoney(currentOrder.surcharge)} />
                  <TotalRow label={t('common.discount')} value={displayMoney(-currentOrder.discount)} />
                  {currentOrder.discounts?.map((discount) => <div key={discount.id} className="flex justify-between gap-2 text-xs text-[var(--pos-status-success)]"><span className="min-w-0 break-words">{discount.amountKind === 'percentage' ? t('pricing.percentValue', { value: discount.valueBasisPoints / 100 }) : t('pricing.fixedValue')} · {discount.reason || t('pricing.noReason')}</span><span className="shrink-0 tabular-nums">{displayMoney(-discount.amountMinor)}</span></div>)}
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--pos-border)] pt-2"><span className="text-sm">{t('common.total')}</span><span className="text-2xl font-semibold tabular-nums">{displayMoney(currentOrder.total)}</span></div>
                </div>
                <div className="space-y-2 border-t border-[var(--pos-border)] p-3">
                  <div className="flex flex-wrap gap-2">{canViewMenu && <PosButton size="sm" variant="secondary" onClick={() => setTab('menu')} className="lg:hidden" icon={<Plus className="h-4 w-4" />}>{t('waiter.tabMenu')}</PosButton>}{canOpenGuests && <PosButton id="waiter-order-guests-btn" size="sm" variant="secondary" onClick={() => setGuestsOpen(true)}>{t('guestTransfer.title')}</PosButton>}</div>
                  {isOrderLocked && <p className="flex gap-2 text-xs text-[var(--pos-status-warning)]"><Lock className="h-4 w-4 shrink-0" />{lockedReason}</p>}
                </div>
              </div>
              {/* На низком экране детали прокручиваются, основной action остаётся над вкладками. */}
              {tableModeEnabled && <div className="shrink-0 border-t border-[var(--pos-border)] p-3 [@media(max-height:540px)]:p-2">
                {currentOrder.status === 'precheck_issued' ? <PosButton id="waiter-reprint-precheck-btn" fullWidth variant="secondary" size="lg" onClick={reprintPrecheck} disabled={!canReprintPrecheck} icon={<RotateCcw className="h-5 w-5" />}>{t('waiter.reprintPrecheck')}</PosButton> : <PosButton id="waiter-issue-precheck-btn" fullWidth variant="primary" size="lg" onClick={issuePrecheck} disabled={currentOrder.lines.length === 0 || !canIssuePrecheck || isGuestSettlement} icon={<Printer className="h-5 w-5" />}>{t('waiter.issuePrecheck')}</PosButton>}
              </div>}
            </>}
          </aside>}
        </div>
      )}
      {allowedTabs.length > 0 && <nav className="flex shrink-0 gap-2 border-t border-[var(--pos-border)] bg-[var(--pos-surface)] p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]" aria-label={t('waiter.tabsLabel')}>
        {allowedTabs.map((value) => <PosButton key={value} id={`waiter-tab-${value}`} variant={activeTab === value ? 'primary' : 'secondary'} size="sm" className={`min-w-0 flex-1 ${value === 'order' && canViewMenu ? 'lg:hidden' : ''}`} aria-current={activeTab === value ? 'page' : undefined} onClick={() => setTab(value)}>{t(value === 'tables' ? 'waiter.tabTables' : value === 'menu' ? 'waiter.tabMenu' : 'waiter.tabOrder')}</PosButton>)}
      </nav>}
      <PosDialog isOpen={canViewTables && newOrderOpen} busy={creating} presentation="sheet" onClose={() => { if (!creating) setNewOrderOpen(false); }} title={t('waiter.newOrder')} footer={<><PosButton variant="secondary" size="sm" disabled={creating} onClick={() => setNewOrderOpen(false)}>{t('common.cancel')}</PosButton><PosButton id="waiter-create-order-btn" variant="primary" onClick={handleCreateOrder} disabled={!selectedTable || selectedTable.status === 'occupied' || !canCreateOrder || creating} icon={<Plus className="h-5 w-5" />}>{t('waiter.createOrder')}</PosButton></>}>
        <div className="space-y-4"><p className="text-base font-semibold">{selectedTable ? `${t('common.table')} ${selectedTable.number}` : t('common.none')}</p><div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm">{t('waiter.guests')}</span><PosQuantityStepper id="waiter-guests" value={guestCount} min={1} max={12} onChange={setGuestCount} decreaseLabel={t('common.decreaseQuantity')} increaseLabel={t('common.increaseQuantity')} disabled={creating} /></div></div>
      </PosDialog>
      {canViewOrder && canOpenGuests && <OrderGuestsDialog isOpen={guestsOpen} onClose={() => setGuestsOpen(false)} currencySettings={currencySettings} />}

      <ModifierSelectionDialog
        isOpen={tableModeEnabled && canViewMenu && Boolean(selectedItemForModifiers)}
        onClose={() => setSelectedItemForModifiers(null)}
        item={selectedItemForModifiers}
        currencySettings={currencySettings}
        onSubmit={handleModifierSubmit}
      />

      <PosDialog
        isOpen={canViewOrder && Boolean(lineForVoid)}
        busy={voidBusy}
        onClose={() => setLineForVoid(null)}
        title={t('waiter.voidTitle')}
        footer={
          <>
            <PosButton variant="secondary" size="sm" disabled={voidBusy} onClick={() => setLineForVoid(null)}>
              {t('common.cancel')}
            </PosButton>
            <PosButton id="waiter-confirm-void-btn" variant="danger" size="lg" disabled={voidBusy} onClick={submitVoidLine} icon={<Trash2 className="h-4 w-4" />}>
              {t('waiter.lineVoid')}
            </PosButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="font-sans text-sm text-[var(--pos-text-secondary)]">{t('waiter.voidDesc')}</p>
          <label className="block space-y-2">
            <span className="tabular-nums text-xs font-bold  text-[var(--pos-text-secondary)]">{t('common.reason')}</span>
            <PosTouchInput
              id="waiter-void-reason-input"
              keyboardKind="text"
              label={t('common.reason')}
              className="h-12 w-full border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans text-sm text-[var(--pos-text-primary)] outline-none focus:border-[var(--pos-border-strong)]"
              value={voidReason}
              disabled={voidBusy}
              onChange={(next) => {
                setVoidReason(next);
                setVoidError('');
              }}
              placeholder={t('waiter.voidReasonPlaceholder')}
            />
          </label>
          {voidError && <div className="font-sans text-xs font-semibold text-[var(--pos-status-danger)]">{voidError}</div>}
        </div>
      </PosDialog>
    </div>
  );
};

function WaiterSectionHeader({ icon, title, badge }: { icon: React.ReactNode; title: string; badge?: string }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 border-b border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-[var(--pos-text-secondary)]">{icon}</span>
        <h3 className="truncate tabular-nums text-xs font-semibold   text-[var(--pos-text-primary)]">
          {title}
        </h3>
      </div>
      {badge ? <PosInlineStatusBadge variant="neutral">{badge}</PosInlineStatusBadge> : null}
    </div>
  );
}

function WaiterOrderLine({
  tableModeEnabled,
  lockedReason,
  line,
  pricingReady,
  locked,
  canChangeQuantity,
  canVoidLine,
  maxQuantity,
  currencySettings,
  onQuantityChange,
  onVoid,
}: {
  tableModeEnabled: boolean;
  lockedReason: string;
  line: OrderLine;
  pricingReady: boolean;
  locked: boolean;
  canChangeQuantity: boolean;
  canVoidLine: boolean;
  maxQuantity?: number;
  currencySettings: CurrencySettings;
  onQuantityChange: (value: number) => void;
  onVoid: () => void;
}) {
  const { t } = useI18n();
  const controlsDisabled = locked || !canChangeQuantity;
  return (
    <div id={`waiter-order-line-${line.id}`} className="space-y-3 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="break-words text-[15px] font-semibold text-[var(--pos-text-primary)]">{line.name}</div>
          <div className="mt-0.5 tabular-nums text-xs text-[var(--pos-text-muted)]">
            {formatMoneyMinor(line.price, currencySettings)} × {line.quantity}
          </div>
          {tableModeEnabled && line.selectedModifiers.length > 0 ? (
            <div className="mt-1 space-y-0.5 border-l border-[var(--pos-border)] pl-2">
              {line.selectedModifiers.map((modifier) => (
                <div key={`${modifier.groupId}-${modifier.optionId}`} className="tabular-nums text-xs text-[var(--pos-text-muted)]">
                  + {modifier.optionName} · {formatMoneyMinor(modifier.price, currencySettings)}
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="shrink-0 text-right tabular-nums text-xs font-semibold text-[var(--pos-text-primary)]">
          {pricingReady ? formatMoneyMinor(line.totalPrice, currencySettings) : '—'}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <PosQuantityStepper
          id={`waiter-line-qty-${line.id}`}
          value={line.quantity}
          max={maxQuantity}
          onChange={onQuantityChange}
          decreaseLabel={t('common.decreaseQuantity')}
          increaseLabel={t('common.increaseQuantity')}
          disabled={controlsDisabled}
        />
        <PosButton
          id={`waiter-void-line-${line.id}`}
          variant="ghost"
          size="sm"
          onClick={onVoid}
          disabled={locked || !canVoidLine}
          icon={<Trash2 className="h-4 w-4" />}
        >
          {t('waiter.lineVoid')}
        </PosButton>
      </div>
      {locked ? (
        <div className="flex items-center gap-2 tabular-nums text-xs font-bold  text-[var(--pos-status-warning)]">
          <Lock className="h-3.5 w-3.5" />
          {lockedReason}
        </div>
      ) : null}
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between tabular-nums text-xs text-[var(--pos-text-muted)]">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
