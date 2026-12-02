import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { ApiError, type UINotificationRecordPayload } from '../shared/api/client';
import type { BackendUINotification } from '../shared/api/schemas';

export type PosNotificationLevel = 'info' | 'success' | 'warning' | 'danger';
export type InfoCenterLevel = PosNotificationLevel;
// 'business' — ожидаемое рабочее состояние (например, кассовая смена не открыта), которое
// требует действия оператора, но не является техническим инцидентом и не должно засорять
// счетчик непрочитанных ошибок. 'incident' — фактический технический/операционный сбой.
export type PosNotificationKind = 'incident' | 'business';

// PosNotification — единица отображения InfoCenter.
//
// TST-06: authoritative-хранилищем инцидентов является Edge SQLite. `key` — стабильный
// UI-идентификатор инцидента (occurrence identity), по которому повторная доставка
// обновляет одну и ту же запись. `id` — адресуемая идентичность: server id durable-записи
// либо локальный `local:<key>`, пока Edge не подтвердил запись. `durable` означает, что
// запись принадлежит терминальному audit store, `pending` — что она еще не доехала до
// Edge (например, инцидент случился, пока Edge был недоступен).
export interface PosNotification {
  id: string;
  key: string;
  scope: string;
  page?: string;
  level: PosNotificationLevel;
  kind: PosNotificationKind;
  title: string;
  message: string;
  createdAt: string;
  lastSeenAt?: string;
  read: boolean;
  acknowledged: boolean;
  source: string;
  errorCode?: string;
  supportDetails?: string;
  durable: boolean;
  pending?: boolean;
  occurrenceCount?: number;
}

export interface PosPageHint {
  id: string;
  scope: string;
  page?: string;
  level: PosNotificationLevel;
  title: string;
  message: string;
  source: string;
  supportDetails?: string;
}

export interface PosAuditEvent {
  id: string;
  type: 'notification' | 'operator_action';
  scope: string;
  page?: string;
  level: PosNotificationLevel;
  title: string;
  createdAt: string;
  source: string;
  notificationId?: string;
  // Owner остаётся известен после удаления исходной строки из bounded списка.
  notificationSource?: string;
  notificationKey?: string;
  errorCode?: string;
  supportDetails?: string;
}

export type InfoCenterItem = PosNotification;
export type InfoCenterPageHint = PosPageHint;
export type InfoCenterNotificationInput = Omit<PosNotification, 'id' | 'key' | 'createdAt' | 'read' | 'acknowledged' | 'supportDetails' | 'kind' | 'durable'> & {
  // id остается стабильным UI-ключом инцидента, который передают вызывающие места.
  // key имеет приоритет над id: он сохраняет identity, если во вход попала уже
  // созданная запись (например, при повторной доставке того же инцидента).
  id?: string;
  key?: string;
  createdAt?: string;
  read?: boolean;
  acknowledged?: boolean;
  supportDetails?: unknown;
  kind?: PosNotificationKind;
};
export type PosAuditEventInput = Omit<PosAuditEvent, 'id' | 'createdAt' | 'supportDetails'> & {
  id?: string;
  createdAt?: string;
  supportDetails?: unknown;
};

// InfoCenterTransport — durable-хранилище InfoCenter. Каждая мутация возвращает актуальный
// bounded список записей терминала, поэтому UI не делает отдельный read после действия.
// Транспорт подключает POSFeatureProviders, когда есть активная operator session этого терминала.
export interface InfoCenterTransport {
  list: () => Promise<BackendUINotification[]>;
  record: (payload: UINotificationRecordPayload) => Promise<BackendUINotification[]>;
  recover: (notificationKey: string) => Promise<BackendUINotification[]>;
  markRead: (id: string) => Promise<BackendUINotification[]>;
  acknowledge: (id: string) => Promise<BackendUINotification[]>;
  remove: (id: string) => Promise<BackendUINotification[]>;
  clearAcknowledged: () => Promise<BackendUINotification[]>;
}

// PendingOp — операция, которую еще не принял Edge. Очередь переживает reload в
// localStorage: самые важные инциденты возникают именно тогда, когда Edge недоступен,
// и не должны теряться до его возврата.
export type PendingOp =
  | { kind: 'record'; key: string; payload: UINotificationRecordPayload; state?: 'read' | 'acknowledged' }
  | { kind: 'recover'; key: string }
  | { kind: 'read'; id: string }
  | { kind: 'acknowledge'; id: string }
  | { kind: 'delete'; id: string }
  | { kind: 'clear_acknowledged' };

