import { useEffect, useState } from 'react';
import { getMemberships, type Membership, type Organization } from './api';
import { TeamPage } from './TeamPage';
import { LicensesPage } from '../licenses/LicensesPage';
import { HomePage } from '../overview/HomePage';
import { ServersPage } from '../servers/ServersPage';
import { DeploymentDetailPage } from '../deployments/DeploymentDetailPage';
import type { InvitationRole } from '../invitations/api';
import { hasPermission, PERMISSION } from '../session/permissions';
import { matchRoute } from '../../app/routes';
import { useI18n } from '../../shared/i18n/I18nProvider';

export type LoadState<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error' };

/** OrganizationsWorkspace показывает только server-authorized Organization projections. The
 * organization list/selection itself is now owned by PlatformApp (rendered as a picker in
 * AppShell's topbar, not repeated on every page) — this component only reacts to the already-
 * selected organizationID. */
export function OrganizationsWorkspace({ csrfToken, userID, emailVerified, canSupportCloud, platformAdmin, organizations, selectedOrganizationID, onOrganizationCreated, path, navigate, onCallerPermissionsChange, onCallerRolesChange }: {
  csrfToken: string;
  userID: string;
  emailVerified: boolean;
  canSupportCloud: boolean;
  platformAdmin: boolean;
  organizations: LoadState<Organization[]>;
  selectedOrganizationID: string;
  onOrganizationCreated: () => void;
  path: string;
  navigate: (path: string) => void;
  onCallerPermissionsChange: (permissions: string[]) => void;
  /** Роли текущего пользователя в выбранной организации — только для подписи в профиле. */
  onCallerRolesChange: (roles: string[]) => void;
}) {
  const { t } = useI18n();
  const [memberships, setMemberships] = useState<LoadState<Membership[]>>({ status: 'loading' });
  const [callerPermissions, setCallerPermissions] = useState<string[]>([]);
  const selectedOrganization = organizations.status === 'ready' ? organizations.value.find((organization) => organization.id === selectedOrganizationID) : undefined;

  useEffect(() => {
    if (!selectedOrganization) {
      setMemberships({ status: 'ready', value: [] });
      setCallerPermissions([]);
      onCallerPermissionsChange([]);
      onCallerRolesChange([]);
      return;
    }
    let stale = false;
    setMemberships({ status: 'loading' });
    setCallerPermissions([]);
    onCallerPermissionsChange([]);
    onCallerRolesChange([]);
    void getMemberships(selectedOrganizationID).then(
      (result) => {
        if (stale) return;
        setMemberships({ status: 'ready', value: result.memberships });
        setCallerPermissions(result.callerPermissions);
        onCallerPermissionsChange(result.callerPermissions);
        onCallerRolesChange(result.memberships.find((membership) => membership.userId === userID)?.roles ?? []);
      },
      () => {
        if (stale) return;
        setMemberships({ status: 'error' });
        setCallerPermissions([]);
        onCallerPermissionsChange([]);
        onCallerRolesChange([]);
      },
    );
    return () => { stale = true; };
  }, [selectedOrganization, userID]);

  return (
    <section className="organizations-workspace">
      {organizations.status === 'loading' && <p className="platform-description" role="status">{t('organizations.loading')}</p>}
      {organizations.status === 'error' && <p className="platform-description" role="alert">{t('organizations.unavailable')}</p>}
      {/* Пустой список организаций обрабатывает PlatformApp полноэкранным «Приветствием». */}
      {organizations.status === 'ready' && organizations.value.length === 0 && !emailVerified && <p className="platform-description">{t('organizations.verifyEmailFirst')}</p>}
      {selectedOrganization && memberships.status === 'loading' && <p className="platform-description" role="status">{t('memberships.loading')}</p>}
      {selectedOrganization && memberships.status === 'error' && <p className="platform-description" role="alert">{t('memberships.unavailable')}</p>}
      {selectedOrganization && memberships.status === 'ready' && renderPage(path, {
        organization: selectedOrganization,
        organizationID: selectedOrganizationID,
        csrfToken,
        userID,
        memberships,
        callerPermissions,
        canSupportCloud,
        platformAdmin,
        navigate,
      })}
    </section>
  );
}

