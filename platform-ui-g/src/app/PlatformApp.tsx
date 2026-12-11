import { useCallback, useEffect, useState } from 'react';
import { getSession, logout, type SessionProfile } from '../features/session/api';
import { useOrganizationDirectory } from '../features/organizations/useOrganizationDirectory';
import { OrganizationsRegistry } from '../features/organizations/OrganizationsRegistry';
import { WelcomePage } from '../features/organizations/WelcomePage';
import { DeploymentDetailPage } from '../features/deployments/DeploymentDetailPage';
import { LicenseRequestsQueue } from '../features/licenses/LicenseRequestsQueue';
import { hasPermission, PERMISSION } from '../features/session/permissions';
import { OrganizationsWorkspace } from '../features/organizations/OrganizationsWorkspace';
import { InvitationAcceptance } from '../features/invitations/InvitationAcceptance';
import { capturePendingInvitationToken, clearPendingInvitationToken, subscribePendingInvitationToken } from '../features/invitations/pending';
import { useI18n } from '../shared/i18n/I18nProvider';
import { PliceMark } from '../shared/brand/PliceMark';
import { AppShell } from './AppShell';
import { LanguageMenu } from './ShellMenus';
import { NAV_ITEMS, shellModeFor, visibleNavItems } from './Sidebar';
import { roleLabelKeys } from './roles';
import { useRoute } from './useRoute';
import { PlatformOverviewPage } from '../features/overview/PlatformOverviewPage';
import { PlatformOperationsPage } from '../features/operations/PlatformOperationsPage';
import { MonitoringPage } from '../features/monitoring/MonitoringPage';

type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; profile: SessionProfile }
  | { status: 'unavailable' };

