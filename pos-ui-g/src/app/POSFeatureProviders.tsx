import { posRuntimeNotificationId, hashRuntimeOperation } from '../context/runtimeNotificationId';
import { InfoCenterAccess } from './InfoCenterAccess';
import { resolveNoticeAccess, canDisplayNotice, runtimeNotificationSource } from './notificationAccess';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { createApiClient, createCommandId, ApiError, type AuthSnapshot, type POSInvalidationEvent, type POSInvalidationScope } from '../shared/api/client';
import {
  dispositionToBackend,
  mapCashDrawerEvent,
  mapCashSession,
  mapCatalogFolder,
  mapClosedOrder,
  mapFloorPlan,
  mapMenuItem,
  mapOperator,
  mapOrder,
  mapPricingPolicy,
  mapSyncStatus,
  mapTable,
  outboxCount,
  selectedModifiersToPayload,
} from '../shared/backendMappers';
import { getClientDeviceId } from '../shared/clientIdentity';
import { frontendLogger } from '../shared/frontendLogger';
import { intlLocale } from '../shared/dateTime';
import { useI18n } from '../shared/i18n/I18nProvider';
import type { Messages } from '../shared/i18n/ru';
import { hasEntitlement } from '../shared/licenseModules';
import type {
  BackendActorContext,
  BackendCashDrawerEvent,
  BackendCashSession,
  BackendCashSessionCloseSummary,
  BackendCashSessionOpeningPreview,
  BackendCatalogFolder,
  BackendClosedOrder,
  BackendEffectiveCurrencyProfile,
  BackendFloorPlan,
  BackendFloorSection,
  BackendMenuItem,
  BackendOrder,
  GuestTransferPreview,
  BackendOrderPaymentDraftState,
  BackendPOSBehaviorSettings,
  MenuRefreshDiff,
  BackendPrecheck,
  BackendPricingCalculation,
  BackendProvisioningStatus,
  BackendStartupStatus,
  BackendPrintRoutingSalesPoint,
  BackendPricingPolicy,
  BackendPaymentMethodRef,
  BackendShift,
  BackendStorageStatus,
  BackendSyncStatus,
  BackendTable,
} from '../shared/api/schemas';
import { missingCurrencySettings, type CurrencySettings } from '../shared/money';
import {
  AppliedDiscount,
  AppliedSurcharge,
  CashDrawerEvent,
  CashSession,
  ClosedOrder,
  EmployeeShift,
  MenuItem,
  Order,
  POSSection,
  PricingPolicy,
  SelectedModifier,
  Table,
  permissions,
} from '../types';
import { activeIssuedPrecheck, keepReferenceIfEqual, runtimeOperationVariants } from '../context/featureProviderHelpers';
import { builtinPaymentMethods } from '../shared/paymentMethods';
import { useInfoCenter, type InfoCenterTransport, type PosNotificationKind, type PosNotificationLevel } from '../context/InfoCenterContext';
import { AuthProvider } from '../features/auth/useAuth';
import { CashProvider } from '../features/cash/useCash';
import { CatalogProvider } from '../features/catalog/useCatalog';
import { CheckoutProvider, type PaymentDraftState, type PaymentPart, type SplitPaymentResult } from '../features/checkout/useCheckout';
import { clearPaymentRecovery, markPaymentRecoveryConfirmed, paymentRecoveryStorageKey, readPaymentRecovery, storePaymentRecovery, type PaymentCaptureCommand, type PaymentRecovery, type PaymentReplayScope, paymentReplayAllowed } from '../features/checkout/paymentRecovery';
import { ExchangeProvider } from '../features/exchange/useExchange';
import { OrderProvider } from '../features/order/useOrder';
import { PaymentProvider } from '../features/payment/usePayment';
import { POSNavigationProvider } from '../features/platform/usePOSNavigation';
import { PricingProvider } from '../features/pricing/usePricing';
import { ReferenceProvider } from '../features/reference/useReference';
import { StaffProvider } from '../features/staff/useStaff';
import { TerminalProvider } from '../features/terminal/useTerminal';
import { TopologyProvider } from '../features/topology/useTopology';
import {
  applyPOSTheme,
  defaultThemeSettings,
  posThemeSchemes,
  readStoredThemeSettings,
  writeStoredThemeSettings,
  type POSThemeMode,
  type POSThemeScheme,
  type POSThemeSchemeId,
} from '../context/theme';

type LogEvent = { id: string; time: string; msg: string; type: 'info' | 'success'; source?: string };

const CLOSED_ORDERS_PAGE_SIZE = 25;

// Редкий pre-auth fallback: основной readiness path идет через safe system SSE.
export const PRE_AUTH_POLL_INTERVAL_MS = 30000;
const STREAM_FALLBACK_REFRESH_MS = 60000;
const CAPABILITY_POLL_MS = 15000;

function capabilityAuthKey(auth: AuthSnapshot) {
  return JSON.stringify([auth.sessionId, auth.nodeDeviceId, auth.clientDeviceId, auth.restaurantId, auth.actorEmployeeId]);
}

// CaptureOutcome отделяет подтвержденную financial mutation от состояния вторичных
// read-моделей: после confirmed UI больше не имеет права запускать повторный capture
// этой части, даже если refresh не удался.
type CaptureOutcome = { state: 'confirmed' | 'unknown' | 'failed'; errorKey?: string; refreshRequired?: boolean };

/** Одна строка split-оплаты: метод и сумма в minor units, уже ограниченная остатком. */
type CommandResult = { success: boolean; errorKey?: string };
type POSInvalidationHandler = (event: POSInvalidationEvent) => void;

const storageKeys = {
  nodeDeviceId: 'mh-pos.node_device_id',
  restaurantId: 'mh-pos.restaurant_id',
  sessionId: 'mh-pos.session_id',
  selectedOrderId: 'mh-pos.selected_order_id',
  selectedOrderScope: 'mh-pos.selected_order_scope',
  sessionEpoch: 'mh-pos.session_epoch',
};

function initialAuth(): AuthSnapshot {
  return {
    clientDeviceId: getClientDeviceId(),
    nodeDeviceId: localStorage.getItem(storageKeys.nodeDeviceId) ?? '',
    restaurantId: localStorage.getItem(storageKeys.restaurantId) ?? '',
    sessionId: localStorage.getItem(storageKeys.sessionId) ?? '',
    actorEmployeeId: '',
  };
}

function orderSelectionScope(auth: AuthSnapshot, id: string) {
  return JSON.stringify([auth.nodeDeviceId, auth.restaurantId, id]);
}

// Старые preferences без области не доказывают, что заказ относится к текущему терминалу.
function initialSelectedOrder(auth: AuthSnapshot) {
  const id = localStorage.getItem(storageKeys.selectedOrderId);
  if (!id || !auth.nodeDeviceId || !auth.restaurantId) return null;
  return localStorage.getItem(storageKeys.selectedOrderScope) === orderSelectionScope(auth, id) ? id : null;
}

// TST-09: сессия обнуляется только если ранее уже был сохранен epoch (не первый запуск),
// он отличается от текущего процесса, и в браузере вообще есть активная сессия — иначе
// нечего чистить.
export function shouldClearSessionForProcessEpoch(previousEpoch: string | null, nextEpoch: string, hasActiveSession: boolean): boolean {
  return Boolean(previousEpoch) && previousEpoch !== nextEpoch && hasActiveSession;
}

// Backend отдает открытые direct orders в стабильном порядке создания (TST-16), чтобы
// selector «Заказ N из M» не переставлял заказы после каждого редактирования. Поэтому
// fallback «последний измененный open order» считается по updated_at, а не берется как
// первый элемент списка; при равных updated_at выигрывает созданный последним.
export function recoverDirectOrderSelection(activeOrders: BackendOrder[], selectedOrderId: string | null): string | null {
  if (activeOrders.length === 0) return null;
  if (selectedOrderId && activeOrders.some((order) => order.id === selectedOrderId)) return selectedOrderId;
  return activeOrders.reduce((latest, order) => (order.updated_at >= latest.updated_at ? order : latest)).id;
}

interface RuntimeErrorCopy {
  title: string;
  message: string;
  code: string;
  level: PosNotificationLevel;
  kind: PosNotificationKind;
}

// CASH_SESSION_REQUIRED — ожидаемый business gate ("кассовая смена не открыта"), а не
// технический сбой: помечаем его stable-кодом cash_session_not_open, уровнем info и kind
// business, чтобы InfoCenter не считал закрытую смену ошибкой и не увеличивал unread/error
// счетчик (TST-05). Остальные коды ниже — фактические incident-состояния с безопасным,
// не raw-Go текстом, сопоставленным backend error_code/message_key по POS-ERROR-CATALOG.md.
function runtimeErrorCopy(messages: Messages, error: unknown, fallback: string): RuntimeErrorCopy {
  if (!(error instanceof ApiError)) {
    return { title: fallback, message: messages.errors.unknown, code: 'POS_UI_OPERATION_FAILED', level: 'warning', kind: 'incident' };
  }
  switch (error.code) {
    case 'ORDER_SHIFT_REQUIRED':
      return { title: messages.errors.shiftRequiredTitle, message: messages.errors.shiftRequiredMessage, code: 'shift_not_open', level: 'info', kind: 'business' };
    case 'CASH_SESSION_REQUIRED':
      return { title: messages.errors.cashSessionRequiredTitle, message: messages.errors.cashSessionRequiredMessage, code: 'cash_session_not_open', level: 'info', kind: 'business' };
    case 'OPEN_ORDER_ALREADY_EXISTS':
      return { title: messages.errors.orderAlreadyExistsTitle, message: messages.errors.orderAlreadyExistsMessage, code: error.code, level: 'warning', kind: 'incident' };
    case 'MAX_OPEN_ORDERS_REACHED':
      return { title: messages.errors.maxOpenOrdersTitle, message: messages.errors.maxOpenOrdersMessage, code: error.code, level: 'warning', kind: 'incident' };
    case 'ORDER_MENU_CONTEXT_STALE':
      return { title: messages.errors.orderMenuContextStaleTitle, message: messages.errors.orderMenuContextStaleMessage, code: error.code, level: 'info', kind: 'business' };
    case 'PERMISSION_DENIED':
    case 'FORBIDDEN':
      return { title: fallback, message: messages.errors.noPermission, code: error.code, level: 'warning', kind: 'incident' };
    case 'VALIDATION_FAILED':
      return { title: fallback, message: messages.errors.validation, code: error.code, level: 'warning', kind: 'incident' };
    case 'NOT_FOUND':
      return { title: fallback, message: messages.errors.notFound, code: error.code, level: 'warning', kind: 'incident' };
    case 'SALE_STOP_LIST_CONFLICT':
      return { title: fallback, message: messages.errors.stopListConflict, code: error.code, level: 'warning', kind: 'incident' };
    case 'MENU_SOURCE_RESTRICTED':
      return { title: fallback, message: messages.errors.sourceMenuRestricted, code: error.code, level: 'warning', kind: 'business' };
    case 'MENU_SOURCE_MISMATCH':
      return { title: fallback, message: messages.errors.sourceMenuMismatch, code: error.code, level: 'warning', kind: 'business' };
    case 'QUARANTINED_ITEM_RESTRICTED':
      return { title: fallback, message: messages.errors.quarantinedItemRestricted, code: error.code, level: 'warning', kind: 'business' };
    case 'ORDER_EXCLUDED_ITEM':
      return { title: fallback, message: messages.errors.excludedOrderItem, code: error.code, level: 'warning', kind: 'business' };
    case 'ORDER_MENU_REFRESH_DISABLED':
      return { title: fallback, message: messages.errors.menuRefreshDisabled, code: error.code, level: 'info', kind: 'business' };
    case 'ORDER_MENU_REFRESH_NOT_OPEN':
      return { title: fallback, message: messages.errors.menuRefreshNotOpen, code: error.code, level: 'info', kind: 'business' };
    case 'ORDER_MENU_REFRESH_CONFLICT':
      return { title: fallback, message: messages.errors.menuRefreshConflict, code: error.code, level: 'warning', kind: 'business' };
    case 'DUPLICATE_COMMAND':
    case 'CONFLICT':
      return { title: fallback, message: messages.errors.conflict, code: error.code, level: 'warning', kind: 'incident' };
    case 'RATE_LIMITED':
      return { title: fallback, message: messages.errors.rateLimit, code: error.code, level: 'warning', kind: 'incident' };
    // Недоступность базы гостей не блокирует продажу: заказ продолжается с
    // анонимным гостем, поэтому это business-состояние, а не сбой кассы.
    case 'GUESTS_UNAVAILABLE':
      return { title: fallback, message: messages.errors.guestsUnavailable, code: error.code, level: 'info', kind: 'business' };
    case 'GUESTS_CLOUD_UNAVAILABLE':
      return { title: fallback, message: messages.errors.guestsCloudUnavailable, code: error.code, level: 'info', kind: 'business' };
    case 'SESSION_REQUIRED':
    case 'SESSION_REVOKED':
      return { title: fallback, message: messages.errors.sessionRequired, code: error.code, level: 'warning', kind: 'incident' };
    case 'INTERNAL_ERROR':
      return { title: fallback, message: messages.errors.server, code: error.code, level: 'danger', kind: 'incident' };
    default:
      return { title: fallback, message: messages.errors.unknown, code: error.code || 'POS_UI_OPERATION_FAILED', level: 'warning', kind: 'incident' };
  }
}

