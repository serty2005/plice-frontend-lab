import { useRef, useState } from 'react';
import { Archive, Check, ChevronDown, Edit2, Save, X } from 'lucide-react';
import type { Employee, Role } from './';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { IconButton } from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import StatusBadge from '../../shared/ui/StatusBadge';
import { permissionGroupIds, selectVisiblePermissions, type PermissionGroupId } from './permissionCatalog';
import { parsePermissionIds } from './staffForms';
import { roleDescendantIds } from './roleFilters';

type Props = {
  roles: Role[];
  allowedCapabilities: readonly string[];
  allRoles?: Role[];
  highlightedRoleId?: string;
  employees: Employee[];
  loading: boolean;
  onTogglePermission: (role: Role, permissionId: string) => void;
  onRenameRole: (role: Role, name: string, parentRoleId: string) => Promise<boolean>;
  onArchiveRole: (role: Role) => void;
};

// Группы раскрываются в строках, роли остаются в колонках. Выбор отдельного
// права сохраняется владельцем компонента; имя и родительская связь защищены
// draft guard. Родительская связь не меняет независимые наборы прав ролей.
export default function PermissionOverviewGrid({ roles, allowedCapabilities, allRoles = roles, highlightedRoleId, employees, loading, onTogglePermission, onRenameRole, onArchiveRole }: Props) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const [expandedGroups, setExpandedGroups] = useState<Set<PermissionGroupId>>(new Set());
  const [editingRoleId, setEditingRoleId] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [parentDraft, setParentDraft] = useState('');
  const baseline = useRef('');
  const baselineRole = useRef<Role | null>(null);
  const saving = useRef(false);
  const dirty = Boolean(editingRoleId) && JSON.stringify([nameDraft, parentDraft]) !== baseline.current;
  const roleById = new Map(allRoles.map(role => [role.id, role]));
  const permissionsByRole = new Map(roles.map(role => [role.id, new Set(parsePermissionIds(role.permissions_json))]));
  const visiblePermissions = selectVisiblePermissions(allowedCapabilities);
  const employeeCountByRole = employees.filter(employee => employee.status !== 'archived').reduce((counts, employee) => {
    counts.set(employee.role_id, (counts.get(employee.role_id) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());

  function cancelRename() { setEditingRoleId(''); setNameDraft(''); setParentDraft(''); }
  useDraftGuard(dirty, cancelRename);

  function toggleGroup(groupId: PermissionGroupId) {
    setExpandedGroups(current => {
      const next = new Set(current);
      if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
      return next;
    });
  }

  function startRename(role: Role) {
    if (loading || !role.active) return;
    requestNavigation(() => {
      baselineRole.current = role;
      baseline.current = JSON.stringify([role.name, role.parent_role_id ?? '']);
      setEditingRoleId(role.id);
      setNameDraft(role.name);
      setParentDraft(role.parent_role_id ?? '');
    });
  }

  async function saveName(role: Role) {
    const original = baselineRole.current;
    if (loading || saving.current || !role.active || !original || !nameDraft.trim() || !dirty) return;
    saving.current = true;
    try { if (await onRenameRole(original, nameDraft, parentDraft)) cancelRename(); }
    finally { saving.current = false; }
  }

  return <div className="ui-table-wrap staff-permission-grid" role="region" aria-label={t('staffAccess.roleMatrix')} tabIndex={0}>
    <table className="ring-table">
      <thead><tr>
        <th scope="col" className="sticky left-0 z-30 min-w-48 sm:min-w-64">{t('staff.roles.overview.permissionGroup')}</th>
        {roles.map(role => {
          const selected = permissionsByRole.get(role.id)!;
          const excludedParents = roleDescendantIds(allRoles, role.id);
          const parentOptions = allRoles.filter(candidate => candidate.id !== role.id && !excludedParents.has(candidate.id) && candidate.active);
          const storedParent = roleById.get(role.parent_role_id ?? '');
          if (storedParent && !storedParent.active && !parentOptions.some(candidate => candidate.id === storedParent.id)) parentOptions.push(storedParent);
          const parentName = role.parent_role_id ? roleById.get(role.parent_role_id)?.name ?? t('staffAccess.missingRole') : t('staffRoleFilters.noParent');
          return <th scope="col" key={role.id} data-role-id={role.id} data-highlighted={highlightedRoleId === role.id || undefined} className="min-w-40 align-top" style={{ textAlign: 'center' }}>
            {editingRoleId === role.id ? <div className="space-y-2 whitespace-normal">
              <input value={nameDraft} onChange={event => setNameDraft(event.target.value)} onKeyDown={event => {
                if (event.key === 'Enter') { event.preventDefault(); void saveName(role); }
                if (event.key === 'Escape' && !loading) requestNavigation(cancelRename);
              }} aria-label={`${t('staff.roles.fields.name')}: ${role.name}`} className="ring-input text-center" disabled={loading} autoFocus />
              <Field label={t('staffRoleFilters.parentRole')} htmlFor={`staff-role-parent-${role.id}`} hint={t('staffRoleFilters.parentLinkHelp')}>
                <select id={`staff-role-parent-${role.id}`} value={parentDraft} onChange={event => setParentDraft(event.target.value)} className={fieldControlClass()} disabled={loading}>
                  <option value="">{t('staffRoleFilters.noParent')}</option>
                  {role.parent_role_id && !roleById.has(role.parent_role_id) ? <option value={role.parent_role_id} disabled>{t('staffAccess.missingRole')}</option> : null}
                  {parentOptions.map(parent => <option key={parent.id} value={parent.id} disabled={!parent.active}>{parent.name}</option>)}
                </select>
              </Field>
              <div className="flex justify-center gap-1">
                <IconButton icon={Save} label={`${t('staff.roles.actions.saveName')}: ${role.name}`} onClick={() => void saveName(role)} disabled={loading || !nameDraft.trim() || !dirty} />
                <IconButton icon={X} label={t('staff.roles.actions.cancelRename')} onClick={() => requestNavigation(cancelRename)} disabled={loading} />
              </div>
            </div> : <div className="mx-auto flex max-w-44 flex-col items-center gap-1.5 whitespace-normal text-pos-text-primary">
              <span className="font-semibold">{role.name}</span>
              <button type="button" className="text-xs text-pos-text-secondary hover:underline disabled:cursor-not-allowed disabled:no-underline" title={t('staffRoleFilters.parentLinkHelp')} aria-label={`${t('staffRoleFilters.changeParent')}: ${role.name}`} disabled={loading || !role.active} onClick={() => startRename(role)}>
                {role.parent_role_id ? `${t('staffRoleFilters.parentRole')}: ${parentName}` : parentName}
              </button>
              <StatusBadge tone={role.active ? 'success' : 'neutral'}>{t(role.active ? 'staff.roles.status.active' : 'staff.roles.status.archived')}</StatusBadge>
              <span className="text-xs text-pos-text-muted">{employeeCountByRole.get(role.id) ?? 0} {t('staff.roles.overview.employeesShort')}</span>
              {selected.has('organization.manage') ? <span className="text-xs text-pos-warning" title={t('staff.employees.organizationScope')}>{t('staff.employees.allRestaurants')}</span> : null}
              <span className="flex gap-1">
                <IconButton icon={Edit2} label={`${t('staff.roles.actions.rename')}: ${role.name}`} onClick={() => startRename(role)} disabled={loading || !role.active} />
                <IconButton icon={Archive} label={`${t('staff.roles.actions.archive')}: ${role.name}`} onClick={() => onArchiveRole(role)} disabled={loading || !role.active} className="text-pos-danger" />
              </span>
            </div>}
          </th>;
        })}
      </tr></thead>
      <tbody>{permissionGroupIds.map(groupId => {
        const permissions = visiblePermissions.filter(permission => permission.group === groupId);
        if (!permissions.length) return null;
        const expanded = expandedGroups.has(groupId);
        const groupLabel = t(`staffAccess.groups.${groupId}`);
        return [
          <tr key={groupId} data-permission-group={groupId}>
            <th scope="row" className="sticky left-0 z-10">
              <button type="button" onClick={() => toggleGroup(groupId)} aria-expanded={expanded} className="flex w-full items-center gap-2 rounded whitespace-normal text-left font-semibold text-pos-text-primary focus-visible:outline-2 focus-visible:outline-pos-accent">
                <ChevronDown className={`h-4 w-4 shrink-0 text-pos-text-muted ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />{groupLabel}
              </button>
            </th>
            {roles.map(role => {
              const count = permissions.filter(permission => permissionsByRole.get(role.id)!.has(permission.id)).length;
              return <td key={role.id} data-role-id={role.id} data-highlighted={highlightedRoleId === role.id || undefined} className="text-center">
                <button type="button" onClick={() => toggleGroup(groupId)} aria-label={`${t(expanded ? 'staff.roles.actions.collapseGroup' : 'staff.roles.actions.expandGroup')}: ${groupLabel} — ${role.name}`} className={`rounded px-2 py-1 text-xs tabular-nums hover:bg-pos-surface-raised ${count ? 'text-pos-accent' : 'text-pos-text-muted'}`}>{count}/{permissions.length}</button>
              </td>;
            })}
          </tr>,
          ...(expanded ? permissions.map(permission => <tr key={permission.id} data-permission-id={permission.id}>
            <th scope="row" className="sticky left-0 z-10" title={permission.id}>
              <span className="block max-w-64 whitespace-normal pl-6 text-xs text-pos-text-primary">{t(permission.labelKey)}</span>
              {permission.id === 'organization.manage' ? <span className="mt-1 block max-w-64 whitespace-normal pl-6 text-xs text-pos-warning">{t('staff.employees.organizationScope')}</span> : null}
            </th>
            {roles.map(role => {
              const checked = permissionsByRole.get(role.id)!.has(permission.id);
              const label = `${role.name}: ${t(permission.labelKey)} — ${t(checked ? 'staff.roles.actions.revokePermission' : 'staff.roles.actions.grantPermission')}`;
              return <td key={role.id} data-role-id={role.id} data-highlighted={highlightedRoleId === role.id || undefined} className="text-center">
                <button type="button" aria-pressed={checked} aria-label={label} title={label} disabled={loading || !role.active} onClick={() => onTogglePermission(role, permission.id)} className={`mx-auto flex h-6 w-6 items-center justify-center rounded border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pos-accent disabled:cursor-not-allowed disabled:opacity-50 ${checked ? 'border-pos-accent bg-pos-accent text-pos-on-accent' : 'border-pos-border-strong bg-pos-surface hover:border-pos-accent'}`}>
                  {checked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                </button>
              </td>;
            })}
          </tr>) : []),
        ];
      })}</tbody>
    </table>
  </div>;
}
