import type { AuthSnapshot } from '../../shared/api/client';

const uuidV7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Неизменяемый вызов существующего capture API без credentials и PIN. */
export type PaymentCaptureCommand = {
  commandId: string;
  orderId: string;
  route: 'precheck' | 'counter';
  targetId: string;
  method: string;
  amount: number;
  currency: string;
  draftId: string;
};

/** Долговечная identity сохраняется и при потере тела в новой вкладке. */
export type PaymentRecovery = {
  commandId: string;
  orderId: string;
  command: PaymentCaptureCommand | null;
  canReplay: boolean;
  confirmed: boolean;
};

/** Разрешение ручного replay привязано к сессии; precheck дополнительно к проверенной projection. */
export type PaymentReplayScope = { sessionId: string; entitlements: Record<string, boolean> };

/** Базовый counter replay не зависит от лицензии; смена projection требует новой GET-сверки precheck. */
export function paymentReplayAllowed(command: PaymentCaptureCommand | null, scope: PaymentReplayScope | null, sessionId: string, entitlements: Record<string, boolean>, ready: boolean): boolean {
  if (!command || scope?.sessionId !== sessionId) return false;
  return command.route === 'counter' || ready && scope.entitlements === entitlements && entitlements['table-mode'] === true;
}

/** Recovery относится к одному оператору на одном client device, а не к auth token. */
export function paymentRecoveryStorageKey(auth: AuthSnapshot): string {
  return auth.nodeDeviceId && auth.restaurantId && auth.clientDeviceId && auth.actorEmployeeId
    ? `mh-pos.payment-recovery.${auth.nodeDeviceId}.${auth.restaurantId}.${auth.clientDeviceId}.${auth.actorEmployeeId}` : '';
}

/** GET-сверка обязательна после reload; сохранённое тело само не разрешает POST. */
export function readPaymentRecovery(key: string): PaymentRecovery | null {
  if (!key) return null;
  try {
    const candidates = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter((candidate): candidate is string => !!candidate && candidate.startsWith(`${key}.`) && uuidV7.test(candidate.slice(key.length + 1))).sort();
    let corrupt: PaymentRecovery | null = null;
    for (const recordKey of candidates) {
      const unresolved: PaymentRecovery = { commandId: recordKey.slice(key.length + 1), orderId: '', command: null, canReplay: false, confirmed: false };
      try {
        const pointer: unknown = JSON.parse(localStorage.getItem(recordKey) ?? 'null');
        if (!pointer || typeof pointer !== 'object') { corrupt ??= unresolved; continue; }
        const identity = pointer as Record<string, unknown>;
        unresolved.confirmed = identity.confirmed === true;
        if (typeof identity.commandId !== 'string' || !uuidV7.test(identity.commandId) || typeof identity.orderId !== 'string' || !identity.orderId || recordKey !== `${key}.${identity.commandId}`) { corrupt ??= unresolved; continue; }
        let command: PaymentCaptureCommand | null = null;
        try {
          const body: unknown = JSON.parse(sessionStorage.getItem(recordKey) ?? 'null');
          if (body && typeof body === 'object') {
            const value = body as Record<string, unknown>;
            if (value.commandId === identity.commandId && value.orderId === identity.orderId &&
                (value.route === 'precheck' || value.route === 'counter') &&
                typeof value.targetId === 'string' && value.targetId && typeof value.method === 'string' && value.method &&
                typeof value.amount === 'number' && Number.isSafeInteger(value.amount) && value.amount > 0 &&
                typeof value.currency === 'string' && value.currency && typeof value.draftId === 'string' &&
                (value.route !== 'counter' || value.targetId === value.orderId)) {
              command = value as PaymentCaptureCommand;
            }
          }
        } catch { /* Потеря тела не отменяет unresolved identity. */ }
        return { commandId: identity.commandId, orderId: identity.orderId, command, canReplay: false, confirmed: identity.confirmed === true };
      } catch { corrupt ??= unresolved; }
    }
    // Повреждённая запись не скрывает валидного соседа и не разрешает новый capture.
    return corrupt;
  } catch { return null; }
}

/** До POST сохраняются exact body в текущей вкладке и лишь identity на диске. */
export function storePaymentRecovery(key: string, command: PaymentCaptureCommand): void {
  if (!key) throw new Error('PAYMENT_RECOVERY_SCOPE_REQUIRED');
  const recordKey = `${key}.${command.commandId}`;
  if (localStorage.getItem(recordKey) !== null) throw new Error('PAYMENT_RECOVERY_ALREADY_PENDING');
  sessionStorage.setItem(recordKey, JSON.stringify(command));
  localStorage.setItem(recordKey, JSON.stringify({ commandId: command.commandId, orderId: command.orderId }));
}

/** Только известный исход удаляет pointer; GET 404 не доказывает rollback POST. */
export function clearPaymentRecovery(key: string, commandId: string): boolean {
  const recordKey = `${key}.${commandId}`;
  const pointer = JSON.parse(localStorage.getItem(recordKey) ?? 'null');
  if (!pointer || pointer.commandId !== commandId) return false;
  localStorage.removeItem(recordKey);
  sessionStorage.removeItem(recordKey);
  return true;
}

/** Known receipt остаётся known после reload; read failure не открывает второй POST. */
export function markPaymentRecoveryConfirmed(key: string, commandId: string): void {
  const recordKey = `${key}.${commandId}`;
  const pointer = JSON.parse(localStorage.getItem(recordKey) ?? 'null');
  if (pointer?.commandId === commandId) localStorage.setItem(recordKey, JSON.stringify({ ...pointer, confirmed: true }));
}