interface InfoCenterContextType {
  notifications: PosNotification[];
  allNotifications: PosNotification[];
  pageHints: PosPageHint[];
  auditEvents: PosAuditEvent[];
  unreadCount: number;
  activeScope: string;
  currentPage?: string;
  pushNotification: (notification: InfoCenterNotificationInput) => string;
  markNotificationRead: (idOrKey: string) => void;
  acknowledgeNotification: (idOrKey: string) => void;
  deleteNotification: (idOrKey: string) => void;
  // recoverNotification закрывает occurrence после успешного повтора операции: запись
  // остается в терминальной истории, но перестает всплывать, а следующий сбой того же
  // ключа появляется как новый непрочитанный инцидент.
  recoverNotification: (key: string) => void;
  clearAcknowledged: () => void;
  registerPageHints: (scope: string, hints: PosPageHint[]) => void;
  setPageHints: (hints: PosPageHint[]) => void;
  setActiveScope: (scope: string, page?: string) => void;
  recordAuditEvent: (event: PosAuditEventInput) => void;
  // setTransport подключает/отключает durable-хранилище (вызывает POSFeatureProviders по session).
  setTransport: (transport: InfoCenterTransport | null) => void;
  // syncNow подтягивает актуальный список и досылает отложенные операции. Вызывается по
  // существующему SSE-каналу /ui/events и по существующему fallback-таймеру POSFeatureProviders,
  // отдельного polling-цикла у InfoCenter нет.
  syncNow: () => void;
}

const InfoCenterContext = createContext<InfoCenterContextType | undefined>(undefined);

const pendingOpsStorageKey = 'mh-pos.info-center.pending.v1';
// Ключи хранилища до TST-06: список уведомлений и локальный аудит жили в браузере.
// Они не переносятся в терминальный audit store (записи могли принадлежать другому
// устройству/оператору и исказили бы аудит) и удаляются при первом запуске.
const legacyStorageKeys = ['mh-pos.info-center.notifications.v1', 'mh-pos.info-center.audit.v1'];
const maxPendingOps = 200;
const maxLocalNotifications = 50;
const maxSessionAuditEvents = 200;

