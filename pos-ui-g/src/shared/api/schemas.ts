import { z } from 'zod';

export const entitlementSnapshotSchema = z.object({
  tenant_id: z.string(),
  server_id: z.string(),
  version: z.number(),
  status: z.enum(['active', 'revoked']),
  entitlements: z.record(z.string(), z.boolean()),
  issued_at: z.string(),
  expires_at: z.string(),
});

// Локальный gate Edge уже разрешил зависимости и вычислил срок действия.
export const capabilityProjectionSchema = z.object({
  scope: z.object({ tenant_id: z.string().trim().min(1), server_id: z.string().trim().min(1) }),
  generation: z.string().trim().min(1),
  server_now: z.iso.datetime({ offset: true }),
  valid_until: z.iso.datetime({ offset: true }),
  allowed: z.array(z.string().min(1)),
});

const optionalNullableString = z.string().nullable().optional();

export const edgeNodeIdentitySchema = z.object({
  id: z.string(),
  node_device_id: z.string(),
  restaurant_id: z.string(),
  status: z.literal('paired'),
  paired_at: z.string(),
});

// `GET /system/pairing-status` (device.PairingStatus на backend) не отдает `ready` —
// это поле относится только к provisioningStatusSchema/PairingScreen (onboarding
// polling). Здесь оно исторически было обязательным, из-за чего каждый ответ backend
// проваливал Zod-валидацию как INVALID_RESPONSE и POSFeatureProviders.refreshIdentity (вызывается
// при каждом монтировании приложения) заводил в InfoCenter несуществующий инцидент
// "Не удалось получить pairing status" на пустом месте.
export const pairingStatusSchema = z.object({
  paired: z.boolean(),
  ready: z.boolean().optional(),
  identity: edgeNodeIdentitySchema.optional(),
  node_device_id: z.string().optional(),
  restaurant_id: z.string().optional(),
});

// Pre-auth readiness Edge для стартовых экранов (pairing/PIN): готовность
// точки продаж и сотрудников плюс версии Edge/Cloud. Отдается без сессии.
export const startupStatusSchema = z.object({
 bootstrap_ready: z.boolean(),
  paired: z.boolean(),
  node_device_id: z.string().optional(),
  restaurant_id: z.string().optional(),
  edge_version: z.string().optional(),
  cloud_version: z.string().optional(),
  sales_point_ready: z.boolean(),
  employees_ready: z.boolean(),
  // session_epoch — non-secret id текущего процесса Edge backend (TST-09). Меняется
  // при каждом рестарте Edge; UI сравнивает его с сохраненным значением, чтобы
  // очистить сохраненный session_id до попытки восстановить protected route.
  session_epoch: z.string().optional(),
  // cloud_origin — нормализованный scheme+host Cloud, к которому реально привязан
  // Edge (TST-07). Пустая строка/undefined, пока Edge не спарен. Показывается в
  // Settings diagnostics; не содержит path/query/pairing code/token.
  cloud_origin: z.string().optional(),
});

export const mobileAccessEndpointStatusSchema = z.enum([
  'planned',
  'provisioning',
  'ready',
  'unavailable',
  'stale',
]);

export const cloudRelayStatusSchema = mobileAccessEndpointStatusSchema;

const mobileAccessURLSchema = z.union([z.string().url(), z.literal('')]);
const mobileAccessEndpointFields = {
  id: z.string().min(1),
  status: mobileAccessEndpointStatusSchema,
  display_label: z.string(),
  base_url: mobileAccessURLSchema,
  checker_url: mobileAccessURLSchema,
  source: z.enum(['auto_detected', 'deployment_override', 'cloud_contract']),
  reason_code: z.string().optional().default(''),
};

export const mobileAccessEndpointSchema = z.discriminatedUnion('kind', [
  z.object({
    ...mobileAccessEndpointFields,
    kind: z.literal('lan'),
    interface_id: z.string(),
    interface_name: z.string(),
    interface_index: z.number().int().nonnegative(),
    ip: z.string(),
    prefix_length: z.number().int().min(0).max(32),
    cidr: z.string(),
    subnet: z.string(),
  }),
  z.object({
    ...mobileAccessEndpointFields,
    kind: z.literal('cloud_relay'),
    relay_health: z.enum(['not_configured', 'connecting', 'healthy', 'offline', 'stale']),
    relay_observed_at: z.string().optional().default(''),
    relay_stale_after: z.string().optional().default(''),
  }),
]);

export const mobileAccessConfigSchema = z.object({
  status: z.enum(['ready', 'ambiguous', 'unavailable']),
  recommended_endpoint_id: z.string().nullable(),
  observed_at: z.string(),
  stale_after: z.string(),
  source: z.enum(['auto_detected', 'deployment_override', 'cloud_contract']),
  reason_code: z.string(),
  endpoints: z.array(mobileAccessEndpointSchema),
  cloud_relay_status: cloudRelayStatusSchema,
});

export const provisioningStatusSchema = z.object({
  node_device_id: z.string(),
  cloud_url: z.string().optional(),
  license_url: z.string().optional(),
  restaurant_id: z.string().optional(),
  status: z.enum(['not_configured', 'pending_admin_approval', 'assigned_downloading_snapshot', 'paired', 'error']),
  paired: z.boolean(),
  // Backend выставляет ready только после Cloud-confirmed verification всех
  // обязательных snapshot streams. Paired/applied не эквивалентны ready.
  ready: z.boolean(),
  last_error: z.string().optional(),
  display_name: z.string().optional(),
  display_name_version: z.number().int().optional(),
  lifecycle_state: z.string().optional(),
});

export const authSessionSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  node_device_id: z.string(),
  client_device_id: z.string(),
  employee_id: z.string(),
  status: z.enum(['active', 'revoked']),
  started_at: z.string(),
  last_seen_at: z.string(),
  revoked_at: z.string().optional(),
});

