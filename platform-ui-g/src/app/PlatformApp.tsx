import { useEffect, useState } from 'react';
import { getSession, type SessionProfile } from '../features/session/api';
import { OrganizationsRegistry } from '../features/organizations/OrganizationsRegistry';
import { PlatformOverviewPage } from '../features/overview/PlatformOverviewPage';
import { MonitoringPage } from '../features/monitoring/MonitoringPage';
import { PlatformOperationsPage } from '../features/operations/PlatformOperationsPage';
import { LicenseRequestsQueue } from '../features/licenses/LicenseRequestsQueue';
import { DeploymentDetailPage } from '../features/deployments/DeploymentDetailPage';
import { useI18n } from '../shared/i18n/I18nProvider';
import { AppShell } from './AppShell';
import { NAV_ITEMS } from './Sidebar';
import { useRoute } from './useRoute';

const allowed = ['/platform-overview', '/organizations', '/platform-monitoring', '/platform-operations', '/license-requests'];
const deploymentRoute = '/organizations/:organizationID/deployments/:id';

/** Read-only public snapshot assembly; all unsupported routes remain unavailable. */
export function PlatformApp() {
  const { t } = useI18n();
  const route = useRoute();
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { void getSession().then(value => { if (value?.platformAdmin) setProfile(value); else setFailed(true); }, () => setFailed(true)); }, []);
  const matched = route.matched;
  const deployment = matched?.route.path === deploymentRoute ? matched.params : null;
  const navigate = (path: string) => { if (allowed.includes(path) || /^\/organizations\/[^/?]+\/deployments\/[^/?]+$/.test(path)) route.navigate(path); };
  if (!profile) return <main className="platform-shell"><p role={failed ? 'alert' : 'status'}>{t(failed ? 'session.unavailable' : 'session.loading')}</p></main>;
  return <AppShell mode="platform" navItems={NAV_ITEMS.filter(item => item.mode === 'platform' && allowed.includes(item.path))} activePath={route.path} onNavigate={navigate}
    session={{ email: profile.email, emailVerified: profile.emailVerified, roleLabel: '' }}>
    {route.path === '/platform-overview' && <PlatformOverviewPage onNavigate={navigate} />}
    {route.path === '/organizations' && <OrganizationsRegistry />}
    {route.path === '/platform-monitoring' && <MonitoringPage />}
    {route.path === '/platform-operations' && <PlatformOperationsPage userID={profile.userId} csrf={profile.csrfToken} />}
    {route.path === '/license-requests' && <LicenseRequestsQueue csrfToken={profile.csrfToken} onOpenDeployment={(organizationID, deploymentID) => navigate(`/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}`)} />}
    {deployment && <DeploymentDetailPage organizationID={deployment.organizationID} deploymentID={deployment.id} csrfToken={profile.csrfToken} canOpenCloud={false} canSupportCloud={false} permissions={profile.callerPermissions} onNavigate={navigate} backPath="/organizations" />}
    {!allowed.includes(route.path) && !deployment && <p role="alert">{t('session.unavailable')}</p>}
  </AppShell>;
}
