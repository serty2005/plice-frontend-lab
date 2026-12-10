import type { Fetcher } from '../session/api';

/** LicenseRequest сохраняет заявленные и отдельно утверждённые параметры без license credentials. */
export interface LicenseRequest {
  request_id: string;
  organization_id: string;
  deployment_id: string;
  organization_name?: string;
  deployment_name?: string;
  status: 'pending' | 'approved' | 'rejected';
  version: number;
  entitlements: Record<string, boolean>;
  issued_at?: string;
  expires_at?: string;
  comment: string;
  created_by: string;
  created_at: string;
  decision_reason?: string;
  decided_by?: string;
  decided_at?: string;
  approved_entitlements?: Record<string, boolean>;
  approved_issued_at?: string;
  approved_expires_at?: string;
  license_version?: number;
  operation_id?: string;
}

export interface LicenseRequestInput {
  entitlements: Record<string, boolean>;
  issued_at?: string;
  expires_at?: string;
  comment: string;
  idempotency_key: string;
}

export interface LicenseDecisionInput {
  decision: 'approved' | 'rejected';
  expected_version: number;
  idempotency_key: string;
  reason: string;
  entitlements?: Record<string, boolean>;
  issued_at?: string;
  expires_at?: string;
}

/** getLicenseRequests читает tenant список или авторитетную global очередь. */
export async function getLicenseRequests(organizationID?: string, deploymentID?: string, fetcher: Fetcher = fetch): Promise<LicenseRequest[]> {
  const response = await fetcher(requestPath(organizationID, deploymentID), { credentials: 'same-origin' });
  if (!response.ok) throw new Error('LICENSE_REQUESTS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('requests' in value) || !Array.isArray(value.requests) || !value.requests.every(isLicenseRequest)) throw new Error('LICENSE_REQUESTS_UNAVAILABLE');
  return value.requests;
}

/** createLicenseRequest не выдаёт grant; повтор неизвестного результата сохраняет исходный key и параметры. */
export async function createLicenseRequest(organizationID: string, deploymentID: string, input: LicenseRequestInput, csrfToken: string, fetcher: Fetcher = fetch): Promise<LicenseRequest> {
  return mutateRequest(requestPath(organizationID, deploymentID), input, csrfToken, fetcher);
}

/** decideLicenseRequest отправляет явные approved параметры, CAS версию и стабильный key. */
export async function decideLicenseRequest(requestID: string, input: LicenseDecisionInput, csrfToken: string, fetcher: Fetcher = fetch): Promise<LicenseRequest> {
  return mutateRequest(`/platform/licenses/v1/requests/${encodeURIComponent(requestID)}/decision`, input, csrfToken, fetcher);
}

async function mutateRequest(path: string, input: LicenseRequestInput | LicenseDecisionInput, csrfToken: string, fetcher: Fetcher): Promise<LicenseRequest> {
  const response = await fetcher(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(input) });
  if ([400, 401, 403, 404, 409].includes(response.status)) throw new Error('LICENSE_REQUEST_REJECTED');
  if (!response.ok) throw new Error('LICENSE_REQUESTS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('request' in value) || !isLicenseRequest(value.request)) throw new Error('LICENSE_REQUESTS_UNAVAILABLE');
  return value.request;
}

function requestPath(organizationID?: string, deploymentID?: string): string {
  return organizationID && deploymentID ? `/platform/licenses/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}/requests` : '/platform/licenses/v1/requests';
}

function isEntitlements(value: unknown): value is Record<string, boolean> {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every((enabled) => typeof enabled === 'boolean');
}

function isLicenseRequest(value: unknown): value is LicenseRequest {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return ['request_id', 'organization_id', 'deployment_id', 'comment', 'created_by'].every((field) => typeof row[field] === 'string')
    && ['pending', 'approved', 'rejected'].includes(row.status as string)
    && Number.isSafeInteger(row.version) && (row.version as number) > 0
    && typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at))
    && (row.issued_at === undefined && row.expires_at === undefined || typeof row.issued_at === 'string' && typeof row.expires_at === 'string' && Number.isFinite(Date.parse(row.issued_at)) && Number.isFinite(Date.parse(row.expires_at)) && Date.parse(row.expires_at) > Date.parse(row.issued_at))
    && isEntitlements(row.entitlements)
    && ['organization_name', 'deployment_name', 'decision_reason', 'decided_by', 'operation_id'].every((field) => row[field] === undefined || typeof row[field] === 'string')
    && ['decided_at', 'approved_issued_at', 'approved_expires_at'].every((field) => row[field] === undefined || typeof row[field] === 'string' && Number.isFinite(Date.parse(row[field] as string)))
    && (row.approved_entitlements === undefined || isEntitlements(row.approved_entitlements))
    && (row.license_version === undefined || Number.isSafeInteger(row.license_version) && (row.license_version as number) > 0);
}