export const actorContextSchema = z.object({
  employee_id: z.string(),
  restaurant_id: z.string(),
  role_id: z.string(),
  name: z.string(),
  permissions: z.array(z.string()),
});

export const pinLoginResultSchema = z.object({
  session: authSessionSchema,
  actor: actorContextSchema,
  permissions: z.array(z.string()),
});

export const floorPlanSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  active: z.boolean(),
});

const floorPercentageSchema = z.string().regex(/^\d+(\.\d+)?$/).refine(value => Number(value) <= 100);

// Геометрия Cloud-owned: отсутствие layout означает, что стол виден только списком.
export const tableLayoutSchema = z.object({
  x_percent: floorPercentageSchema, y_percent: floorPercentageSchema,
  width_percent: floorPercentageSchema.refine(value => Number(value) > 0), height_percent: floorPercentageSchema.refine(value => Number(value) > 0),
  shape: z.enum(['rectangle', 'circle']),
  rotation_degrees: z.number().int().min(0).max(359),
});

export const floorSectionSchema = z.object({
  id: z.string(), restaurant_id: z.string(), name: z.string(),
  mode: z.literal('hall_section'), floor_plan_id: z.string().optional().default(''),
  is_default: z.boolean(), is_active: z.boolean(), version: z.number().int(),
});

export const tableSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  floor_plan_id: z.string().optional().default(''),
  section_id: z.string(),
  is_default: z.boolean(),
  layout: tableLayoutSchema.nullable(),
  name: z.string(),
  seats: z.number(),
  active: z.boolean(),
});

export const shiftSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  opened_by_employee_id: z.string(),
  closed_by_employee_id: optionalNullableString,
  status: z.enum(['open', 'closed']),
  opened_at: z.string(),
  closed_at: optionalNullableString,
  opening_cash_amount: z.number().optional().default(0),
  closing_cash_amount: z.number().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const cashSessionSchema = z.object({
  id: z.string(),
  edge_cash_session_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  sales_point_id: z.string().optional().default(''),
  shift_id: z.string(),
  opened_by_employee_id: z.string(),
  closed_by_employee_id: optionalNullableString,
  status: z.enum(['open', 'closed']),
  opening_cash_amount: z.number(),
  closing_cash_amount: z.number().nullable().optional(),
  opened_at: z.string(),
  closed_at: optionalNullableString,
  reversed_from_order_id: optionalNullableString,
  reversal_operation_id: optionalNullableString,
  created_at: z.string(),
  updated_at: z.string(),
});

// cashSessionOpeningPreviewSchema — read-only проекция opening balance, который backend
// реально подставит в OpenCashSession (OPEN-A): UI не пересчитывает эту сумму сам.
export const cashSessionOpeningPreviewSchema = z.object({
  opening_cash_amount: z.number(),
  carried_over: z.boolean(),
});

export const cashDrawerEventSchema = z.object({
  id: z.string(),
  edge_cash_drawer_event_id: z.string(),
  cash_session_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  shift_id: z.string(),
  created_by_employee_id: z.string(),
  event_type: z.enum(['cash_in', 'cash_out', 'no_sale', 'cash_count']),
  amount: z.number(),
  reason: optionalNullableString,
  note: optionalNullableString,
  occurred_at: z.string(),
  created_at: z.string(),
});

// uiNotificationSchema — durable запись InfoCenter терминала (TST-06). Authoritative
// состояние живет в Edge SQLite: read_at/acknowledged_at/recovered_at/deleted_at и
// occurrence_count принадлежат backend, UI выводит из них свое отображение.
export const uiNotificationSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  node_device_id: z.string(),
  notification_key: z.string(),
  kind: z.literal('incident'),
  level: z.enum(['info', 'success', 'warning', 'danger']),
  scope: z.string(),
  page: z.string().optional().default(''),
  source: z.string(),
  error_code: z.string().optional().default(''),
  title: z.string(),
  message: z.string(),
  support_details: z.string().optional().default(''),
  occurrence_count: z.number(),
  first_seen_at: z.string(),
  last_seen_at: z.string(),
  read_at: optionalNullableString,
  acknowledged_at: optionalNullableString,
  recovered_at: optionalNullableString,
  deleted_at: optionalNullableString,
  created_at: z.string(),
  updated_at: z.string(),
});

export const paymentMethodRefSchema = z.object({
  code: z.string(),
  name: z.string(),
  kind: z.enum(['cash', 'card', 'other']),
  enabled: z.boolean(),
  requires_provider: z.boolean(),
  affects_cash_drawer: z.boolean(),
  sort_order: z.number().optional().default(0),
}).passthrough();

export const cashSessionPaymentMethodSummarySchema = z.object({
  method: z.string(),
  method_name: z.string().optional(),
  affects_cash_drawer: z.boolean().optional(),
  captured_amount: z.number(),
  refund_amount: z.number(),
  cancellation_amount: z.number(),
  net_amount: z.number(),
});

export const effectiveCurrencyProfileSchema = z.object({
  currency_code: z.string(),
  symbol: z.string(),
  minor_unit_digits: z.number(),
  locale: z.string(),
  display_name: z.string(),
});

export const cashSessionWaiterSummarySchema = z.object({
  order_shift_id: z.string(),
  opened_by_employee_id: z.string(),
  employee_name: z.string(),
  order_count: z.number(),
  check_count: z.number(),
  gross_amount: z.number(),
  refund_amount: z.number(),
  net_amount: z.number(),
});

export const cashSessionDrawerEventTypeSummarySchema = z.object({
  event_type: z.enum(['cash_in', 'cash_out', 'no_sale', 'cash_count']),
  amount: z.number(),
  event_count: z.number(),
});