/** PlatformApp задаёт стабильную оболочку для последующих platform workflow. */
export function PlatformApp() {
  const { t } = useI18n();
  const route = useRoute();
  const search = window.location.search;
  const [session, setSession] = useState<SessionState>({ status: 'loading' });
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingInvitation, setPendingInvitation] = useState(capturePendingInvitationToken);
  const [selectedOrganizationID, setSelectedOrganizationID] = useState('');
  const [organizationRefresh, setOrganizationRefresh] = useState(0);
  const [callerPermissions, setCallerPermissions] = useState<string[]>([]);
  const [callerRoles, setCallerRoles] = useState<string[]>([]);
  const directoryEnabled = session.status === 'authenticated'
    && shellModeFor(route.path, session.profile.platformAdmin, search) === 'customer'
    && route.path !== '/platform-overview' && route.path !== '/platform-operations' && route.path !== '/platform-monitoring';
  const selectDefaultOrganization = useCallback((id: string) => setSelectedOrganizationID((current) => current || id), []);
  const directory = useOrganizationDirectory(directoryEnabled, session.status === 'authenticated' ? session.profile.userId : '', organizationRefresh, selectedOrganizationID, selectDefaultOrganization);
  const organizations = directory.organizations;

  const loadSession = () => {
    setSession({ status: 'loading' });
    void getSession().then(
      (profile) => setSession(profile ? { status: 'authenticated', profile } : { status: 'anonymous' }),
      () => setSession({ status: 'unavailable' }),
    );
  };

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => subscribePendingInvitationToken(setPendingInvitation), []);

  // Старый URL глобальной очереди сохраняется как redirect; mode=customer выбирает клиентский экран.
  useEffect(() => {
    if (session.status !== 'authenticated' || !session.profile.platformAdmin || route.path !== '/licenses' || new URLSearchParams(window.location.search).get('mode') === 'customer') return;
    window.history.replaceState(null, '', '/license-requests');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, [session.status, route.path, search]);

  // Прямой URL организации в режиме платформы задаёт и scope выхода в клиентский режим.
  useEffect(() => {
    const id = route.params.organizationID;
    if (session.status !== 'authenticated' || !session.profile.platformAdmin || !id || selectedOrganizationID === id) return;
    setCallerPermissions([]);
    setCallerRoles([]);
    setSelectedOrganizationID(id);
  }, [route.params.organizationID, session.status, selectedOrganizationID]);

  useEffect(() => {
    document.title = route.matched ? `${t(route.matched.route.titleKey)} · ${t('app.productName')}` : t('app.title');
  }, [route.matched, t]);

  const signIn = () => {
    window.location.assign('/platform/bff/v1/login');
  };

  const signOut = async () => {
    if (session.status !== 'authenticated') return;
    setIsLoggingOut(true);
    try {
      await logout(session.profile.csrfToken);
      setCallerPermissions([]);
      setCallerRoles([]);
      setSelectedOrganizationID('');
      setSession({ status: 'anonymous' });
    } catch {
      setSession({ status: 'unavailable' });
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (session.status === 'authenticated') {
    const platformAdmin = session.profile.platformAdmin;
    const globalPermissions = platformAdmin ? session.profile.callerPermissions : [];
    const effectivePermissions = [...new Set([...callerPermissions, ...globalPermissions])];
    // Режим платформы определяется глобальной страницей; клиентский каркас — всё остальное.
    const mode = shellModeFor(route.path, platformAdmin, window.location.search);
    const globalPage = mode === 'platform';
    const matched = route.matched;
    const navItems = globalPage ? visibleNavItems(NAV_ITEMS, globalPermissions, true, 'platform') : visibleNavItems(NAV_ITEMS, effectivePermissions, platformAdmin, 'customer');
    const roleLabel = roleLabelKeys({ mode, platformAdmin, roles: callerRoles }).map((key) => t(key)).join(', ');
    const selectOrganization = (id: string) => { setCallerPermissions([]); setCallerRoles([]); setSelectedOrganizationID(id); };
    const invitation = pendingInvitation ? <InvitationAcceptance key={pendingInvitation} token={pendingInvitation} csrfToken={session.profile.csrfToken} emailVerified={session.profile.emailVerified} onAccepted={() => {
      clearPendingInvitationToken(pendingInvitation);
      setPendingInvitation((current) => current === pendingInvitation ? '' : current);
      setOrganizationRefresh((value) => value + 1);
    }} onDismiss={() => {
      clearPendingInvitationToken(pendingInvitation);
      setPendingInvitation((current) => current === pendingInvitation ? '' : current);
    }} /> : null;

    // Первый вход без организаций — полноэкранное «Приветствие», затем мастер запуска сервера.
    if (!globalPage && route.path !== '/platform-overview' && route.path !== '/platform-operations' && route.path !== '/platform-monitoring' && organizations.status === 'ready' && organizations.value.length === 0) {
      return <WelcomePage
        csrfToken={session.profile.csrfToken}
        email={session.profile.email}
        emailVerified={session.profile.emailVerified}
        signingOut={isLoggingOut}
        onSignOut={() => void signOut()}
        onCreated={(organization) => {
          selectOrganization(organization.id);
          setOrganizationRefresh((value) => value + 1);
          route.navigate('/deployments');
        }}
      >{invitation}</WelcomePage>;
    }

    return (
      <AppShell
        mode={mode}
        navItems={navItems}
        activePath={route.path}
        onNavigate={route.navigate}
        session={{ email: session.profile.email, emailVerified: session.profile.emailVerified, roleLabel }}
        modeAction={platformAdmin ? (globalPage ? { label: t('shell.toCustomerMode'), onSelect: () => route.navigate('/') } : { label: t('shell.toPlatformMode'), onSelect: () => route.navigate('/platform-overview') }) : undefined}
        onExitPlatformMode={() => route.navigate('/')}
        onSignOut={() => void signOut()}
        signingOut={isLoggingOut}
        organizationDirectory={directory}
        selectedOrganizationID={selectedOrganizationID}
        onSelectOrganization={selectOrganization}
      >
        {invitation}
        {globalPage ? <>
          {route.path === '/platform-overview' && <PlatformOverviewPage onNavigate={route.navigate} />}
          {route.path === '/platform-operations' && <PlatformOperationsPage key={session.profile.userId} userID={session.profile.userId} csrf={session.profile.csrfToken} />}
          {route.path === '/platform-monitoring' && <MonitoringPage key={session.profile.userId} />}
          {route.path === '/organizations' && <OrganizationsRegistry />}
          {route.path === '/license-requests' && (hasPermission(globalPermissions, PERMISSION.LICENSE_MANAGE) ? <LicenseRequestsQueue csrfToken={session.profile.csrfToken} onOpenDeployment={(organizationID, deploymentID) => { selectOrganization(organizationID); route.navigate(`/organizations/${encodeURIComponent(organizationID)}/deployments/${encodeURIComponent(deploymentID)}`); }} /> : <p className="form-alert" role="alert">{t('licenseRequests.unavailable')}</p>)}
          {matched?.route.path === '/organizations/:organizationID/deployments/:id' && <DeploymentDetailPage organizationID={matched.params.organizationID} deploymentID={matched.params.id} csrfToken={session.profile.csrfToken} canOpenCloud={false} canSupportCloud={false} permissions={globalPermissions} onNavigate={route.navigate} backPath="/organizations" />}
        </> : route.path === '/platform-monitoring' ? <p role="alert">{t('monitoring.unavailable')}</p> : route.path === '/platform-operations' ? <p role="alert">{t('operationsFeed.unavailable')}</p> : route.path === '/platform-overview' ? <p role="alert">{t('platformOverview.unavailable')}</p> : <OrganizationsWorkspace
          key={`${session.profile.userId}:${selectedOrganizationID}`}
          csrfToken={session.profile.csrfToken}
          userID={session.profile.userId}
          emailVerified={session.profile.emailVerified}
          canSupportCloud={hasPermission(globalPermissions, PERMISSION.DEPLOYMENT_CLOUD_SUPPORT_ACCESS)}
          platformAdmin={platformAdmin}
          organizations={organizations}
          selectedOrganizationID={selectedOrganizationID}
          onOrganizationCreated={() => setOrganizationRefresh((value) => value + 1)}
          path={route.path}
          navigate={route.navigate}
          onCallerPermissionsChange={setCallerPermissions}
          onCallerRolesChange={setCallerRoles}
        />}
      </AppShell>
    );
  }

  return (
    <main className="platform-shell">
      <section className="platform-panel" aria-labelledby="platform-title">
        <div className="platform-panel-language"><LanguageMenu /></div>
        <p className="platform-kicker"><PliceMark className="platform-kicker-mark" />{t('app.productName')}</p>
        <h1 id="platform-title">{t('app.title')}</h1>
        {session.status === 'loading' && <p className="platform-description" role="status">{t('session.loading')}</p>}
        {session.status === 'anonymous' && (
          <div className="platform-session">
            <p className="platform-description">{t('session.signInDescription')}</p>
            {pendingInvitation && <p className="platform-description">{t('invitationAcceptance.signInFirst')}</p>}
            <button className="platform-primary-action" type="button" onClick={signIn}>{t('session.signIn')}</button>
          </div>
        )}
        {session.status === 'unavailable' && (
          <div className="platform-session" role="alert">
            <p className="platform-description">{t('session.unavailable')}</p>
            <button className="platform-secondary-action" type="button" onClick={loadSession}>{t('session.retry')}</button>
          </div>
        )}
      </section>
    </main>
  );
}
