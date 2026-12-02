import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { pricingPolicySchema, PricingPolicy, taxProfileSchema, TaxProfile, taxRuleSchema, TaxRule, pricingAssignmentSchema, PricingAssignment, taxProfileAssignmentSchema, TaxProfileAssignment, pricingPolicyPackageSchema, PricingPolicyPackage, restaurantDeliverySettingsSchema, RestaurantDeliverySettings, DeliveryScheduleInterval, DeliveryScheduleException, deliveryCancelReasonSchema, DeliveryCancelReason } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function getRestaurantDeliverySettings(restaurantId: string): Promise<RestaurantDeliverySettings> {
  return request(`/master-data/pricing/restaurants/${encodeURIComponent(restaurantId)}/delivery-settings`, restaurantDeliverySettingsSchema);
}

// splitDiscountsProportionally не передаётся, если вызов меняет только сбор:
// backend сохраняет текущий режим переноса гостя.
export function putRestaurantDeliverySettings(restaurantId: string, enabled: boolean, policyId: string, splitDiscountsProportionally?: boolean, expectedRevision?: number): Promise<RestaurantDeliverySettings> {
  return put(`/master-data/pricing/restaurants/${encodeURIComponent(restaurantId)}/delivery-settings`, restaurantDeliverySettingsSchema, {
    delivery_fee_enabled: enabled,
    delivery_fee_policy_id: policyId,
    ...(splitDiscountsProportionally === undefined ? {} : { split_discounts_proportionally: splitDiscountsProportionally }),
    ...(expectedRevision === undefined ? {} : { expected_revision: expectedRevision }),
  });
}

// DeliveryOrderingPayload — блок ordering PUT: заменяет конфигурацию приёма
// целиком; сбор и режим скидок передаются текущими значениями настройки.
export type DeliveryOrderingPayload = {
  delivery_auto_accept_enabled: boolean;
  ordering_enabled: boolean;
  ordering_paused: boolean;
  fulfillment_modes: Array<'delivery' | 'pickup'>;
  pickup_preparation_minutes: number | null;
  schedule: { intervals: DeliveryScheduleInterval[]; date_exceptions: DeliveryScheduleException[] };
} & DeliveryAlertPayload;

// DeliveryAlertPayload — пороги подсветки очереди и пределы ручной перегрузки (минуты, null — выключено).
export type DeliveryAlertPayload = {
  alert_intake_wait_warn_minutes: number | null;
  alert_release_late_minutes: number | null;
  alert_prepare_warn_minutes: number | null;
  alert_courier_wait_warn_minutes: number | null;
  alert_pickup_wait_warn_minutes: number | null;
  alert_handover_overdue_grace_minutes: number | null;
  prep_override_max_extra_minutes: number | null;
  prep_override_max_duration_minutes: number | null;
};

export function putRestaurantDeliveryOrdering(restaurantId: string, settings: RestaurantDeliverySettings, ordering: DeliveryOrderingPayload): Promise<RestaurantDeliverySettings> {
  return put(`/master-data/pricing/restaurants/${encodeURIComponent(restaurantId)}/delivery-settings`, restaurantDeliverySettingsSchema, {
    delivery_fee_enabled: settings.delivery_fee_enabled,
    delivery_fee_policy_id: settings.delivery_fee_policy_id,
    expected_revision: settings.revision,
    ordering,
  });
}

export function listPricingPolicies(restaurantId: string): Promise<PricingPolicy[]> {
  return request(`/master-data/pricing/policies?${query(restaurantId)}`, z.array(pricingPolicySchema));
}

export function createPricingPolicy(payload: Payload): Promise<PricingPolicy> {
  return post('/master-data/pricing/policies', pricingPolicySchema, payload);
}

export function updatePricingPolicy(id: string, payload: Payload): Promise<PricingPolicy> {
  return patch(`/master-data/pricing/policies/${encodeURIComponent(id)}`, pricingPolicySchema, payload);
}

export function listPricingAssignments(restaurantId: string): Promise<PricingAssignment[]> {
  return request(`/master-data/pricing/policy-assignments?${query(restaurantId)}`, z.array(pricingAssignmentSchema));
}

