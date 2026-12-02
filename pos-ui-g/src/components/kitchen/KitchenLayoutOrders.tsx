import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, ClipboardList, MoreHorizontal, PackageCheck, RefreshCcw, Undo2 } from 'lucide-react';

import type { KitchenTicketAction } from '../../shared/api/client';
import type { BackendKitchenTicket } from '../../shared/api/schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosBanner, PosButton, PosEmptyState, PosIconButton, PosInlineStatusBadge, PosSelectableChip, PosSkeleton } from '../../shared/ui';
import Popover from '../../shared/ui/Popover';
import { actionLabel, kitchenTicketActions, ticketStatusLabel } from './kitchenHelpers';
import {
  cardMatchesStatus,
  formatTimer,
  kitchenBoard,
  queueCounters,
  serverClockOffsetMs,
  timerLevel,
  type KitchenQueueCard,
  type KitchenReadyCard,
  type KitchenStationFilter,
  type KitchenStatusFilter,
  type KitchenTimerLevel,
} from './kitchenLayoutModel';
import type { KitchenOrderQueueState, KitchenTicketStep } from './useKitchenOrderQueue';

type BoardView = 'queue' | 'ready';

const timerStyles: Record<KitchenTimerLevel, string> = {
  ok: 'text-[var(--pos-status-success)] bg-[var(--pos-success-soft)]',
  warn: 'text-[var(--pos-status-warning)] bg-[var(--pos-warning-soft)]',
  late: 'text-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)]',
};

const cardAccent: Partial<Record<BackendKitchenTicket['status'], string>> = {
  new: 'border-t-[var(--pos-status-info)]',
  accepted: 'border-t-[var(--pos-status-info)]',
  recall: 'border-t-[var(--pos-status-info)]',
  in_progress: 'border-t-[var(--pos-status-warning)]',
  hold: 'border-t-[var(--pos-border-strong)]',
};

const statusVariant: Partial<Record<BackendKitchenTicket['status'], 'info' | 'warning' | 'neutral'>> = {
  new: 'info',
  accepted: 'info',
  recall: 'info',
  in_progress: 'warning',
  hold: 'neutral',
};

const statusFilters: KitchenStatusFilter[] = ['all', 'new', 'work', 'hold'];

/** Часы терминала, обновляемые раз в секунду, для таймеров карточек. */
function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function orderTitle(card: { order: KitchenQueueCard['order'] }, fallback: string) {
  return card.order.table_name || card.order.edge_order_id || card.order.order_id || fallback;
}

/**
 * Очередь и выдача раскладки повара по макету v3 (design the original product change §2.7).
 *
 * Карточка заказа: таймер, строки «количество · блюдо · курс · комментарий», нажатие на
 * готовящуюся строку отмечает её готовой, одна главная кнопка по самому раннему шагу.
 * Пауза, отмена и возврат — в меню «⋯» каждой строки (решение владельца 25.10.2026), то
 * есть доступны все действия текущего KDS. Цех выбирает shell: он общий для двух вкладок.
 */
