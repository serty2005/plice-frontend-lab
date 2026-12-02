import { useEffect, useRef, useState } from 'react';
import { Eye, Pencil, Plus } from 'lucide-react';
import { selectReceiptTemplateTypes, listPrinters, listReceiptTemplates, createReceiptTemplate, updateReceiptTemplate, deactivateReceiptTemplate, previewReceiptTemplate, type Printer, type ReceiptTemplate, type ReceiptTemplateDocumentType } from '../printing';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import Field, { fieldControlClass, fieldTextareaClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';

const empty = { name: '', content: '', document_type: 'check_nonfiscal' as ReceiptTemplateDocumentType, cpl: 48, printer_class: 'front', description: '' };
function toDraft(template: ReceiptTemplate) { return { name: template.name, content: template.content, document_type: template.document_type, cpl: template.cpl, printer_class: template.printer_class, description: template.description }; }

// Принтеры остаются Edge-owned. Cloud редактирует только существующий scope
// restaurant receipt template overrides, не аппаратное подключение принтера.
export default function RestaurantPrintSettings({ restaurantId, entitlements }: { restaurantId: string; entitlements: Record<string, boolean> }) {
  const { t } = useI18n(); const { requestNavigation } = useNavigationGuard();
  const mutation = useRef(false); const previewVersion = useRef(0);
  const [printers, setPrinters] = useState<Printer[]>([]); const [templates, setTemplates] = useState<ReceiptTemplate[]>([]);
  const [editing, setEditing] = useState<ReceiptTemplate | 'new' | null>(null); const [draft, setDraft] = useState(empty);
  const [error, setError] = useState<unknown>(null); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(false); const [preview, setPreview] = useState(''); const [previewLoading, setPreviewLoading] = useState(false);
  const { identity } = useUserProfile();
  const types = selectReceiptTemplateTypes(entitlements);
  const permitted = types.includes(draft.document_type);
  const scopeKey = JSON.stringify([restaurantId, identity?.employee_id, identity?.organization_manage, permitted]);
  // Контекст меняется при отзыве текущего типа; regrant не разрешает старый callback.
  const activeContext = useRef({ scopeKey });
  if (activeContext.current.scopeKey !== scopeKey) activeContext.current = { scopeKey };
  const context = activeContext.current; const dialogContext = useRef(context);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; previewVersion.current++; }; }, []);
  const isCurrent = () => mounted.current && activeContext.current === context;
  const editorOpen = editing !== null && permitted && dialogContext.current === context;
  useEffect(() => { if (dialogContext.current !== context) { setEditing(null); setDeactivating(false); setSaving(false); setPreview(''); previewVersion.current++; } }, [scopeKey]);
  useDraftGuard(Boolean(editorOpen && editing && JSON.stringify(draft) !== JSON.stringify(editing === 'new' ? empty : toDraft(editing))), () => setEditing(null));
  useEffect(() => {
    let current = true; void Promise.all([listPrinters(restaurantId), listReceiptTemplates()]).then(([printers, templates]) => { if (current) { setPrinters(printers); setTemplates(templates); } }).catch(cause => { if (current) setError(cause); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [restaurantId, identity?.employee_id]);
  function open(value: ReceiptTemplate | 'new') { if (value !== 'new' && !types.includes(value.document_type)) return; const nextKey = JSON.stringify([restaurantId, identity?.employee_id, identity?.organization_manage, true]); if (activeContext.current.scopeKey !== nextKey) activeContext.current = { scopeKey: nextKey }; dialogContext.current = activeContext.current; previewVersion.current++; setPreviewLoading(false); setEditing(value); setDraft(value === 'new' ? empty : toDraft(value)); setPreview(''); setError(null); }
  async function reloadTemplates() { if (!isCurrent()) return; const list = await listReceiptTemplates(); if (isCurrent()) setTemplates(list); }
  async function save() {
    if (!isCurrent() || !editorOpen || saving || mutation.current || !editing || !draft.name.trim() || !draft.content.trim()) return; mutation.current = true; setSaving(true); setError(null);
    try {
      const payload = { ...draft, name: draft.name.trim(), restaurant_id: restaurantId };
      const saved = editing === 'new' ? await createReceiptTemplate(payload) : await updateReceiptTemplate(editing.id, payload);
      if (!isCurrent()) return;
      setEditing(saved); setDraft(toDraft(saved));
      await reloadTemplates(); if (isCurrent()) setEditing(null);
    } catch (cause) { if (isCurrent()) setError(cause); } finally { mutation.current = false; if (isCurrent()) setSaving(false); }
  }
  async function deactivate() {
    if (!isCurrent() || !editorOpen || !editing || editing === 'new' || saving || mutation.current) return; mutation.current = true; setSaving(true); setError(null);
    try { await deactivateReceiptTemplate(editing.id); if (!isCurrent()) return; await reloadTemplates(); if (!isCurrent()) return; setDeactivating(false); setEditing(null); }
    catch (cause) { if (isCurrent()) setError(cause); } finally { mutation.current = false; if (isCurrent()) setSaving(false); }
  }
  async function activate() {
    if (!editing || editing === 'new' || editing.is_default || saving || mutation.current) return;
    mutation.current = true; setSaving(true); setError(null);
    try { await updateReceiptTemplate(editing.id, { is_default: true }); if (!isCurrent()) return; await reloadTemplates(); if (isCurrent()) setEditing(null); }
    catch (cause) { if (isCurrent()) setError(cause); } finally { mutation.current = false; if (isCurrent()) setSaving(false); }
  }
  async function showPreview() {
    if (!isCurrent() || !editorOpen || previewLoading) return; const version = ++previewVersion.current; setPreviewLoading(true); setError(null);
    try { const svg = await previewReceiptTemplate(draft); if (isCurrent() && version === previewVersion.current) setPreview(svg); }
    catch (cause) { if (isCurrent() && version === previewVersion.current) setError(cause); } finally { if (isCurrent() && version === previewVersion.current) setPreviewLoading(false); }
  }
  const visibleTemplates = templates.filter(template => types.includes(template.document_type));
  const overrides = visibleTemplates.filter(template => template.restaurant_id === restaurantId);
  const networkTemplates = visibleTemplates.filter(template => !template.restaurant_id && template.is_active);
  return <div className="space-y-8">
    {loading ? <LoadingSkeleton cards={2} /> : null}{error && !editing ? <SafeErrorBanner error={error} /> : null}
    <section className="ring-section"><h3>{t('printers.listTitle')}</h3><p className="mb-3 border-l-2 border-pos-accent bg-pos-accent-soft p-3 text-xs text-pos-text-secondary">{t('restaurantWorkspace.printersEdgeOwned')}</p><div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('printers.columns.name')}</th><th>{t('printers.columns.connection')}</th><th>{t('printers.form.codepage')}</th><th>{t('printers.form.paperCutType')}</th><th>{t('printers.form.cpl')}</th></tr></thead><tbody>{printers.map(printer => <tr key={printer.id}><td>{printer.name}</td><td>{t(`printers.types.${printer.type}`)}{printer.address ? <small className="block font-mono">{printer.address}:{printer.port}</small> : null}</td><td className="font-mono">{printer.codepage || '—'}</td><td>{t(`printers.paperCuts.${printer.paper_cut_type}`)}</td><td className="text-right tabular-nums">{printer.cpl}</td></tr>)}</tbody></table></div>{!printers.length ? <p className="text-xs text-pos-text-secondary">{t('printers.empty')}</p> : null}</section>
    <section className="ring-section"><div className="flex flex-wrap items-center justify-between gap-2"><h3>{t('restaurantWorkspace.templateOverrides')}</h3><Button icon={Plus} onClick={() => open('new')}>{t('restaurantWorkspace.overrideTemplate')}</Button></div><div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('receiptTemplates.form.documentType')}</th><th>{t('receiptTemplates.form.name')}</th><th>{t('restaurants.form.status')}</th><th aria-label={t('restaurants.actions.edit')} /></tr></thead><tbody>{overrides.map(template => <tr key={template.id}><td>{t(`receiptTemplates.documentTypes.${template.document_type}`)}</td><td>{template.name}</td><td>{t(template.is_default && template.is_active ? 'receiptTemplates.appliedBadge' : template.is_active ? 'references.status.active' : 'printers.inactiveBadge')}</td><td><IconButton icon={Pencil} variant="ghost" label={`${t('restaurants.actions.edit')}: ${template.name}`} onClick={() => open(template)} /></td></tr>)}</tbody></table></div>{!overrides.length ? <p className="text-xs text-pos-text-secondary">{t('restaurantWorkspace.networkTemplatesApply')}</p> : null}</section>
    <Modal width="lg" open={editorOpen} title={t('restaurantWorkspace.templateOverrides')} closeLabel={t('restaurants.form.cancel')} onClose={() => { if (!saving) requestNavigation(() => setEditing(null)); }} footer={<>{editing && editing !== 'new' && !editing.is_default && editing.is_active ? <Button disabled={saving || JSON.stringify(draft) !== JSON.stringify(toDraft(editing))} onClick={() => void activate()}>{t('receiptTemplates.activate')}</Button> : null}{editing && editing !== 'new' && editing.is_active ? <Button variant="destructive" disabled={saving} onClick={() => setDeactivating(true)}>{t('receiptTemplates.deactivate')}</Button> : null}<Button disabled={saving} onClick={() => requestNavigation(() => setEditing(null))}>{t('restaurants.form.cancel')}</Button><Button variant="primary" disabled={saving || !draft.name.trim() || !draft.content.trim()} onClick={() => void save()}>{t('receiptTemplates.saveTemplate')}</Button></>}>
      {error ? <SafeErrorBanner error={error} /> : null}
      {editing === 'new' ? <Field label={t('restaurantWorkspace.copyNetworkTemplate')} htmlFor="network-template"><select id="network-template" className={fieldControlClass()} value="" onChange={event => { const template = networkTemplates.find(item => item.id === event.target.value); if (template) setDraft(toDraft(template)); }}><option value="">{t('integrations.choose')}</option>{networkTemplates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</select></Field> : null}
      <Field label={t('receiptTemplates.form.name')} htmlFor="override-name"><input id="override-name" className={fieldControlClass()} disabled={saving} value={draft.name} onChange={event => setDraft(value => ({ ...value, name: event.target.value }))} /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label={t('receiptTemplates.form.documentType')} htmlFor="override-type"><select id="override-type" className={fieldControlClass()} disabled={saving} value={draft.document_type} onChange={event => setDraft(value => ({ ...value, document_type: event.target.value as ReceiptTemplateDocumentType }))}>{types.map(type => <option key={type} value={type}>{t(`receiptTemplates.documentTypes.${type}`)}</option>)}</select></Field><Field label={t('receiptTemplates.form.cpl')} htmlFor="override-cpl"><select id="override-cpl" className={fieldControlClass()} disabled={saving} value={draft.cpl} onChange={event => setDraft(value => ({ ...value, cpl: Number(event.target.value) }))}>{[32,40,48,58].map(cpl => <option key={cpl} value={cpl}>{cpl}</option>)}</select></Field></div><Field label={t('receiptTemplates.form.content')} htmlFor="override-content"><textarea id="override-content" rows={12} className={`${fieldTextareaClass()} font-mono`} disabled={saving} value={draft.content} onChange={event => setDraft(value => ({ ...value, content: event.target.value }))} /></Field><Button icon={Eye} disabled={previewLoading || !draft.content.trim()} onClick={() => void showPreview()}>{t('receiptTemplates.previewTitle')}</Button>{preview ? <img alt={t('receiptTemplates.previewTitle')} className="max-w-full" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(preview)}`} /> : null}
    </Modal><ConfirmDialog open={editorOpen && deactivating} onCancel={() => setDeactivating(false)} onConfirm={() => void deactivate()} title={t('receiptTemplates.confirmDeactivateTitle')} description={t('receiptTemplates.confirmDeactivateBody')} confirmLabel={t('receiptTemplates.deactivate')} cancelLabel={t('restaurants.form.cancel')} disabled={saving} tone="danger" />
  </div>;
}
