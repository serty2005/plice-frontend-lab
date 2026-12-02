import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Employee, Role } from './';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { apiBase } from '../../shared/api/client';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button from '../../shared/ui/Button';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import PermissionEditor from './PermissionEditor';
import PermissionOverviewGrid from './PermissionOverviewGrid';
import RoleFilter from './RoleFilter';
import { readRoleColumns, roleColumnsStorageKey, roleFamilyIds } from './roleFilters';
import { roleProfiles, type RoleProfileId } from './roleProfiles';
import { selectVisiblePermissions } from './permissionCatalog';
import { defaultRoleValues, parsePermissionIds, type RoleFormValues, type RoleUpdateValues } from './staffForms';

type Props = {
  roles: Role[];
  allowedCapabilities: readonly string[];
  employees: Employee[];
  loading: boolean;
  error: unknown;
  onCreate: (values: RoleFormValues) => Promise<boolean>;
  onUpdate: (id: string, values: RoleUpdateValues) => Promise<boolean>;
  onArchive: (id: string) => Promise<boolean>;
};

// Роли находятся в колонках, группы прав раскрываются вертикально. Изменение
// одного права отправляет delta; сохранённый JSON изменяет только backend.
export default function RolesPanel({ roles, allowedCapabilities, employees, loading, error, onCreate, onUpdate, onArchive }: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile();
  const storageKey = identity?.employee_id ? roleColumnsStorageKey(apiBase, identity.employee_id) : null;
  const [selection, setSelection] = useState(() => ({ key: storageKey, ids: readRoleColumns(storageKey) }));
  // При смене актора старый выбор никогда не используется, даже до remount панели.
  const savedIds = selection.key === storageKey ? selection.ids : readRoleColumns(storageKey);
  const selectedIds = savedIds === null ? roles.map(role => role.id) : savedIds.filter(id => roles.some(role => role.id === id));
  const visibleIds = roleFamilyIds(roles, selectedIds);
  const visibleRoles = roles.filter(role => visibleIds.has(role.id));
  const [highlightedRoleId, setHighlightedRoleId] = useState('');
  const [storageError, setStorageError] = useState(false);
  const { requestNavigation } = useNavigationGuard();
  const visiblePermissionIds = new Set(selectVisiblePermissions(allowedCapabilities).map(permission => permission.id));
  const visibleProfiles = roleProfiles.filter(profile => profile.permissionIds.every(id => visiblePermissionIds.has(id)));
  const visibilityKey = JSON.stringify([...allowedCapabilities].sort());
  const [createScope, setCreateScope] = useState<string | null>(null);
  const createOpen = createScope === visibilityKey;
  // Закрываем несохранённый draft сразу в render, затем исключаем его возврат при regrant.
  useEffect(() => { if (createScope !== null && createScope !== visibilityKey) setCreateScope(null); }, [createScope, visibilityKey]);
  const [createValues, setCreateValues] = useState<RoleFormValues>(defaultRoleValues);
  const [profileId, setProfileId] = useState<RoleProfileId | ''>('');
  const [archiveRole, setArchiveRole] = useState<Role | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);
  const busy = loading || submitting;
  const createDirty = createOpen && JSON.stringify(createValues) !== JSON.stringify(defaultRoleValues);

  function selectColumns(ids: string[]) {
    requestNavigation(() => {
      setSelection({ key: storageKey, ids });
      setStorageError(false);
      if (!storageKey) return;
      try { localStorage.setItem(storageKey, JSON.stringify(ids)); }
      catch { setStorageError(true); }
    });
  }

  function discardCreate() {
    setCreateScope(null);
    setCreateValues(defaultRoleValues);
    setProfileId('');
  }
  useDraftGuard(createDirty, discardCreate);

  function openCreate() {
    if (busy) return;
    requestNavigation(() => {
      setCreateValues(defaultRoleValues);
      setProfileId('');
      setCreateScope(visibilityKey);
    });
  }

  function applyProfile(id: RoleProfileId | '') {
    setProfileId(id);
    const profile = visibleProfiles.find(profile => profile.id === id);
    setCreateValues(profile
      ? { name: t(profile.labelKey), active: true, permission_ids: profile.permissionIds, parent_role_id: createValues.parent_role_id }
      : { ...defaultRoleValues, parent_role_id: createValues.parent_role_id });
  }

  // Общий ref блокирует повторную команду до React-render с disabled состоянием.
  async function mutate(action: () => Promise<boolean>) {
    if (busy || submitted.current) return false;
    submitted.current = true;
    setSubmitting(true);
    try { return await action(); }
    finally { submitted.current = false; setSubmitting(false); }
  }

  async function submitCreate() {
    if (!createOpen || !createValues.name.trim() || !createDirty) return;
    if (await mutate(() => onCreate({ ...createValues, permission_ids: createValues.permission_ids.filter(id => visiblePermissionIds.has(id)) }))) discardCreate();
  }

  function togglePermission(role: Role, permissionId: string) {
    if (busy || submitted.current || !role.active || !visiblePermissionIds.has(permissionId)) return;
    void mutate(() => onUpdate(role.id, {
      expected_cloud_version: role.cloud_version,
      permission_change: { permission_id: permissionId, allowed: !parsePermissionIds(role.permissions_json).includes(permissionId) },
    }));
  }

  function renameRole(role: Role, name: string, parentRoleId: string) {
    if (!role.active || !name.trim()) return Promise.resolve(false);
    return mutate(() => onUpdate(role.id, {
      expected_cloud_version: role.cloud_version,
      ...(name.trim() !== role.name ? { name } : {}),
      ...(parentRoleId !== (role.parent_role_id ?? '') ? { parent_role_id: parentRoleId } : {}),
    }));
  }

  async function confirmArchive() {
    if (!archiveRole) return;
    if (await mutate(() => onArchive(archiveRole.id))) setArchiveRole(null);
  }

  return <section className="staff-roles-panel flex min-h-0 min-w-0 flex-col gap-4">
    <div className="ring-toolbar flex-wrap gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <p className="text-sm text-pos-text-secondary">{t('staff.roles.description')}</p>
        <div className="min-w-0 max-w-sm"><RoleFilter roles={roles} selectedIds={selectedIds} multiple onChange={selectColumns} label={t('staffRoleFilters.selectedRoles')} disabled={busy} onHighlight={setHighlightedRoleId} /></div>
      </div>
      <Button variant="primary" icon={Plus} disabled={busy} onClick={openCreate}>{t('staff.roles.actions.create')}</Button>
    </div>
    {storageError ? <p role="status" className="text-sm text-pos-warning">{t('staffRoleFilters.storageUnavailable')}</p> : null}
    {error && !createOpen ? <SafeErrorBanner error={error} /> : null}
    {!roles.length ? <EmptyState title={t('staff.roles.emptyTitle')} description={t('staff.roles.empty')} />
      : !visibleRoles.length ? <EmptyState title={t('staffRoleFilters.selectRoles')} description={t('staffRoleFilters.familyHelp')} />
      : <PermissionOverviewGrid roles={visibleRoles} allowedCapabilities={allowedCapabilities} allRoles={roles} highlightedRoleId={highlightedRoleId} employees={employees} loading={busy} onTogglePermission={togglePermission} onRenameRole={renameRole} onArchiveRole={role => requestNavigation(() => setArchiveRole(role))} />}
    <Modal open={createOpen} width="lg" onClose={() => { if (!busy) requestNavigation(discardCreate); }} title={t('staff.roles.createTitle')} closeLabel={t('staff.common.cancel')}
      footer={<>
        <Button variant="secondary" disabled={busy} onClick={() => requestNavigation(discardCreate)}>{t('staff.common.cancel')}</Button>
        <Button form="staff-role-create-form" type="submit" variant="primary" disabled={busy || !createDirty || !createValues.name.trim()}>{t('staff.roles.actions.create')}</Button>
      </>}>
      <form id="staff-role-create-form" className="space-y-4" onSubmit={event => { event.preventDefault(); void submitCreate(); }}>
        {error ? <SafeErrorBanner error={error} /> : null}
        <Field label={t('staff.roles.fields.profile')} htmlFor="staff-role-profile"><select id="staff-role-profile" value={profileId} onChange={event => applyProfile(event.target.value as RoleProfileId | '')} className={fieldControlClass()} disabled={busy}><option value="">{t('staff.roles.fields.customProfile')}</option>{visibleProfiles.map(profile => <option key={profile.id} value={profile.id}>{t(profile.labelKey)}</option>)}</select></Field>
        <Field label={t('staff.roles.fields.name')} htmlFor="staff-role-create-name" required><input id="staff-role-create-name" value={createValues.name} onChange={event => setCreateValues({ ...createValues, name: event.target.value })} className={fieldControlClass()} disabled={busy} /></Field>
        <Field label={t('staffRoleFilters.parentRole')} htmlFor="staff-role-parent" hint={t('staffRoleFilters.parentLinkHelp')}><select id="staff-role-parent" value={createValues.parent_role_id ?? ''} onChange={event => setCreateValues({ ...createValues, parent_role_id: event.target.value })} className={fieldControlClass()} disabled={busy}><option value="">{t('staffRoleFilters.noParent')}</option>{roles.filter(role => role.active).map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></Field>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-pos-text-secondary">{t('staff.roles.fields.permissions')}</p>
          {createValues.permission_ids.includes('organization.manage') ? <p className="text-sm text-pos-warning">{t('staff.employees.organizationScope')}</p> : null}
          <PermissionEditor selectedIds={createValues.permission_ids} allowedCapabilities={allowedCapabilities} disabled={busy} onChange={permissionIds => setCreateValues({ ...createValues, permission_ids: permissionIds })} />
        </div>
      </form>
    </Modal>
    <ConfirmDialog open={Boolean(archiveRole)} disabled={busy} onCancel={() => setArchiveRole(null)} onConfirm={() => void confirmArchive()} title={t('staff.roles.confirm.archiveTitle')} description={t('staff.roles.confirm.archiveDescription')} confirmLabel={t('staff.roles.actions.archive')} cancelLabel={t('staff.common.cancel')} tone="danger" />
  </section>;
}