export const InfoCenterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [serverNotifications, setServerNotifications] = useState<PosNotification[]>([]);
  // localNotifications держит записи, которых нет в Edge: рабочие состояния (kind
  // 'business' и уведомления без стабильного errorCode) и durable-инциденты, ожидающие
  // подтверждения Edge.
  const [localNotifications, setLocalNotifications] = useState<PosNotification[]>([]);
  const [pendingOps, setPendingOpsState] = useState<PendingOp[]>(readStoredPendingOps);
  const [pageHintsByScope, setPageHintsByScope] = useState<Record<string, PosPageHint[]>>({});
  const [auditEvents, setAuditEvents] = useState<PosAuditEvent[]>([]);
  const [activeScope, setActiveScopeState] = useState('shell');
  const [currentPage, setCurrentPage] = useState<string | undefined>(undefined);
  const pendingOpsRef = useRef<PendingOp[]>(pendingOps);
  const transportRef = useRef<InfoCenterTransport | null>(null);
  const flushingRef = useRef<boolean>(false);
  const flushAgainRef = useRef<boolean>(false);
  // Списки дублируются в ref, чтобы публичные операции InfoCenter имели стабильную
  // идентичность. Потребители (POSFeatureProviders) держат их в зависимостях effects: callback,
  // который менялся бы на каждое обновление списка, приводил к бесконечному циклу
  // «effect -> запись/закрытие occurrence -> ререндер -> effect».
  const serverNotificationsRef = useRef<PosNotification[]>(serverNotifications);
  const localNotificationsRef = useRef<PosNotification[]>(localNotifications);

  useEffect(() => {
    removeLegacyInfoCenterStorage();
  }, []);

  const applyServerNotifications = useCallback((items: PosNotification[]) => {
    serverNotificationsRef.current = items;
    setServerNotifications(items);
  }, []);

  // updateLocalNotifications применяет обновление к актуальному значению из ref и не
  // трогает state, если список не изменился: лишний ререндер здесь не косметика, он
  // повторно запускает effects потребителей.
  const updateLocalNotifications = useCallback((updater: (prev: PosNotification[]) => PosNotification[]) => {
    const next = updater(localNotificationsRef.current);
    if (next === localNotificationsRef.current) return;
    localNotificationsRef.current = next;
    setLocalNotifications(next);
  }, []);

  const setPendingOps = useCallback((next: PendingOp[]) => {
    // Дедуплицированная очередь возвращает тот же массив: не переписываем state и
    // localStorage, если очередь фактически не изменилась.
    if (next === pendingOpsRef.current) return;
    const bounded = next.slice(0, maxPendingOps);
    pendingOpsRef.current = bounded;
    setPendingOpsState(bounded);
    writeStoredPendingOps(bounded);
  }, []);

  // flush последовательно досылает отложенные операции и затем читает актуальный список.
  // Сетевой сбой оставляет очередь на следующий вызов; операция, которую Edge отверг как
  // невалидную или уже отсутствующую, отбрасывается, чтобы очередь не залипла навсегда.
  const flush = useCallback(async () => {
    const transport = transportRef.current;
    if (!transport) return;
    if (flushingRef.current) {
      flushAgainRef.current = true;
      return;
    }
    flushingRef.current = true;
    try {
      while (pendingOpsRef.current.length > 0) {
        const op = pendingOpsRef.current[0];
        let items: BackendUINotification[];
        try {
          items = await applyPendingOp(transport, op);
        } catch (error) {
          if (!isDroppablePendingOpError(error)) return;
          setPendingOps(pendingOpsRef.current.slice(1));
          continue;
        }
        setPendingOps(pendingOpsRef.current.slice(1));
        applyServerNotifications(items.map(mapDurableNotification));
      }
      const items = await transport.list();
      applyServerNotifications(items.map(mapDurableNotification));
    } catch {
      // Недоступное Edge-хранилище не ломает POS: очередь и локальный список остаются,
      // синхронизация повторится по следующему событию /ui/events или таймеру POSFeatureProviders.
      // Собственный инцидент здесь не публикуется, чтобы не создавать рекурсию InfoCenter.
    } finally {
      flushingRef.current = false;
      if (flushAgainRef.current) {
        flushAgainRef.current = false;
        void flush();
      }
    }
  }, [applyServerNotifications, setPendingOps]);

  const setTransport = useCallback((transport: InfoCenterTransport | null) => {
    if (transportRef.current === transport) return;
    transportRef.current = transport;
    if (!transport) {
      if (serverNotificationsRef.current.length > 0) applyServerNotifications([]);
      return;
    }
    void flush();
  }, [applyServerNotifications, flush]);

  const syncNow = useCallback(() => {
    void flush();
  }, [flush]);

  const pushNotification = useCallback((input: InfoCenterNotificationInput) => {
    const next = createPosNotification(input);
    logInfoCenterEvent(next);
    setAuditEvents((prev) => pushAuditEvent(prev, notificationAuditEvent(next)));
    updateLocalNotifications((prev) => upsertNotification(prev, next));
    if (!next.durable) return next.key;
    setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'record', key: next.key, payload: durableRecordPayload(next) }));
    void flush();
    return next.key;
  }, [flush, setPendingOps, updateLocalNotifications]);

  // resolveTarget ищет запись по server id или по стабильному UI-ключу: вызывающие места
  // адресуют уведомления своим стабильным ключом, а InfoCenter — server id. Читает списки
  // из ref, поэтому операции InfoCenter остаются стабильными между ререндерами.
  const resolveTarget = useCallback((idOrKey: string): PosNotification | undefined => {
    const visible = mergeInfoCenterNotifications(serverNotificationsRef.current, localNotificationsRef.current, pendingOpsRef.current);
    return visible.find((item) => item.id === idOrKey) ?? visible.find((item) => item.key === idOrKey);
  }, []);

  const markNotificationRead = useCallback((idOrKey: string) => {
    const target = resolveTarget(idOrKey);
    if (!target || target.read) return;
    if (target.durable && !target.pending) {
      setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'read', id: target.id }));
      void flush();
      return;
    }
    if (target.durable && target.pending) {
      setPendingOps(markPendingRecordState(pendingOpsRef.current, target.key, 'read'));
    }
    updateLocalNotifications((prev) => markNotificationReadInList(prev, target.key));
  }, [flush, resolveTarget, setPendingOps, updateLocalNotifications]);

  const acknowledgeNotification = useCallback((idOrKey: string) => {
    const target = resolveTarget(idOrKey);
    if (!target || target.acknowledged) return;
    setAuditEvents((prev) => pushAuditEvent(prev, createAuditEvent({
      type: 'operator_action',
      notificationId: target.id,
      notificationSource: target.source,
      notificationKey: target.key,
      level: target.level,
      scope: target.scope,
      page: target.page,
      title: target.title,
      source: 'info_center.acknowledge',
      errorCode: target.errorCode,
    })));
    if (target.durable && !target.pending) {
      setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'acknowledge', id: target.id }));
      void flush();
      return;
    }
    if (target.durable && target.pending) {
      setPendingOps(markPendingRecordState(pendingOpsRef.current, target.key, 'acknowledged'));
    }
    updateLocalNotifications((prev) => acknowledgeNotificationList(prev, target.key));
  }, [flush, resolveTarget, setPendingOps, updateLocalNotifications]);

  const deleteNotification = useCallback((idOrKey: string) => {
    const target = resolveTarget(idOrKey);
    if (!target) return;
    if (target.durable && !target.pending) {
      setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'delete', id: target.id }));
      void flush();
      return;
    }
    // Запись, которую Edge еще не принял, удаляется вместе с отложенной операцией:
    // аудит не теряется, потому что этой записи в хранилище еще нет.
    setPendingOps(dropPendingRecord(pendingOpsRef.current, target.key));
    updateLocalNotifications((prev) => deleteNotificationFromList(prev, target.key));
  }, [flush, resolveTarget, setPendingOps, updateLocalNotifications]);

  const recoverNotification = useCallback((key: string) => {
    const target = resolveTarget(key);
    updateLocalNotifications((prev) => deleteNotificationFromList(prev, key));
    if (!target || !target.durable) return;
    setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'recover', key }));
    void flush();
  }, [flush, resolveTarget, setPendingOps, updateLocalNotifications]);

  const clearAcknowledged = useCallback(() => {
    updateLocalNotifications((prev) => {
      const next = prev.filter((item) => !item.acknowledged);
      return next.length === prev.length ? prev : next;
    });
    if (!transportRef.current && serverNotificationsRef.current.length === 0) return;
    setPendingOps(enqueuePendingOp(pendingOpsRef.current, { kind: 'clear_acknowledged' }));
    void flush();
  }, [flush, setPendingOps, updateLocalNotifications]);

  const registerPageHints = useCallback((scope: string, hints: PosPageHint[]) => {
    setPageHintsByScope((prev) => replacePageHintsByScope(prev, scope, hints));
  }, []);

  const setPageHints = useCallback((hints: PosPageHint[]) => {
    registerPageHints(activeScope, hints);
  }, [activeScope, registerPageHints]);

  const setActiveScope = useCallback((scope: string, page?: string) => {
    setActiveScopeState(scope);
    setCurrentPage(page);
  }, []);

  const recordAuditEvent = useCallback((event: PosAuditEventInput) => {
    setAuditEvents((prev) => pushAuditEvent(prev, createAuditEvent(event)));
  }, []);

  const pageHints = pageHintsByScope[activeScope] ?? [];
  const notifications = useMemo(
    () => mergeInfoCenterNotifications(serverNotifications, localNotifications, pendingOps),
    [localNotifications, pendingOps, serverNotifications],
  );
  const visibleNotifications = useMemo(
    () => visibleNotificationsInScope(notifications, activeScope),
    [activeScope, notifications],
  );
  const unreadCount = useMemo(() => unreadNotificationCount(notifications), [notifications]);

  const value = useMemo<InfoCenterContextType>(() => ({
    notifications: visibleNotifications,
    allNotifications: notifications,
    pageHints,
    auditEvents,
    unreadCount,
    activeScope,
    currentPage,
    pushNotification,
    markNotificationRead,
    acknowledgeNotification,
    deleteNotification,
    recoverNotification,
    clearAcknowledged,
    registerPageHints,
    setPageHints,
    setActiveScope,
    recordAuditEvent,
    setTransport,
    syncNow,
  }), [acknowledgeNotification, activeScope, auditEvents, clearAcknowledged, currentPage, deleteNotification, markNotificationRead, notifications, pageHints, pushNotification, recordAuditEvent, recoverNotification, registerPageHints, setActiveScope, setPageHints, setTransport, syncNow, unreadCount, visibleNotifications]);

  return (
    <InfoCenterContext.Provider value={value}>
      {children}
    </InfoCenterContext.Provider>
  );
};

