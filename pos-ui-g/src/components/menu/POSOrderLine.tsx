import { BadgePercent, MessageSquare, Trash2 } from 'lucide-react';

import { acceptedLineQuantityLimit } from '../../features/order/saleSnapshot';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { PosIconButton, PosQuantityStepper } from '../../shared/ui';
import type { AppliedDiscount, MenuItem, OrderLine } from '../../types';

type OrderLineProps = {
  line: OrderLine;
  menuItem?: MenuItem;
  currencySettings: CurrencySettings;
  tableModeEnabled: boolean;
  locked: boolean;
  canExpandOrder: boolean;
  canRemoveDiscount: boolean;
  pricingReady: boolean;
  requiresVoidReason: boolean;
  displayMoney: (amount: number) => string;
  onLineClick: (line: OrderLine) => void;
  onRequestVoid: (line: OrderLine) => void;
  onChangeQuantity: (lineId: string, quantity: number) => unknown;
  onRemoveDiscount: (discountId: string) => void;
};

/** Представление принятой строки. Quantity/void сохраняют существующие команды;
 * UI не меняет сумму самостоятельно и не повторяет неуспешную mutation. */
export function POSOrderLine(props: OrderLineProps) {
  const { line, locked, canExpandOrder, menuItem, displayMoney } = props;
  const { t } = useI18n();
  const maxQuantity = acceptedLineQuantityLimit(line, menuItem);
  const changeQuantity = (quantity: number) => {
    if (quantity <= 0 && props.requiresVoidReason) {
      props.onRequestVoid(line);
      return;
    }
    props.onChangeQuantity(line.id, quantity);
  };
  return (
    <div
      id={`order-line-${line.id}`}
      data-order-line-id={line.id}
      onClick={() => { if (!locked) props.onLineClick(line); }}
      className="p-3 flex flex-col gap-2 bg-[var(--pos-surface)] hover:bg-[var(--pos-surface-raised)]/30 transition-colors cursor-pointer"
    >
      <div className="flex items-start justify-between gap-1.5 select-none text-[var(--pos-text-primary)]">
        <div className="flex-1 min-w-0">
          <span className="text-[15px] font-semibold leading-snug block break-words">{line.name}</span>
          {line.problemCode === 'excluded_item' && (
            <span className="mt-1 block text-xs font-medium text-[var(--pos-status-danger)]">{t('menu.excludedItemProblem')}</span>
          )}
          <LineModifiers line={line} tableModeEnabled={props.tableModeEnabled} currencySettings={props.currencySettings} />
          <LineNotes line={line} />
          <LineDiscounts {...props} />
        </div>
      </div>
      <div className="flex items-center justify-between mt-1" onClick={(event) => event.stopPropagation()}>
        <PosQuantityStepper
          id={`line-qty-${line.id}`}
          value={line.quantity}
          decreaseLabel={t('common.decreaseQuantity')}
          increaseLabel={t('common.increaseQuantity')}
          onChange={changeQuantity}
          disabled={locked}
          min={0}
          max={canExpandOrder ? maxQuantity : line.quantity}
        />
        <span className="tabular-nums text-xs font-semibold text-[var(--pos-text-primary)]">{displayMoney(line.totalPrice)}</span>
      </div>
    </div>
  );
}

function LineModifiers({ line, tableModeEnabled, currencySettings }: Pick<OrderLineProps, 'line' | 'tableModeEnabled' | 'currencySettings'>) {
  if (!tableModeEnabled || line.selectedModifiers.length === 0) return null;
  return (
    <div className="tabular-nums text-xs text-[var(--pos-text-muted)] font-medium mt-0.5 space-y-0.5 pl-1.5 border-l border-[var(--pos-border-strong)]">
      {line.selectedModifiers.map(selection => (
        <div key={selection.optionId} className="flex justify-between">
          <span>+ {selection.optionName}</span>
          <span>{selection.price > 0 ? `(${formatMoneyMinor(selection.price, currencySettings)})` : ''}</span>
        </div>
      ))}
    </div>
  );
}

function LineNotes({ line }: Pick<OrderLineProps, 'line'>) {
  const { t } = useI18n();
  return (
    <>
      {(line.comment || (line.course && line.course > 1)) && (
        <div className="flex flex-wrap items-center gap-1.5 tabular-nums text-xs text-[var(--pos-status-info)] font-bold mt-1">
          {line.course && line.course > 1 && (
            <span className="px-1 border border-[var(--pos-status-info)] bg-[var(--pos-status-info-soft)]">{t('common.course')} {line.course}</span>
          )}
          {line.comment && (
            <span className="flex items-center gap-1">
              <MessageSquare className="w-2.5 h-2.5 shrink-0" />
              <span className="max-w-[120px] truncate">"{line.comment}"</span>
            </span>
          )}
        </div>
      )}
    </>
  );
}

function LineDiscounts(props: OrderLineProps) {
  if (!props.line.discounts?.length) return null;
  return (
    <div className="flex flex-col gap-0.5 mt-1">
      {props.line.discounts.map(discount => <LineDiscount key={discount.id} discount={discount} {...props} />)}
    </div>
  );
}

function LineDiscount({ discount, canRemoveDiscount, pricingReady, displayMoney, locked, onRemoveDiscount }: OrderLineProps & { discount: AppliedDiscount }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 items-center gap-1 tabular-nums text-xs font-bold text-[var(--pos-status-success)]">
      <BadgePercent className="w-2.5 h-2.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        {discount.amountKind === 'percentage'
          ? t('pricing.percentValue', { value: discount.valueBasisPoints / 100 })
          : t('pricing.fixedValue')}
        {' · '}
        {discount.reason || t('pricing.noReason')}: {pricingReady ? '-' : ''}{displayMoney(discount.amountMinor)}
      </span>
      {canRemoveDiscount && (
        <PosIconButton
          id={`remove-line-discount-${discount.id}`}
          label={t('pricing.removeDiscount')}
          icon={<Trash2 className="h-3 w-3" />}
          variant="ghost"
          size="sm"
          className="shrink-0"
          disabled={locked}
          onClick={(event) => { event.stopPropagation(); onRemoveDiscount(discount.id); }}
        />
      )}
    </div>
  );
}
