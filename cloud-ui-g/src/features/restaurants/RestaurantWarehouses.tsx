import { useEffect, useState } from 'react';
import { Archive, Pencil, Plus } from 'lucide-react';
import { archiveWarehouse, createWarehouse, listWarehouses, updateWarehouse, type Warehouse } from '../inventory';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import StatusBadge from '../../shared/ui/StatusBadge';

export default function RestaurantWarehouses({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const { t } = useI18n(); const { requestNavigation } = useNavigationGuard();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [editing, setEditing] = useState<Warehouse | 'new' | null>(null);
  const [name, setName] = useState(''); const [isDefault, setIsDefault] = useState(false); const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<unknown>(null); const [saving, setSaving] = useState(false); const [archive, setArchive] = useState<Warehouse | null>(null);
  const snapshot = editing && editing !== 'new' ? editing : null;
  // Основной склад ресторана единственный. Первый склад обязан им стать, а
  // текущий основной сменяется только назначением другого — UI не предлагает
  // заведомо недопустимое снятие флага.
  const hasActiveDefault = warehouses.some(item => item.is_default && item.is_active);
  const defaultLocked = editing === 'new' ? !hasActiveDefault : Boolean(snapshot?.is_default);
  const defaultChecked = defaultLocked || isDefault;
  useDraftGuard(Boolean(editing && (name !== (snapshot?.name ?? '') || isDefault !== (snapshot?.is_default ?? false) || isActive !== (snapshot?.is_active ?? true))), () => setEditing(null));
  useEffect(() => { let current = true; void listWarehouses(restaurantId).then(value => { if (current) setWarehouses(value); }).catch(cause => { if (current) setError(cause); }); return () => { current = false; }; }, [restaurantId]);
  function open(value: Warehouse | 'new') { setEditing(value); setError(null); setName(value === 'new' ? '' : value.name); setIsDefault(value === 'new' ? false : value.is_default); setIsActive(value === 'new' ? true : value.is_active); }
  async function save() {
    if (!editing || saving || !name.trim()) return; setSaving(true); setError(null);
    try {
      if (editing === 'new') await createWarehouse({ restaurant_id: restaurantId, name: name.trim(), is_default: defaultChecked, is_active: isActive });
      // PATCH получает is_default только как намеренное назначение основным:
      // false backend трактует как прямое снятие основного и отклоняет.
      else await updateWarehouse(editing.id, { name: name.trim(), is_active: isActive, ...(isDefault && !editing.is_default ? { is_default: true } : {}) });
      setWarehouses(await listWarehouses(restaurantId)); setEditing(null);
    } catch (cause) { setError(cause); } finally { setSaving(false); }
  }
  async function confirmArchive() {
    if (!archive || saving) return; setSaving(true); setError(null);
    try { await archiveWarehouse(archive.id); setWarehouses(await listWarehouses(restaurantId)); setArchive(null); } catch (cause) { setError(cause); } finally { setSaving(false); }
  }
  return <section className="ring-section"><div className="flex flex-wrap items-center justify-between gap-2"><h3>{t('restaurantWorkspace.warehouses')}</h3>{canManage ? <Button icon={Plus} onClick={() => open('new')}>{t('restaurantWorkspace.addWarehouse')}</Button> : null}</div>{error && !editing ? <SafeErrorBanner error={error} /> : null}
    <div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('restaurants.sections.form.name')}</th><th>{t('restaurants.form.status')}</th><th><span className="sr-only">{t('restaurants.actions.edit')}</span></th></tr></thead><tbody>{warehouses.map(item => <tr key={item.id}><td>{item.name}{item.is_default ? <span className="ml-2 text-xs text-pos-text-secondary">{t('restaurants.sections.form.defaultWarehouse')}</span> : null}</td><td><StatusBadge tone={item.is_active ? 'success' : 'neutral'}>{t(item.is_active ? 'restaurants.sections.status.active' : 'restaurants.salesPoints.status.inactive')}</StatusBadge></td><td>{canManage ? <div className="flex justify-end gap-1"><IconButton icon={Pencil} variant="ghost" label={`${t('restaurants.actions.edit')}: ${item.name}`} onClick={() => open(item)} /><IconButton icon={Archive} variant="ghost" label={`${t('restaurants.actions.archive')}: ${item.name}`} disabled={item.is_default || !item.is_active || saving} onClick={() => setArchive(item)} /></div> : null}</td></tr>)}</tbody></table></div>
    <Modal width="lg" open={editing !== null} title={t('restaurantWorkspace.warehouses')} closeLabel={t('restaurants.form.cancel')} onClose={() => { if (!saving) requestNavigation(() => setEditing(null)); }} footer={<><Button disabled={saving} onClick={() => requestNavigation(() => setEditing(null))}>{t('restaurants.form.cancel')}</Button><Button variant="primary" disabled={saving || !name.trim()} onClick={() => void save()}>{t('restaurants.form.save')}</Button></>}>
      {error ? <SafeErrorBanner error={error} /> : null}<Field label={t('restaurants.sections.form.name')} htmlFor="warehouse-name"><input id="warehouse-name" className={fieldControlClass()} value={name} disabled={saving} onChange={event => setName(event.target.value)} /></Field><label className="flex gap-2"><input type="checkbox" checked={defaultChecked} disabled={saving || defaultLocked || !isActive} onChange={event => setIsDefault(event.target.checked)} />{t('restaurants.sections.form.defaultWarehouse')}</label>{defaultLocked ? <p className="text-xs text-pos-text-secondary">{t(editing === 'new' ? 'inventory.warehouses.firstIsDefault' : 'inventory.warehouses.currentIsDefault')}</p> : null}<label className="flex gap-2"><input type="checkbox" checked={isActive} disabled={saving || Boolean(snapshot?.is_default)} onChange={event => { setIsActive(event.target.checked); if (!event.target.checked) setIsDefault(false); }} />{t('restaurants.sections.status.active')}</label>
    </Modal><ConfirmDialog open={archive !== null} onCancel={() => setArchive(null)} onConfirm={() => void confirmArchive()} title={t('restaurants.actions.archive')} description={archive?.name ?? ''} confirmLabel={t('restaurants.actions.archive')} cancelLabel={t('restaurants.form.cancel')} disabled={saving} tone="danger" />
  </section>;
}
