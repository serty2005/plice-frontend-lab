import type { Fetcher } from '../session/api';

/** OperationTimelineItem — безопасная read-only projection durable operation. */
export interface OperationTimelineItem {
  id: string;
  type: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  deploymentID?: string;
  hostID?: string;
  targetType?: string;
  finishedAt?: string;
  errorCode?: string;
  actor?: { kind: 'user' | 'system' | 'unknown'; email?: string };
}

/** getOperations читает ограниченную Organization-scoped timeline серверно авторизованных операций. */
export async function getOperations(organizationID: string, fetcher: Fetcher = fetch): Promise<OperationTimelineItem[]> {
  const response = await fetcher(`/platform/operations/v1/organizations/${encodeURIComponent(organizationID)}/operations`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('OPERATIONS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isOperationsResponse(value)) throw new Error('OPERATIONS_UNAVAILABLE');
  return value.operations.map((operation) => ({ id: operation.operation_id, type: operation.operation_type, status: operation.status, createdAt: operation.created_at, updatedAt: operation.updated_at, ...(operation.deployment_id === undefined ? {} : { deploymentID: operation.deployment_id }), ...(operation.host_id === undefined ? {} : { hostID: operation.host_id }), ...(operation.target_type === undefined ? {} : { targetType: operation.target_type }), ...(operation.finished_at === undefined ? {} : { finishedAt: operation.finished_at }), ...(operation.error_code === undefined ? {} : { errorCode: operation.error_code }), ...(operation.actor === undefined ? {} : { actor: { kind: operation.actor.kind, ...(operation.actor.email === undefined ? {} : { email: operation.actor.email }) } }) }));
}

type OperationsResponse = { operations: Array<{ operation_id: string; operation_type: string; status: string; created_at: string; updated_at: string; deployment_id?: string; host_id?: string; target_type?: string; finished_at?: string; error_code?: string; actor?: OperationTimelineItem['actor'] }> };

function isOperationsResponse(value: unknown): value is OperationsResponse {
  if (!value || typeof value !== 'object' || !Array.isArray((value as { operations?: unknown }).operations)) return false;
  return (value as { operations: unknown[] }).operations.every((entry) => {
    if (!entry || typeof entry !== 'object') return false;
    const item = entry as Record<string, unknown>;
    const actor = item.actor as Record<string, unknown> | undefined;
    return ['operation_id', 'operation_type', 'status', 'created_at', 'updated_at'].every((key) => typeof item[key] === 'string')
      && ['deployment_id', 'host_id', 'target_type', 'finished_at', 'error_code'].every((key) => item[key] === undefined || typeof item[key] === 'string')
      && (item.actor === undefined || !!actor && typeof actor === 'object' && ['user', 'system', 'unknown'].includes(actor.kind as string) && (actor.email === undefined || typeof actor.email === 'string'));
  });
}

/** InvokableOperation ограничивает browser invoke закрытым каталогом backend. */
export type InvokableOperation = 'restart' | 'credentials/rotate' | 'reconcile' | 'backup/create' | 'backup/verify' | 'diagnostics/collect';

/** invokeOperation сохраняет client key для безопасного повторения неизвестного HTTP outcome. */
export async function invokeOperation(organizationID: string, targetID: string, type: InvokableOperation, idempotencyKey: string, csrfToken: string, fetcher: Fetcher = fetch): Promise<string> {
  const scope = type === 'reconcile' ? 'hosts' : 'deployments';
  const response = await fetcher(`/platform/operations/v1/organizations/${encodeURIComponent(organizationID)}/${scope}/${encodeURIComponent(targetID)}/${type}`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify({ idempotency_key: idempotencyKey }),
  });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('OPERATION_INVOKE_REJECTED');
  if (!response.ok) throw new Error('OPERATION_INVOKE_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('operation_id' in value) || typeof value.operation_id !== 'string') throw new Error('OPERATION_INVOKE_UNAVAILABLE');
  return value.operation_id;
}

/** decommissionDeployment требует exact target confirmation; план удаления и финальный backup принадлежат серверу. */
export async function decommissionDeployment(organizationID: string, deploymentID: string, confirmation: string, idempotencyKey: string, csrfToken: string, fetcher: Fetcher = fetch): Promise<string> {
  const response = await fetcher(`/platform/decommission/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify({ confirmation, idempotency_key: idempotencyKey }),
  });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('OPERATION_INVOKE_REJECTED');
  if (!response.ok) throw new Error('OPERATION_INVOKE_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('operation_id' in value) || typeof value.operation_id !== 'string') throw new Error('OPERATION_INVOKE_UNAVAILABLE');
  return value.operation_id;
}
