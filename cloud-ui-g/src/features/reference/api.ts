import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { currencySchema, Currency, measurementUnitSchema, MeasurementUnit, numeratorConfigSchema, NumeratorConfig, numberPreviewSchema, NumberPreview, NumberPreviewRequest } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

const numeratorCodeSchema = z.object({ code: z.string() });

export function listCurrencies(active?: boolean): Promise<Currency[]> {
  return request(`/currencies${active === undefined ? '' : `?active=${String(active)}`}`, z.array(currencySchema));
}

export function listMeasurementUnits(active?: boolean): Promise<MeasurementUnit[]> {
  return request(`/measurement-units${active === undefined ? '' : `?active=${String(active)}`}`, z.array(measurementUnitSchema));
}

export function createMeasurementUnit(payload: Payload): Promise<MeasurementUnit> {
  return post('/measurement-units', measurementUnitSchema, payload);
}

export function listNumeratorConfigs(): Promise<NumeratorConfig[]> {
  return request('/numerators/config', z.array(numeratorConfigSchema));
}

export function createNumeratorConfig(payload: Payload): Promise<NumeratorConfig> {
  return post('/numerators/config', numeratorConfigSchema, payload);
}

export function updateNumeratorConfig(id: string, payload: Payload): Promise<NumeratorConfig> {
  return patch(`/numerators/config/${encodeURIComponent(id)}`, numeratorConfigSchema, payload);
}

// previewNumerator показывает пример номера по шаблону формы тем же форматтером, что и Edge;
// счётчик не расходуется.
export function previewNumerator(payload: NumberPreviewRequest): Promise<NumberPreview> {
  return post('/numerators/preview', numberPreviewSchema, payload);
}

// issueNumerator выдает следующий номер для target_type: каждый вызов
// необратимо консумирует значение счетчика (см. cloud-backend numerator_service.go).
export async function issueNumerator(targetType: string, restaurantId: string): Promise<string> {
  const result = await post(`/numerators/${encodeURIComponent(targetType)}/next?${query(restaurantId)}`, numeratorCodeSchema, {});
  return result.code;
}

export function createCurrency(payload: Payload): Promise<Currency> {
  return post('/currencies', currencySchema, payload);
}

export function updateCurrency(alphaCode: string, payload: Payload): Promise<Currency> {
  return patch(`/currencies/${encodeURIComponent(alphaCode)}`, currencySchema, payload);
}

export function deactivateCurrency(alphaCode: string): Promise<Currency> {
  return request(`/currencies/${encodeURIComponent(alphaCode)}`, currencySchema, { method: 'DELETE' });
}
