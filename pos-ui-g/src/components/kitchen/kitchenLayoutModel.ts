import type { KitchenTicketAction } from '../../shared/api/client';
import type { BackendKitchenOrderQueueItem, BackendKitchenTicket } from '../../shared/api/schemas';

/**
 * Модель экранов «Очередь» и «Выдача» раскладки повара (design the original product change §2.7, макет v3).
 *
 * Карточки строятся по статусам тикетов, а не по вычисляемому `kitchen_order_status`:
 * заказ с одной выданной строкой backend помечает `partially_served`, и новые строки
 * такого заказа должны оставаться в очереди. Все функции чистые; переходы статусов
 * авторитетно проверяет backend (`POST /kitchen/tickets/{id}/{action}`).
 */

/** Пороги таймера карточки в минутах из макета v3; пороги из Cloud — the original product change. */
export const KITCHEN_TIMER_WARN_MINUTES = 10;
export const KITCHEN_TIMER_LATE_MINUTES = 15;

export type KitchenTimerLevel = 'ok' | 'warn' | 'late';

/** Чипы статусов очереди; «На паузе» — ручная пауза повара (`hold`), не пауза курса. */
export type KitchenStatusFilter = 'all' | 'new' | 'work' | 'hold';

/** `null` — все цеха; иначе значение `station_routing_key` (пустая строка — без цеха). */
export type KitchenStationFilter = string | null;

/** Шаг главной кнопки карточки; `resume` — действие `start` из паузы. */
export type KitchenPrimaryStep = 'accept' | 'start' | 'resume' | 'ready';

export interface KitchenPrimaryAction {
  step: KitchenPrimaryStep;
  action: KitchenTicketAction;
  ticketIds: string[];
  /** Действие касается не всех незавершённых строк — кнопка показывает счётчик. */
  partial: boolean;
}

export interface KitchenQueueCard {
  order: BackendKitchenOrderQueueItem;
  /** Незавершённые и готовые строки цеха в порядке backend. */
  lines: BackendKitchenTicket[];
  /** Выданные строки того же заказа: свёрнуты, доступен только возврат. */
  served: BackendKitchenTicket[];
  /** Статус карточки для метки: самый ранний незавершённый шаг. */
  status: BackendKitchenTicket['status'];
  /** Начало отсчёта таймера: создание самой ранней незавершённой строки. */
  startedAt: string;
  primary: KitchenPrimaryAction | null;
}

export interface KitchenReadyCard {
  order: BackendKitchenOrderQueueItem;
  ready: BackendKitchenTicket[];
  served: BackendKitchenTicket[];
}

const pendingStatuses: ReadonlyArray<BackendKitchenTicket['status']> = ['new', 'accepted', 'in_progress', 'hold', 'recall'];
const workStatuses: ReadonlyArray<BackendKitchenTicket['status']> = ['accepted', 'in_progress', 'recall'];
/** Порядок шагов для метки карточки: новое блюдо в заказе «в работе» не теряется. */
const statusOrder: ReadonlyArray<BackendKitchenTicket['status']> = ['new', 'accepted', 'recall', 'in_progress', 'hold'];

function isPending(ticket: BackendKitchenTicket) {
  return pendingStatuses.includes(ticket.status);
}

export function matchesStation(ticket: BackendKitchenTicket, station: KitchenStationFilter) {
  return station === null || (ticket.station_routing_key ?? '') === station;
}

/**
 * Цеха для чипов: различные `station_routing_key` незакрытых строк. Чипы показываются,
 * только если цехов больше одного; строки без цеха получают отдельный чип.
 */
export function kitchenStations(orders: BackendKitchenOrderQueueItem[]): string[] {
  const keys = new Set<string>();
  for (const order of orders) {
    for (const ticket of order.tickets ?? []) {
      if (ticket.status === 'served' || ticket.status === 'cancelled') continue;
      keys.add(ticket.station_routing_key ?? '');
    }
  }
  if (keys.size < 2) return [];
  return [...keys].sort((left, right) => {
    if (left === '') return 1;
    if (right === '') return -1;
    return left.localeCompare(right);
  });
}

/**
 * Главная кнопка по самому раннему незавершённому шагу (решение владельца 25.10.2026):
 * есть новые — «Принять», затем «Начать» для принятых и возвращённых, затем «Всё готово».
 * Пауза повара продолжается главной кнопкой, только когда других шагов не осталось.
 */
export function queuePrimaryAction(lines: BackendKitchenTicket[]): KitchenPrimaryAction | null {
  const pending = lines.filter(isPending);
  const pick = (statuses: ReadonlyArray<BackendKitchenTicket['status']>) => pending.filter((ticket) => statuses.includes(ticket.status));
  const steps: Array<[KitchenPrimaryStep, KitchenTicketAction, BackendKitchenTicket[]]> = [
    ['accept', 'accept', pick(['new'])],
    ['start', 'start', pick(['accepted', 'recall'])],
    ['ready', 'ready', pick(['in_progress'])],
    ['resume', 'start', pick(['hold'])],
  ];
  const found = steps.find(([, , targets]) => targets.length > 0);
  if (!found) return null;
  const [step, action, targets] = found;
  return { step, action, ticketIds: targets.map((ticket) => ticket.id), partial: targets.length < pending.length };
}

