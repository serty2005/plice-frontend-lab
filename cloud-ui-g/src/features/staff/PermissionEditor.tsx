import { useI18n } from '../../shared/i18n/I18nProvider';
import { permissionGroupIds, selectVisiblePermissions } from './permissionCatalog';

type Props = {
  selectedIds: string[];
  allowedCapabilities: readonly string[];
  readonly?: boolean;
  disabled?: boolean;
  onChange?: (nextIds: string[]) => void;
};

// Редактор одной роли выбирает точные права. Неизвестные IDs снимка сохраняются
// при любом toggle; UI не выдает всю группу прав одним действием.
export default function PermissionEditor({ selectedIds, allowedCapabilities, readonly = false, disabled = false, onChange }: Props) {
  const { t } = useI18n();
  const selected = new Set(selectedIds);
  const visiblePermissions = selectVisiblePermissions(allowedCapabilities);

  function toggle(id: string) {
    if (readonly || disabled || !onChange) return;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    onChange([...next].sort());
  }

  return <div className="space-y-4">
    {permissionGroupIds.map(groupId => {
      const permissions = visiblePermissions.filter(permission => permission.group === groupId);
      if (!permissions.length) return null;
      const selectedCount = permissions.filter(permission => selected.has(permission.id)).length;
      return <fieldset key={groupId} className="min-w-0 border-t border-pos-border pt-3">
        <legend className="px-1 text-sm font-semibold text-pos-text-primary">{t(`staffAccess.groups.${groupId}`)} <span className="ml-2 text-xs font-normal tabular-nums text-pos-text-muted">{selectedCount}/{permissions.length}</span></legend>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {permissions.map(permission => <label key={permission.id} className="flex min-w-0 items-start gap-2 text-sm text-pos-text-primary" title={permission.id}>
            <input type="checkbox" data-permission-id={permission.id} checked={selected.has(permission.id)} disabled={disabled || readonly} onChange={() => toggle(permission.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-pos-accent" />
            <span className="min-w-0">{t(permission.labelKey)}</span>
          </label>)}
        </div>
      </fieldset>;
    })}
  </div>;
}
