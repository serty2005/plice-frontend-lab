import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Archive, DoorOpen, Pencil, Plus, Store } from 'lucide-react';
import { archiveRestaurantSection, archiveSalesPoint, createRestaurantSection, createSectionWarehouseVersion, createSalesPoint, listFloorPlans, listRestaurantSections, listSalesPoints, listTables, updateRestaurantSection, updateSalesPoint } from '../topology';
import { createAnalyticsCategory, createCatalogTag, listAnalyticsCategories, listCatalogTags } from '../catalog';
import { createWarehouse, InventoryReadinessNotice, listWarehouses } from '../inventory';
import { listRestaurantDevices } from '../terminal';
import { AnalyticsCategory, CatalogTag } from '../catalog';
import { FloorPlan, RestaurantSection, RestaurantTable, SalesPoint } from '../topology';
import { RestaurantEdgeNode } from '../terminal';
import { Warehouse } from '../inventory';
import { useI18n } from '../../shared/i18n/I18nProvider';
import EmptyState from '../../shared/ui/EmptyState';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import { ApiError, mutationResultUnknown } from '../../shared/api/errors';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import Button, { IconButton } from '../../shared/ui/Button';
import Modal from '../../shared/ui/Modal';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Popover from '../../shared/ui/Popover';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import Toast, { useToast } from '../../shared/ui/Toast';
import SalesPointForm, { deviceName, emptySalesPointDraft, tableName, type SalesPointDraft } from './SalesPointsPanel';
import SectionForm, { defaultSectionDraft, toSectionDraft, type SectionDraft, type SectionMode } from './SectionForm';
import type { AnalyticsCategoryDraft, TagDraft } from '../../shared/ui/ReferenceModals';
import { isSectionVisible, sectionModesForEntitlements } from './sectionVisibility';

type Props = {
  restaurantId: string;
  restaurantName?: string;
  entitlements: Record<string, boolean>;
  canManageWarehouses?: boolean;
  onOpenFloorPlan: (floorPlanId: string) => void;
  beforeContent?: ReactNode;
  edgeDevicesVersion?: number;
  refreshVersion?: number;
  onChanged?: () => void;
  modes?: SectionMode[];
  includeSalesPoints?: boolean;
};

type PanelStatus = 'loading' | 'ready' | 'blocked';

type CreateKind = 'salesPoint' | 'section' | null;

