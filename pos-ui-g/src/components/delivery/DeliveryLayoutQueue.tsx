import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, Clock, Flame, Inbox, PackageCheck, ShoppingBag, Truck, X } from 'lucide-react';

import type { DeliveryAlertSettings, WorklistItem, WorklistPage } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosDialog, PosIconButton, PosSearchInput, PosSelectableChip } from '../../shared/ui';
import { deliveryStateTone, shortNumber, type DeliveryStateTone } from './deliveryLayoutModel';
import type { WorklistFilters } from './useDeliveryWorklist';
import { chipCount, chips, evaluateSignal, shiftBusinessDate, type Chip, type SignalTone } from './worklistLogic';

/** Плашка состояния: тон и иконка; одинаковы в строке очереди и в шапке карточки. */
export const stateToneClass: Record<DeliveryStateTone, string> = {
  info: 'bg-[var(--pos-info-soft)] text-[var(--pos-status-info)]',
  neutral: 'bg-[var(--pos-surface-raised)] text-[var(--pos-text-secondary)]',
  warning: 'bg-[var(--pos-warning-soft)] text-[var(--pos-status-warning)]',
  success: 'bg-[var(--pos-success-soft)] text-[var(--pos-status-success)]',
  danger: 'bg-[var(--pos-danger-soft)] text-[var(--pos-status-danger)]',
};

const stateIcons: Record<string, typeof Clock> = {
  awaiting_operator: Inbox, awaiting_price_approval: Inbox, scheduled: Check, preparing: Flame, ready: PackageCheck,
  handed_over: Truck, problem: AlertTriangle, completed: CheckCircle2, cancelled: X, rejected: X, expired: X,
};

const signalText: Record<SignalTone, string> = {
  ok: 'text-[var(--pos-status-success)]', warn: 'text-[var(--pos-status-warning)]', danger: 'text-[var(--pos-status-danger)]',
  info: 'text-[var(--pos-status-info)]', neutral: 'text-[var(--pos-text-muted)]',
};
const signalIcons: Record<SignalTone, typeof Clock> = { ok: CheckCircle2, warn: AlertTriangle, danger: CircleAlert, info: Clock, neutral: Clock };

