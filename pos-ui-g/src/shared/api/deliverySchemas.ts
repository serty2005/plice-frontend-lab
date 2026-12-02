import { z } from 'zod';

const contactSchema = z.object({
  kind: z.string(),
  value: z.string(),
  source: z.string().optional(),
  verified: z.boolean().optional(),
}).passthrough();

export const recipientSchema = z.object({
  display_name: z.string(),
  contact_status: z.enum(['available', 'provider_withheld', 'not_provided']).optional(),
  contacts: z.array(contactSchema).nullish().transform((items) => items ?? []),
  address: z.object({ formatted: z.string(), instructions: z.string().nullable().optional() }).passthrough().nullable().optional(),
}).passthrough();

const modifierSchema = z.object({
  modifier_group_id: z.string(),
  modifier_option_id: z.string(),
  quantity: z.number().int(),
});

export const deliveryLineSchema = z.object({
  external_line_id: z.string(),
  external_menu_item_id: z.string(),
  menu_item_id: z.string(),
  quantity: z.number().int(),
  unit_code: z.string(),
  modifiers: z.array(modifierSchema).nullish().transform((items) => items ?? []),
});

export const deliveryPriceSchema = z.object({
  currency: z.string(),
  total_minor: z.number().int(),
  subtotal_minor: z.number().int().optional(),
  lines: z.array(z.object({
    external_line_id: z.string(),
    quantity: z.number().int(),
    total_minor: z.number().int().optional(),
  }).passthrough()).nullish(),
}).passthrough();

export const fulfillmentSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  delivery_order_id: z.string().optional(),
  origin: z.string(),
  mode: z.string(),
  state: z.string(),
  version: z.number().int(),
  ready_at: z.string(),
  recipient: recipientSchema,
  // Номер присваивается при принятии из блока Cloud; в списках показывается короткий номер.
  number: z.object({ display: z.string(), short: z.string(), seq: z.number().int(), period: z.string() }).nullish(),
});

export const fulfillmentViewSchema = z.object({
  completion_allowed: z.boolean().optional().default(false),
  recipient_change_allowed: z.boolean().optional().default(false),
  commercial_changes_allowed: z.boolean().optional().default(false),
  fulfillment: fulfillmentSchema,
  events: z.array(z.object({ id: z.string(), to_state: z.string(), occurred_at: z.string() }).passthrough()).nullish().transform((items) => items ?? []),
  external_facts: z.array(z.object({
    command_id: z.string(), kind: z.string(), state: z.string(),
    reason_code: z.string().optional(), receipt_state: z.string().optional(),
    occurred_at: z.string(), recorded_at: z.string(),
  })).nullish().transform((items) => items ?? []),
});

/** Состав ручного заказа передаётся вместе с родительским command_id, без UI-цен. */
export const manualCreateExtrasSchema = z.object({
  asap: z.boolean().optional(),
  guestProfileId: z.string().optional(),
  lines: z.array(z.object({
    menu_item_id: z.string(), quantity: z.number().int().positive(),
    selected_modifiers: z.array(modifierSchema).optional(),
  })).optional(),
});
export type ManualOrderLine = NonNullable<z.infer<typeof manualCreateExtrasSchema>['lines']>[number];

export const manualDeliveryResultSchema = z.object({
  fulfillment: fulfillmentSchema,
  replayed: z.boolean(),
});

export const deliveryBasketSnapshotSchema = z.object({
  line_bindings: z.record(z.string(), z.string()).optional(),
  fulfillment: fulfillmentSchema,
  revision: z.number().int(),
  basket: z.object({ currency: z.string(), lines: z.array(deliveryLineSchema) }).passthrough(),
  price: deliveryPriceSchema,
});

export const intakeSchema = z.object({
  delivery_order_id: z.string(),
  state: z.string(),
  version: z.number().int(),
  request: z.object({
    fulfillment_mode: z.string(),
    ready_at: z.string(),
    recipient: recipientSchema,
    lines: z.array(z.object({ menu_item_id: z.string(), quantity: z.number().int() }).passthrough()),
    declared_price: deliveryPriceSchema,
  }),
  price_comparison: z.object({
    hash: z.string(),
    plice: deliveryPriceSchema,
    declared: deliveryPriceSchema,
    approved: deliveryPriceSchema,
  }).passthrough().optional(),
});