// OperationalUnitsPanel редактирует реальные точки продаж и секции в dense table.
// Ресторанная область и modes определяют доступные сущности; temporal warehouse
// assignment сохраняется отдельной командой с известным ID уже созданной секции.
export default function OperationalUnitsPanel({ restaurantId, restaurantName = '', entitlements, canManageWarehouses = false, onOpenFloorPlan, beforeContent = null, edgeDevicesVersion = 0, refreshVersion = 0, onChanged, modes, includeSalesPoints = true }: Props) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const loadVersion = useRef(0);
  const mutation = useRef(false);
  const draftSnapshot = useRef('');
  const [temporalInfo, setTemporalInfo] = useState<{ source_revision: number; replay_job?: { id: string; status: string } | null } | null>(null);
  const { toastMessage, showToast } = useToast();
  const [salesPoints, setSalesPoints] = useState<SalesPoint[]>([]);
  const [sections, setSections] = useState<RestaurantSection[]>([]);
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [devices, setDevices] = useState<RestaurantEdgeNode[]>([]);
  const [tags, setTags] = useState<CatalogTag[]>([]);
  const [analyticsCategories, setAnalyticsCategories] = useState<AnalyticsCategory[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [status, setStatus] = useState<PanelStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [saveErrorKey, setSaveErrorKey] = useState<string | undefined>();

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [salesPointDraft, setSalesPointDraft] = useState<SalesPointDraft>(emptySalesPointDraft);
  const [editingSalesPoint, setEditingSalesPoint] = useState<SalesPoint | null>(null);
  const [sectionDraft, setSectionDraft] = useState<SectionDraft>(defaultSectionDraft);
  const [editingSection, setEditingSection] = useState<RestaurantSection | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<{ kind: 'salesPoint' | 'section'; id: string; name: string } | null>(null);
  const addMenuAnchorRef = useRef<HTMLDivElement>(null);

  const tableModeEnabled = Boolean(entitlements['table-mode']);
  const inventoryEnabled = Boolean(entitlements['kitchen-mode']);
  const ticketModeEnabled = Boolean(entitlements['ticket-mode']);
  const sectionDataEnabled = tableModeEnabled || inventoryEnabled || ticketModeEnabled;
  const availableSectionModes = useMemo(() => sectionModesForEntitlements(entitlements).filter(mode => !modes || modes.includes(mode)), [entitlements, modes]);

  // Scope меняется только с UI authority; обычный SSE reload не отменяет второй шаг команды.
  const scopeKey = `${restaurantId}:${tableModeEnabled}:${inventoryEnabled}:${ticketModeEnabled}:${availableSectionModes.join(',')}:${includeSalesPoints}:${canManageWarehouses}`;
  const activeContext = useRef({ scopeKey });
  if (activeContext.current.scopeKey !== scopeKey) activeContext.current = { scopeKey };
  const context = activeContext.current;
  const mounted = useRef(true);
  const isCurrent = () => mounted.current && activeContext.current === context;
  const editorContext = useRef(context);
  const archiveContext = useRef(context);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    setArchiveTarget(null); setTemporalInfo(null); setSaveError(null); setSaveErrorKey(undefined);
    mutation.current = false; setSaving(false);
  }, [scopeKey]);

  const reload = async () => {
    if (!isCurrent()) return;
    const version = ++loadVersion.current;
    setStatus('loading');
    setError(null);
    try {
      // Залы принадлежат table-mode: без лицензии backend отвечает 403
      // LICENSE_ENTITLEMENT_REQUIRED, а панель точек/секций должна работать
      // (выставочный профиль без table-mode создает точки продаж и entrance-секции).
      const [nextSections, nextSalesPoints, nextFloorPlans, nextDevices, nextTags, nextWarehouses, nextAnalyticsCategories] = await Promise.all([
        sectionDataEnabled ? listRestaurantSections(restaurantId) : Promise.resolve<RestaurantSection[]>([]),
        listSalesPoints(restaurantId),
        tableModeEnabled ? listFloorPlans(restaurantId) : Promise.resolve<FloorPlan[]>([]),
        listRestaurantDevices(restaurantId),
        listCatalogTags(restaurantId),
        inventoryEnabled ? listWarehouses(restaurantId) : Promise.resolve<Warehouse[]>([]),
        // Тенант-уровневый справочник (не restaurant-scoped) — тот же источник
        // значений, что и "Тег" в карточке позиции каталога, чтобы точка продаж
        // не заводила параллельный список значений.
        listAnalyticsCategories().catch(() => []),
      ]);
      // Список столов доступен только при лицензии table-mode — без нее точка продаж
      // использует авто-созданный дефолтный стол, поэтому запрос не выполняется вовсе,
      // а residual ошибку проглатываем.
      let nextTables: RestaurantTable[] = [];
      if (tableModeEnabled) {
        try {
          nextTables = await listTables(restaurantId);
        } catch {
          nextTables = [];
        }
      }
      if (version !== loadVersion.current || !isCurrent()) return;
      setSections(nextSections);
      setSalesPoints(nextSalesPoints);
      setFloorPlans(nextFloorPlans);
      setDevices(nextDevices);
      setTags(nextTags);
      setAnalyticsCategories(nextAnalyticsCategories);
      setWarehouses(nextWarehouses);
      setTables(nextTables);
      setStatus('ready');
    } catch (nextError) {
      if (version !== loadVersion.current || !isCurrent()) return;
      setError(nextError);
      setStatus('blocked');
    }
  };

  useEffect(() => {
    if (!restaurantId) return;
    setAddMenuOpen(false);
    setCreateKind(null);
    setEditingSalesPoint(null);
    setEditingSection(null);
    void reload();
    return () => { loadVersion.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, edgeDevicesVersion]);

  useEffect(() => { if (refreshVersion > 0) void reload(); }, [refreshVersion]);

  const assignedDevices = useMemo(() => devices.filter((device) => device.status === 'assigned'), [devices]);
  const usedActiveEdgeIds = useMemo(
    () => new Set(salesPoints.filter((point) => point.is_active && point.edge_node_device_id).map((point) => point.edge_node_device_id)),
    [salesPoints],
  );
  const canCreateSalesPoint = assignedDevices.some((device) => !usedActiveEdgeIds.has(device.node_device_id));

  const closeModals = () => {
    setCreateKind(null);
    setEditingSalesPoint(null);
    setEditingSection(null);
    setSaveError(null); setSaveErrorKey(undefined);
  };

  useEffect(() => {
    const editingModeRevoked = editingSection !== null && !isSectionVisible(editingSection, entitlements);
    const creatingModeRevoked = createKind === 'section' && !availableSectionModes.includes(sectionDraft.mode);
    if (!editingModeRevoked && !creatingModeRevoked) return;

    // Свежий license snapshot должен сразу закрыть уже открытую форму недоступной секции.
    // Backend остается security boundary, а UI не сохраняет устаревший mutating surface.
    setCreateKind(null);
    setEditingSection(null);
    setSaveError(null); setSaveErrorKey(undefined);
  }, [availableSectionModes, createKind, editingSection, entitlements, sectionDraft.mode]);

  const openCreateSalesPoint = () => {
    editorContext.current = context;
    setAddMenuOpen(false);
    setSalesPointDraft({
      ...emptySalesPointDraft,
      default_table_id: tables[0]?.id || '',
      edge_node_device_id: assignedDevices.find((device) => !usedActiveEdgeIds.has(device.node_device_id))?.node_device_id || '',
    });
    draftSnapshot.current = JSON.stringify({ ...emptySalesPointDraft, default_table_id: tables[0]?.id || '', edge_node_device_id: assignedDevices.find((device) => !usedActiveEdgeIds.has(device.node_device_id))?.node_device_id || '' });
    setCreateKind('salesPoint');
  };

  const openCreateSection = () => {
    editorContext.current = context;
    const initialMode = availableSectionModes[0];
    if (!initialMode) return;
    setAddMenuOpen(false);
    setSectionDraft({ ...defaultSectionDraft, mode: initialMode });
    draftSnapshot.current = JSON.stringify({ ...defaultSectionDraft, mode: initialMode });
    setCreateKind('section');
  };

  const openEditSalesPoint = (point: SalesPoint) => {
    editorContext.current = context;
    draftSnapshot.current = JSON.stringify({ name: point.name, analytics_tag: point.analytics_tag, default_table_id: point.default_table_id, edge_node_device_id: point.edge_node_device_id, is_active: point.is_active });
    setEditingSalesPoint(point);
    setSalesPointDraft({
      name: point.name,
      analytics_tag: point.analytics_tag,
      default_table_id: point.default_table_id,
      edge_node_device_id: point.edge_node_device_id,
      is_active: point.is_active,
    });
  };

  const openEditSection = (section: RestaurantSection) => {
    if (!isCurrent() || !availableSectionModes.includes(section.mode)) return;
    editorContext.current = context;
    draftSnapshot.current = JSON.stringify(toSectionDraft(section));
    setEditingSection(section);
    setSectionDraft(toSectionDraft(section));
  };

  const submitSalesPoint = async () => {
    if (!isCurrent() || saving || mutation.current) return;
    mutation.current = true; setSaving(true);
    setSaveError(null); setSaveErrorKey(undefined);
    try {
      if (editingSalesPoint) {
        await updateSalesPoint(editingSalesPoint.id, salesPointDraft);
      } else {
        // CreateSalesPointCommand на backend не принимает is_active (create всегда active),
        // handler включает DisallowUnknownFields — отправляем только допустимые поля.
        await createSalesPoint({
          restaurant_id: restaurantId,
          name: salesPointDraft.name.trim(),
          analytics_tag: salesPointDraft.analytics_tag.trim(),
          default_table_id: salesPointDraft.default_table_id,
          edge_node_device_id: salesPointDraft.edge_node_device_id,
        });
      }
      if (!isCurrent()) return;
      closeModals();
      showToast(t('restaurants.sections.toast.saved'));
      await reload();
    } catch (nextError) {
      if (!isCurrent()) return;
      setSaveError(nextError);
    } finally {
      if (isCurrent()) { mutation.current = false; setSaving(false); }
    }
  };

  const submitSection = async () => {
    if (!isCurrent() || !sectionEditorOpen || saving || mutation.current) return;
    mutation.current = true; setSaving(true);
    setSaveError(null); setSaveErrorKey(undefined);
    setTemporalInfo(null);
    const creating = !editingSection;
    let assigningWarehouse = false;
    try {
      const sectionPayload = {
        name: sectionDraft.name.trim(), mode: sectionDraft.mode,
        floor_plan_id: sectionDraft.mode === 'hall_section' ? sectionDraft.floor_plan_id : '',
        access_tag_id: sectionDraft.mode === 'entrance' || sectionDraft.mode === 'kitchen_workshop' ? sectionDraft.access_tag_id : '',
      };
      // Секция и temporal warehouse assignment — два endpoints. Созданную секцию
      // запоминаем до второго шага: повтор после его ошибки не создает дубликат.
      const persisted = editingSection
        ? await updateRestaurantSection(editingSection.id, { ...sectionPayload, is_active: sectionDraft.is_active })
        : await createRestaurantSection({ restaurant_id: restaurantId, ...sectionPayload, warehouse_id: '' });
      if (!isCurrent()) return;
      setEditingSection(persisted);
      setCreateKind(null);
      setSections(current => [...current.filter(item => item.id !== persisted.id), persisted]);
      draftSnapshot.current = JSON.stringify(toSectionDraft(persisted));
      if (sectionDraft.mode === 'kitchen_workshop' && sectionDraft.warehouse_id !== persisted.warehouse_id) {
        assigningWarehouse = true;
        const result = await createSectionWarehouseVersion({ section_id: persisted.id, warehouse_id: sectionDraft.warehouse_id.trim(), effective_business_date_local: sectionDraft.effective_business_date_local || undefined });
        if (!isCurrent()) return;
        setTemporalInfo(result);
      }
      if (!isCurrent()) return;
      closeModals();
      showToast(t('restaurants.sections.toast.saved'));
      await reload(); onChanged?.();
    } catch (nextError) {
      if (!isCurrent()) return;
      setSaveError(nextError);
      if (assigningWarehouse) {
        setSaveErrorKey(mutationResultUnknown(nextError) ? 'errors.sectionWarehouseAssignmentUnknown'
          : creating ? 'errors.sectionCreatedWarehouseAssignmentFailed' : 'errors.sectionSavedWarehouseAssignmentFailed');
      } else if (mutationResultUnknown(nextError)) {
        setSaveErrorKey('errors.mutationResultUnknown');
      }
    } finally {
      if (isCurrent()) { mutation.current = false; setSaving(false); }
    }
  };

  const confirmArchive = async () => {
    if (!isCurrent() || !archiveAvailable || !archiveTarget || saving || mutation.current) return;
    mutation.current = true; setSaving(true);
    setSaveError(null); setSaveErrorKey(undefined);
    try {
      if (archiveTarget.kind === 'salesPoint') {
        await archiveSalesPoint(archiveTarget.id);
      } else {
        await archiveRestaurantSection(archiveTarget.id);
      }
      if (!isCurrent()) return;
      setArchiveTarget(null);
      showToast(t('restaurants.sections.toast.archived'));
      await reload(); onChanged?.();
    } catch (nextError) {
      if (!isCurrent()) return;
      setSaveError(nextError);
      setArchiveTarget(null);
    } finally {
      if (isCurrent()) { mutation.current = false; setSaving(false); }
    }
  };

  const createSectionTag = async (draft: TagDraft) => {
    setSaving(true);
    setSaveError(null); setSaveErrorKey(undefined);
    try {
      const { status: _status, ...payload } = draft;
      const created = await createCatalogTag(payload);
      if (!isCurrent()) return created;
      setTags((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
      return created;
    } catch (nextError) {
      if (isCurrent()) setSaveError(nextError);
      throw nextError;
    } finally {
      if (isCurrent()) setSaving(false);
    }
  };

  const createSectionWarehouse = async (name: string) => {
    const created = await createWarehouse({
      restaurant_id: restaurantId,
      name: name.trim(),
      is_active: true,
      // Склад из формы цеха становится основным только когда у ресторана ещё нет
      // активного основного; существующий основной склад не переназначается.
      is_default: !warehouses.some((warehouse) => warehouse.is_default && warehouse.is_active),
    });
    if (!isCurrent()) return created;
    setWarehouses((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
    return created;
  };

  const activateSection = async (section: RestaurantSection) => {
    if (!isCurrent() || !availableSectionModes.includes(section.mode) || saving || mutation.current) return;
    mutation.current = true; setSaving(true);
    setSaveError(null); setSaveErrorKey(undefined);
    try {
      await updateRestaurantSection(section.id, { is_active: true });
      if (!isCurrent()) return;
      showToast(t('restaurants.sections.toast.activated'));
      await reload(); onChanged?.();
    } catch (nextError) {
      if (!isCurrent()) return;
      setSaveError(nextError);
    } finally {
      if (isCurrent()) { mutation.current = false; setSaving(false); }
    }
  };

  const tagName = (tagId: string) => tags.find((tag) => tag.id === tagId)?.name || tagId;
  const floorPlanName = (floorPlanId: string) => floorPlans.find((floorPlan) => floorPlan.id === floorPlanId)?.name || floorPlanId;
  const warehouseName = (warehouseId: string) => warehouses.find((warehouse) => warehouse.id === warehouseId)?.name || warehouseId;

  type Card =
    | { kind: 'salesPoint'; key: string; name: string; item: SalesPoint }
    | { kind: 'section'; key: string; name: string; item: RestaurantSection };

  const cards: Card[] = useMemo(() => {
    const salesPointCards: Card[] = (includeSalesPoints ? salesPoints : []).map((point) => ({ kind: 'salesPoint', key: `sp-${point.id}`, name: point.name, item: point }));
    const sectionCards: Card[] = sections
      .filter((section) => isSectionVisible(section, entitlements) && (!modes || modes.includes(section.mode)))
      .map((section) => ({ kind: 'section', key: `sec-${section.id}`, name: section.name, item: section }));
    return [...salesPointCards, ...sectionCards].sort((a, b) => a.name.localeCompare(b.name));
  }, [salesPoints, sections, entitlements, modes, includeSalesPoints]);

  const salesPointEditorOpen = editorContext.current === context && includeSalesPoints && (createKind === 'salesPoint' || editingSalesPoint !== null);
  const sectionEditorOpen = editorContext.current === context && availableSectionModes.includes(sectionDraft.mode)
    && (editingSection ? availableSectionModes.includes(editingSection.mode) : createKind === 'section');
  const archiveAvailable = archiveContext.current === context && archiveTarget !== null && cards.some(card => card.kind === archiveTarget.kind && card.item.id === archiveTarget.id);
  const editorOpen = salesPointEditorOpen || sectionEditorOpen;
  const editorDraft = editingSalesPoint || createKind === 'salesPoint' ? salesPointDraft : sectionDraft;
  useDraftGuard(editorOpen && JSON.stringify(editorDraft) !== draftSnapshot.current, closeModals);

  if (!restaurantId) {
    return (
      <section className="rounded border border-pos-border bg-pos-surface p-6">
        <EmptyState title={t('restaurants.sections.selectRestaurantTitle')} description={t('restaurants.sections.selectRestaurantBody')} />
      </section>
    );
  }

  return (
    <>
    {beforeContent}
    <section className="ring-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {restaurantName ? <p className="mb-1 text-xs font-semibold text-pos-accent">{restaurantName}</p> : null}
          <h3 className="text-sm font-semibold text-pos-text-primary">{t(modes?.length === 1 && availableSectionModes.includes(modes[0]) ? `restaurantWorkspace.unitTitles.${modes[0]}` : includeSalesPoints && availableSectionModes.length === 0 ? 'restaurants.salesPoints.title' : 'restaurants.sections.title')}</h3>

        </div>
        <div ref={addMenuAnchorRef}>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setAddMenuOpen((prev) => !prev)}>
            {t('restaurants.sections.addButton')}
          </Button>
          <Popover
            open={addMenuOpen}
            anchorRef={addMenuAnchorRef}
            onClose={() => setAddMenuOpen(false)}
            align="end"
            className="w-56 rounded border border-pos-border bg-pos-surface p-1.5 shadow-[0_18px_44px_-24px_rgba(20,22,26,0.28)]"
          >
                {includeSalesPoints ? <button
                  type="button"
                  disabled={!canCreateSalesPoint}
                  title={!canCreateSalesPoint ? t('restaurants.salesPoints.lockedHint') : undefined}
                  onClick={openCreateSalesPoint}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-pos-text-primary hover:bg-pos-surface-raised disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Store className="h-3.5 w-3.5" />
                  {t('restaurants.sections.addSalesPoint')}
                </button> : null}
                {availableSectionModes.length > 0 ? (
                  <button
                    type="button"
                    onClick={openCreateSection}
                    className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-pos-text-primary hover:bg-pos-surface-raised"
                  >
                    <DoorOpen className="h-3.5 w-3.5" />
                    {t('restaurants.sections.addSection')}
                  </button>
                ) : null}
          </Popover>
        </div>
      </div>

      {error ? <SafeErrorBanner error={error} /> : null}
      {saveError && createKind === null && !editingSection && !editingSalesPoint ? <SafeErrorBanner error={saveError} messageKey={saveErrorKey} /> : null}

      {status === 'loading' ? <LoadingSkeleton cards={3} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" /> : null}
      {status === 'ready' && inventoryEnabled ? <InventoryReadinessNotice sections={sections} /> : null}

      {status === 'ready' && cards.length === 0 ? (
        <EmptyState title={t('restaurants.sections.empty')} description={t('ui.noDataBody')} />
      ) : null}

      {status === 'ready' && cards.length > 0 ? (
        <div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('restaurants.sections.form.name')}</th><th>{t('restaurants.sections.form.mode')}</th><th>{t('restaurantWorkspace.assignment')}</th><th>{t('restaurants.form.status')}</th><th aria-label={t('restaurants.actions.edit')} /></tr></thead><tbody>
          {cards.map(card => <tr key={card.key}>
            <td><button type="button" className="font-medium text-pos-text-primary hover:text-pos-accent" onClick={() => card.kind === 'salesPoint' ? openEditSalesPoint(card.item) : openEditSection(card.item)}>{card.name}</button></td>
            <td>{card.kind === 'salesPoint' ? t('restaurants.sections.badges.salesPoint') : t(`restaurants.sections.modes.${card.item.mode}`)}</td>
            <td>{card.kind === 'salesPoint' ? <div><span>{deviceName(assignedDevices, card.item.edge_node_device_id) || t('restaurants.salesPoints.unassigned')}</span><small className="block text-pos-text-secondary">{card.item.analytics_tag} · {tableName(tables, card.item.default_table_id)}</small></div>
              : card.item.mode === 'hall_section' ? <button type="button" className="text-pos-accent" onClick={() => onOpenFloorPlan(card.item.floor_plan_id)}>{floorPlanName(card.item.floor_plan_id) || t('restaurants.sections.noFloorPlan')}</button>
              : <div><span>{card.item.mode === 'kitchen_workshop' ? warehouseName(card.item.warehouse_id) || t('restaurants.sections.noWarehouse') : tagName(card.item.access_tag_id) || t('restaurants.sections.entranceNotAttached')}</span>{card.item.mode === 'kitchen_workshop' ? <small className="block text-pos-text-secondary">{tagName(card.item.access_tag_id) || t('restaurants.sections.preparationPlaceNotAttached')}</small> : null}</div>}</td>
            <td><StatusBadge tone={card.item.is_active ? 'success' : 'neutral'}>{t(card.item.is_active ? 'restaurants.sections.status.active' : 'restaurants.sections.status.draft')}</StatusBadge></td>
            <td><div className="flex justify-end gap-1">
              {card.kind === 'section' && !card.item.is_active ? <Button size="sm" disabled={saving || Boolean(sectionActivationBlockedReason(card.item, tables, t))} title={sectionActivationBlockedReason(card.item, tables, t)} onClick={() => void activateSection(card.item)}>{t('restaurants.sections.actions.activate')}</Button> : null}
              <IconButton icon={Pencil} variant="ghost" label={`${t('restaurants.actions.edit')}: ${card.name}`} onClick={() => card.kind === 'salesPoint' ? openEditSalesPoint(card.item) : openEditSection(card.item)} />
              <IconButton icon={Archive} variant="ghost" label={`${t('restaurants.actions.archive')}: ${card.name}`} disabled={saving || !card.item.is_active || (card.kind === 'section' && card.item.is_default)} onClick={() => { archiveContext.current = context; setArchiveTarget({ kind: card.kind, id: card.item.id, name: card.name }); }} />
            </div></td>
          </tr>)}
        </tbody></table></div>
      ) : null}
      {temporalInfo ? <p className="text-xs text-pos-text-secondary">{t('restaurantWorkspace.sourceRevision')}: {temporalInfo.source_revision}{temporalInfo.replay_job ? ` · ${t('restaurantWorkspace.replay')}: ${temporalInfo.replay_job.status}` : ''}</p> : null}

      <Modal
      width="lg"
        open={salesPointEditorOpen}
        onClose={() => { if (!saving) requestNavigation(closeModals); }}
        title={editingSalesPoint ? t('restaurants.sections.editSalesPoint') : t('restaurants.sections.addSalesPoint')}
        closeLabel={t('restaurants.form.cancel')}
      >
        {saveError ? <SafeErrorBanner error={saveError} messageKey={saveErrorKey} /> : null}
        <SalesPointForm
          draft={salesPointDraft}
          onChange={setSalesPointDraft}
          tables={tables}
          devices={editingSalesPoint ? assignedDevices : assignedDevices.filter((device) => !usedActiveEdgeIds.has(device.node_device_id))}
          analyticsCategories={analyticsCategories}
          onCreateAnalyticsCategory={async (values: AnalyticsCategoryDraft) => {
            const created = await createAnalyticsCategory(createAnalyticsCategoryPayload(values));
            if (isCurrent()) setAnalyticsCategories((current) => [...current, created]);
            return created;
          }}
          saving={saving}
          submitLabel={editingSalesPoint ? t('restaurants.salesPoints.actions.save') : t('restaurants.salesPoints.actions.create')}
          onSubmit={() => void submitSalesPoint()}
          onCancel={() => requestNavigation(closeModals)}
        />
      </Modal>

      <Modal
      width="lg"
        open={sectionEditorOpen}
        onClose={() => { if (!saving) requestNavigation(closeModals); }}
        title={editingSection ? t('restaurants.sections.editSection') : t('restaurants.sections.addSection')}
        closeLabel={t('restaurants.form.cancel')}
      >
        {saveError ? <SafeErrorBanner error={saveError} messageKey={saveErrorKey} /> : null}
        <SectionForm
          sections={sections}
          sectionId={editingSection?.id}
          error={saveError instanceof ApiError ? saveError : undefined}
          draft={sectionDraft}
          onChange={(nextDraft) => { setSectionDraft(nextDraft); setSaveError(null); setSaveErrorKey(undefined); }}
          floorPlans={floorPlans}
          tags={tags}
          warehouses={warehouses}
          canManageWarehouses={canManageWarehouses}
          modeOptions={availableSectionModes}
          saving={saving}
          onCreateTag={createSectionTag}
          onCreateWarehouse={createSectionWarehouse}
          submitLabel={editingSection ? t('restaurants.sections.actions.save') : t('restaurants.sections.actions.create')}
          onSubmit={() => void submitSection()}
          onCancel={() => requestNavigation(closeModals)}
        />
      </Modal>

      <ConfirmDialog
        open={archiveAvailable}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => void confirmArchive()}
        title={t('restaurants.sections.confirmArchiveTitle')}
        description={archiveTarget?.name || ''}
        confirmLabel={t('restaurants.actions.archive')}
        cancelLabel={t('restaurants.form.cancel')}
        tone="danger"
        disabled={saving}
      />

      <Toast message={toastMessage} />
    </section>
    </>
  );
}

function tagCodeFromName(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return code || `tag-${Date.now()}`;
}

function createAnalyticsCategoryPayload(draft: AnalyticsCategoryDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}

function sectionActivationBlockedReason(
  section: RestaurantSection,
  tables: RestaurantTable[],
  t: (key: string) => string,
) {
  if (section.mode === 'entrance' && !section.access_tag_id) return t('restaurants.sections.form.activationBlockedTag');
  if (section.mode === 'kitchen_workshop' && !section.warehouse_id.trim()) return t('restaurants.sections.form.activationBlockedWarehouse');
  if (section.mode === 'hall_section' && !tables.some((table) => table.section_id === section.id && table.status !== 'archived')) {
    return t('restaurants.sections.form.activationBlockedFloorPlan');
  }
  return undefined;
}