interface PageContext {
  organization: Organization;
  organizationID: string;
  csrfToken: string;
  userID: string;
  memberships: LoadState<Membership[]>;
  callerPermissions: string[];
  // Глобальное право поддержки приходит из session отдельно от scoped memberships.
  canSupportCloud: boolean;
  platformAdmin: boolean;
  navigate: (path: string) => void;
}

/** renderPage выбирает routed-экран по текущему path (UI-06): каждая страница ниже сама
 * управляет своей загрузкой (organizationID/deploymentID), без общего refresh-счётчика. */
function renderPage(path: string, context: PageContext) {
  if (path.startsWith('/hosts/') || path.startsWith('/organizations/')) return <NoLicenseQueuePermission />;
  if (path === '/licenses') return <LicensesPage organizationID={context.organizationID} csrfToken={context.csrfToken} canRequest={hasPermission(context.callerPermissions, PERMISSION.LICENSE_REQUEST)} onNavigate={context.navigate} />;
  if (path === '/license-requests') return <NoLicenseQueuePermission />;
  if (path === '/team') return <TeamPage key={context.organizationID} organizationName={context.organization.name} userID={context.userID} organizationID={context.organizationID} csrfToken={context.csrfToken} memberships={context.memberships} roles={invitationRolesFor(context.callerPermissions)} />;
  const canOpenCloud = hasPermission(context.callerPermissions, PERMISSION.DEPLOYMENT_CLOUD_ACCESS);
  const matchedDeployment = matchRoute(path);
  if (matchedDeployment?.route.path === '/deployments/:id') {
    return <DeploymentDetailPage
      key={`${context.organizationID}:${matchedDeployment.params.id}`}
      organizationID={context.organizationID}
      deploymentID={matchedDeployment.params.id}
      permissions={context.callerPermissions}
      csrfToken={context.csrfToken}
      canOpenCloud={canOpenCloud}
      canSupportCloud={context.canSupportCloud}
      onNavigate={context.navigate}
    />;
  }
  const canCreateDeployment = false;
  const canRequestLicense = hasPermission(context.callerPermissions, PERMISSION.LICENSE_REQUEST);
  if (path === '/deployments') {
    return <ServersPage
      organizationID={context.organizationID}
      csrfToken={context.csrfToken}
      canCreateDeployment={canCreateDeployment}
      canOpenCloud={canOpenCloud}
      canSupportCloud={context.canSupportCloud}
      canRequestLicense={canRequestLicense}
      onNavigate={context.navigate}
    />;
  }
  return <HomePage
    organization={context.organization}
    csrfToken={context.csrfToken}
    canCreateDeployment={canCreateDeployment}
    canOpenCloud={canOpenCloud}
    canSupportCloud={context.canSupportCloud}
    canRequestLicense={canRequestLicense}
    onNavigate={context.navigate}
  />;
}

// Полный набор ролей соответствует ProviderAdmin (единственная роль с
// provider.infrastructure.manage — membership.go:allPermissions), суженный —
// CustomerAdmin (organization.manage_members + deployment.decommission
// одновременно держит только эта роль). Это сохраняет точное поведение backend
// AuthorizeInvitationCreate (invitation.go), которая сама авторизует по роли,
// а не по общему permission-каталогу; список тут — только UX-подсказка.
export function invitationRolesFor(callerPermissions: string[]): InvitationRole[] {
  if (hasPermission(callerPermissions, PERMISSION.PROVIDER_INFRASTRUCTURE_MANAGE)) {
    return ['PartnerAdmin', 'PartnerImplementer', 'CustomerAdmin', 'CustomerOperator', 'CustomerViewer'];
  }
  if (hasPermission(callerPermissions, PERMISSION.ORGANIZATION_MANAGE_MEMBERS) && hasPermission(callerPermissions, PERMISSION.DEPLOYMENT_DECOMMISSION)) {
    return ['CustomerAdmin', 'CustomerOperator', 'CustomerViewer'];
  }
  return [];
}

function NoLicenseQueuePermission() {
  const { t } = useI18n();
  return <p className="form-alert" role="alert">{t('licenseRequests.unavailable')}</p>;
}