/** Metadata для чистой фильтрации UI; raw store, pending queue и методы остаются внешними. */
export type InfoCenterAccessItem = { source: string; scope: string; page?: string; id?: string; key?: string; notificationId?: string; notificationSource?: string; notificationKey?: string };

/** Ни revoke, ни смена роли не выполняют ack/delete/recover: меняется только представление. */
export function InfoCenterAccessProvider({ canDisplay, children }: { canDisplay: (item: InfoCenterAccessItem) => boolean; children: React.ReactNode }) {
  const raw = useInfoCenter();
  const value = useMemo(() => {
    const allNotifications = raw.allNotifications.filter(canDisplay);
    const hiddenIds = new Set(raw.allNotifications.filter(item => !canDisplay(item)).flatMap(item => [item.id, item.key]));
    return { ...raw, allNotifications,
      // Bulk endpoint затронул бы скрытую историю; удаляем лишь видимые подтверждённые записи.
      clearAcknowledged: () => allNotifications.filter(item => item.acknowledged).forEach(item => raw.deleteNotification(item.id)),
      notifications: raw.notifications.filter(canDisplay),
      pageHints: raw.pageHints.filter(canDisplay),
      auditEvents: raw.auditEvents.filter(item => canDisplay(item) && !hiddenIds.has(item.notificationId || '')),
      unreadCount: unreadNotificationCount(allNotifications),
    };
  }, [raw, canDisplay]);
  return <InfoCenterContext.Provider value={value}>{children}</InfoCenterContext.Provider>;
}