function earliest(tickets: BackendKitchenTicket[]) {
  return tickets.reduce((first, ticket) => (Date.parse(ticket.created_at) < Date.parse(first) ? ticket.created_at : first), tickets[0].created_at);
}

/** Карточки очереди: заказы, у которых в цехе есть незавершённые строки. */
export function buildQueueCards(orders: BackendKitchenOrderQueueItem[], station: KitchenStationFilter): KitchenQueueCard[] {
  const cards: KitchenQueueCard[] = [];
  for (const order of orders) {
    const tickets = (order.tickets ?? []).filter((ticket) => matchesStation(ticket, station));
    const pending = tickets.filter(isPending);
    if (pending.length === 0) continue;
    cards.push({
      order,
      lines: tickets.filter((ticket) => isPending(ticket) || ticket.status === 'ready'),
      served: tickets.filter((ticket) => ticket.status === 'served'),
      status: statusOrder.find((status) => pending.some((ticket) => ticket.status === status)) ?? 'new',
      startedAt: earliest(pending),
      primary: queuePrimaryAction(pending),
    });
  }
  return cards;
}

/** Карточки выдачи: заказы, у которых в цехе есть готовые строки. */
export function buildReadyCards(orders: BackendKitchenOrderQueueItem[], station: KitchenStationFilter): KitchenReadyCard[] {
  const cards: KitchenReadyCard[] = [];
  for (const order of orders) {
    const tickets = (order.tickets ?? []).filter((ticket) => matchesStation(ticket, station));
    const ready = tickets.filter((ticket) => ticket.status === 'ready');
    if (ready.length === 0) continue;
    cards.push({ order, ready, served: tickets.filter((ticket) => ticket.status === 'served') });
  }
  return cards;
}

export function cardMatchesStatus(card: KitchenQueueCard, filter: KitchenStatusFilter) {
  if (filter === 'all') return true;
  const statuses: ReadonlyArray<BackendKitchenTicket['status']> = filter === 'new' ? ['new'] : filter === 'hold' ? ['hold'] : workStatuses;
  return card.lines.some((ticket) => statuses.includes(ticket.status));
}

export function timerLevel(elapsedMs: number): KitchenTimerLevel {
  const minutes = elapsedMs / 60_000;
  if (minutes >= KITCHEN_TIMER_LATE_MINUTES) return 'late';
  if (minutes >= KITCHEN_TIMER_WARN_MINUTES) return 'warn';
  return 'ok';
}

/** Таймер в формате мм:сс; после часа минуты продолжают расти, как в макете. */
export function formatTimer(elapsedMs: number) {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Сдвиг часов терминала относительно Edge: backend отдаёт `elapsed_seconds` от `created_at`
 * на момент ответа, поэтому таймеры не зависят от неверных часов планшета.
 */
export function serverClockOffsetMs(orders: BackendKitchenOrderQueueItem[], receivedAtMs: number) {
  const order = orders.find((item) => !Number.isNaN(Date.parse(item.created_at)));
  if (!order) return 0;
  return receivedAtMs - (Date.parse(order.created_at) + (order.elapsed_seconds ?? 0) * 1000);
}

export interface KitchenQueueCounters {
  newCards: number;
  workCards: number;
  holdCards: number;
  lateCards: number;
}

/** Счётчики полосы показателей: карточки цеха, а не строки. */
export function queueCounters(cards: KitchenQueueCard[], serverNowMs: number): KitchenQueueCounters {
  return {
    newCards: cards.filter((card) => cardMatchesStatus(card, 'new')).length,
    workCards: cards.filter((card) => cardMatchesStatus(card, 'work')).length,
    holdCards: cards.filter((card) => cardMatchesStatus(card, 'hold')).length,
    lateCards: cards.filter((card) => timerLevel(serverNowMs - Date.parse(card.startedAt)) === 'late').length,
  };
}

export interface KitchenBoard {
  stations: string[];
  /** Выбранный цех; исчезнувший из очереди цех сбрасывается на «Все цеха». */
  station: KitchenStationFilter;
  queueCards: KitchenQueueCard[];
  readyCards: KitchenReadyCard[];
}

/** Общая сводка для экранов «Очередь»/«Выдача» и бейджей нижней навигации. */
export function kitchenBoard(orders: BackendKitchenOrderQueueItem[], station: KitchenStationFilter): KitchenBoard {
  const stations = kitchenStations(orders);
  const effective = station !== null && stations.includes(station) ? station : null;
  return { stations, station: effective, queueCards: buildQueueCards(orders, effective), readyCards: buildReadyCards(orders, effective) };
}