export const cashSessionCloseSummarySchema = z.object({
  cash_session_id: z.string(),
  status: z.enum(['open', 'closed']),
  restaurant_id: z.string(),
  device_id: z.string(),
  sales_point_id: z.string(),
  sales_point_name: z.string(),
  sales_point_label: z.string(),
  cashier_shift_id: z.string(),
  business_date_local: z.string(),
  opened_at: z.string(),
  closed_at: optionalNullableString,
  opening_cash_amount: z.number(),
  actual_closing_cash_amount: z.number().nullable().optional(),
  expected_cash_amount: z.number(),
  expected_cash_before_withdrawal: z.number().nullable().optional(),
  withdrawal_mode: z.enum(['full', 'partial']).nullable().optional(),
  withdrawal_amount: z.number().nullable().optional(),
  expected_cash_after_withdrawal: z.number().nullable().optional(),
  variance_amount: z.number().nullable().optional(),
  gross_amount: z.number(),
  refund_amount: z.number(),
  cancellation_amount: z.number(),
  net_amount: z.number(),
  check_count: z.number(),
  refunded_check_count: z.number(),
  cancelled_operation_count: z.number(),
  cash_drawer_in_amount: z.number(),
  cash_drawer_out_amount: z.number(),
  cash_drawer_event_count: z.number(),
  cash_drawer_breakdown: z.array(cashSessionDrawerEventTypeSummarySchema),
  payment_methods: z.array(cashSessionPaymentMethodSummarySchema),
  waiters: z.array(cashSessionWaiterSummarySchema),
  report_verification_state: z.string(),
  generated_report_ids: z.array(z.string()),
  incomplete: z.boolean(),
  freshness_marker: z.string(),
  generated_at: z.string(),
});

const menuSalePropertiesSchema = z.object({
  version: z.literal(1),
  unit_code: z.string().min(1),
  item_type: z.enum(['dish', 'good', 'semi_finished', 'service']),
  financial_line_kind: z.literal('item'),
  single_unit_per_line: z.boolean(),
  qr_confirmation_enabled: z.boolean(),
  validity_mode: z.enum(['cash_session', 'business_date', 'absolute_date']).optional(),
  // Строка сохраняет наносекунды; Date/округление не являются readback facts.
  validity_expires_at: z.string().optional(),
}).strict();

export const menuItemSchema = z.object({
  id: z.string(),
  catalog_item_id: z.string().min(1).nullable(),
  sale_properties: menuSalePropertiesSchema.optional(),
  source_connection_id: z.string().optional(),
  quarantined: z.boolean().optional(),
  item_type: z.enum(['dish', 'good', 'semi_finished', 'service']).optional().default('dish'),
  folder_id: z.string().optional().default(''),
  name: z.string(),
  price: z.number(),
  currency: z.string(),
  single_unit_per_line: z.boolean().optional().default(false),
  modifier_groups: z.array(z.object({
    id: z.string(),
    restaurant_id: z.string(),
    name: z.string(),
    required: z.boolean(),
    min_count: z.number(),
    max_count: z.number(),
    active: z.boolean(),
    options: z.array(z.object({
      id: z.string(),
      restaurant_id: z.string(),
      modifier_group_id: z.string(),
      name: z.string(),
      price_minor: z.number(),
      active: z.boolean(),
    })).optional().default([]),
  })).optional().default([]),
  stop_list_active: z.boolean().optional(),
  stop_list_blocked: z.boolean().optional(),
  stop_list_available_quantity: z.number().optional(),
  active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
}).refine((item) => item.catalog_item_id !== null || item.sale_properties !== undefined, { path: ['sale_properties'] });

export const orderLineModifierSchema = z.object({
  id: z.string(),
  order_line_id: z.string(),
  modifier_group_id: z.string(),
  modifier_option_id: z.string(),
  name: z.string(),
  quantity: z.number(),
  unit_price: z.number(),
  total_price: z.number(),
});

export const orderLineSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  menu_item_id: z.string(),
  catalog_item_id: z.string().min(1).refine(value => value === value.trim()).nullable(),
  unit_code: z.string().min(1).optional(),
  sale_properties: menuSalePropertiesSchema.optional(),
  name: z.string(),
  quantity: z.number(),
  unit_price: z.number(),
  total_price: z.number(),
  currency_code: z.string(),
  tax_profile_id: optionalNullableString,
  problem_code: z.enum(['excluded_item']).optional(),
  course: optionalNullableString,
  comment: optionalNullableString,
  modifiers: z.array(orderLineModifierSchema).optional().default([]),
  status: z.enum(['active', 'cancelled', 'voided']),
  created_at: z.string(),
  updated_at: z.string(),
  order_guest_id: z.string().optional(),
}).refine(line => line.catalog_item_id !== null || Boolean(line.sale_properties && line.unit_code === line.sale_properties.unit_code), { path: ['sale_properties'] });

export const orderGuestSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  sequence_no: z.number(),
  guest_profile_id: optionalNullableString,
  display_label: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const guestProfileSchema = z.object({
	 id: z.string(),
	 revision: z.number(),
	 display_name: optionalNullableString,
	 contacts: z.array(z.object({ kind: z.string(), value: z.string(), verified: z.boolean() })),
	 addresses: z.array(z.object({ address_line: z.string(), details: z.string().optional(), comment: z.string().optional() })),
	 pending_sync: z.boolean().optional(),
});

export const guestSearchPageSchema = z.object({
	items: z.array(guestProfileSchema),
	next_after: z.string().optional(),
});

export const guestVisitPageSchema = z.object({
	items: z.array(z.object({
		visit_id: z.string(),
		restaurant_id: z.string(),
		last_at: z.string(),
		check_count: z.number(),
	})),
	next_offset: z.number().optional(),
});

export const guestTransferTotalsSchema = z.object({
  subtotal_minor: z.number(),
  discount_total_minor: z.number(),
  surcharge_total_minor: z.number(),
  tax_total_minor: z.number(),
  grand_total_minor: z.number(),
});

