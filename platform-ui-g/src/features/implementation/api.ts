import type { Fetcher } from '../session/api';

export type ImplementationStageKind = 'organization' | 'deployment' | 'host_bootstrap' | 'agent_enrollment' | 'release' | 'license' | 'ingress' | 'backup' | 'observability' | 'ready';
export type ImplementationStageStatus = 'pending' | 'in_progress' | 'complete' | 'blocked' | 'failed';

/** ImplementationStage содержит только server-owned safe evidence code. */
export interface ImplementationStage {
  kind: ImplementationStageKind;
  status: ImplementationStageStatus;
  evidenceCode: string;
  observedAt?: string;
}

export interface DeploymentImplementation {
  deploymentID: string;
  displayName: string;
  hostID?: string;
  ready: boolean;
  cloudAccessReady: boolean;
  stages: ImplementationStage[];
}

export interface ImplementationProjection {
  organizationID: string;
  organizationStage: ImplementationStage;
  deployments: DeploymentImplementation[];
}

export interface EnrollmentTokenResult {
  tokenID: string;
  tokenAvailable: boolean;
  enrollmentToken?: string;
  expiresAt: string;
}

/** getImplementationProjection восстанавливает portal только из server state. */
export async function getImplementationProjection(organizationID: string, fetcher: Fetcher = fetch): Promise<ImplementationProjection> {
  const response = await fetcher(`/platform/implementation/v1/organizations/${encodeURIComponent(organizationID)}/projection`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('IMPLEMENTATION_PROJECTION_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isProjectionResponse(value)) throw new Error('IMPLEMENTATION_PROJECTION_UNAVAILABLE');
  return {
    organizationID: value.organization_id,
    organizationStage: mapStage(value.organization_stage),
    deployments: value.deployments.map((deployment) => ({
      deploymentID: deployment.deployment_id,
      displayName: deployment.display_name,
      hostID: deployment.host_id,
      ready: deployment.ready,
      cloudAccessReady: deployment.cloud_access_ready,
      stages: deployment.stages.map(mapStage),
    })),
  };
}

/** registerHost идемпотентен по единственному Host attachment Deployment. */
export async function registerHost(organizationID: string, deploymentID: string, name: string, csrfToken: string, fetcher: Fetcher = fetch): Promise<string> {
  const response = await fetcher(`/platform/hosts/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}/hosts`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify({ display_name: name }),
  });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('HOST_BOOTSTRAP_REJECTED');
  if (!response.ok) throw new Error('HOST_BOOTSTRAP_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isHostResponse(value)) throw new Error('HOST_BOOTSTRAP_UNAVAILABLE');
  return value.host_id;
}

/** issueEnrollmentToken принимает credential только в initial response.
 * Replay с тем же key возвращает metadata без token и не считается секретом. */
export async function issueEnrollmentToken(organizationID: string, deploymentID: string, hostID: string, idempotencyKey: string, csrfToken: string, fetcher: Fetcher = fetch): Promise<EnrollmentTokenResult> {
  const response = await fetcher(`/platform/hosts/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}/hosts/${encodeURIComponent(hostID)}/enrollment-token`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify({ expires_in_seconds: 1800, idempotency_key: idempotencyKey }),
  });
  if (!response.ok) throw new Error('AGENT_ENROLLMENT_TOKEN_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isEnrollmentTokenResponse(value)) throw new Error('AGENT_ENROLLMENT_TOKEN_UNAVAILABLE');
  return { tokenID: value.enrollment_token_id, tokenAvailable: value.token_available, enrollmentToken: value.enrollment_token, expiresAt: value.expires_at };
}

type StageResponse = { stage: ImplementationStageKind; status: ImplementationStageStatus; evidence_code: string; observed_at?: string };
type ProjectionResponse = { organization_id: string; organization_stage: StageResponse; deployments: Array<{ deployment_id: string; display_name: string; host_id?: string; ready: boolean; cloud_access_ready: boolean; stages: StageResponse[] }> };
type HostResponse = { host_id: string; agent_id: string; lifecycle_state: string; agent_status: string };
type EnrollmentTokenResponse = { enrollment_token_id: string; host_id: string; token_available: boolean; enrollment_token?: string; expires_at: string };

const stageKinds = new Set<ImplementationStageKind>(['organization', 'deployment', 'host_bootstrap', 'agent_enrollment', 'release', 'license', 'ingress', 'backup', 'observability', 'ready']);
const stageStatuses = new Set<ImplementationStageStatus>(['pending', 'in_progress', 'complete', 'blocked', 'failed']);

function mapStage(stage: StageResponse): ImplementationStage {
  return { kind: stage.stage, status: stage.status, evidenceCode: stage.evidence_code, observedAt: stage.observed_at };
}

function isStageResponse(value: unknown): value is StageResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.stage === 'string' && stageKinds.has(item.stage as ImplementationStageKind) && typeof item.status === 'string' && stageStatuses.has(item.status as ImplementationStageStatus) && typeof item.evidence_code === 'string' && (item.observed_at === undefined || typeof item.observed_at === 'string');
}

function isProjectionResponse(value: unknown): value is ProjectionResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.organization_id === 'string' && isStageResponse(item.organization_stage) && Array.isArray(item.deployments) && item.deployments.every((deployment) => {
    if (!deployment || typeof deployment !== 'object') return false;
    const record = deployment as Record<string, unknown>;
    return typeof record.deployment_id === 'string' && typeof record.display_name === 'string' && (record.host_id === undefined || typeof record.host_id === 'string') && typeof record.ready === 'boolean' && typeof record.cloud_access_ready === 'boolean' && Array.isArray(record.stages) && record.stages.every(isStageResponse);
  });
}

function isHostResponse(value: unknown): value is HostResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.host_id === 'string' && typeof item.agent_id === 'string' && typeof item.lifecycle_state === 'string' && typeof item.agent_status === 'string';
}

function isEnrollmentTokenResponse(value: unknown): value is EnrollmentTokenResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  if (typeof item.enrollment_token_id !== 'string' || typeof item.host_id !== 'string' || typeof item.token_available !== 'boolean' || typeof item.expires_at !== 'string') return false;
  const hasToken = Object.prototype.hasOwnProperty.call(item, 'enrollment_token');
  return item.token_available
    ? hasToken && typeof item.enrollment_token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(item.enrollment_token)
    : !hasToken;
}
