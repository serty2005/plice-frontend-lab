import { useEffect, useRef, useState } from 'react';
import { activateEmployee, archiveEmployee, archiveRole, createEmployee, createRole, listEmployees, listRoles, rotateEmployeePIN, suspendEmployee, updateEmployee, updateRole } from './';
import { listRestaurants } from '../organization';
import { setEmployeeCloudCredentials } from '../auth';
import { Employee, Role } from './';
import { Restaurant } from '../organization';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { hasEntitlement } from '../../shared/licenseModules';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import Button from '../../shared/ui/Button';
import EmptyState from '../../shared/ui/EmptyState';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Tabs from '../../shared/ui/Tabs';
import Toast, { useToast } from '../../shared/ui/Toast';
import EmployeesPanel from './EmployeesPanel';
import RolesPanel from './RolesPanel';
import {
  buildCreateEmployeePayload,
  buildCreateRolePayload,
  buildUpdateEmployeePayload,
  buildUpdateRolePayload,
  type EmployeeCreateFormValues,
  type EmployeeUpdateFormValues,
  type RoleFormValues,
  type RoleUpdateValues,
} from './staffForms';

type RouteStatus = 'loading' | 'ready' | 'blocked';
type StaffTab = 'employees' | 'roles';

type StaffPageProps = {
  entitlements: Record<string, boolean>;
  view?: StaffTab;
};