export const guestTransferPreviewSchema = z.object({
  source_order_id: z.string(),
  guest_id: z.string(),
  source_version: z.number(),
  line_ids: z.array(z.string()),
  split_mode: z.enum(['proportional', 'source_keeps_order_discounts']),
  settings_revision: z.number(),
  calculator_version: z.string(),
  allocation_version: z.string(),
  currency_code: z.string(),
  before: guestTransferTotalsSchema,
  source_after: guestTransferTotalsSchema,
  child_after: guestTransferTotalsSchema,
  tax_delta_minor: z.number(),
  source_will_close: z.boolean(),
  preview_hash: z.string(),
});

export const kitchenTicketStatusSchema = z.enum(['new', 'accepted', 'in_progress', 'hold', 'ready', 'served', 'recall', 'cancelled']);
export const kitchenOrderStatusSchema = z.enum(['queued', 'accepted', 'in_progress', 'partially_ready', 'ready', 'partially_served', 'served', 'cancelled', 'mixed']);

export const kitchenTicketSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  order_line_id: z.string(),
  table_name: z.string(),
  name: z.string(),
  quantity: z.number(),
  unit_code: z.string(),
  station_routing_key: z.string().optional().default(''),
  course: optionalNullableString,
  comment: optionalNullableString,
  status: kitchenTicketStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
}).passthrough();

export const kitchenOrderQueueItemSchema = z.object({
  order_id: z.string(),
  edge_order_id: z.string().optional().default(''),
  table_name: z.string().optional().default(''),
  kitchen_order_status: kitchenOrderStatusSchema,
  created_at: z.string(),
  last_status_changed_at: z.string().optional().default(''),
  elapsed_seconds: z.number().optional().default(0),
  tickets: z.array(kitchenTicketSchema).optional().default([]),
}).passthrough();

export const kitchenOrderQueueResponseSchema = z.object({
  orders: z.array(kitchenOrderQueueItemSchema),
  limit: z.number().optional().default(50),
  offset: z.number().optional().default(0),
}).passthrough();

export const catalogItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string().optional(),
  kind: z.string().optional(),
  item_type: z.string().optional(),
  sku: z.string().optional(),
  base_unit: z.string().optional(),
  kitchen_type: z.string().optional(),
  accounting_category: z.string().optional(),
  qr_confirmation_enabled: z.boolean().optional().default(false),
  single_unit_per_line: z.boolean().optional().default(false),
  validity_mode: z.string().optional(),
  validity_expires_at: z.string().optional(),
  active: z.boolean().optional(),
}).passthrough();

export const catalogFolderSchema = z.object({
  id: z.string(),
  parent_id: z.string().optional(),
  name: z.string(),
  sort_order: z.number().optional().default(0),
  active: z.boolean().optional().default(true),
}).passthrough();

export const kitchenProposalSchema = z.object({
  id: z.string(),
  kind: z.string(),
  status: z.string(),
  action: z.string().optional().default(''),
  owner_catalog_item_id: z.string().optional().default(''),
  owner_catalog_suggestion_id: z.string().optional().default(''),
  recipe_version_id: z.string().optional().default(''),
  outbox_event_type: z.string().optional().default(''),
  payload: z.unknown().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
}).passthrough();

export const kitchenRecipeIngredientSchema = z.object({
  line_id: z.string().optional(),
  catalog_item_id: z.string().optional(),
  catalog_item_name: z.string().optional(),
  ingredient_name: z.string().optional(),
  quantity: z.string().optional(),
  unit_code: z.string().optional(),
  loss_percent: z.string().optional(),
  cloud_version: z.number().optional(),
  cloud_updated_at: z.string().optional(),
}).passthrough();

export const kitchenRecipeSchema = z.object({
  catalog_item_id: z.string().optional(),
  catalog_item: catalogItemSchema.optional(),
  recipe_version_id: z.string().optional(),
  recipe_version: z.object({
    id: z.string().optional(),
    dish_catalog_item_id: z.string().optional(),
    yield_qty: z.number().optional(),
    yield_unit: z.string().optional(),
    active: z.boolean().optional(),
    cloud_version: z.number().optional(),
    cloud_updated_at: z.string().optional(),
  }).passthrough().optional(),
  ingredients: z.array(kitchenRecipeIngredientSchema).optional().default([]),
  lines: z.array(kitchenRecipeIngredientSchema).optional().default([]),
  proposals: z.array(kitchenProposalSchema).optional().default([]),
}).passthrough();

export const kitchenStopListStateSchema = z.object({
  id: z.string(),
  catalog_item_id: z.string(),
  available_quantity: z.number().optional(),
  source: z.string().optional().default(''),
  reason: optionalNullableString,
  active: z.boolean(),
  updated_at: z.string(),
  sync_state: z.enum(['pending', 'acknowledged', 'problem', 'cloud_authority', 'unknown']).optional().default('unknown'),
  outbox_command_id: z.string().optional().default(''),
  outbox_status: z.enum(['pending', 'processing', 'sent', 'failed', 'suspended']).optional(),
  outbox_sequence_no: z.number().optional(),
  outbox_attempts: z.number().optional().default(0),
  sent_at: z.string().optional(),
  next_retry_at: z.string().optional(),
}).passthrough();

export const pricingPolicySchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  kind: z.enum(['discount', 'surcharge']),
  name: z.string(),
  scope: z.enum(['line', 'order']),
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number().optional().default(0),
  value_basis_points: z.number().optional().default(0),
  application_index: z.number(),
  requires_permission: z.string().optional().default(''),
  manual: z.boolean().optional().default(false),
  active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const orderDiscountSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  order_line_id: optionalNullableString,
  pricing_policy_id: optionalNullableString,
  scope: z.enum(['line', 'order']),
  application_index: z.number(),
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number().optional().default(0),
  value_basis_points: z.number().optional().default(0),
  reason: optionalNullableString,
  created_at: z.string(),
});

export const orderSurchargeSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  pricing_policy_id: optionalNullableString,
  kind: z.enum(['service_charge', 'pb1_service_fee', 'manual']),
  application_index: z.number(),
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number().optional().default(0),
  value_basis_points: z.number().optional().default(0),
  reason: optionalNullableString,
  created_at: z.string(),
});

