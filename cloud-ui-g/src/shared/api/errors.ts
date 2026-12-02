import { z } from 'zod';
import type { ApiErrorCategory, ApiErrorOptions } from './types';

export class ApiError extends Error {
  status: number;
  code: string;
  messageKey: string;
  category: ApiErrorCategory;
  details: Record<string, string>;
  correlationId: string;
  retryable: boolean;
  retryAfterSeconds: number;

  constructor(options: ApiErrorOptions) {
    super(options.code);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.messageKey = options.messageKey;
    this.category = options.category;
    this.details = options.details ?? {};
    this.correlationId = options.correlationId ?? '';
    this.retryable = options.retryable ?? false;
    this.retryAfterSeconds = options.retryAfterSeconds ?? 0;
  }
}

const backendErrorSchema = z.object({
  error: z.union([
    z.string(),
    z.object({
      code: z.string().optional(),
      message_key: z.string().optional(),
      details: z.record(z.string(), z.string()).optional(),
      correlation_id: z.string().optional(),
    }),
  ]),
});

// Operator API возвращает безопасные поля ошибки в корне JSON, без оболочки `error`.
const directBackendErrorSchema = z.object({
  code: z.string(),
  message_key: z.string().optional(),
  details: z.record(z.string(), z.string()).optional(),
  correlation_id: z.string().optional(),
});

function codeForStatus(status: number) {
  if (status === 400 || status === 422) return 'VALIDATION_FAILED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMITED';
  return status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN_ERROR';
}

function messageKeyForStatus(status: number) {
  if (status === 400 || status === 422) return 'errors.validation';
  if (status === 404) return 'errors.notFound';
  if (status === 409) return 'errors.conflict';
  if (status === 429) return 'errors.rateLimited';
  return status >= 500 ? 'errors.server' : 'errors.unknown';
}

function categoryForStatus(status: number): ApiErrorCategory {
  if (status === 400 || status === 422) return 'validation';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'server';
  return 'unexpected';
}

export function apiErrorFromResponse(response: Response, data: unknown) {
  const parsed = backendErrorSchema.safeParse(data);
  const errorValue = parsed.success ? parsed.data.error : null;
  const direct = directBackendErrorSchema.safeParse(data);
  const structured = typeof errorValue === 'object' && errorValue !== null ? errorValue : direct.success ? direct.data : null;
  const retryAfterHeader = Number.parseInt(response.headers.get('Retry-After') ?? '', 10);

  return new ApiError({
    status: response.status,
    code: structured?.code ?? codeForStatus(response.status),
    messageKey: structured?.message_key ?? messageKeyForStatus(response.status),
    category: categoryForStatus(response.status),
    details: structured?.details,
    correlationId: structured?.correlation_id ?? response.headers.get('X-Correlation-ID') ?? response.headers.get('X-Request-ID') ?? '',
    retryable: response.status >= 500 || response.status === 429,
    retryAfterSeconds: Number.isFinite(retryAfterHeader) && retryAfterHeader > 0 ? retryAfterHeader : 0,
  });
}

export function networkApiError(error: unknown) {
  const aborted = typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError';

  return new ApiError({
    status: 0,
    code: aborted ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
    messageKey: aborted ? 'errors.network.timeout' : 'errors.network.unavailable',
    category: aborted ? 'timeout' : 'network',
    retryable: true,
  });
}

export function invalidJsonApiError(status: number, correlationId = '') {
  return new ApiError({
    status,
    code: 'INVALID_JSON',
    messageKey: 'errors.response.invalid',
    category: 'unexpected',
    correlationId,
  });
}

export function invalidResponseApiError() {
  return new ApiError({
    status: 0,
    code: 'INVALID_RESPONSE',
    messageKey: 'errors.response.invalid',
    category: 'unexpected',
  });
}

const operatorErrorKeys: Record<string, string> = {
  MENU_TAX_PROFILE_UNAVAILABLE: 'errors.menuTaxProfileUnavailable',
  TAX_PROFILE_IN_USE: 'errors.taxProfileInUse',
  SALES_POINT_FIELDS_REQUIRED: 'errors.salesPointFieldsRequired',
  SALES_POINT_TABLE_INVALID: 'errors.salesPointTableInvalid',
  SALES_POINT_EDGE_UNASSIGNED: 'errors.salesPointEdgeUnassigned',
  SALES_POINT_EDGE_IN_USE: 'errors.salesPointEdgeInUse',
  SALES_POINT_LAST_ACTIVE: 'errors.salesPointLastActive',
  SALES_POINT_OPEN_CASH_SESSION: 'errors.salesPointOpenCashSession',

  FLOOR_PLAN_SECTIONS_REQUIRED: 'errors.floorPlanSectionsRequired',
  FLOOR_PLAN_SECTION_IN_USE: 'errors.floorPlanSectionInUse',
  FLOOR_PLAN_SECTION_INVALID: 'errors.floorPlanSectionInvalid',
  SECTION_PREPARATION_PLACE_IN_USE: 'errors.sectionPreparationPlaceInUse',
  SECTION_WAREHOUSE_REQUIRED: 'errors.sectionWarehouseRequired',
  WAREHOUSE_DEFAULT_UNSET_FORBIDDEN: 'errors.warehouseDefaultUnsetForbidden',
  WAREHOUSE_FIRST_MUST_BE_DEFAULT: 'errors.warehouseFirstMustBeDefault',
  WAREHOUSE_INACTIVE_CANNOT_BE_DEFAULT: 'errors.warehouseInactiveCannotBeDefault',
  WAREHOUSE_DEFAULT_CHANGED: 'errors.warehouseDefaultChanged',
};

/** Возвращает только переведённую безопасную причину; raw Error.message не используется. */
export function safeErrorMessage(error: unknown, t: (key: string) => string, fallbackKey = 'errors.unknown'): string {
  const key = error instanceof ApiError ? operatorErrorKeys[error.code] ?? error.messageKey : fallbackKey;
  const translated = /^[a-z0-9]+(?:\.[a-z0-9_]+)+$/i.test(key) ? t(key) : key;
  return translated === key ? t(fallbackKey) : translated;
}

/** Потеря ответа не подтверждает отказ записи: перед повтором нужен просмотр списка. */
export function mutationResultUnknown(error: unknown): boolean {
  return !(error instanceof ApiError) || ['network', 'timeout'].includes(error.category) || ['INVALID_JSON', 'INVALID_RESPONSE'].includes(error.code);
}