export function KitchenLayoutOrders({
  view,
  queue,
  station,
  onStationChange,
}: {
  view: BoardView;
  queue: KitchenOrderQueueState;
  station: KitchenStationFilter;
  onStationChange: (station: KitchenStationFilter) => void;
}) {
  const { t } = useI18n();
  const now = useNow(1000);
  const [statusFilter, setStatusFilter] = useState<KitchenStatusFilter>('all');
  const board = kitchenBoard(queue.orders, station);
  const serverNow = now - serverClockOffsetMs(queue.orders, queue.receivedAt || now);
  const counters = queueCounters(board.queueCards, serverNow);
  // Чип «На паузе» есть, только пока в цехе есть пауза; иначе фильтр возвращается к «Все».
  const filters = statusFilters.filter((filter) => filter !== 'hold' || counters.holdCards > 0);
  const filter = filters.includes(statusFilter) ? statusFilter : 'all';
  const queueCards = board.queueCards.filter((card) => cardMatchesStatus(card, filter));
  const disabled = queue.busy || !queue.canChange;
  const run = (steps: KitchenTicketStep[]) => { void queue.runActions(steps); };
  const runOne = (ticketId: string, action: KitchenTicketAction) => run([{ ticketId, action }]);

  if (!queue.canView) {
    return <div className="flex-1 p-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>;
  }

  return (
    <div id={`kds-board-${view}`} className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--pos-bg)]">
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
        {board.stations.length > 0 && (
          <div role="group" aria-label={t('kitchen.board.stations')} className="flex flex-wrap gap-2">
            <PosSelectableChip id="kds-station-all" active={board.station === null} onClick={() => onStationChange(null)}>{t('kitchen.board.allStations')}</PosSelectableChip>
            {board.stations.map((key, index) => (
              <PosSelectableChip key={key || '-'} id={`kds-station-${index}`} active={board.station === key} onClick={() => onStationChange(key)}>
                {key || t('kitchen.board.noStation')}
              </PosSelectableChip>
            ))}
          </div>
        )}
        <div className="ml-auto flex items-center gap-4">
          {view === 'queue' && (
            <div id="kds-counters" className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-[var(--pos-text-muted)]">
              <span><b className="text-base text-[var(--pos-text-primary)] tabular-nums">{counters.newCards}</b> {t('kitchen.board.counters.new')}</span>
              <span><b className="text-base text-[var(--pos-text-primary)] tabular-nums">{counters.workCards}</b> {t('kitchen.board.counters.work')}</span>
              <span className={counters.lateCards > 0 ? 'text-[var(--pos-status-danger)]' : ''}><b className="text-base tabular-nums">{counters.lateCards}</b> {t('kitchen.board.counters.late')}</span>
            </div>
          )}
          <PosIconButton id="kds-refresh" label={t('kitchen.refresh')} variant="ghost" disabled={queue.loading || queue.busy} onClick={() => void queue.refresh()} icon={<RefreshCcw className="h-5 w-5" />} />
        </div>
      </div>
      {view === 'queue' && (
        <div role="group" aria-label={t('kitchen.board.statuses')} className="flex flex-wrap gap-2 px-4 pt-2">
          {filters.map((item) => (
            <PosSelectableChip key={item} id={`kds-filter-${item}`} active={filter === item} onClick={() => setStatusFilter(item)}>
              {t(`kitchen.board.filters.${item}`)}
            </PosSelectableChip>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-auto p-4 pos-scrollbar-thin">
        {queue.loading && queue.orders.length === 0 ? (
          <PosSkeleton type="grid" />
        ) : view === 'queue' ? (
          queueCards.length === 0 ? (
            <PosEmptyState
              title={board.queueCards.length === 0 ? t('kitchen.emptyQueue') : t('kitchen.board.emptyFiltered')}
              description={t('kitchen.board.emptyQueueHint')}
              icon={<ClipboardList className="h-10 w-10" />}
            />
          ) : (
            <div className="grid items-start gap-3 grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
              {queueCards.map((card) => (
                <QueueCard key={card.order.order_id} card={card} serverNow={serverNow} disabled={disabled} onRun={run} onAction={runOne} />
              ))}
            </div>
          )
        ) : board.readyCards.length === 0 ? (
          <PosEmptyState title={t('kitchen.emptyReady')} description={t('kitchen.board.emptyReadyHint')} icon={<PackageCheck className="h-10 w-10" />} />
        ) : (
          <div className="grid items-start gap-3 grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
            {board.readyCards.map((card) => (
              <ReadyCard key={card.order.order_id} card={card} disabled={disabled} onRun={run} onAction={runOne} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function QueueCard({
  card,
  serverNow,
  disabled,
  onRun,
  onAction,
}: {
  card: KitchenQueueCard;
  serverNow: number;
  disabled: boolean;
  onRun: (steps: KitchenTicketStep[]) => void;
  onAction: (ticketId: string, action: KitchenTicketAction) => void;
}) {
  const { t, messages } = useI18n();
  const elapsed = serverNow - Date.parse(card.startedAt);
  const time = formatTimer(elapsed);
  const primary = card.primary;
  const primaryLabel = primary ? t(`kitchen.board.primary.${primary.step}`) : '';
  return (
    <article id={`kds-card-${card.order.order_id}`} className={`flex flex-col overflow-hidden rounded-[var(--pos-radius-panel)] border border-t-4 border-[var(--pos-border)] bg-[var(--pos-surface)] ${cardAccent[card.status] ?? ''}`}>
      <header className="flex items-start justify-between gap-3 border-b border-[var(--pos-border)] px-4 py-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-bold text-[var(--pos-text-primary)]">{orderTitle(card, t('kitchen.tableFallback'))}</h3>
          <PosInlineStatusBadge variant={statusVariant[card.status] ?? 'neutral'} className="mt-1">{ticketStatusLabel(messages, card.status)}</PosInlineStatusBadge>
        </div>
        <span
          className={`shrink-0 rounded-[var(--pos-radius-control)] px-2 py-1 text-xl font-bold tabular-nums ${timerStyles[timerLevel(elapsed)]}`}
          aria-label={t('kitchen.board.timer', { time })}
        >
          {time}
        </span>
      </header>
      <ul>
        {card.lines.map((ticket) => (
          <TicketLine key={ticket.id} ticket={ticket} cardStatus={card.status} disabled={disabled} onAction={onAction} />
        ))}
      </ul>
      <ServedLines orderId={card.order.order_id} served={card.served} disabled={disabled} onAction={onAction} />
      {primary && (
        <div className="border-t border-[var(--pos-border)] p-3">
          <PosButton
            id={`kds-primary-${card.order.order_id}`}
            fullWidth
            variant={primary.step === 'ready' ? 'primary' : 'secondary'}
            disabled={disabled}
            icon={<Check className="h-5 w-5" />}
            onClick={() => onRun(primary.ticketIds.map((ticketId) => ({ ticketId, action: primary.action })))}
          >
            {primary.partial ? t('kitchen.board.primaryCount', { label: primaryLabel, count: primary.ticketIds.length }) : primaryLabel}
          </PosButton>
        </div>
      )}
    </article>
  );
}

function ReadyCard({
  card,
  disabled,
  onRun,
  onAction,
}: {
  card: KitchenReadyCard;
  disabled: boolean;
  onRun: (steps: KitchenTicketStep[]) => void;
  onAction: (ticketId: string, action: KitchenTicketAction) => void;
}) {
  const { t } = useI18n();
  const all = (action: KitchenTicketAction) => onRun(card.ready.map((ticket) => ({ ticketId: ticket.id, action })));
  return (
    <article id={`kds-ready-${card.order.order_id}`} className="flex flex-col overflow-hidden rounded-[var(--pos-radius-panel)] border border-t-4 border-[var(--pos-border)] border-t-[var(--pos-status-success)] bg-[var(--pos-surface)]">
      <header className="flex items-start justify-between gap-3 border-b border-[var(--pos-border)] px-4 py-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-bold text-[var(--pos-text-primary)]">{orderTitle(card, t('kitchen.tableFallback'))}</h3>
          <div className="text-sm text-[var(--pos-text-muted)]">{t('kitchen.board.readyHint')}</div>
        </div>
        <PosInlineStatusBadge variant="success" className="shrink-0">{t('kitchen.board.readyBadge')}</PosInlineStatusBadge>
      </header>
      <ul>
        {card.ready.map((ticket) => (
          <TicketLine key={ticket.id} ticket={ticket} cardStatus="ready" disabled={disabled} onAction={onAction} plain />
        ))}
      </ul>
      <ServedLines orderId={card.order.order_id} served={card.served} disabled={disabled} onAction={onAction} />
      <div className="grid grid-cols-2 gap-2 border-t border-[var(--pos-border)] p-3">
        <PosButton id={`kds-recall-${card.order.order_id}`} disabled={disabled} icon={<Undo2 className="h-5 w-5" />} onClick={() => all('recall')}>
          {t('kitchen.board.recall')}
        </PosButton>
        <PosButton id={`kds-serve-${card.order.order_id}`} variant="primary" disabled={disabled} icon={<Check className="h-5 w-5" />} onClick={() => all('serve')}>
          {t('kitchen.board.serve')}
        </PosButton>
      </div>
    </article>
  );
}

/** Выданные строки свёрнуты в одну строку: из них доступен только возврат. */
function ServedLines({
  orderId,
  served,
  disabled,
  onAction,
}: {
  orderId: string;
  served: BackendKitchenTicket[];
  disabled: boolean;
  onAction: (ticketId: string, action: KitchenTicketAction) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (served.length === 0) return null;
  return (
    <div className="border-t border-[var(--pos-border)]">
      <button
        id={`kds-served-${orderId}`}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="min-h-12 w-full px-4 text-left text-sm font-semibold text-[var(--pos-text-muted)] hover:text-[var(--pos-text-primary)]"
      >
        {t('kitchen.board.servedLines', { count: served.length })}
      </button>
      {open && (
        <ul>
          {served.map((ticket) => (
            <TicketLine key={ticket.id} ticket={ticket} cardStatus="served" disabled={disabled} onAction={onAction} plain />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Строка тикета: нажатие отмечает готовой строку в статусе «готовится» (`ready`);
 * остальные переходы — в меню «⋯» по таблице `kitchenTicketActions`.
 */
function TicketLine({
  ticket,
  cardStatus,
  disabled,
  onAction,
  plain = false,
}: {
  ticket: BackendKitchenTicket;
  cardStatus: BackendKitchenTicket['status'];
  disabled: boolean;
  onAction: (ticketId: string, action: KitchenTicketAction) => void;
  /** Строка выдачи: без кружка готовности и без зачёркивания. */
  plain?: boolean;
}) {
  const { t, messages } = useI18n();
  const tappable = ticket.status === 'in_progress';
  const done = !plain && ticket.status === 'ready';
  const muted = ticket.status === 'served';
  const showStatus = !done && ticket.status !== cardStatus;
  const body = (
    <>
      {!plain && (
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${done
            ? 'border-[var(--pos-status-success)] bg-[var(--pos-status-success)] text-[var(--pos-on-action)]'
            : tappable ? 'border-[var(--pos-text-secondary)]' : 'border-dashed border-[var(--pos-border-strong)]'}`}
        >
          {done && <Check className="h-4 w-4" />}
        </span>
      )}
      <span className={`shrink-0 text-lg font-bold tabular-nums ${done || muted ? 'text-[var(--pos-text-muted)] line-through' : 'text-[var(--pos-text-primary)]'}`}>{ticket.quantity}×</span>
      <span className="min-w-0 flex-1">
        <span className={`block break-words text-[19px] font-semibold leading-snug ${done || muted ? 'text-[var(--pos-text-muted)] line-through' : 'text-[var(--pos-text-primary)]'}`}>{ticket.name}</span>
        {(ticket.course || showStatus) && (
          <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--pos-text-muted)]">
            {ticket.course && <span>{t('common.course')} {ticket.course}</span>}
            {showStatus && <PosInlineStatusBadge variant={statusVariant[ticket.status] ?? 'neutral'}>{ticketStatusLabel(messages, ticket.status)}</PosInlineStatusBadge>}
          </span>
        )}
        {ticket.comment && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-[var(--pos-radius-control)] bg-[var(--pos-warning-soft)] px-2 py-1 text-sm font-semibold text-[var(--pos-status-warning)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="break-words">{ticket.comment}</span>
          </span>
        )}
      </span>
    </>
  );
  return (
    <li id={`kds-line-${ticket.id}`} className="flex items-stretch border-t border-[var(--pos-border)] first:border-t-0">
      {tappable ? (
        <button
          id={`kds-line-ready-${ticket.id}`}
          type="button"
          disabled={disabled}
          aria-label={t('kitchen.board.markReady', { name: ticket.name })}
          onClick={() => onAction(ticket.id, 'ready')}
          className="flex min-h-12 min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left hover:bg-[var(--pos-surface-raised)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3">{body}</div>
      )}
      <TicketMenu ticket={ticket} disabled={disabled} onAction={onAction} />
    </li>
  );
}

function TicketMenu({
  ticket,
  disabled,
  onAction,
}: {
  ticket: BackendKitchenTicket;
  disabled: boolean;
  onAction: (ticketId: string, action: KitchenTicketAction) => void;
}) {
  const { t, messages } = useI18n();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const actions = kitchenTicketActions[ticket.status] ?? [];
  if (actions.length === 0) return null;
  return (
    <>
      <button
        ref={anchorRef}
        id={`kds-line-menu-${ticket.id}`}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('kitchen.board.lineActions', { name: ticket.name })}
        onClick={() => setOpen((value) => !value)}
        className="flex w-12 shrink-0 items-center justify-center text-[var(--pos-text-muted)] hover:bg-[var(--pos-surface-raised)] hover:text-[var(--pos-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      <Popover
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
        role="menu"
        align="end"
        className="min-w-48 rounded-[var(--pos-radius-control)] border border-[var(--pos-border-strong)] bg-[var(--pos-surface)] p-1 shadow-xl"
      >
        {actions.map((action) => (
          <button
            key={action}
            id={`kds-line-${ticket.id}-${action}`}
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); onAction(ticket.id, action); }}
            className={`flex min-h-12 w-full items-center rounded-[var(--pos-radius-control)] px-4 text-left font-semibold hover:bg-[var(--pos-surface-raised)] ${action === 'cancel' ? 'text-[var(--pos-status-danger)]' : 'text-[var(--pos-text-primary)]'}`}
          >
            {actionLabel(messages, action)}
          </button>
        ))}
      </Popover>
    </>
  );
}