export const paymentSchema = z.object({
  id: z.string(),
  edge_payment_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  shift_id: z.string(),
  precheck_id: z.string(),
  method: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.enum(['captured', 'refunded', 'failed']),
  business_date_local: z.string(),
  provider_name: optionalNullableString,
  provider_transaction_id: optionalNullableString,
  provider_reference: optionalNullableString,
  fingerprint_hash: optionalNullableString,
  created_at: z.string(),
  updated_at: z.string(),
});

export const orderPaymentDraftStateSchema = z.object({
  order_id: z.string(),
  drafts: z.array(z.object({
    id: z.string(),
    method: z.string(),
    amount: z.number(),
  })),
  created_at: z.string(),
  updated_at: z.string(),
});

export const checkSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  status: z.enum(['open', 'paid', 'refunded', 'voided']),
  currency_code: z.string(),
  subtotal: z.number(),
  discount_total: z.number(),
  surcharge_total: z.number(),
  tax_total: z.number(),
  total: z.number(),
  paid_total: z.number(),
  remaining_total: z.number(),
  business_date_local: z.string(),
  closed_at: z.string(),
  snapshot: z.unknown().optional(),
  payments: z.array(paymentSchema).optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const orderSchema = z.object({
  fulfillment_mode: z.enum(['dine_in', 'delivery', 'pickup']).optional(),
  id: z.string(),
  edge_order_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  shift_id: z.string(),
  status: z.enum(['open', 'locked', 'closed', 'cancelled']),
  version: z.number().optional(),
  purpose: z.enum(['sale', 'guest_settlement', 'compensation_reopen']).optional(),
  source_order_id: optionalNullableString,
  guest_transfer_allowed: z.boolean().optional(),
  commercial_expansion_allowed: z.boolean().optional(),
  table_id: z.string(),
  table_name: z.string(),
  guest_count: z.number(),
  subtotal: z.number().optional().default(0),
  discount_total: z.number().optional().default(0),
  surcharge_total: z.number().optional().default(0),
  tax_total: z.number().optional().default(0),
  total: z.number().optional().default(0),
  opened_at: z.string(),
  closed_at: optionalNullableString,
  reversed_from_order_id: optionalNullableString,
  reversal_operation_id: optionalNullableString,
  created_at: z.string(),
  updated_at: z.string(),
  lines: z.array(orderLineSchema).optional().default([]),
  guests: z.array(orderGuestSchema).optional(),
  check: checkSchema.optional(),
  payment_draft_state: orderPaymentDraftStateSchema.optional(),
});

export const guestTransferResultSchema = z.object({
  child_order: orderSchema,
  source_order: orderSchema,
  replayed: z.boolean(),
});

export const kitchenPrintTimingSchema = z.enum(['on_add', 'on_payment_start', 'on_order_closed']);

export const posBehaviorSettingsSchema = z.object({
  restaurant_id: z.string(),
  max_open_orders: z.number().min(1).max(5).default(3),
  allow_multiple_orders_per_table: z.boolean().default(false),
  kitchen_print_timing: kitchenPrintTimingSchema.default('on_add'),
  allow_live_menu_refresh_for_open_orders: z.boolean().default(false),
});

// Результат PUT /settings/kitchen-print-timing: значение применено на Edge сразу,
// replayed=true для повтора того же command_id.
export const kitchenPrintTimingResultSchema = z.object({
  settings: z.object({
    restaurant_id: z.string(),
    kitchen_print_timing: kitchenPrintTimingSchema,
    role_layouts_enabled: z.boolean(),
  }),
  replayed: z.boolean(),
});

// Настройки ресторана для UI любой роли; role_layouts_enabled приходит из Cloud.
export const uiSettingsSchema = z.object({
  role_layouts_enabled: z.boolean().default(false),
});

export const menuRefreshChangeSchema = z.object({
  menu_item_id: z.string(),
  name: z.string(),
  change: z.enum(['added', 'removed', 'deactivated', 'price_changed']),
  old_price: z.number().nullable().optional(),
  new_price: z.number().nullable().optional(),
});

export const menuRefreshConflictSchema = z.object({
  order_line_id: z.string(),
  menu_item_id: z.string(),
  name: z.string(),
  reason: z.string(),
});

export const menuRefreshDiffSchema = z.object({
  order_id: z.string(),
  changes: z.array(menuRefreshChangeSchema).default([]),
  conflicts: z.array(menuRefreshConflictSchema).default([]),
  can_apply: z.boolean(),
});

export type MenuRefreshDiff = z.infer<typeof menuRefreshDiffSchema>;

export const closedOrderSchema = z.object({
  id: z.string(),
  table_name: z.string(),
  opened_at: z.string(),
  closed_at: optionalNullableString,
  total: z.number().optional().default(0),
  status: z.enum(['open', 'locked', 'closed', 'cancelled']),
  check: checkSchema.optional(),
  // Compensation-проекция backend: исходный закрытый чек immutable, поэтому состояние
  // возврата/отмены приходит отдельными полями, а не статусом самого чека.
  compensation_state: z.enum(['none', 'pending', 'refunded', 'cancelled']).optional().default('none'),
  refunded_amount: z.number().optional().default(0),
  cancelled_amount: z.number().optional().default(0),
  compensation_reason: optionalNullableString,
  reopened_order_id: optionalNullableString,
});

export const precheckSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  status: z.enum(['issued', 'closed', 'cancelled', 'superseded']),
  version: z.number(),
  supersedes_precheck_id: optionalNullableString,
  currency_code: z.string(),
  subtotal: z.number(),
  discount_total: z.number(),
  surcharge_total: z.number(),
  tax_total: z.number(),
  total: z.number(),
  paid_total: z.number(),
  remaining_total: z.number(),
  snapshot: z.unknown().optional(),
  created_at: z.string(),
  issued_at: z.string(),
  closed_at: optionalNullableString,
  cancelled_by_employee_id: optionalNullableString,
  cancellation_reason: optionalNullableString,
});

