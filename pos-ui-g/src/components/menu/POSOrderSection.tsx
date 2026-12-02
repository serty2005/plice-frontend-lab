import { POSOrderRail } from './POSOrderRail';
import { POSMenuCatalog } from './POSMenuCatalog';
import { POSOrderActions } from './POSOrderActions';
import { useOrderModifierEditor } from './useOrderModifierEditor';
import { useOrderDiscountRemoval, useOrderPricingPolicyEditor } from './useOrderPricingDialogs';
import { orderDisplayTitle, POSOpenOrdersDialog, POSOrderBasketButton, POSOrderDirectNavigation, POSOrderLayoutHeader, POSOrderTools } from './POSOrderNavigation';
import { displayOrderMoney, orderAccessPresentation, orderCommercialPresentation, orderLinePresentation, pricingPolicyAvailable } from './orderPresentation';
import { chooseOrderMenuItem } from './orderMenuActions';
import { useOrderLineActions } from './useOrderLineActions';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { useCash } from '../../features/cash/useCash';
import { useCheckout } from '../../features/checkout/useCheckout';
import { useOrder } from '../../features/order/useOrder';
import { usePayment } from '../../features/payment/usePayment';
import { usePOSNavigation } from '../../features/platform/usePOSNavigation';
import { usePricing } from '../../features/pricing/usePricing';
import { useReference } from '../../features/reference/useReference';
import { useCatalog } from '../../features/catalog/useCatalog';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import {
  PosButton,
  PosEmptyState,
  PosDialog,
  PosIconButton,
  PosSelectableTile,
  PosTouchInput
} from '../../shared/ui';
import {
  ModifierSelectionDialog
} from '../../shared/dialogs/ModifierSelectionDialog';
import {
  PaymentDialog
} from '../../shared/dialogs/PaymentDialog';
import { OrderGuestsDialog } from './OrderGuestsDialog';
import {
  ActionsDialog
} from '../../shared/dialogs/ActionsDialog';
import {
  PrecheckCancelDialog
} from '../../shared/dialogs/PrecheckCancelDialog';
import {
  DeleteOrderDialog
} from '../../shared/dialogs/DeleteOrderDialog';
import {
  MenuRefreshDialog
} from '../../shared/dialogs/MenuRefreshDialog';
import {
  Trash2,
} from 'lucide-react';
import { MenuItem, Order, OrderLine, PricingPolicy } from '../../types';

/** Кассовая витрина исключает меню источников и системные K; сервер повторяет gate при продаже. */
export function cashMenuItems(items: MenuItem[]): MenuItem[] {
  return items.filter((item) => !item.sourceConnectionId && !item.quarantined);
}

/**
 * Продажа: меню и заказ. `layout` включает компоновку «Кассы» управляющего по макету v3
 * (design the original product change §2.7): «Открытые заказы» и «Без стола» над меню вместо переключателя
 * «Заказ N из M»; остальные действия заказа те же.
 */