export const amendmentPriceApprovalSchema = z.object({
  command_id: z.string(),
  delivery_order_id: z.string(),
  comparison_hash: z.string(),
  comparison: z.object({
    plice: deliveryPriceSchema,
    declared: deliveryPriceSchema,
    approved: deliveryPriceSchema,
    remaining: z.array(z.object({ field: z.string() }).passthrough()).nullish(),
  }).passthrough(),
  created_at: z.string(),
});

export const deliverySyncDiagnosticSchema = z.object({
  delivery_order_id: z.string(),
  source_order_version: z.number().int(),
  sync_state: z.string(),
  stage: z.string().nullish(),
  reason_code: z.string().nullish(),
});

export const fulfillmentResultSchema = z.object({ fulfillment: fulfillmentSchema, replayed: z.boolean() });
export const intakeResultSchema = z.object({ intake: intakeSchema, replayed: z.boolean().optional() }).passthrough();

// Справочник причин отмены публикуется Cloud и читается с Edge; неактивные причины
// остаются для истории, но не выбираются в новых действиях.
export const cancelReasonSchema = z.object({
  id: z.string(),
  code: z.string(),
  name_ru: z.string(),
  name_en: z.string(),
  name_id: z.string(),
  stock_disposition: z.enum(['write_off', 'no_write_off', 'ask']),
  requires_comment: z.boolean(),
  active: z.boolean(),
  sort_order: z.number().int(),
});

const minutesOrNull = z.number().int().nullish().transform((value) => value ?? null);

// Пороги очереди из публикации Cloud: null означает «правило выключено». UI не
// подставляет запасных значений, поэтому схема не задаёт default для минут.
export const deliveryAlertSettingsSchema = z.object({
  alert_intake_wait_warn_minutes: minutesOrNull,
  alert_release_late_minutes: minutesOrNull,
  alert_prepare_warn_minutes: minutesOrNull,
  alert_courier_wait_warn_minutes: minutesOrNull,
  alert_pickup_wait_warn_minutes: minutesOrNull,
  alert_handover_overdue_grace_minutes: minutesOrNull,
  prep_override_max_extra_minutes: minutesOrNull,
  prep_override_max_duration_minutes: minutesOrNull,
});

// Снимок перегрузки авторитетен на backend; версия нужна для CAS и точного replay.
export const deliveryPrepStateSchema = z.object({
  restaurant_id: z.string(), node_device_id: z.string(), change_id: z.string(), version: z.number().int(),
  extra_minutes: z.number().int(), set_at: z.string(), expires_at: z.string(), employee_id: z.string(), reason: z.string(),
});
export const deliveryPrepCommandSchema = z.object({
  command_id: z.string().uuid(), expected_version: z.number().int().nonnegative(),
  extra_minutes: z.number().int().nonnegative(), duration_minutes: z.number().int().nonnegative(), reason: z.string().trim().min(1).max(1000),
});
export type DeliveryPrepCommand = z.infer<typeof deliveryPrepCommandSchema>;
export const deliveryPrepResultSchema = z.object({ prep_override: deliveryPrepStateSchema, replayed: z.boolean() });

export const deliverySettingsSchema = z.object({
  restaurant_id: z.string(),
  revision: z.number().int(),
  published: z.boolean(),
  ordering_enabled: z.boolean(),
  ordering_paused: z.boolean(),
  fulfillment_modes: z.array(z.string()).nullish().transform((items) => items ?? []),
  pickup_preparation_minutes: minutesOrNull,
  applied_at: z.string().nullish(),
  prep_override: deliveryPrepStateSchema.nullish(),
  preparation_extra_minutes: z.number().int().optional(),
  alerts: deliveryAlertSettingsSchema,
  // Запас номеров заказов узла: при available=false новый заказ отклоняется, пока Cloud не пришлёт блок.
  numbering: z.object({ available: z.boolean(), remaining: z.number().int(), period: z.string() }),
  server_now: z.string(),
});

