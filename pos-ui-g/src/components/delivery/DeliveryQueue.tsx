import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, CircleAlert } from 'lucide-react';

import type { DeliveryAlertSettings, WorklistItem, WorklistPage } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosDialog, PosIconButton, PosInlineStatusBadge, PosSearchInput, PosSelectableChip } from '../../shared/ui';
import type { WorklistFilters } from './useDeliveryWorklist';
import { chipCount, chips, evaluateSignal, shiftBusinessDate, type Chip, type SignalTone } from './worklistLogic';

/** Цвет строки всегда дублируется иконкой и текстом: тон не является единственным носителем смысла. */
const toneStyle: Record<SignalTone, { bar: string; text: string; icon: typeof Clock }> = {
  ok: { bar: 'border-l-[var(--pos-status-success)]', text: 'text-[var(--pos-status-success)]', icon: CheckCircle2 },
  warn: { bar: 'border-l-[var(--pos-status-warning)]', text: 'text-[var(--pos-status-warning)]', icon: AlertTriangle },
  danger: { bar: 'border-l-[var(--pos-status-danger)]', text: 'text-[var(--pos-status-danger)]', icon: CircleAlert },
  info: { bar: 'border-l-[var(--pos-status-info)]', text: 'text-[var(--pos-status-info)]', icon: Clock },
  neutral: { bar: 'border-l-[var(--pos-border)]', text: 'text-[var(--pos-text-muted)]', icon: Clock },
};

export const paymentVariant = { unpaid: 'neutral', partial: 'warning', paid: 'success', external: 'info', compensated: 'neutral' } as const;

type Props = {
  items: WorklistItem[];
  unreadKeys?: string[];
  counters: WorklistPage['counters'] | null;
  filters: WorklistFilters;
  onFilters: (filters: WorklistFilters) => void;
  businessDate: string | null;
  nowMs: number;
  alerts: DeliveryAlertSettings | null;
  selectedKey: string;
  onSelect: (item: WorklistItem) => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  loading: boolean;
  live: boolean;
  money: (minor: number, currency: string) => string;
  when: (value: string) => string;
  hidden?: boolean;
};

/** DeliveryQueue — единая очередь: чипы со счётчиками backend, поиск, навигация по датам и строки заказов. */
export function DeliveryQueue(props: Props) {
  const { t } = useI18n();
  const { filters, onFilters, counters, businessDate, items } = props;
  const [periodOpen, setPeriodOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(props.onLoadMore);
  loadMoreRef.current = props.onLoadMore;

  // Прокрутка догружает страницы по курсору; кнопка «Показать ещё» остаётся для клавиатуры и сред без IntersectionObserver.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !props.hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) loadMoreRef.current(); });
    observer.observe(node);
    return () => observer.disconnect();
  }, [props.hasMore, items.length]);

  const setChip = (chip: Chip) => onFilters({ ...filters, chip });
  const stepDay = (days: number) => {
    const from = filters.day ?? filters.dateFrom ?? businessDate;
    if (!from) return;
    const next = shiftBusinessDate(from, days);
    onFilters({ ...filters, day: next === businessDate ? null : next, dateFrom: undefined, dateTo: undefined });
  };

  return (
    <div className={`flex min-h-0 flex-col gap-2 ${props.hidden ? 'hidden lg:flex' : 'flex'}`}>
      <div role="group" aria-label={t('delivery.queue.chipsLabel')} className="flex min-w-0 items-center gap-1.5 overflow-x-auto pos-scrollbar-thin pb-1">
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label={t('delivery.queue.dateLabel')}>
          <PosIconButton icon={<ChevronLeft size={18} />} label={t('delivery.queue.previousDay')} onClick={() => stepDay(-1)} disabled={!businessDate} />
          <PosButton size="sm" variant={filters.day ? 'primary' : 'secondary'} onClick={() => onFilters({ ...filters, day: null, dateFrom: undefined, dateTo: undefined })} aria-label={t('delivery.queue.today')}>
            {filters.day ?? t('delivery.queue.today')}
          </PosButton>
          <PosIconButton icon={<ChevronRight size={18} />} label={t('delivery.queue.nextDay')} onClick={() => stepDay(1)} disabled={!businessDate || filters.day === null} />
        </div>
        <PosButton id="delivery-period" size="sm" className="shrink-0 whitespace-nowrap" variant={filters.dateFrom ? 'primary' : 'secondary'} onClick={() => { setDateFrom(filters.dateFrom ?? filters.day ?? businessDate); setDateTo(filters.dateTo ?? filters.day ?? businessDate); setPeriodOpen(true); }}>
          {filters.dateFrom ? `${filters.dateFrom} – ${filters.dateTo}` : t('delivery.queue.period')}
        </PosButton>
        {chips.map((chip) => {
          const count = counters ? chipCount(chip, counters) : null;
          return (
            <PosSelectableChip key={chip} id={`delivery-chip-${chip}`} className="shrink-0 whitespace-nowrap" active={filters.chip === chip} tone={chip === 'problem' && count ? 'danger' : 'default'} onClick={() => setChip(chip)}>
              {t(`delivery.queue.chips.${chip}`)}{chip === 'decide' && props.unreadKeys?.length ? <span className="ml-1 text-[var(--pos-status-warning)]" aria-label={t('delivery.notifications.unread', { count: props.unreadKeys.length })}>● {props.unreadKeys.length}</span> : null}{count !== null && <span className="ml-1 tabular-nums">{count}</span>}
            </PosSelectableChip>
          );
        })}
      </div>
      {periodOpen && <PosDialog isOpen title={t('delivery.queue.period')} onClose={() => setPeriodOpen(false)} footer={<PosButton disabled={!dateFrom || !dateTo || dateFrom > dateTo} onClick={() => { onFilters({ ...filters, day: null, dateFrom, dateTo }); setPeriodOpen(false); }}>{t('common.confirm')}</PosButton>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm">{t('delivery.queue.dateFrom')}<input type="date" className="min-h-12 w-full min-w-0 rounded border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3" value={dateFrom} max={dateTo || undefined} onChange={event => setDateFrom(event.target.value)} /></label>
          <label className="min-w-0 text-sm">{t('delivery.queue.dateTo')}<input type="date" className="min-h-12 w-full min-w-0 rounded border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3" value={dateTo} min={dateFrom || undefined} onChange={event => setDateTo(event.target.value)} /></label>
        </div>
      </PosDialog>}
      <PosSearchInput id="delivery-search" value={filters.search} onChange={(search) => onFilters({ ...filters, search })}
        placeholder={t('delivery.queue.searchPlaceholder')} clearLabel={t('delivery.queue.searchClear')} />
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label={t('delivery.queue.modeLabel')} value={filters.mode} className="min-h-12 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]"
          onChange={(event) => onFilters({ ...filters, mode: event.target.value as WorklistFilters['mode'] })}>
          <option value="">{t('delivery.queue.modeAll')}</option>
          <option value="delivery">{t('delivery.deliveryMode')}</option>
          <option value="pickup">{t('delivery.pickupMode')}</option>
        </select>

      </div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)]" aria-busy={props.loading || props.loadingMore}>
        {props.loading && !items.length && <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p>}
        {!props.loading && !items.length && <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t(filters.search || filters.chip !== 'all' || filters.day ? 'delivery.queue.emptyFiltered' : 'delivery.queue.empty')}</p>}
        <ul className="m-0 list-none p-0" aria-label={t('delivery.queue.listLabel')}>
          {items.map((item) => <QueueRow key={`${item.kind}:${item.id}`} item={item} {...props} selected={props.selectedKey === `${item.kind}:${item.id}`} />)}
        </ul>
        {props.hasMore && (
          <div ref={sentinel} className="p-3 text-center">
            <PosButton size="sm" onClick={props.onLoadMore} disabled={props.loadingMore}>{t(props.loadingMore ? 'delivery.queue.loadingMore' : 'delivery.queue.loadMore')}</PosButton>
          </div>
        )}
      </div>
    </div>
  );
}

