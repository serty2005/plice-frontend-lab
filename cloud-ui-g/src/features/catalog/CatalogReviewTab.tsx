import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { listCatalogItems, type CatalogItem } from './';
import { listEmployees, type Employee } from '../staff';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Modal from '../../shared/ui/Modal';
import { formatIsoDateTime } from '../../shared/utils/format';
import { decideCatalogSuggestion, getCatalogReviewAudit, getCatalogSuggestion, listCatalogSuggestions, type CatalogReviewAudit, type CatalogSuggestion } from './reviewApi';

/** Менеджер рассматривает Edge-предложения; каталог изменяет только серверное approve. */
export default function CatalogReviewTab({ restaurantId }: { restaurantId: string }) {
  const { t, locale } = useI18n(); const { identity } = useUserProfile(); const { requestNavigation } = useNavigationGuard(); const canManage = Boolean(identity?.organization_manage);
  const [rows, setRows] = useState<CatalogSuggestion[]>([]); const [catalog, setCatalog] = useState<CatalogItem[]>([]); const [employees, setEmployees] = useState<Employee[]>([]);
  const [status, setStatus] = useState('pending'); const [offset, setOffset] = useState(0); const [search, setSearch] = useState(''); const [loading, setLoading] = useState(false); const [error, setError] = useState<unknown>(null);
  const [detail, setDetail] = useState<CatalogSuggestion | null>(null); const [audit, setAudit] = useState<CatalogReviewAudit[]>([]); const [comment, setComment] = useState(''); const [detailError, setDetailError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const generation = useRef(0); const detailGeneration = useRef(0); const pending = useRef(false); const [mustReread, setMustReread] = useState(false);
  useDraftGuard(Boolean(detail && comment), () => setComment(''));
  const reload = async () => {
    if (!canManage) return; const own = ++generation.current; setLoading(true); setError(null);
    try { const [next, items, people] = await Promise.all([listCatalogSuggestions(restaurantId, status, offset), listCatalogItems(), listEmployees()]); if (own === generation.current) { setRows(next); setCatalog(items); setEmployees(people); } }
    catch (cause) { if (own === generation.current) setError(cause); } finally { if (own === generation.current) setLoading(false); }
  };
  useEffect(() => { void reload(); return () => { generation.current++; detailGeneration.current++; }; }, [restaurantId, status, offset, canManage]);
  const open = async (id: string) => {
    const own = ++detailGeneration.current; setBusy(true); setDetailError(null);
    try { const [next, history] = await Promise.all([getCatalogSuggestion(id), getCatalogReviewAudit(id)]); if (own === detailGeneration.current && (!restaurantId || next.restaurant_id === restaurantId)) { setDetail(next); setAudit(history); setComment(''); setMustReread(false); } }
    catch (cause) { if (own === detailGeneration.current) setDetailError(cause); } finally { if (own === detailGeneration.current) setBusy(false); }
  };
  const decide = async (action: 'approve' | 'reject' | 'request-changes') => {
    if (!detail || !identity || pending.current || mustReread || detail.status !== 'pending') return;
    pending.current = true; setBusy(true); setDetailError(null);
    try { const next = await decideCatalogSuggestion(detail.id, action, identity.employee_id, comment.trim()); setDetail(next); setComment(''); setAudit(await getCatalogReviewAudit(next.id)); await reload(); }
    catch (cause) { setDetailError(cause); setMustReread(true); } finally { pending.current = false; setBusy(false); }
  };
  const itemName = (row: CatalogSuggestion) => catalog.find((item) => item.id === row.catalog_item_id)?.name ?? row.proposed_item?.name ?? t('catalogReview.newItem');
  const person = (id?: string) => employees.find((employee) => employee.id === id)?.name ?? '—';
  if (!canManage) return <EmptyState title={t('workspace.noAccess')} description={t('workspace.noAccessBody')} />;
  return <section className="space-y-4">
    <div className="ui-toolbar"><input className="ui-input max-w-xs" aria-label={t('catalogMenu.search.label')} placeholder={t('catalogMenu.search.placeholder')} value={search} onChange={(event) => setSearch(event.target.value)} />
      <select className="ui-input w-auto" aria-label={t('catalog.items.fields.status')} value={status} onChange={(event) => { const next = event.target.value; requestNavigation(() => { setStatus(next); setOffset(0); setDetail(null); }); }}><option value="">{t('catalogReview.allStatuses')}</option>{['pending', 'approved', 'rejected', 'changes_requested'].map((value) => <option key={value} value={value}>{t(`catalogReview.statuses.${value}`)}</option>)}</select>
      <IconButton icon={RefreshCw} label={t('ui.retry')} disabled={busy} onClick={() => void reload()} /></div>
    {error ? <SafeErrorBanner error={error} /> : null}{detailError && !detail ? <SafeErrorBanner error={detailError} /> : null}
    {loading ? <p role="status" className="text-pos-text-muted">{t('common.loading')}</p> : null}
    <DataTable rows={rows.filter((row) => `${itemName(row)} ${row.reason ?? ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))} rowKey={(row) => row.id} emptyLabel={t('catalogReview.empty')} onRowClick={(row) => requestNavigation(() => void open(row.id))} columns={[
      { key: 'item', header: t('catalog.items.fields.name'), render: itemName },
      { key: 'action', header: t('catalogReview.action'), render: (row) => t(`catalogReview.actions.${['create', 'create_item', 'create_dish'].includes(row.action) ? 'create' : 'update'}`) },
      { key: 'reason', header: t('catalogReview.reason'), render: (row) => row.reason ?? '—' },
      { key: 'status', header: t('catalog.items.fields.status'), render: (row) => t(`catalogReview.statuses.${row.status}`) },
      { key: 'date', header: t('catalogReview.date'), render: (row) => formatIsoDateTime(row.suggested_at, locale) },
    ]} />
    <div className="ui-toolbar"><Button disabled={offset === 0 || loading} onClick={() => requestNavigation(() => { setOffset(Math.max(0, offset - 50)); setDetail(null); })}>{t('catalogReview.previous')}</Button><span className="text-pos-text-muted">{offset + 1}–{offset + rows.length}</span><Button disabled={rows.length < 50 || loading} onClick={() => requestNavigation(() => { setOffset(offset + 50); setDetail(null); })}>{t('catalogReview.next')}</Button></div>
    {detail ? <Modal width="lg" open title={detail.proposed_item?.name ?? itemName(detail)} onClose={() => { if (!busy) requestNavigation(() => setDetail(null)); }} closeLabel={t('common.cancel')}>
      <div className="space-y-4"><IconButton icon={RefreshCw} label={t('ui.retry')} disabled={busy} onClick={() => requestNavigation(() => void open(detail.id))} />{detailError ? <SafeErrorBanner error={detailError} /> : null}<dl className="ui-detail-list"><dt>{t('catalog.items.fields.status')}</dt><dd>{t(`catalogReview.statuses.${detail.status}`)}</dd><dt>{t('catalogReview.reason')}</dt><dd>{detail.reason || '—'}</dd><dt>{t('catalogReview.reviewer')}</dt><dd>{person(detail.reviewed_by_employee_id)}</dd><dt>{t('catalogReview.comment')}</dt><dd>{detail.review_comment || '—'}</dd></dl>
        {detail.proposed_item ? <section className="ui-form-section"><h3 className="ui-section-heading">{t('catalogReview.proposed')}</h3><dl className="ui-detail-list">{Object.entries(detail.proposed_item).filter(([key, value]) => key !== 'catalog_item_id' && value).map(([key, value]) => <div key={key}><dt>{t(`catalogReview.fields.${key}`)}</dt><dd>{key === 'kind' ? t(`catalog.kinds.${value}`) : value}</dd></div>)}</dl></section> : null}
        {detail.status === 'pending' ? <><label className="ui-field"><span>{t('catalogReview.comment')}</span><textarea className="ui-input h-auto min-h-24 py-2" value={comment} disabled={busy} onChange={(event) => setComment(event.target.value)} /></label><div className="ui-savebar"><Button variant="primary" disabled={busy || mustReread} onClick={() => void decide('approve')}>{t('catalogReview.approve')}</Button><Button disabled={busy || mustReread} onClick={() => void decide('request-changes')}>{t('catalogReview.requestChanges')}</Button><Button variant="destructive" disabled={busy || mustReread} onClick={() => void decide('reject')}>{t('catalogReview.reject')}</Button></div></> : null}
        <h3 className="ui-section-heading">{t('catalogReview.history')}</h3><DataTable rows={audit} rowKey={(row) => row.event_id} emptyLabel={t('catalogReview.noHistory')} columns={[
          { key: 'action', header: t('catalogReview.action'), render: (row) => t(`catalogReview.auditActions.${row.action}`) },
          { key: 'actor', header: t('catalogReview.reviewer'), render: (row) => person(row.actor_employee_id) },
          { key: 'date', header: t('catalogReview.date'), render: (row) => formatIsoDateTime(row.occurred_at, locale) },
        ]} />
      </div>
    </Modal> : null}
  </section>;
}