export type DeliveryCancelReason = z.infer<typeof cancelReasonSchema>;
export type DeliverySettings = z.infer<typeof deliverySettingsSchema>;
/** Решение сотрудника по причине: код из справочника, комментарий и выбор списания для причин `ask`. */
export type CancelReasonInput = {
  code: string;
  comment: string;
  stockDisposition?: 'write_off' | 'no_write_off';
};

export type DeliveryFulfillment = z.infer<typeof fulfillmentSchema>;
export type DeliveryFulfillmentView = z.infer<typeof fulfillmentViewSchema>;
export type DeliveryRecipient = z.infer<typeof recipientSchema>;
export type DeliveryBasketSnapshot = z.infer<typeof deliveryBasketSnapshotSchema>;
export type DeliveryIntake = z.infer<typeof intakeSchema>;
export type AmendmentPriceApproval = z.infer<typeof amendmentPriceApprovalSchema>;
export type DeliveryLineEdit = {
  external_line_id?: string;
  menu_item_id: string;
  quantity: number;
  modifiers: z.infer<typeof modifierSchema>[];
};

// Единая рабочая очередь: заявки и исполнения объединяет backend, итоги оплаты и счётчики он же считает.
const worklistTotalsSchema = z.object({
  total_minor: z.number().int(),
  currency: z.string(),
  paid_minor: z.number().int(),
  remaining_minor: z.number().int(),
  // У заявки до принятия платежей нет, поэтому состояние оплаты отсутствует.
  payment_state: z.enum(['unpaid', 'partial', 'paid', 'external', 'compensated']).optional(),
});

export const worklistItemSchema = z.object({
  kind: z.enum(['intake', 'fulfillment']),
  id: z.string(),
  order_id: z.string().optional(),
  delivery_order_id: z.string().optional(),
  origin: z.string(),
  mode: z.enum(['delivery', 'pickup']),
  state: z.string(),
  version: z.number().int(),
  pinned: z.boolean().optional().default(false),
  number: z.object({
    display: z.string().optional(),
    short: z.string().optional(),
    external_ref: z.string().optional(),
    source_name: z.string().optional(),
  }),
  ready_at: z.string(),
  release_at: z.string().nullish(),
  released_at: z.string().nullish(),
  accepted_at: z.string(),
  // Момент входа в текущее состояние: от него считается ожидание курьера и клиента.
  state_since: z.string(),
  recipient: z.object({
    name: z.string(),
    phone: z.string().optional(),
    address: z.string().optional(),
    instructions: z.string().optional(),
    contact_status: z.string().optional(),
  }),
  totals: worklistTotalsSchema.optional(),
  lines: z.object({
    count: z.number().int(),
    preview: z.array(z.object({ name: z.string(), quantity: z.number().int() })).nullish().transform((items) => items ?? []),
  }),
  courier: z.object({ last_fact_kind: z.string(), at: z.string() }).optional(),
  problem: z.object({ reason_code: z.string().optional(), comment: z.string().optional() }).optional(),
  pending_price_approval: z.boolean(),
});

export const worklistPageSchema = z.object({
  items: z.array(worklistItemSchema).nullish().transform((items) => items ?? []),
  counters: z.object({
    active: z.number().int(),
    needs_decision: z.number().int(),
    by_state: z.record(z.string(), z.number().int()).nullish().transform((counts) => counts ?? {}),
  }),
  next_cursor: z.string().optional(),
  // Серверное время ответа: таймеры строк считаются относительно него, а не часов терминала.
  server_now: z.string(),
  // Текущий учётный день ресторана: навигация по датам истории строится от него.
  business_date: z.string(),
});

export type DeliveryAlertSettings = z.infer<typeof deliveryAlertSettingsSchema>;
export type WorklistItem = z.infer<typeof worklistItemSchema>;
export type WorklistPage = z.infer<typeof worklistPageSchema>;
/** Параметры очереди; поиск q содержит PII и передаётся только в запросе, без записи в журналы UI. */
export type WorklistQuery = {
  states?: string[];
  mode?: 'delivery' | 'pickup';
  kind?: 'intake' | 'fulfillment';
  q?: string;
  dateFrom?: string;
  dateTo?: string;
  includeClosed?: boolean;
  cursor?: string;
  limit?: number;
};
