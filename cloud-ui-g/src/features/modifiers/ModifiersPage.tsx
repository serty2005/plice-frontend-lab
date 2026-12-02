import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { createModifierBinding, createModifierGroup, createModifierOption, listModifierAssignments, listModifierBindings, listModifierGroups, listModifierOptionPrices, listModifierOptions, putModifierAssignment, putModifierOptionPrice, updateModifierBinding, updateModifierGroup, updateModifierOption, type ModifierAssignment, type ModifierBinding, type ModifierGroup, type ModifierOption, type ModifierOptionPrice } from '../modifier';
import { listCatalogFolders, listCatalogItems, listCatalogTags, type CatalogFolder, type CatalogItem, type CatalogTag } from '../catalog';
import { listMenuItems, type MenuItem } from '../menu';
import { ApiError } from '../../shared/api/errors';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Modal from '../../shared/ui/Modal';
import MoneyInput from '../../shared/ui/MoneyInput';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Tabs from '../../shared/ui/Tabs';
import StatusBadge from '../../shared/ui/StatusBadge';
import { defaultCurrencySettings, formatMoneyMinor, type CurrencySettings } from '../../shared/utils/format';
import { buildCreateModifierBindingPayload, buildCreateModifierGroupPayload, buildCreateModifierOptionPayload, defaultModifierBindingValues, defaultModifierGroupValues, defaultModifierOptionValues, toModifierBindingValues, toModifierGroupValues, toModifierOptionValues, type ModifierBindingFormValues, type ModifierGroupFormValues, type ModifierOptionFormValues } from './modifierForms';

type Props = { restaurantId: string; currencySettings?: CurrencySettings };
type Data = { groups: ModifierGroup[]; options: ModifierOption[]; assignments: ModifierAssignment[]; prices: ModifierOptionPrice[]; bindings: ModifierBinding[]; items: CatalogItem[]; folders: CatalogFolder[]; tags: CatalogTag[]; menu: MenuItem[] };
type Editor = { kind: 'group'; group?: ModifierGroup } | { kind: 'option'; option?: ModifierOption; groupId: string } | { kind: 'binding'; binding?: ModifierBinding } | { kind: 'price'; option: ModifierOption; price?: ModifierOptionPrice };
const empty: Data = { groups: [], options: [], assignments: [], prices: [], bindings: [], items: [], folders: [], tags: [], menu: [] };