export const POSOrderSection: React.FC<{ onBack?: () => void; operationNotice?: React.ReactNode; layout?: boolean }> = ({ onBack, operationNotice, layout = false }) => {
  const {
    currentOrder,
    orderMenuItems,
    compositionBlocked,
    lineDetailsEditable,
    addMenuItemToOrder,
    editOrderLineModifiers,
    changeLineQuantity,
    removeOrderLine,
    updateCommentAndCourse,
    deleteOrder,
    dryRunMenuRefresh,
    applyMenuRefresh,
    allowLiveMenuRefresh,
    tableModeEnabled,
    createCounterOrder,
    selectActiveOrder,
    maxOpenOrders,
    activeOrders,
  } = useOrder();
  const { issuePrecheck, cancelPrecheck, paymentDrafts, paymentRecovery, paymentRecoveryBusy, recoverPayment, payOrderSplit, reprintPrecheck, savePaymentDrafts } = useCheckout();
  const { cashSession } = useCash();
  const { paymentMethods } = usePayment();
  const { currentOperator, entitlements } = useAuth();
  const { setCurrentSection } = usePOSNavigation();
  const { pricingPolicies, applyPricingPolicy, removePricingDiscount, currentOrderPricingReady } = usePricing();
  const { currencySettings } = useReference();
  const { menuItems, catalogFolders } = useCatalog();
  const { pushNotification } = useInfoCenter();
  const { t } = useI18n();
  const displayMoney = (amount: number) => displayOrderMoney(amount, currentOrderPricingReady, currencySettings);
  const { isGuestSettlement, canExpandOrder } = orderCommercialPresentation(currentOrder, compositionBlocked);
  const { requiresVoidReasonForLines, lineLocked, discountRemovalDisabled } = orderLinePresentation(currentOrder, compositionBlocked, isGuestSettlement);

  const [isOrderSheetOpen, setOrderSheetOpen] = useState(false);
  const [isOpenOrdersOpen, setOpenOrdersOpen] = useState(false);

  // Submodals triggers
  const { selectedItemForMod, setSelectedItemForMod, isModModalOpen, setModModalOpen, handleModifiersSubmit } = useOrderModifierEditor({ tableModeEnabled, canExpandOrder, addMenuItemToOrder });

  const [isPaymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);
  const [isOrderGuestsOpen, setOrderGuestsOpen] = useState<boolean>(false);
  const { clickedLineForActions, isActionsModalOpen, setActionsModalOpen, selectedActionMenuItem, openLineActions, handleLineClick, onUpdateLine, onDeleteLine } = useOrderLineActions({ tableModeEnabled, lineDetailsEditable, updateCommentAndCourse, editOrderLineModifiers, removeOrderLine, isGuestSettlement, menuItems });

  const [isPrecheckCancelOpen, setPrecheckCancelOpen] = useState<boolean>(false);
  const [isDeleteOrderOpen, setDeleteOrderOpen] = useState<boolean>(false);
  const [isMenuRefreshOpen, setMenuRefreshOpen] = useState<boolean>(false);
  const [isTotalsBreakdownOpen, setTotalsBreakdownOpen] = useState<boolean>(false);

  const { operatorPermissions, canIssuePrecheck, canRequestPrecheckCancel, canDeleteOrder, canRefreshMenu, canCapturePayment, kitchenModeEnabled, canOpenGuests, canOpenDirectory, canApplyDiscount, canRemoveDiscount, canApplySurcharge } = orderAccessPresentation(currentOperator, entitlements, allowLiveMenuRefresh, canExpandOrder);
  useEffect(() => { if (!canOpenGuests) setOrderGuestsOpen(false); }, [canOpenGuests]);
  useEffect(() => { if (!tableModeEnabled) { setModModalOpen(false); setSelectedItemForMod(null); setPrecheckCancelOpen(false); } }, [tableModeEnabled]);
  const availablePricingPolicies = pricingPolicies.filter(policy => pricingPolicyAvailable(policy, operatorPermissions, canApplyDiscount, canApplySurcharge));
  const orderLines = currentOrder?.lines ?? [];
  const { isPricingModalOpen, setPricingModalOpen, isPricingPending, selectedPricingPolicyId, setSelectedPricingPolicyId, pricingReason, setPricingReason, pricingLineId, setPricingLineId, selectedPricingPolicy, openPricingDialog, submitPricingPolicy } = useOrderPricingPolicyEditor({ policies: availablePricingPolicies, lines: orderLines, applyPricingPolicy });
  const { discountRemovalId, setDiscountRemovalId, isDiscountRemovalPending, submitDiscountRemoval, closeDiscountRemoval } = useOrderDiscountRemoval(removePricingDiscount);

  const handleItemTileClick = (item: MenuItem) => {
    chooseOrderMenuItem(item, { canExpandOrder, tableModeEnabled, kitchenModeEnabled, addMenuItemToOrder, pushNotification, t,
      showModifiers: target => { setSelectedItemForMod(target); setModModalOpen(true); },
    });
  };
  const activeOrderCount = activeOrders.length;
  const orderTitle = orderDisplayTitle(currentOrder, tableModeEnabled, t);
  const canCreateDirectOrder = activeOrderCount < maxOpenOrders;
  const navigation = { layout, tableModeEnabled, onBack, orders: activeOrders, selectedOrder: currentOrder, canCreate: canCreateDirectOrder, onCreate: createCounterOrder, onSelect: selectActiveOrder };

  const orderContent = (
        <POSOrderRail
          order={currentOrder} activeOrders={activeOrders} title={orderTitle} notice={operationNotice}
          canOpenGuests={canOpenGuests} tableModeEnabled={tableModeEnabled}
          lineLocked={lineLocked}
          menuItems={menuItems} onSelectOrder={selectActiveOrder} onTotals={() => setTotalsBreakdownOpen(true)}
          linePresentation={{
            currencySettings, canExpandOrder, canRemoveDiscount, pricingReady: currentOrderPricingReady,
            requiresVoidReason: requiresVoidReasonForLines, displayMoney, onLineClick: handleLineClick,
            onRequestVoid: openLineActions,
            onChangeQuantity: changeLineQuantity, onRemoveDiscount: setDiscountRemovalId,
          }}
        >
          {/* Основное действие остаётся видимым; дополнительные операции раскрываются явно. */}
          {currentOrder && (
            <POSOrderActions
              order={currentOrder}
              tableModeEnabled={tableModeEnabled}
              compositionBlocked={compositionBlocked}
              isGuestSettlement={isGuestSettlement}
              canExpandOrder={canExpandOrder}
              canOpenGuests={canOpenGuests}
              canDeleteOrder={canDeleteOrder}
              canRefreshMenu={canRefreshMenu}
              canRequestPrecheckCancel={canRequestPrecheckCancel}
              canCapturePayment={canCapturePayment}
              canIssuePrecheck={canIssuePrecheck}
              pricingPolicyCount={availablePricingPolicies.length}
              displayMoney={displayMoney}
              onOpenLine={openLineActions}
              onOpenPricing={openPricingDialog}
              onRefreshMenu={() => setMenuRefreshOpen(true)}
              onCancelPrecheck={() => setPrecheckCancelOpen(true)}
              onDeleteOrder={() => setDeleteOrderOpen(true)}
              onOpenGuests={() => setOrderGuestsOpen(true)}
              onIssuePrecheck={issuePrecheck}
              onPayment={() => setPaymentModalOpen(true)}
            />
          )}

        </POSOrderRail>
  );

  return (
    <div className="flex flex-1 flex-col lg:flex-row min-h-0 min-w-0 select-none bg-[var(--pos-bg)]">

      {/* 3/4 Left Hand Main Menu Content Workspace */}
      <POSMenuCatalog
        items={orderMenuItems ?? cashMenuItems(menuItems)}
        folders={catalogFolders}
        hasOrder={Boolean(currentOrder)}
        tableModeEnabled={tableModeEnabled}
        kitchenModeEnabled={kitchenModeEnabled}
        canExpandOrder={canExpandOrder}
        canCreateOrder={canCreateDirectOrder}
        currencySettings={currencySettings}
        onCreateOrder={createCounterOrder}
        onOpenFloor={() => setCurrentSection('floor')}
        onItemClick={handleItemTileClick}
        header={<POSOrderLayoutHeader {...navigation} onOpenOrders={() => setOpenOrdersOpen(true)} />}
        tools={<POSOrderTools onBack={onBack} hasPaymentRecovery={Boolean(paymentRecovery)} paymentRecoveryBusy={paymentRecoveryBusy} canOpenDirectory={canOpenDirectory} onPayment={() => setPaymentModalOpen(true)} onGuests={() => setOrderGuestsOpen(true)} />}
        navigation={<POSOrderDirectNavigation {...navigation} />}
      />

      <POSOrderBasketButton order={currentOrder} displayMoney={displayMoney} onOpen={() => setOrderSheetOpen(true)} />
      <PosDialog isOpen={isOrderSheetOpen} onClose={() => setOrderSheetOpen(false)} title={orderTitle} closeLabel={t('menu.backToMenu')} inlineAt="lg" presentation="fullscreen" size="wide" bodyClassName="p-0 flex min-h-0 flex-col">
        {orderContent}
      </PosDialog>
      <POSOpenOrdersDialog {...navigation} isOpen={isOpenOrdersOpen} onClose={() => setOpenOrdersOpen(false)} currencySettings={currencySettings} />

      {/* Sub Modals components declarations */}
      <ModifierSelectionDialog
        isOpen={isModModalOpen}
        onClose={() => {
          setModModalOpen(false);
          setSelectedItemForMod(null);
        }}
        item={selectedItemForMod}
        currencySettings={currencySettings}
        initialSelections={[]}
        mode="add"
        onSubmit={handleModifiersSubmit}
      />

      <PricingPolicyDialog
        isOpen={isPricingModalOpen}
        isPending={isPricingPending}
        onClose={() => setPricingModalOpen(false)}
        policies={availablePricingPolicies}
        selectedPolicyId={selectedPricingPolicyId}
        selectedPolicy={selectedPricingPolicy}
        onPolicyChange={setSelectedPricingPolicyId}
        lines={orderLines}
        selectedLineId={pricingLineId}
        onLineChange={setPricingLineId}
        reason={pricingReason}
        onReasonChange={setPricingReason}
        onSubmit={submitPricingPolicy}
        currencySettings={currencySettings}
      />

      <PaymentDialog
        isOpen={isPaymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        cashSession={cashSession}
        currencySettings={currencySettings}
        currentOrder={currentOrder}
        paymentDrafts={paymentDrafts}
        paymentRecovery={paymentRecovery}
        paymentRecoveryBusy={paymentRecoveryBusy}
        recoverPayment={recoverPayment}
        paymentMethods={paymentMethods}
        payOrderSplit={payOrderSplit}
        savePaymentDrafts={savePaymentDrafts}
      />
      {canOpenGuests && <OrderGuestsDialog
        isOpen={isOrderGuestsOpen}
        onClose={() => setOrderGuestsOpen(false)}
        currencySettings={currencySettings}
      />}

      <TotalsBreakdownDialog
        isOpen={isTotalsBreakdownOpen}
        onClose={() => setTotalsBreakdownOpen(false)}
        order={currentOrder}
        currencySettings={currencySettings}
        pricingReady={currentOrderPricingReady}
        canRemoveDiscount={canRemoveDiscount}
        discountRemovalDisabled={discountRemovalDisabled}
        onRequestDiscountRemoval={setDiscountRemovalId}
      />

      <DiscountRemovalDialog
        isOpen={Boolean(discountRemovalId)}
        isPending={isDiscountRemovalPending}
        onClose={closeDiscountRemoval}
        onConfirm={submitDiscountRemoval}
      />

      <ActionsDialog
        isOpen={isActionsModalOpen}
        onClose={() => setActionsModalOpen(false)}
        detailsEditable={lineDetailsEditable}
        modifiersEnabled={tableModeEnabled}
        line={clickedLineForActions}
        menuItem={selectedActionMenuItem}
        currencySettings={currencySettings}
        onUpdateLine={onUpdateLine}
        requiresVoidReason={requiresVoidReasonForLines}
        onDeleteLine={onDeleteLine}
      />

      <PrecheckCancelDialog
        isOpen={tableModeEnabled && isPrecheckCancelOpen}
        onClose={() => setPrecheckCancelOpen(false)}
        onConfirm={cancelPrecheck}
      />

      <DeleteOrderDialog
        isOpen={isDeleteOrderOpen}
        onClose={() => setDeleteOrderOpen(false)}
        onConfirm={deleteOrder}
      />

      <MenuRefreshDialog
        isOpen={isMenuRefreshOpen}
        onClose={() => setMenuRefreshOpen(false)}
        onDryRun={dryRunMenuRefresh}
        onApply={applyMenuRefresh}
        currencySettings={currencySettings}
      />

    </div>
  );
};

export function TotalsBreakdownDialog({
  isOpen,
  onClose,
  order,
  currencySettings,
  pricingReady,
  canRemoveDiscount,
  discountRemovalDisabled,
  onRequestDiscountRemoval,
}: {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  currencySettings: CurrencySettings;
  pricingReady: boolean;
  canRemoveDiscount: boolean;
  discountRemovalDisabled: boolean;
  onRequestDiscountRemoval: (discountId: string) => void;
}) {
  const { t } = useI18n();
  const displayMoney = (amount: number) => pricingReady ? formatMoneyMinor(amount, currencySettings) : '—';
  return (
    <PosDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('menu.totalsDetails')}
      footer={
        <PosButton variant="primary" size="sm" onClick={onClose}>
          {t('common.close')}
        </PosButton>
      }
    >
      {order && (
        <div className="space-y-2">
          <div className="flex justify-between border-b border-[var(--pos-border)] py-2 tabular-nums text-sm">
            <span className="text-[var(--pos-text-muted)]">{t('common.subtotal')}</span>
            <span className="font-bold text-[var(--pos-text-primary)]">{displayMoney(order.subtotal)}</span>
          </div>
          <div className="border-b border-[var(--pos-border)] py-2">
            <div className="flex justify-between tabular-nums text-sm">
              <span className="text-[var(--pos-text-muted)]">{t('common.discount')}</span>
              <span className="font-bold text-[var(--pos-text-primary)]">{pricingReady && order.discount > 0 ? '-' : ''}{displayMoney(order.discount)}</span>
            </div>
            {order.discounts && order.discounts.length > 0 ? (
              <div className="mt-1.5 space-y-1 pl-2 border-l border-[var(--pos-border-strong)]">
                {order.discounts.map((discount) => (
                  <div key={discount.id} className="flex items-center justify-between gap-2 tabular-nums text-[11px] text-[var(--pos-status-success)]">
                    <span className="min-w-0 flex-1 truncate">
                      {discount.amountKind === 'percentage'
                        ? t('pricing.percentValue', { value: discount.valueBasisPoints / 100 })
                        : t('pricing.fixedValue')}
                      {' · '}
                      {discount.reason || t('pricing.noReason')}
                    </span>
                    <span className="shrink-0">{pricingReady ? '-' : ''}{displayMoney(discount.amountMinor)}</span>
                    {canRemoveDiscount && (
                      <PosIconButton
                        id={`remove-order-discount-${discount.id}`}
                        label={t('pricing.removeDiscount')}
                        icon={<Trash2 className="h-3 w-3" />}
                        variant="ghost"
                        size="sm"
                        className="min-h-12 min-w-12 shrink-0"
                        disabled={discountRemovalDisabled}
                        onClick={() => onRequestDiscountRemoval(discount.id)}
                      />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <span className="mt-1 block tabular-nums text-[11px] text-[var(--pos-text-muted)]">{t('pricing.noDiscountApplied')}</span>
            )}
          </div>
          <div className="border-b border-[var(--pos-border)] py-2">
            <div className="flex justify-between tabular-nums text-sm">
              <span className="text-[var(--pos-text-muted)]">{t('pricing.surcharge')}</span>
              <span className="font-bold text-[var(--pos-text-primary)]">{displayMoney(order.surcharge)}</span>
            </div>
            {order.surcharges && order.surcharges.length > 0 ? (
              <div className="mt-1.5 space-y-1 pl-2 border-l border-[var(--pos-border-strong)]">
                {order.surcharges.map((surcharge) => (
                  <div key={surcharge.id} className="flex justify-between gap-2 tabular-nums text-[11px] text-[var(--pos-text-secondary)]">
                    <span className="truncate">
                      {surcharge.amountKind === 'percentage'
                        ? t('pricing.percentValue', { value: surcharge.valueBasisPoints / 100 })
                        : t('pricing.fixedValue')}
                      {' · '}
                      {surcharge.reason || t('pricing.noReason')}
                    </span>
                    <span className="shrink-0">{displayMoney(surcharge.amountMinor)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="mt-1 block tabular-nums text-[11px] text-[var(--pos-text-muted)]">{t('pricing.noSurchargeApplied')}</span>
            )}
          </div>
          <div className="flex justify-between border-b border-[var(--pos-border)] py-2 tabular-nums text-sm">
            <span className="text-[var(--pos-text-muted)]">{t('common.tax')}</span>
            <span className="font-bold text-[var(--pos-text-primary)]">{displayMoney(order.tax)}</span>
          </div>
          {order.extracted ? (
            <div id="order-extracted-breakdown" className="border-b border-[var(--pos-border)] py-2">
              <span className="block text-[11px] font-bold   text-[var(--pos-text-muted)]">{t('pricing.extracted.title')}</span>
              <p className="mt-0.5 text-[11px] text-[var(--pos-text-muted)]">{t('pricing.extracted.hint')}</p>
              <div className="mt-1.5 space-y-1 pl-2 border-l border-[var(--pos-border-strong)] tabular-nums text-[11px] text-[var(--pos-text-secondary)]">
                {order.extracted.providerCommission > 0 ? (
                  <div className="flex justify-between gap-2">
                    <span>{t('pricing.extracted.providerCommission')}</span>
                    <span className="shrink-0">{displayMoney(order.extracted.providerCommission)}</span>
                  </div>
                ) : null}
                {order.extracted.includedFee > 0 ? (
                  <div className="flex justify-between gap-2">
                    <span>{t('pricing.extracted.includedFee')}</span>
                    <span className="shrink-0">{displayMoney(order.extracted.includedFee)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between gap-2 font-bold">
                  <span>{t('pricing.extracted.netAfterExtraction')}</span>
                  <span className="shrink-0">{displayMoney(order.extracted.netAfterExtraction)}</span>
                </div>
              </div>
            </div>
          ) : null}
          <div className="flex justify-between pt-3 tabular-nums text-base font-semibold ">
            <span className="text-[var(--pos-text-primary)]">{t('common.total')}</span>
            <span className="text-[var(--pos-status-success)]">{displayMoney(order.total)}</span>
          </div>
        </div>
      )}
    </PosDialog>
  );
}

function DiscountRemovalDialog({
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useI18n();
  return (
    <PosDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('pricing.removeDiscountTitle')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            {t('common.cancel')}
          </PosButton>
          <PosButton
            id="discount-remove-confirm-btn"
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={onConfirm}
            disabled={isPending}
          >
            {t('pricing.removeDiscountConfirm')}
          </PosButton>
        </>
      }
    >
      <p className="text-sm leading-6 text-[var(--pos-text-secondary)]">
        {t('pricing.removeDiscountDescription')}
      </p>
    </PosDialog>
  );
}

function PricingPolicyDialog({
  isOpen,
  isPending,
  onClose,
  policies,
  selectedPolicyId,
  selectedPolicy,
  onPolicyChange,
  lines,
  selectedLineId,
  onLineChange,
  reason,
  onReasonChange,
  onSubmit,
  currencySettings,
}: {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  policies: PricingPolicy[];
  selectedPolicyId: string;
  selectedPolicy?: PricingPolicy;
  onPolicyChange: (value: string) => void;
  lines: OrderLine[];
  selectedLineId: string;
  onLineChange: (value: string) => void;
  reason: string;
  onReasonChange: (value: string) => void;
  onSubmit: () => void;
  currencySettings: CurrencySettings;
}) {
  const { t } = useI18n();
  return (
    <PosDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('pricing.title')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            {t('common.cancel')}
          </PosButton>
          <PosButton variant="primary" size="sm" onClick={onSubmit} disabled={isPending || !selectedPolicyId || (selectedPolicy?.scope === 'line' && !selectedLineId)}>
            {t('pricing.apply')}
          </PosButton>
        </>
      }
    >
      {policies.length === 0 ? (
        <PosEmptyState title={t('pricing.noPolicies')} description={t('pricing.noPoliciesDesc')} />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-2">
            {policies.map((policy) => {
              const active = policy.id === selectedPolicyId;
              return (
                <PosSelectableTile
                  key={policy.id}
                  type="button"
                  disabled={isPending}
                  onClick={() => onPolicyChange(policy.id)}
                  active={active}
                  className={`p-3 border text-left rounded-pos ${active ? 'bg-[var(--pos-action-primary)] text-[var(--pos-on-action)] border-[var(--pos-action-primary)]' : 'bg-[var(--pos-surface)] border-[var(--pos-border)] text-[var(--pos-text-primary)]'}`}
                >
                  <span className="font-sans text-sm font-bold block">{policy.name}</span>
                  <span className="tabular-nums text-xs  opacity-80">
                    {policy.kind === 'discount' ? t('pricing.discount') : t('pricing.surcharge')} · {policy.scope === 'line' ? t('pricing.lineScope') : t('pricing.orderScope')} · {policy.amountKind === 'percentage' ? `${policy.valueBasisPoints / 100}%` : formatMoneyMinor(policy.amount, currencySettings)}
                  </span>
                </PosSelectableTile>
              );
            })}
          </div>

          {selectedPolicy?.scope === 'line' && (
            <label className="block space-y-2">
              <span className="tabular-nums text-xs font-bold  text-[var(--pos-text-secondary)]">{t('pricing.lineScope')}</span>
              <select
                className="w-full h-12 rounded-pos-sm border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans text-sm text-[var(--pos-text-primary)]"
                value={selectedLineId}
                disabled={isPending}
                onChange={(event) => onLineChange(event.target.value)}
              >
                {lines.map((line) => (
                  <option key={line.id} value={line.id}>{line.name}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-2">
            <span className="tabular-nums text-xs font-bold  text-[var(--pos-text-secondary)]">{t('pricing.reason')}</span>
            <PosTouchInput
              id="pricing-reason-input"
              keyboardKind="text"
              label={t('pricing.reason')}
              className="w-full h-12 rounded-pos-sm border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans text-sm text-[var(--pos-text-primary)]"
              value={reason}
              disabled={isPending}
              onChange={onReasonChange}
            />
          </label>
        </div>
      )}
    </PosDialog>
  );
}