export function useInfoCenter() {
  const context = useContext(InfoCenterContext);
  if (!context) throw new Error('useInfoCenter must be used inside InfoCenterProvider');
  return context;
}

// isDurableNotification решает, попадает ли уведомление в терминальный audit store:
// только фактический инцидент (kind 'incident') со стабильным кодом ошибки из error
// contract. Рабочие состояния и transient UI-подсказки остаются в памяти вкладки и не
// превращаются в историю инцидентов терминала.
export function isDurableNotification(item: Pick<PosNotification, 'kind' | 'errorCode'>): boolean {
  return item.kind === 'incident' && Boolean(item.errorCode && item.errorCode.trim());
}

export function createPosNotification(input: InfoCenterNotificationInput): PosNotification {
  const supportDetails = sanitizeSupportDetails(input.supportDetails);
  const key = input.key ?? input.id ?? stableId([input.scope, input.page ?? '', input.source, input.level, input.errorCode ?? '', input.title, input.message, supportDetails ?? '']);
  const kind = input.kind ?? 'incident';
  const createdAt = input.createdAt ?? new Date().toISOString();
  const durable = isDurableNotification({ kind, errorCode: input.errorCode });
  return {
    ...input,
    id: durable ? localNotificationID(key) : key,
    key,
    kind,
    createdAt,
    lastSeenAt: createdAt,
    read: input.read ?? input.acknowledged ?? false,
    acknowledged: input.acknowledged ?? false,
    supportDetails,
    durable,
    pending: durable ? true : undefined,
  };
}

// upsertNotification сопоставляет записи по стабильному ключу: повторный polling того же
// инцидента обновляет безопасные детали, но не отменяет действия оператора и не сдвигает
// время начала текущего occurrence.
export function upsertNotification(items: PosNotification[], next: PosNotification): PosNotification[] {
  const current = items.find((item) => item.key === next.key);
  const merged = current
    ? {
        ...next,
        id: current.id,
        createdAt: current.createdAt,
        lastSeenAt: next.lastSeenAt ?? next.createdAt,
        read: current.read,
        acknowledged: current.acknowledged,
      }
    : next;
  return [merged, ...items.filter((item) => item.key !== next.key)].slice(0, maxLocalNotifications);
}

// mergeInfoCenterNotifications строит отображаемый список: durable-записи Edge с
// наложенными отложенными операциями плюс локальные записи, которых в Edge еще нет.
export function mergeInfoCenterNotifications(
  server: PosNotification[],
  local: PosNotification[],
  pending: PendingOp[],
): PosNotification[] {
  const durable = applyPendingOpsToNotifications(server, pending);
  const durableKeys = new Set(durable.map((item) => item.key));
  const merged = [...durable, ...local.filter((item) => !durableKeys.has(item.key))];
  return merged.sort((left, right) => notificationTime(right) - notificationTime(left));
}