function QueueRow({ item, nowMs, alerts, selected, onSelect, money, when }: Props & { item: WorklistItem; selected: boolean }) {
  const { t } = useI18n();
  const signal = evaluateSignal(item, nowMs, alerts);
  const style = toneStyle[signal.tone];
  const Icon = style.icon;
  const number = item.number.short ? `#${item.number.short}` : t('delivery.card.noNumber');
  const guest = item.recipient.name || t(item.recipient.contact_status === 'not_provided' ? 'delivery.manual.anonymous' : 'delivery.card.noGuestName');
  return (
    <li><button type="button" onClick={() => onSelect(item)} aria-current={selected ? 'true' : undefined} data-state={item.state} data-pinned={item.pinned || undefined}
      className={`flex min-h-16 w-full items-stretch gap-3 border-b border-l-4 border-b-[var(--pos-border)] p-3 text-left text-sm focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] ${style.bar} ${selected ? 'bg-[var(--pos-surface-raised)]' : 'hover:bg-[var(--pos-surface-raised)]'} ${item.state === 'completed' || item.state === 'cancelled' ? 'opacity-70' : ''}`}>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-bold tabular-nums">{number}</span>
          <span className="truncate font-medium">{guest}</span>
        </span>
        {item.number.external_ref && <span className="block truncate text-xs text-[var(--pos-text-muted)]">{t('delivery.card.externalNumber', { ref: item.number.external_ref })}{item.number.source_name ? ` · ${item.number.source_name}` : ''}</span>}
        <span className="block truncate text-xs text-[var(--pos-text-muted)]">
          {item.mode === 'delivery' ? t('delivery.deliveryMode') : t('delivery.pickupMode')}{item.recipient.address ? ` · ${item.recipient.address}` : ''}
        </span>
        <span className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold ${style.text}`}>
          <Icon size={14} aria-hidden="true" />
          <span>{t(`delivery.signal.${signal.key}`, { minutes: signal.minutes ?? 0 })}</span>
          <span className="font-normal text-[var(--pos-text-muted)]">· {when(item.ready_at)}</span>
          {item.pending_price_approval && item.kind === 'fulfillment' && <PosInlineStatusBadge variant="warning">{t('delivery.card.pendingPrice')}</PosInlineStatusBadge>}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end justify-between gap-1">
        {item.totals && <span className="font-semibold tabular-nums">{money(item.totals.total_minor, item.totals.currency)}</span>}
        {item.totals?.payment_state && <PosInlineStatusBadge variant={paymentVariant[item.totals.payment_state]}>{t(`delivery.card.paymentStates.${item.totals.payment_state}`)}</PosInlineStatusBadge>}
      </span>
    </button></li>
  );
}
