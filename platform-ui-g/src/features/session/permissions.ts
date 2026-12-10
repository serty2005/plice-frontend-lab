// Permission-строки синхронизированы вручную с константами
// platform-control/internal/platform/organization/membership.go (Permission enum).
// Backend остаётся единственным источником истины для role→permission матрицы;
// этот список только даёт type-safe имена для чтения caller_permissions.
export const PERMISSION = {
  ORGANIZATION_READ: 'organization.read',
  ORGANIZATION_MANAGE_MEMBERS: 'organization.manage_members',
  DEPLOYMENT_CREATE: 'deployment.create',
  DEPLOYMENT_UPDATE: 'deployment.update',
  DEPLOYMENT_RELEASE_CHANGE: 'deployment.release.change',
  DEPLOYMENT_UPDATE_POLICY_MANAGE: 'deployment.update_policy.manage',
  DEPLOYMENT_RELEASE_UPDATE_APPROVE: 'deployment.release_update.approve',
  DEPLOYMENT_RESTART: 'deployment.restart',
  DEPLOYMENT_BACKUP_CREATE: 'deployment.backup.create',
  DEPLOYMENT_RESTORE: 'deployment.restore',
  DEPLOYMENT_CREDENTIALS_ROTATE: 'deployment.credentials.rotate',
  DEPLOYMENT_DIAGNOSTICS: 'deployment.diagnostics.collect',
  DEPLOYMENT_CLOUD_ACCESS: 'deployment.cloud_access',
  DEPLOYMENT_CLOUD_SUPPORT_ACCESS: 'deployment.cloud_support_access',
  DEPLOYMENT_DECOMMISSION: 'deployment.decommission',
  HOST_ENROLL: 'host.enroll',
  HOST_REVOKE: 'host.revoke',
  HOST_READ: 'host.read',
  HOST_LABELS_UPDATE: 'host.labels.update',
  HOST_CAPACITY_UPDATE: 'host.capacity.update',
  HOST_VERIFICATION_READ: 'host.verification.read',
  HOST_VERIFICATION_RERUN: 'host.verification.rerun',
  HOST_SSH_ACCESS: 'host.ssh_access',
  HOST_DRAIN: 'host.drain',
  HOST_MAINTENANCE: 'host.maintenance',
  HOST_DEDICATION_UPDATE: 'host.dedication.update',
  HOST_RESERVATION_OVERRIDE: 'host.reservation.override',
  HOST_RECLAIM: 'host.reclaim',
  HOST_RETIRE: 'host.retire',
  HOST_RECONCILE: 'host.reconcile',
  INGRESS_READ: 'platform.ingress.read',
  INGRESS_MANAGE: 'platform.ingress.manage',
  SSH_CERTIFICATE_ISSUE: 'secrets.ssh_certificate.issue',
  BREAK_GLASS_MANAGE: 'secrets.break_glass.manage',
  LICENSE_MANAGE: 'license.manage',
  LICENSE_REQUEST: 'license.request',
  SUPPORT_GRANT: 'support.grant',
  SUPPORT_USE: 'support.use',
  RELEASE_PROMOTE: 'release.promote',
  PROVIDER_INFRASTRUCTURE_MANAGE: 'provider.infrastructure.manage',
} as const;

export type PermissionValue = (typeof PERMISSION)[keyof typeof PERMISSION];

/** hasPermission читает только server-projected caller_permissions — фронтенд не выводит роль→permission сам. */
export function hasPermission(permissions: readonly string[], permission: PermissionValue): boolean {
  return permissions.includes(permission);
}