// applyPendingOpsToNotifications накладывает еще не подтвержденные Edge действия
// оператора, чтобы UI реагировал мгновенно и не «воскрешал» подтвержденную запись.
export function applyPendingOpsToNotifications(items: PosNotification[], pending: PendingOp[]): PosNotification[] {
  return pending.reduce<PosNotification[]>((current, op) => {
    switch (op.kind) {
      case 'record':
        // Реконструирует запись из очереди без local-эха: после reload страницы
        // in-memory local-список пуст, а localStorage хранит только pending ops.
        // Без этой ветки resolveTarget/recoverNotification никогда не находят цель
        // для еще не досланного 'record' — успешный повтор операции после reload
        // не может закрыть occurrence, и устаревший инцидент висит в InfoCenter
        // бессрочно, даже когда причина давно устранена.
        return upsertNotification(current, pendingRecordToNotification(op));
      case 'read':
        return markNotificationReadInList(current, op.id);
      case 'acknowledge':
        return acknowledgeNotificationList(current, op.id);
      case 'delete':
        return deleteNotificationFromList(current, op.id);
      case 'recover':
        return acknowledgeNotificationList(current, op.key);
      case 'clear_acknowledged':
        return current.filter((item) => !item.acknowledged);
      default:
        return current;
    }
  }, items);
}

function pendingRecordToNotification(op: Extract<PendingOp, { kind: 'record' }>): PosNotification {
  const createdAt = new Date().toISOString();
  return {
    id: localNotificationID(op.key),
    key: op.key,
    scope: op.payload.scope,
    page: op.payload.page,
    level: op.payload.level,
    kind: 'incident',
    title: op.payload.title,
    message: op.payload.message,
    createdAt,
    lastSeenAt: createdAt,
    read: op.state === 'read' || op.state === 'acknowledged',
    acknowledged: op.state === 'acknowledged',
    source: op.payload.source,
    errorCode: op.payload.errorCode,
    supportDetails: op.payload.supportDetails,
    durable: true,
    pending: true,
  };
}

// enqueuePendingOp дедуплицирует очередь: повторная доставка того же инцидента и
// повторное действие оператора по одной записи не растят очередь.
export function enqueuePendingOp(queue: PendingOp[], op: PendingOp): PendingOp[] {
  if (op.kind === 'record') {
    const existingIndex = queue.findIndex((item) => item.kind === 'record' && item.key === op.key);
    if (existingIndex >= 0) {
      const existing = queue[existingIndex] as Extract<PendingOp, { kind: 'record' }>;
      const next = [...queue];
      next[existingIndex] = { ...op, state: existing.state };
      return next;
    }
    return [...queue, op];
  }
  if (queue.some((item) => samePendingOp(item, op))) return queue;
  return [...queue, op];
}

// markPendingRecordState запоминает действие оператора над записью, которую Edge еще не
// принял: после успешной доставки occurrence сразу получит read/acknowledged, поэтому
// подтвержденный поп-ап не всплывает повторно.
export function markPendingRecordState(queue: PendingOp[], key: string, state: 'read' | 'acknowledged'): PendingOp[] {
  return queue.map((item) => (item.kind === 'record' && item.key === key ? { ...item, state } : item));
}

export function dropPendingRecord(queue: PendingOp[], key: string): PendingOp[] {
  return queue.filter((item) => !(item.kind === 'record' && item.key === key) && !(item.kind === 'recover' && item.key === key));
}

// visibleNotificationsInScope отбирает уведомления, которые POS показывает поверх
// рабочего экрана (первое из списка попадает в поп-ап). Видимость определяется
// acknowledged, а не read: подтвержденное оператором уведомление больше не всплывает,
// но остается в полном списке InfoCenter до явного удаления. Повторная доставка того
// же инцидента (в том числе после reconnect/reload) не возвращает поп-ап, потому что
// occurrence в Edge сохраняет ранее выставленный acknowledged.
export function visibleNotificationsInScope(items: PosNotification[], activeScope: string): PosNotification[] {
  return items.filter((item) => !item.acknowledged && (item.scope === activeScope || item.level === 'danger' || item.level === 'warning'));
}

export function acknowledgeNotificationList(items: PosNotification[], idOrKey: string): PosNotification[] {
  let changed = false;
  const next = items.map((item) => {
    if (!matchesNotification(item, idOrKey) || item.acknowledged) return item;
    changed = true;
    return { ...item, read: true, acknowledged: true };
  });
  return changed ? next : items;
}

export function markNotificationReadInList(items: PosNotification[], idOrKey: string): PosNotification[] {
  let changed = false;
  const next = items.map((item) => {
    if (!matchesNotification(item, idOrKey) || item.read) return item;
    changed = true;
    return { ...item, read: true };
  });
  return changed ? next : items;
}

