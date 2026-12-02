import { z } from 'zod';

const money = z.number().int().safe();
export const providerCommissionProofSchema = z.object({
  id: z.string(), amount_minor: money.nonnegative(), currency: z.string(), provider_id: z.string(), merchant_account_id: z.string(),
  document_reference: z.string(), confirmed_at: z.string(), recorded_at: z.string(), actor_employee_id: z.string(), source: z.literal('operator_verified_provider'),
});
export const providerCommissionStateSchema = z.object({
  order_id: z.string(), delivery_order_id: z.string(), source_connection_id: z.string(), status: z.string(), currency: z.string(),
  guest_total_minor: money.nonnegative(), estimated_provider_commission_minor: money.nonnegative(), provider_commission_minor: money.nonnegative(),
  net_after_extraction_minor: money, confirmation: providerCommissionProofSchema.nullable(), state_hash: z.string(),
});
/** Подтверждение относится ко всей исходной заявке, включая перенесённых гостей. */
export type ProviderCommissionState = z.infer<typeof providerCommissionStateSchema>;
export type ProviderCommissionConfirmation = {
  expected_state_hash: string; amount_minor: number; currency: string; provider_id: string; merchant_account_id: string;
  document_reference: string; confirmed_at: string; reason: string;
};
