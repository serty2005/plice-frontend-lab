import { z } from 'zod';

/** Общие transport-типы, которыми пользуется shared UI без зависимости от feature-модулей. */
export type CloudIdentity = {
  employee_id: string;
  name: string;
  login: string;
  role_id: string;
  role_name: string;
  restaurant_ids: string[];
  all_restaurants: boolean;
  organization_manage: boolean;
  organization_integrations: boolean;
  must_change_password: boolean;
  is_system_account: boolean;
  edge_devices_manage: boolean;
  employee_passwords_manage: boolean;
  employees_restore: boolean;
  legal_entities_view?: boolean;
  legal_entities_manage?: boolean;
  finance_delete?: boolean;
  finance_view?: boolean;
  finance_manage?: boolean;
  finance_capture?: boolean;
  finance_approve?: boolean;
  finance_post?: boolean;
  finance_pay?: boolean;
  finance_reverse?: boolean;
  inventory_view: boolean;
  inventory_capture: boolean;
  inventory_approve: boolean;
  inventory_post: boolean;
  inventory_unpost: boolean;
  inventory_delete: boolean;
  inventory_warehouses_manage: boolean;
  recipe_view: boolean;
  recipe_edit: boolean;
  recipe_submit: boolean;
  recipe_review: boolean;
  sync_gap_view: boolean;
  sync_gap_diagnose: boolean;
  sync_gap_resolve: boolean;
};

/** Каноническая единица измерения, применяемая shared UI-конвертацией. */
export type MeasurementUnit = {
  code: string;
  dimension: string;
  canonical_unit_code: string;
  is_multiple: boolean;
  precision_digits: number;
  display_name: string;
  active: boolean;
  is_system: boolean;
  version: number;
  created_at: string;
  updated_at: string;
};

export type ApiErrorCategory =
  | 'validation'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'server'
  | 'network'
  | 'timeout'
  | 'unexpected';

export type ApiErrorOptions = {
  status: number;
  code: string;
  messageKey: string;
  category: ApiErrorCategory;
  details?: Record<string, string>;
  correlationId?: string;
  retryable?: boolean;
  retryAfterSeconds?: number;
};

export type EndpointMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** Общее значение жизненного цикла, используемое feature-схемами. */
export const lifecycleStatusSchema = z.enum(['draft', 'published', 'archived']);
