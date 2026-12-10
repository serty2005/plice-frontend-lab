import type { Fetcher } from '../session/api';
import { newIdempotencyKey } from '../../shared/idempotencyKey';
import { eventWorkflows } from './eventFeedApi';

const catalogPath = '/platform/operations/v1/workflows';
const historyPrefix = '/platform/operations/v1/workflow-runs/';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const revision = /^[0-9a-f]{40}$/;
const requestOptions = { credentials: 'same-origin', cache: 'no-store', redirect: 'error' } as const;
const failure = () => new Error('PLATFORM_WORKFLOW_UNAVAILABLE');

/** WorkflowID is one of the existing read-only Operations definitions. */
export type WorkflowID = (typeof eventWorkflows)[number];

/** WorkflowCatalog is server-owned capability, not a permission or installed readiness proof. */
export interface WorkflowCatalog {
  schema_version: 1; source_id: string | null; definition_sha: string | null;
  dispatch_enabled: boolean; blocker: 'dispatch_disabled' | 'source_unconfigured' | null;
  workflows: WorkflowID[];
}

/** WorkflowDraft retains the literal original body before the first POST. */
export interface WorkflowDraft {
  source: string; workflow: WorkflowID; definition: string; body: string; operation?: string;
}

/** WorkflowReceipt confirms enqueue only. Actual execution and attempt are never inferred. */
export interface WorkflowReceipt {
  schema_version: 1; operation_type: 'operations.workflow.enqueue'; operation_id: string; run_id: string;
  source_id: string; workflow_id: WorkflowID; definition_sha: string;
  dispatch_state: 'not_sent' | 'armed' | 'acknowledged' | 'unknown';
  status: 'queued' | 'running' | 'blocked' | 'succeeded';
  error_code: '' | 'WORKFLOW_DISPATCH_UNKNOWN' | 'WORKFLOW_CREDENTIAL_UNAVAILABLE' | 'WORKFLOW_REVISION_CHANGED' | 'WORKFLOW_AUTHORITY_CHANGED';
  attempt_id: null; execution_status: 'unknown'; created_at: string; updated_at: string;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw failure();
  return value as Record<string, unknown>;
}

/** isWorkflowOperationID accepts only exact canonical UUIDv7. */
export function isWorkflowOperationID(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value);
}

function isDefinition(value: unknown): value is string {
  return typeof value === 'string' && revision.test(value);
}

/** isWorkflowID refuses arbitrary names and URL segments before they reach fetch. */
export function isWorkflowID(value: unknown): value is WorkflowID {
  return eventWorkflows.some((workflow) => workflow === value);
}

/** getWorkflowCatalog reads a bounded server catalog without probing Dagu. */
export async function getWorkflowCatalog(fetcher: Fetcher = fetch): Promise<WorkflowCatalog> {
  const response = await fetcher(catalogPath, requestOptions);
  if (!response.ok) throw failure();
  const wire = record(await response.json());
  if (wire.schema_version !== 1 || !catalogBinding(wire) || !Array.isArray(wire.workflows) ||
      wire.workflows.length !== eventWorkflows.length || !wire.workflows.every(isWorkflowID) ||
      new Set(wire.workflows).size !== eventWorkflows.length) throw failure();
  return wire as unknown as WorkflowCatalog;
}

function catalogBinding(wire: Record<string, unknown>): boolean {
  if (wire.blocker === 'source_unconfigured') {
    return wire.source_id === null && wire.definition_sha === null && wire.dispatch_enabled === false;
  }
  if (!isWorkflowOperationID(wire.source_id) || !isDefinition(wire.definition_sha)) return false;
  return wire.blocker === null && wire.dispatch_enabled === true ||
    wire.blocker === 'dispatch_disabled' && wire.dispatch_enabled === false;
}

/** createWorkflowDraft captures an immutable request after the operator chooses the exact workflow. */
export function createWorkflowDraft(source: string, workflow: WorkflowID, definition: string): WorkflowDraft {
  if (!isWorkflowOperationID(source) || !isWorkflowID(workflow) || !isDefinition(definition)) throw failure();
  return { source, workflow, definition, body: dispatchBody(newIdempotencyKey(), definition) };
}

