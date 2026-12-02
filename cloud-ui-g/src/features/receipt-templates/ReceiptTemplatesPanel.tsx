import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { listRestaurants } from '../organization';
import { listReceiptTemplates, selectReceiptTemplateTypes, type ReceiptTemplate, type ReceiptTemplateDocumentType } from '../printing';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button from '../../shared/ui/Button';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import TemplateListPanel from './TemplateListPanel';
import TemplateEditorPanel from './TemplateEditorPanel';

// ReceiptTemplatesPanel использует server scope; ресторанные overrides доступны
// также в настройках ресторана. Список перечитывается после mutation.
export default function ReceiptTemplatesPanel({ entitlements }: { entitlements: Record<string, boolean> }) {
  const { t } = useI18n(); const { requestNavigation } = useNavigationGuard();
  const [restaurantNames, setRestaurantNames] = useState<Record<string,string>>({});
  const [templates, setTemplates] = useState<ReceiptTemplate[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState<ReceiptTemplate | null>(null); const [open, setOpen] = useState(false); const [filter, setFilter] = useState<ReceiptTemplateDocumentType | ''>('');
  const version = useRef(0); const [saving, setSaving] = useState(false);
  const { identity } = useUserProfile();
  const documentTypes = selectReceiptTemplateTypes(entitlements);
  const [draftType, setDraftType] = useState<ReceiptTemplateDocumentType>('check_nonfiscal');
  const permitted = documentTypes.includes(draftType);
  const scopeKey = JSON.stringify([identity?.employee_id, identity?.organization_manage, permitted]);
  // Контекст меняется при отзыве текущего типа; regrant не разрешает старый callback.
  const activeContext = useRef({ scopeKey });
  if (activeContext.current.scopeKey !== scopeKey) activeContext.current = { scopeKey };
  const context = activeContext.current; const dialogContext = useRef(context);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const isCurrent = () => mounted.current && activeContext.current === context;
  useEffect(() => { if (dialogContext.current !== context) { setOpen(false); setSaving(false); } }, [scopeKey]);
  const editorOpen = open && permitted && dialogContext.current === context;
  const visibleTemplates = templates.filter(template => documentTypes.includes(template.document_type));

  async function reload() { const request = ++version.current; setLoading(true); setError(null); try { const [list, restaurants] = await Promise.all([listReceiptTemplates(),listRestaurants()]); if (request === version.current) { setTemplates(list); setRestaurantNames(Object.fromEntries(restaurants.map(item => [item.id,item.name]))); } } catch (cause) { if (request === version.current) setError(cause); } finally { if (request === version.current) setLoading(false); } }
  useEffect(() => { void reload(); return () => { version.current++; }; }, [identity?.employee_id]);
  async function saved(template: ReceiptTemplate) { if (!isCurrent()) return; setSelected(template); await reload(); }
  function close() { if (!saving) requestNavigation(() => setOpen(false)); }
  function begin(template: ReceiptTemplate | null) { if (template && !documentTypes.includes(template.document_type)) return; requestNavigation(() => { const nextKey = JSON.stringify([identity?.employee_id, identity?.organization_manage, true]); if (activeContext.current.scopeKey !== nextKey) activeContext.current = { scopeKey: nextKey }; dialogContext.current = activeContext.current; setDraftType(template?.document_type ?? 'check_nonfiscal'); setSelected(template); setOpen(true); }); }
  return <section className="space-y-4">
    {error ? <div className="space-y-2"><SafeErrorBanner error={error} /><Button variant="secondary" icon={RefreshCw} disabled={loading} onClick={() => void reload()}>{t('ui.retry')}</Button></div> : null}
    {loading && !templates.length ? <LoadingSkeleton cards={1} /> : <TemplateListPanel restaurantNames={restaurantNames} documentTypes={documentTypes} templates={visibleTemplates} selectedId={selected?.id ?? null} filterDocType={filter && documentTypes.includes(filter) ? filter : ''} onSelect={begin} onNew={() => begin(null)} onFilterChange={setFilter} />}
    <Modal width="xl" open={editorOpen} onClose={close} title={selected ? selected.name : t('receiptTemplates.newTemplate')} closeLabel={t('staff.common.cancel')}>
      {editorOpen ? <TemplateEditorPanel documentTypes={documentTypes} onDocumentTypeChange={setDraftType} template={selected} onSaved={saved} onDeactivated={saved} onSavingChange={setSaving} onClose={close} /> : null}
    </Modal>
  </section>;
}
