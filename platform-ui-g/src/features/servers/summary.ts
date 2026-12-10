import { getDeployments, type Deployment } from '../deployments/api';
import { getFleetNodes, type FleetNode } from '../fleet/api';
import { getImplementationProjection, type DeploymentImplementation, type ImplementationStage } from '../implementation/api';
import { buildLaunchProgress, type LaunchProgress } from '../implementation/launchSteps';
import { getDeploymentLicense, type DeploymentLicenseState } from '../licenses/api';
import type { Fetcher } from '../session/api';

/** ServerState — человеческое состояние сервера для списков; выводится только из server projection. */
export type ServerState = 'running' | 'launching' | 'attention' | 'maintenance' | 'decommissioning' | 'decommissioned' | 'draft';

/** DeviceCounts считает только активные Edge-наблюдения; «синхронизировано» — sync_health=healthy. */
export interface DeviceCounts { total: number; synced: number; stale: number }

export interface LicenseExpiry { expiresAt: string; daysLeft: number; expired: boolean }

/** ServerSummary объединяет safe projections одного сервера; null означает ошибку чтения, а не отсутствие данных. */
export interface ServerSummary {
  deployment: Deployment;
  implementation?: DeploymentImplementation;
  launch?: LaunchProgress;
  state: ServerState;
  devices: DeviceCounts | null;
  license: DeploymentLicenseState | null;
  backup?: ImplementationStage;
}

/** Порог «лицензия скоро истекает» для блока «Требует внимания». */
export const LICENSE_WARNING_DAYS = 14;

/** serverState сводит lifecycle, пять шагов запуска и серверный cloud_access_ready.
 * «Работает» означает только подтверждённый платформой доступ к Cloud, а не локальный вывод готовности. */
export function serverState(deployment: Deployment, implementation: DeploymentImplementation | undefined): ServerState {
  if (deployment.lifecycle === 'decommissioned') return 'decommissioned';
  if (deployment.lifecycle === 'decommissioning') return 'decommissioning';
  if (deployment.lifecycle === 'maintenance') return 'maintenance';
  if (deployment.lifecycle === 'draft') return 'draft';
  if (!implementation) return deployment.lifecycle === 'active' ? 'attention' : 'launching';
  const launch = buildLaunchProgress(implementation.stages, false);
  if (!launch.finished) return launch.steps.some((step) => step.status === 'blocked') ? 'attention' : 'launching';
  return implementation.cloudAccessReady ? 'running' : 'attention';
}

export function deviceCounts(nodes: FleetNode[]): DeviceCounts {
  const active = nodes.filter((node) => node.lifecycle_state === 'active');
  const synced = active.filter((node) => node.sync_health === 'healthy').length;
  return { total: active.length, synced, stale: active.filter((node) => node.sync_health === 'stale').length };
}

/** licenseExpiry читает срок только у заданной активной лицензии; дни округляются вверх. */
export function licenseExpiry(license: DeploymentLicenseState | null, now: Date): LicenseExpiry | undefined {
  if (!license?.configured || license.desired.status !== 'active') return undefined;
  const expires = Date.parse(license.desired.expires_at);
  if (!Number.isFinite(expires)) return undefined;
  const daysLeft = Math.ceil((expires - now.getTime()) / 86_400_000);
  return { expiresAt: license.desired.expires_at, daysLeft, expired: expires <= now.getTime() };
}

const backupAttentionEvidence = new Set(['backup.latest_failed', 'backup.verification_stale', 'backup.operation_failed', 'backup.operation_blocked']);

/** backupFreshness различает подтверждённую копию, проблему и отсутствие данных (например, во время запуска). */
export function backupFreshness(stage: ImplementationStage | undefined): 'fresh' | 'attention' | 'unknown' {
  if (!stage) return 'unknown';
  if (stage.status === 'complete') return 'fresh';
  return backupAttentionEvidence.has(stage.evidenceCode) || stage.status === 'failed' ? 'attention' : 'unknown';
}

export type AttentionKind = 'launch_blocked' | 'license_expired' | 'license_expiring' | 'devices_stale' | 'backup_failed';
export interface AttentionItem { kind: AttentionKind; summary: ServerSummary; days?: number; count?: number; date?: string }

/** attentionItems собирает только то, на что клиент может повлиять или о чём должен знать. */
export function attentionItems(summaries: ServerSummary[], now: Date): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const summary of summaries) {
    if (summary.state === 'decommissioned' || summary.state === 'decommissioning') continue;
    if (summary.launch && !summary.launch.finished && summary.launch.steps.some((step) => step.status === 'blocked')) items.push({ kind: 'launch_blocked', summary });
    const expiry = licenseExpiry(summary.license, now);
    if (expiry?.expired) items.push({ kind: 'license_expired', summary, date: expiry.expiresAt });
    else if (expiry && expiry.daysLeft <= LICENSE_WARNING_DAYS) items.push({ kind: 'license_expiring', summary, days: expiry.daysLeft, date: expiry.expiresAt });
    if (summary.devices && summary.devices.stale > 0) items.push({ kind: 'devices_stale', summary, count: summary.devices.stale });
    if (summary.launch?.finished && backupFreshness(summary.backup) === 'attention') items.push({ kind: 'backup_failed', summary });
  }
  return items;
}

/** mapLimited выполняет запросы по серверам с ограниченной параллельностью (решение владельца №4). */
async function mapLimited<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** loadServerSummaries читает реестр и projection организации, затем fleet и лицензию каждого сервера.
 * Ошибка чтения одного сервера даёт null в его поле, а не пустое значение и не падение всей страницы. */
export async function loadServerSummaries(organizationID: string, fetcher: Fetcher = fetch): Promise<ServerSummary[]> {
  const [deployments, projection] = await Promise.all([
    getDeployments(organizationID, fetcher),
    getImplementationProjection(organizationID, fetcher).catch(() => undefined),
  ]);
  return mapLimited(deployments, 4, async (deployment) => {
    const implementation = projection?.deployments.find((item) => item.deploymentID === deployment.id);
    const removed = deployment.lifecycle === 'decommissioned';
    const [nodes, license] = await Promise.all([
      removed ? Promise.resolve<FleetNode[] | null>([]) : getFleetNodes(organizationID, deployment.id, fetcher).catch(() => null),
      removed ? Promise.resolve<DeploymentLicenseState | null>(null) : getDeploymentLicense(organizationID, deployment.id, fetcher).catch(() => null),
    ]);
    return {
      deployment,
      implementation,
      launch: implementation ? buildLaunchProgress(implementation.stages, false) : undefined,
      state: serverState(deployment, implementation),
      devices: nodes ? deviceCounts(nodes) : null,
      license,
      backup: implementation?.stages.find((stage) => stage.kind === 'backup'),
    };
  });
}
