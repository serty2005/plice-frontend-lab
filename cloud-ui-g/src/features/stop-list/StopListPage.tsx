import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { listCatalogItems, type CatalogItem } from '../catalog';
import { listEmployees, type Employee } from '../staff';
import { createUuidV7 } from '../inventory';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Badge from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import DataTable, { Pagination, type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass, fieldTextareaClass } from '../../shared/ui/Field';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Modal from '../../shared/ui/Modal';
import Tabs from '../../shared/ui/Tabs';
import { formatIsoDateTime } from '../../shared/utils/format';
import {
  assignStopListReview, getStopListAudit, getStopListReview, listStopList, listStopListReviews,
  reviewStopList, saveStopList, type StopListAuditEvent, type StopListEntry, type StopListReview,
} from './api';

/** Ресторанный стоп-лист и manager review используют только серверное состояние. */
export default function StopListPage({ restaurantId }: { restaurantId: string }) {
  const { t, locale } = useI18n();
  const { identity } = useUserProfile();
  const { requestNavigation } = useNavigationGuard();
  const canManage = Boolean(identity?.organization_manage);
  const [tab, setTab] = useWorkspaceTab('active', ['active', 'review']);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [entries, setEntries] = useState<StopListEntry[]>([]);
  const [reviews, setReviews] = useState<StopListReview[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selected, setSelected] = useState<StopListReview | null>(null);
  const [audit, setAudit] = useState<StopListAuditEvent[]>([]);
  const [editor, setEditor] = useState<StopListEntry | 'new' | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [comment, setComment] = useState('');
  const [assignee, setAssignee] = useState('');
  const loadVersion = useRef(0);
  const detailVersion = useRef(0);
  useDraftGuard(Boolean(selected && (comment || assignee !== (selected.assigned_to_employee_id ?? ''))));

  const reload = useCallback(async () => {
    if (!restaurantId || !canManage) return;
    const version = ++loadVersion.current;
    setLoading(true); setError(null);
    try {
      const [nextEntries, nextReviews, nextCatalog, nextEmployees] = await Promise.all([
        listStopList(restaurantId), listStopListReviews(restaurantId, statusFilter, offset),
        listCatalogItems(restaurantId), listEmployees(),
      ]);
      if (version !== loadVersion.current) return;
      setEntries(nextEntries); setReviews(nextReviews); setCatalog(nextCatalog); setEmployees(nextEmployees);
    } catch (cause) { if (version === loadVersion.current) setError(cause); }
    finally { if (version === loadVersion.current) setLoading(false); }
  }, [canManage, offset, restaurantId, statusFilter]);
  useEffect(() => { void reload(); return () => { loadVersion.current += 1; detailVersion.current += 1; }; }, [reload]);
  useEffect(() => { setSelected(null); setEditor(null); setComment(''); setAssignee(''); setOffset(0); }, [restaurantId]);

  const openReview = async (id: string) => {
    const version = ++detailVersion.current;
    setDetailLoading(true); setDetailError(null);
    try {
      const [detail, history] = await Promise.all([getStopListReview(id), getStopListAudit(id)]);
      if (version !== detailVersion.current || detail.restaurant_id !== restaurantId) return;
      setSelected(detail); setAudit(history); setComment(''); setAssignee(detail.assigned_to_employee_id ?? '');
    } catch (cause) { if (version === detailVersion.current) setDetailError(cause); }
    finally { if (version === detailVersion.current) setDetailLoading(false); }
  };
  const decide = async (action: 'approve' | 'reject' | 'request-changes') => {
    if (!selected || busy || !identity || detailError) return;
    setBusy(true); setDetailError(null);
    try {
      const next = await reviewStopList(selected.id, action, identity.employee_id, comment.trim());
      setSelected(next); setComment(''); await reload();
    } catch (cause) { setDetailError(cause); }
    finally { setBusy(false); }
  };
  const assign = async () => {
    if (!selected || busy || !identity || detailError) return;
    setBusy(true); setDetailError(null);
    try {
      await assignStopListReview(selected.id, createUuidV7(), identity.employee_id, assignee, comment.trim());
      await openReview(selected.id); await reload();
    } catch (cause) { setDetailError(cause); }
    finally { setBusy(false); }
  };
  const itemName = (id: string) => catalog.find(item => item.id === id)?.name ?? t('ux.itemUnavailable');
  const employeeName = (id?: string) => employees.find(employee => employee.id === id)?.name ?? (id ? t('ux.employeeUnavailable') : '—');
  const sourceLabel = (source: string) => t(`ux.stopListSources.${source === 'cloud' ? 'cloud' : source === 'edge' ? 'edge' : source === 'edge_review' ? 'edgeReview' : 'other'}`);
  const active = entries.filter(entry => entry.active && `${itemName(entry.catalog_item_id)} ${entry.reason}`.toLowerCase().includes(query.toLowerCase()));
  const entryColumns: DataTableColumn<StopListEntry>[] = [
    { key: 'item', header: t('ringOperations.stopList.item'), render: entry => <button className="ui-link text-left" onClick={() => setEditor(entry)}>{itemName(entry.catalog_item_id)}</button> },
    { key: 'quantity', header: t('inventory.quantity'), align: 'right', render: entry => entry.available_quantity ?? '—' },
    { key: 'reason', header: t('ringOperations.stopList.reason'), render: entry => entry.reason || '—' },
    { key: 'source', header: t('ringOperations.stopList.source'), render: entry => sourceLabel(entry.source) },
    { key: 'updated', header: t('ringOperations.stopList.updated'), render: entry => formatIsoDateTime(entry.updated_at, locale) },
  ];
  const reviewColumns: DataTableColumn<StopListReview>[] = [
    { key: 'item', header: t('ringOperations.stopList.item'), render: review => <button className="ui-link text-left" onClick={() => requestNavigation(() => { void openReview(review.id); })}>{itemName(review.catalog_item_id)}</button> },
    { key: 'status', header: t('ringOperations.stopList.status'), render: review => <Badge tone={review.status === 'pending' ? 'warning' : review.status === 'approved' ? 'success' : 'neutral'}>{t(`ringOperations.stopList.states.${review.status}`)}</Badge> },
    { key: 'quantity', header: t('inventory.quantity'), align: 'right', render: review => review.available_quantity ?? '—' },
    { key: 'assignee', header: t('ringOperations.stopList.assignee'), render: review => employeeName(review.assigned_to_employee_id) },
    { key: 'reason', header: t('ringOperations.stopList.reason'), render: review => review.reason || '—' },
    { key: 'date', header: t('ringOperations.stopList.updated'), render: review => formatIsoDateTime(review.updated_at, locale) },
  ];
  if (!canManage) return <EmptyState title={t('inventory.noPermission')} description={t('ringOperations.stopList.noAccess')} />;
  if (!restaurantId) return <EmptyState title={t('reports.restaurantRequiredTitle')} description={t('reports.restaurantRequiredDescription')} />;
  return <div className="min-w-0 space-y-4">
    <header className="ui-toolbar justify-between"><h2 className="sr-only">{t('ringOperations.stopList.title')}</h2><Button icon={Plus} variant="primary" onClick={() => requestNavigation(() => { setSelected(null); setComment(''); setEditor('new'); })}>{t('ringOperations.stopList.create')}</Button></header>
    <Tabs tabs={[{ id: 'active', label: t('ringOperations.stopList.active') }, { id: 'review', label: t('ringOperations.stopList.review') }]} activeId={tab} onChange={id => requestNavigation(() => setTab(id as 'active' | 'review'))} />
    <div className="ui-toolbar flex flex-wrap gap-2">
      {tab === 'active' ? <input className={`${fieldControlClass()} max-w-sm`} aria-label={t('ringOperations.stopList.search')} placeholder={t('ringOperations.stopList.search')} value={query} onChange={event => setQuery(event.target.value)} /> : <select className={`${fieldControlClass()} max-w-xs`} aria-label={t('ringOperations.stopList.status')} value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setOffset(0); }}><option value="">{t('ringOperations.stopList.allStates')}</option>{['pending', 'approved', 'rejected', 'changes_requested'].map(value => <option key={value} value={value}>{t(`ringOperations.stopList.states.${value}`)}</option>)}</select>}
      <Button icon={RefreshCw} disabled={loading} onClick={() => { void reload(); }}>{t('inventory.refresh')}</Button>
    </div>
    {error ? <SafeErrorBanner error={error} /> : null}
    {detailError && !selected ? <SafeErrorBanner error={detailError} /> : null}
    {loading || detailLoading ? <LoadingSkeleton cards={3} /> : tab === 'active' ? <DataTable columns={entryColumns} rows={active} rowKey={item => item.id} emptyLabel={t('ringOperations.stopList.empty')} /> : <DataTable columns={reviewColumns} rows={reviews} rowKey={item => item.id} emptyLabel={t('ringOperations.stopList.empty')} />}
    {tab === 'review' ? <Pagination offset={offset} limit={50} rowCount={reviews.length} onPrev={() => setOffset(Math.max(0, offset - 50))} onNext={() => setOffset(offset + 50)} previousLabel={t('reports.pagination.previous')} nextLabel={t('reports.pagination.next')} rangeLabel={(from, to) => `${from + 1}–${to}`} /> : null}
    <Modal width="lg" open={selected !== null} title={t('ringOperations.stopList.review')} closeLabel={t('suppliers.actions.close')} onClose={() => requestNavigation(() => { setSelected(null); setComment(''); })} footer={selected?.status === 'pending' ? <><Button disabled={busy || Boolean(detailError)} onClick={() => { void decide('approve'); }} variant="primary">{t('ringOperations.stopList.approve')}</Button><Button disabled={busy || Boolean(detailError) || !comment.trim()} onClick={() => { void decide('request-changes'); }}>{t('ringOperations.stopList.requestChanges')}</Button><Button disabled={busy || Boolean(detailError) || !comment.trim()} onClick={() => { void decide('reject'); }} variant="destructive">{t('ringOperations.stopList.reject')}</Button></> : undefined}>
      {selected ? <div className="space-y-4">
        {detailError ? <div className="space-y-2"><SafeErrorBanner error={detailError} /><Button disabled={busy || detailLoading} onClick={() => { void openReview(selected.id); }}>{t('inventory.refresh')}</Button></div> : null}
        <h2 className="text-base font-semibold">{itemName(selected.catalog_item_id)}</h2>
        <dl className="ui-detail-list grid gap-3 sm:grid-cols-2">{[
          [t('ringOperations.stopList.status'), t(`ringOperations.stopList.states.${selected.status}`)],
          [t('inventory.quantity'), selected.available_quantity ?? '—'], [t('ringOperations.stopList.reason'), selected.reason || '—'],
          [t('ringOperations.stopList.source'), sourceLabel(selected.source)],
          [t('ringOperations.stopList.assignee'), employeeName(selected.assigned_to_employee_id)],
          [t('ringOperations.stopList.reviewedBy'), employeeName(selected.reviewed_by_employee_id)],
        ].map(([label, value]) => <div key={String(label)}><dt className="text-xs text-pos-text-muted">{label}</dt><dd className="break-all">{value}</dd></div>)}</dl>
        <details className="text-sm"><summary className="cursor-pointer text-pos-text-secondary">{t('ux.technicalDetails')}</summary><dl className="ui-detail-list mt-3 grid gap-3 sm:grid-cols-2">{[
          [t('ringOperations.stopList.item'), selected.catalog_item_id], [t('ringOperations.stopList.conflict'), selected.conflict_policy],
          [t('ringOperations.stopList.source'), selected.source], [t('ringOperations.stopList.device'), selected.device_id],
          [t('ringOperations.stopList.assignee'), selected.assigned_to_employee_id], [t('ringOperations.stopList.reviewedBy'), selected.reviewed_by_employee_id],
        ].map(([label, value]) => <div key={label}><dt className="text-xs text-pos-text-muted">{label}</dt><dd className="break-all font-mono text-xs">{value || '—'}</dd></div>)}</dl></details>
        {selected.review_comment ? <p>{selected.review_comment}</p> : null}
        {selected.status === 'pending' ? <><Field label={t('ringOperations.stopList.comment')} htmlFor="stop-review-comment"><textarea id="stop-review-comment" className={fieldTextareaClass()} value={comment} disabled={busy} onChange={event => setComment(event.target.value)} /></Field><Field label={t('ringOperations.stopList.assignee')} htmlFor="stop-review-assignee"><select id="stop-review-assignee" className={fieldControlClass()} value={assignee} disabled={busy} onChange={event => setAssignee(event.target.value)}><option value="">{t('ringOperations.stopList.unassigned')}</option>{employees.filter(employee => employee.status === 'active').map(employee => <option key={employee.id} value={employee.id}>{employee.name}</option>)}</select></Field><Button disabled={busy || Boolean(detailError) || assignee === (selected.assigned_to_employee_id ?? '')} onClick={() => { void assign(); }}>{t('ringOperations.stopList.assign')}</Button><p className="text-xs text-pos-text-muted">{t('ringOperations.stopList.reasonHint')}</p></> : null}
        <section className="ui-form-section"><h3>{t('ringOperations.stopList.audit')}</h3>{audit.length ? <ul className="divide-y divide-pos-border">{audit.map(event => <li key={event.event_id} className="py-2"><span>{employeeName(event.actor_employee_id)} · {employeeName(event.target_employee_id)}</span><details className="text-xs text-pos-text-muted"><summary className="cursor-pointer">{t('ux.technicalDetails')}</summary><p className="break-all font-mono">{event.actor_employee_id || '—'} · {event.target_employee_id || '—'}</p></details><span className="block text-xs text-pos-text-muted">{formatIsoDateTime(event.occurred_at, locale)} · {event.reason || t('ringOperations.stopList.noReason')}</span></li>)}</ul> : <p className="text-pos-text-muted">{t('ringOperations.stopList.noAudit')}</p>}</section>
      </div> : null}
    </Modal>
    <StopListEditor entry={editor} restaurantId={restaurantId} catalog={catalog} onClose={() => setEditor(null)} onSaved={async () => { setEditor(null); await reload(); }} />
  </div>;
}

