import type { ReactNode } from 'react';
import { Lock, SlidersHorizontal, Utensils } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosActionRail, PosButton, PosInlineStatusBadge, PosRailHeader } from '../../shared/ui';
import type { MenuItem, Order } from '../../types';
import { POSOrderLine } from './POSOrderLine';

type LinePresentation = Omit<Parameters<typeof POSOrderLine>[0], 'line' | 'menuItem' | 'locked' | 'tableModeEnabled'>;
type RailProps = {
  order: Order | null;
  activeOrders: Order[];
  title: string;
  notice?: ReactNode;
  canOpenGuests: boolean;
  tableModeEnabled: boolean;
  lineLocked: boolean;
  menuItems: MenuItem[];
  linePresentation: LinePresentation;
  onSelectOrder: (id: string) => unknown;
  onTotals: () => void;
  children: ReactNode;
};

/** Корзина отображает те же accepted строки и суммы. Guest links скрываются
 * целиком при утрате допуска; переход выбирает исходный scoped order owner. */
export function POSOrderRail(props: RailProps) {
  const { t } = useI18n();
  return (
    <PosActionRail className="h-full min-h-0">
      {props.notice && <div className="shrink-0">{props.notice}</div>}
      <PosRailHeader title={props.title} className="hidden lg:flex" badge={props.order?.status === 'precheck_issued' ? (
        <PosInlineStatusBadge variant="warning" className="text-xs px-1.5 py-0.5 animate-pulse bg-[var(--pos-status-warning)] text-[var(--pos-text-primary)]">{t('status.locked')}</PosInlineStatusBadge>
      ) : undefined} />
      <GuestOrderLinks {...props} />
      <div className="flex-1 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto">
        <RailLines {...props} />
        <PrecheckBanner tableModeEnabled={props.tableModeEnabled} order={props.order} />
      </div>
      <RailTotal {...props} />
      {props.children}
    </PosActionRail>
  );
}

function GuestOrderLinks(props: RailProps) {
  const { t } = useI18n();
  if (!props.canOpenGuests || !props.order) return null;
  const order = props.order;
  const children = props.activeOrders.filter(candidate => candidate.sourceOrderId === order.id);
  if (!order.sourceOrderId && children.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 border-b border-[var(--pos-border)] p-2 text-xs">
      <SourceOrderLink order={order} activeOrders={props.activeOrders} onSelectOrder={props.onSelectOrder} />
      {children.map(child => (
        <PosButton key={child.id} type="button" size="sm" variant="secondary" onClick={() => props.onSelectOrder(child.id)}>{t('guestTransfer.childOrder', { orderId: child.shortId })}</PosButton>
      ))}
    </div>
  );
}

function SourceOrderLink({ order, activeOrders, onSelectOrder }: { order: Order; activeOrders: Order[]; onSelectOrder: RailProps['onSelectOrder'] }) {
  const { t } = useI18n();
  const sourceId = order.sourceOrderId;
  if (!sourceId) return null;
  return (
    <>
      <span>{t('guestTransfer.childOf', { orderId: sourceId })}</span>
      {activeOrders.some(candidate => candidate.id === sourceId) && (
        <PosButton type="button" size="sm" variant="secondary" onClick={() => onSelectOrder(sourceId)}>{t('guestTransfer.backToSource')}</PosButton>
      )}
    </>
  );
}

function RailLines(props: RailProps) {
  const { t } = useI18n();
  if (!props.order) {
    return (
      <div className="p-8 text-center text-[var(--pos-text-muted)] h-full flex flex-col items-center justify-center gap-4">
        <SlidersHorizontal className="w-8 h-8 opacity-35 shrink-0" />
        <span className="tabular-nums text-xs font-bold  ">{t('menu.orderEmpty')}</span>
      </div>
    );
  }
  if (props.order.lines.length === 0) {
    return (
      <div className="p-8 text-center text-[var(--pos-text-muted)] h-full flex flex-col items-center justify-center">
        <Utensils className="w-8 h-8 opacity-35 mb-2 shrink-0 animate-pulse" />
        <span className="font-sans text-xs">{t('menu.addDishesHint')}</span>
      </div>
    );
  }
  return (
    <div className="divide-y divide-[var(--pos-border)]">
      {props.order.lines.map(line => (
        <POSOrderLine key={line.id} line={line} menuItem={props.menuItems.find(item => item.id === line.itemId)} tableModeEnabled={props.tableModeEnabled} locked={props.lineLocked} {...props.linePresentation} />
      ))}
    </div>
  );
}

function PrecheckBanner({ tableModeEnabled, order }: Pick<RailProps, 'tableModeEnabled' | 'order'>) {
  const { t } = useI18n();
  if (!tableModeEnabled || order?.status !== 'precheck_issued') return null;
  return (
    <div className="p-3 shrink-0">
      <div className="p-3 border border-[var(--pos-status-warning)] bg-[var(--pos-warning-soft)] text-[var(--pos-status-warning)] rounded-pos flex items-center gap-2 select-none">
        <Lock className="w-4 h-4 shrink-0" />
        <span className="tabular-nums text-xs font-bold   leading-snug">{t('menu.precheckLocked')}</span>
      </div>
    </div>
  );
}

function RailTotal(props: RailProps) {
  const { t } = useI18n();
  if (!props.order) return null;
  return (
    <button id="order-totals-details-btn" type="button" onClick={props.onTotals} className="flex min-h-16 w-full shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-4 py-3 text-left outline-none hover:bg-[var(--pos-bg)] focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)]">
      <span><span className="block text-sm font-medium">{t('common.total')}</span><span className="block text-xs text-[var(--pos-text-muted)]">{t('menu.totalsDetails')}</span></span>
      <span className="text-2xl font-semibold tabular-nums text-[var(--pos-text-primary)]">{props.linePresentation.displayMoney(props.order.total)}</span>
    </button>
  );
}
