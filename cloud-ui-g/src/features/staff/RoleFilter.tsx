import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Role } from './schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Popover from '../../shared/ui/Popover';
import { roleFamilyIds } from './roleFilters';

type Props = {
  id?: string;
  roles: Role[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  label: string;
  multiple?: boolean;
  disabled?: boolean;
  onHighlight?: (roleId: string) => void;
};

// Нативные checkbox/radio сохраняют keyboard selection; Popover закрывается по Escape/focus loss.
export default function RoleFilter({ id: suppliedId, roles, selectedIds, onChange, label, multiple = false, disabled = false, onHighlight }: Props) {
  const { t } = useI18n();
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLFieldSetElement>(null);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState('');
  const selected = new Set(selectedIds);
  const family = roleFamilyIds(roles, selectedIds);
  const allSelected = multiple ? roles.length > 0 && roles.every(role => selected.has(role.id)) : selectedIds.length === 0;
  const names = roles.filter(role => selected.has(role.id)).map(role => role.name);

  function highlight(roleId: string) { setHighlighted(roleId); onHighlight?.(roleId); }
  function close() { setOpen(false); highlight(''); }
  useEffect(() => { if (open) panel.current?.querySelector<HTMLInputElement>('input')?.focus(); }, [open]);

  function choose(roleId: string) {
    if (multiple) onChange(selected.has(roleId) ? selectedIds.filter(id => id !== roleId) : [...selectedIds, roleId]);
    else { onChange([roleId]); close(); trigger.current?.focus(); }
  }

  return <>
    <button ref={trigger} id={id} type="button" data-role-filter="true" aria-label={label} aria-expanded={open} aria-controls={`${id}-options`} disabled={disabled}
      onClick={() => { if (open) close(); else setOpen(true); }} className="ui-input flex min-w-40 max-w-full cursor-pointer items-center justify-between gap-3 text-left">
      <span className="truncate">{allSelected ? t('staffRoleFilters.allRoles') : names.length ? names.join(', ') : t('staffRoleFilters.selectRoles')}</span>
      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
    <Popover open={open} anchorRef={trigger} onClose={close} id={`${id}-options`} className="ui-popover w-80">
      <fieldset ref={panel} className="min-w-0" onMouseLeave={() => highlight('')} onKeyDown={event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        const options = [...(panel.current?.querySelectorAll<HTMLInputElement>('input:not(:disabled)') ?? [])];
        const index = options.indexOf(document.activeElement as HTMLInputElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options[next]?.focus(); event.preventDefault();
      }}>
        <legend className="sr-only">{label}</legend>
        <label className="ui-menu-item cursor-pointer border-b border-pos-border" onMouseEnter={() => highlight('')}>
          <input type={multiple ? 'checkbox' : 'radio'} name={`${id}-role`} checked={allSelected} disabled={disabled} onFocus={() => highlight('')}
            onChange={() => { onChange(multiple ? allSelected ? [] : roles.map(role => role.id) : []); if (!multiple) { close(); trigger.current?.focus(); } }} className="h-4 w-4 shrink-0 accent-pos-accent" />
          {t('staffRoleFilters.allRoles')}
        </label>
        {roles.map(role => {
          const parent = roles.find(item => item.id === role.parent_role_id);
          const children = roles.filter(item => item.parent_role_id === role.id);
          return <label key={role.id} data-role-option={role.id} data-highlighted={highlighted === role.id || undefined} className="ui-menu-item cursor-pointer items-start" onMouseEnter={() => highlight(role.id)}>
            <input type={multiple ? 'checkbox' : 'radio'} name={`${id}-role`} aria-label={role.name} checked={selected.has(role.id)} disabled={disabled}
              onFocus={() => highlight(role.id)} onChange={() => choose(role.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-pos-accent" />
            <span className="min-w-0 whitespace-normal"><span className="block">{role.name}</span>
              {parent ? <span className="block text-xs text-pos-text-muted">{t('staffRoleFilters.parentRole')}: {parent.name}</span> : null}
              {children.length ? <span className="block text-xs text-pos-text-muted">{t('staffRoleFilters.childRoles')}: {children.map(child => child.name).join(', ')}</span> : null}
              {multiple && family.has(role.id) && !selected.has(role.id) ? <span className="block text-xs text-pos-accent">{t('staffRoleFilters.relatedRole')}</span> : null}
            </span>
          </label>;
        })}
      </fieldset>
    </Popover>
  </>;
}
