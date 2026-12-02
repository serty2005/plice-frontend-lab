import { intlLocale } from '../../shared/dateTime';
import { ExternalPaymentsPanel } from './ExternalPaymentsPanel';
import { CancelReasonPicker, cancelReasonName, isCancelReasonComplete } from './CancelReasonPicker';
import { DeliveryCardSummary, type CardAction } from './DeliveryCardSummary';
import type { GuestProfile } from '../../shared/api/schemas';
import { DeliveryPrepControl } from './DeliveryPrepControl';
import { DeliveryQueue } from './DeliveryQueue';
import { DeliveryCardFooter, DeliveryLayoutCard } from './DeliveryLayoutCard';
import { DeliveryLayoutQueue } from './DeliveryLayoutQueue';
import { deliveryErrorKey, isDefinitiveRejection } from './deliveryErrors';
import { useDeliveryWorklist } from './useDeliveryWorklist';
import { isClosedState, mainAction, secondaryActions } from './worklistLogic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Pencil, Plus, RefreshCw, ShoppingBag, Truck } from 'lucide-react';

import { useInfoCenter } from '../../context/InfoCenterContext';
import { useOrder } from '../../features/order/useOrder';
import { useCash } from '../../features/cash/useCash';
import { useCheckout } from '../../features/checkout/useCheckout';
import { usePayment } from '../../features/payment/usePayment';
import { usePricing } from '../../features/pricing/usePricing';
import { PaymentDialog } from '../../shared/dialogs/PaymentDialog';
import { useAuth } from '../../features/auth/useAuth';
import { useExchange } from '../../features/exchange/useExchange';
import { useReference } from '../../features/reference/useReference';
import {
  type AmendmentPriceApproval,
  type CancelReasonInput,
  type DeliveryCancelReason,
  type DeliveryBasketSnapshot,
  type DeliveryFulfillment,
  type DeliveryFulfillmentView,
  type DeliveryIntake,
  type DeliveryRecipient,
  type WorklistItem,
  recipientSchema,
  manualCreateExtrasSchema,
  type ManualOrderLine,
  type DeliverySettings,
} from '../../shared/api/deliverySchemas';
import { ApiError, createApiClient, nextCommandId } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor } from '../../shared/money';
import { PosBanner, PosButton, PosDialog, PosIconButton, PosInlineStatusBadge, PosSelectableChip, PosSearchInput } from '../../shared/ui';
import { permissions } from '../../types';

export type DeliveryView = 'queue' | 'finance';
type View = DeliveryView;
type Choice = { kind: 'accept' | 'reject' | 'intake-price' | 'amend-approve' | 'amend-reject' | 'action'; id: string; action?: string };
type ManualMode = 'delivery' | 'pickup';
type PendingManual = { commandId: string; mode: ManualMode; recipient: DeliveryRecipient; readyAt: string; asap?: boolean; lines?: ManualOrderLine[]; guestProfileId?: string };
// Ссылка на открытую карточку: достаточно идентификаторов, чтобы перечитать её после изменения.
type SelectedRef = { kind: 'intake' | 'fulfillment'; id: string; orderId: string };

// Интервал перерисовки таймеров строк (транспортная частота, не бизнес-порог): время считается от серверного.
const CLOCK_TICK_MS = 15_000;

const fieldClass = 'w-full min-h-12 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';
const labelClass = 'block text-xs font-semibold text-[var(--pos-text-secondary)] mb-1';
const panelClass = 'min-h-0 overflow-y-auto rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)]';

const safeErrorKey = deliveryErrorKey;

function localTimeInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// Payload с PII живёт только в текущей вкладке; долговечно хранится лишь ID
// неразрешённой команды, чтобы новый create не получил другой command_id.
function readPendingManual(key: string): PendingManual | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const candidate = value as Record<string, unknown>;
    const recipient = recipientSchema.safeParse(candidate.recipient);
    const extras = manualCreateExtrasSchema.safeParse(candidate);
    if (!extras.success) return null;
    if (typeof candidate.commandId !== 'string' || !candidate.commandId ||
        typeof candidate.readyAt !== 'string' || Number.isNaN(Date.parse(candidate.readyAt)) || !recipient.success) return null;
    return { commandId: candidate.commandId, mode: candidate.mode === 'pickup' ? 'pickup' : 'delivery', readyAt: candidate.readyAt, recipient: recipient.data, ...extras.data };
  } catch {
    return null;
  }
}

