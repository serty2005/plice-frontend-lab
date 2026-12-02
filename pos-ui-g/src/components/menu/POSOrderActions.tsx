import { BadgePercent, Banknote, Printer, RefreshCw, SlidersHorizontal, Trash2 } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton } from '../../shared/ui';
import type { Order, OrderLine } from '../../types';

type ActionProps = {
  order: Order;
  tableModeEnabled: boolean;
  compositionBlocked?: boolean;
  isGuestSettlement: boolean;
  canExpandOrder: boolean;
  canOpenGuests: boolean;
  canDeleteOrder: boolean;
  canRefreshMenu: boolean;
  canRequestPrecheckCancel: boolean;
  canCapturePayment: boolean;
  canIssuePrecheck: boolean;
  pricingPolicyCount: number;
  displayMoney: (amount: number) => string;
  onOpenLine: (line: OrderLine) => void;
  onOpenPricing: () => void;
  onRefreshMenu: () => void;
  onCancelPrecheck: () => void;
  onDeleteOrder: () => void;
  onOpenGuests: () => void;
  onIssuePrecheck: () => void;
  onPayment: () => void;
};

/** Действия заказа сохраняют прежние UX gates. Backend повторно проверяет
 * authority и финансовый state; здесь нет retry или принятия оплаты. */
export function POSOrderActions(props: ActionProps) {
  const { t } = useI18n();
  return (
    <div className="shrink-0 space-y-2 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-3">
      <div className="flex flex-wrap items-start gap-2">
        <details className="relative min-w-32 flex-1">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-pos-sm border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[var(--pos-focus-ring)]">
            <span className="min-w-0 break-words">{t('common.actions')}</span><SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          </summary>
          <div className="absolute bottom-full left-0 z-10 mb-2 grid max-h-[min(50dvh,320px)] w-[min(340px,calc(100vw-24px))] grid-cols-2 gap-2 overflow-y-auto rounded-pos border border-[var(--pos-border)] bg-[var(--pos-surface)] p-2 shadow-xl">
            <CompositionActions {...props} />
            {props.canDeleteOrder && !props.isGuestSettlement && (
              <PosButton id="order-delete-btn" variant="danger" size="md" onClick={props.onDeleteOrder} disabled={props.order.paidTotal > 0} aria-describedby={props.order.paidTotal > 0 ? "order-delete-payment-reason" : undefined} icon={<Trash2 className="h-4 w-4" />}>{t('menu.deleteOrder')}</PosButton>
            )}
            {props.canDeleteOrder && !props.isGuestSettlement && props.order.paidTotal > 0 && (
              <p id="order-delete-payment-reason" className="col-span-2 text-sm text-[var(--pos-text-secondary)]">{t('menu.deleteOrderPaid')}</p>
            )}
          </div>
        </details>
        {props.canOpenGuests && (
          <PosButton id="order-guests-btn" type="button" variant="secondary" size="sm" className="min-h-12 !h-auto max-w-full whitespace-normal break-words py-2" onClick={props.onOpenGuests}>{t('guestTransfer.title')}</PosButton>
        )}
      </div>
      <PrimaryAction {...props} />
    </div>
  );
}

function CompositionActions(props: ActionProps) {
  const { t } = useI18n();
  if (props.order.status === 'open' && !props.compositionBlocked) return <OpenOrderActions {...props} />;
  if (!props.tableModeEnabled) return null;
  return <PosButton id="order-precheck-cancel-btn" variant="danger" size="md" onClick={props.onCancelPrecheck} disabled={!props.canRequestPrecheckCancel} icon={<SlidersHorizontal className="h-4 w-4" />}>{t('common.cancel')}</PosButton>;
}

function OpenOrderActions(props: ActionProps) {
  const { t } = useI18n();
  const openFirstLine = () => {
    if (props.order.lines.length > 0) props.onOpenLine(props.order.lines[0]);
  };
  return (
    <>
      {props.tableModeEnabled && !props.isGuestSettlement && (
        <PosButton id="order-actions-btn" variant="secondary" size="md" onClick={openFirstLine} disabled={props.order.lines.length === 0}>{t('common.details')}</PosButton>
      )}
      <PosButton id="order-pricing-btn" variant="secondary" size="md" onClick={props.onOpenPricing} disabled={props.order.lines.length === 0 || props.pricingPolicyCount === 0 || props.isGuestSettlement} icon={<BadgePercent className="h-4 w-4" />}>{t('pricing.action')}</PosButton>
      {props.canRefreshMenu && props.canExpandOrder && (
        <PosButton id="order-menu-refresh-btn" variant="secondary" size="md" onClick={props.onRefreshMenu} icon={<RefreshCw className="h-4 w-4" />}>{t('menu.refreshMenu')}</PosButton>
      )}
    </>
  );
}

function PrimaryAction(props: ActionProps) {
  const { t } = useI18n();
  const editing = props.order.status === 'open' && !props.compositionBlocked;
  if (editing && props.tableModeEnabled) {
    return <PosButton id="order-precheck-btn" variant="primary" size="lg" fullWidth onClick={props.onIssuePrecheck} disabled={props.order.lines.length === 0 || !props.canIssuePrecheck} icon={<Printer className="h-5 w-5" />}>{t('menu.precheck')}</PosButton>;
  }
  return <PaymentAction {...props} editing={editing} />;
}

function PaymentAction(props: ActionProps & { editing: boolean }) {
  const { t } = useI18n();
  return (
    <PosButton id={props.editing ? 'order-counter-pay-btn' : 'order-checkout-btn'} variant="primary" size="lg" fullWidth onClick={props.onPayment} disabled={!props.canCapturePayment || props.compositionBlocked || props.editing && props.order.lines.length === 0} icon={<Banknote className="h-5 w-5" />}>
      <span>{t('menu.payCounter')}</span><span className="tabular-nums">· {props.displayMoney(props.editing ? props.order.total : props.order.remainingTotal)}</span>
    </PosButton>
  );
}
