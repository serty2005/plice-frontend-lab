import { z } from 'zod';
import { request } from '../../shared/api/client';

const proposedItemSchema = z.object({ catalog_item_id: z.string().optional(), kind: z.string().optional(), name: z.string().optional(), sku: z.string().optional(), base_unit: z.string().optional(), accounting_category: z.string().optional() });
const suggestionSchema = z.object({
  id: z.string(), suggestion_id: z.string(), restaurant_id: z.string(), catalog_item_id: z.string().optional(),
  action: z.string(), reason: z.string().optional(), status: z.enum(['pending', 'approved', 'rejected', 'changes_requested']),
  review_comment: z.string().optional(), reviewed_by_employee_id: z.string().optional(), reviewed_at: z.string().nullable().optional(),
  assigned_to_employee_id: z.string().optional(), applied_catalog_item_id: z.string().optional(),
  suggested_at: z.string(), updated_at: z.string(), proposed_item: proposedItemSchema.optional(),
});
const auditSchema = z.object({ event_id: z.string(), action: z.string(), actor_employee_id: z.string(), target_employee_id: z.string().optional(), reason: z.string().optional(), occurred_at: z.string() });
export type CatalogSuggestion = z.infer<typeof suggestionSchema>;
export type CatalogReviewAudit = z.infer<typeof auditSchema>;

/** Bounded очередь review; неизвестные поля, включая raw payload, не проходят в UI model. */
export function listCatalogSuggestions(restaurantId: string, status: string, offset: number) {
  const query = new URLSearchParams({ limit: '50', offset: String(offset) });
  if (restaurantId) query.set('restaurant_id', restaurantId);
  if (status) query.set('status', status);
  return request(`/master-data/catalog-suggestions?${query}`, z.array(suggestionSchema));
}
/** Решение принимается по перечитанной безопасной карточке, а не сохранённой строке. */
export function getCatalogSuggestion(id: string) { return request(`/master-data/catalog-suggestions/${encodeURIComponent(id)}`, suggestionSchema); }
/** Аудит показывается без исходного sync payload. */
export function getCatalogReviewAudit(id: string) { return request(`/manager/catalog-suggestions/${encodeURIComponent(id)}/audit?limit=50&offset=0`, z.array(auditSchema)); }
/** Financial/master-data review не ретраится автоматически после неопределённого результата. */
export function decideCatalogSuggestion(id: string, action: 'approve' | 'reject' | 'request-changes', employeeId: string, comment: string) {
  return request(`/master-data/catalog-suggestions/${encodeURIComponent(id)}/${action}`, suggestionSchema, { method: 'POST', body: JSON.stringify({ reviewed_by_employee_id: employeeId, review_comment: comment }) });
}