export const POSFeatureProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pushNotification, recoverNotification, setTransport: setInfoCenterTransport, syncNow: syncInfoCenter } = useInfoCenter();
  const { t, messages, locale } = useI18n();
  const [currentSection, setCurrentSection] = useState<POSSection>('floor');
  const [activeFloorPlanId, setActiveFloorPlanIdState] = useState<string>('');
  const [themeSettings, setThemeSettings] = useState(() => {
    if (typeof window === 'undefined') return defaultThemeSettings;
    return readStoredThemeSettings();
  });
  const [isPinLocked, setPinLocked] = useState<boolean>(true);
  const [selectedTableId, setSelectedTableIdState] = useState<string | null>(null);

  useEffect(() => {
    applyPOSTheme(themeSettings);
    writeStoredThemeSettings(themeSettings);
  }, [themeSettings]);

  const [auth, setAuthState] = useState<AuthSnapshot>(() => initialAuth());
  const authRef = useRef<AuthSnapshot>(auth);
  const api = useMemo(() => createApiClient(() => authRef.current), []);

  const [actor, setActor] = useState<BackendActorContext | null>(null);
  const actorRef = useRef<BackendActorContext | null>(null);
  const actorScopeRef = useRef(actor ? capabilityAuthKey(auth) : '');
  // Даже возврат к прежней паре session/scope не делает старый запрос актуальным.
  const authScopeGenerationRef = useRef(0);
  const cashSummaryRequestRef = useRef(0);
  const cashDrawerRequestRef = useRef(0);
  const cashSessionIdentityRef = useRef<string | null>(null);
  const actorReadSequenceRef = useRef(0);
  const opsReadSequenceRef = useRef(0);
  const invalidationSubscribersRef = useRef<Array<{ scopes: Set<POSInvalidationScope>; handler: POSInvalidationHandler }>>([]);
  const pendingScopesRef = useRef<Set<POSInvalidationScope>>(new Set());
  const scopeTimerRef = useRef<number | null>(null);
  const queueScopeRefreshRef = useRef<(event: POSInvalidationEvent) => void>(() => undefined);
  const refreshAllRef = useRef<(permissionsOverride?: string[]) => Promise<void>>(async () => undefined);
  // Последний начатый provisioning request является authoritative: медленный
  // polling response не должен перезаписать более свежую mutation/проверку.
  const provisioningRequestSequenceRef = useRef(0);
  const [shift, setShift] = useState<BackendShift | null>(null);
  const [recentShifts, setRecentShifts] = useState<BackendShift[]>([]);
  const [cashSessionDto, setCashSessionDto] = useState<BackendCashSession | null>(null);
  const [cashSessionCloseSummary, setCashSessionCloseSummary] = useState<BackendCashSessionCloseSummary | null>(null);
  const [cashSessionCloseSummaryLoading, setCashSessionCloseSummaryLoading] = useState<boolean>(false);
  const [cashSessionCloseSummaryError, setCashSessionCloseSummaryError] = useState<string>('');
  const [cashSessionOpeningPreview, setCashSessionOpeningPreview] = useState<BackendCashSessionOpeningPreview | null>(null);
  const [cashSessionOpeningPreviewLoading, setCashSessionOpeningPreviewLoading] = useState<boolean>(false);
  const [cashSessionOpeningPreviewError, setCashSessionOpeningPreviewError] = useState<string>('');
  const [salesPointsDto, setSalesPointsDto] = useState<BackendPrintRoutingSalesPoint[]>([]);
  const [salesPointsLoading, setSalesPointsLoading] = useState<boolean>(false);
  const [salesPointsError, setSalesPointsError] = useState<string>('');
  const [paymentMethodsDto, setPaymentMethodsDto] = useState<BackendPaymentMethodRef[]>(builtinPaymentMethods(messages));
  const [cashDrawerEventsDto, setCashDrawerEventsDto] = useState<BackendCashDrawerEvent[]>([]);
  const [floorPlansDto, setFloorPlansDto] = useState<BackendFloorPlan[]>([]);
  const [tablesDto, setTablesDto] = useState<BackendTable[]>([]);
  const [activeOrdersDto, setActiveOrdersDto] = useState<BackendOrder[]>([]);
  const [menuDto, setMenuDto] = useState<BackendMenuItem[]>([]);
  const [pricingPoliciesDto, setPricingPoliciesDto] = useState<BackendPricingPolicy[]>([]);
  const [prechecksDto, setPrechecksDto] = useState<BackendPrecheck[]>([]);
  const [currentPricingDto, setCurrentPricingDto] = useState<BackendPricingCalculation | null>(null);
  const [closedOrdersDto, setClosedOrdersDto] = useState<BackendClosedOrder[]>([]);
  const [closedOrdersPage, setClosedOrdersPage] = useState<number>(1);
  const [closedOrdersHasNextPage, setClosedOrdersHasNextPage] = useState<boolean>(false);
  const [closedOrdersLoading, setClosedOrdersLoading] = useState<boolean>(false);
  const [closedOrdersError, setClosedOrdersError] = useState<string>('');
  const [closedOrdersBusinessDate, setClosedOrdersBusinessDate] = useState<string>('');
  const [syncStatusDto, setSyncStatusDto] = useState<BackendSyncStatus | null>(null);
  const [storageStatusDto, setStorageStatusDto] = useState<BackendStorageStatus | null>(null);
  const [provisioningStatusDto, setProvisioningStatusDto] = useState<BackendProvisioningStatus | null>(null);
  const [provisioningLoading, setProvisioningLoading] = useState<boolean>(false);
  const [provisioningError, setProvisioningError] = useState<string>('');
  const [provisioningLastPollAt, setProvisioningLastPollAt] = useState<number>(() => Date.now());
  const [startupStatusDto, setStartupStatusDto] = useState<BackendStartupStatus | null>(null);
  const [logEvents, setLogEvents] = useState<LogEvent[]>([]);
  const [entitlements, setEntitlements] = useState<Record<string, boolean>>({});
  const [entitlementsReady, setEntitlementsReady] = useState(false);
  const entitlementsRef = useRef(entitlements); entitlementsRef.current = entitlements;
  const entitlementsReadyRef = useRef(entitlementsReady); entitlementsReadyRef.current = entitlementsReady;
  const capabilityRef = useRef({ key: capabilityAuthKey(auth), sequence: 0, controller: null as AbortController | null, pending: null as Promise<void> | null, timer: null as ReturnType<typeof setTimeout> | null, started: 0, wallStarted: 0, deadline: 0, wallDeadline: 0, allowed: false, verified: false });
  const [selectedOrderId, setSelectedOrderIdState] = useState<string | null>(() => initialSelectedOrder(auth));
  const [orderBehaviorDto, setOrderBehaviorDto] = useState<BackendPOSBehaviorSettings | null>(null);
  const [currencyProfileDto, setCurrencyProfileDto] = useState<BackendEffectiveCurrencyProfile | null>(null);
  // React хранит только локальную проекцию backend-owned draft state. Каждое
  // изменение последовательно сохраняется в SQLite до начала financial capture.
  const [paymentDraftsByOrder, setPaymentDraftsByOrder] = useState<Record<string, PaymentDraftState>>({});
  // Epoch ms, до которого PIN rate limiter (RATE_LIMITED) блокирует новые попытки
  // входа. PinLogin использует его для динамического countdown-таймера на экране.
  const [pinRateLimitedUntil, setPinRateLimitedUntil] = useState<number | null>(null);
  // Добавлен последним в последовательности useState намеренно: тестовый
  // harness POSFeatureProviders.workflow.test.tsx подменяет useState на
  // позиционный slot-массив фиксированной длины (см. hookRuntime), поэтому
  // новый useState где-то в середине сдвинул бы индексы всех последующих
  // вызовов и незаметно подсунул бы им чужие значения.
  const [catalogFoldersDto, setCatalogFoldersDto] = useState<BackendCatalogFolder[]>([]);
  const paymentRecoveryKey = paymentRecoveryStorageKey(auth);
  const [paymentRecovery, setPaymentRecovery] = useState<PaymentRecovery | null>(() => readPaymentRecovery(paymentRecoveryKey));
  const [paymentRecoveryBusy, setPaymentRecoveryBusy] = useState(false);
  const [activeOrdersReadScope, setActiveOrdersReadScope] = useState('');
  const [activePricingSnapshot, setActivePricingSnapshot] = useState<{
    scope: string;
    orders: Record<string, { version?: number; total: number }>;
  }>({ scope: '', orders: {} });
  // Готовность только отображения: исходные суммы заказа и payment draft не меняются.
  const [currentPricingReadScope, setCurrentPricingReadScope] = useState('');
  const [sectionsDto, setSectionsDto] = useState<BackendFloorSection[]>([]);
  const [activeSectionId, setActiveSectionIdState] = useState('');
  const [pinLoginRejected, setPinLoginRejected] = useState(false);
  const selectedOrderIdentityRef = useRef(selectedOrderId); selectedOrderIdentityRef.current = selectedOrderId;
  const selectedOrderRequestSequenceRef = useRef(0);
  const selectedTableIdentityRef = useRef(selectedTableId); selectedTableIdentityRef.current = selectedTableId;
  const paymentRecoveryRef = useRef(paymentRecovery);
  const paymentRecoveryKeyRef = useRef(paymentRecoveryKey); paymentRecoveryKeyRef.current = paymentRecoveryKey;
  const captureInFlightRef = useRef(false);
  const paymentDraftSaveQueuesRef = useRef<Map<string, Promise<void>>>(new Map());
  const paymentRecoveryReplayScopeRef = useRef<PaymentReplayScope | null>(null);

  useEffect(() => {
    const pending = readPaymentRecovery(paymentRecoveryKey);
    paymentRecoveryRef.current = pending; setPaymentRecovery(pending);
    paymentRecoveryReplayScopeRef.current = null; setPaymentRecoveryBusy(false);
  }, [paymentRecoveryKey, auth.sessionId]);

  const tableModeEnabled = useMemo(() => hasEntitlement(entitlements, 'table-mode'), [entitlements]);
  const deliveryAllowed = entitlementsReady && hasEntitlement(entitlements, 'delivery') && Boolean(actor?.permissions.includes(permissions.DELIVERY_MANAGE));
  // Закрытый guests не создаёт отдельный путь оплаты guest_settlement через базовый список заказов.
  const guestsAllowed = entitlementsReady && hasEntitlement(entitlements, 'guests');
  const orderVisible = useCallback((order: BackendOrder | undefined) => !order || ((order.purpose !== 'guest_settlement' || guestsAllowed) && (!['delivery', 'pickup'].includes(order.fulfillment_mode ?? '') || deliveryAllowed)), [deliveryAllowed, guestsAllowed]);
  const activeOrdersScope = `${paymentRecoveryStorageKey(auth)}/${auth.sessionId}/${tableModeEnabled ? activeSectionId ? `section:${activeSectionId}` : activeFloorPlanId : 'direct'}`;
  const activeOrdersScopeRef = useRef(activeOrdersScope); activeOrdersScopeRef.current = activeOrdersScope;

  const isEdgePaired = useMemo(
    () => Boolean(auth.nodeDeviceId && auth.restaurantId),
    [auth.nodeDeviceId, auth.restaurantId],
  );

  useEffect(() => {
    actorRef.current = actor;
  }, [actor]);

  const handleError = useCallback((error: unknown, fallback: string) => {
    const copy = runtimeErrorCopy(messages, error, fallback);
    const id = posRuntimeNotificationId(fallback);
    pushNotification({
      id,
      scope: 'shell',
      page: 'runtime',
      level: copy.level,
      kind: copy.kind,
      title: copy.title,
      message: copy.message,
      source: runtimeNotificationSource(fallback, copy.kind === 'business') ?? (copy.kind === 'business' ? 'pos.business_state' : 'pos.runtime'),
      errorCode: copy.code,
      supportDetails: error instanceof ApiError && error.correlationId
        ? { correlation_id: error.correlationId }
        : undefined,
    });
    return id;
  }, [pushNotification]);

  const recoverError = useCallback((fallback: string) => {
    // Успешная операция завершает occurrence: запись остается в терминальной истории
    // InfoCenter (TST-06 audit), но перестает всплывать, а следующий сбой с тем же
    // стабильным ключом появляется как новый непрочитанный incident.
    recoverNotification(posRuntimeNotificationId(fallback));
    // Закрываем occurrence ключей, созданных до перехода на locale-neutral identity.
    runtimeOperationVariants(fallback).forEach((variant) => recoverNotification(hashRuntimeOperation(variant)));
  }, [recoverNotification]);

  // cash_session_conflict — стабильный UI-код для CONFLICT/DUPLICATE_COMMAND именно на cash
  // session mutations (open/close/drawer event), чтобы отличать реальный конфликт состояния
  // кассовой смены от generic errors.conflict других доменов (TST-05).
  const handleCashSessionError = useCallback((error: unknown, fallback: string) => {
    if (error instanceof ApiError && (error.code === 'CONFLICT' || error.code === 'DUPLICATE_COMMAND')) {
      const id = posRuntimeNotificationId(fallback);
      pushNotification({
        id,
        scope: 'shell',
        page: 'runtime',
        level: 'warning',
        kind: 'incident',
        title: fallback,
        message: t('errors.cashSessionConflictMessage'),
        source: 'pos.runtime',
        errorCode: 'cash_session_conflict',
        supportDetails: error.correlationId ? { correlation_id: error.correlationId } : undefined,
      });
      return id;
    }
    return handleError(error, fallback);
  }, [handleError, pushNotification]);

  const readOr = useCallback(async <T,>(read: () => Promise<T>, fallback: T, operation: string): Promise<T> => {
    try {
      const value = await read();
      recoverError(operation);
      return value;
    } catch (error) {
      if (operation === t('ops.storageStatusLoadFailed')) {
        // edge_status_unavailable — только когда чтение техстатуса реально недоступно
        // (сетевая/permission ошибка), не путать с бизнес-состоянием закрытой смены (TST-05).
        const id = posRuntimeNotificationId(operation);
        pushNotification({
          id,
          scope: 'shell',
          page: 'runtime',
          level: 'info',
          kind: 'incident',
          title: t('errors.storageStatusTitle'),
          message: t('errors.storageStatusMessage'),
          source: 'pos.runtime',
          errorCode: 'edge_status_unavailable',
          supportDetails: error instanceof ApiError && error.correlationId
            ? { correlation_id: error.correlationId }
            : undefined,
        });
      } else if (operation === t('ops.syncStatusLoadFailed')) {
        // sync_unavailable — стабильный код для сбоя чтения статуса синхронизации Edge↔Cloud,
        // чтобы отличать его от generic unknown и не путать с бизнес-состояниями кассы/смены.
        const id = posRuntimeNotificationId(operation);
        pushNotification({
          id,
          scope: 'shell',
          page: 'runtime',
          level: 'warning',
          kind: 'incident',
          title: t('errors.syncUnavailableTitle'),
          message: t('errors.syncUnavailableMessage'),
          source: 'pos.runtime',
          errorCode: 'sync_unavailable',
          supportDetails: error instanceof ApiError && error.correlationId
            ? { correlation_id: error.correlationId }
            : undefined,
        });
      } else {
        handleError(error, operation);
      }
      return fallback;
    }
  }, [handleError, pushNotification, recoverError]);

  const refreshEntitlements = useCallback(async () => {
    const state = capabilityRef.current;
    const key = capabilityAuthKey(authRef.current);
    if (!authRef.current.sessionId || !authRef.current.nodeDeviceId || !authRef.current.actorEmployeeId) { entitlementsRef.current = {}; entitlementsReadyRef.current = !authRef.current.sessionId; setEntitlements({}); setEntitlementsReady(!authRef.current.sessionId); return; }
    if (state.key !== key) return;
    if (state.pending) return state.pending;
    const controller = new AbortController(); state.controller = controller;
    const sequence = ++state.sequence;
    const started = performance.now(); const wallStarted = Date.now();
    const current = () => state.sequence === sequence && state.key === key && capabilityAuthKey(authRef.current) === key && !controller.signal.aborted;
    const close = () => { if (state.timer !== null) clearTimeout(state.timer); state.timer = null; state.allowed = false; state.verified = false; entitlementsRef.current = {}; entitlementsReadyRef.current = true; setEntitlements({}); setEntitlementsReady(true); };
    const pending = (async () => {
      try {
        const projection = await api.getCapabilities(controller.signal);
        if (!current()) return;
        const elapsed = performance.now() - started; const wallElapsed = Date.now() - wallStarted;
        const lifetime = Date.parse(projection.valid_until) - Date.parse(projection.server_now);
        if (!Number.isFinite(lifetime) || elapsed < 0 || Math.abs(elapsed - wallElapsed) > 1000 || (projection.allowed.length > 0 && lifetime <= elapsed)) { close(); return; }
        recoverError(t('ops.entitlementsLoadFailed'));
        if (state.timer !== null) clearTimeout(state.timer);
        state.started = started; state.wallStarted = wallStarted; state.deadline = started + lifetime; state.wallDeadline = wallStarted + lifetime;
        state.allowed = projection.allowed.length > 0; state.verified = true;
        state.timer = state.allowed ? setTimeout(() => { if (state.key === key && capabilityAuthKey(authRef.current) === key) close(); }, Math.min(lifetime - elapsed, 2147483647)) : null;
        const resolved = Object.fromEntries(projection.allowed.map(id => [id, true]));
        entitlementsRef.current = resolved; entitlementsReadyRef.current = true; setEntitlements(resolved); setEntitlementsReady(true);
      } catch (error) {
        if (!current()) return;
        const transport = error instanceof ApiError && (error.category === 'network' || error.category === 'timeout');
        const elapsed = performance.now() - state.started; const wallElapsed = Date.now() - state.wallStarted;
        if (!transport || !state.allowed || elapsed < 0 || performance.now() >= state.deadline || Date.now() >= state.wallDeadline || Math.abs(elapsed - wallElapsed) > 1000) close();
        handleError(error, t('ops.entitlementsLoadFailed'));
      }
    })();
    state.pending = pending;
    try { await pending; } finally { if (state.pending === pending) { state.pending = null; state.controller = null; } }
  }, [api, handleError, recoverError]);

  const setAuth = useCallback((next: AuthSnapshot) => {
    if (capabilityAuthKey(authRef.current) !== capabilityAuthKey(next)) {
      ++selectedOrderRequestSequenceRef.current;
      ++authScopeGenerationRef.current;
      ++actorReadSequenceRef.current;
      ++cashSummaryRequestRef.current;
      ++cashDrawerRequestRef.current;
      cashSessionIdentityRef.current = null;
      setShift(null);
      setRecentShifts([]);
      setCashSessionDto(null);
      setCashSessionCloseSummary(null);
      setCashSessionCloseSummaryLoading(false);
      setCashSessionCloseSummaryError('');
      setCashDrawerEventsDto([]);
      setCurrencyProfileDto(null);
      setPaymentMethodsDto(builtinPaymentMethods(messages));
      setClosedOrdersDto([]);
      setClosedOrdersHasNextPage(false);
      setSyncStatusDto(null);
      setStorageStatusDto(null);
    }
    if (authRef.current.restaurantId !== next.restaurantId || authRef.current.nodeDeviceId !== next.nodeDeviceId) {
      // Выбор — только UI-контекст; сам заказ и его история не изменяются.
      selectedOrderIdentityRef.current = null; selectedTableIdentityRef.current = null;
      setSelectedOrderIdState(null); setSelectedTableIdState(null);
      localStorage.removeItem(storageKeys.selectedOrderId);
      localStorage.removeItem(storageKeys.selectedOrderScope);
    }
    const state = capabilityRef.current;
    const key = capabilityAuthKey(next);
    if (state.key !== key) {
      actorScopeRef.current = '';
      state.sequence++; state.controller?.abort(); state.controller = null; state.pending = null;
      if (state.timer !== null) clearTimeout(state.timer);
      state.timer = null; state.allowed = false; state.verified = false; state.key = key;
      entitlementsRef.current = {}; entitlementsReadyRef.current = !next.sessionId; setEntitlements({}); setEntitlementsReady(!next.sessionId);
    }
    authRef.current = next;
    setAuthState(next);
    if (next.nodeDeviceId) localStorage.setItem(storageKeys.nodeDeviceId, next.nodeDeviceId);
    else localStorage.removeItem(storageKeys.nodeDeviceId);
    if (next.restaurantId) localStorage.setItem(storageKeys.restaurantId, next.restaurantId);
    else localStorage.removeItem(storageKeys.restaurantId);
    if (next.sessionId) localStorage.setItem(storageKeys.sessionId, next.sessionId);
    else localStorage.removeItem(storageKeys.sessionId);
  }, [messages]);

  const applyProvisioningStatus = useCallback((status: BackendProvisioningStatus) => {
    setProvisioningStatusDto(status);
    if (!status.paired) {
      setActor(null);
    }
    setAuth({
      ...authRef.current,
      nodeDeviceId: status.node_device_id || authRef.current.nodeDeviceId,
      restaurantId: status.paired && status.restaurant_id ? status.restaurant_id : '',
      sessionId: status.paired ? authRef.current.sessionId : '',
      actorEmployeeId: status.paired ? authRef.current.actorEmployeeId : '',
    });
  }, [setAuth]);

  const addLogEvent = useCallback((msg: string, type: 'info' | 'success' = 'info', source?: string) => {
    setLogEvents((prev) => [
      { ...(source ? { source } : {}),
        id: `${Date.now()}-${Math.random()}`,
        time: new Date().toLocaleTimeString(intlLocale(locale)),
        msg,
        type,
      },
      ...prev.slice(0, 19),
    ]);
  }, [locale]);

  const clearAuthenticatedState = useCallback(() => {
    localStorage.removeItem(storageKeys.sessionId);
    localStorage.removeItem(storageKeys.selectedOrderId);
    localStorage.removeItem(storageKeys.selectedOrderScope);
    setAuth({ ...authRef.current, sessionId: '', actorEmployeeId: '' });
    setActor(null);
    setShift(null);
    setCashSessionDto(null);
    setCashSessionCloseSummary(null);
    setCashDrawerEventsDto([]);
    setSelectedOrderIdState(null);
    setSelectedTableIdState(null);
    setPinLocked(true);
    setPinLoginRejected(false);
  }, [setAuth]);

  const setSelectedOrderId = useCallback((id: string | null) => {
    ++selectedOrderRequestSequenceRef.current;
    selectedOrderIdentityRef.current = id;
    setSelectedOrderIdState(id);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(storageKeys.selectedOrderScope);
      if (id && authRef.current.nodeDeviceId && authRef.current.restaurantId) {
        localStorage.setItem(storageKeys.selectedOrderId, id);
        localStorage.setItem(storageKeys.selectedOrderScope, orderSelectionScope(authRef.current, id));
      } else localStorage.removeItem(storageKeys.selectedOrderId);
    }
  }, []);

  const subscribeInvalidation = useCallback((scopes: POSInvalidationScope[], handler: POSInvalidationHandler) => {
    const item = { scopes: new Set(scopes), handler };
    invalidationSubscribersRef.current.push(item);
    return () => {
      invalidationSubscribersRef.current = invalidationSubscribersRef.current.filter((candidate) => candidate !== item);
    };
  }, []);

  const emitInvalidation = useCallback((event: POSInvalidationEvent) => {
    invalidationSubscribersRef.current.forEach(({ scopes, handler }) => {
      if (scopes.has(event.scope) || scopes.has('all') || event.scope === 'all') handler(event);
    });
  }, []);

  const refreshIdentity = useCallback(async () => {
    try {
      const status = await api.getPairingStatus();
      recoverError(t('ops.pairingStatusFailed'));
      const nodeDeviceId = status.node_device_id ?? status.identity?.node_device_id ?? authRef.current.nodeDeviceId;
      const restaurantId = status.restaurant_id ?? status.identity?.restaurant_id ?? authRef.current.restaurantId;
      if (status.paired && nodeDeviceId && restaurantId) {
        setAuth({ ...authRef.current, nodeDeviceId, restaurantId });
        return;
      }
      const provisioning = await api.getProvisioningStatus();
      applyProvisioningStatus(provisioning);
    } catch (error) {
      handleError(error, t('ops.pairingStatusFailed'));
    }
  }, [api, applyProvisioningStatus, handleError, recoverError, setAuth]);

  const refreshProvisioningStatus = useCallback(async () => {
    const requestSequence = ++provisioningRequestSequenceRef.current;
    setProvisioningLoading(true);
    setProvisioningError('');
    try {
      const status = await api.getProvisioningStatus();
      if (requestSequence !== provisioningRequestSequenceRef.current) return;
      applyProvisioningStatus(status);
      recoverError(t('ops.provisioningStatusFailed'));
    } catch (error) {
      if (requestSequence !== provisioningRequestSequenceRef.current) return;
      setProvisioningError(t('pair.error'));
      handleError(error, t('ops.provisioningStatusFailed'));
    } finally {
      if (requestSequence === provisioningRequestSequenceRef.current) {
        setProvisioningLoading(false);
        setProvisioningLastPollAt(Date.now());
      }
    }
  }, [api, applyProvisioningStatus, handleError, recoverError]);

  // Pre-auth readiness для PIN-экрана: активная точка продаж этого Edge и
  // наличие активных сотрудников; при сетевой ошибке сохраняем последний снимок.
  const refreshStartupStatus = useCallback(async () => {
    try {
      const status = await api.getStartupStatus();
      setStartupStatusDto(status);
      recoverError(t('ops.startupStatusLoadFailed'));
      // TST-09: process session epoch меняется при каждом рестарте Edge backend.
      // Сохраненный session_id, выданный предыдущим процессом, отзывается backend
      // при первом protected-запросе, но здесь мы очищаем его проактивно, чтобы UI
      // сразу показал PIN, а не мигнул авторизованным экраном перед 401.
      const nextEpoch = status.session_epoch?.trim();
      if (nextEpoch) {
        const previousEpoch = localStorage.getItem(storageKeys.sessionEpoch);
        if (shouldClearSessionForProcessEpoch(previousEpoch, nextEpoch, Boolean(authRef.current.sessionId))) {
          clearAuthenticatedState();
        }
        localStorage.setItem(storageKeys.sessionEpoch, nextEpoch);
      }
    } catch (error) {
      // Ошибка чтения не должна блокировать PIN-экран сильнее, чем последний известный статус.
      handleError(error, t('ops.startupStatusLoadFailed'));
    }
  }, [api, clearAuthenticatedState, handleError, recoverError]);

  const loadCashSessionCloseSummary = useCallback(async (cashSessionId?: string) => {
    const targetId = cashSessionId ?? cashSessionDto?.id;
    const generation = authScopeGenerationRef.current;
    const key = capabilityAuthKey(authRef.current);
    const request = ++cashSummaryRequestRef.current;
    const current = () => generation === authScopeGenerationRef.current && request === cashSummaryRequestRef.current && actorScopeRef.current === key && actorRef.current?.permissions.includes(permissions.CASH_SESSION_VIEW);
    if (!targetId || !authRef.current.sessionId) {
      setCashSessionCloseSummary(null);
      setCashSessionCloseSummaryError('');
      return null;
    }
    if (!current()) return null;
    setCashSessionCloseSummaryLoading(true);
    setCashSessionCloseSummaryError('');
    try {
      const summary = await api.getCashSessionCloseSummary(targetId);
      if (!current()) return null;
      setCashSessionCloseSummary(summary);
      recoverError(t('ops.cashSessionSummaryLoadFailed'));
      return summary;
    } catch (error) {
      if (!current()) return null;
      setCashSessionCloseSummary(null);
      setCashSessionCloseSummaryError(t('errors.unknown'));
      handleError(error, t('ops.cashSessionSummaryLoadFailed'));
      return null;
    } finally {
      if (current()) setCashSessionCloseSummaryLoading(false);
    }
  }, [api, cashSessionDto?.id, handleError, recoverError]);

  // loadCashSessionOpeningPreview читает read-only opening balance для формы открытия
  // кассовой смены (OPEN-A): сумма всегда приходит с backend (тот же путь, что и
  // фактическое открытие), UI не пересчитывает ее самостоятельно.
  const loadCashSessionOpeningPreview = useCallback(async (salesPointId?: string) => {
    if (!authRef.current.sessionId) {
      setCashSessionOpeningPreview(null);
      setCashSessionOpeningPreviewError('');
      return null;
    }
    setCashSessionOpeningPreviewLoading(true);
    setCashSessionOpeningPreviewError('');
    try {
      const preview = await api.getCashSessionOpeningPreview(salesPointId);
      setCashSessionOpeningPreview(preview);
      return preview;
    } catch (error) {
      setCashSessionOpeningPreview(null);
      setCashSessionOpeningPreviewError(t('errors.unknown'));
      handleError(error, t('ops.cashSessionOpeningPreviewLoadFailed'));
      return null;
    } finally {
      setCashSessionOpeningPreviewLoading(false);
    }
  }, [api, handleError, t]);

  // loadCashDrawerEvents восстанавливает журнал денежного ящика из backend, чтобы события
  // переживали refresh и не оставались только optimistic UI-состоянием. Backend навязывает
  // restaurant/device scope, поэтому фильтруем только по текущей cash session.
  const loadCashDrawerEvents = useCallback(async (cashSessionId?: string) => {
    const targetId = cashSessionId ?? cashSessionDto?.id;
    const generation = authScopeGenerationRef.current;
    const key = capabilityAuthKey(authRef.current);
    const request = ++cashDrawerRequestRef.current;
    const current = () => generation === authScopeGenerationRef.current && request === cashDrawerRequestRef.current && actorScopeRef.current === key && actorRef.current?.permissions.includes(permissions.CASH_SESSION_VIEW);
    if (!targetId || !authRef.current.sessionId) {
      setCashDrawerEventsDto([]);
      return;
    }
    if (!current()) return;
    try {
      const events = await api.listCashDrawerEvents(targetId);
      if (!current()) return;
      setCashDrawerEventsDto(events);
      recoverError(t('ops.cashDrawerEventsLoadFailed'));
    } catch (error) {
      if (!current()) return;
      // Журнал ящика не критичен для работы кассы: при ошибке чтения не роняем POS,
      // сводка и expected cash считаются backend summary независимо от этого списка.
      setCashDrawerEventsDto([]);
      handleError(error, t('ops.cashDrawerEventsLoadFailed'));
    }
  }, [api, cashSessionDto?.id, handleError, recoverError]);

  const refreshOps = useCallback(async (permissionsOverride?: string[]) => {
    if (!authRef.current.sessionId || !authRef.current.nodeDeviceId) return;
    const readKey = capabilityAuthKey(authRef.current);
    const generation = authScopeGenerationRef.current;
    const sequence = ++opsReadSequenceRef.current;
    const current = () => sequence === opsReadSequenceRef.current && generation === authScopeGenerationRef.current && readKey === capabilityAuthKey(authRef.current) && actorScopeRef.current === readKey && actorRef.current?.employee_id === authRef.current.actorEmployeeId && actorRef.current?.restaurant_id === authRef.current.restaurantId;
    if (!current()) return;
    const effectivePermissions = permissionsOverride ?? actorRef.current?.permissions ?? [];
    const mayRead = (permission: string) => effectivePermissions.includes(permission) && !!actorRef.current?.permissions.includes(permission);
    const mayReadCurrentShift = mayRead(permissions.EMPLOYEE_SHIFT_VIEW);
    const mayReadRecentShifts = mayRead(permissions.EMPLOYEE_SHIFT_RECENT);
    const [currentShift, shifts] = await Promise.all([
      mayReadCurrentShift ? readOr(() => api.getCurrentShift(), null, t('ops.currentShiftLoadFailed')) : Promise.resolve(null),
      mayReadRecentShifts ? readOr(() => api.listRecentShifts(), [], t('ops.recentShiftsLoadFailed')) : Promise.resolve([]),
    ]);
    if (!current()) return;
    const permittedShift = mayReadCurrentShift && mayRead(permissions.EMPLOYEE_SHIFT_VIEW) ? currentShift : null;
    const setCurrentCash = (next: BackendCashSession | null) => {
      if (cashSessionIdentityRef.current !== (next?.id ?? null)) {
        ++cashSummaryRequestRef.current;
        ++cashDrawerRequestRef.current;
        cashSessionIdentityRef.current = next?.id ?? null;
        setCashSessionCloseSummary(null);
        setCashSessionCloseSummaryLoading(false);
        setCashSessionCloseSummaryError('');
        setCashDrawerEventsDto([]);
      }
      setCashSessionDto(next);
    };
    // shift входит в зависимости refreshDirectory/refreshFloor: без сохранения ссылки
    // каждый цикл фонового обновления перезапускал бы их эффекты и повторно тянул
    // menu/items, pricing/policies и orders/active теми же данными.
    setShift((previous) => keepReferenceIfEqual(previous, permittedShift));
    setRecentShifts(mayReadRecentShifts && mayRead(permissions.EMPLOYEE_SHIFT_RECENT) ? shifts : []);
    if (!permittedShift) {
      setCurrentCash(null);
      setCashSessionCloseSummary(null);
      setCashDrawerEventsDto([]);
      return;
    }
    if (!effectivePermissions.includes(permissions.CASH_SESSION_VIEW) || !actorRef.current?.permissions.includes(permissions.CASH_SESSION_VIEW)) {
      setCurrentCash(null);
      setCashSessionCloseSummary(null);
      setCashSessionCloseSummaryLoading(false);
      setCashDrawerEventsDto([]);
      return;
    }
    const currentCash = await readOr(() => api.getCurrentCashSession(), null, t('ops.currentCashSessionLoadFailed'));
    if (!current() || !actorRef.current?.permissions.includes(permissions.CASH_SESSION_VIEW)) return;
    setCurrentCash(currentCash);
    if (currentCash) {
      await loadCashSessionCloseSummary(currentCash.id);
      if (!current() || !actorRef.current?.permissions.includes(permissions.CASH_SESSION_VIEW)) return;
      await loadCashDrawerEvents(currentCash.id);
    } else {
      setCashSessionCloseSummary(null);
      setCashDrawerEventsDto([]);
    }
  }, [api, loadCashSessionCloseSummary, loadCashDrawerEvents, readOr]);

  const refreshSalesPoints = useCallback(async () => {
    if (!authRef.current.sessionId) return [];
    setSalesPointsLoading(true);
    setSalesPointsError('');
    try {
      const rows = await api.listPrintRoutingSalesPoints();
      recoverError(t('ops.salesPointsLoadFailed'));
      const activeRows = rows.filter((item) => item.is_active);
      setSalesPointsDto(activeRows);
      return activeRows;
    } catch (error) {
      setSalesPointsDto([]);
      setSalesPointsError(t('cash.salesPointLoadFailed'));
      handleError(error, t('ops.salesPointsLoadFailed'));
      return [];
    } finally {
      setSalesPointsLoading(false);
    }
  }, [api, handleError, recoverError]);

  const currentScopedActor = useCallback(() => {
    const current = actorRef.current;
    return actorScopeRef.current === capabilityAuthKey(authRef.current) && current?.employee_id === authRef.current.actorEmployeeId && current.restaurant_id === authRef.current.restaurantId ? current : null;
  }, []);

  const refreshPaymentMethods = useCallback(async () => {
    if (!authRef.current.sessionId) {
      setPaymentMethodsDto(builtinPaymentMethods(messages));
      return builtinPaymentMethods(messages);
    }
    const actorPermissions = currentScopedActor()?.permissions ?? [];
    const canTakePayment = actorPermissions.some((permission) => permission.startsWith('pos.payment.'));
    if (!canTakePayment) {
      setPaymentMethodsDto(builtinPaymentMethods(messages));
      return builtinPaymentMethods(messages);
    }
    const generation = authScopeGenerationRef.current;
    try {
      const rows = await api.getPaymentMethods();
      if (generation !== authScopeGenerationRef.current || !currentScopedActor()?.permissions.some((permission) => permission.startsWith('pos.payment.'))) return builtinPaymentMethods(messages);
      recoverError(t('ops.paymentMethodsLoadFailed'));
      const activeRows = rows.filter((item) => item.enabled && !item.requires_provider);
      const nextRows = activeRows.length > 0 ? activeRows : builtinPaymentMethods(messages);
      setPaymentMethodsDto(nextRows);
      return nextRows;
    } catch (error) {
      if (generation !== authScopeGenerationRef.current || !currentScopedActor()?.permissions.some((permission) => permission.startsWith('pos.payment.'))) return builtinPaymentMethods(messages);
      setPaymentMethodsDto(builtinPaymentMethods(messages));
      handleError(error, t('ops.paymentMethodsLoadFailed'));
      return builtinPaymentMethods(messages);
    }
  }, [api, currentScopedActor, handleError, recoverError]);

  const refreshCurrency = useCallback(async () => {
    if (!authRef.current.sessionId) {
      setCurrencyProfileDto(null);
      return missingCurrencySettings;
    }
    const generation = authScopeGenerationRef.current;
    try {
      const profile = await api.getEffectiveCurrency();
      if (generation !== authScopeGenerationRef.current) return missingCurrencySettings;
      setCurrencyProfileDto(profile);
      recoverError(t('ops.currencyProfileLoadFailed'));
      return currencySettingsFromProfile(profile);
    } catch (error) {
      if (generation !== authScopeGenerationRef.current) return missingCurrencySettings;
      setCurrencyProfileDto(null);
      handleError(error, t('ops.currencyProfileLoadFailed'));
      return missingCurrencySettings;
    }
  }, [api, handleError, recoverError]);

  const refreshOrderBehavior = useCallback(async () => {
    if (!authRef.current.sessionId) {
      setOrderBehaviorDto(null);
      return null;
    }
    if (!(actorRef.current ?? actor)?.permissions.includes(permissions.ORDER_VIEW)) {
      setOrderBehaviorDto(null);
      return null;
    }
    try {
      const settings = await api.getOrderBehavior();
      setOrderBehaviorDto(settings);
      recoverError(t('ops.orderBehaviorLoadFailed'));
      return settings;
    } catch (error) {
      setOrderBehaviorDto(null);
      handleError(error, t('ops.orderBehaviorLoadFailed'));
      return null;
    }
  }, [actor, api, handleError, recoverError]);

  // Проверять актуальные права перед каждым floor read: refreshAll может ожидать
  // другой запрос в момент отзыва или смены сотрудника.
  const canReadTableMode = () => {
    const state = capabilityRef.current;
    const elapsed = performance.now() - state.started; const wallElapsed = Date.now() - state.wallStarted;
    const withinDeadline = !state.verified || !state.allowed || (elapsed >= 0 && performance.now() < state.deadline && Date.now() < state.wallDeadline && Math.abs(elapsed - wallElapsed) <= 1000);
    return state.key === capabilityAuthKey(authRef.current) && actorScopeRef.current === state.key && entitlementsReadyRef.current && withinDeadline &&
      hasEntitlement(entitlementsRef.current, 'table-mode');
  };

  const canReadFloor = () => canReadTableMode() && Boolean(currentScopedActor()?.permissions.includes(permissions.FLOOR_VIEW));
  const canReadPrechecks = () => canReadTableMode() && Boolean(currentScopedActor()?.permissions.includes(permissions.ORDER_VIEW));

  const refreshDirectory = useCallback(async () => {
    if (!authRef.current.sessionId || !authRef.current.restaurantId || !shift) return;
    const readKey = capabilityAuthKey(authRef.current);
    const actorPermissions = currentScopedActor()?.permissions ?? [];
    const menuAllowed = actorPermissions.includes(permissions.MENU_VIEW);
    const foldersAllowed = menuAllowed && actorPermissions.includes(permissions.CATALOG_VIEW);
    const pricingAllowed = menuAllowed && actorPermissions.includes(permissions.PRICING_VIEW);
    const floorAllowed = canReadFloor();
    const floorSequence = capabilityRef.current.sequence;
    const [floorPlans, menu, catalogFolders, pricingPolicies, sections] = await Promise.all([
      floorAllowed
        ? readOr(() => api.listFloorPlans(), [], t('ops.floorPlansLoadFailed'))
        : Promise.resolve([]),
      menuAllowed ? readOr(() => api.listMenuItems(), [], t('ops.menuLoadFailed')) : Promise.resolve([]),
      // Папки и меню имеют независимые backend permissions.
      foldersAllowed ? readOr(() => api.listCatalogFolders(), [], t('ops.menuLoadFailed')) : Promise.resolve([]),
      pricingAllowed
        ? readOr(() => api.listActivePricingPolicies(), [], t('ops.pricingPoliciesLoadFailed'))
        : Promise.resolve([]),
      floorAllowed
        ? readOr(() => api.listFloorSections(), [], t('ops.floorLoadFailed'))
        : Promise.resolve([]),
    ]);
    const latestPermissions = currentScopedActor()?.permissions;
    if (readKey !== capabilityAuthKey(authRef.current) || !latestPermissions) return;
    const floorStillAllowed = floorAllowed && floorSequence === capabilityRef.current.sequence && canReadFloor();
    setSectionsDto(floorStillAllowed ? sections.filter(section => section.is_active && !section.is_default) : []);
    const activeFloorPlans = floorStillAllowed ? floorPlans.filter((floorPlan) => floorPlan.active) : [];
    setFloorPlansDto(activeFloorPlans);
    if (!floorStillAllowed) {
      setActiveFloorPlanIdState('');
      setActiveSectionIdState('');
      setTablesDto([]);
    }
    const menuStillAllowed = menuAllowed && latestPermissions.includes(permissions.MENU_VIEW);
    setMenuDto(menuStillAllowed ? menu : []);
    setCatalogFoldersDto(menuStillAllowed && foldersAllowed && latestPermissions.includes(permissions.CATALOG_VIEW) ? catalogFolders : []);
    setPricingPoliciesDto(menuStillAllowed && pricingAllowed && latestPermissions.includes(permissions.PRICING_VIEW) ? pricingPolicies.filter((policy) => policy.active && !policy.manual) : []);
    if (!activeFloorPlanId && activeFloorPlans[0]) {
      setActiveFloorPlanIdState(activeFloorPlans[0].id);
    }
  }, [activeFloorPlanId, actor, api, readOr, shift, tableModeEnabled]);

  const refreshFloor = useCallback(async () => {
    if (!entitlementsReady || !authRef.current.sessionId || !authRef.current.actorEmployeeId || !shift) return;
    if (activeOrdersScopeRef.current !== activeOrdersScope) return;
    const readAuth = authRef.current;
    const floorAllowed = canReadFloor();
    const floorSequence = capabilityRef.current.sequence;
    const readPermissions = currentScopedActor()?.permissions.join('\0') ?? '';
    const readSelection = selectedOrderIdentityRef.current;
    const sequence = ++activePricingRequestSequenceRef.current;
    const isCurrentRead = () => sequence === activePricingRequestSequenceRef.current
      && authRef.current.sessionId === readAuth.sessionId
      && paymentRecoveryStorageKey(authRef.current) === paymentRecoveryStorageKey(readAuth)
      && capabilityAuthKey(authRef.current) === capabilityAuthKey(readAuth)
      && (currentScopedActor()?.permissions.join('\0') ?? '') === readPermissions
      && canReadFloor() === floorAllowed
      && (!floorAllowed || capabilityRef.current.sequence === floorSequence)
      && activeOrdersScopeRef.current === activeOrdersScope
      && selectedOrderIdentityRef.current === readSelection;
    // Order.total — сохранённая сумма состава, которая может не включать налог.
    // Пока отдельный backend pricing snapshot не прочитан, карточки скрывают деньги.
    setActivePricingSnapshot({ scope: activeOrdersScope, orders: {} });
    const readPayableTotals = async (orders: BackendOrder[]) => {
      const rows = await Promise.all(orders.map(async (order) => {
        try {
          const pricing = await api.getOrderPricing(order.id);
          if (!pricing) return null;
          return [order.id, { version: order.version, total: pricing.grand_total_minor }] as const;
        } catch (error) {
          if (isCurrentRead()) handleError(error, t('ops.orderPricingLoadFailed'));
          return null;
        }
      }));
      if (!isCurrentRead()) return;
      setActivePricingSnapshot({ scope: activeOrdersScope, orders: Object.fromEntries(rows.filter((row) => row !== null)) });
      if (rows.every((row) => row !== null)) recoverError(t('ops.orderPricingLoadFailed'));
    };
    if (!currentScopedActor()?.permissions.includes(permissions.ORDER_VIEW)) {
      setTablesDto([]);
      setActiveOrdersDto([]);
      return;
    }
    // Явно выбранный заказ доставки читается по ID вне обычных floor/direct списков.
    const includeSelectedOrder = async (orders: BackendOrder[]) => {
      if (!readSelection || orders.some(order => order.id === readSelection)) return orders;
      const selected = await readOr(() => api.getOrder(readSelection), null, t('ops.selectedOrderLoadFailed'));
      return selected?.id === readSelection && ['open', 'locked'].includes(selected.status) ? [...orders, selected] : orders;
    };
    if (!floorAllowed) {
      const counterOrders = await readOr(() => api.listActiveOrders(), null, t('ops.activeOrdersLoadFailed'));
      if (!isCurrentRead()) return;
      const selectedOrders = counterOrders ? await includeSelectedOrder(counterOrders) : [];
      if (!isCurrentRead()) return;
      setTablesDto([]);
      setActiveOrdersDto((previous) => keepReferenceIfEqual(previous, selectedOrders));
      setActiveOrdersReadScope(counterOrders ? activeOrdersScope : '');
      if (counterOrders) await readPayableTotals(selectedOrders);
      return;
    }
    if (!activeFloorPlanId && !activeSectionId) return;
    const [tables, activeOrders] = await Promise.all([
      readOr(() => api.listTables(activeSectionId ? '' : activeFloorPlanId), [], t('ops.floorLoadFailed')),
      readOr(() => activeSectionId ? api.listActiveOrdersBySection(activeSectionId) : api.listActiveOrdersByFloorPlan(activeFloorPlanId), null, t('ops.activeOrdersLoadFailed')),
    ]);
    if (!isCurrentRead()) return;
    const nextActiveOrders = await includeSelectedOrder(activeOrders ?? []);
    if (!isCurrentRead()) return;
    setTablesDto(tables.filter((table) => table.active && !table.is_default && (!activeSectionId || table.section_id === activeSectionId)));
    // activeOrdersDto входит в зависимости refreshCurrentPrechecks/refreshCurrentPricing:
    // неизменившийся список заказов не должен перезапускать их эффекты каждый цикл.
    setActiveOrdersDto((previous) => keepReferenceIfEqual(previous, nextActiveOrders));
    setActiveOrdersReadScope(activeOrders ? activeOrdersScope : '');
    if (activeOrders) await readPayableTotals(nextActiveOrders);
  }, [activeFloorPlanId, activeSectionId, activeOrdersScope, actor, api, entitlementsReady, handleError, readOr, recoverError, selectedOrderId, shift, tableModeEnabled]);

  // Без table-mode заказ не проходит отдельную стадию предчека (direct/counter-payment
  // выпускает и оплачивает его внутри одной команды), поэтому UI не должен дергать
  // license-gated /orders/{id}/prechecks — backend ответит 403 LICENSE_ENTITLEMENT_REQUIRED.
  const refreshCurrentPrechecks = useCallback(async (orderId?: string) => {
    if (!canReadPrechecks()) {
      setPrechecksDto([]);
      return;
    }
    const currentId = selectedOrderIdentityRef.current ?? activeOrdersDto.find((order) => order.table_id === selectedTableIdentityRef.current)?.id;
    if (orderId && orderId !== currentId) return;
    const id = orderId ?? currentId;
    if (!id || !orderVisible(activeOrdersDto.find(order => order.id === id)) || !authRef.current.sessionId || !authRef.current.actorEmployeeId) {
      setPrechecksDto([]);
      return;
    }
    const readAuth = authRef.current;
    const readSelection = selectedOrderIdentityRef.current;
    const readTable = selectedTableIdentityRef.current;
    const readScope = activeOrdersScopeRef.current;
    const readEntitlements = entitlementsRef.current;
    const prechecks = await readOr(() => api.listPrechecksByOrder(id), [], t('ops.prechecksLoadFailed'));
    // Ответ прежней сессии или выбранного заказа не меняет текущую проекцию.
    if (authRef.current.sessionId !== readAuth.sessionId || paymentRecoveryStorageKey(authRef.current) !== paymentRecoveryStorageKey(readAuth)
      || selectedOrderIdentityRef.current !== readSelection || selectedTableIdentityRef.current !== readTable || activeOrdersScopeRef.current !== readScope
      || !canReadPrechecks() || entitlementsRef.current !== readEntitlements) return;
    setPrechecksDto(prechecks);
  }, [activeOrdersDto, api, orderVisible, readOr, selectedOrderId, selectedTableId, tableModeEnabled]);

  const refreshCurrentPricing = useCallback(async (orderId?: string) => {
    const currentId = selectedOrderIdentityRef.current ?? activeOrdersDto.find((order) => order.table_id === selectedTableIdentityRef.current)?.id;
    if (orderId && orderId !== currentId) return;
    const id = orderId ?? currentId;
    const sequence = ++currentPricingRequestSequenceRef.current;
    setCurrentPricingReadScope('');
    if (!id || !orderVisible(activeOrdersDto.find(order => order.id === id)) || !authRef.current.sessionId || !authRef.current.actorEmployeeId) {
      setCurrentPricingDto(null);
      return;
    }
    const readAuth = authRef.current;
    const readSelection = selectedOrderIdentityRef.current;
    const readTable = selectedTableIdentityRef.current;
    const readScope = activeOrdersScopeRef.current;
    const readVersion = currentOrderIdentityRef.current === id
      ? currentOrderVersionRef.current : activeOrdersDto.find(order => order.id === id)?.version;
    const pricing = await readOr(() => api.getOrderPricing(id), null, t('ops.orderPricingLoadFailed'));
    if (sequence !== currentPricingRequestSequenceRef.current
      || authRef.current.sessionId !== readAuth.sessionId || paymentRecoveryStorageKey(authRef.current) !== paymentRecoveryStorageKey(readAuth)
      || selectedOrderIdentityRef.current !== readSelection || selectedTableIdentityRef.current !== readTable || activeOrdersScopeRef.current !== readScope
      || currentOrderIdentityRef.current !== id || currentOrderVersionRef.current !== readVersion) return;
    setCurrentPricingDto(pricing);
    // DTO pricing не содержит identity: успешный read привязан к его immutable scope и версии.
    setCurrentPricingReadScope(pricing ? `${readScope}/${id}/${readVersion}` : '');
  }, [activeOrdersDto, api, orderVisible, readOr, selectedOrderId, selectedTableId]);

  const applyClosedOrdersPage = useCallback(async (page: number, businessDate: string) => {
    const nextPage = Math.max(1, page);
    const rows = await api.listClosedOrders({
      businessDateLocal: businessDate,
      limit: CLOSED_ORDERS_PAGE_SIZE + 1,
      offset: (nextPage - 1) * CLOSED_ORDERS_PAGE_SIZE,
    });
    setClosedOrdersDto(rows.slice(0, CLOSED_ORDERS_PAGE_SIZE));
    setClosedOrdersHasNextPage(rows.length > CLOSED_ORDERS_PAGE_SIZE);
    setClosedOrdersPage(nextPage);
    setClosedOrdersBusinessDate(businessDate);
    setClosedOrdersError('');
  }, [api]);

  const loadClosedOrdersPage = useCallback(async (page: number, businessDate = closedOrdersBusinessDate) => {
    if (!authRef.current.sessionId) return;
    setClosedOrdersLoading(true);
    try {
      await applyClosedOrdersPage(page, businessDate);
      recoverError(t('ops.closedOrdersLoadFailed'));
    } catch (error) {
      setClosedOrdersDto([]);
      setClosedOrdersHasNextPage(false);
      setClosedOrdersError(t('errors.unknown'));
      handleError(error, t('ops.closedOrdersLoadFailed'));
    } finally {
      setClosedOrdersLoading(false);
    }
  }, [applyClosedOrdersPage, closedOrdersBusinessDate, handleError, recoverError]);

  const refreshActivity = useCallback(async () => {
    if (!authRef.current.sessionId) return;
    const scopedActor = currentScopedActor();
    if (!scopedActor?.permissions.includes(permissions.CHECK_VIEW)) {
      setClosedOrdersDto([]);
      setClosedOrdersHasNextPage(false);
      setSyncStatusDto(null);
      setStorageStatusDto(null);
      return;
    }
    const canViewSync = scopedActor.permissions.includes('pos.sync.view');
    const generation = authScopeGenerationRef.current;
    const rights = scopedActor.permissions.join('\0');
    const [closedOrders, sync, storage] = await Promise.all([
      readOr(() => api.listClosedOrders({
        businessDateLocal: closedOrdersBusinessDate,
        limit: CLOSED_ORDERS_PAGE_SIZE + 1,
        offset: (closedOrdersPage - 1) * CLOSED_ORDERS_PAGE_SIZE,
      }), [], t('ops.activityLoadFailed')),
      canViewSync ? readOr(() => api.getSyncStatus(), null, t('ops.syncStatusLoadFailed')) : Promise.resolve(null),
      canViewSync ? readOr(() => api.getStorageStatus(), null, t('ops.storageStatusLoadFailed')) : Promise.resolve(null),
    ]);
    if (generation !== authScopeGenerationRef.current || currentScopedActor()?.permissions.join('\0') !== rights) return;
    setClosedOrdersDto(closedOrders.slice(0, CLOSED_ORDERS_PAGE_SIZE));
    setClosedOrdersHasNextPage(closedOrders.length > CLOSED_ORDERS_PAGE_SIZE);
    setSyncStatusDto(sync);
    setStorageStatusDto(storage);
  }, [api, closedOrdersBusinessDate, closedOrdersPage, currentScopedActor, readOr]);

  const refreshSyncStatus = useCallback(async () => {
    if (!currentScopedActor()?.permissions.includes('pos.sync.view')) return;
    const generation = authScopeGenerationRef.current;
    const status = await readOr(() => api.getSyncStatus(), null, t('ops.syncStatusLoadFailed'));
    if (generation === authScopeGenerationRef.current && currentScopedActor()?.permissions.includes('pos.sync.view')) setSyncStatusDto(status);
  }, [api, currentScopedActor, readOr, t]);

  const refreshAuthSession = useCallback(async () => {
    if (!authRef.current.sessionId || !authRef.current.nodeDeviceId) return;
    const readKey = capabilityAuthKey(authRef.current);
    const generation = authScopeGenerationRef.current;
    const sequence = ++actorReadSequenceRef.current;
    try {
      const session = await api.getAuthSession();
      if (sequence !== actorReadSequenceRef.current || generation !== authScopeGenerationRef.current || readKey !== capabilityAuthKey(authRef.current)) return;
      recoverError(t('ops.authSessionLoadFailed'));
      // actor входит в зависимости refresh-колбэков: неизменившийся контекст
      // сотрудника не должен перезапускать их эффекты и повторять те же GET.
      actorRef.current = session.actor;
      setActor((previous) => keepReferenceIfEqual(previous, session.actor));
      setAuth({ ...authRef.current, actorEmployeeId: session.actor.employee_id });
      actorScopeRef.current = capabilityAuthKey(authRef.current);
      await refreshOps(session.actor.permissions);
    } catch (error) {
      if (sequence !== actorReadSequenceRef.current || generation !== authScopeGenerationRef.current || readKey !== capabilityAuthKey(authRef.current)) return;
      handleError(error, t('ops.authSessionLoadFailed'));
      clearAuthenticatedState();
    }
  }, [api, clearAuthenticatedState, handleError, recoverError, refreshOps, setAuth]);

  const refreshAll = useCallback(async (permissionsOverride?: string[]) => {
    const readKey = capabilityAuthKey(authRef.current);
    const generation = authScopeGenerationRef.current;
    const current = () => generation === authScopeGenerationRef.current && readKey === capabilityAuthKey(authRef.current);
    try {
      await refreshEntitlements();
      if (!current()) return;
      await refreshOps(permissionsOverride);
      if (!current()) return;
      await refreshCurrency();
      if (!current()) return;
      await refreshPaymentMethods();
      if (!current()) return;
      await refreshOrderBehavior();
      if (!current()) return;
      await refreshDirectory();
      if (!current()) return;
      await refreshFloor();
      if (!current()) return;
      await refreshCurrentPrechecks();
      if (!current()) return;
      await refreshCurrentPricing();
      if (!current()) return;
      await refreshActivity();
    } catch (error) {
      handleError(error, t('ops.posRefreshFailed'));
    }
  }, [handleError, refreshActivity, refreshCurrency, refreshCurrentPrechecks, refreshCurrentPricing, refreshDirectory, refreshEntitlements, refreshFloor, refreshOps, refreshOrderBehavior, refreshPaymentMethods]);

  const refreshScopes = useCallback(async (scopes: Set<POSInvalidationScope>) => {
    if (scopes.has('all')) {
      await refreshAll(actorRef.current?.permissions);
      emitInvalidation({ id: `${Date.now()}:all`, type: 'pos.snapshot.required', scope: 'all' });
      return;
    }
    const has = (scope: POSInvalidationScope) => scopes.has(scope);
    // Один цикл batch-refresh выполняет каждое обновление не более одного раза:
    // накопленные scopes пересекаются по данным (floor и orders оба требуют план зала
    // и активные заказы; orders, cash_session и sync_status — сводку активности),
    // поэтому условия объединены, а не выполняются последовательно по каждому scope.
    if (has('auth_session') || has('staff')) await refreshAuthSession();
    if (has('entitlements')) await refreshEntitlements();
    if (has('staff')) await refreshStartupStatus();
    if (has('sales_points')) await refreshSalesPoints();
    if (has('menu')) {
      await refreshCurrency();
      await refreshDirectory();
    }
    if (has('payment_methods')) await refreshPaymentMethods();
    if (has('orders')) await refreshOrderBehavior();
    if (has('floor') || has('orders') || has('menu')) await refreshFloor();
    if (has('orders')) {
      await refreshCurrentPrechecks();
      await refreshCurrentPricing();
    }
    if (has('cash_session')) await refreshOps(actorRef.current?.permissions);
    if (has('orders') || has('cash_session') || has('sync_status')) await refreshActivity();
    // info_center: durable InfoCenter обновляется по тому же SSE-каналу, поэтому
    // удаление/подтверждение записи в другой вкладке того же терминала видно здесь без
    // отдельного polling-цикла.
    if (has('info_center')) syncInfoCenter();
    scopes.forEach((scope) => emitInvalidation({ id: `${Date.now()}:${scope}`, type: 'pos.snapshot.invalidate', scope }));
  }, [
    emitInvalidation,
    refreshActivity,
    refreshAll,
    refreshAuthSession,
    refreshCurrentPrechecks,
    refreshCurrentPricing,
    refreshDirectory,
    refreshEntitlements,
    refreshFloor,
    refreshOps,
    refreshCurrency,
    refreshPaymentMethods,
    refreshOrderBehavior,
    refreshSalesPoints,
    refreshStartupStatus,
    syncInfoCenter,
  ]);

  const queueScopeRefresh = useCallback((event: POSInvalidationEvent) => {
    pendingScopesRef.current.add(event.type === 'pos.snapshot.required' ? 'all' : event.scope);
    if (scopeTimerRef.current !== null) return;
    scopeTimerRef.current = window.setTimeout(() => {
      const scopes = new Set(pendingScopesRef.current);
      pendingScopesRef.current.clear();
      scopeTimerRef.current = null;
      void refreshScopes(scopes);
    }, 250);
  }, [refreshScopes]);

  useEffect(() => {
    queueScopeRefreshRef.current = queueScopeRefresh;
    refreshAllRef.current = refreshAll;
  }, [queueScopeRefresh, refreshAll]);

  useEffect(() => {
    void refreshIdentity();
  }, [refreshIdentity]);

  useEffect(() => {
    if (!capabilityRef.current.verified) void refreshEntitlements();
    if (!auth.sessionId || !auth.nodeDeviceId || !auth.actorEmployeeId) return;
    const effectKey = capabilityAuthKey(auth);
    const poll = window.setInterval(() => { if (document.visibilityState === 'visible') void refreshEntitlements(); }, CAPABILITY_POLL_MS);
    const heartbeat = window.setInterval(() => {
      const state = capabilityRef.current;
      if (!state.allowed) return;
      const elapsed = performance.now() - state.started; const wallElapsed = Date.now() - state.wallStarted;
      if (elapsed < 0 || performance.now() >= state.deadline || Date.now() >= state.wallDeadline || Math.abs(elapsed - wallElapsed) > 1000) {
        if (state.timer !== null) clearTimeout(state.timer);
        state.timer = null; state.allowed = false; state.verified = false; entitlementsRef.current = {}; entitlementsReadyRef.current = true; setEntitlements({}); setEntitlementsReady(true);
      }
    }, 1000);
    const resume = () => {
      const state = capabilityRef.current;
      state.sequence++; state.controller?.abort(); state.controller = null; state.pending = null;
      if (state.timer !== null) clearTimeout(state.timer);
      state.timer = null; state.allowed = false; state.verified = false; entitlementsRef.current = {}; entitlementsReadyRef.current = true; setEntitlements({}); setEntitlementsReady(true);
      if (document.visibilityState === 'visible') void refreshEntitlements();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume); window.addEventListener('pageshow', resume);
    return () => {
      clearInterval(poll); clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', resume); window.removeEventListener('focus', resume); window.removeEventListener('pageshow', resume);
      const state = capabilityRef.current;
      if (state.key === effectKey) {
        state.sequence++; state.controller?.abort(); state.controller = null; state.pending = null;
        if (state.timer !== null) clearTimeout(state.timer); state.timer = null;
      }
    };
  }, [auth.sessionId, auth.nodeDeviceId, auth.clientDeviceId, auth.restaurantId, auth.actorEmployeeId, refreshEntitlements]);

  // Durable InfoCenter (TST-06): транспорт к Edge-хранилищу подключается только при
  // активной operator session этого терминала. До PIN-входа InfoCenter работает в
  // памяти вкладки: неаутентифицированные записи не должны попадать в терминальный
  // audit store и приписываться оператору, который войдет позже.
  useEffect(() => {
    if (isPinLocked || !auth.sessionId || !auth.nodeDeviceId || !auth.actorEmployeeId) {
      setInfoCenterTransport(null);
      return undefined;
    }
    const transport: InfoCenterTransport = {
      list: () => api.listUINotifications(),
      record: (payload) => api.recordUINotification(payload),
      recover: (notificationKey) => api.recoverUINotification(notificationKey),
      markRead: (id) => api.markUINotificationRead(id),
      acknowledge: (id) => api.acknowledgeUINotification(id),
      remove: (id) => api.deleteUINotification(id),
      clearAcknowledged: () => api.clearAcknowledgedUINotifications(),
    };
    setInfoCenterTransport(transport);
    return () => setInfoCenterTransport(null);
  }, [api, auth.actorEmployeeId, auth.nodeDeviceId, auth.sessionId, isPinLocked, setInfoCenterTransport]);

  useEffect(() => {
    if (isPinLocked || !actor || !auth.sessionId || !auth.nodeDeviceId) return undefined;
    const controller = new AbortController();
    // Новая попытка завершает старый occurrence: если transport по-прежнему
    // недоступен, catch сразу создаст новый инцидент с актуальным временем.
    recoverError(t('ops.uiEventStreamFailed'));
    void api.streamEvents('/ui/events', (event) => {
      recoverError(t('ops.uiEventStreamFailed'));
      queueScopeRefreshRef.current(event);
    }, controller.signal, {
      onConnected: () => frontendLogger.info('realtime.connected', 'UI event stream connected', 'POSFeatureProviders', { path: '/ui/events' }),
      onDisconnected: (reason) => {
        if (reason === 'aborted') return;
        frontendLogger.warn('realtime.disconnected', 'UI event stream disconnected', 'POSFeatureProviders', { path: '/ui/events', reason });
      },
    }).catch((error) => {
      if (!controller.signal.aborted) {
        frontendLogger.warn('realtime.terminal_failure', 'UI event stream failed', 'POSFeatureProviders', { path: '/ui/events' });
        handleError(error, t('ops.uiEventStreamFailed'));
      }
    });
    const fallback = window.setInterval(() => {
      void refreshAllRef.current(actorRef.current?.permissions);
      // Тот же существующий fallback-таймер досылает отложенные записи InfoCenter,
      // если Edge был недоступен в момент инцидента.
      syncInfoCenter();
    }, STREAM_FALLBACK_REFRESH_MS);
    return () => {
      controller.abort();
      window.clearInterval(fallback);
    };
  }, [actor, api, auth.nodeDeviceId, auth.sessionId, handleError, isPinLocked, recoverError, syncInfoCenter]);

  useEffect(() => {
    const controller = new AbortController();
    recoverError(t('ops.systemEventStreamFailed'));
    void api.streamEvents('/system/events', (event) => {
      recoverError(t('ops.systemEventStreamFailed'));
      if (event.scope === 'startup' || event.scope === 'all') {
        void refreshProvisioningStatus();
        void refreshStartupStatus();
      }
    }, controller.signal, {
      onConnected: () => frontendLogger.info('realtime.connected', 'System event stream connected', 'POSFeatureProviders', { path: '/system/events' }),
      onDisconnected: (reason) => {
        if (reason === 'aborted') return;
        frontendLogger.warn('realtime.disconnected', 'System event stream disconnected', 'POSFeatureProviders', { path: '/system/events', reason });
      },
    }).catch((error) => {
      if (!controller.signal.aborted) {
        frontendLogger.warn('realtime.terminal_failure', 'System event stream failed', 'POSFeatureProviders', { path: '/system/events' });
        handleError(error, t('ops.systemEventStreamFailed'));
      }
    });
    return () => controller.abort();
  }, [api, handleError, recoverError, refreshProvisioningStatus, refreshStartupStatus]);

  useEffect(() => {
    if (isEdgePaired) return undefined;
    const timer = window.setInterval(() => {
      void refreshProvisioningStatus();
    }, PRE_AUTH_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isEdgePaired, refreshProvisioningStatus]);

  // Пока терминал на PIN-экране, опрашиваем pre-auth readiness: блокировки
  // (точка продаж, сотрудники) и версии должны обновляться без действий оператора.
  useEffect(() => {
    if (!isEdgePaired || !isPinLocked) return undefined;
    void refreshStartupStatus();
    const timer = window.setInterval(() => {
      void refreshStartupStatus();
    }, PRE_AUTH_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isEdgePaired, isPinLocked, refreshStartupStatus]);

  useEffect(() => {
    const restore = async () => {
      if (!auth.sessionId || !auth.nodeDeviceId) return;
      const readKey = capabilityAuthKey(authRef.current);
      const generation = authScopeGenerationRef.current;
      const sequence = ++actorReadSequenceRef.current;
      try {
        const session = await api.getAuthSession();
        if (sequence !== actorReadSequenceRef.current || generation !== authScopeGenerationRef.current || readKey !== capabilityAuthKey(authRef.current)) return;
        recoverError(t('ops.authSessionLoadFailed'));
        actorRef.current = session.actor;
        setActor((previous) => keepReferenceIfEqual(previous, session.actor));
        setAuth({ ...authRef.current, actorEmployeeId: session.actor.employee_id });
        actorScopeRef.current = capabilityAuthKey(authRef.current);
        const restoredGeneration = authScopeGenerationRef.current;
        await refreshOps(session.actor.permissions);
        if (restoredGeneration !== authScopeGenerationRef.current) return;
        await refreshCurrency();
        if (restoredGeneration !== authScopeGenerationRef.current) return;
        setPinLocked(false);
      } catch (error) {
        if (sequence !== actorReadSequenceRef.current || generation !== authScopeGenerationRef.current || readKey !== capabilityAuthKey(authRef.current)) return;
        handleError(error, t('ops.authSessionLoadFailed'));
        setPinLocked(true);
      }
    };
    void restore();
  }, [api, auth.nodeDeviceId, auth.restaurantId, auth.sessionId, handleError, recoverError, refreshCurrency, refreshOps, setAuth]);

  useEffect(() => {
    void refreshDirectory();
  }, [refreshDirectory, shift]);

  useEffect(() => {
    void refreshFloor();
  }, [refreshFloor]);

  useEffect(() => {
    void refreshCurrentPrechecks();
  }, [auth.actorEmployeeId, auth.sessionId, refreshCurrentPrechecks]);

  useEffect(() => {
    void refreshCurrentPricing();
  }, [activeOrdersScope, auth.actorEmployeeId, auth.sessionId, refreshCurrentPricing]);

  useEffect(() => {
    if (!isPinLocked && actor && !shift) {
      setSelectedTableId(null);
      setCurrentSection('cash');
    }
  }, [actor, isPinLocked, shift]);

  const backendCurrentOrder = useMemo(
    () => activeOrdersDto.find((order) => orderVisible(order) && (selectedOrderId ? order.id === selectedOrderId : order.table_id === selectedTableId)) ?? null,
    [activeOrdersDto, orderVisible, selectedOrderId, selectedTableId],
  );
  // Запоздавшая проекция пречека другого заказа не определяет остаток или цель capture.
  const activePrecheck = useMemo(() => activeIssuedPrecheck(prechecksDto.filter(item => item.order_id === backendCurrentOrder?.id)), [backendCurrentOrder?.id, prechecksDto]);
  const currentOrder = useMemo(
    () => backendCurrentOrder ? applyPricingToOrder(mapOrder(backendCurrentOrder, activePrecheck), currentPricingDto) : null,
    [activePrecheck, backendCurrentOrder, currentPricingDto],
  );
  // Ручная доставка выбирается для checkout отдельно и не расходует счётчик обычных counter orders.
  const activeOrders = useMemo(() => activeOrdersDto.filter(order => orderVisible(order) && (order.purpose === 'guest_settlement' || !order.fulfillment_mode || order.fulfillment_mode === 'dine_in')).map((order) => ({
    ...mapOrder(order, null),
    payableTotal: activePricingSnapshot.scope === activeOrdersScope && activePricingSnapshot.orders[order.id]?.version === order.version
      ? activePricingSnapshot.orders[order.id]?.total : undefined,
  })), [activeOrdersDto, activeOrdersScope, activePricingSnapshot, orderVisible]);

  const currentOrderIdentityRef = useRef(backendCurrentOrder?.id ?? null); currentOrderIdentityRef.current = backendCurrentOrder?.id ?? null;
  const activePricingRequestSequenceRef = useRef(0);
  const currentPricingRequestSequenceRef = useRef(0);
  const currentOrderVersionRef = useRef(backendCurrentOrder?.version); currentOrderVersionRef.current = backendCurrentOrder?.version;
  const currentOrderPricingReady = Boolean(backendCurrentOrder && currentPricingDto
    && currentPricingReadScope === `${activeOrdersScope}/${backendCurrentOrder.id}/${backendCurrentOrder.version}`);
  const cachedPaymentDrafts = backendCurrentOrder ? paymentDraftsByOrder[backendCurrentOrder.id] : undefined;
  const paymentDrafts = backendCurrentOrder
    ? cachedPaymentDrafts
      ?? (backendCurrentOrder.payment_draft_state
        ? mapBackendPaymentDraftState(backendCurrentOrder.payment_draft_state, paymentMethodsDto)
        : null)
    : null;

  const savePaymentDrafts = useCallback((state: PaymentDraftState) => {
    if (!backendCurrentOrder || captureInFlightRef.current || paymentRecoveryRef.current || readPaymentRecovery(paymentRecoveryKeyRef.current)) return;
    const orderId = backendCurrentOrder.id;
    const scopeKey = paymentRecoveryStorageKey(authRef.current);
    const sessionId = authRef.current.sessionId;
    setPaymentDraftsByOrder((current) => ({ ...current, [orderId]: state }));
    const previous = paymentDraftSaveQueuesRef.current.get(orderId) ?? Promise.resolve();
    const queued = previous
      .catch(() => undefined)
      .then(async () => {
        if (paymentRecoveryStorageKey(authRef.current) !== scopeKey || authRef.current.sessionId !== sessionId || readPaymentRecovery(scopeKey)) return;
        await api.saveOrderPaymentDrafts(orderId, state.drafts.map((draft) => ({
          id: draft.id,
          method: draft.methodCode,
          amount: draft.amountMinor,
        })));
      })
      .catch(async (error) => {
        if (paymentRecoveryStorageKey(authRef.current) !== scopeKey || authRef.current.sessionId !== sessionId) return;
        // PAYMENT_DRAFT_ORDER_INACTIVE — debounced-сохранение черновика оплаты доехало до
        // backend уже после того, как этот же заказ успешно закрылся/отменился (гонка между
        // очередью paymentDraftSaveQueuesRef и завершением оплаты). Черновик для уже закрытого
        // заказа сам по себе неактуален — это не сбой оплаты, поэтому не засоряем InfoCenter.
        if (!(error instanceof ApiError) || error.code !== 'PAYMENT_DRAFT_ORDER_INACTIVE') {
          handleError(error, t('ops.paymentCaptureFailed'));
        }
        await refreshFloor();
      });
    paymentDraftSaveQueuesRef.current.set(orderId, queued);
  }, [api, backendCurrentOrder, handleError, refreshFloor]);

  // Backend order read model восстанавливает durable drafts после reload/restart.
  useEffect(() => {
    setPaymentDraftsByOrder((current) => {
      let changed = false;
      const next = { ...current };
      for (const order of activeOrdersDto) {
        if (!order.payment_draft_state) continue;
        const previous = current[order.id];
        const mapped = mapBackendPaymentDraftState(order.payment_draft_state, paymentMethodsDto, previous?.selectedDraftId);
        if (JSON.stringify(previous) !== JSON.stringify(mapped)) {
          next[order.id] = mapped;
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [activeOrdersDto, paymentMethodsDto]);

  // Сброс до «еще не набирали»: следующее открытие модалки снова предложит строку по
  // умолчанию на фактический остаток. Пустой сохраненный набор — другое состояние:
  // оператор осознанно удалил все строки, и навязывать их заново нельзя.
  const clearPaymentDrafts = useCallback((orderId?: string) => {
    const target = orderId ?? backendCurrentOrder?.id;
    if (!target) return;
    setPaymentDraftsByOrder((current) => {
      if (!(target in current)) return current;
      const next = { ...current };
      delete next[target];
      return next;
    });
  }, [backendCurrentOrder]);

  // Заказ, ушедший из активных (оплачен, отменен, закрыт другим терминалом), не
  // должен оставлять за собой набранные строки оплаты.
  const activeOrderIdsKey = useMemo(() => activeOrdersDto.map((order) => order.id).sort().join('|'), [activeOrdersDto]);
  useEffect(() => {
    const activeIds = new Set(activeOrderIdsKey ? activeOrderIdsKey.split('|') : []);
    setPaymentDraftsByOrder((current) => {
      const staleIds = Object.keys(current).filter((orderId) => !activeIds.has(orderId));
      if (staleIds.length === 0) return current;
      const next = { ...current };
      for (const orderId of staleIds) delete next[orderId];
      return next;
    });
  }, [activeOrderIdsKey]);

  const maxOpenOrders = orderBehaviorDto?.max_open_orders ?? 3;
  const allowMultipleOrdersPerTable = orderBehaviorDto?.allow_multiple_orders_per_table ?? false;
  const allowLiveMenuRefresh = orderBehaviorDto?.allow_live_menu_refresh_for_open_orders ?? false;
  const tables = useMemo(
    () => tablesDto.map((table) => ({
      ...mapTable(table, activeOrdersDto.find((order) => order.table_id === table.id)),
      activeOrderSum: activeOrders.find((order) => order.tableId === table.id)?.payableTotal,
    })),
    [activeOrders, activeOrdersDto, tablesDto],
  );
  const floorPlans = useMemo(() => floorPlansDto.map(mapFloorPlan), [floorPlansDto]);
  const cashSession = useMemo(() => mapCashSession(cashSessionDto, actor), [actor, cashSessionDto]);
  const activeSalesPoints = useMemo(() => salesPointsDto.filter((item) => item.is_active), [salesPointsDto]);
  const assignedSalesPoints = useMemo(
    () => activeSalesPoints.filter((item) => item.edge_node_device_id === auth.nodeDeviceId),
    [activeSalesPoints, auth.nodeDeviceId],
  );
  // Права сотрудника и личная смена относятся к текущей области сессии.
  const actorScopeReady = actorScopeRef.current === capabilityAuthKey(auth) && actor?.employee_id === auth.actorEmployeeId && actor.restaurant_id === auth.restaurantId;
  const currentOperator = useMemo(() => {
    if (!actorScopeReady || !actor || shift?.restaurant_id !== auth.restaurantId || shift.opened_by_employee_id !== actor.employee_id) return null;
    return mapOperator(actor, shift);
  }, [actor, shift, auth.restaurantId, actorScopeReady]);
  const employeeShifts = useMemo(() => recentShifts.map((item) => mapOperator(actor, item)).filter(Boolean) as EmployeeShift[], [actor, recentShifts]);
  const closedOrders = useMemo(() => closedOrdersDto.map((item) => mapClosedOrder(item, messages)), [closedOrdersDto, messages]);
  const menuItems = useMemo(() => menuDto.map(mapMenuItem), [menuDto]);
  const catalogFolders = useMemo(() => catalogFoldersDto.map(mapCatalogFolder), [catalogFoldersDto]);
  const pricingPolicies = useMemo(() => pricingPoliciesDto.map(mapPricingPolicy), [pricingPoliciesDto]);
  // Локаль меняет только отображение; backend profile и minor units остаются авторитетными.
  const currencySettings = useMemo(() => ({ ...currencySettingsFromProfile(currencyProfileDto), locale: intlLocale(locale) }), [currencyProfileDto, locale]);
  const syncStatus = syncStatusDto ? mapSyncStatus(syncStatusDto) : isEdgePaired ? 'online' : 'offline';
  const syncRevision = syncStatusDto?.last_cloud_version ?? 0;
  const appVersion = useMemo(() => {
    const runtime = storageStatusDto?.runtime_versions.find((item) => item.module_name === 'pos-backend') ?? storageStatusDto?.runtime_versions[0];
    const schemaVersion = runtime?.schema_version || storageStatusDto?.schema_migrations[0]?.version || '';
    const moduleVersion = runtime?.module_version || '';
    if (moduleVersion && schemaVersion) return `${moduleVersion} / ${schemaVersion}`;
    return moduleVersion || schemaVersion || t('common.notAvailable');
  }, [storageStatusDto]);

  const setSelectedTableId = useCallback((id: string | null) => {
    setSelectedOrderId(null);
    setSelectedTableIdState(id);
  }, [setSelectedOrderId]);

  const setActiveFloorPlanId = useCallback((id: string) => {
    setActiveFloorPlanIdState(id);
    setActiveSectionIdState('');
    setSelectedOrderId(null);
    setSelectedTableIdState(null);
  }, [setSelectedOrderId]);

  const setActiveSectionId = useCallback((id: string) => {
    setActiveSectionIdState(id);
    setSelectedOrderId(null);
    setSelectedTableIdState(null);
  }, [setSelectedOrderId]);

  useEffect(() => {
    // Пустые initial snapshots не означают отсутствие сохранённого заказа:
    // сначала восстанавливаем actor, режим и читаем соответствующий список.
    if (!entitlementsReady || tableModeEnabled || activeOrdersReadScope !== activeOrdersScope) return;
    const recoveredOrderId = recoverDirectOrderSelection(activeOrdersDto.filter(orderVisible), selectedOrderId);
    if (recoveredOrderId === selectedOrderId) return;
    setSelectedOrderId(recoveredOrderId);
  }, [activeOrdersDto, activeOrdersReadScope, activeOrdersScope, entitlementsReady, orderVisible, selectedOrderId, setSelectedOrderId, tableModeEnabled]);

  const selectActiveOrder = useCallback(async (orderId: string, refresh = false): Promise<boolean> => {
    const sequence = ++selectedOrderRequestSequenceRef.current;
    const authKey = capabilityAuthKey(authRef.current);
    const scope = activeOrdersScopeRef.current;
    const previousSelection = selectedOrderIdentityRef.current;
    let order = activeOrdersDto.find((item) => item.id === orderId);
    // Доставка не имеет стола и не входит в floor/section scope: scoped GET проверяет доступ на backend.
    if (!order || refresh) {
      const loaded = await readOr(() => api.getOrder(orderId), null, t('ops.selectedOrderLoadFailed'));
      if (sequence !== selectedOrderRequestSequenceRef.current || authKey !== capabilityAuthKey(authRef.current) || scope !== activeOrdersScopeRef.current || previousSelection !== selectedOrderIdentityRef.current || !loaded || loaded.id !== orderId || !['open', 'locked'].includes(loaded.status)) return false;
      if (loaded.purpose === 'guest_settlement' && (!entitlementsReadyRef.current || !hasEntitlement(entitlementsRef.current, 'guests'))) return false;
      order = loaded;
      setActiveOrdersDto(current => [...current.filter(item => item.id !== orderId), loaded]);
    }
    if (order.purpose === 'guest_settlement' && (!entitlementsReadyRef.current || !hasEntitlement(entitlementsRef.current, 'guests'))) return false;
    // Начатая до явного выбора выборка floor/direct не может удалить загруженную доставку.
    ++activePricingRequestSequenceRef.current;
    setSelectedOrderId(order.id);
    setSelectedTableIdState(tableModeEnabled ? order.table_id : null);
    return true;
  }, [activeOrdersDto, api, readOr, setSelectedOrderId, t, tableModeEnabled]);

  const pinLogin = useCallback(async (pin: string) => {
    try {
      await refreshIdentity();
      const loginGeneration = authScopeGenerationRef.current;
      const result = await api.pinLogin(pin);
      if (loginGeneration !== authScopeGenerationRef.current) return false;
      ++actorReadSequenceRef.current;
      actorRef.current = result.actor;
      setActor(result.actor);
      setAuth({
        ...authRef.current,
        sessionId: result.session.id,
        nodeDeviceId: result.session.node_device_id,
        restaurantId: result.session.restaurant_id,
        actorEmployeeId: result.actor.employee_id,
      });
      actorScopeRef.current = capabilityAuthKey(authRef.current);
      const authenticatedGeneration = authScopeGenerationRef.current;
      addLogEvent(t('ops.employeeAuthorized', { name: result.actor.name }), 'success');
      await refreshAll(result.actor.permissions);
      if (authenticatedGeneration !== authScopeGenerationRef.current) return false;
      setPinLocked(false);
      setPinRateLimitedUntil(null);
      setPinLoginRejected(false);
      return true;
    } catch (error) {
      // Неверный/неполный PIN показывает нейтральную подсказку на экране входа,
      // без глобального incident и без раскрытия наличия сотрудника.
      setPinLoginRejected(error instanceof ApiError && error.code === 'PIN_INVALID');
      if (error instanceof ApiError && error.code === 'RATE_LIMITED') {
        const retryAfterSeconds = Number.parseInt(error.details.retry_after_seconds ?? '', 10);
        setPinRateLimitedUntil(Date.now() + (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0 ? retryAfterSeconds : 60) * 1000);
        return false;
      }
      if (error instanceof ApiError && error.code === 'PIN_INVALID') {
        return false;
      }
      handleError(error, t('ops.authFailed'));
      return false;
    }
  }, [addLogEvent, api, handleError, refreshAll, refreshIdentity, setAuth]);

  const logout = useCallback(async () => {
    try {
      if (authRef.current.sessionId) await api.logout();
    } catch (error) {
      handleError(error, t('ops.logoutFailed'));
    } finally {
      clearAuthenticatedState();
      addLogEvent(t('ops.terminalLocked'), 'info');
    }
  }, [addLogEvent, api, clearAuthenticatedState, handleError]);

  const openEmployeeShift = useCallback(async () => {
    try {
      await api.openShift();
      addLogEvent(t('ops.employeeShiftOpened'), 'success');
      await refreshAll();
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.employeeShiftOpenFailed'));
      return { success: false, errorKey: t('ops.employeeShiftOpenFailed') };
    }
  }, [addLogEvent, api, handleError, refreshAll]);

  const closeEmployeeShift = useCallback(async () => {
    if (!shift) return;
    try {
      await api.closeShift(shift.id);
      addLogEvent(t('ops.employeeShiftClosed'), 'success');
      await logout();
    } catch (error) {
      handleError(error, t('ops.employeeShiftCloseFailed'));
    }
  }, [addLogEvent, api, handleError, logout, shift]);

  const openCashSession = useCallback(async (salesPointId?: string): Promise<CommandResult> => {
    try {
      let selectedSalesPointId = salesPointId?.trim() ?? '';
      if (!selectedSalesPointId) {
        const activeRows = activeSalesPoints.length > 0 ? activeSalesPoints : await refreshSalesPoints();
        const assignedRows = activeRows.filter((item) => item.edge_node_device_id === authRef.current.nodeDeviceId);
        const candidateRows = assignedRows.length > 0 ? assignedRows : activeRows;
        if (candidateRows.length === 0) {
          setSalesPointsError(t('cash.noSalesPointsDesc'));
          return { success: false, errorKey: 'cash.noSalesPointsDesc' };
        }
        if (candidateRows.length > 1) {
          return { success: false, errorKey: 'cash.salesPointRequired' };
        }
        selectedSalesPointId = candidateRows[0].id;
      }
      await api.openCashSession(selectedSalesPointId);
      addLogEvent(t('ops.cashSessionOpened'), 'success');
      await refreshAll();
      return { success: true };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CASH_SESSION_PRINTER_ROUTE_REQUIRED') {
        handleError(error, t('ops.cashSessionOpenFailed'));
        return { success: false, errorKey: 'cash.printerRouteRequired' };
      }
      handleCashSessionError(error, t('ops.cashSessionOpenFailed'));
      return { success: false, errorKey: 'errors.unknown' };
    }
  }, [activeSalesPoints, addLogEvent, api, handleCashSessionError, handleError, refreshAll, refreshSalesPoints]);

  const closeCashSession = useCallback(async (closingCashAmount: number, withdrawalMode: 'full' | 'partial', withdrawalAmount: number, varianceReason = '', note = '') => {
    if (!cashSessionDto) return;
    try {
      await api.closeCashSession(cashSessionDto.id, {
        closingCashAmount,
        withdrawalMode,
        withdrawalAmount,
        varianceReason: varianceReason.trim() || undefined,
        note: note.trim() || undefined,
      });
      addLogEvent(t('ops.cashSessionClosed'), 'success');
      await loadCashSessionCloseSummary(cashSessionDto.id);
      await refreshAll();
    } catch (error) {
      handleCashSessionError(error, t('ops.cashSessionCloseFailed'));
    }
  }, [addLogEvent, api, cashSessionDto, handleCashSessionError, loadCashSessionCloseSummary, refreshAll]);

  const addCashDrawerEvent = useCallback(async (type: 'in' | 'out', amount: number, reason: string) => {
    if (!cashSessionDto) return;
    try {
      await api.recordCashDrawerEvent(cashSessionDto.id, type === 'in' ? 'cash_in' : 'cash_out', amount, reason);
      setCashDrawerEventsDto((prev) => [
        {
          id: `${Date.now()}`,
          edge_cash_drawer_event_id: `${Date.now()}`,
          cash_session_id: cashSessionDto.id,
          restaurant_id: cashSessionDto.restaurant_id,
          device_id: cashSessionDto.device_id,
          shift_id: cashSessionDto.shift_id,
          created_by_employee_id: authRef.current.actorEmployeeId,
          event_type: type === 'in' ? 'cash_in' : 'cash_out',
          amount,
          reason,
          note: '',
          occurred_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      addLogEvent(t('ops.cashDrawerEventRecorded'), 'success');
      // Сверяем optimistic prepend с backend, чтобы список содержал канонические
      // события (реальные id/occurred_at), а не только синтезированную UI-строку.
      await loadCashDrawerEvents(cashSessionDto.id);
      await loadCashSessionCloseSummary(cashSessionDto.id);
      await refreshActivity();
    } catch (error) {
      handleCashSessionError(error, t('ops.cashDrawerEventFailed'));
    }
  }, [addLogEvent, api, cashSessionDto, handleCashSessionError, loadCashDrawerEvents, loadCashSessionCloseSummary, refreshActivity]);

  const createOrderForTable = useCallback(async (tableId: string, guestsCount: number) => {
    const table = tablesDto.find((item) => item.id === tableId);
    if (!table) return;
    try {
      const created = await api.createOrder(tableId, table.name, guestsCount);
      setSelectedOrderId(created.id);
      setSelectedTableIdState(tableId);
      setActiveOrdersDto((prev) => upsertOrder(prev, created));
      setCurrentSection('order');
      addLogEvent(t('ops.orderCreated', { orderId: created.edge_order_id }), 'success');
      await refreshFloor();
    } catch (error) {
      const copy = runtimeErrorCopy(messages, error, t('ops.orderCreateFailed'));
      addLogEvent(copy.title, 'info');
      handleError(error, t('ops.orderCreateFailed'));
    }
  }, [addLogEvent, api, handleError, refreshFloor, tablesDto]);

  const createCounterOrder = useCallback(async () => {
    try {
      const created = await api.createCounterOrder();
      setSelectedOrderId(created.id);
      setSelectedTableIdState(null);
      setActiveOrdersDto((prev) => upsertOrder(prev, created));
      setCurrentSection('order');
      addLogEvent(t('ops.orderCreated', { orderId: created.edge_order_id }), 'success');
      await refreshCurrentPrechecks(created.id);
      await refreshCurrentPricing(created.id);
    } catch (error) {
      const copy = runtimeErrorCopy(messages, error, t('ops.orderCreateFailed'));
      addLogEvent(copy.title, 'info');
      handleError(error, t('ops.orderCreateFailed'));
    }
  }, [addLogEvent, api, handleError, refreshCurrentPrechecks, refreshCurrentPricing, setCurrentSection]);

  const addOrderGuest = useCallback(async (orderId: string, displayLabel: string) => {
    await api.addOrderGuest(orderId, displayLabel);
    const updated = await api.getOrder(orderId);
    setActiveOrdersDto((previous) => upsertOrder(previous, updated));
  }, [api]);

  const assignOrderLineGuest = useCallback(async (orderId: string, lineId: string, guestId: string) => {
    await api.assignOrderLineGuest(orderId, lineId, guestId);
    const updated = await api.getOrder(orderId);
    setActiveOrdersDto((previous) => upsertOrder(previous, updated));
  }, [api]);

  const searchGuests = useCallback((query: string, after = '') => api.searchGuests(query, after), [api]);
  const createGuestProfile = useCallback((displayName: string, phone: string) => api.createGuestProfile(displayName, phone), [api]);
  const getGuestVisits = useCallback((profileId: string, offset = 0) => api.getGuestVisits(profileId, offset), [api]);
  const setOrderGuestProfile = useCallback(async (orderId: string, guestId: string, profileId: string, displayLabel: string) => {
    const updatedGuest = await api.setOrderGuestProfile(orderId, guestId, profileId, displayLabel);
    // Ответ mutation уже содержит авторитетный snapshot; вторичное чтение
    // не должно превращать подтверждённую привязку в ложную ошибку.
    setActiveOrdersDto((previous) => previous.map((order) => order.id === orderId
      ? { ...order, guests: order.guests?.map((guest) => guest.id === guestId ? updatedGuest : guest) }
      : order));
  }, [api]);

  const previewGuestTransfer = useCallback((orderId: string, guestId: string) =>
    api.previewGuestTransfer(orderId, guestId), [api]);

  // Результат POST уже содержит оба заказа. Применяем его до фоновых чтений:
  // сбой обновления read-моделей не превращает совершённый перенос в «ошибку» UI.
  const transferGuestForPayment = useCallback(async (preview: GuestTransferPreview, commandId: string) => {
    const result = await api.transferGuestForPayment(
      preview.source_order_id, preview.guest_id, preview.source_version, preview.preview_hash, commandId,
    );
    setActiveOrdersDto((previous) => [
      ...previous.filter((order) => order.id !== result.source_order.id && order.id !== result.child_order.id),
      ...[result.source_order, result.child_order].filter((order) => order.status === 'open' || order.status === 'locked'),
    ]);
    // Replay возвращает актуальное состояние: child уже мог быть оплачен.
    // Закрытый заказ нельзя снова помещать в активные и предлагать к оплате.
    const selected = [result.child_order, result.source_order].find((order) => order.status === 'open' || order.status === 'locked');
    setSelectedOrderId(selected?.id ?? null);
    setSelectedTableIdState(tableModeEnabled ? selected?.table_id ?? null : null);
    setCurrentSection('order');
    if (selected) {
      void refreshCurrentPrechecks(selected.id);
      void refreshCurrentPricing(selected.id);
    }
    return result;
  }, [api, refreshCurrentPrechecks, refreshCurrentPricing, setCurrentSection, tableModeEnabled]);

  const addMenuItemToOrder = useCallback(async (item: MenuItem, selectedModifiers: SelectedModifier[]): Promise<CommandResult> => {
    if (!backendCurrentOrder) return { success: false, errorKey: 'blocks.noOrderSelected' };
    try {
      await api.addOrderLine(backendCurrentOrder.id, item.id, 1, selectedModifiersToPayload(selectedModifiers));
      await refreshFloor();
      await refreshCurrentPrechecks(backendCurrentOrder.id);
      await refreshCurrentPricing(backendCurrentOrder.id);
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.orderLineAddFailed'));
      return { success: false, errorKey: 'errors.conflict' };
    }
  }, [api, backendCurrentOrder, handleError, refreshCurrentPrechecks, refreshCurrentPricing, refreshFloor]);

  const editOrderLineModifiers = useCallback(async (lineId: string, selectedModifiers: SelectedModifier[]): Promise<CommandResult> => {
    if (!backendCurrentOrder) return { success: false, errorKey: 'blocks.noOrderSelected' };
    try {
      await api.updateOrderLineModifiers(backendCurrentOrder.id, lineId, selectedModifiersToPayload(selectedModifiers));
      await refreshFloor();
      await refreshCurrentPrechecks(backendCurrentOrder.id);
      await refreshCurrentPricing(backendCurrentOrder.id);
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.modifiersUpdateFailed'));
      return { success: false, errorKey: 'errors.conflict' };
    }
  }, [api, backendCurrentOrder, handleError, refreshCurrentPrechecks, refreshCurrentPricing, refreshFloor]);

  const applyPricingPolicy = useCallback(async (policyId: string, orderLineId = '', reason = ''): Promise<CommandResult> => {
    if (!backendCurrentOrder) return { success: false, errorKey: 'blocks.noOrderSelected' };
    const policy = pricingPoliciesDto.find((item) => item.id === policyId);
    if (!policy) return { success: false, errorKey: 'errors.conflict' };
    try {
      if (policy.kind === 'discount') {
        await api.applyDiscountPolicy(backendCurrentOrder.id, policy.id, policy.scope === 'line' ? orderLineId : '', reason);
      } else {
        await api.applySurchargePolicy(backendCurrentOrder.id, policy.id, reason);
      }
      addLogEvent(t('ops.pricingPolicyApplied', { name: policy.name }), 'success');
      await refreshFloor();
      await refreshCurrentPrechecks(backendCurrentOrder.id);
      await refreshCurrentPricing(backendCurrentOrder.id);
      await refreshActivity();
      recoverError(t('ops.pricingPolicyFailed'));
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.pricingPolicyFailed'));
      return { success: false, errorKey: 'errors.conflict' };
    }
  }, [addLogEvent, api, backendCurrentOrder, handleError, pricingPoliciesDto, recoverError, refreshActivity, refreshCurrentPrechecks, refreshCurrentPricing, refreshFloor]);

  const removePricingDiscount = useCallback(async (discountId: string, reason = 'operator_request'): Promise<CommandResult> => {
    if (!backendCurrentOrder) return { success: false, errorKey: 'blocks.noOrderSelected' };
    try {
      await api.removeDiscount(backendCurrentOrder.id, discountId, reason);
      addLogEvent(t('ops.pricingDiscountRemoved'), 'success');
      await refreshFloor();
      await refreshCurrentPrechecks(backendCurrentOrder.id);
      await refreshCurrentPricing(backendCurrentOrder.id);
      await refreshActivity();
      recoverError(t('ops.pricingDiscountRemoveFailed'));
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.pricingDiscountRemoveFailed'));
      return { success: false, errorKey: 'errors.conflict' };
    }
  }, [addLogEvent, api, backendCurrentOrder, handleError, recoverError, refreshActivity, refreshCurrentPrechecks, refreshCurrentPricing, refreshFloor]);

  const removeOrderLine = useCallback(async (lineId: string, reason = t('modals.deleteLine')) => {
    if (!backendCurrentOrder) return false;
    try {
      await api.voidOrderLine(backendCurrentOrder.id, lineId, reason);
      await refreshFloor();
      await refreshCurrentPricing(backendCurrentOrder.id);
      return true;
    } catch (error) {
      handleError(error, t('ops.orderLineRemoveFailed'));
      return false;
    }
  }, [api, backendCurrentOrder, handleError, refreshCurrentPricing, refreshFloor]);

  const changeLineQuantity = useCallback(async (lineId: string, newQty: number): Promise<CommandResult> => {
    if (!backendCurrentOrder) return { success: false, errorKey: 'blocks.noOrderSelected' };
    try {
      if (newQty <= 0) {
        await removeOrderLine(lineId);
      } else {
        await api.changeOrderLineQuantity(backendCurrentOrder.id, lineId, newQty);
        await refreshFloor();
        await refreshCurrentPricing(backendCurrentOrder.id);
      }
      return { success: true };
    } catch (error) {
      handleError(error, t('ops.quantityChangeFailed'));
      return { success: false, errorKey: 'errors.conflict' };
    }
  }, [api, backendCurrentOrder, handleError, refreshCurrentPricing, refreshFloor, removeOrderLine]);

  const updateCommentAndCourse = useCallback(async (lineId: string, comment: string, course: number) => {
    if (!backendCurrentOrder) return;
    try {
      await api.updateOrderLineDetails(backendCurrentOrder.id, lineId, String(course), comment);
      await refreshFloor();
      await refreshCurrentPricing(backendCurrentOrder.id);
    } catch (error) {
      handleError(error, t('ops.orderLineUpdateFailed'));
    }
  }, [api, backendCurrentOrder, handleError, refreshCurrentPricing, refreshFloor]);

  const issuePrecheck = useCallback(async (): Promise<boolean> => {
    if (!backendCurrentOrder) return false;
    try {
      await api.issuePrecheck(backendCurrentOrder.id);
      addLogEvent(t('ops.precheckIssued'), 'success', 'pos.runtime.table_order');
      await refreshFloor();
      await refreshCurrentPrechecks(backendCurrentOrder.id);
      return true;
    } catch (error) {
      handleError(error, t('ops.precheckIssueFailed'));
      return false;
    }
  }, [addLogEvent, api, backendCurrentOrder, handleError, refreshCurrentPrechecks, refreshFloor]);

  const cancelPrecheck = useCallback(async (managerPin: string, reason: string) => {
    if (!activePrecheck) return false;
    try {
      await api.cancelPrecheck(activePrecheck.id, managerPin, reason);
      addLogEvent(t('ops.precheckCancelled'), 'success', 'pos.runtime.table_order');
      await refreshFloor();
      await refreshCurrentPrechecks(activePrecheck.order_id);
      return true;
    } catch (error) {
      handleError(error, t('ops.precheckCancelFailed'));
      return false;
    }
  }, [activePrecheck, addLogEvent, api, handleError, refreshCurrentPrechecks, refreshFloor]);

  // Cascade-удаление заказа (order.delete, manager PIN): бэкенд отменяет заказ
  // целиком (void строк, отмена кухонных тикетов и еще не поставленных print
  // job), возвращаемый order.status='cancelled' не имеет своего кейса в
  // Order['status'] на фронте — успешный вызов сам по себе является
  // авторитетным сигналом "заказа больше нет", как и у finishConfirmedPayments.
  const deleteOrder = useCallback(async (managerPin: string, reason: string) => {
    if (!backendCurrentOrder) return false;
    try {
      await api.deleteOrder(backendCurrentOrder.id, managerPin, reason);
      addLogEvent(t('ops.orderDeleted'), 'success');
      setSelectedOrderId(null);
      setSelectedTableIdState(null);
      await refreshFloor();
      await refreshActivity();
      return true;
    } catch (error) {
      handleError(error, t('ops.orderDeleteFailed'));
      return false;
    }
  }, [addLogEvent, api, backendCurrentOrder, handleError, refreshActivity, refreshFloor, setSelectedOrderId]);

  // ADR-023: dry-run пересчитывает контекст на backend и возвращает diff/конфликты,
  // ничего не меняя — apply вызывается вторым явным действием оператора после
  // подтверждения diff в модалке. Оба недоступны, пока restaurant flag выключен.
  const dryRunMenuRefresh = useCallback(async (): Promise<MenuRefreshDiff | null> => {
    if (!backendCurrentOrder) return null;
    try {
      return await api.dryRunMenuRefresh(backendCurrentOrder.id);
    } catch (error) {
      handleError(error, t('ops.menuRefreshDryRunFailed'));
      return null;
    }
  }, [api, backendCurrentOrder, handleError]);

  const applyMenuRefresh = useCallback(async (): Promise<boolean> => {
    if (!backendCurrentOrder) return false;
    try {
      await api.applyMenuRefresh(backendCurrentOrder.id);
      addLogEvent(t('ops.menuRefreshApplied'), 'success');
      await refreshFloor();
      return true;
    } catch (error) {
      handleError(error, t('ops.menuRefreshApplyFailed'));
      return false;
    }
  }, [addLogEvent, api, backendCurrentOrder, handleError, refreshFloor]);

  const reprintPrecheck = useCallback(async () => {
    if (!activePrecheck) return;
    try {
      await api.reprintPrecheck(activePrecheck.id);
      addLogEvent(t('ops.precheckReprintSent'), 'success', 'pos.runtime.table_order');
    } catch (error) {
      handleError(error, t('ops.precheckReprintFailed'));
    }
  }, [activePrecheck, addLogEvent, api, handleError]);

  const reportPostPaymentRefreshFailure = useCallback((error: unknown) => {
    const copy = runtimeErrorCopy(messages, error, t('ops.paymentRefreshRequired'));
    pushNotification({
      id: posRuntimeNotificationId('payment-post-commit-refresh'),
      scope: 'shell',
      page: 'runtime',
      level: 'warning',
      title: t('ops.paymentRefreshRequired'),
      message: t('ops.paymentRefreshRequired'),
      source: 'payment.post_commit_refresh',
      errorCode: copy.code,
    });
  }, [pushNotification]);

  const refreshAfterConfirmedPayment = useCallback(async () => {
    try {
      await refreshFloor();
      await refreshActivity();
      // Cash close summary держит собственный snapshot (gross/check_count/payment
      // breakdown), который refreshActivity не трогает — без точечного refresh здесь
      // Reports/cash close wizard оставались бы на состоянии до этой оплаты.
      if (cashSessionDto) {
        await loadCashSessionCloseSummary(cashSessionDto.id);
      }
    } catch (error) {
      // Capture уже committed: этот read failure не меняет его исход и не открывает retry.
      reportPostPaymentRefreshFailure(error);
    }
  }, [cashSessionDto, loadCashSessionCloseSummary, refreshActivity, refreshFloor, reportPostPaymentRefreshFailure]);

  // Завершение подтвержденной серии оплат: активный заказ уходит с экрана только
  // после последнего capture, поэтому split-оплата не теряет заказ между частями.
  const finishConfirmedPayments = useCallback(async () => {
    addLogEvent(t('ops.paymentCaptured'), 'success');
    // Выбор source/закрытого заказа уже применён direct fresh read с проверкой
    // текущего выбора. Старый snapshot серии не должен снова менять выбранный заказ.
    await refreshAfterConfirmedPayment();
  }, [addLogEvent, refreshAfterConfirmedPayment]);

  // Pending identity принадлежит provider, а не открытой модалке. После logout
  // результат прежнего запроса сохраняется в его scope, но не меняет нового оператора.
  const updatePaymentRecovery = useCallback((pending: PaymentRecovery | null, key: string) => {
    if (paymentRecoveryKeyRef.current !== key) return;
    paymentRecoveryRef.current = pending;
    setPaymentRecovery(pending);
  }, []);

  // Fresh reads используют исходный order_id и не подменяются fallback snapshot.
  // После known commit они обязательны перед разрешением следующей части оплаты.
  const isCaptureScopeCurrent = useCallback((key: string, sessionId: string) =>
    paymentRecoveryStorageKey(authRef.current) === key && authRef.current.sessionId === sessionId, []);

  const rereadCapturedOrder = useCallback(async (orderId: string, key: string, sessionId: string) => {
    if (!isCaptureScopeCurrent(key, sessionId)) throw new Error('PAYMENT_RECOVERY_SCOPE_CHANGED');
    const order = await api.getOrder(orderId);
    if (!isCaptureScopeCurrent(key, sessionId)) throw new Error('PAYMENT_RECOVERY_SCOPE_CHANGED');
    const precheckScope = entitlementsRef.current;
    const prechecks = canReadPrechecks() ? await api.listPrechecksByOrder(orderId) : [];
    if (!isCaptureScopeCurrent(key, sessionId)) throw new Error('PAYMENT_RECOVERY_SCOPE_CHANGED');
    const source = order.purpose === 'guest_settlement' && order.source_order_id && order.status !== 'open' && order.status !== 'locked'
      ? await api.getOrder(order.source_order_id) : null;
    if (!isCaptureScopeCurrent(key, sessionId)) throw new Error('PAYMENT_RECOVERY_SCOPE_CHANGED');
    setActiveOrdersDto(current => {
      let next = order.status === 'open' || order.status === 'locked' ? upsertOrder(current, order) : current.filter(item => item.id !== order.id);
      if (source) next = source.status === 'open' || source.status === 'locked' ? upsertOrder(next, source) : next.filter(item => item.id !== source.id);
      return next;
    });
    setPaymentDraftsByOrder(current => {
      const next = { ...current }; delete next[orderId];
      if (order.payment_draft_state && (order.status === 'open' || order.status === 'locked')) next[orderId] = mapBackendPaymentDraftState(order.payment_draft_state, paymentMethodsDto);
      return next;
    });
    if (selectedOrderIdentityRef.current === orderId || selectedOrderIdentityRef.current === null && currentOrderIdentityRef.current === orderId) {
      setPrechecksDto(canReadPrechecks() && precheckScope === entitlementsRef.current ? prechecks : []); setCurrentPricingDto(null);
      if (order.status !== 'open' && order.status !== 'locked') {
        const remainingSource = source && (source.status === 'open' || source.status === 'locked') ? source : null;
        setSelectedOrderId(remainingSource?.id ?? null);
        setSelectedTableIdState(remainingSource && canReadTableMode() ? remainingSource.table_id : null);
      }
    }
  }, [api, isCaptureScopeCurrent, paymentMethodsDto, setSelectedOrderId, tableModeEnabled]);

  const postPaymentCapture = useCallback((command: PaymentCaptureCommand, key: string, sessionId: string) => {
    if (!isCaptureScopeCurrent(key, sessionId)) return Promise.reject(new Error('PAYMENT_RECOVERY_SCOPE_CHANGED'));
    const capture = command.route === 'precheck' ? api.capturePrecheckPayment : api.counterPayment;
    return command.draftId
      ? capture(command.targetId, command.method, command.amount, command.currency, command.commandId, command.draftId)
      : capture(command.targetId, command.method, command.amount, command.currency, command.commandId);
  }, [api, isCaptureScopeCurrent]);

  // Body и pointer записываются до POST. Transport/5xx не доказывают rollback:
  // разрешение читает исходный command_id, а неизвестная часть блокирует новые capture.
  const capturePaymentCommand = useCallback(async (command: PaymentCaptureCommand, key: string, sessionId: string): Promise<CaptureOutcome> => {
    if (!isCaptureScopeCurrent(key, sessionId) || readPaymentRecovery(key)) return { state: 'unknown' };
    const pending: PaymentRecovery = { commandId: command.commandId, orderId: command.orderId, command, canReplay: false, confirmed: false };
    try { storePaymentRecovery(key, command); }
    catch {
      handleError(new ApiError({ status: 0, code: 'PAYMENT_RECOVERY_STORAGE_UNAVAILABLE', messageKey: 'errors.paymentRecoveryStorage', category: 'unexpected' }), t('errors.paymentRecoveryStorage'));
      return { state: 'failed', errorKey: 'errors.paymentRecoveryStorage' };
    }
    updatePaymentRecovery(pending, key);
    const finishKnownCapture = async (): Promise<CaptureOutcome> => {
      updatePaymentRecovery({ ...pending, confirmed: true }, key);
      try {
        markPaymentRecoveryConfirmed(key, command.commandId);
        await rereadCapturedOrder(command.orderId, key, sessionId);
        const cleared = clearPaymentRecovery(key, command.commandId);
        updatePaymentRecovery(readPaymentRecovery(key), key);
        return { state: 'confirmed', refreshRequired: !cleared };
      } catch (error) {
        reportPostPaymentRefreshFailure(error);
        return { state: 'confirmed', refreshRequired: true };
      }
    };
    try {
      await postPaymentCapture(command, key, sessionId);
      return await finishKnownCapture();
    } catch (error) {
      if (!(error instanceof ApiError) || error.status === 0 || error.status === 408 || error.status >= 500 || error.status >= 200 && error.status < 300) {
        try {
          if (!isCaptureScopeCurrent(key, sessionId)) return { state: 'unknown' };
          const receipt = await api.resolveCapturedPayment(command.commandId);
          if (receipt.status !== 'captured' && receipt.status !== 'refunded') throw new Error('PAYMENT_UNRESOLVED');
          return await finishKnownCapture();
        } catch (resolutionError) {
          reportPostPaymentRefreshFailure(resolutionError);
          return { state: 'unknown' };
        }
      }
      clearPaymentRecovery(key, command.commandId); updatePaymentRecovery(readPaymentRecovery(key), key);
      handleError(error, t('ops.paymentCaptureFailed'));
      return { state: 'failed', errorKey: 'errors.paymentFailed' };
    }
  }, [api, handleError, isCaptureScopeCurrent, postPaymentCapture, rereadCapturedOrder, reportPostPaymentRefreshFailure, t, updatePaymentRecovery]);

  const capturePrecheckPart = useCallback(async (method: string, amount: number, draftId = '', key = paymentRecoveryKeyRef.current, sessionId = authRef.current.sessionId): Promise<CaptureOutcome> => {
    if (!activePrecheck || !backendCurrentOrder) return { state: 'failed', errorKey: 'errors.orderLocked' };
    return capturePaymentCommand({ route: 'precheck', targetId: activePrecheck.id, orderId: backendCurrentOrder.id,
      method, amount, currency: activePrecheck.currency_code, draftId, commandId: createCommandId('precheck-payment') }, key, sessionId);
  }, [activePrecheck, backendCurrentOrder, capturePaymentCommand]);

  // Counter-mode сохраняет исходный order endpoint даже при изменении текущего режима.
  const captureCounterPart = useCallback(async (method: string, amount: number, draftId = '', key = paymentRecoveryKeyRef.current, sessionId = authRef.current.sessionId): Promise<CaptureOutcome> => {
    if (!backendCurrentOrder) return { state: 'failed', errorKey: 'errors.orderLocked' };
    const currency = currentOrder?.currency || currencySettings.code;
    if (!currency) return { state: 'failed', errorKey: 'errors.currencyProfileMissing' };
    return capturePaymentCommand({ route: 'counter', targetId: backendCurrentOrder.id, orderId: backendCurrentOrder.id,
      method, amount, currency, draftId, commandId: createCommandId('counter-payment') }, key, sessionId);
  }, [backendCurrentOrder, capturePaymentCommand, currencySettings.code, currentOrder?.currency]);

  // Read-only resolve не создаёт финансовую операцию. Только успешный GET 404
  // с сохранённым телом открывает отдельный ручной exact replay; без тела только GET.
  const recoverPayment = useCallback(async (replay = false): Promise<boolean> => {
    if (captureInFlightRef.current) return false;
    const key = paymentRecoveryKeyRef.current;
    const sessionId = authRef.current.sessionId;
    const readScope: PaymentReplayScope = { sessionId, entitlements: entitlementsRef.current };
    const durable = readPaymentRecovery(key);
    const cached = paymentRecoveryRef.current;
    // Другая вкладка могла подтвердить или удалить эту identity после нашего GET.
    // Разрешение replay принадлежит текущей сессии и существующей durable записи.
    const pending = durable ? { ...durable,
      confirmed: durable.confirmed || cached?.commandId === durable.commandId && cached.confirmed,
      canReplay: cached?.commandId === durable.commandId && cached.canReplay && paymentReplayAllowed(durable.command, paymentRecoveryReplayScopeRef.current, sessionId, entitlementsRef.current, canReadPrechecks()) && !durable.confirmed,
    } : null;
    updatePaymentRecovery(pending, key);
    if (!pending) return !replay;
    if (replay && (!pending.canReplay || !pending.command || pending.confirmed)) return false;
    captureInFlightRef.current = true; setPaymentRecoveryBusy(true);
    paymentRecoveryReplayScopeRef.current = null;
    updatePaymentRecovery({ ...pending, canReplay: false }, key);
    let committed = pending.confirmed;
    try {
      const receipt = replay ? await postPaymentCapture(pending.command!, key, sessionId) : await api.resolveCapturedPayment(pending.commandId);
      if (receipt.status !== 'captured' && receipt.status !== 'refunded') throw new Error('PAYMENT_UNRESOLVED');
      committed = true;
      markPaymentRecoveryConfirmed(key, pending.commandId);
      updatePaymentRecovery({ ...pending, canReplay: false, confirmed: true }, key);
      // Успешный receipt остаётся known commit даже при сбое GET. Старый remaining
      // нельзя разблокировать: direct reads обязательны до нового draft/capture.
      if (!pending.orderId) throw new Error('PAYMENT_RECOVERY_IDENTITY_UNAVAILABLE');
      await rereadCapturedOrder(pending.orderId, key, sessionId);
      clearPaymentRecovery(key, pending.commandId); updatePaymentRecovery(readPaymentRecovery(key), key);
      addLogEvent(t('ops.paymentCaptured'), 'success');
      void refreshAfterConfirmedPayment();
      return true;
    } catch (error) {
      if (!isCaptureScopeCurrent(key, sessionId)) return false;
      const canReplay = !committed && !replay && error instanceof ApiError && error.status === 404 && paymentReplayAllowed(pending.command, readScope, sessionId, entitlementsRef.current, canReadPrechecks());
      paymentRecoveryReplayScopeRef.current = canReplay ? readScope : null;
      updatePaymentRecovery({ ...pending, confirmed: committed, canReplay }, key);
      reportPostPaymentRefreshFailure(error);
      return false;
    } finally {
      captureInFlightRef.current = false;
      if (isCaptureScopeCurrent(key, sessionId)) setPaymentRecoveryBusy(false);
    }
  }, [addLogEvent, api, isCaptureScopeCurrent, postPaymentCapture, rereadCapturedOrder, refreshAfterConfirmedPayment, reportPostPaymentRefreshFailure, t, updatePaymentRecovery]);

  /**
   * Проводит серию оплат одного заказа (split payment) последовательными capture
   * против одного и того же precheck. Каждая часть — отдельная финансовая мутация
   * со своим command_id: уже подтвержденные части никогда не переигрываются, если
   * следующая часть упала. При частичном успехе возвращается `partial`, read-модели
   * перечитываются, и UI предлагает оплатить только фактический остаток.
   */
  const payOrderSplit = useCallback(async (parts: PaymentPart[], changeAmount = 0): Promise<SplitPaymentResult> => {
    if (captureInFlightRef.current || paymentRecoveryRef.current || readPaymentRecovery(paymentRecoveryKeyRef.current)) return { state: 'unknown', capturedAmount: 0, change: 0 };
    captureInFlightRef.current = true; setPaymentRecoveryBusy(true);
    try {
    if (parts.length === 0) return { state: 'failed', capturedAmount: 0, change: 0, errorKey: 'errors.paymentFailed' };
    const key = paymentRecoveryKeyRef.current;
    const sessionId = authRef.current.sessionId;
    const capture = tableModeEnabled ? capturePrecheckPart : captureCounterPart;
    // Заказ снимается с экрана после последней части, поэтому идентификатор для
    // очистки сохраненных строк оплаты фиксируется до начала серии.
    const paidOrderId = backendCurrentOrder?.id;
    if (paidOrderId) {
      await paymentDraftSaveQueuesRef.current.get(paidOrderId);
    }
    if (!isCaptureScopeCurrent(key, sessionId) || paymentRecoveryRef.current || readPaymentRecovery(key)) return { state: 'unknown', capturedAmount: 0, change: 0 };
    let capturedAmount = 0;
    let capturedParts = 0;
    for (const part of parts) {
      if (!isCaptureScopeCurrent(key, sessionId)) return { state: 'unknown', capturedAmount, change: 0 };
      // Ещё не отправленные части не обходят новый доступ; confirmed часть и backend draft сохраняются.
      if (tableModeEnabled && !canReadPrechecks()) {
        if (capturedAmount > 0) await refreshAfterConfirmedPayment();
        return { state: capturedAmount > 0 ? 'partial' : 'failed', capturedAmount, change: 0 };
      }
      const outcome = await capture(part.method, part.amount, part.draftId, key, sessionId);
      if (!isCaptureScopeCurrent(key, sessionId)) return { state: outcome.state === 'confirmed' && capturedParts + 1 === parts.length ? 'confirmed' : 'unknown', capturedAmount: capturedAmount + (outcome.state === 'confirmed' ? part.amount : 0), change: 0 };
      if (outcome.state === 'confirmed') {
        capturedAmount += part.amount;
        capturedParts += 1;
        if (paidOrderId && part.draftId) {
          setPaymentDraftsByOrder((current) => {
            const state = current[paidOrderId];
            if (!state) return current;
            const drafts = state.drafts.filter((draft) => draft.id !== part.draftId);
            return {
              ...current,
              [paidOrderId]: {
                drafts,
                selectedDraftId: drafts.some((draft) => draft.id === state.selectedDraftId)
                  ? state.selectedDraftId
                  : drafts.at(-1)?.id ?? null,
              },
            };
          });
        }
        if (outcome.refreshRequired) {
          await refreshAfterConfirmedPayment();
          return { state: capturedParts === parts.length ? 'confirmed' : 'partial', capturedAmount, change: capturedParts === parts.length ? changeAmount : 0 };
        }
        continue;
      }
      // Часть серии уже проведена: backend уже удалил ее draft в transaction оплаты.
      // Заказ и precheck перечитываются, а непроведенные drafts остаются привязаны
      // к заказу и не переигрывают подтвержденную часть.
      if (capturedAmount > 0) {
        await refreshAfterConfirmedPayment();
        if (paidOrderId) {
          try { await rereadCapturedOrder(paidOrderId, key, sessionId); }
          catch (error) { if (isCaptureScopeCurrent(key, sessionId)) reportPostPaymentRefreshFailure(error); }
        }
      }
      if (outcome.state === 'unknown') return { state: 'unknown', capturedAmount, change: 0 };
      return {
        state: capturedAmount > 0 ? 'partial' : 'failed',
        capturedAmount,
        change: 0,
        errorKey: outcome.errorKey,
      };
    }
    clearPaymentDrafts(paidOrderId);
    await finishConfirmedPayments();
    return { state: 'confirmed', capturedAmount, change: changeAmount };
    } finally { captureInFlightRef.current = false; setPaymentRecoveryBusy(false); }
  }, [backendCurrentOrder, capturePrecheckPart, captureCounterPart, clearPaymentDrafts, finishConfirmedPayments, isCaptureScopeCurrent, refreshAfterConfirmedPayment, rereadCapturedOrder, reportPostPaymentRefreshFailure, tableModeEnabled]);

  const refundCheck = useCallback(async (checkId: string, reason: string, disposition: 'waste' | 'return') => {
    try {
      const operation = await api.recordCheckRefund(checkId, {
        reason,
        operationKind: 'full',
        inventoryDisposition: dispositionToBackend(disposition),
      });
      addLogEvent(t('ops.refundRecorded'), 'success');
      const reopenedOrderId = operation.reopened_order_id?.trim() || undefined;
      // Полный возврат создает новый открытый заказ: делаем его активным сразу, чтобы
      // оператор продолжил работу с ним, а не искал его в списке заказов.
      if (reopenedOrderId) {
        const reopened = await readOr(() => api.getOrder(reopenedOrderId), null, t('ops.selectedOrderLoadFailed'));
        if (reopened) {
          setSelectedOrderId(reopened.id);
          setSelectedTableIdState(tableModeEnabled ? reopened.table_id : null);
          setActiveOrdersDto((prev) => upsertOrder(prev, reopened));
        }
      }
      await refreshActivity();
      await refreshFloor();
      if (reopenedOrderId) {
        await refreshCurrentPrechecks(reopenedOrderId);
        await refreshCurrentPricing(reopenedOrderId);
      }
      return { success: true, reopenedOrderId };
    } catch (error) {
      handleError(error, t('ops.refundFailed'));
      return { success: false };
    }
  }, [addLogEvent, api, handleError, readOr, refreshActivity, refreshCurrentPricing, refreshCurrentPrechecks, refreshFloor, setSelectedOrderId, tableModeEnabled]);

  const reprintCheck = useCallback(async (checkId: string) => {
    try {
      await api.reprintCheck(checkId);
      addLogEvent(t('ops.checkReprintSent'), 'success');
    } catch (error) {
      handleError(error, t('ops.checkReprintFailed'));
    }
  }, [addLogEvent, api, handleError]);

  const syncOutbox = useCallback(async () => {
    try {
      await api.retryFailedOutbox();
      addLogEvent(t('ops.outboxRetryStarted'), 'success');
      await refreshActivity();
    } catch (error) {
      handleError(error, t('ops.outboxRetryFailed'));
    }
  }, [addLogEvent, api, handleError, refreshActivity]);

  const toggleTheme = useCallback(() => {
    setThemeSettings((prev) => ({
      ...prev,
      mode: prev.mode === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const setThemeMode = useCallback((mode: POSThemeMode) => {
    setThemeSettings((prev) => ({ ...prev, mode }));
  }, []);

  const setThemeScheme = useCallback((scheme: POSThemeSchemeId) => {
    setThemeSettings((prev) => ({ ...prev, scheme }));
  }, []);

  const visiblePaymentRecovery = paymentRecovery ? { ...paymentRecovery, canReplay: paymentRecovery.canReplay && paymentReplayAllowed(paymentRecovery.command, paymentRecoveryReplayScopeRef.current, auth.sessionId, entitlements, canReadPrechecks()) } : null;
  const logAccess = resolveNoticeAccess(actorScopeReady ? currentOperator?.permissions ?? [] : [], entitlementsReady ? entitlements : {});

  return (
    <TerminalProvider value={{
      theme: themeSettings.mode,
      themeScheme: themeSettings.scheme,
      themeSchemes: posThemeSchemes,
      toggleTheme,
      setThemeMode,
      setThemeScheme,
      appVersion,
      isEdgePaired,
      provisioningStatus: provisioningStatusDto,
      provisioningLoading,
      provisioningError,
      provisioningLastPollAt,
      provisioningPollIntervalMs: PRE_AUTH_POLL_INTERVAL_MS,
      startupStatus: startupStatusDto,
      refreshProvisioningStatus,
    }}>
      <TopologyProvider value={{ floorPlans, tables, sections: sectionsDto.map(section => ({ id: section.id, name: section.name, floorPlanId: section.floor_plan_id })), activeSectionId, setActiveSectionId, activeFloorPlanId, setActiveFloorPlanId, selectedTableId, setSelectedTableId }}>
        <CatalogProvider value={{ menuItems, catalogFolders }}>
          <ExchangeProvider value={{ outboxCount: outboxCount(syncStatusDto), syncOutbox, syncStatus, syncRevision, syncDetails: syncStatusDto, refreshSyncStatus, subscribeInvalidation }}>
            <AuthProvider value={{ authSnapshot: auth, currentOperator, actorScopeReady, entitlements, entitlementsReady, isPinLocked, logout, pinLogin, pinRateLimitedUntil, pinLoginRejected, setPinLocked }}>
              <StaffProvider value={{ closeEmployeeShift, currentOperator, employeeShifts, openEmployeeShift }}>
                <ReferenceProvider value={{ currencySettings, refreshCurrency }}>
                  <PaymentProvider value={{ paymentMethods: paymentMethodsDto }}>
                    <CashProvider value={{
                      activeSalesPoints, addCashDrawerEvent, assignedSalesPoints,
                      cashDrawerEvents: cashDrawerEventsDto.map((event) => mapCashDrawerEvent(event, actor)),
                      cashSession, cashSessionCloseSummary, cashSessionCloseSummaryError, cashSessionCloseSummaryLoading,
                      cashSessionOpeningPreview, cashSessionOpeningPreviewError, cashSessionOpeningPreviewLoading,
                      closeCashSession, openCashSession, refreshCashSessionCloseSummary: loadCashSessionCloseSummary,
                      refreshCashSessionOpeningPreview: loadCashSessionOpeningPreview, refreshSalesPoints, salesPointsError, salesPointsLoading,
                    }}>
                      <OrderProvider value={{
                        activeOrders, addOrderGuest, assignOrderLineGuest, searchGuests, createGuestProfile, getGuestVisits, setOrderGuestProfile, previewGuestTransfer, transferGuestForPayment,
                        addMenuItemToOrder, allowLiveMenuRefresh, allowMultipleOrdersPerTable,
                        applyMenuRefresh, changeLineQuantity, createCounterOrder, createOrderForTable, currentOrder,
                        deleteOrder, dryRunMenuRefresh, editOrderLineModifiers, maxOpenOrders, removeOrderLine,
                        selectActiveOrder, tableModeEnabled, updateCommentAndCourse,
                      }}>
                        <PricingProvider value={{ applyPricingPolicy, currentOrderPricingReady, pricingPolicies, removePricingDiscount }}>
                          <CheckoutProvider value={{
                            cancelPrecheck, clearPaymentDrafts, closedOrders, closedOrdersBusinessDate, closedOrdersError,
                            closedOrdersHasNextPage, closedOrdersLoading, closedOrdersPage, closedOrdersPageSize: CLOSED_ORDERS_PAGE_SIZE,
                            issuePrecheck, loadClosedOrdersPage, paymentDrafts, paymentRecovery: visiblePaymentRecovery, paymentRecoveryBusy, recoverPayment, payOrderSplit, refundCheck, reprintCheck,
                            reprintPrecheck, savePaymentDrafts,
                          }}>
                            <POSNavigationProvider value={{ addLogEvent, currentSection, logEvents: logEvents.filter(event => canDisplayNotice(event, logAccess)), setCurrentSection }}>
                              <InfoCenterAccess>{children}</InfoCenterAccess>
                            </POSNavigationProvider>
                          </CheckoutProvider>
                        </PricingProvider>
                      </OrderProvider>
                    </CashProvider>
                  </PaymentProvider>
                </ReferenceProvider>
              </StaffProvider>
            </AuthProvider>
          </ExchangeProvider>
        </CatalogProvider>
      </TopologyProvider>
    </TerminalProvider>
  );
};


function applyPricingToOrder(order: Order, pricing: BackendPricingCalculation | null): Order {
  if (!pricing) return order;
  const lineTotals = new Map(pricing.lines.map((line) => [line.order_line_id, line.total_minor]));
  const discounts: AppliedDiscount[] = (pricing.discounts ?? []).map((discount) => ({
    id: discount.discount_id,
    scope: discount.scope,
    orderLineId: discount.order_line_id ?? undefined,
    amountKind: discount.amount_kind,
    amountMinor: discount.amount_minor,
    valueBasisPoints: discount.value_basis_points,
    reason: discount.reason ?? undefined,
  }));
  const surcharges: AppliedSurcharge[] = (pricing.surcharges ?? []).map((surcharge) => ({
    id: surcharge.surcharge_id,
    kind: surcharge.kind,
    amountKind: surcharge.amount_kind,
    amountMinor: surcharge.amount_minor,
    valueBasisPoints: surcharge.value_basis_points,
    reason: surcharge.reason ?? undefined,
  }));
  const discountsByLine = new Map<string, AppliedDiscount[]>();
  for (const discount of discounts) {
    if (!discount.orderLineId) continue;
    const existing = discountsByLine.get(discount.orderLineId) ?? [];
    existing.push(discount);
    discountsByLine.set(discount.orderLineId, existing);
  }
  return {
    ...order,
    subtotal: pricing.subtotal_minor,
    tax: pricing.tax_total_minor,
    discount: pricing.discount_total_minor,
    surcharge: pricing.surcharge_total_minor,
    total: pricing.grand_total_minor,
    extracted: pricing.provider_commission_total_minor > 0 || pricing.included_fee_total_minor > 0
      ? {
        providerCommission: pricing.provider_commission_total_minor,
        includedFee: pricing.included_fee_total_minor,
        netAfterExtraction: pricing.net_after_extraction_minor,
      }
      : undefined,
    // Пересчет цен меняет сумму заказа, но не проведенные оплаты: остаток к оплате
    // пересчитывается от актуального grand total и уже captured paid_total.
    remainingTotal: Math.max(0, pricing.grand_total_minor - order.paidTotal),
    discounts,
    surcharges,
    lines: order.lines.map((line) => ({
      ...line,
      totalPrice: lineTotals.get(line.id) ?? line.totalPrice,
      discounts: discountsByLine.get(line.id) ?? [],
    })),
  };
}

function mapBackendPaymentDraftState(
  state: BackendOrderPaymentDraftState,
  methods: BackendPaymentMethodRef[],
  selectedDraftId?: string | null,
): PaymentDraftState {
  const drafts = state.drafts.map((draft) => ({
    id: draft.id,
    methodCode: draft.method,
    methodKind: methods.find((method) => method.code === draft.method)?.kind ?? 'other',
    amountMinor: draft.amount,
  }));
  const selected = drafts.some((draft) => draft.id === selectedDraftId)
    ? selectedDraftId ?? null
    : drafts.at(-1)?.id ?? null;
  return { drafts, selectedDraftId: selected };
}

function upsertOrder(orders: BackendOrder[], order: BackendOrder): BackendOrder[] {
  return orders.some((item) => item.id === order.id)
    ? orders.map((item) => item.id === order.id ? order : item)
    : [...orders, order];
}

function currencySettingsFromProfile(profile: BackendEffectiveCurrencyProfile | null): CurrencySettings {
  if (!profile) return missingCurrencySettings;
  return {
    code: profile.currency_code,
    symbol: profile.symbol,
    minorUnitDigits: profile.minor_unit_digits,
    locale: profile.locale,
  };
}
