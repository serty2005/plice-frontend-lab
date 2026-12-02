import { z } from 'zod';

// Суммы приходят в minor units; frontend не суммирует Check и Payment.
export const settlementReportSchema = z.object({
  sales: z.array(z.object({ currency: z.string(), check_count: z.number().int().nonnegative().safe(), gross_minor: z.number().int().nonnegative().safe() })),
  settlements: z.array(z.object({
    settlement_scope: z.enum(['restaurant', 'external']), method: z.string(), currency: z.string(),
    captured_minor: z.number().int().nonnegative().safe(), refunded_minor: z.number().int().nonnegative().safe(),
    voided_minor: z.number().int().nonnegative().safe(), net_minor: z.number().int().safe(),
  })),
  pending_compensations_count: z.number().int().nonnegative().safe(),
});
export type SettlementReport = z.infer<typeof settlementReportSchema>;