/** Общие определения живут в каталоге, а назначения, цены и bindings — в явном контексте ресторана. */
export default function ModifiersPage({ restaurantId, currencySettings = defaultCurrencySettings }: Props) {
  const { t } = useI18n(); const { identity } = useUserProfile(); const { requestNavigation } = useNavigationGuard();
  const canManage = Boolean(identity?.organization_manage);
  const [data, setData] = useState<Data>(empty); const [status, setStatus] = useState('loading'); const [error, setError] = useState<unknown>(null);
  const [search, setSearch] = useState(''); const [view, setView] = useState('definitions'); const [groupId, setGroupId] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null); const [saving, setSaving] = useState(false); const pending = useRef(false); const generation = useRef(0);
  const reload = async () => {
    const own = ++generation.current; setStatus('loading'); setError(null);
    try {
      const [groups, options, items, folders, tags, assignments, prices, bindings, menu] = await Promise.all([
        listModifierGroups(), listModifierOptions(), listCatalogItems(), listCatalogFolders(), listCatalogTags(),
        restaurantId ? listModifierAssignments(restaurantId) : [], restaurantId ? listModifierOptionPrices(restaurantId) : [], restaurantId ? listModifierBindings(restaurantId) : [], restaurantId ? listMenuItems(restaurantId) : [],
      ]);
      if (own !== generation.current) return;
      setData({ groups, options, items, folders, tags, assignments, prices, bindings, menu }); setStatus('ready');
    } catch (nextError) { if (own === generation.current) { setError(nextError); setStatus('blocked'); } }
  };
  useEffect(() => { void reload(); return () => { generation.current++; }; }, [restaurantId]);
  const mutate = async (action: () => Promise<unknown>, close = true) => {
    if (pending.current) return; pending.current = true; setSaving(true); setError(null);
    try { await action(); if (close) setEditor(null); await reload(); }
    catch (nextError) { setError(nextError); }
    finally { pending.current = false; setSaving(false); }
  };
  const revisionConflict = error instanceof ApiError && error.code === 'MODIFIER_REVISION_CONFLICT';
  const reloadPrice = () => requestNavigation(() => {
    if (editor?.kind !== 'price') return;
    setSaving(true);
    void listModifierOptionPrices(restaurantId).then((prices) => { setData((current) => ({ ...current, prices })); setEditor({ ...editor, price: prices.find((price) => price.modifier_option_id === editor.option.id) }); setError(null); }).catch(setError).finally(() => setSaving(false));
  });
  const open = (next: Editor) => requestNavigation(() => { setError(null); setEditor(next); });
  const close = () => { if (!saving) requestNavigation(() => setEditor(null)); };
  const groups = data.groups.filter((group) => group.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const group = data.groups.find((value) => value.id === groupId);
  const options = data.options.filter((option) => (!groupId || option.modifier_group_id === groupId) && option.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const assigned = data.groups.filter((value) => value.status === 'published' && data.assignments.some((entry) => entry.modifier_group_id === value.id && entry.active));
  const priceByOption = new Map(data.prices.map((value) => [value.modifier_option_id, value]));
  const groupName = (id: string) => data.groups.find((value) => value.id === id)?.name ?? t('modifierNetwork.deletedGroup');
  const targetName = (binding: ModifierBinding) => ({ menu_item: data.menu, catalog_item: data.items, folder: data.folders, tag: data.tags }[binding.target_type].find((value) => value.id === binding.target_id)?.name ?? t('modifierNetwork.deletedTarget'));
  return <section className="space-y-4">
    <div className="ui-toolbar"><input className="ui-input max-w-xs" aria-label={t('catalogMenu.search.label')} placeholder={t('catalogMenu.search.placeholder')} value={search} onChange={(event) => setSearch(event.target.value)} />
      <IconButton icon={RefreshCw} label={t('ui.retry')} onClick={() => void reload()} disabled={saving} />
      {canManage && view === 'definitions' ? <Button icon={Plus} onClick={() => open({ kind: 'group' })}>{t('modifiers.groups.actions.create')}</Button> : null}
    </div>
    <p className="text-pos-text-secondary">{t('modifierNetwork.scopeHint')}</p>
    <Tabs tabs={[{ id: 'definitions', label: t('modifierNetwork.definitions') }, { id: 'restaurant', label: t('modifierNetwork.restaurant') }, { id: 'bindings', label: t('modifiers.bindings.title') }]} activeId={view} onChange={(value) => requestNavigation(() => { setEditor(null); setView(value); })} />
    {error && !editor ? <SafeErrorBanner error={error} /> : null}
    {status === 'loading' ? <p role="status" className="text-pos-text-muted">{t('common.loading')}</p> : null}
    {status === 'blocked' ? <EmptyState title={t('modifiers.blockedTitle')} description={t('modifiers.blockedDescription')} /> : null}
    {status !== 'blocked' && view === 'definitions' ? <>
      <DataTable rows={groups} rowKey={(value) => value.id} emptyLabel={t('modifiers.groups.empty')} onRowClick={(value) => requestNavigation(() => { setGroupId(value.id); setError(null); setEditor({ kind: 'group', group: value }); })} columns={[
        { key: 'name', header: t('modifiers.groups.fields.name'), render: (value) => value.name },
        { key: 'required', header: t('modifiers.groups.fields.required'), render: (value) => t(value.required ? 'common.yes' : 'common.no') },
        { key: 'range', header: t('modifierNetwork.range'), align: 'right', render: (value) => `${value.min_count}–${value.max_count || t('modifierNetwork.unlimited')}` },
        { key: 'options', header: t('modifiers.options.title'), align: 'right', render: (value) => data.options.filter((option) => option.modifier_group_id === value.id).length },
        { key: 'status', header: t('catalog.items.fields.status'), render: (value) => <StatusBadge tone={value.status === 'published' ? 'success' : 'neutral'}>{t(`catalog.statuses.${value.status}`)}</StatusBadge> },
      ]} />
      <div className="ui-toolbar"><h2 className="ui-section-heading">{t('modifiers.options.title')}</h2><select className="ui-input max-w-xs" value={groupId} aria-label={t('modifiers.options.fields.selectGroup')} onChange={(event) => setGroupId(event.target.value)}><option value="">{t('modifierNetwork.allGroups')}</option>{data.groups.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}</select>
        {canManage ? <Button icon={Plus} onClick={() => open({ kind: 'option', groupId })} disabled={!data.groups.some((value) => value.status !== 'archived')}>{t('modifiers.options.actions.create')}</Button> : null}</div>
      <DataTable rows={options} rowKey={(value) => value.id} emptyLabel={t('modifiers.options.empty')} onRowClick={(value) => open({ kind: 'option', option: value, groupId: value.modifier_group_id })} columns={[
        { key: 'name', header: t('modifiers.options.fields.name'), render: (value) => value.name },
        { key: 'group', header: t('modifiers.options.fields.selectGroup'), render: (value) => groupName(value.modifier_group_id) },
        { key: 'linked', header: t('modifierNetwork.linkedItem'), render: (value) => data.items.find((item) => item.id === value.linked_catalog_item_id)?.name ?? '—' },
        { key: 'status', header: t('catalog.items.fields.status'), render: (value) => t(`catalog.statuses.${value.status}`) },
      ]} />
    </> : null}
    {view !== 'definitions' && !restaurantId ? <EmptyState title={t('restaurants.actionRequiredTitle')} description={t('modifierNetwork.selectRestaurant')} /> : null}
    {view === 'restaurant' && restaurantId ? <>
      <DataTable rows={groups} rowKey={(value) => value.id} emptyLabel={t('modifiers.groups.empty')} columns={[
        { key: 'name', header: t('modifiers.groups.fields.name'), render: (value) => value.name },
        { key: 'assignment', header: t('modifierNetwork.assigned'), render: (value) => { const assignment = data.assignments.find((entry) => entry.modifier_group_id === value.id); return <input type="checkbox" aria-label={`${t('modifierNetwork.assigned')}: ${value.name}`} checked={assignment?.active ?? false} disabled={!canManage || saving || revisionConflict || value.status !== 'published'} onChange={(event) => void mutate(() => putModifierAssignment(value.id, restaurantId, event.target.checked, assignment?.version ?? 0), false)} />; } },
      ]} />
      <p className="text-pos-text-secondary">{t('modifierNetwork.priceHint')}</p>
      <DataTable rows={options} rowKey={(value) => value.id} emptyLabel={t('modifiers.options.empty')} onRowClick={canManage ? (value) => open({ kind: 'price', option: value, price: priceByOption.get(value.id) }) : undefined} columns={[
        { key: 'name', header: t('modifiers.options.fields.name'), render: (value) => value.name },
        { key: 'group', header: t('modifiers.options.fields.selectGroup'), render: (value) => groupName(value.modifier_group_id) },
        { key: 'price', header: t('modifierNetwork.price'), align: 'right', render: (value) => { const price = priceByOption.get(value.id); return price ? formatMoneyMinor(price.price_minor, currencySettings) : t('modifierNetwork.priceMissing'); } },
        { key: 'available', header: t('modifierNetwork.available'), render: (value) => t(value.status === 'published' && assigned.some((entry) => entry.id === value.modifier_group_id) && priceByOption.has(value.id) ? 'common.yes' : 'common.no') },
      ]} />
    </> : null}
    {view === 'bindings' && restaurantId ? <>
      <div className="ui-toolbar">{canManage ? <Button icon={Plus} disabled={!assigned.length} onClick={() => open({ kind: 'binding' })}>{t('modifiers.bindings.actions.create')}</Button> : null}</div>
      <DataTable rows={data.bindings} rowKey={(value) => value.id} emptyLabel={t('modifiers.bindings.empty')} onRowClick={(value) => open({ kind: 'binding', binding: value })} columns={[
        { key: 'group', header: t('modifiers.bindings.fields.selectGroup'), render: (value) => groupName(value.modifier_group_id) },
        { key: 'type', header: t('modifierNetwork.targetType'), render: (value) => t(`modifiers.bindings.targetTypes.${value.target_type}`) },
        { key: 'target', header: t('modifiers.bindings.fields.selectTarget'), render: targetName },
        { key: 'sort', header: t('catalog.folders.fields.sortOrder'), align: 'right', render: (value) => value.sort_order },
        { key: 'status', header: t('catalog.items.fields.status'), render: (value) => t(`catalog.statuses.${value.status}`) },
      ]} />
    </> : null}
    {editor?.kind === 'group' ? <GroupEditor key={editor.group?.id ?? 'new-group'} group={editor.group} saving={saving} error={error} canManage={canManage} onClose={close} onSave={(values) => void mutate(() => editor.group ? updateModifierGroup(editor.group.id, values) : createModifierGroup(buildCreateModifierGroupPayload(values)))} /> : null}
    {editor?.kind === 'option' ? <OptionEditor key={editor.option?.id ?? 'new-option'} option={editor.option} groupId={editor.groupId} groups={data.groups} items={data.items} saving={saving} error={error} canManage={canManage} onClose={close} onSave={(values) => void mutate(() => editor.option ? updateModifierOption(editor.option.id, { name: values.name, status: values.status, linked_catalog_item_id: values.linked_catalog_item_id }) : createModifierOption(buildCreateModifierOptionPayload(values)))} /> : null}
    {editor?.kind === 'binding' ? <BindingEditor key={editor.binding?.id ?? 'new-binding'} binding={editor.binding} groups={assigned} data={data} saving={saving} error={error} canManage={canManage} onClose={close} onSave={(values) => void mutate(() => editor.binding ? updateModifierBinding(editor.binding.id, { sort_order: values.sort_order, status: values.status }) : createModifierBinding({ restaurant_id: restaurantId, ...buildCreateModifierBindingPayload(values) }))} /> : null}
    {editor?.kind === 'price' ? <PriceEditor key={`${editor.option.id}:${editor.price?.version ?? 0}`} option={editor.option} price={editor.price} settings={currencySettings} saving={saving} error={error} onClose={close} onReload={reloadPrice} onSave={(amount) => void mutate(() => putModifierOptionPrice(editor.option.id, restaurantId, amount, editor.price?.version ?? 0))} /> : null}
    {group ? <span className="sr-only">{group.name}</span> : null}
  </section>;
}

function EditorPanel({ title, children, saving, error, canManage, onClose, onSubmit, valid }: { title: string; children: ReactNode; saving: boolean; error: unknown; canManage: boolean; onClose: () => void; onSubmit: () => void; valid: boolean }) {
  const { t } = useI18n();
  return <Modal width="lg" open onClose={onClose} title={title} closeLabel={t('common.cancel')}>
    <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!saving && valid && canManage) onSubmit(); }}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <fieldset disabled={saving || !canManage} className="space-y-4">{children}</fieldset>
      {canManage ? <div className="ui-savebar"><Button variant="primary" type="submit" disabled={saving || !valid}>{t(saving ? 'common.saving' : 'common.save')}</Button><Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button></div> : null}
    </form>
  </Modal>;
}
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="ui-field"><span>{label}</span>{children}</label>; }
function Lifecycle({ value, onChange }: { value: ModifierGroupFormValues['status']; onChange: (value: ModifierGroupFormValues['status']) => void }) {
  const { t } = useI18n(); return <Field label={t('catalog.items.fields.status')}><select className="ui-input" value={value} onChange={(event) => onChange(event.target.value as ModifierGroupFormValues['status'])}>{(['draft', 'published', 'archived'] as const).map((status) => <option key={status} value={status}>{t(`catalog.statuses.${status}`)}</option>)}</select></Field>;
}
type EditorProps<T> = { saving: boolean; error: unknown; canManage: boolean; onClose: () => void; onSave: (values: T) => void };
function GroupEditor({ group, ...props }: EditorProps<ModifierGroupFormValues> & { group?: ModifierGroup }) {
  const { t } = useI18n(); const [initial] = useState(() => group ? toModifierGroupValues(group) : defaultModifierGroupValues); const [values, setValues] = useState(initial);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initial), () => setValues(initial));
  const valid = Boolean(values.name.trim()) && Number.isInteger(values.min_count) && Number.isInteger(values.max_count) && values.min_count >= 0 && values.max_count >= 0 && (values.max_count === 0 || values.max_count >= values.min_count);
  return <EditorPanel {...props} title={group?.name ?? t('modifiers.groups.actions.create')} onSubmit={() => props.onSave(values)} valid={valid}>
    <Field label={t('modifiers.groups.fields.name')}><input required className="ui-input" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></Field>
    <label className="flex items-center gap-2"><input type="checkbox" checked={values.required} onChange={(event) => setValues({ ...values, required: event.target.checked })} />{t('modifiers.groups.fields.required')}</label>
    <div className="ui-form-grid">{(['min_count', 'max_count'] as const).map((key) => <Field key={key} label={t(`modifiers.groups.fields.${key === 'min_count' ? 'minCount' : 'maxCount'}`)}><input type="number" min={0} step="1" className="ui-input" value={values[key]} onChange={(event) => setValues({ ...values, [key]: Number(event.target.value) })} /></Field>)}</div>
    {group ? <Lifecycle value={values.status} onChange={(status) => setValues({ ...values, status })} /> : null}
  </EditorPanel>;
}
function OptionEditor({ option, groupId, groups, items, ...props }: EditorProps<ModifierOptionFormValues> & { option?: ModifierOption; groupId: string; groups: ModifierGroup[]; items: CatalogItem[] }) {
  const { t } = useI18n(); const [initial] = useState(() => option ? toModifierOptionValues(option) : { ...defaultModifierOptionValues, modifier_group_id: groupId }); const [values, setValues] = useState(initial);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initial), () => setValues(initial));
  return <EditorPanel {...props} title={option?.name ?? t('modifiers.options.actions.create')} onSubmit={() => props.onSave(values)} valid={Boolean(values.name.trim() && values.modifier_group_id)}>
    <Field label={t('modifiers.options.fields.selectGroup')}><select className="ui-input" disabled={Boolean(option)} required value={values.modifier_group_id} onChange={(event) => setValues({ ...values, modifier_group_id: event.target.value })}><option value="">{t('modifiers.options.fields.selectGroup')}</option>{groups.filter((group) => group.status !== 'archived' || group.id === values.modifier_group_id).map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></Field>
    <Field label={t('modifiers.options.fields.name')}><input required className="ui-input" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></Field>
    <Field label={t('modifierNetwork.linkedItem')}><select className="ui-input" value={values.linked_catalog_item_id} onChange={(event) => setValues({ ...values, linked_catalog_item_id: event.target.value })}><option value="">{t('modifierNetwork.noLinkedItem')}</option>{items.filter((item) => item.status !== 'archived' || item.id === values.linked_catalog_item_id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    <p className="text-pos-text-secondary">{t('modifierNetwork.optionHint')}</p>{option ? <Lifecycle value={values.status} onChange={(status) => setValues({ ...values, status })} /> : null}
  </EditorPanel>;
}
function BindingEditor({ binding, groups, data, ...props }: EditorProps<ModifierBindingFormValues> & { binding?: ModifierBinding; groups: ModifierGroup[]; data: Data }) {
  const { t } = useI18n(); const [initial] = useState(() => binding ? toModifierBindingValues(binding) : defaultModifierBindingValues); const [values, setValues] = useState(initial);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initial), () => setValues(initial));
  const targets = { menu_item: data.menu, catalog_item: data.items, folder: data.folders, tag: data.tags }[values.target_type];
  return <EditorPanel {...props} title={binding ? t('catalog.shared.edit') : t('modifiers.bindings.actions.create')} onSubmit={() => props.onSave(values)} valid={Boolean(values.modifier_group_id && values.target_id) && Number.isInteger(values.sort_order)}>
    <Field label={t('modifiers.bindings.fields.selectGroup')}><select required className="ui-input" disabled={Boolean(binding)} value={values.modifier_group_id} onChange={(event) => setValues({ ...values, modifier_group_id: event.target.value })}><option value="">{t('modifiers.options.fields.selectGroup')}</option>{(binding ? data.groups.filter((group) => group.id === binding.modifier_group_id) : groups).map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></Field>
    <Field label={t('modifierNetwork.targetType')}><select className="ui-input" disabled={Boolean(binding)} value={values.target_type} onChange={(event) => setValues({ ...values, target_type: event.target.value as ModifierBindingFormValues['target_type'], target_id: '' })}>{(['menu_item', 'catalog_item', 'folder', 'tag'] as const).map((value) => <option key={value} value={value}>{t(`modifiers.bindings.targetTypes.${value}`)}</option>)}</select></Field>
    <Field label={t('modifiers.bindings.fields.selectTarget')}><select required className="ui-input" disabled={Boolean(binding)} value={values.target_id} onChange={(event) => setValues({ ...values, target_id: event.target.value })}><option value="">{t('modifiers.options.fields.selectGroup')}</option>{targets.map((target) => <option key={target.id} value={target.id}>{target.name}</option>)}</select></Field>
    <Field label={t('catalog.folders.fields.sortOrder')}><input type="number" step="1" className="ui-input" value={values.sort_order} onChange={(event) => setValues({ ...values, sort_order: Number(event.target.value) })} /></Field>
    {binding ? <Lifecycle value={values.status} onChange={(status) => setValues({ ...values, status })} /> : null}
  </EditorPanel>;
}
function PriceEditor({ option, price, settings, saving, error, onClose, onReload, onSave }: { option: ModifierOption; price?: ModifierOptionPrice; settings: CurrencySettings; saving: boolean; error: unknown; onClose: () => void; onReload: () => void; onSave: (amount: number) => void }) {
  const { t } = useI18n(); const [amount, setAmount] = useState(price?.price_minor ?? 0); const [entered, setEntered] = useState(Boolean(price));
  useDraftGuard(entered && (price ? amount !== price.price_minor : true), () => { setAmount(price?.price_minor ?? 0); setEntered(Boolean(price)); });
  const revisionConflict = error instanceof ApiError && error.code === 'MODIFIER_REVISION_CONFLICT';
  return <Modal width="lg" open onClose={onClose} title={option.name} closeLabel={t('common.cancel')}><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!saving && !revisionConflict && Number.isSafeInteger(amount) && amount >= 0) onSave(amount); }}>
    {error ? <SafeErrorBanner error={error} /> : null}{revisionConflict ? <Button onClick={onReload} disabled={saving}>{t('modifierNetwork.reloadPrice')}</Button> : null}<p className="text-pos-text-secondary">{t('modifierNetwork.priceHint')}</p>
    <Field label={t('modifierNetwork.price')}><MoneyInput id="modifier-price" valueMinor={amount} onChangeMinor={(value) => { setAmount(value); setEntered(true); }} currency={settings} disabled={saving} /></Field>
    <div className="ui-savebar"><Button type="submit" variant="primary" disabled={saving || revisionConflict || !Number.isSafeInteger(amount) || amount < 0}>{t('common.save')}</Button><Button onClick={onClose} disabled={saving}>{t('common.cancel')}</Button></div>
  </form></Modal>;
}
