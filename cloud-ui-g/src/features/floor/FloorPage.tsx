import { useRequestLifetime } from '../../shared/hooks/useRequestLifetime';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Archive, Pencil, Plus } from 'lucide-react';
import { archiveFloorPlan, archiveTable, createFloorPlan, createTable, listFloorPlans, listRestaurantSections, listTables, updateFloorPlan, updateTable, updateTableLayouts, type FloorPlan, type RestaurantSection, type RestaurantTable, type TableLayout } from '../topology';
import { buildCreateFloorPlanPayload, buildCreateTablePayload, buildUpdateFloorPlanPayload, buildUpdateTablePayload, defaultTableValues, sectionsForFloorPlan, onlySectionId, toTableValues, type TableFormValues } from './floorForms';
import { validateTableLayout, moveTableLayout } from './floorLayout';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { ApiError } from '../../shared/api/errors';

// FloorPage — persisted floorPlan/table CRUD и Cloud-owned layout. Canvas не содержит
// вымышленной занятости; для стола без geometry размещение является явным действием.
export default function FloorPage({ restaurantId, highlightFloorPlanId = '', refreshVersion = 0, onChanged }: { restaurantId: string; highlightFloorPlanId?: string; refreshVersion?: number; onChanged?: () => void }) {
  const isCurrent = useRequestLifetime(restaurantId);
  const { t } = useI18n(); const { requestNavigation, hasDrafts } = useNavigationGuard();
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>([]); const [sections, setSections] = useState<RestaurantSection[]>([]); const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [floorPlanId, setFloorPlanId] = useState(highlightFloorPlanId); const [editingFloorPlan, setEditingFloorPlan] = useState<FloorPlan | 'new' | null>(null); const [floorPlanName, setFloorPlanName] = useState('');
  const [floorPlanSectionIds, setFloorPlanSectionIds] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState<RestaurantTable | null>(null); const [newTable, setNewTable] = useState(false); const [tableEditorOpen, setTableEditorOpen] = useState(false); const [form, setForm] = useState<TableFormValues>(defaultTableValues);
  // Геометрия существующих столов хранится единым черновиком страницы {table_id: layout}:
  // выбор другого стола его не сбрасывает, а «Сохранить» отправляет все изменения одним
  // атомарным пакетом. newLayout — размещение ещё не созданного стола в редакторе.
  const [layoutDrafts, setLayoutDrafts] = useState<Record<string, TableLayout>>({}); const [newLayout, setNewLayout] = useState<TableLayout | null>(null);
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState<unknown>(null); const [archiveTarget, setArchiveTarget] = useState<{ kind: 'floor_plan' | 'table'; id: string; name: string } | null>(null);
  const [layoutReviewed, setLayoutReviewed] = useState(false);
  const [layoutConflict, setLayoutConflict] = useState(false);
  const mutation = useRef(false); const requestVersion = useRef(0);
  const canvas = useRef<HTMLDivElement>(null); const mounted = useRef(true); const dragging = useRef<{ tableId: string; x: number; y: number; width: number; height: number; initial: TableLayout; latest: TableLayout } | null>(null);
  const dragFrame = useRef<number | null>(null);
  const layout = selectedTable ? layoutDrafts[selectedTable.id] ?? selectedTable.layout : newLayout;
  // withDraft оставляет в черновике только отличия от сохранённой геометрии.
  function withDraft(drafts: Record<string, TableLayout>, table: RestaurantTable, value: TableLayout | null) {
    const next = { ...drafts };
    if (value === null || JSON.stringify(value) === JSON.stringify(table.layout)) delete next[table.id]; else next[table.id] = value;
    return next;
  }
  function setDraftFor(table: RestaurantTable, value: TableLayout | null) { setLayoutDrafts(current => withDraft(current, table, value)); }
  function setLayout(next: TableLayout | null | ((current: TableLayout | null) => TableLayout | null)) {
    if (!selectedTable) { setNewLayout(next); return; }
    const table = selectedTable;
    setLayoutDrafts(current => withDraft(current, table, typeof next === 'function' ? next(current[table.id] ?? table.layout) : next));
  }
  const draftCount = Object.keys(layoutDrafts).length; const layoutDirty = draftCount > 0;
  const draftsValid = Object.values(layoutDrafts).every(validateTableLayout) && (!newLayout || validateTableLayout(newLayout));
  const metaDirty = Boolean((selectedTable || newTable) && JSON.stringify(form) !== JSON.stringify(selectedTable ? toTableValues(selectedTable) : { ...defaultTableValues, floor_plan_id: floorPlanId, section_id: onlySectionId(sections, floorPlanId) }));
  const newLayoutDirty = Boolean(newTable && newLayout);
  const floorPlanDirty = Boolean(editingFloorPlan && (floorPlanName !== (editingFloorPlan === 'new' ? '' : editingFloorPlan.name) || JSON.stringify([...floorPlanSectionIds].sort()) !== JSON.stringify(editingFloorPlan === 'new' ? [] : [...editingFloorPlan.section_ids].sort())));
  // Незавершённая форма стола/зала требует подтверждения перед выбором другого стола; один лишь
  // черновик геометрии выбору не мешает — он общий для всех столов страницы.
  const blockingDraft = metaDirty || newLayoutDirty || floorPlanDirty || tableEditorOpen;
  function discardTable() {
    setTableEditorOpen(false);
    setNewTable(false); setNewLayout(null);
    if (selectedTable) setForm(toTableValues(selectedTable));
  }
  function discardLayouts() { setLayoutDrafts({}); setLayoutConflict(false); setLayoutReviewed(false); setError(null); }
  function closeEditor() { if (metaDirty || newLayoutDirty) requestNavigation(discardTable); else discardTable(); }
  useDraftGuard(metaDirty || newLayoutDirty || floorPlanDirty || layoutDirty, () => { discardTable(); discardLayouts(); setEditingFloorPlan(null); });
  async function reload() {
    if (!isCurrent()) return;
    const version = ++requestVersion.current;
    setLoading(true); setError(null);
    try { const [floorPlans, sections, tables] = await Promise.all([listFloorPlans(restaurantId), listRestaurantSections(restaurantId), listTables(restaurantId)]);
      if (!isCurrent()) return; if (!mounted.current || version !== requestVersion.current) return; setFloorPlans(floorPlans); setSections(sections); setTables(tables); setLayoutDrafts(current => Object.fromEntries(Object.entries(current).filter(([id]) => tables.some(item => item.id === id && item.status !== 'archived')))); setFloorPlanId(current => floorPlans.some(item => item.id === current && item.status !== 'archived') ? current : floorPlans.find(item => item.status !== 'archived')?.id ?? ''); }
    catch (cause) { if (mounted.current && version === requestVersion.current) setError(cause); } finally { if (mounted.current && version === requestVersion.current) setLoading(false); }
  }
  useEffect(() => { mounted.current = true; setLayoutDrafts({}); setNewLayout(null); void reload(); return () => { mounted.current = false; requestVersion.current++; if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current); dragFrame.current = null; dragging.current = null; }; }, [restaurantId]);
  // Изменение соседней секции обновляет baseline, сохраняя общий черновик для CAS-проверки.
  useEffect(() => { if (refreshVersion > 0) void reload(); }, [refreshVersion]);
  useEffect(() => { if (highlightFloorPlanId) setFloorPlanId(highlightFloorPlanId); }, [highlightFloorPlanId]);
  const activeFloorPlans = floorPlans.filter(item => item.status !== 'archived');
  const visibleTables = tables.filter(item => item.floor_plan_id === floorPlanId && item.status !== 'archived');
  const hallSections = sectionsForFloorPlan(sections, form.floor_plan_id);
  function applySelection(table: RestaurantTable) { setSelectedTable(table); setNewTable(false); setNewLayout(null); setTableEditorOpen(false); setForm(toTableValues(table)); setError(null); }
  function select(table: RestaurantTable) { if (blockingDraft) requestNavigation(() => applySelection(table)); else applySelection(table); }
  function addTable() { requestNavigation(() => { setSelectedTable(null); setNewTable(true); setTableEditorOpen(true); setForm({ ...defaultTableValues, floor_plan_id: floorPlanId, section_id: onlySectionId(sections, floorPlanId) }); setNewLayout(null); setError(null); }); }
  // submitLayouts отправляет весь черновик геометрии одним пакетом. Версии берутся из baseline
  // (с учётом только что сохранённого стола), успешный ответ становится новым baseline.
  async function submitLayouts(drafts: Record<string, TableLayout>, baseline: RestaurantTable[]) {
    if (!isCurrent()) return;
    const changes = Object.entries(drafts).flatMap(([id, value]) => { const table = baseline.find(item => item.id === id && item.status !== 'archived'); return table ? [{ id, layout: value, expectedVersion: table.cloud_version }] : []; });
    if (changes.length === 0) return;
    const saved = await updateTableLayouts(restaurantId, changes);
      if (!isCurrent()) return;
    setTables(current => [...current.filter(item => !saved.some(next => next.id === item.id)), ...saved]);
    setLayoutDrafts({}); setLayoutReviewed(false);
    const selected = saved.find(item => item.id === selectedTable?.id);
    if (selected) { setSelectedTable(selected); setForm(toTableValues(selected)); }
  }
  async function saveLayouts() {
    if (saving || mutation.current || layoutConflict || !layoutDirty || !draftsValid) return;
    mutation.current = true; setSaving(true); setError(null);
    try { await submitLayouts(layoutDrafts, tables); await reload(); }
    catch (cause) { setError(cause); if (cause instanceof ApiError && cause.code === 'FLOOR_LAYOUT_CONFLICT') { setLayoutConflict(true); setLayoutReviewed(false); } }
    finally { mutation.current = false; setSaving(false); }
  }
  async function saveTable() {
    if (saving || mutation.current || layoutConflict || !form.name.trim() || !form.floor_plan_id || !form.section_id || !draftsValid) return;
    mutation.current = true; setSaving(true); setError(null);
    try {
      let persisted = selectedTable;
      if (!persisted) persisted = await createTable({ restaurant_id: restaurantId, ...buildCreateTablePayload(form) });
      else if (JSON.stringify(form) !== JSON.stringify(toTableValues(persisted))) persisted = await updateTable(persisted.id, buildUpdateTablePayload(form));
      const stored = persisted;
      const baseline = [...tables.filter(item => item.id !== stored.id), stored];
      // Метаданные и геометрия — разные endpoints, поэтому сохранённый entity/version остаётся
      // baseline при конфликте: повтор не создаёт стол повторно и не теряет черновик геометрии.
      const drafts = newLayout ? { ...layoutDrafts, [stored.id]: newLayout } : layoutDrafts;
      setSelectedTable(stored); setNewTable(false); setTables(baseline);
      if (newLayout) { setLayoutDrafts(drafts); setNewLayout(null); }
      setFloorPlanId(stored.floor_plan_id); setForm(toTableValues(stored));
      await submitLayouts(drafts, baseline);
      setTableEditorOpen(false);
      await reload(); if (isCurrent()) onChanged?.();
    } catch (cause) { setError(cause); if (cause instanceof ApiError && cause.code === 'FLOOR_LAYOUT_CONFLICT') { setLayoutConflict(true); setLayoutReviewed(false); } } finally { mutation.current = false; setSaving(false); }
  }
  async function rereadTable() {
    if (!isCurrent()) return;
    if (saving || mutation.current) return;
    mutation.current = true; setSaving(true);
    try {
      const freshTables = await listTables(restaurantId);
      if (!isCurrent()) return;
      const fresh = selectedTable ? freshTables.find(table => table.id === selectedTable.id && table.status !== 'archived') : null;
      if (selectedTable && !fresh) throw new ApiError({ status: 404, code: 'RESOURCE_NOT_FOUND', messageKey: 'errors.notFound', category: 'server' });
      // Явное перечитывание обновляет CAS baseline всех столов, но не отправляет геометрию.
      // Положение оператора сохраняется в черновике; неизменённые metadata берем из свежего snapshot.
      if (selectedTable && fresh && JSON.stringify(form) === JSON.stringify(toTableValues(selectedTable))) setForm(toTableValues(fresh));
      if (fresh) setSelectedTable(fresh);
      setTables(freshTables);
      setLayoutDrafts(current => Object.fromEntries(Object.entries(current).filter(([id]) => freshTables.some(item => item.id === id && item.status !== 'archived'))));
      setError(null); setLayoutReviewed(true); setLayoutConflict(false);
    } catch (cause) { setError(cause); }
    finally { mutation.current = false; setSaving(false); }
  }
  async function saveFloorPlan() {
    if (!editingFloorPlan || saving || mutation.current || (!floorPlanName.trim() || floorPlanSectionIds.length === 0)) return; mutation.current = true; setSaving(true); setError(null);
    try { const saved = editingFloorPlan === 'new' ? await createFloorPlan({ restaurant_id: restaurantId, ...buildCreateFloorPlanPayload({ name: floorPlanName, section_ids: floorPlanSectionIds }) }) : await updateFloorPlan(editingFloorPlan.id, { ...buildUpdateFloorPlanPayload({ name: floorPlanName, section_ids: floorPlanSectionIds, status: editingFloorPlan.status }), expected_version: editingFloorPlan.cloud_version }); await reload(); setFloorPlanId(saved.id); setEditingFloorPlan(null); if (isCurrent()) onChanged?.(); } catch (cause) { setError(cause); } finally { mutation.current = false; setSaving(false); }
  }
  async function archive() {
    if (!archiveTarget || saving || mutation.current) return; mutation.current = true; setSaving(true); setError(null);
    try { if (archiveTarget.kind === 'floor_plan') await archiveFloorPlan(archiveTarget.id); else await archiveTable(archiveTarget.id); setArchiveTarget(null); setSelectedTable(null); setTableEditorOpen(false); await reload(); if (isCurrent()) onChanged?.(); } catch (cause) { setError(cause); } finally { mutation.current = false; setSaving(false); }
  }
  function finishDrag(commit = true) {
    if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current);
    dragFrame.current = null;
    const drag = dragging.current;
    dragging.current = null;
    const table = drag && tables.find(item => item.id === drag.tableId);
    if (drag && table) setDraftFor(table, commit ? drag.latest : drag.initial);
  }
  // beginDrag выбирает стол и стартует перетаскивание одним жестом: геометрия берётся у
  // захваченного стола (с учётом его черновика), а не из state, который обновится только после
  // render. Любой размещённый стол можно двигать, не сохраняя предыдущий: изменения копятся в
  // общем черновике. Простой клик лишь выбирает стол; запись в API идёт только по явному
  // «Сохранить». Невыбранный стол при незавершённой форме не захватывается — выбор пройдёт через
  // click и draft guard.
  function beginDrag(event: PointerEvent<HTMLButtonElement>, table: RestaurantTable & { layout: TableLayout }) {
    if (saving || dragging.current || event.button !== 0 || event.isPrimary === false) return;
    const selected = selectedTable?.id === table.id;
    if (!selected && blockingDraft) return;
    const initial = layoutDrafts[table.id] ?? table.layout;
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!selected) select(table);
    dragging.current = { tableId: table.id, x: event.clientX, y: event.clientY, width: bounds.width, height: bounds.height, initial, latest: initial };
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragging.current;
    if (!drag || saving) return;
    drag.latest = moveTableLayout(drag.initial, (event.clientX - drag.x) / drag.width * 100, (event.clientY - drag.y) / drag.height * 100);
    // Canvas измерен до начала writes; высокочастотные pointer events дают
    // не более одного React update за frame. Pointerup сохраняет последний шаг.
    if (dragFrame.current === null) dragFrame.current = requestAnimationFrame(() => {
      dragFrame.current = null;
      const table = tables.find(item => item.id === drag.tableId);
      if (dragging.current === drag && mounted.current && table) setDraftFor(table, drag.latest);
    });
  }
  // moveByKeyboard двигает любой размещённый стол стрелками; невыбранный стол сначала выбирается.
  function moveByKeyboard(event: KeyboardEvent<HTMLButtonElement>, table: RestaurantTable & { layout: TableLayout }) {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key) || saving) return;
    const selected = selectedTable?.id === table.id;
    if (!selected && blockingDraft) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.1 : 1; const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0; const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    if (!selected) select(table);
    setDraftFor(table, moveTableLayout(layoutDrafts[table.id] ?? table.layout, dx, dy, event.altKey));
  }
  const editor = <form id="floor-table-editor" className="space-y-4" onSubmit={event => { event.preventDefault(); void saveTable(); }}>
    <Field label={t('floor.tables.fields.name')} htmlFor="table-name"><input id="table-name" className={fieldControlClass()} value={form.name} disabled={saving} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label={t('floor.tables.fields.seats')} htmlFor="table-seats"><input id="table-seats" type="number" min="1" className={fieldControlClass()} value={form.seats} disabled={saving} onChange={event => setForm(current => ({ ...current, seats: Number(event.target.value) }))} /></Field><Field label={t('floor.shared.status')} htmlFor="table-status"><select id="table-status" className={fieldControlClass()} value={form.status} disabled={saving} onChange={event => setForm(current => ({ ...current, status: event.target.value as TableFormValues['status'] }))}>{(newTable ? ['published'] : ['draft','published']).map(status => <option key={status} value={status}>{t(`catalog.statuses.${status}`)}</option>)}</select></Field></div>
    <Field label={t('floor.tables.fields.floorPlan')} htmlFor="table-floorPlan"><select id="table-floorPlan" className={fieldControlClass()} value={form.floor_plan_id} disabled={saving} onChange={event => { const floor_plan_id = event.target.value; setForm(current => ({ ...current, floor_plan_id, section_id: onlySectionId(sections, floor_plan_id) })); }}><option value="">{t('floor.tables.fields.selectFloorPlan')}</option>{floorPlans.filter(item => item.status !== 'archived').map(floorPlan => <option key={floorPlan.id} value={floorPlan.id}>{floorPlan.name}</option>)}</select></Field>
    <Field label={t('floor.tables.fields.section')} htmlFor="table-section"><select id="table-section" className={fieldControlClass()} value={form.section_id} disabled={saving} onChange={event => setForm(current => ({ ...current, section_id: event.target.value }))}><option value="">{t('floor.tables.fields.selectSection')}</option>{hallSections.map(section => <option key={section.id} value={section.id}>{section.name}</option>)}</select></Field>
    {layout ? <><div className="grid grid-cols-2 gap-4">{(['x_percent','y_percent','width_percent','height_percent'] as const).map(key => <Field key={key} label={t(`restaurantWorkspace.layout.${key}`)} htmlFor={`table-${key}`}><input id={`table-${key}`} type="number" min="0" max="100" step="0.01" className={fieldControlClass()} value={layout[key]} disabled={saving} onChange={event => setLayout(current => current ? { ...current, [key]: event.target.value } : null)} /></Field>)}</div><div className="grid grid-cols-2 gap-4"><Field label={t('restaurantWorkspace.layout.shape')} htmlFor="table-shape"><select id="table-shape" className={fieldControlClass()} value={layout.shape} disabled={saving} onChange={event => setLayout(current => current ? { ...current, shape: event.target.value as TableLayout['shape'] } : null)}><option value="rectangle">{t('restaurantWorkspace.layout.rectangle')}</option><option value="circle">{t('restaurantWorkspace.layout.circle')}</option></select></Field><Field label={t('restaurantWorkspace.layout.rotation')} htmlFor="table-rotation"><input id="table-rotation" type="number" min="0" max="359" className={fieldControlClass()} value={layout.rotation_degrees} disabled={saving} onChange={event => setLayout(current => current ? { ...current, rotation_degrees: Number(event.target.value) } : null)} /></Field></div>{!validateTableLayout(layout) ? <p role="alert" className="text-xs text-pos-danger">{t('restaurantWorkspace.layout.invalid')}</p> : null}</> : <Button disabled={saving} onClick={() => setLayout({ x_percent: '10.00', y_percent: '10.00', width_percent: '12.00', height_percent: '12.00', shape: 'rectangle', rotation_degrees: 0 })}>{t('restaurantWorkspace.layout.place')}</Button>}
    {selectedTable ? <Button variant="destructive" icon={Archive} disabled={saving} onClick={() => requestNavigation(() => { setTableEditorOpen(false); setArchiveTarget({ kind: 'table', id: selectedTable.id, name: selectedTable.name }); })}>{t('catalog.shared.archive')}</Button> : null}
  </form>;
  return <section className="ring-section">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3>{t('floor.pageTitle')}</h3><div className="flex gap-2"><Button icon={Plus} disabled={saving} onClick={() => requestNavigation(() => { setEditingFloorPlan('new'); setFloorPlanName(''); setFloorPlanSectionIds([]); setError(null); })}>{t('floor.floorPlans.actions.create')}</Button><Button icon={Plus} disabled={saving || !floorPlanId} onClick={addTable}>{t('floor.tables.actions.create')}</Button></div></div>
    {error && !tableEditorOpen && !editingFloorPlan ? <div className="space-y-2"><SafeErrorBanner error={error} />{layoutConflict ? <Button variant="secondary" disabled={saving} onClick={() => void rereadTable()}>{t('floor.tables.actions.reread')}</Button> : null}</div> : null}{loading ? <LoadingSkeleton cards={2} /> : null}
    <div className="flex max-w-full gap-1 overflow-x-auto py-3">{activeFloorPlans.map(floorPlan => <button type="button" key={floorPlan.id} aria-pressed={floorPlan.id === floorPlanId} className={`shrink-0 rounded border px-3 py-1 text-xs ${floorPlan.id === floorPlanId ? 'border-pos-accent bg-pos-accent-soft text-pos-accent' : 'border-pos-border'}`} onClick={() => requestNavigation(() => { setFloorPlanId(floorPlan.id); setSelectedTable(null); })}>{floorPlan.name}<span className="ml-2 tabular-nums text-pos-text-secondary">{tables.filter(item => item.floor_plan_id === floorPlan.id && item.status !== 'archived').length}</span></button>)}</div>
    {floorPlanId ? <div className="mb-3 flex items-center gap-2"><span className="mr-auto text-xs text-pos-text-secondary">{t('restaurantWorkspace.layout.instructions')}</span><IconButton icon={Pencil} variant="ghost" label={t('catalog.shared.edit')} onClick={() => requestNavigation(() => { const floorPlan = floorPlans.find(item => item.id === floorPlanId); if (floorPlan) { setEditingFloorPlan(floorPlan); setFloorPlanName(floorPlan.name); setFloorPlanSectionIds(floorPlan.section_ids); setError(null); } })} /><IconButton icon={Archive} variant="ghost" label={t('catalog.shared.archive')} disabled={saving} onClick={() => requestNavigation(() => setArchiveTarget({ kind: 'floor_plan', id: floorPlanId, name: floorPlans.find(item => item.id === floorPlanId)?.name ?? '' }))} /></div> : null}
    {!loading && !error && activeFloorPlans.length === 0 ? <div className="py-4 text-xs text-pos-text-secondary"><p>{t('floor.floorPlans.empty')}</p><p className="mt-1">{t('floor.tables.noFloorPlans')}</p></div> : null}
    {layoutReviewed && !tableEditorOpen ? <p role="status" className="mb-3 text-xs text-pos-text-secondary">{t('floor.tables.layoutReview')}</p> : null}
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_240px]">
      <div className="min-w-0"><div ref={canvas} className="relative aspect-square overflow-hidden rounded border border-pos-border bg-pos-surface-raised" aria-label={t('floor.pageTitle')}>
        {!loading && !error && floorPlanId && visibleTables.length === 0 ? <p className="absolute inset-0 flex items-center justify-center text-xs text-pos-text-secondary">{t('floor.tables.empty')}</p> : null}
        {visibleTables.filter(table => table.layout).map(table => { const displayed = layoutDrafts[table.id] ?? table.layout!; return <button key={table.id} type="button" disabled={saving} title={t('restaurantWorkspace.layout.instructions')} aria-label={`${table.name} · ${table.seats}`} aria-pressed={selectedTable?.id === table.id} data-draft={layoutDrafts[table.id] ? 'true' : undefined} className={`absolute flex touch-none flex-col items-center justify-center border text-xs ${layoutDrafts[table.id] ? 'border-dashed ' : ''}${selectedTable?.id === table.id ? 'border-pos-accent bg-pos-accent-soft text-pos-accent' : 'border-pos-border-strong bg-pos-surface text-pos-text-primary'}`} style={{ left: `${displayed.x_percent}%`, top: `${displayed.y_percent}%`, width: `${displayed.width_percent}%`, height: `${displayed.height_percent}%`, borderRadius: displayed.shape === 'circle' ? '50%' : '4px', transform: `rotate(${displayed.rotation_degrees}deg)` }}
          onClick={() => { if (selectedTable?.id !== table.id) select(table); }} onPointerDown={event => beginDrag(event, table as RestaurantTable & { layout: TableLayout })} onPointerMove={pointerMove} onPointerUp={() => finishDrag()} onPointerCancel={() => finishDrag(false)}
          onKeyDown={event => moveByKeyboard(event, table as RestaurantTable & { layout: TableLayout })}><b className="max-w-full truncate px-1">{table.name}</b><small className="tabular-nums">{table.seats}</small></button>; })}
      </div><div className="mt-3 flex flex-wrap gap-2">{visibleTables.filter(table => !table.layout).map(table => <Button size="sm" key={table.id} onClick={() => select(table)}>{table.name} · {t('restaurantWorkspace.layout.unplaced')}</Button>)}</div></div>
      <aside className="flex min-w-0 flex-col gap-4">{selectedTable ? <div className="space-y-3">
        <p className="text-sm font-semibold">{selectedTable.name}</p>
        <p className="text-xs text-pos-text-secondary">{t('floor.tables.fields.seats')}: {selectedTable.seats}</p>
        <Button icon={Pencil} disabled={saving} onClick={() => setTableEditorOpen(true)}>{t('floor.tables.actions.edit')}</Button>
      </div> : <dl className="grid grid-cols-2 gap-2 text-xs"><dt>{t('floor.tables.title')}</dt><dd className="text-right tabular-nums">{visibleTables.length}</dd><dt>{t('floor.tables.fields.seats')}</dt><dd className="text-right tabular-nums">{visibleTables.reduce((sum, table) => sum + table.seats,0)}</dd></dl>}
        {layoutDirty && !tableEditorOpen ? <div className="ring-savebar mt-auto justify-end" style={{ position: 'static' }}>
          <span role="status" className="w-full text-xs text-pos-text-secondary tabular-nums">{t('floor.tables.pendingLayouts').replace('{count}', String(draftCount))}</span>
          <Button disabled={saving} onClick={() => requestNavigation(discardLayouts)}>{t('catalog.shared.cancel')}</Button>
          <Button variant="primary" disabled={saving || layoutConflict || !draftsValid} onClick={() => void saveLayouts()}>{t('catalog.shared.save')}</Button>
        </div> : null}
      </aside>
    </div>
    <Modal width="lg" open={tableEditorOpen} onClose={() => { if (!saving) closeEditor(); }} title={t(newTable ? 'floor.tables.actions.create' : 'floor.tables.actions.edit')} closeLabel={t('catalog.shared.cancel')}
      footer={<><Button variant="secondary" disabled={saving} onClick={closeEditor}>{t('catalog.shared.cancel')}</Button><Button type="submit" form="floor-table-editor" disabled={saving || layoutConflict || !(metaDirty || newLayoutDirty || layoutDirty) || !form.name.trim() || !form.floor_plan_id || !form.section_id || !draftsValid}>{t('catalog.shared.save')}</Button></>}>
      {error ? <SafeErrorBanner error={error} /> : null}
      {layoutConflict ? <Button variant="secondary" disabled={saving} onClick={() => void rereadTable()}>{t('floor.tables.actions.reread')}</Button> : null}
      {layoutReviewed ? <p role="status" className="text-sm text-pos-text-secondary">{t('floor.tables.layoutReview')}</p> : null}
      {editor}
    </Modal>
    <Modal width="lg" open={editingFloorPlan !== null} onClose={() => { if (!saving) requestNavigation(() => setEditingFloorPlan(null)); }} title={t('floor.floorPlans.title')} closeLabel={t('catalog.shared.cancel')} footer={<><Button disabled={saving} onClick={() => requestNavigation(() => setEditingFloorPlan(null))}>{t('catalog.shared.cancel')}</Button><Button variant="primary" disabled={saving || !floorPlanName.trim() || floorPlanSectionIds.length === 0} onClick={() => void saveFloorPlan()}>{t('catalog.shared.save')}</Button></>}>
      {error ? <SafeErrorBanner error={error} /> : null}<Field label={t('floor.floorPlans.fields.name')} htmlFor="floorPlan-name"><input id="floorPlan-name" className={fieldControlClass()} disabled={saving} value={floorPlanName} onChange={event => setFloorPlanName(event.target.value)} /></Field>
      <fieldset className="mt-4 space-y-2"><legend className="text-sm">{t('floor.floorPlans.sections')}</legend><p className="text-xs text-pos-text-secondary">{t('floor.floorPlans.sectionsHint')}</p>
        {sections.filter(section => section.mode === 'hall_section' && !section.is_default).map(section => {
          const occupied = Boolean(section.floor_plan_id && section.floor_plan_id !== (editingFloorPlan === 'new' || !editingFloorPlan ? '' : editingFloorPlan.id));
          return <label key={section.id} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={saving || occupied} checked={floorPlanSectionIds.includes(section.id)} onChange={event => setFloorPlanSectionIds(current => event.target.checked ? [...current, section.id] : current.filter(id => id !== section.id))} />{section.name}{occupied ? <span className="text-xs text-pos-text-secondary">{t('floor.floorPlans.sectionOccupied').replace('{name}', floorPlans.find(plan => plan.id === section.floor_plan_id)?.name ?? t('floor.floorPlans.title'))}</span> : null}</label>;
        })}
        {floorPlanSectionIds.length === 0 ? <p role="alert" className="text-xs text-pos-danger">{t('errors.floorPlanSectionsRequired')}</p> : null}
      </fieldset>
    </Modal><ConfirmDialog open={archiveTarget !== null} onCancel={() => setArchiveTarget(null)} onConfirm={() => void archive()} disabled={saving} title={t('catalog.shared.archive')} description={t('floor.shared.archiveConfirm')} confirmLabel={t('catalog.shared.archive')} cancelLabel={t('catalog.shared.cancel')} tone="danger" />
  </section>;
}