// StaffPage связывает tenant-level роли и сотрудников POS Edge. Видимость элементов здесь
// остаётся UX-слоем; Cloud operator auth/RBAC по-прежнему проверяет backend middleware.
export default function StaffPage({ entitlements, view }: StaffPageProps) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const mutating = useRef(false);
  const mounted = useRef(false);
  const { toastMessage, showToast } = useToast();
  const { identity } = useUserProfile();
  // Restore архивного сотрудника — узкое право cloud.employees.restore (POS-164),
  // намеренно НЕ объединяется с organization.manage: обычный tenant-wide admin
  // без этого права restore не видит и не может выполнить (см. docs/backend/CLOUD-AUTH-RBAC.md).
  const canRestoreEmployees = Boolean(identity?.employees_restore);
  const [activeTab, setActiveTab] = useState<StaffTab>(view ?? 'employees');
  useEffect(() => { if (view) setActiveTab(view); }, [view]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [status, setStatus] = useState<RouteStatus>('loading');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const reload = async () => {
    const [nextRoles, nextEmployees, nextRestaurants] = await Promise.all([
      listRoles(),
      listEmployees(),
      listRestaurants(),
    ]);
    setRoles(nextRoles);
    setEmployees(nextEmployees);
    setRestaurants(nextRestaurants);
  };

  const loadInitial = async () => {
    setStatus('loading');
    setError(null);
    try {
      await reload();
      setStatus('ready');
    } catch (nextError) {
      setStatus('blocked');
      setError(nextError);
    }
  };

  useEffect(() => {
    mounted.current = true;
    void loadInitial();
    return () => { mounted.current = false; };
  }, []);

  const mutate = async (action: () => Promise<void>, successMessage: string, reloadOnError = false) => {
    if (mutating.current) return false;
    mutating.current = true;
    setLoading(true);
    setError(null);
    let persisted = false;
    try {
      await action();
      persisted = true;
      // Закрытый route не начинает новые чтения после позднего ответа mutation.
      if (!mounted.current) return true;
      await reload();
      showToast(successMessage);
      return true;
    } catch (nextError) {
      if (!mounted.current) return persisted;
      if (reloadOnError) {
        try {
          await reload();
        } catch {
          // Исходная mutation-ошибка точнее описывает частично выполненный create flow.
        }
      }
      setError(nextError);
      // Успешную команду не повторяем из-за сбоя последующего GET: это особенно
      // важно для PIN/credentials и отдельных изменений прав.
      return persisted;
    } finally {
      mutating.current = false;
      setLoading(false);
    }
  };

  const retryRead = async () => {
    if (mutating.current) return;
    mutating.current = true;
    setLoading(true);
    try { await reload(); setError(null); }
    catch (nextError) { setError(nextError); }
    finally { mutating.current = false; setLoading(false); }
  };

  return (
    <section className="staff-page flex min-h-0 flex-col gap-4">
      <h2 className="sr-only">{t(view === 'roles' ? 'staff.roles.title' : 'staff.pageTitle')}</h2>

      {!view ? <Tabs
        tabs={[
          { id: 'employees', label: t('staff.tabs.employees') },
          { id: 'roles', label: t('staff.tabs.roles') },
        ]}
        activeId={activeTab}
        onChange={(id) => requestNavigation(() => setActiveTab(id as StaffTab))}
      /> : null}

      {status === 'loading' ? <LoadingSkeleton cards={3} className="grid gap-3 lg:grid-cols-3" /> : null}
      {status === 'blocked' ? (
        <div className="space-y-3">
          <SafeErrorBanner error={error} />
          <EmptyState title={t('staff.blockedTitle')} description={t('staff.blockedDescription')} />
          <Button onClick={() => void loadInitial()}>{t('staff.actions.retry')}</Button>
        </div>
      ) : null}
      {status === 'ready' && activeTab === 'employees' ? (
        <EmployeesPanel
          employees={employees}
          roles={roles}
          restaurants={restaurants}
          defaultRestaurantId=""
          loading={loading}
          error={error}
          telegramWorkerEnabled={hasEntitlement(entitlements, 'telegram-worker')}
          canRestoreEmployees={canRestoreEmployees}
          onCreate={async (values: EmployeeCreateFormValues) => {
            let created: Employee | null = null;
            await mutate(async () => { created = await createEmployee(buildCreateEmployeePayload(values)); }, t('staff.toast.employeeCreated'), true);
            // Если reload упал после успешного create, UI продолжает с известным
            // employee ID, чтобы credentials retry не создавал дубликат.
            return created;
          }}
          onUpdate={async (id: string, values: EmployeeUpdateFormValues) => {
            let stored: Employee | null = null;
            await mutate(async () => {
              stored = await updateEmployee(id, buildUpdateEmployeePayload(values));
              const saved = stored;
              setEmployees(current => current.map(employee => employee.id === id ? saved : employee));
            }, t('staff.toast.employeeUpdated'));
            return stored;
          }}
          onSuspend={(id: string) => mutate(async () => {
            await suspendEmployee(id);
          }, t('staff.toast.employeeSuspended'))}
          onActivate={(id: string) => mutate(async () => {
            await activateEmployee(id);
          }, t('staff.toast.employeeActivated'))}
          onRestore={(id: string) => mutate(async () => {
            await activateEmployee(id);
          }, t('staff.toast.employeeRestored'))}
          onArchive={(id: string) => mutate(async () => {
            await archiveEmployee(id);
          }, t('staff.toast.employeeArchived'))}
          onRotatePin={(id: string, pin: string) => mutate(async () => {
            await rotateEmployeePIN(id, pin.trim());
          }, t('staff.toast.pinRotated'))}
          onSetCloudCredentials={(id: string, login: string, password: string) => mutate(async () => {
            await setEmployeeCloudCredentials(id, login.trim(), password, true);
          }, t('staff.toast.cloudCredentialsUpdated'))}
        />
      ) : null}
      {status === 'ready' && activeTab === 'roles' ? (
        <RolesPanel
          key={identity?.employee_id ?? 'anonymous'}
          roles={roles}
          allowedCapabilities={Object.keys(entitlements).filter(id => entitlements[id])}
          employees={employees}
          loading={loading}
          error={error}
          onCreate={(values: RoleFormValues) => mutate(async () => {
            await createRole(buildCreateRolePayload(values));
          }, t('staff.toast.roleCreated'))}
          onUpdate={(id: string, values: RoleUpdateValues) => mutate(async () => {
            const stored = await updateRole(id, buildUpdateRolePayload(values));
            setRoles(current => current.map(role => role.id === id ? stored : role));
          }, t('staff.toast.roleUpdated'))}
          onArchive={(id: string) => mutate(async () => {
            await archiveRole(id);
          }, t('staff.toast.roleArchived'))}
        />
      ) : null}
      {status === 'ready' && Boolean(error) ? <div><Button variant="secondary" disabled={loading} onClick={() => requestNavigation(() => void retryRead())}>{t('staff.actions.retry')}</Button></div> : null}
      <Toast message={toastMessage} />
    </section>
  );
}