// Возвращает исходный список, если удалять нечего: закрытие occurrence вызывается на
// каждую успешную операцию POS, и новый массив на каждый вызов провоцировал бы ререндер
// и повторный запуск effects потребителей.
export function deleteNotificationFromList(items: PosNotification[], idOrKey: string): PosNotification[] {
  const next = items.filter((item) => !matchesNotification(item, idOrKey));
  return next.length === items.length ? items : next;
}

// Рабочие состояния (kind 'business', например незакрытая кассовая смена) требуют
// действия оператора, но не должны увеличивать счетчик технических инцидентов InfoCenter.
export function unreadNotificationCount(items: PosNotification[]): number {
  return items.filter((item) => !item.read && !item.acknowledged && item.kind !== 'business').length;
}

export function replacePageHintsByScope(current: Record<string, PosPageHint[]>, scope: string, hints: PosPageHint[]) {
  return { ...current, [scope]: hints };
}

// mapDurableNotification переводит durable-запись Edge в модель отображения InfoCenter.
export function mapDurableNotification(row: BackendUINotification): PosNotification {
  return {
    id: row.id,
    key: row.notification_key,
    scope: row.scope,
    page: row.page || undefined,
    level: row.level,
    kind: row.kind,
    title: row.title,
    message: row.message,
    createdAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
    read: Boolean(row.read_at),
    acknowledged: Boolean(row.acknowledged_at),
    source: row.source,
    errorCode: row.error_code || undefined,
    supportDetails: row.support_details || undefined,
    durable: true,
    occurrenceCount: row.occurrence_count,
  };
}

// durableRecordPayload собирает безопасный payload occurrence для Edge-хранилища.
export function durableRecordPayload(item: PosNotification): UINotificationRecordPayload {
  return {
    notificationKey: item.key,
    level: item.level,
    scope: item.scope,
    page: item.page,
    source: item.source,
    errorCode: item.errorCode,
    title: item.title,
    message: item.message,
    supportDetails: item.supportDetails,
  };
}

// applyPendingOp отправляет одну отложенную операцию в Edge. Для записи, над которой
// оператор уже успел выполнить действие локально, сразу применяется read/acknowledge,
// иначе подтвержденный инцидент вернулся бы как непрочитанный.
export async function applyPendingOp(transport: InfoCenterTransport, op: PendingOp): Promise<BackendUINotification[]> {
  switch (op.kind) {
    case 'record': {
      const items = await transport.record(op.payload);
      if (!op.state) return items;
      const stored = items.find((item) => item.notification_key === op.key);
      if (!stored) return items;
      return op.state === 'acknowledged' ? transport.acknowledge(stored.id) : transport.markRead(stored.id);
    }
    case 'recover':
      return transport.recover(op.key);
    case 'read':
      return transport.markRead(op.id);
    case 'acknowledge':
      return transport.acknowledge(op.id);
    case 'delete':
      return transport.remove(op.id);
    case 'clear_acknowledged':
      return transport.clearAcknowledged();
  }
}

// isDroppablePendingOpError отличает окончательный отказ Edge (невалидная операция или
// запись, которой уже нет) от временной недоступности. Только первый случай снимает
// операцию с очереди, иначе очередь залипла бы навсегда.
export function isDroppablePendingOpError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.status === 400 || error.status === 404 || error.status === 409 || error.status === 422;
}

export function createAuditEvent(input: PosAuditEventInput): PosAuditEvent {
  const supportDetails = sanitizeSupportDetails(input.supportDetails);
  return {
    ...input,
    id: input.id ?? stableId([input.type, input.scope, input.page ?? '', input.source, input.level, input.errorCode ?? '', input.title, supportDetails ?? '']),
    createdAt: input.createdAt ?? new Date().toISOString(),
    supportDetails,
  };
}

// pushAuditEvent ведет bounded журнал текущей сессии UI. Долговременный аудит терминала
// принадлежит Edge (durable InfoCenter и структурированные логи Edge), поэтому этот
// список живет только в памяти вкладки.
export function pushAuditEvent(items: PosAuditEvent[], next: PosAuditEvent): PosAuditEvent[] {
  return [next, ...items].slice(0, maxSessionAuditEvents);
}

export function sanitizeSupportDetails(details: unknown): string | undefined {
  if (details === undefined || details === null || details === '') return undefined;
  if (typeof details === 'string') return redactSensitiveText(details).slice(0, 240);
  try {
    return redactSensitiveText(JSON.stringify(details, sensitiveReplacer)).slice(0, 240);
  } catch {
    return 'unserializable_support_details';
  }
}