function readPendingManualId(key: string): string {
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

/** Единая очередь доставки и самовывоза: заявки и исполнения читает backend, UI хранит только введённый draft;
 * версии, деньги и состояния передаёт backend, а после неизвестного результата нужна явная сверка. */
/** Счётчики очереди для подзаголовка шапки раскладки «Доставка»: приходят от backend. */
export type DeliveryQueueSummary = { active: number; needsDecision: number };

// fixedView задаёт раскладка роли «Доставка»: Очередь и Расчёты — вкладки shell. layout включает
// компоновку макета v3 (design the original product change §2.7); без него раздел прежний, в том числе в «Ещё».
export function POSDeliverySection({ notificationTarget, onOpened, onEditOrder, unreadKeys = [], view: fixedView, layout = false, onSummary }: { onEditOrder?: (target: SelectedRef & { system: boolean }) => void; notificationTarget?: SelectedRef | null; onOpened?: (kind: 'intake' | 'fulfillment', id: string, orderId?: string) => void; unreadKeys?: string[]; view?: DeliveryView; layout?: boolean; onSummary?: (summary: DeliveryQueueSummary | null) => void } = {}) {
  const { authSnapshot, currentOperator, entitlements } = useAuth();
  const manualStorageKey = `mh-pos.dg09.manual.${authSnapshot.nodeDeviceId}.${authSnapshot.restaurantId}.${authSnapshot.clientDeviceId}.${authSnapshot.actorEmployeeId}`;
  // Поздний ответ команды не должен менять экран другой сессии или её данные.
  const manualScope = JSON.stringify([authSnapshot.nodeDeviceId, authSnapshot.restaurantId, authSnapshot.clientDeviceId, authSnapshot.actorEmployeeId, authSnapshot.sessionId, currentOperator?.permissions.includes(permissions.DELIVERY_CREATE), entitlements.delivery, entitlements.guests]);
  const manualAccessRef = useRef({ key: manualScope, active: true, generation: 0 });
  if (manualAccessRef.current.key !== manualScope) manualAccessRef.current = { key: manualScope, active: true, generation: 0 };
  const manualAccess = manualAccessRef.current;
  useEffect(() => {
    manualAccess.active = true; manualAccess.generation += 1;
    return () => { manualAccess.active = false; };
  }, [manualAccess]);
  const isManualAccessCurrent = (generation: number) => manualAccessRef.current === manualAccess && manualAccess.active && manualAccess.generation === generation;
  const { currencySettings } = useReference();
  const { currentOrder, selectActiveOrder, tableModeEnabled } = useOrder();
  const { cashSession } = useCash();
  const checkout = useCheckout();
  const { paymentMethods } = usePayment();
  const { currentOrderPricingReady } = usePricing();
  const [paymentOrderId, setPaymentOrderId] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [precheckBusy, setPrecheckBusy] = useState(false);
  const { t, locale } = useI18n();
  const { pushNotification } = useInfoCenter();
  const { subscribeInvalidation } = useExchange();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [selectedView, setView] = useState<View>('queue');
  const view = fixedView ?? selectedView;
  const worklist = useDeliveryWorklist(api, subscribeInvalidation, view === 'queue');
  const [financeFulfillments, setFinanceFulfillments] = useState<DeliveryFulfillment[]>([]);
  const [menu, setMenu] = useState<Awaited<ReturnType<typeof api.listMenuItems>>>([]);
  const [selectedRef, setSelectedRef] = useState<SelectedRef | null>(null);
  const [selectedRow, setSelectedRow] = useState<WorklistItem | null>(null);
  const [selected, setSelected] = useState<DeliveryFulfillment | null>(null);
  const [selectedIntake, setSelectedIntake] = useState<DeliveryIntake | null>(null);
  const [approval, setApproval] = useState<AmendmentPriceApproval | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [history, setHistory] = useState<DeliveryFulfillmentView | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualInstructions, setManualInstructions] = useState('');
  const [manualGuestID, setManualGuestID] = useState('');
  const [guestQuery, setGuestQuery] = useState('');
  const [guestResults, setGuestResults] = useState<GuestProfile[]>([]);
  const [guestStatus, setGuestStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [manualLines, setManualLines] = useState<ManualOrderLine[]>([]);
  const [manualAsap, setManualAsap] = useState(true);
  const [manualSettings, setManualSettings] = useState<DeliverySettings | null>(null);
  const [manualMode, setManualMode] = useState<ManualMode>('delivery');
  const [manualReadyAt, setManualReadyAt] = useState('');
  const [pendingManual, setPendingManual] = useState<PendingManual | null>(null);
  const [pendingManualId, setPendingManualId] = useState('');
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const selectionEpoch = useRef(0);
  const [basket, setBasket] = useState<DeliveryBasketSnapshot | null>(null);
  const [orderLines, setOrderLines] = useState<Awaited<ReturnType<typeof api.getOrder>>['lines']>([]);
  const [basketLoading, setBasketLoading] = useState(false);
  const [syncState, setSyncState] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [readyInput, setReadyInput] = useState('');
  const [reason, setReason] = useState('');
  // Причины отмены/отказа/проблемы выбираются из справочника Cloud; свободный текст — только комментарий.
  const [reasons, setReasons] = useState<DeliveryCancelReason[]>([]);
  const [reasonInput, setReasonInput] = useState<CancelReasonInput>({ code: '', comment: '' });
  const [managerPin, setManagerPin] = useState('');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState('');
  const [unknownOutcome, setUnknownOutcome] = useState(false);
  // Таймеры строк идут от серверного времени ответа очереди, а не от часов терминала.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), CLOCK_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);
  const nowMs = clock + worklist.offsetMs;
  const summaryRef = useRef(onSummary);
  summaryRef.current = onSummary;
  const activeCount = worklist.counters?.active;
  const decisionCount = worklist.counters?.needs_decision;
  useEffect(() => {
    if (!layout || view !== 'queue') return;
    summaryRef.current?.(activeCount === undefined || decisionCount === undefined ? null : { active: activeCount, needsDecision: decisionCount });
  }, [activeCount, decisionCount, layout, view]);

  // Результат операции показывает центр уведомлений терминала: постоянной плашки в разделе нет.
  const notify = (messageKey: string) => pushNotification({
    id: `delivery-${messageKey}`, level: 'success', scope: 'shell', page: 'delivery', title: t('delivery.title'), message: t(messageKey), source: 'delivery',
  });
  const resetManualForm = () => {
    setManualName('');
    setManualPhone('');
    setManualAddress('');
    setManualMode('delivery');
    setManualReadyAt('');
    setManualInstructions(''); setManualGuestID(''); setGuestQuery(''); setGuestResults([]);
    setManualLines([]); setManualAsap(true);
  };

  useEffect(() => {
    setPendingManual(null);
    setPendingManualId('');
    setManualConfirmed(false);
    setShowManualForm(false);
    setBusy(false);
    setUnknownOutcome(false);
    setManualName('');
    setManualPhone('');
    setManualAddress('');
    setManualMode('delivery');
    setManualReadyAt('');
    if (!authSnapshot.nodeDeviceId || !authSnapshot.restaurantId || !authSnapshot.clientDeviceId || !authSnapshot.actorEmployeeId) return;
    const storedId = readPendingManualId(manualStorageKey);
    const stored = readPendingManual(manualStorageKey);
    if (!storedId) return;
    setPendingManualId(storedId);
    if (stored?.commandId === storedId) {
      setPendingManual(stored);
      setManualName(stored.recipient.display_name);
      setManualPhone(stored.recipient.contacts.find((contact) => contact.kind === 'phone')?.value ?? '');
      setManualAddress(stored.recipient.address?.formatted ?? '');
      setManualMode(stored.mode);
      setManualInstructions(stored.recipient.address?.instructions ?? '');
      setManualAsap(stored.asap ?? false); setManualLines(stored.lines ?? []); setManualGuestID(stored.guestProfileId ?? '');
      setManualReadyAt(localTimeInput(stored.readyAt));
    }
    setShowManualForm(true);
    setUnknownOutcome(true);
  }, [manualScope, manualStorageKey]);

  const money = (minor: number, currency: string) => currencySettings.code === currency
    ? formatMoneyMinor(minor, currencySettings) : `${minor} ${currency}`;
  const when = (value: string) => new Date(value).toLocaleString(intlLocale(locale), { dateStyle: 'short', timeStyle: 'short' });
  const stateLabel = (state: string) => {
    const known: Record<string, string> = {
      scheduled: 'delivery.states.scheduled', preparing: 'delivery.states.preparing', ready: 'delivery.states.ready',
      handed_over: 'delivery.states.handedOver', completed: 'delivery.states.completed', problem: 'delivery.states.problem',
      cancelled: 'delivery.states.cancelled', awaiting_operator: 'delivery.states.awaitingOperator',
      awaiting_price_approval: 'delivery.states.awaitingPrice', pending: 'delivery.states.pending',
      unknown: 'delivery.states.unknown', diverged: 'delivery.states.diverged', synced: 'delivery.states.synced',
      applied: 'delivery.states.applied', succeeded: 'delivery.states.applied',
      duplicate: 'delivery.states.duplicate',
      superseded: 'delivery.states.superseded', rejected: 'delivery.states.rejected', expired: 'delivery.states.expired',
      reconciliation_required: 'delivery.states.reconciliation', awaiting_action: 'delivery.states.pending',
    };
    return t(known[state] ?? 'delivery.states.unknown');
  };
  const factKindLabel = (kind: string) => {
    const known: Record<string, string> = {
      assigned: 'delivery.history.kinds.assigned', en_route_to_pickup: 'delivery.history.kinds.en_route_to_pickup',
      arrived: 'delivery.history.kinds.arrived', unassigned: 'delivery.history.kinds.unassigned',
      picked_up: 'delivery.history.kinds.picked_up', delivered: 'delivery.history.kinds.delivered',
      problem: 'delivery.history.kinds.problem',
    };
    return t(known[kind] ?? 'delivery.states.unknown');
  };

  // Меню и справочник причин читаются один раз: очередь их не содержит.
  useEffect(() => {
    void Promise.allSettled([api.listMenuItems(), api.listDeliveryCancelReasons()]).then(([menuResult, reasonsResult]) => {
      if (menuResult.status === 'fulfilled') setMenu(menuResult.value);
      if (reasonsResult.status === 'fulfilled') setReasons(reasonsResult.value);
    });
  }, [api]);
  // Режим «Расчёты» работает с активными исполнениями; список читается при входе в режим.
  useEffect(() => {
    if (view !== 'finance') return;
    void api.listActiveDeliveryFulfillments().then(setFinanceFulfillments).catch((error) => setErrorKey(safeErrorKey(error)));
  }, [api, view]);
  // Каждое новое диалоговое окно действия начинает с пустого выбора причины.
  useEffect(() => { setReasonInput({ code: '', comment: '' }); }, [choice]);

  const selectedKey = selectedRef ? `${selectedRef.kind}:${selectedRef.id}` : '';
  const queueRow = worklist.items.find((item) => `${item.kind}:${item.id}` === selectedKey);
  const cardRow = selectedRow && `${selectedRow.kind}:${selectedRow.id}` === selectedKey ? selectedRow : null;
  const listItem = queueRow && (!cardRow || queueRow.version >= cardRow.version) ? queueRow : cardRow ?? queueRow ?? null;
  const manualPermission = currentOperator?.permissions.includes(permissions.DELIVERY_CREATE) === true;
  const newDeliveryAllowed = entitlements.delivery === true && entitlements.guests === true;
  const newSystemAllowed = newDeliveryAllowed && entitlements['cloud-subscription'] === true;
  const canCreateManual = newDeliveryAllowed && manualPermission;
  const guestViewAllowed = entitlements.guests === true && currentOperator?.permissions.includes(permissions.GUESTS_VIEW) === true;
  const guestCreateAllowed = entitlements.guests === true && currentOperator?.permissions.includes(permissions.GUESTS_MANAGE) === true;
  const compositionAllowed = currentOperator?.permissions.includes(permissions.ORDER_ADD_LINE) === true;
  const commercialAllowed = history?.commercial_changes_allowed === true && (selected?.origin === 'system' ? newSystemAllowed : newDeliveryAllowed);
  const completionAllowed = history?.completion_allowed === true;
  const recipientAllowed = history?.recipient_change_allowed === true;
  const readyChangeAllowed = commercialAllowed && selected?.origin === 'system' && !!selected && ['scheduled', 'preparing'].includes(selected.state);
  const choiceAllowed = (!choice || !['accept', 'intake-price', 'amend-approve'].includes(choice.kind) || newSystemAllowed)
    && (choice?.kind !== 'action' || completionAllowed || ['cancel', 'report_problem'].includes(choice.action ?? ''));
  // Отказ заявки, отмена и проблема исполнения требуют причину из справочника; backend проверяет её повторно.
  const needsCatalogReason = choice?.kind === 'reject' || (choice?.kind === 'action' && ['cancel', 'report_problem'].includes(choice.action ?? ''));
  const catalogReasonComplete = isCancelReasonComplete(reasons, reasonInput);
  // Оплаченный заказ нельзя «отменить деньгами»: диалог предупреждает, что возврат оформляется отдельно.
  const paidCancelWarning = choice?.kind === 'action' && choice.action === 'cancel' && (listItem?.totals?.paid_minor ?? 0) > 0;

  const chooseGuest = (guest: GuestProfile) => {
    const phone = guest.contacts.find(contact => contact.kind === 'phone')?.value ?? '';
    const address = guest.addresses.at(-1);
    setManualName(guest.display_name ?? ''); setManualPhone(phone);
    setManualAddress(address?.address_line ?? ''); setManualInstructions(address?.comment ?? address?.details ?? '');
    setManualGuestID(phone ? guest.id : ''); setGuestQuery(''); setGuestResults([]);
  };
  useEffect(() => {
    if (!showManualForm || !guestViewAllowed || !guestQuery.trim()) { setGuestResults([]); setGuestStatus('idle'); return; }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setGuestStatus('loading');
      void api.searchGuests(guestQuery.trim()).then(result => {
        if (!cancelled) { setGuestResults(result.items); setGuestStatus('idle'); }
      }).catch(() => { if (!cancelled) { setGuestResults([]); setGuestStatus('error'); } });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [api, guestQuery, guestViewAllowed, showManualForm]);
  const createGuest = async () => {
    if (!guestCreateAllowed || busy || !manualName.trim() || !manualPhone.trim()) return;
    setBusy(true);
    try { const guest = await api.createGuestProfile(manualName.trim(), manualPhone.trim()); setManualGuestID(guest.id); notify('delivery.manual.guestCreated'); }
    catch (error) { setErrorKey(safeErrorKey(error)); }
    finally { setBusy(false); }
  };
  const openManual = async (mode: ManualMode) => {
    resetManualForm(); setManualMode(mode); setShowManualForm(true); setErrorKey(''); setManualSettings(null);
    try {
      const settings = await api.getDeliverySettings(); setManualSettings(settings);
      if (settings.pickup_preparation_minutes !== null) setManualReadyAt(localTimeInput(new Date(Date.now() + worklist.offsetMs + (settings.pickup_preparation_minutes + (settings.preparation_extra_minutes ?? 0)) * 60000).toISOString()));
    } catch (error) { setErrorKey(safeErrorKey(error)); }
  };
  const manualValid = manualLines.every(line => Number.isInteger(line.quantity) && line.quantity > 0) && (manualMode === 'pickup' || (!!manualName.trim() && !!manualPhone.trim() && !!manualAddress.trim()))
    && (manualAsap ? manualSettings?.published === true && manualSettings.pickup_preparation_minutes !== null : !!manualReadyAt && !Number.isNaN(Date.parse(manualReadyAt)));

  // keepEdit сохраняет режим редактирования при перечитывании той же карточки (сверка, после сохранения).
  const resetCard = (keepEdit = false) => {
    setSelected(null);
    setSelectedRow(null);
    setSelectedIntake(null);
    setApproval(null);
    setHistory(null);
    setBasket(null);
    setOrderLines([]);
    setChoice(null);
    if (!keepEdit) setEditMode(false);
    setSyncState('');
  };

  // loadCard читает полную карточку выбранного заказа: заявку или исполнение с историей, корзиной и сверкой цены.
  // Точная строка карточки читается независимо от страницы/фильтров списка; деньги остаются backend-owned.
  const readCardRow = async (ref: SelectedRef, query: string, epoch: number, generation: number) => {
    if (!query || !isManualAccessCurrent(generation)) return;
    const page = await api.getDeliveryWorklist({ q: query, kind: ref.kind, includeClosed: true, limit: 100 });
    if (selectionEpoch.current === epoch && isManualAccessCurrent(generation)) setSelectedRow(page.items.find(item => item.kind === ref.kind && item.id === ref.id) ?? null);
  };

  const loadCard = async (ref: SelectedRef, pendingPrice: boolean): Promise<boolean> => {
    const epoch = ++selectionEpoch.current;
    const generation = manualAccess.generation;
    const current = () => selectionEpoch.current === epoch && isManualAccessCurrent(generation);
    if (!current()) return false;
    try {
      if (ref.kind === 'intake') {
        const intake = await api.getDeliveryIntake(ref.id);
        if (!current()) return false;
        await readCardRow(ref, intake.delivery_order_id, epoch, generation);
        if (!current()) return false;
        setSelectedIntake(intake);
        onOpened?.(ref.kind, ref.id, ref.orderId);
        return true;
      }
      const [orderView, approvals] = await Promise.all([
        api.getOrderFulfillment(ref.orderId),
        pendingPrice ? api.listAmendmentPriceApprovals().catch(() => []) : Promise.resolve([] as AmendmentPriceApproval[]),
      ]);
      if (!current()) return false;
      const item = orderView.fulfillment;
      await readCardRow(ref, item.number?.display ?? item.delivery_order_id ?? '', epoch, generation);
      if (!current()) return false;
      setHistory(orderView);
      setSelected(item);
      onOpened?.(ref.kind, ref.id, ref.orderId);
      setApproval(approvals.find((entry) => entry.delivery_order_id === item.delivery_order_id) ?? null);
      setRecipientName(item.recipient.display_name);
      setRecipientPhone(item.recipient.contacts.find((contact) => contact.kind === 'phone')?.value ?? '');
      setRecipientAddress(item.recipient.address?.formatted ?? '');
      setReadyInput(localTimeInput(item.ready_at));
      if (item.delivery_order_id) {
        void api.getDeliverySyncDiagnostic(item.delivery_order_id).then((diagnostic) => {
          if (current() && diagnostic) setSyncState(diagnostic.sync_state);
        }).catch(() => { if (current()) setSyncState(''); });
      }
      if (item.origin !== 'system') { const order = await api.getOrder(item.order_id); if (!current()) return false; setOrderLines(order.lines); return true; }
      setBasketLoading(true);
      try {
        const snapshot = await api.getDeliveryBasket(item.id);
        if (!current()) return false;
        setBasket(snapshot);
      } finally {
        if (current()) setBasketLoading(false);
      }
      return true;
    } catch (error) {
      if (!current()) return false;
      setErrorKey(safeErrorKey(error));
      return false;
    }
  };

  const openRef = async (ref: SelectedRef, pendingPrice = false) => {
    setSelectedRef(ref);
    resetCard();
    setDetailOpen(true);
    return loadCard(ref, pendingPrice);
  };
  const notificationRef = useRef(notificationTarget);
  const openedTarget = useRef<SelectedRef | null>(null);
  notificationRef.current = notificationTarget;
  useEffect(() => {
    const target = notificationRef.current;
    if (!target || openedTarget.current === target) return;
    openedTarget.current = target;
    void openRef(target);
  }, [notificationTarget]);
  const openItem = (item: WorklistItem) => { void openRef({ kind: item.kind, id: item.id, orderId: item.order_id ?? '' }, item.pending_price_approval); };
  // Перечитывает открытую карточку на месте: правки формы сбрасываются на актуальные данные.
  const reloadCard = async () => {
    if (!selectedRef) return false;
    const pending = listItem?.pending_price_approval ?? false;
    resetCard(true);
    return loadCard(selectedRef, pending);
  };
  const closeCard = () => { selectionEpoch.current += 1; setSelectedRef(null); resetCard(); setDetailOpen(false); };

  const refresh = async () => {
    const generation = manualAccess.generation;
    setErrorKey('');
    await worklist.refresh();
    if (!isManualAccessCurrent(generation)) return;
    if (pendingManualId) {
      try {
        const result = await api.resolveManualDeliveryOrder(pendingManualId);
        if (!isManualAccessCurrent(generation) || readPendingManualId(manualStorageKey) !== pendingManualId) return;
        setManualConfirmed(true);
        setView('queue');
        const opened = await openRef({ kind: 'fulfillment', id: result.fulfillment.id, orderId: result.fulfillment.order_id });
        if (!isManualAccessCurrent(generation) || readPendingManualId(manualStorageKey) !== pendingManualId) return;
        if (!opened) { setUnknownOutcome(true); setErrorKey('delivery.manual.created'); return; }
        localStorage.removeItem(manualStorageKey);
        sessionStorage.removeItem(manualStorageKey);
        setPendingManual(null);
        setPendingManualId('');
        setShowManualForm(false);
        setManualConfirmed(false);
        resetManualForm();
        notify('delivery.manual.created');
      if (onEditOrder) await openOrderEditor(result.fulfillment);
        setUnknownOutcome(false);
        return;
      } catch (error) {
        if (!isManualAccessCurrent(generation)) return;
        // 404 фиксирует только отсутствие commit на момент GET: прежний POST
        // ещё может завершиться. Пока неизвестен исход, новый ID запрещён.
        if (!(error instanceof ApiError && error.status === 404)) {
          setErrorKey(safeErrorKey(error));
          setUnknownOutcome(true);
          return;
        }
        if (manualConfirmed) { setUnknownOutcome(true); setErrorKey('delivery.manual.created'); return; }
        if (!pendingManual) {
          setErrorKey('delivery.manual.unresolved');
          setUnknownOutcome(true);
          return;
        }
      }
    }
    if (selectedRef && !(await reloadCard())) return;
    setUnknownOutcome(false);
  };

  const mutate = async (effect: () => Promise<unknown>) => {
    if (busy || unknownOutcome) return;
    setBusy(true);
    setErrorKey('');
    try {
      await effect();
      setChoice(null);
      setManagerPin('');
      setReason('');
      notify('delivery.saved');
      await worklist.refresh();
      if (selectedRef) await reloadCard();
    } catch (error) {
      setErrorKey(safeErrorKey(error));
      if (error instanceof ApiError && (error.status === 0 || error.status === 409)) {
        setChoice(null);
        setManagerPin('');
      }
      if (error instanceof ApiError && error.status === 0) setUnknownOutcome(true);
      // Предметный 409 означает, что заказ изменили: очередь и карточка перечитываются без блокировки повтора.
      if (error instanceof ApiError && error.status === 409) void worklist.refresh();
    } finally {
      setBusy(false);
    }
  };

  // При неизвестном исходе повторяем неизменённую команду: новый command_id
  // может открыть второй ручной заказ при восстановлении связи.
  const openOrderEditor = async (fulfillment: DeliveryFulfillment) => {
    if (!onEditOrder) return;
    const epoch = selectionEpoch.current;
    const generation = manualAccess.generation;
    if (!isManualAccessCurrent(generation)) return;
    setBusy(true);
    try {
      if (await selectActiveOrder(fulfillment.order_id) && selectionEpoch.current === epoch && isManualAccessCurrent(generation)) onEditOrder({ kind: 'fulfillment', id: fulfillment.id, orderId: fulfillment.order_id, system: fulfillment.origin === 'system' });
    } finally { if (isManualAccessCurrent(generation)) setBusy(false); }
  };

  const submitManual = async () => {
    if (busy || unknownOutcome || !manualPermission || (!pendingManualId && (!canCreateManual || !manualValid)) || (pendingManualId && !pendingManual)) return;
    const generation = manualAccess.generation;
    if (!isManualAccessCurrent(generation)) return;
    const previousAttempt = !!pendingManualId;
    const payload = pendingManual ?? {
      commandId: pendingManualId || nextCommandId('delivery-manual'),
      mode: manualMode,
      readyAt: manualAsap && manualSettings?.pickup_preparation_minutes !== null && manualSettings?.pickup_preparation_minutes !== undefined
        ? new Date(Date.now() + worklist.offsetMs + (manualSettings.pickup_preparation_minutes + (manualSettings.prep_override && Date.now() + worklist.offsetMs < Date.parse(manualSettings.prep_override.expires_at) ? manualSettings.prep_override.extra_minutes : 0)) * 60000).toISOString() : new Date(manualReadyAt).toISOString(),
      asap: manualAsap, lines: manualLines, guestProfileId: manualPhone.trim() && compositionAllowed ? manualGuestID || undefined : undefined,
      // Страну адреса определяет ресторан на backend; самовывоз адреса не имеет.
      recipient: {
        display_name: manualName.trim(),
        contacts: manualPhone.trim() ? [{ kind: 'phone', value: manualPhone.trim(), source: 'operator', verified: false }] : [],
        contact_status: manualPhone.trim() ? 'available' as const : 'not_provided' as const,
        address: manualMode === 'delivery' ? { formatted: manualAddress.trim(), instructions: manualInstructions.trim() || null } : null,
      },
    };
    try {
      sessionStorage.setItem(manualStorageKey, JSON.stringify(payload));
      localStorage.setItem(manualStorageKey, payload.commandId);
    } catch {
      try { sessionStorage.removeItem(manualStorageKey); } catch { /* storage недоступно */ }
      setErrorKey('delivery.manual.storageError');
      return;
    }
    setPendingManual(payload);
    setPendingManualId(payload.commandId);
    setBusy(true);
    setErrorKey('');
    try {
      const result = await api.createManualDeliveryOrder(payload.recipient, payload.readyAt, payload.commandId, payload.mode, { asap: payload.asap, lines: payload.lines, guestProfileId: payload.guestProfileId });
      if (!isManualAccessCurrent(generation) || readPendingManualId(manualStorageKey) !== payload.commandId) return;
      setManualConfirmed(true);
      setView('queue');
      await worklist.refresh();
      if (!isManualAccessCurrent(generation)) return;
      const opened = await openRef({ kind: 'fulfillment', id: result.fulfillment.id, orderId: result.fulfillment.order_id });
      if (!isManualAccessCurrent(generation) || readPendingManualId(manualStorageKey) !== payload.commandId) return;
      if (!opened) { setUnknownOutcome(true); setErrorKey('delivery.manual.created'); return; }
      localStorage.removeItem(manualStorageKey);
      sessionStorage.removeItem(manualStorageKey);
      setPendingManual(null);
      setPendingManualId('');
      setShowManualForm(false);
      setManualConfirmed(false);
      resetManualForm();
      notify('delivery.manual.created');
      if (onEditOrder) await openOrderEditor(result.fulfillment);
    } catch (error) {
      if (!isManualAccessCurrent(generation) || readPendingManualId(manualStorageKey) !== payload.commandId) return;
      setErrorKey(safeErrorKey(error));
      // Предметный отказ до записи (приём выключен, время вне расписания, нет прав)
      // не оставляет неизвестного исхода: следующий ввод получает новый command_id.
      if (!previousAttempt && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 408 && isDefinitiveRejection(error)) {
        localStorage.removeItem(manualStorageKey);
        sessionStorage.removeItem(manualStorageKey);
        setPendingManual(null);
        setPendingManualId('');
      } else {
        setUnknownOutcome(true);
      }
    } finally {
      if (isManualAccessCurrent(generation)) setBusy(false);
    }
  };

  const submitChoice = () => {
    if (!choice || !choiceAllowed) return;
    const commandId = nextCommandId('delivery-operator');
    if (choice.kind === 'action' && selected) {
      const decision = needsCatalogReason ? reasonInput : undefined;
      void mutate(() => api.applyDeliveryFulfillmentAction(selected.id, selected.version, choice.action ?? '', reason, commandId, decision));
    } else if (choice.kind === 'amend-approve' || choice.kind === 'amend-reject') {
      if (approval && reason.trim()) void mutate(() => api.decideAmendmentPrice(approval.command_id, approval.comparison_hash,
        choice.kind === 'amend-approve' ? 'approve' : 'reject', reason.trim(), managerPin, commandId));
    } else if (selectedIntake) {
      const intake = selectedIntake;
      if (choice.kind === 'accept') void mutate(() => api.acceptDeliveryIntake(intake.delivery_order_id, intake.version, commandId));
      if (choice.kind === 'reject' && catalogReasonComplete) void mutate(() => api.rejectDeliveryIntake(intake.delivery_order_id, intake.version, reasonInput, commandId));
      if (choice.kind === 'intake-price' && intake.price_comparison && reason.trim()) {
        void mutate(() => api.approveDeliveryIntakePrice(intake.delivery_order_id, intake.version,
          intake.price_comparison!.hash, reason.trim(), managerPin, commandId));
      }
    }
  };


  const actionLabel = (action: string) => t(action === 'accept' ? 'delivery.accept' : action === 'intake-price' ? 'delivery.approvePrice' : action === 'reject' ? 'delivery.reject' : `delivery.actions.${action}`);
  const immediate = new Set(['release', 'mark_ready', 'resolve_problem']);
  const runFulfillmentAction = (action: string, direct: boolean) => {
    if (!selected) return;
    if (direct) void mutate(() => api.applyDeliveryFulfillmentAction(selected.id, selected.version, action, '', nextCommandId('delivery-operator')));
    else setChoice({ kind: 'action', id: selected.id, action });
  };
  const paymentAllowed = [permissions.PAYMENT_CASH, permissions.PAYMENT_CARD, permissions.PAYMENT_OTHER].some(permission => currentOperator?.permissions.includes(permission));
  const openCash = async () => {
    if (!selected || busy || unknownOutcome || !paymentAllowed) return;
    if (checkout.paymentRecovery?.orderId === selected.order_id) { setPaymentOrderId(selected.order_id); setPaymentOpen(true); return; }
    setBusy(true);
    const epoch = selectionEpoch.current;
    try { if (await selectActiveOrder(selected.order_id, true) && epoch === selectionEpoch.current) setPaymentOrderId(selected.order_id); }
    finally { setBusy(false); }
  };
  const paymentSelected = currentOrder?.id === paymentOrderId;
  const needsPrecheck = paymentSelected && tableModeEnabled && currentOrder?.status === 'open' && !!cashSession && !checkout.paymentRecovery;
  useEffect(() => {
    if (paymentOrderId && paymentSelected && (currentOrderPricingReady || !!checkout.paymentRecovery) && !needsPrecheck) setPaymentOpen(true);
  }, [paymentOrderId, paymentSelected, currentOrderPricingReady, checkout.paymentRecovery, needsPrecheck]);
  const closePayment = () => {
    setPaymentOpen(false); setPaymentOrderId('');
    void worklist.refresh(); if (selectedRef) void reloadCard();
  };

  const cardActions = (): { main: CardAction | null; secondary: CardAction[] } => {
    if (!listItem || isClosedState(listItem.state)) return { main: null, secondary: [] };
    const blocked = busy || unknownOutcome;
    if (listItem.kind === 'intake') {
      if (!selectedIntake) return { main: null, secondary: [] };
      const main = mainAction(listItem);
      return {
        main: main ? {
          id: main.action, label: actionLabel(main.action), variant: main.action === 'accept' ? 'primary' : 'warning', disabled: blocked || !newSystemAllowed,
          onClick: () => (main.action === 'accept' ? void mutate(() => api.acceptDeliveryIntake(selectedIntake.delivery_order_id, selectedIntake.version, nextCommandId('delivery-operator'))) : setChoice({ kind: 'intake-price', id: selectedIntake.delivery_order_id })),
        } : null,
        secondary: secondaryActions(listItem).map((action) => ({ id: action, label: actionLabel(action), variant: 'danger', disabled: blocked, onClick: () => setChoice({ kind: 'reject', id: selectedIntake.delivery_order_id }) })),
      };
    }
    if (!selected) return { main: null, secondary: [] };
    const main = mainAction(listItem);
    return {
      main: main ? {
        id: main.action, label: main.action === 'complete' && selected.mode === 'pickup' ? t('delivery.payment.issuePickup') : actionLabel(main.action), variant: main.action === 'resolve_problem' ? 'warning' : 'primary',
        disabled: blocked || !completionAllowed, onClick: () => runFulfillmentAction(main.action, immediate.has(main.action)),
      } : null,
      secondary: secondaryActions(listItem).map((action) => ({
        id: action, label: actionLabel(action), variant: action === 'cancel' ? 'danger' : 'secondary', disabled: blocked,
        onClick: () => setChoice({ kind: 'action', id: selected.id, action }),
      })),
    };
  };
  const { main: mainCardAction, secondary: secondaryCardActions } = cardActions();
  if (selected && listItem && !isClosedState(selected.state) && listItem.totals.payment_state !== 'compensated' && (listItem.totals.remaining_minor > 0 || checkout.paymentRecovery?.orderId === selected.order_id) && paymentAllowed && completionAllowed) {
    secondaryCardActions.unshift({ id: 'cash', label: t(checkout.paymentRecovery?.orderId === selected.order_id ? 'modals.paymentResolve' : 'delivery.payment.cash'), variant: 'secondary', disabled: busy || unknownOutcome || !!paymentOrderId, onClick: () => void openCash() });
  }
  const conflict = Boolean(listItem && ((selected && selected.version !== listItem.version) || (selectedIntake && selectedIntake.version !== listItem.version)));
  const listErrorKey = worklist.status === 'error' ? safeErrorKey(worklist.error) : '';
  const shownErrorKey = errorKey || listErrorKey;
  const canEdit = !!selected && !isClosedState(selected.state) && (recipientAllowed || readyChangeAllowed || commercialAllowed);

  // Диалоги, строки состояния и блоки карточки общие для текущего раздела и раскладки «Доставка».
  const paymentDialogs = <>
      {!!paymentOrderId && !paymentOpen && <PosDialog isOpen title={t('delivery.payment.cash')} onClose={() => { if (!precheckBusy) closePayment(); }} footer={<PosButton disabled={precheckBusy || !needsPrecheck || !currentOrder?.lines.length || !currentOperator?.permissions.includes(permissions.PRECHECK_ISSUE)} onClick={() => {
        setPrecheckBusy(true); void checkout.issuePrecheck().then(ok => { if (ok) setPaymentOpen(true); }).finally(() => setPrecheckBusy(false));
      }}>{t('menu.precheck')}</PosButton>}>
        <p>{t(needsPrecheck ? 'delivery.payment.precheckNeeded' : 'common.loading')}</p>
      </PosDialog>}
      <PaymentDialog isOpen={paymentOpen} onClose={closePayment} cashSession={cashSession} currencySettings={currencySettings}
        currentOrder={paymentSelected ? currentOrder : null} paymentDrafts={checkout.paymentDrafts} paymentMethods={paymentMethods}
        paymentRecovery={checkout.paymentRecovery} paymentRecoveryBusy={checkout.paymentRecoveryBusy} recoverPayment={checkout.recoverPayment}
        payOrderSplit={async (parts, change) => { const result = await checkout.payOrderSplit(parts, change); void Promise.allSettled([worklist.refresh(), ...(selectedRef ? [reloadCard()] : [])]); return result; }}
        savePaymentDrafts={checkout.savePaymentDrafts} />
  </>;
  const statusLines = <>
      {shownErrorKey && <div role="alert" className="border border-[var(--pos-status-danger)] px-3 py-2 text-sm text-[var(--pos-status-danger)]">{t(shownErrorKey)}</div>}
      {!newDeliveryAllowed && <p role="status" className="border border-[var(--pos-border)] p-3 text-sm">{t('delivery.completionOnly')}</p>}
      {newDeliveryAllowed && !newSystemAllowed && <p role="status" className="border border-[var(--pos-border)] p-3 text-sm">{t('delivery.cloudCompletionOnly')}</p>}
      {unknownOutcome && !manualConfirmed && <p className="text-sm text-[var(--pos-status-warning)]">{t('delivery.checkBeforeRetry')}</p>}
  </>;
  const manualDialog = <>
      {showManualForm && (canCreateManual || !!pendingManualId && manualPermission) && <PosDialog isOpen onClose={() => { if (!busy && !pendingManualId) setShowManualForm(false); }} title={t('delivery.manual.title')} footer={(<div className="flex flex-wrap gap-2"><PosButton size="sm" variant="primary" type="submit" form="delivery-manual-form" disabled={busy || unknownOutcome || (pendingManualId !== '' && !pendingManual) || (!pendingManualId && !manualValid)}>{t(pendingManualId ? 'delivery.manual.verify' : 'delivery.manual.create')}</PosButton>
          {pendingManualId && unknownOutcome && <PosButton size="sm" type="button" icon={<RefreshCw size={16} />} onClick={() => void refresh()} disabled={busy || worklist.status === 'loading'}>{t('common.refresh')}</PosButton>}
          <PosButton size="sm" type="button" onClick={() => setShowManualForm(false)} disabled={busy || !!pendingManualId}>{t('common.cancel')}</PosButton></div>)}>
        <form id="delivery-manual-form" onSubmit={(event) => { event.preventDefault(); void submitManual(); }} className="space-y-4" aria-label={t('delivery.manual.title')}>
        {shownErrorKey && <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t(shownErrorKey)}</p>}
        <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.manual.help')}</p>
        <div role="radiogroup" aria-label={t('delivery.manual.modeLabel')} className="grid grid-cols-2 gap-2">
          {(['delivery', 'pickup'] as const).map((mode) => (
            <PosButton key={mode} size="sm" type="button" role="radio" aria-checked={manualMode === mode} variant={manualMode === mode ? 'primary' : 'secondary'} disabled={!!pendingManualId || !canCreateManual} onClick={() => setManualMode(mode)}>{t(mode === 'delivery' ? 'delivery.manual.modeDelivery' : 'delivery.manual.modePickup')}</PosButton>
          ))}
        </div>
        {guestViewAllowed && !pendingManualId && <div className="space-y-2">
          <label className={labelClass}>{t('delivery.manual.guestSearch')}</label>
          <PosSearchInput id="delivery-guest-search" value={guestQuery} onChange={setGuestQuery} placeholder={t('delivery.manual.guestSearch')} clearLabel={t('common.clearSearch')} />
          {guestStatus === 'loading' && <p role="status">{t('common.loading')}</p>}
          {guestStatus === 'error' && <p role="alert">{t('delivery.manual.guestSearchFailed')}</p>}
          <div className="space-y-1">{guestResults.map(guest => <PosButton key={guest.id} size="sm" variant="secondary" fullWidth onClick={() => chooseGuest(guest)}>{guest.display_name || guest.contacts.find(contact => contact.kind === 'phone')?.value || t('delivery.card.noGuestName')}</PosButton>)}</div>
        </div>}
        {manualMode === 'pickup' && !manualName.trim() && !manualPhone.trim() && <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.manual.anonymous')}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={labelClass}>{t('delivery.recipientName')}</span><input required={manualMode === 'delivery'} maxLength={200} className={fieldClass} value={manualName} disabled={!!pendingManualId || !canCreateManual} onChange={(event) => { setManualName(event.target.value); setManualGuestID(''); }} /></label>
          <label><span className={labelClass}>{t('delivery.phone')}</span><input required={manualMode === 'delivery'} maxLength={256} type="tel" className={fieldClass} value={manualPhone} disabled={!!pendingManualId || !canCreateManual} onChange={(event) => { setManualPhone(event.target.value); setManualGuestID(''); }} /></label>
          {manualMode === 'delivery' && <label className="sm:col-span-2"><span className={labelClass}>{t('delivery.address')}</span><input required maxLength={1000} className={fieldClass} value={manualAddress} disabled={!!pendingManualId || !canCreateManual} onChange={(event) => setManualAddress(event.target.value)} /></label>}
          {manualMode === 'delivery' && <label className="sm:col-span-2"><span className={labelClass}>{t('delivery.manual.instructions')}</span><input maxLength={1000} className={fieldClass} value={manualInstructions} disabled={!!pendingManualId || !canCreateManual} onChange={event => setManualInstructions(event.target.value)} /></label>}
          <label className="flex min-h-12 items-center gap-3"><input type="checkbox" checked={manualAsap} disabled={!!pendingManualId} onChange={event => setManualAsap(event.target.checked)} />{t('delivery.manual.asap')}</label>
          <label><span className={labelClass}>{t('delivery.readyAt')}</span><input required={!manualAsap} type="datetime-local" className={fieldClass} value={manualReadyAt} disabled={manualAsap || !!pendingManualId || !canCreateManual} onChange={(event) => setManualReadyAt(event.target.value)} /></label>
        </div>
         {guestCreateAllowed && !pendingManualId && <PosButton size="sm" disabled={busy || !manualName.trim() || !manualPhone.trim() || !!manualGuestID} onClick={() => void createGuest()}>{t('delivery.manual.newGuest')}</PosButton>}

         {pendingManualId && <p role="status" className="text-xs text-[var(--pos-status-warning)]">{t(manualConfirmed ? 'delivery.manual.created' : pendingManual ? 'delivery.manual.retry' : 'delivery.manual.reenter')}</p>}

      </form>
      </PosDialog>}
  </>;
  const cardExtras = <>
                {selectedIntake?.price_comparison && (
                  <section className="space-y-1 border-t border-[var(--pos-border)] pt-3 text-sm tabular-nums" aria-label={t('delivery.priceApproval')}>
                    <h3 className="text-xs font-semibold text-[var(--pos-text-secondary)]">{t('delivery.priceApproval')}</h3>
                    <p>{t('delivery.declared')}: {money(selectedIntake.request.declared_price.total_minor, selectedIntake.request.declared_price.currency)} · {t('delivery.plice')}: {money(selectedIntake.price_comparison.plice.total_minor, selectedIntake.price_comparison.plice.currency)}</p>
                    <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.priceVersion')}: {selectedIntake.price_comparison.hash.slice(0, 12)}</p>
                  </section>
                )}
                {approval && (
                  <section className="space-y-2 border-t border-[var(--pos-border)] pt-3 text-sm" aria-label={t('delivery.priceApproval')}>
                    <h3 className="text-xs font-semibold text-[var(--pos-text-secondary)]">{t('delivery.priceApproval')}</h3>
                    <dl className="grid gap-2 sm:grid-cols-3 tabular-nums">
                      <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.plice')}</dt><dd>{money(approval.comparison.plice.total_minor, approval.comparison.plice.currency)}</dd></div>
                      <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.declared')}</dt><dd>{money(approval.comparison.declared.total_minor, approval.comparison.declared.currency)}</dd></div>
                      <div><dt className="text-xs text-[var(--pos-text-muted)]">{t('delivery.approved')}</dt><dd>{money(approval.comparison.approved.total_minor, approval.comparison.approved.currency)}</dd></div>
                    </dl>
                    <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.priceVersion')}: {approval.comparison_hash.slice(0, 12)} · {t('delivery.remainingDifferences', { count: approval.comparison.remaining?.length ?? 0 })}</p>
                    <div className="flex flex-wrap gap-2">
                      <PosButton size="sm" variant="warning" disabled={busy || unknownOutcome || !newSystemAllowed} onClick={() => setChoice({ kind: 'amend-approve', id: approval.command_id })}>{t('delivery.approvePrice')}</PosButton>
                      <PosButton size="sm" variant="danger" disabled={busy || unknownOutcome} onClick={() => setChoice({ kind: 'amend-reject', id: approval.command_id })}>{t('delivery.reject')}</PosButton>
                    </div>
                  </section>
                )}
                {selected && (
                  <div className="space-y-5 text-sm">
                    {syncState && <span className="inline-block text-xs border border-[var(--pos-border)] px-2 py-1">{t('delivery.sync')}: {stateLabel(syncState)}</span>}
                    <details id="delivery-history" className="border-t border-[var(--pos-border)] pt-3" aria-label={t('delivery.history.title')}>
                      <summary className="min-h-12 cursor-pointer font-semibold">{t('delivery.history.title')}</summary>
                      <section className="space-y-2" aria-label={t('delivery.history.title')}>
                        {!history ? <p className="text-[var(--pos-text-muted)]">{t('common.loading')}</p> : <>
                          {history.external_facts.length === 0 && history.events.length === 0 && <p className="text-[var(--pos-text-muted)]">{t('delivery.history.empty')}</p>}
                          {history.external_facts.map((fact) => <div key={fact.command_id} className="border-l-2 border-[var(--pos-border)] pl-3 py-1">
                            <p>{factKindLabel(fact.kind)} · {stateLabel(fact.state)}</p>
                            <p className="text-xs text-[var(--pos-text-muted)]">{when(fact.recorded_at)}{fact.receipt_state === 'pending' ? ` · ${t('delivery.history.receiptPending')}` : ''}</p>
                            {fact.reason_code && <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.history.reason')}: {fact.reason_code}</p>}
                          </div>)}
                          {history.events.map((event) => <div key={event.id} className="border-l-2 border-[var(--pos-border)] pl-3 py-1">
                            <p>{t('delivery.history.restaurant')} · {stateLabel(event.to_state)}</p>
                            <p className="text-xs text-[var(--pos-text-muted)]">{when(event.occurred_at)}</p>
                          </div>)}
                        </>}
                      </section>
                    </details>

                    {canEdit && !editMode && <PosButton id="delivery-edit-details" size="sm" icon={<Pencil size={16} />} onClick={() => setEditMode(true)}>{t('delivery.editor.details')}</PosButton>}
                    {canEdit && editMode && <div className="space-y-5 border-t border-[var(--pos-border)] pt-4">
                      <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{t('delivery.card.editTitle')}</h3><PosButton size="sm" variant="ghost" onClick={() => setEditMode(false)}>{t('delivery.card.editClose')}</PosButton></div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {selected.recipient.contact_status !== 'provider_withheld' && selected.recipient.address_status !== 'provider_managed' && <>
                          <label><span className={labelClass}>{t('delivery.recipientName')}</span><input className={fieldClass} disabled={!commercialAllowed || !recipientAllowed} value={recipientName} onChange={(event) => setRecipientName(event.target.value)} /></label>
                          <label><span className={labelClass}>{t('delivery.phone')}</span><input className={fieldClass} disabled={!recipientAllowed} value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} /></label>
                          {selected.mode === 'delivery' && <label className="sm:col-span-2"><span className={labelClass}>{t('delivery.address')}</span><input className={fieldClass} disabled={!commercialAllowed || !recipientAllowed} value={recipientAddress} onChange={(event) => setRecipientAddress(event.target.value)} /></label>}
                          <div className="sm:col-span-2"><PosButton size="sm" disabled={busy || unknownOutcome || !recipientAllowed || (selected.mode !== 'pickup' || selected.origin !== 'manual') && (!recipientName.trim() || !recipientPhone.trim())}
                            onClick={() => { const recipient: DeliveryRecipient = { ...selected.recipient, display_name: commercialAllowed ? recipientName.trim() : selected.recipient.display_name,
                              contacts: recipientPhone.trim() ? [{ kind: 'phone', value: recipientPhone.trim(), source: 'operator', verified: false }] : [],
                              contact_status: recipientPhone.trim() ? 'available' : 'not_provided',
                              address: commercialAllowed && selected.mode === 'delivery' ? { ...selected.recipient.address, formatted: recipientAddress.trim() } : selected.recipient.address,
                            }; void mutate(() => api.changeDeliveryRecipient(selected.id, selected.version, recipient, nextCommandId('delivery-recipient'))); }}>
                            {t('delivery.saveRecipient')}</PosButton></div>
                        </>}
                        <label><span className={labelClass}>{t('delivery.readyAt')}</span><input type="datetime-local" className={fieldClass} disabled={!readyChangeAllowed} value={readyInput} onChange={(event) => setReadyInput(event.target.value)} /></label>
                        <div className="self-end"><PosButton size="sm" disabled={busy || unknownOutcome || !readyChangeAllowed || !readyInput || Number.isNaN(Date.parse(readyInput))}
                          onClick={() => void mutate(() => api.changeDeliveryReadyAt(selected.id, selected.version, new Date(readyInput).toISOString(), nextCommandId('delivery-ready-at')))}>{t('delivery.saveReadyAt')}</PosButton></div>
                      </div>

                    </div>}
                  </div>
                )}
  </>;
  const choiceDialog = <>
      {choice && <PosDialog isOpen title={t('delivery.confirmAction')} onClose={() => { if (!busy) { setChoice(null); setManagerPin(''); } }} footer={(<div className="flex justify-end gap-2"><PosButton size="sm" onClick={() => { setChoice(null); setManagerPin(''); }} disabled={busy}>{t('common.cancel')}</PosButton>
            <PosButton size="sm" variant={choice.kind === 'reject' || choice.kind === 'amend-reject' ? 'danger' : 'primary'} icon={<ArrowRight size={16} />}
              disabled={busy || unknownOutcome || !choiceAllowed || (needsCatalogReason && !catalogReasonComplete) || ((choice.kind === 'intake-price' || choice.kind === 'amend-approve' || choice.kind === 'amend-reject') && !reason.trim())}
              onClick={submitChoice}>{busy ? t('common.loading') : t('common.confirm')}</PosButton></div>)}>
        <div className="space-y-4">
          <div className="flex items-start gap-2"><AlertTriangle size={18} className="shrink-0 text-[var(--pos-status-warning)]" /><div>
            <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.confirmVersion')}</p></div></div>
          {paidCancelWarning && <PosBanner type="warning" message={t('delivery.card.paidCancelWarning')} />}
          {needsCatalogReason && <CancelReasonPicker reasons={reasons} value={reasonInput} onChange={setReasonInput} disabled={busy} />}
          {!needsCatalogReason && (choice.kind === 'intake-price' || choice.kind === 'amend-approve' || choice.kind === 'amend-reject' || choice.kind === 'action') &&
            <label><span className={labelClass}>{t('common.reason')}</span><input className={fieldClass} value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
          {(choice.kind === 'intake-price' || choice.kind === 'amend-approve' || choice.kind === 'amend-reject') &&
            <label><span className={labelClass}>{t('delivery.managerPin')}</span><input type="password" autoComplete="off" className={fieldClass} value={managerPin} onChange={(event) => setManagerPin(event.target.value)} /></label>}
        </div>
      </PosDialog>}
  </>;

  const time = (value: string) => new Date(value).toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' });
  const reasonLabel = (code: string) => { const reasonEntry = reasons.find((entry) => entry.code === code); return reasonEntry ? cancelReasonName(reasonEntry, locale) : code; };
  if (layout && view === 'finance') {
    return (
      <section className="h-full w-full min-h-0 flex flex-col" aria-label={t('delivery.layout.financeTitle')}>
        <div className="flex-1 min-h-0 flex flex-col gap-3 p-3 md:p-5">
          {shownErrorKey && <div role="alert" className="border border-[var(--pos-status-danger)] px-3 py-2 text-sm text-[var(--pos-status-danger)]">{t(shownErrorKey)}</div>}
          <ExternalPaymentsPanel fulfillments={financeFulfillments} layout />
        </div>
      </section>
    );
  }
  if (layout) {
    const modes = [
      { id: 'all', value: '' as const, label: t('delivery.queue.modeAll'), icon: null },
      { id: 'delivery', value: 'delivery' as const, label: t('delivery.deliveryMode'), icon: <Truck size={18} aria-hidden="true" /> },
      { id: 'pickup', value: 'pickup' as const, label: t('delivery.pickupMode'), icon: <ShoppingBag size={18} aria-hidden="true" /> },
    ];
    // Состав на карточке: строки корзины интеграции или строки заказа; правка — общий редактор заказа.
    const compositionLines = basket
      ? basket.basket.lines.map(line => ({ id: line.external_line_id, name: menu.find(item => item.id === line.menu_item_id)?.name ?? line.menu_item_id, quantity: line.quantity }))
      : orderLines;
    const composition = selected ? (
      <section className="space-y-1" aria-label={t('delivery.card.lines')}>
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('delivery.card.lines')}</h3>
        {basketLoading && <p>{t('common.loading')}</p>}
        <ul className="m-0 list-none divide-y divide-[var(--pos-border)] p-0">
          {compositionLines.map(line => <li key={line.id} className="flex min-h-10 items-center justify-between gap-3 py-1.5"><span>{line.quantity} × {line.name}</span></li>)}
        </ul>
        {!isClosedState(selected.state) && <PosButton id="delivery-open-order-editor" size="sm" fullWidth icon={<Pencil size={16} />} disabled={busy || unknownOutcome || !onEditOrder || selected.origin === 'system' && selected.state !== 'scheduled'} onClick={() => void openOrderEditor(selected)}>{t('delivery.layout.editComposition')}</PosButton>}
      </section>
    ) : undefined;
    return (
      <section className="h-full w-full min-h-0 flex flex-col" aria-label={t('delivery.title')}>
        {paymentDialogs}
        {manualDialog}
        {choiceDialog}
        {/* Ошибка и неизвестный исход видны и при открытой карточке на узком экране. */}
        {(shownErrorKey || !newDeliveryAllowed || (newDeliveryAllowed && !newSystemAllowed) || unknownOutcome) && <div className="space-y-2 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2">{statusLines}</div>}
        <div className="grid flex-1 min-h-0 grid-cols-1 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(360px,1fr)]">
          <div className={`min-h-0 min-w-0 flex-col border-[var(--pos-border)] min-[900px]:border-r ${detailOpen ? 'hidden min-[900px]:flex' : 'flex'}`}>
            <header className="flex flex-wrap items-center gap-2 bg-[var(--pos-surface)] px-3 pb-2 pt-3">
              {canCreateManual && (['delivery', 'pickup'] as const).map(mode => <PosButton key={mode} id={`delivery-create-${mode}`} size="sm" variant={mode === 'delivery' ? 'primary' : 'secondary'} icon={<Plus size={16} />} onClick={() => void openManual(mode)} disabled={busy || unknownOutcome}>{t(mode === 'delivery' ? 'delivery.manual.modeDelivery' : 'delivery.manual.modePickup')}</PosButton>)}
              <DeliveryPrepControl key={`${authSnapshot.nodeDeviceId}:${authSnapshot.actorEmployeeId}`} api={api} settings={worklist.settings} allowed={!!currentOperator?.permissions.includes(permissions.DELIVERY_PREP_OVERRIDE)} nowMs={nowMs} storageKey={`delivery-preparation:${authSnapshot?.nodeDeviceId}:${authSnapshot?.actorEmployeeId}`} onChanged={worklist.loadSettings} />
              <span className="flex-1" />
              <PosIconButton id="delivery-refresh" icon={<RefreshCw size={18} />} label={t('common.refresh')} onClick={() => void refresh()} disabled={busy || worklist.status === 'loading'} />
              <div role="radiogroup" aria-label={t('delivery.queue.modeLabel')} className="flex rounded-[var(--pos-radius-control)] border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-0.5">
                {modes.map(mode => (
                  <button key={mode.id} id={`delivery-mode-${mode.id}`} type="button" role="radio" aria-checked={worklist.filters.mode === mode.value} aria-label={mode.icon ? mode.label : undefined}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--pos-radius-control)] px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] ${worklist.filters.mode === mode.value ? 'bg-[var(--pos-surface)] text-[var(--pos-text-primary)] shadow-sm' : 'text-[var(--pos-text-secondary)]'}`}
                    onClick={() => worklist.setFilters({ ...worklist.filters, mode: mode.value })}>
                    {mode.icon ?? mode.label}
                  </button>
                ))}
              </div>
            </header>
            <DeliveryLayoutQueue unreadKeys={unreadKeys} items={worklist.items} counters={worklist.counters} filters={worklist.filters} onFilters={worklist.setFilters}
              businessDate={worklist.businessDate} nowMs={nowMs} alerts={worklist.alerts} selectedKey={selectedKey} onSelect={openItem}
              hasMore={worklist.hasMore} loadingMore={worklist.loadingMore} onLoadMore={() => void worklist.loadMore()}
              loading={worklist.status === 'loading'} money={money} stateLabel={stateLabel} reasonLabel={reasonLabel} />
          </div>
          <aside id="delivery-card-panel" aria-label={t('delivery.card.numberLabel')} className={`min-h-0 min-w-0 flex-col bg-[var(--pos-surface)] ${detailOpen ? 'flex' : 'hidden min-[900px]:flex'}`}>
            {!listItem ? <p className="p-4 text-sm text-[var(--pos-text-muted)]">{t('delivery.selectItem')}</p> : <>
              <DeliveryLayoutCard item={listItem} nowMs={nowMs} money={money} time={time} stateLabel={stateLabel(listItem.state)} conflict={conflict}
                onReload={() => void reloadCard()} onBack={closeCard} factKindLabel={factKindLabel} reasonLabel={reasonLabel} composition={composition}>
                {cardExtras}
              </DeliveryLayoutCard>
              <DeliveryCardFooter main={mainCardAction} secondary={secondaryCardActions} pickup={listItem.mode === 'pickup'} />
            </>}
          </aside>
        </div>
      </section>
    );
  }

  return (
    <section className="h-full w-full min-h-0 flex flex-col" aria-label={t('delivery.title')}>
      <div className="flex-1 min-h-0 flex flex-col gap-3 p-3 md:p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {fixedView === undefined && <div role="radiogroup" aria-label={t('delivery.queue.viewLabel')} className="flex gap-1">
            {(['queue', 'finance'] as const).map((item) => (
              <PosSelectableChip key={item} id={`delivery-view-${item}`} role="radio" aria-checked={view === item} active={view === item} onClick={() => { setView(item); setChoice(null); setDetailOpen(false); }}>
                {t(item === 'queue' ? 'delivery.queue.viewQueue' : 'delivery.tabs.finance')}
              </PosSelectableChip>
            ))}
          </div>}
          <PosIconButton icon={<RefreshCw size={18} />} label={t('common.refresh')} onClick={() => void refresh()} disabled={busy || worklist.status === 'loading'} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DeliveryPrepControl key={`${authSnapshot.nodeDeviceId}:${authSnapshot.actorEmployeeId}`} api={api} settings={worklist.settings} allowed={!!currentOperator?.permissions.includes(permissions.DELIVERY_PREP_OVERRIDE)} nowMs={nowMs} storageKey={`delivery-preparation:${authSnapshot?.nodeDeviceId}:${authSnapshot?.actorEmployeeId}`} onChanged={worklist.loadSettings} />
          {canCreateManual && (['delivery', 'pickup'] as const).map(mode => <PosButton key={mode} id={`delivery-create-${mode}`} size="sm" icon={<Plus size={16} />} onClick={() => void openManual(mode)} disabled={busy || unknownOutcome}>{t(mode === 'delivery' ? 'delivery.manual.modeDelivery' : 'delivery.manual.modePickup')}</PosButton>)}

        </div>
      </header>
      {paymentDialogs}
      {statusLines}
      {manualDialog}
      {view === 'finance' ? <ExternalPaymentsPanel fulfillments={financeFulfillments} /> : (
        <div className="grid flex-1 min-h-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(380px,42%)_minmax(0,1fr)]">
          <DeliveryQueue unreadKeys={unreadKeys} items={worklist.items} counters={worklist.counters} filters={worklist.filters} onFilters={worklist.setFilters}
            businessDate={worklist.businessDate} nowMs={nowMs} alerts={worklist.alerts} selectedKey={selectedKey} onSelect={openItem}
            hasMore={worklist.hasMore} loadingMore={worklist.loadingMore} onLoadMore={() => void worklist.loadMore()}
            loading={worklist.status === 'loading'} live={worklist.live} money={money} when={when} hidden={detailOpen} />
          <div id="delivery-card-panel" className={`${panelClass} p-3 sm:p-4 ${(mainCardAction || secondaryCardActions.length) ? 'pb-44 sm:pb-44 lg:pb-4' : ''} ${detailOpen ? 'block' : 'hidden lg:block'}`}>
            {!listItem && !selected && !selectedIntake && <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.selectItem')}</p>}
            {(listItem || selected || selectedIntake) && listItem && (
              <div className="space-y-5">
                <DeliveryCardSummary composition={selected ? (<section className="space-y-2 border-t border-[var(--pos-border)] pt-3" aria-label={t('delivery.card.lines')}>
                      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{t('delivery.card.lines')}</h3>
                        {!isClosedState(selected!.state) && <PosButton id="delivery-open-order-editor" size="sm" icon={<Pencil size={16} />} disabled={busy || unknownOutcome || !onEditOrder || selected!.origin === 'system' && selected!.state !== 'scheduled'} onClick={() => void openOrderEditor(selected!)}>{t('delivery.card.edit')}</PosButton>}
                      </div>
                      {basketLoading && <p>{t('common.loading')}</p>}
                      <ul className="divide-y divide-[var(--pos-border)]">
                        {(basket ? basket.basket.lines.map(line => ({ id: line.external_line_id, name: menu.find(item => item.id === line.menu_item_id)?.name ?? line.menu_item_id, quantity: line.quantity })) : orderLines).map(line => <li key={line.id} className="flex min-h-12 items-center justify-between gap-3 py-2"><span>{line.name}</span><span className="tabular-nums">× {line.quantity}</span></li>)}
                      </ul>
                    </section>) : undefined} item={listItem} nowMs={nowMs} alerts={worklist.alerts} money={money} when={when} conflict={conflict} onReload={() => void reloadCard()}
                  onBack={closeCard} main={mainCardAction} secondary={secondaryCardActions} stateLabel={stateLabel(listItem.state)} factKindLabel={factKindLabel}
                  reasonLabel={reasonLabel} />
                {cardExtras}
              </div>
            )}
          </div>
        </div>
      )}
      {choiceDialog}
      </div>
    </section>
  );
}