export const reprintDocumentSchema = z.object({
  document_type: z.enum(['precheck', 'check']),
  source_id: z.string(),
  copy_marker: z.string(),
  actor_employee_id: z.string().optional(),
  reprinted_at: z.string(),
  snapshot: z.unknown(),
});

export const financialOperationItemSchema = z.object({
  id: z.string(),
  operation_id: z.string(),
  scope: z.enum(['whole_check', 'order_line', 'modifier_line', 'service_charge', 'tip', 'payment']),
  order_line_id: optionalNullableString,
  payment_id: optionalNullableString,
  quantity: z.number().nullable().optional(),
  amount: z.number(),
  currency: z.string(),
  tax_amount: z.number(),
  snapshot: z.unknown().optional(),
  created_at: z.string(),
});

export const financialOperationSchema = z.object({
  id: z.string(),
  edge_operation_id: z.string(),
  restaurant_id: z.string(),
  device_id: z.string(),
  shift_id: z.string(),
  original_shift_id: z.string(),
  check_id: z.string(),
  precheck_id: z.string(),
  operation_type: z.enum(['cancellation', 'refund']),
  operation_kind: z.enum(['full', 'partial']),
  status: z.literal('recorded'),
  amount: z.number(),
  currency: z.string(),
  business_date_local: z.string(),
  inventory_disposition: z.enum(['no_stock_effect', 'return_to_stock', 'write_off_waste', 'manual_review']),
  reason: z.string(),
  created_by_employee_id: z.string(),
  approved_by_employee_id: optionalNullableString,
  // Полный возврат создает новый открытый заказ: UI сразу делает его активным.
  reopened_order_id: optionalNullableString,
  snapshot: z.unknown().optional(),
  items: z.array(financialOperationItemSchema).optional().default([]),
  created_at: z.string(),
});

export const syncStatusSchema = z.object({
  cloud_connection: z.enum(['online', 'offline', 'unknown', 'update_required']).optional(),
  cloud_observed_at: z.string().optional(),
  total: z.number(),
  pending: z.number(),
  processing: z.number(),
  sent: z.number(),
  failed: z.number(),
  suspended: z.number(),
  oldest_pending_sequence_no: z.number().optional(),
  last_cloud_version: z.number().optional().default(0),
  package_apply_failed: z.boolean().optional(),
});

export const pricingCalculationLineSchema = z.object({
  order_line_id: z.string(),
  subtotal_minor: z.number(),
  discount_total_minor: z.number().optional().default(0),
  surcharge_total_minor: z.number().optional().default(0),
  tax_total_minor: z.number().optional().default(0),
  total_minor: z.number(),
});

export const pricingDiscountBreakdownSchema = z.object({
  discount_id: z.string(),
  pricing_policy_id: optionalNullableString,
  scope: z.enum(['line', 'order']),
  application_index: z.number(),
  order_line_id: optionalNullableString,
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number(),
  value_basis_points: z.number().optional().default(0),
  reason: optionalNullableString,
});

export const pricingSurchargeBreakdownSchema = z.object({
  surcharge_id: z.string(),
  pricing_policy_id: optionalNullableString,
  kind: z.enum(['service_charge', 'pb1_service_fee', 'manual']),
  application_index: z.number(),
  amount_kind: z.enum(['fixed', 'percentage']),
  amount_minor: z.number(),
  value_basis_points: z.number().optional().default(0),
  reason: optionalNullableString,
});

export const pricingCalculationSchema = z.object({
  subtotal_minor: z.number(),
  discount_total_minor: z.number().optional().default(0),
  surcharge_total_minor: z.number().optional().default(0),
  tax_total_minor: z.number().optional().default(0),
  grand_total_minor: z.number(),
  provider_commission_total_minor: z.number().optional().default(0),
  included_fee_total_minor: z.number().optional().default(0),
  net_after_extraction_minor: z.number().optional().default(0),
  lines: z.array(pricingCalculationLineSchema).optional().default([]),
  discounts: z.array(pricingDiscountBreakdownSchema).nullable().optional().default([]),
  surcharges: z.array(pricingSurchargeBreakdownSchema).nullable().optional().default([]),
});

export const outboxMessageSchema = z.object({
  id: z.string(),
  command_id: z.string(),
  sequence_no: z.number(),
  origin: z.string(),
  aggregate_type: z.string(),
  aggregate_id: z.string(),
  command_type: z.string(),
  sync_direction: z.string(),
  status: z.enum(['pending', 'processing', 'sent', 'failed', 'suspended']),
  attempts: z.number(),
  last_error: optionalNullableString,
  created_at: z.string(),
  updated_at: z.string(),
});

export const retryFailedOutboxResultSchema = z.object({
  retried: z.number(),
});

export const eventRecoveryLookupSchema = z.object({
  producer_id: z.string(),
  producer_epoch_id: z.string(),
  producer_sequence: z.number(),
  event_id: z.string(),
  command_id: z.string(),
  event_type: z.string(),
  payload_sha256_hex: z.string(),
  envelope_json: z.string(),
  recovered_from: z.string(),
});

export const printDocumentTypeSchema = z.enum(['check_nonfiscal', 'precheck', 'ticket', 'kitchen_service', 'report']);
export const printScopeTypeSchema = z.enum(['restaurant', 'sales_point', 'section']);
export const printJobStatusSchema = z.enum(['pending', 'processing', 'succeeded', 'failed']);

export const printRoutingPrinterSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  type: z.string(),
  address: z.string().optional().default(''),
  port: z.number().nullable().optional(),
  codepage: z.string().optional().default(''),
  paper_cut_type: z.string().optional().default(''),
  cpl: z.number().optional().default(0),
  is_active: z.boolean(),
  origin: z.string().optional().default('cloud'),
  cloud_version: z.number().optional().default(0),
  version: z.number().optional().default(0),
}).passthrough();

