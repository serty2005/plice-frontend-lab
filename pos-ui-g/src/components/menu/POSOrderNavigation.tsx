import { ChevronLeft, ChevronRight, Plus, ReceiptText } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { PosButton, PosDialog, PosIconButton, PosSelectableTile } from '../../shared/ui';
import type { Order } from '../../types';

type Translate = ReturnType<typeof useI18n>['t'];
type Selection = {
  layout: boolean;
  tableModeEnabled: boolean;
  onBack?: () => void;
  orders: Order[];
  selectedOrder: Order | null;
  canCreate: boolean;
  onCreate: () => void;
  onSelect: (id: string) => unknown;
};

/** Один формат подписи для выбранного заказа и списка открытых заказов. */
export function orderDisplayTitle(order: Order | null, tableModeEnabled: boolean, t: Translate): string {
  if (!order) return t('menu.currentOrder');
  return `${tableModeEnabled && order.tableName ? `${order.tableName} · ` : ''}${t('common.order')} #${order.shortId}`;
}

/** Индекс проверяется на текущем списке до выбора scoped order owner. */
export function selectOrderAt(orders: Order[], index: number, onSelect: Selection['onSelect']): void {
  if (index < 0 || index >= orders.length) return;
  onSelect(orders[index].id);
}

/** В кассовой раскладке заказ без стола доступен только вне table-mode. */
export function POSOrderLayoutHeader(props: Selection & { onOpenOrders: () => void }) {
  const { t } = useI18n();
  if (!props.layout || props.onBack) return null;
  return (
    <div className="border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 pt-3 flex flex-wrap items-center gap-2 shrink-0">
      <PosButton id="sale-open-orders" variant="secondary" size="sm" className="min-h-12" onClick={props.onOpenOrders} icon={<ReceiptText className="h-4 w-4" />}>{t('manager.sale.openOrders')}<span className="ml-1 tabular-nums text-[var(--pos-text-muted)]">{props.orders.length}</span></PosButton>
      {!props.tableModeEnabled && <PosButton id="sale-no-table" variant="secondary" size="sm" className="min-h-12" onClick={props.onCreate} disabled={!props.canCreate} icon={<Plus className="h-4 w-4" />}>{props.canCreate ? t('menu.startCounterOrder') : t('menu.orderLimitReached')}</PosButton>}
    </div>
  );
}

/** Direct selector показывает позицию в открытом списке, не max_open_orders. */
export function POSOrderDirectNavigation(props: Selection) {
  const { t } = useI18n();
  if (props.layout || props.tableModeEnabled || props.onBack) return null;
  const index = selectedOrderIndex(props.selectedOrder, props.orders);
  return (
    <div className="border-b border-[var(--pos-border)] bg-[var(--pos-surface-raised)]/40 px-3 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        <PosIconButton id="direct-order-prev-btn" label={t('menu.previousOrder')} icon={<ChevronLeft className="h-4 w-4" />} size="sm" variant="neutral" disabled={index <= 0} onClick={() => selectOrderAt(props.orders, index-1, props.onSelect)} />
        <div className="min-w-[132px] text-center tabular-nums text-xs font-semibold   text-[var(--pos-text-primary)] tabular-nums">{t('common.order')} {index >= 0 ? index+1 : 0} {t('common.of')} {props.orders.length}</div>
        <PosIconButton id="direct-order-next-btn" label={t('menu.nextOrder')} icon={<ChevronRight className="h-4 w-4" />} size="sm" variant="neutral" disabled={index < 0 || index >= props.orders.length-1} onClick={() => selectOrderAt(props.orders, index+1, props.onSelect)} />
      </div>
      <PosButton id="direct-order-create-btn" variant="secondary" size="sm" onClick={props.onCreate} disabled={!props.canCreate} icon={<Plus className="h-4 w-4" />}>{props.canCreate ? t('menu.newOrder') : t('menu.orderLimitReached')}</PosButton>
    </div>
  );
}

function selectedOrderIndex(selected: Order | null, orders: Order[]): number {
  if (!selected) return -1;
  return orders.findIndex(order => order.id === selected.id);
}

/** Дополнительные входы не смешивают recovery оплаты с новой продажей. */
export function POSOrderTools({ onBack, hasPaymentRecovery, paymentRecoveryBusy, canOpenDirectory, onPayment, onGuests }: {
  onBack?: () => void;
  hasPaymentRecovery: boolean;
  paymentRecoveryBusy: boolean;
  canOpenDirectory: boolean;
  onPayment: () => void;
  onGuests: () => void;
}) {
  const { t } = useI18n();
  return <>
    {onBack && <PosButton id="order-back-to-delivery" icon={<ChevronLeft size={18} />} onClick={onBack}>{t('delivery.editor.back')}</PosButton>}
    {hasPaymentRecovery && <PosButton id="order-payment-recovery-btn" variant="warning" onClick={onPayment} disabled={paymentRecoveryBusy}>{t('modals.paymentResolve')}</PosButton>}
    {canOpenDirectory && <PosButton type="button" variant="secondary" onClick={onGuests}>{t('guestDirectory.title')}</PosButton>}
  </>;
}

/** Список использует backend payable total, не вычисляет сумму из строк. */
export function POSOpenOrdersDialog(props: Selection & { isOpen: boolean; onClose: () => void; currencySettings: CurrencySettings }) {
  const { t } = useI18n();
  if (!props.layout) return null;
  return (
    <PosDialog isOpen={props.isOpen} onClose={props.onClose} title={t('manager.sale.openOrders')}>
      {props.orders.length === 0 ? <p className="text-sm text-[var(--pos-text-muted)]">{t('manager.sale.openOrdersEmpty')}</p> : (
        <div id="sale-open-orders-list" className="grid gap-2">
          {props.orders.map(order => (
            <PosSelectableTile key={order.id} id={`sale-open-order-${order.id}`} active={order.id === props.selectedOrder?.id} onClick={() => { void props.onSelect(order.id); props.onClose(); }} className="px-4 py-3" title={orderDisplayTitle(order, props.tableModeEnabled, t)} subtitle={t('manager.sale.lines', { count: order.lines.length })} value={order.payableTotal !== undefined ? formatMoneyMinor(order.payableTotal, props.currencySettings) : undefined} />
          ))}
        </div>
      )}
    </PosDialog>
  );
}

/** Мобильная кнопка открывает ту же корзину и показывает authoritative total. */
export function POSOrderBasketButton({ order, displayMoney, onOpen }: { order: Order | null; displayMoney: (amount: number) => string; onOpen: () => void }) {
  const { t } = useI18n();
  if (!order) return null;
  return (
    <div className="shrink-0 border-t border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 lg:hidden">
      <PosButton id="order-sheet-open-btn" type="button" variant="primary" fullWidth onClick={onOpen} icon={<ReceiptText className="h-5 w-5" />}>
        <span className="min-w-0 flex-1 text-left">{t('menu.openOrder')} · {order.lines.length}</span>
        <span className="tabular-nums">{displayMoney(order.total)}</span>
      </PosButton>
    </div>
  );
}
