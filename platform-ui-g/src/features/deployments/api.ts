import type { Fetcher } from '../session/api';

/** Deployment — безопасная PlatformCP projection установленной RMS-системы. */
export interface Deployment {
  id: string;
  name: string;
  class: string;
  lifecycle: string;
  countryCode: string;
  hostname: string;
}

export interface CreateDeploymentInput { name: string; slug: string; class: string; countryCode: 'ID'; timezone: string; idempotencyKey: string; csrfToken: string; }

/** isValidDeploymentTimezone проверяет явный выбор; backend повторно проверяет собственную IANA базу. */
export function isValidDeploymentTimezone(value: string): boolean {
  if ((value !== 'UTC' && !value.includes('/')) || value.trim() !== value || value.length > 128) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; } catch { return false; }
}

/** cloudAccessFormAction is fixed by the Platform BFF contract; callers cannot supply a callback URL. */
export function cloudAccessFormAction(deploymentID: string): string {
  return `/platform/bff/v1/deployments/${encodeURIComponent(deploymentID)}/cloud-access`;
}

/** supportCloudAccessFormAction ведёт только в отдельный BFF support flow; callback определяет сервер. */
export function supportCloudAccessFormAction(deploymentID: string): string {
  return `/platform/bff/v1/deployments/${encodeURIComponent(deploymentID)}/support-cloud-access`;
}

/** getDeployments читает deployment registry только в выбранном organization scope. */
export async function getDeployments(organizationID: string, fetcher: Fetcher = fetch): Promise<Deployment[]> {
  const response = await fetcher(`/platform/deployments/v1/organizations/${encodeURIComponent(organizationID)}/deployments`, { credentials: 'same-origin' });
  if (!response.ok) throw new Error('DEPLOYMENTS_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isDeploymentsResponse(value)) throw new Error('DEPLOYMENTS_UNAVAILABLE');
  return value.deployments.map(mapDeployment);
}

/** createDeployment starts the server-authorized durable implementation workflow. */
export async function createDeployment(organizationID: string, input: CreateDeploymentInput, fetcher: Fetcher = fetch): Promise<Deployment> {
  const response = await fetcher(`/platform/deployments/v1/organizations/${encodeURIComponent(organizationID)}/deployments`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': input.csrfToken }, body: JSON.stringify({ display_name: input.name, deployment_slug: input.slug, deployment_class: input.class, country_code: input.countryCode, timezone: input.timezone, idempotency_key: input.idempotencyKey }) });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('DEPLOYMENT_CREATE_REJECTED');
  if (!response.ok) throw new Error('DEPLOYMENT_CREATE_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isDeploymentResponse(value)) throw new Error('DEPLOYMENT_CREATE_UNAVAILABLE');
  return mapDeployment(value);
}

type DeploymentsResponse = { deployments: DeploymentResponse[] };
type DeploymentResponse = { deployment_id: string; display_name: string; deployment_class: string; lifecycle_state: string; country_code: string; public_fqdn: string };

function mapDeployment(value: DeploymentResponse): Deployment {
  return { id: value.deployment_id, name: value.display_name, class: value.deployment_class, lifecycle: value.lifecycle_state, countryCode: value.country_code, hostname: value.public_fqdn };
}

function isDeploymentsResponse(value: unknown): value is DeploymentsResponse {
  return !!value && typeof value === 'object' && Array.isArray((value as { deployments?: unknown }).deployments) && (value as { deployments: unknown[] }).deployments.every(isDeploymentResponse);
}

function isDeploymentResponse(value: unknown): value is DeploymentResponse {
  return !!value && typeof value === 'object' && ['deployment_id', 'display_name', 'deployment_class', 'lifecycle_state', 'country_code', 'public_fqdn'].every((field) => typeof (value as Record<string, unknown>)[field] === 'string');
}