export const printRoutingSalesPointSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  analytics_tag: z.string().optional().default(''),
  default_table_id: z.string().optional().default(''),
  edge_node_device_id: z.string().optional().default(''),
  is_active: z.boolean(),
  cloud_version: z.number().optional().default(0),
  synced_at: z.string().nullable().optional(),
  created_at: z.string().optional().default(''),
  updated_at: z.string().optional().default(''),
}).passthrough();

export const printRoutingSectionSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  // Backend отдает и entrance-секции (POS-51/POS-39): печатные маршруты их не используют,
  // но парсинг списка не должен ронять весь экран настроек печати.
  mode: z.enum(['hall_section', 'kitchen_workshop', 'entrance']),
  floor_plan_id: z.string().optional().default(''),
  kitchen_routing_key: z.string().optional().default(''),
  warehouse_id: z.string().optional().default(''),
  is_default: z.boolean().optional().default(false),
  is_active: z.boolean(),
  cloud_version: z.number().optional().default(0),
  synced_at: z.string().nullable().optional(),
  created_at: z.string().optional().default(''),
  updated_at: z.string().optional().default(''),
}).passthrough();

export const printRouteSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  scope_type: printScopeTypeSchema,
  scope_id: z.string().nullable().optional(),
  printer_id: z.string(),
  is_required: z.boolean(),
  sort_order: z.number(),
  origin: z.string(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
}).passthrough();

export const printJobTargetSchema = z.object({
  id: z.string(),
  print_job_id: z.string(),
  restaurant_id: z.string(),
  printer_id: z.string(),
  scope_type: printScopeTypeSchema,
  scope_id: z.string().nullable().optional(),
  status: printJobStatusSchema,
  attempts: z.number(),
  max_attempts: z.number(),
  is_required: z.boolean(),
  last_error: z.string().nullable().optional(),
  reason_code: z.string().nullable().optional(),
  next_attempt_at: z.string().nullable().optional(),
  locked_by: z.string().nullable().optional(),
  locked_at: z.string().nullable().optional(),
  printed_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
}).passthrough();

export const printJobSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  document_type: printDocumentTypeSchema,
  scope_id: z.string().nullable().optional(),
  source_kind: z.string(),
  source_id: z.string(),
  status: printJobStatusSchema,
  attempts: z.number(),
  max_attempts: z.number(),
  printer_class: z.string(),
  last_error: z.string().nullable().optional(),
  next_attempt_at: z.string().nullable().optional(),
  locked_by: z.string().nullable().optional(),
  locked_at: z.string().nullable().optional(),
  printed_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
  targets: z.array(printJobTargetSchema).optional().default([]),
}).passthrough();

export const printAdapterDiscoveredDeviceSchema = z.object({
  transport: z.string(),
  binding_ref: z.string(),
  display_vendor: z.string().optional().default(''),
  display_model: z.string().optional().default(''),
  display_label: z.string().optional().default(''),
  queue_name: z.string().optional().default(''),
  queue_state: z.string().optional().default(''),
  seen_at: z.string().optional().default(''),
}).passthrough();

export const printAdapterStatusSchema = z.object({
  kind: z.string(),
  status: z.enum(['connecting', 'online', 'offline']),
  adapter_version: z.string().optional().default(''),
  instance_id: z.string().optional().default(''),
  capabilities: z.array(z.string()).optional().default([]),
  last_heartbeat_at: z.string().optional().default(''),
  last_exchange_at: z.string().optional().default(''),
}).passthrough();

export const printerPhysicalBindingSchema = z.object({
  printer_id: z.string(),
  adapter_kind: z.string(),
  binding_ref: z.string(),
  transport: z.string(),
  display_label: z.string().nullable().optional(),
  bound_at: z.string(),
  bound_by_employee_id: z.string().nullable().optional(),
}).passthrough();

export const storageMetadataRowSchema = z.object({
  module_name: z.string().optional(),
  module_version: z.string().optional(),
  schema_version: z.string().optional(),
  version: z.string().optional(),
  checksum_sha256: z.string().optional(),
  status: z.string().optional(),
  applied_at: z.string().optional(),
  updated_at: z.string().optional(),
}).passthrough();

export const storageStatusSchema = z.object({
  generated_at: z.string(),
  sqlite: z.object({
    page_count: z.number(),
    page_size_bytes: z.number(),
    freelist_count: z.number(),
    estimated_size_bytes: z.number(),
    freelist_bytes: z.number(),
    journal_mode: z.string(),
  }),
  tables: z.object({}).passthrough(),
  closed_order_business_date_range: z.object({
    oldest: z.string().optional(),
    newest: z.string().optional(),
  }).passthrough(),
  closed_orders_by_business_date: z.array(z.object({}).passthrough()).optional().default([]),
  outbox: z.array(z.object({
    status: z.string(),
    sync_direction: z.string(),
    count: z.number(),
  }).passthrough()).optional().default([]),
  blocking_outbox_messages: z.number(),
  retention: z.object({
    mode: z.string(),
    destructive_apply_supported: z.boolean(),
    financial_ledger_protected: z.boolean(),
    immutable_snapshots_protected: z.boolean(),
    reason: z.string(),
  }).passthrough(),
  runtime_versions: z.array(storageMetadataRowSchema).optional().default([]),
  schema_migrations: z.array(storageMetadataRowSchema).optional().default([]),
}).passthrough();

export const warehouseReferenceSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  kind: z.string(),
  is_default: z.boolean(),
  active: z.boolean(),
}).passthrough();

export const supplierRefSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  legal_name: z.string().optional(),
  tax_id: z.string().optional(),
  contact_name: z.string().optional(),
  contact_phone: z.string().optional(),
  contact_email: z.string().optional(),
  notes: z.string().optional(),
  enabled: z.boolean(),
}).passthrough();