function StopListEditor({ entry, restaurantId, catalog, onClose, onSaved }: { entry: StopListEntry | 'new' | null; restaurantId: string; catalog: CatalogItem[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const { t, locale } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const [itemId, setItemId] = useState(''); const [quantity, setQuantity] = useState(''); const [reason, setReason] = useState(''); const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null); const [dirty, setDirty] = useState(false);
  useDraftGuard(Boolean(entry && dirty));
  useEffect(() => { setItemId(entry && entry !== 'new' ? entry.catalog_item_id : ''); setQuantity(entry && entry !== 'new' && entry.available_quantity != null ? String(entry.available_quantity) : ''); setReason(entry && entry !== 'new' ? entry.reason : ''); setActive(entry && entry !== 'new' ? entry.active : true); setDirty(false); setError(null); }, [entry]);
  const validQuantity = quantity === '' ? !entry || entry === 'new' || entry.available_quantity == null : Number.isFinite(Number(quantity)) && Number(quantity) >= 0;
  const save = async () => { if (busy || !itemId || !validQuantity) return; setBusy(true); setError(null); try { await saveStopList({ restaurant_id: restaurantId, catalog_item_id: itemId, available_quantity: quantity === '' ? null : Number(quantity), reason, active }, entry && entry !== 'new' ? entry.id : ''); setDirty(false); await onSaved(); } catch (cause) { setError(cause); } finally { setBusy(false); } };
  const close = () => { if (!busy) requestNavigation(() => { setDirty(false); onClose(); }); };
  return <Modal width="lg" open={entry !== null} title={t('ringOperations.stopList.entry')} closeLabel={t('suppliers.actions.close')} onClose={close} footer={<><Button disabled={busy} onClick={close}>{t('suppliers.actions.cancel')}</Button><Button disabled={busy || !itemId || !validQuantity || !dirty} variant="primary" onClick={() => { void save(); }}>{t('suppliers.actions.save')}</Button></>}>
    {error ? <SafeErrorBanner error={error} /> : null}
    {entry && entry !== 'new' ? <details className="mb-4 text-xs text-pos-text-muted"><summary className="cursor-pointer">{t('ux.technicalDetails')}</summary><dl className="ui-detail-list mt-2 grid gap-2"><div><dt>{t('ringOperations.stopList.source')}</dt><dd className="break-all font-mono">{entry.source}</dd></div><div><dt>{t('ringOperations.stopList.entry')}</dt><dd className="break-all font-mono">{entry.id}</dd></div><div><dt>{t('ringOperations.stopList.item')}</dt><dd className="break-all font-mono">{entry.catalog_item_id}</dd></div></dl></details> : null}
    <div className="space-y-4"><Field label={t('ringOperations.stopList.item')} htmlFor="stop-entry-item"><select id="stop-entry-item" className={fieldControlClass()} value={itemId} disabled={busy || entry !== 'new'} onChange={event => { setItemId(event.target.value); setDirty(true); }}><option value="">—</option>{catalog.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label={t('inventory.quantity')} htmlFor="stop-entry-quantity" error={!validQuantity ? t('ringOperations.stopList.quantityError') : undefined}><input id="stop-entry-quantity" className={fieldControlClass()} type="number" min="0" step="any" value={quantity} disabled={busy} onChange={event => { setQuantity(event.target.value); setDirty(true); }} /></Field><Field label={t('ringOperations.stopList.reason')} htmlFor="stop-entry-reason"><textarea id="stop-entry-reason" className={fieldTextareaClass()} value={reason} disabled={busy} onChange={event => { setReason(event.target.value); setDirty(true); }} /></Field><label className="flex items-center gap-2"><input type="checkbox" checked={active} disabled={busy} onChange={event => { setActive(event.target.checked); setDirty(true); }} />{t('ringOperations.stopList.activeEntry')}</label></div>
  </Modal>;
}
