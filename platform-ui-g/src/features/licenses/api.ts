import type { Fetcher } from '../session/api';

/** LicenseIntent использует канонические module IDs License Server и явный срок. */
export interface LicenseIntent {
  status: 'active' | 'revoked';
  entitlements: Record<string, boolean>;
  issued_at: string;
  expires_at: string;
}

export const licenseModuleIDs = ['cloud-subscription', 'table-mode', 'kitchen-mode', 'waiter-space', 'telegram-worker', 'ticket-mode', 'guests', 'delivery'];

/** isLicenseActivated проверяет именно утверждённую версию, а не ACK операции. */
export function isLicenseActivated(snapshot: DeploymentLicenseState | null, version: number): boolean {
  return snapshot?.configured === true && snapshot.desired.status === 'active' && snapshot.reconciled && snapshot.desired_version === version && snapshot.observed_version === version && snapshot.observed_status === 'active';
}

/** DeploymentLicenseState различает отсутствие настройки и ожидаемое/наблюдаемое состояние. */
export type DeploymentLicenseState = { configured: false } | { configured: true; desired: LicenseIntent; desired_version: number; observed_version: number; observed_status: string; reconciled: boolean };

/** getDeploymentLicense читает safe desired/observed state без License credentials. */
export async function getDeploymentLicense(organizationID: string, deploymentID: string, fetcher: Fetcher = fetch): Promise<DeploymentLicenseState> {
  const response = await fetcher(licensePath(organizationID, deploymentID), { credentials: 'same-origin' });
  if (!response.ok) throw new Error('LICENSE_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !('configured' in value) || typeof value.configured !== 'boolean') throw new Error('LICENSE_UNAVAILABLE');
  if (!value.configured) return { configured: false };
  const record = value as Record<string, unknown>;
  const desired = record.desired as Record<string, unknown> | undefined;
  if (!desired || (desired.status !== 'active' && desired.status !== 'revoked') || typeof desired.issued_at !== 'string' || typeof desired.expires_at !== 'string' || !Number.isFinite(Date.parse(desired.issued_at)) || !Number.isFinite(Date.parse(desired.expires_at)) || !desired.entitlements || typeof desired.entitlements !== 'object' || Array.isArray(desired.entitlements) || !Object.values(desired.entitlements).every((enabled) => typeof enabled === 'boolean') || !Number.isSafeInteger(record.desired_version) || (record.desired_version as number) < 1 || !Number.isSafeInteger(record.observed_version) || (record.observed_version as number) < 0 || typeof record.observed_status !== 'string' || typeof record.reconciled !== 'boolean') throw new Error('LICENSE_UNAVAILABLE');
  return record as DeploymentLicenseState;
}

/** setDeploymentLicense запускает audited reconcile; повтор exact intent не меняет версию. */
export async function setDeploymentLicense(organizationID: string, deploymentID: string, intent: LicenseIntent, csrfToken: string, fetcher: Fetcher = fetch): Promise<{ operationID: string; licenseVersion: number }> {
  const response = await fetcher(licensePath(organizationID, deploymentID), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(intent) });
  if ([400, 401, 403].includes(response.status)) throw new Error('LICENSE_REQUEST_REJECTED');
  if (!response.ok) throw new Error('LICENSE_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object') throw new Error('LICENSE_UNAVAILABLE');
  const result = value as Record<string, unknown>;
  if (result.status !== 'pending' || typeof result.operation_id !== 'string' || typeof result.license_version !== 'number' || !Number.isSafeInteger(result.license_version) || result.license_version < 1) throw new Error('LICENSE_UNAVAILABLE');
  return { operationID: result.operation_id, licenseVersion: result.license_version };
}

function licensePath(organizationID: string, deploymentID: string): string { return `/platform/licenses/v1/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}/license`; }