export type BackendActorContext = z.infer<typeof actorContextSchema>;
export type BackendCashDrawerEvent = z.infer<typeof cashDrawerEventSchema>;
export type BackendCashSession = z.infer<typeof cashSessionSchema>;
export type BackendCashSessionCloseSummary = z.infer<typeof cashSessionCloseSummarySchema>;
export type BackendCashSessionOpeningPreview = z.infer<typeof cashSessionOpeningPreviewSchema>;
export type BackendCheck = z.infer<typeof checkSchema>;
export type BackendClosedOrder = z.infer<typeof closedOrderSchema>;
export type BackendFinancialOperation = z.infer<typeof financialOperationSchema>;
export type BackendFloorPlan = z.infer<typeof floorPlanSchema>;
export type BackendMenuItem = z.infer<typeof menuItemSchema>;
export type BackendPricingPolicy = z.infer<typeof pricingPolicySchema>;
export type BackendOrder = z.infer<typeof orderSchema>;
export type BackendOrderGuest = z.infer<typeof orderGuestSchema>;
export type GuestProfile = z.infer<typeof guestProfileSchema>;
export type GuestSearchPage = z.infer<typeof guestSearchPageSchema>;
export type GuestVisitPage = z.infer<typeof guestVisitPageSchema>;
export type GuestTransferPreview = z.infer<typeof guestTransferPreviewSchema>;
export type GuestTransferResult = z.infer<typeof guestTransferResultSchema>;
export type BackendPOSBehaviorSettings = z.infer<typeof posBehaviorSettingsSchema>;
export type BackendKitchenPrintTiming = z.infer<typeof kitchenPrintTimingSchema>;
export type BackendUISettings = z.infer<typeof uiSettingsSchema>;
export type BackendOrderLine = z.infer<typeof orderLineSchema>;
export type BackendPairingStatus = z.infer<typeof pairingStatusSchema>;
export type BackendPayment = z.infer<typeof paymentSchema>;
export type BackendPaymentMethodRef = z.infer<typeof paymentMethodRefSchema>;
export type BackendOrderPaymentDraftState = z.infer<typeof orderPaymentDraftStateSchema>;
export type BackendEffectiveCurrencyProfile = z.infer<typeof effectiveCurrencyProfileSchema>;
export type BackendPinLoginResult = z.infer<typeof pinLoginResultSchema>;
export type BackendPrecheck = z.infer<typeof precheckSchema>;
export type BackendProvisioningStatus = z.infer<typeof provisioningStatusSchema>;
export type BackendStartupStatus = z.infer<typeof startupStatusSchema>;
export type MobileAccessConfig = z.infer<typeof mobileAccessConfigSchema>;
export type MobileAccessEndpoint = z.infer<typeof mobileAccessEndpointSchema>;
export type MobileAccessLANEndpoint = Extract<MobileAccessEndpoint, { kind: 'lan' }>;
export type MobileAccessCloudRelayEndpoint = Extract<MobileAccessEndpoint, { kind: 'cloud_relay' }>;
export type BackendShift = z.infer<typeof shiftSchema>;
export type BackendSyncStatus = z.infer<typeof syncStatusSchema>;
export type BackendEventRecoveryLookup = z.infer<typeof eventRecoveryLookupSchema>;
export type BackendPricingCalculation = z.infer<typeof pricingCalculationSchema>;
export type BackendPricingDiscountBreakdown = z.infer<typeof pricingDiscountBreakdownSchema>;
export type BackendPricingSurchargeBreakdown = z.infer<typeof pricingSurchargeBreakdownSchema>;
export type BackendStorageStatus = z.infer<typeof storageStatusSchema>;
export type BackendTable = z.infer<typeof tableSchema>;
export type BackendPrintDocumentType = z.infer<typeof printDocumentTypeSchema>;
export type BackendPrintScopeType = z.infer<typeof printScopeTypeSchema>;
export type BackendPrintJobStatus = z.infer<typeof printJobStatusSchema>;
export type BackendPrintRoutingPrinter = z.infer<typeof printRoutingPrinterSchema>;
export type BackendPrintRoutingSalesPoint = z.infer<typeof printRoutingSalesPointSchema>;
export type BackendPrintRoutingSection = z.infer<typeof printRoutingSectionSchema>;
export type BackendPrintRoute = z.infer<typeof printRouteSchema>;
export type BackendPrintJob = z.infer<typeof printJobSchema>;
export type BackendPrintJobTarget = z.infer<typeof printJobTargetSchema>;
export type BackendPrintAdapterDiscoveredDevice = z.infer<typeof printAdapterDiscoveredDeviceSchema>;
export type BackendPrintAdapterStatus = z.infer<typeof printAdapterStatusSchema>;
export type BackendPrinterPhysicalBinding = z.infer<typeof printerPhysicalBindingSchema>;
export type BackendKitchenOrderQueueResponse = z.infer<typeof kitchenOrderQueueResponseSchema>;
export type BackendKitchenOrderQueueItem = z.infer<typeof kitchenOrderQueueItemSchema>;
export type BackendKitchenTicket = z.infer<typeof kitchenTicketSchema>;
export type BackendCatalogItem = z.infer<typeof catalogItemSchema>;
export type BackendCatalogFolder = z.infer<typeof catalogFolderSchema>;
export type BackendKitchenRecipe = z.infer<typeof kitchenRecipeSchema>;
export type BackendKitchenProposal = z.infer<typeof kitchenProposalSchema>;
export type BackendKitchenStopListState = z.infer<typeof kitchenStopListStateSchema>;
export type BackendWarehouseReference = z.infer<typeof warehouseReferenceSchema>;
export type BackendSupplierRef = z.infer<typeof supplierRefSchema>;
export type BackendUINotification = z.infer<typeof uiNotificationSchema>;

export type BackendFloorSection = z.infer<typeof floorSectionSchema>;
