import { z } from 'zod';
import { request } from '../../shared/api/client';

const entrySchema = z.object({
  id: z.string(), restaurant_id: z.string(), catalog_item_id: z.string(),
  available_quantity: z.number().nullable().optional(), source: z.string(),
  reason: z.string().optional().default(''), active: z.boolean(),
  cloud_version: z.number().optional(), updated_at: z.string(),
});
const reviewSchema = z.object({
  id: z.string(), restaurant_id: z.string(), device_id: z.string(), stop_list_id: z.string(),
  warehouse_id: z.string().optional(), catalog_item_id: z.string(),
  available_quantity: z.number().nullable().optional(), active: z.boolean(),
  conflict_policy: z.string(), source: z.string(), reason: z.string().optional().default(''),
  projection_action: z.string(), status: z.enum(['pending', 'approved', 'rejected', 'changes_requested']),
  review_comment: z.string().optional(), reviewed_by_employee_id: z.string().optional(),
  reviewed_at: z.string().nullable().optional(), assigned_to_employee_id: z.string().optional(),
  assigned_by_employee_id: z.string().optional(), assigned_at: z.string().nullable().optional(),
  assignment_note: z.string().optional(), applied_stop_list_id: z.string().optional(),
  updated_at: z.string(), occurred_at: z.string(), projected_at: z.string(), created_at: z.string(),
});
const auditSchema = z.object({
  event_id: z.string(), review_id: z.string(), review_type: z.string(), action: z.string(),
  actor_employee_id: z.string(), target_employee_id: z.string().optional(),
  occurred_at: z.string(), reason: z.string().optional(), command_id: z.string().optional(),
});
const assignmentSchema = z.object({
  review_type: z.string(), id: z.string(), status: z.string(),
  assigned_to_employee_id: z.string().optional(),
});

/** Безопасная текущая Cloud-проекция стоп-листа; raw payload не входит в схему. */
export type StopListEntry = z.infer<typeof entrySchema>;
/** Edge-запрос и серверное решение review без локальной интерпретации conflict policy. */
export type StopListReview = z.infer<typeof reviewSchema>;
/** Append-only события назначений исполнителя review. */
export type StopListAuditEvent = z.infer<typeof auditSchema>;
/** Payload действующего master-data API; PATCH не очищает ранее заданное количество при null. */
export type StopListDraft = { restaurant_id: string; catalog_item_id: string; available_quantity: number | null; reason: string; active: boolean };

/** Запрос всегда ограничен явно выбранным рестораном. */
export function listStopList(restaurantId: string) {
  return request(`/master-data/inventory/stop-list?restaurant_id=${encodeURIComponent(restaurantId)}`, z.array(entrySchema));
}
/** Сохраняет состояние существующим Cloud-owned API; автоматического retry нет. */
export function saveStopList(draft: StopListDraft, id = '') {
  return request(`/master-data/inventory/stop-list${id ? `/${encodeURIComponent(id)}` : ''}`, entrySchema, {
    method: id ? 'PATCH' : 'POST', body: JSON.stringify(draft),
  });
}
/** Bounded review feed действующего manager API. */
export function listStopListReviews(restaurantId: string, status: string, offset = 0) {
  const query = new URLSearchParams({ restaurant_id: restaurantId, limit: '50', offset: String(offset) });
  if (status) query.set('status', status);
  return request(`/manager/stop-list-updates?${query}`, z.array(reviewSchema));
}
/** Деталь читается заново перед решением, без доверия к строке таблицы. */
export function getStopListReview(id: string) {
  return request(`/manager/stop-list-updates/${encodeURIComponent(id)}`, reviewSchema);
}
/** История назначения ограничена 50 событиями текущей карточки. */
export function getStopListAudit(id: string) {
  return request(`/manager/stop-list-updates/${encodeURIComponent(id)}/audit?limit=50&offset=0`, z.array(auditSchema));
}
/** Решение не ретраится автоматически: после ошибки оператор перечитывает карточку. */
export function reviewStopList(id: string, action: 'approve' | 'reject' | 'request-changes', employeeId: string, comment: string) {
  return request(`/manager/stop-list-updates/${encodeURIComponent(id)}/${action}`, reviewSchema, {
    method: 'POST', body: JSON.stringify({ reviewed_by_employee_id: employeeId, review_comment: comment }),
  });
}
/** Assignment использует UUID v7 command identity существующего API. */
export function assignStopListReview(id: string, commandId: string, employeeId: string, targetId: string, reason: string) {
  return request(`/manager/stop-list-updates/${encodeURIComponent(id)}/${targetId ? 'assign' : 'unassign'}`, assignmentSchema, {
    method: 'POST', body: JSON.stringify(targetId
      ? { command_id: commandId, assigned_by_employee_id: employeeId, assigned_to_employee_id: targetId, reason }
      : { command_id: commandId, unassigned_by_employee_id: employeeId, reason }),
  });
}