function matchesNotification(item: PosNotification, idOrKey: string): boolean {
  return item.id === idOrKey || item.key === idOrKey;
}

function notificationTime(item: PosNotification): number {
  const parsed = Date.parse(item.lastSeenAt ?? item.createdAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

function localNotificationID(key: string): string {
  return `local:${key}`;
}

function samePendingOp(left: PendingOp, right: PendingOp): boolean {
  if (left.kind !== right.kind) return false;
  if (left.kind === 'clear_acknowledged' || right.kind === 'clear_acknowledged') return true;
  if ('id' in left && 'id' in right) return left.id === right.id;
  if ('key' in left && 'key' in right) return left.key === right.key;
  return false;
}

function notificationAuditEvent(item: PosNotification): PosAuditEvent {
  return createAuditEvent({
    type: 'notification',
    notificationId: item.id,
    level: item.level,
    scope: item.scope,
    page: item.page,
    title: item.title,
    source: item.source,
    errorCode: item.errorCode,
    supportDetails: item.supportDetails,
  });
}

export function logInfoCenterEvent(item: PosNotification) {
  if (typeof console === 'undefined') return;
  const safeEvent = {
    id: item.id,
    level: item.level,
    scope: item.scope,
    page: item.page,
    source: item.source,
    title: item.title,
    errorCode: item.errorCode,
    supportDetails: item.supportDetails,
  };

  if (item.level === 'danger') {
    console.error('[info-center]', safeEvent);
    return;
  }
  if (item.level === 'warning') {
    console.warn('[info-center]', safeEvent);
    return;
  }
  console.info('[info-center]', safeEvent);
}

function sensitiveReplacer(key: string, value: unknown) {
  if (/payload|receipt|qr|customer|phone|email|token|pin|secret|credential|authorization|cookie|password|passwd|api.?key|access.?key|bearer|session|raw|sql|query|stack|error|cause|request|body/i.test(key)) return '[redacted]';
  return value;
}

function redactSensitiveText(value: string): string {
  return value
    .replace(/\b\d{10,}\b/g, '[redacted-number]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\bBearer\s+[A-Z0-9._~+\/-]+=*/gi, 'Bearer [redacted]')
    .replace(/(payload|receipt|qr|customer|phone|email|token|pin|secret|credential|authorization|cookie|password|passwd|api.?key|access.?key|bearer|session|raw|sql|query|stack|error|cause|request|body)\s*[:=]\s*[^,\s}]+/gi, '$1=[redacted]')
    .replace(/\b(select|insert|update|delete)\b[^\n]*/gi, '[redacted-sql]')
    .replace(/\b(?:panic|goroutine)\b[^\n]*/gi, '[redacted-stack]');
}

function stableId(parts: string[]): string {
  const source = parts.join('|');
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = Math.imul(31, hash) + source.charCodeAt(i) | 0;
  }
  return `posn-${Math.abs(hash).toString(36)}`;
}

export function readStoredPendingOps(): PendingOp[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(pendingOpsStorageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(pendingOpsStorageKey);
      return [];
    }
    return parsed.filter(isStoredPendingOp).slice(0, maxPendingOps);
  } catch {
    window.localStorage.removeItem(pendingOpsStorageKey);
    return [];
  }
}

function writeStoredPendingOps(items: PendingOp[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(pendingOpsStorageKey, JSON.stringify(items));
  } catch {
    // Очередь досылки — удобство: quota/privacy ошибки браузера не должны ломать POS.
  }
}

function removeLegacyInfoCenterStorage() {
  if (typeof window === 'undefined') return;
  try {
    legacyStorageKeys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Недоступный localStorage не мешает работе durable InfoCenter.
  }
}

export function isStoredPendingOp(value: unknown): value is PendingOp {
  if (typeof value !== 'object' || value === null) return false;
  const op = value as { kind?: unknown; id?: unknown; key?: unknown; payload?: unknown };
  switch (op.kind) {
    case 'record':
      return typeof op.key === 'string' && typeof op.payload === 'object' && op.payload !== null;
    case 'recover':
      return typeof op.key === 'string';
    case 'read':
    case 'acknowledge':
    case 'delete':
      return typeof op.id === 'string';
    case 'clear_acknowledged':
      return true;
    default:
      return false;
  }
}