function dispatchBody(key: string, definition: string): string {
  return JSON.stringify({ idempotency_key: key, scope: 'platform', expected_revision: definition });
}

/** readWorkflowDraft rejects corrupt local entries without silently replacing their key. */
export function readWorkflowDraft(stored: string): WorkflowDraft {
  if (stored.length > 2048) throw failure();
  const draft = record(JSON.parse(stored));
  if (!isWorkflowOperationID(draft.source) || !isWorkflowID(draft.workflow) || !isDefinition(draft.definition) ||
    typeof draft.body !== 'string' || (draft.operation !== undefined && !isWorkflowOperationID(draft.operation))) throw failure();
  const body = record(JSON.parse(draft.body));
  if (!isWorkflowOperationID(body.idempotency_key) || draft.body !== dispatchBody(body.idempotency_key, draft.definition)) throw failure();
  return draft as unknown as WorkflowDraft;
}

/** postWorkflowDraft makes exactly one user-initiated request with the original bytes. */
export async function postWorkflowDraft(draft: WorkflowDraft, csrf: string, fetcher: Fetcher = fetch): Promise<WorkflowReceipt> {
  if (!csrf || !isWorkflowID(draft.workflow)) throw failure();
  const response = await fetcher(`${catalogPath}/${draft.workflow}/runs`, {
    ...requestOptions, method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: draft.body,
  });
  if (response.status !== 200 && response.status !== 202) throw failure();
  const receipt = parseReceipt(await response.json());
  if (!matchesWorkflowDraft(receipt, draft)) throw failure();
  return receipt;
}

/** getWorkflowReceipt reads a saved receipt even if the catalog changed or dispatch is off. */
export async function getWorkflowReceipt(id: string, fetcher: Fetcher = fetch): Promise<WorkflowReceipt> {
  if (!isWorkflowOperationID(id)) throw failure();
  const response = await fetcher(`${historyPrefix}${id}`, requestOptions);
  if (!response.ok) throw failure();
  const receipt = parseReceipt(await response.json());
  if (receipt.operation_id !== id) throw failure();
  return receipt;
}

/** matchesWorkflowDraft checks server echo against the original local binding. */
export function matchesWorkflowDraft(receipt: WorkflowReceipt, draft: WorkflowDraft): boolean {
  return receipt.source_id === draft.source && receipt.workflow_id === draft.workflow && receipt.definition_sha === draft.definition &&
    (draft.operation === undefined || draft.operation === receipt.operation_id);
}

function parseReceipt(value: unknown): WorkflowReceipt {
  const v = record(value);
  if (!receiptBinding(v) || !receiptDisposition(v) || !validTime(v.created_at) || !validTime(v.updated_at) ||
    Date.parse(v.updated_at) < Date.parse(v.created_at)) throw failure();
  return v as unknown as WorkflowReceipt;
}

function receiptBinding(v: Record<string, unknown>): boolean {
  return v.schema_version === 1 && v.operation_type === 'operations.workflow.enqueue' && isWorkflowID(v.workflow_id) &&
    [v.operation_id, v.run_id, v.source_id].every(isWorkflowOperationID) && isDefinition(v.definition_sha) &&
    v.attempt_id === null && v.execution_status === 'unknown';
}

function receiptDisposition(v: Record<string, unknown>): boolean {
  switch (v.dispatch_state) {
    case 'acknowledged': return v.status === 'succeeded' && v.error_code === '';
    case 'armed': return v.status === 'running' && v.error_code === '';
    case 'unknown': return v.status === 'blocked' && v.error_code === 'WORKFLOW_DISPATCH_UNKNOWN';
    case 'not_sent': return v.status === 'queued' && v.error_code === '' || v.status === 'blocked' &&
      (v.error_code === 'WORKFLOW_CREDENTIAL_UNAVAILABLE' || v.error_code === 'WORKFLOW_REVISION_CHANGED' || v.error_code === 'WORKFLOW_AUTHORITY_CHANGED');
    default: return false;
  }
}

function validTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 19) === value.slice(0, 19);
}
