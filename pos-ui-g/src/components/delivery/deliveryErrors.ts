import { ApiError } from '../../shared/api/client';

// Коды предметных отказов Edge backend (pos-backend/internal/platform/http/respond.go).
// UI не интерпретирует состояние заказа: он лишь подбирает безопасный ключ
// сообщения по стабильному коду и не показывает текст исключения.
const codeMessageKeys: Record<string, string> = {
  DELIVERY_ORDERING_UNAVAILABLE: 'delivery.errors.orderingUnavailable',
  DELIVERY_READY_AT_EXPIRED: 'delivery.errors.readyAtExpired',
  DELIVERY_NUMBER_BLOCK_EXHAUSTED: 'delivery.errors.numberBlockExhausted',
  DELIVERY_PRICE_CHANGED: 'delivery.errors.priceChanged',
  DELIVERY_PRICE_APPROVAL_REQUIRED: 'delivery.errors.priceApprovalRequired',
  DELIVERY_INTAKE_EXPIRED: 'delivery.errors.intakeExpired',
  LICENSE_ENTITLEMENT_REQUIRED: 'delivery.errors.licenseRequired',
  LICENSE_AUTHORITY_UNAVAILABLE: 'delivery.errors.licenseUnavailable',
  VERSION_CONFLICT: 'delivery.errors.versionConflict',
  PERMISSION_DENIED: 'delivery.denied',
};

// Отказы, после которых заказ гарантированно не создан: проверка приёма,
// расписания, номера и прав выполняется до записи. Только они снимают
// блокировку «исход неизвестен» у первой попытки создания.
const definitiveRejectionCodes = new Set([
  'DELIVERY_ORDERING_UNAVAILABLE',
  'DELIVERY_READY_AT_EXPIRED',
  'DELIVERY_NUMBER_BLOCK_EXHAUSTED',
  'LICENSE_ENTITLEMENT_REQUIRED',
  'PERMISSION_DENIED',
]);

/** deliveryErrorKey возвращает i18n-ключ безопасного сообщения для ошибки раздела доставки. */
export function deliveryErrorKey(error: unknown): string {
  if (!(error instanceof ApiError)) return 'delivery.error';
  if (error.status === 0) return 'delivery.offline';
  const byCode = codeMessageKeys[error.code];
  if (byCode) return byCode;
  if (error.status === 403) return 'delivery.denied';
  if (error.status === 409) return 'delivery.stale';
  return 'delivery.error';
}

/** isDefinitiveRejection сообщает, что backend отклонил команду до любого эффекта. */
export function isDefinitiveRejection(error: unknown): boolean {
  return error instanceof ApiError && error.status !== 0 && definitiveRejectionCodes.has(error.code);
}
