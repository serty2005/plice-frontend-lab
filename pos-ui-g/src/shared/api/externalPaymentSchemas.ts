import { z } from 'zod';

/** Неизменяемое дополнение к исходному evidence, с отдельным основанием. */
export const evidenceResolutionSchema = z.object({
  id: z.string(), integration_id: z.string(), delivery_order_id: z.string(), order_id: z.string(),
  action: z.enum(['apply_payment', 'external_return_completed']), evidence_ids: z.array(z.string()),
  payment_id: z.string(), check_id: z.string(), document_reference: z.string(), reason: z.string(),
  actor_employee_id: z.string(), created_at: z.string(),
});
export const externalEvidenceSchema = z.object({
  resolution: evidenceResolutionSchema.optional(),
  id: z.string(), delivery_order_id: z.string().nullable(), order_id: z.string().nullable(),
  provider_id: z.string(), merchant_account_id: z.string(), external_transaction_id: z.string(),
  original_transaction_id: z.string().nullable().optional(),
  fact_type: z.enum(['payment', 'refund', 'void']), amount_minor: z.number().int().positive(), currency: z.string(),
  method_code: z.string(), occurred_at: z.string(), received_at: z.string(), business_date_local: z.string(),
  source_kind: z.enum(['integration', 'operator']),
  application_state: z.enum(['received', 'pending_order', 'applied', 'reconciliation_required']),
  reconciliation_code: z.string().nullable(), payment_id: z.string().nullable(), operator_reason: z.string().nullable(),
});
export const compensationStateSchema = z.object({
  id: z.string(), operation_type: z.enum(['refund', 'cancellation']), amount_minor: z.number().int(), confirmed_minor: z.number().int(),
  restaurant_remaining_minor: z.number().int(), external_remaining_minor: z.number().int(), currency: z.string(),
  state: z.enum(['pending', 'completed']), reopened_order_id: z.string().optional(),
  parts: z.array(z.object({ payment_id: z.string(), settlement_scope: z.enum(['restaurant', 'external']), method_code: z.string(), amount_minor: z.number().int(), confirmed_minor: z.number().int() })),
});
export const externalFinancialStateSchema = z.object({
  compensation: compensationStateSchema.optional(),
  order_id: z.string(), order_hash: z.string(), currency: z.string(),
  total_minor: z.number().int(), paid_minor: z.number().int(), remaining_minor: z.number().int(),
});
export const externalSettlementSchema = z.object({ compensation: compensationStateSchema.optional(), evidence: externalEvidenceSchema, check_id: z.string(), replayed: z.boolean() });

/** Подтверждение конкретного факта связано с показанным backend расчётом. */
export type ExternalPaymentConfirmation = {
  expected_order_hash: string; provider_id: string; merchant_account_id: string; external_transaction_id: string;
  method_code: string; amount_minor: number; currency: string; occurred_at: string; reason: string;
};
export type ExternalEvidence = z.infer<typeof externalEvidenceSchema>;
export type ExternalFinancialState = z.infer<typeof externalFinancialStateSchema>;

/** Подтверждение состоявшегося возврата с собственной и исходной транзакциями. */
export type ExternalCompensationConfirmation = ExternalPaymentConfirmation & { fact_type: 'refund' | 'void'; original_transaction_id: string };
/** Запрос полного возврата фиксирует показанный состав, денег не возвращает. */
export type FullCompensationRequest = { expected_order_hash: string; operation_type: 'refund' | 'cancellation'; reason: string };

/** CAS относится к первоначальным фактам и текущему расчёту заказа. */
export const evidenceResolutionStateSchema = z.object({
  evidence: externalEvidenceSchema, related: z.array(externalEvidenceSchema), resolution: evidenceResolutionSchema.nullable(),
  financial: externalFinancialStateSchema.nullable(), delivery_order_id: z.string(), integration_id: z.string(), state_hash: z.string(),
});
export type EvidenceResolutionState = z.infer<typeof evidenceResolutionStateSchema>;
export type EvidenceResolutionRequest = {
  delivery_order_id: string; expected_state_hash: string; action: 'apply_payment' | 'external_return_completed';
  related_evidence_ids: string[]; document_reference: string; reason: string;
};