export function assignPricingPolicy(payload: Payload): Promise<PricingAssignment> {
  return post('/master-data/pricing/policy-assignments', pricingAssignmentSchema, payload);
}

export function updatePricingAssignment(id: string, payload: Payload): Promise<PricingAssignment> {
  return patch(`/master-data/pricing/policy-assignments/${encodeURIComponent(id)}`, pricingAssignmentSchema, payload);
}

export function listTaxProfiles(): Promise<TaxProfile[]> {
  return request('/master-data/pricing/tax-profiles', z.array(taxProfileSchema));
}

export function createTaxProfile(payload: Payload): Promise<TaxProfile> {
  return post('/master-data/pricing/tax-profiles', taxProfileSchema, payload);
}

export function updateTaxProfile(id: string, payload: Payload): Promise<TaxProfile> {
  return patch(`/master-data/pricing/tax-profiles/${encodeURIComponent(id)}`, taxProfileSchema, payload);
}

export function listTaxRules(taxProfileId = ''): Promise<TaxRule[]> {
  const suffix = taxProfileId ? `?tax_profile_id=${encodeURIComponent(taxProfileId)}` : '';
  return request(`/master-data/pricing/tax-rules${suffix}`, z.array(taxRuleSchema));
}

export function createTaxRule(payload: Payload): Promise<TaxRule> {
  return post('/master-data/pricing/tax-rules', taxRuleSchema, payload);
}

export function updateTaxRule(id: string, payload: Payload): Promise<TaxRule> {
  return patch(`/master-data/pricing/tax-rules/${encodeURIComponent(id)}`, taxRuleSchema, payload);
}

export function listTaxProfileAssignments(restaurantId: string): Promise<TaxProfileAssignment[]> {
  return request(`/master-data/pricing/tax-profile-assignments?${query(restaurantId)}`, z.array(taxProfileAssignmentSchema));
}

export function assignTaxProfile(payload: Payload): Promise<TaxProfileAssignment> {
  return post('/master-data/pricing/tax-profile-assignments', taxProfileAssignmentSchema, payload);
}

export function updateTaxProfileAssignment(id: string, payload: Payload): Promise<TaxProfileAssignment> {
  return patch(`/master-data/pricing/tax-profile-assignments/${encodeURIComponent(id)}`, taxProfileAssignmentSchema, payload);
}

export function getPricingPolicyPackage(nodeDeviceId: string): Promise<PricingPolicyPackage | null> {
  return requestOptional(
    `/provisioning/master-data/pricing_policy?node_device_id=${encodeURIComponent(nodeDeviceId)}`,
    pricingPolicyPackageSchema,
  );
}

export function putPricingPolicyPackage(payload: Payload): Promise<PricingPolicyPackage> {
  return put('/provisioning/master-data/pricing_policy', pricingPolicyPackageSchema, payload);
}

export type DeliveryCancelReasonPayload = {
  name_ru: string;
  name_en: string;
  name_id: string;
  stock_disposition: DeliveryCancelReason['stock_disposition'];
  requires_comment: boolean;
  sort_order: number;
};

export function listDeliveryCancelReasons(): Promise<DeliveryCancelReason[]> {
  return request('/master-data/pricing/delivery-cancel-reasons', z.array(deliveryCancelReasonSchema));
}

export function createDeliveryCancelReason(payload: DeliveryCancelReasonPayload & { code: string }): Promise<DeliveryCancelReason> {
  return post('/master-data/pricing/delivery-cancel-reasons', deliveryCancelReasonSchema, payload);
}

// Код неизменяем, поэтому в PATCH не передаётся; active переключает выведение из обращения.
export function updateDeliveryCancelReason(id: string, payload: Partial<DeliveryCancelReasonPayload> & { active?: boolean }): Promise<DeliveryCancelReason> {
  return patch(`/master-data/pricing/delivery-cancel-reasons/${encodeURIComponent(id)}`, deliveryCancelReasonSchema, payload);
}