/** DeliveryStatePill — состояние заказа плашкой с иконкой: цвет не единственный носитель смысла. */
export function DeliveryStatePill({ state, label }: { state: string; label: string }) {
  const Icon = stateIcons[state] ?? Clock;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${stateToneClass[deliveryStateTone(state)]}`}>
      <Icon size={13} aria-hidden="true" />{label}
    </span>
  );
}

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
  money: (minor: number, currency: string) => string;
  stateLabel: (state: string) => string;
  reasonLabel: (code: string) => string;
  hidden?: boolean;
};

/**
 * DeliveryLayoutQueue — левая колонка очереди раскладки «Доставка» по макету v3: чипы статусов
 * со счётчиками backend, строка дня, периода и поиска, строки заказов. Порядок строк задаёт
 * backend (закреплённые проблемы, заявки на решении, активные, закрытые), клиент его не меняет.
 */
export function DeliveryLayoutQueue(props: Props) {
  const { t } = useI18n();
  const { filters, onFilters, counters, businessDate, items } = props;
  const [periodOpen, setPeriodOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(props.onLoadMore);
  loadMoreRef.current = props.onLoadMore;

  // Прокрутка догружает страницы по курсору; кнопка «Показать ещё» остаётся для клавиатуры.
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
    <div className={`min-h-0 min-w-0 flex-col ${props.hidden ? 'hidden min-[900px]:flex' : 'flex'}`}>
      <div className="space-y-2 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 pb-2 pt-1">
        <div role="group" aria-label={t('delivery.queue.chipsLabel')} className="flex min-w-0 gap-1.5 overflow-x-auto pb-1 pos-scrollbar-thin">
          {chips.map((chip) => {
            const count = counters ? chipCount(chip, counters) : null;
            const alert = (chip === 'decide' || chip === 'problem') && !!count;
            return (
              <PosSelectableChip key={chip} id={`delivery-chip-${chip}`} className="shrink-0 whitespace-nowrap !rounded-full" active={filters.chip === chip} onClick={() => setChip(chip)}>
                {t(`delivery.queue.chips.${chip}`)}
                {chip === 'decide' && props.unreadKeys?.length ? <span className="ml-1 text-[var(--pos-status-warning)]" aria-label={t('delivery.notifications.unread', { count: props.unreadKeys.length })}>●</span> : null}
                {count !== null && <span className={`ml-1.5 min-w-5 rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${alert ? 'bg-[var(--pos-status-danger)] text-[var(--pos-on-action)]' : 'bg-[var(--pos-surface-raised)] text-[var(--pos-text-secondary)]'}`}>{count}</span>}
              </PosSelectableChip>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex shrink-0 items-center gap-1" role="group" aria-label={t('delivery.queue.dateLabel')}>
            <PosIconButton icon={<ChevronLeft size={18} />} label={t('delivery.queue.previousDay')} onClick={() => stepDay(-1)} disabled={!businessDate} />
            <PosButton id="delivery-day-today" size="sm" variant={filters.day ? 'primary' : 'secondary'} onClick={() => onFilters({ ...filters, day: null, dateFrom: undefined, dateTo: undefined })} aria-label={t('delivery.queue.today')}>
              {filters.day ?? t('delivery.queue.today')}
            </PosButton>
            <PosIconButton icon={<ChevronRight size={18} />} label={t('delivery.queue.nextDay')} onClick={() => stepDay(1)} disabled={!businessDate || filters.day === null} />
          </div>
          <PosButton id="delivery-period" size="sm" className="shrink-0 whitespace-nowrap" variant={filters.dateFrom ? 'primary' : 'secondary'} onClick={() => { setDateFrom(filters.dateFrom ?? filters.day ?? businessDate ?? ''); setDateTo(filters.dateTo ?? filters.day ?? businessDate ?? ''); setPeriodOpen(true); }}>
            {filters.dateFrom ? `${filters.dateFrom} – ${filters.dateTo}` : t('delivery.queue.period')}
          </PosButton>
          <PosSearchInput id="delivery-search" className="min-w-[12rem] flex-1" value={filters.search} onChange={(search) => onFilters({ ...filters, search })}
            placeholder={t('delivery.queue.searchPlaceholder')} clearLabel={t('delivery.queue.searchClear')} />
        </div>
      </div>
      {periodOpen && <PosDialog isOpen title={t('delivery.queue.period')} onClose={() => setPeriodOpen(false)} footer={<PosButton disabled={!dateFrom || !dateTo || dateFrom > dateTo} onClick={() => { onFilters({ ...filters, day: null, dateFrom, dateTo }); setPeriodOpen(false); }}>{t('common.confirm')}</PosButton>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm">{t('delivery.queue.dateFrom')}<input type="date" className="min-h-12 w-full min-w-0 rounded border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3" value={dateFrom} max={dateTo || undefined} onChange={event => setDateFrom(event.target.value)} /></label>
          <label className="min-w-0 text-sm">{t('delivery.queue.dateTo')}<input type="date" className="min-h-12 w-full min-w-0 rounded border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3" value={dateTo} min={dateFrom || undefined} onChange={event => setDateTo(event.target.value)} /></label>
        </div>
      </PosDialog>}
      <div className="min-h-0 flex-1 overflow-y-auto pos-scrollbar-thin" aria-busy={props.loading || props.loadingMore}>
        {props.loading && !items.length && <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p>}
        {!props.loading && !items.length && (
          <div className="flex flex-col items-center gap-3 p-8 text-center text-sm text-[var(--pos-text-muted)]">
            <Inbox size={40} aria-hidden="true" />
            <p className="font-semibold">{t(filters.search || filters.chip !== 'all' || filters.day ? 'delivery.queue.emptyFiltered' : 'delivery.queue.empty')}</p>
            {filters.chip !== 'all' && <PosButton size="sm" onClick={() => setChip('all')}>{t('delivery.layout.showActive')}</PosButton>}
          </div>
        )}
        <ul className="m-0 list-none p-0" aria-label={t('delivery.queue.listLabel')}>
          {items.map((item) => <LayoutRow key={`${item.kind}:${item.id}`} item={item} {...props} selected={props.selectedKey === `${item.kind}:${item.id}`} />)}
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

function LayoutRow({ item, nowMs, alerts, selected, onSelect, money, stateLabel, reasonLabel }: Props & { item: WorklistItem; selected: boolean }) {
  const { t } = useI18n();
  const signal = evaluateSignal(item, nowMs, alerts);
  const SignalIcon = signalIcons[signal.tone];
  const ModeIcon = item.mode === 'pickup' ? ShoppingBag : Truck;
  const number = shortNumber(item.number) ?? t('delivery.card.noNumber');
  const guest = item.recipient.name || t(item.recipient.contact_status === 'not_provided' ? 'delivery.manual.anonymous' : 'delivery.card.noGuestName');
  // У проблемы сигнал — её текст (комментарий или причина), а не повтор плашки «Проблема».
  const problemText = signal.key === 'problem' && item.problem ? item.problem.comment || (item.problem.reason_code ? reasonLabel(item.problem.reason_code) : '') : '';
  const place = item.mode === 'pickup' ? t('delivery.layout.pickupLower') : item.recipient.address;
  const details = [
    item.number.source_name,
    item.totals ? money(item.totals.total_minor, item.totals.currency) : '',
    item.totals?.payment_state ? t(`delivery.card.paymentStates.${item.totals.payment_state}`) : '',
  ].filter(Boolean).join(' · ');
  const accent = item.state === 'problem' || item.pinned ? 'border-l-[var(--pos-status-danger)]'
    : selected ? 'border-l-[var(--pos-action-primary)]' : 'border-l-transparent';
  return (
    <li><button type="button" data-delivery-row={item.id} onClick={() => onSelect(item)} aria-current={selected ? 'true' : undefined} data-state={item.state} data-pinned={item.pinned || undefined}
      className={`flex min-h-16 w-full items-center gap-3 border-b border-l-4 border-b-[var(--pos-border)] px-3 py-3 text-left text-sm focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] ${accent} ${selected ? 'bg-[var(--pos-surface-raised)]' : 'bg-[var(--pos-surface)] hover:bg-[var(--pos-surface-raised)]'} ${item.state === 'completed' || item.state === 'cancelled' ? 'opacity-70' : ''}`}>
      <span className="w-16 shrink-0 text-xl font-bold tabular-nums">{number}</span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold">
          <ModeIcon size={14} className="shrink-0" aria-label={t(item.mode === 'pickup' ? 'delivery.pickupMode' : 'delivery.deliveryMode')} />
          <span className="truncate">{guest}{place ? ` · ${place}` : ''}</span>
        </span>
        {details && <span className="mt-0.5 block truncate text-xs text-[var(--pos-text-muted)]">{details}</span>}
        {item.number.external_ref && <span className="block truncate text-xs text-[var(--pos-text-muted)]">{t('delivery.card.externalNumber', { ref: item.number.external_ref })}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <DeliveryStatePill state={item.state} label={stateLabel(item.state)} />
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${signalText[signal.tone]}`}>
          <SignalIcon size={13} aria-hidden="true" />{problemText || t(`delivery.signal.${signal.key}`, { minutes: signal.minutes ?? 0 })}
        </span>
        {item.pending_price_approval && item.kind === 'fulfillment' && <span className="text-xs font-semibold text-[var(--pos-status-warning)]">{t('delivery.card.pendingPrice')}</span>}
      </span>
    </button></li>
  );
}
