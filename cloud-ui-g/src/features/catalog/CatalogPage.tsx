import { useRequestLifetime } from '../../shared/hooks/useRequestLifetime';
import { hasEntitlement } from '../../shared/licenseModules';
import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { ChevronRight, Eye, Folder, Pencil, Plus, RefreshCw, Search } from 'lucide-react';
import { archiveCatalogFolder, archiveCatalogItem, assignCatalogItemTag, createAnalyticsCategory, createCatalogFolder, createCatalogItem, createCatalogTag, listCatalogFolders, listCatalogItems, listCatalogItemTags, listAnalyticsCategories, listCatalogTags, updateCatalogFolder, updateCatalogItem, updateCatalogTag } from './';
import { archiveMenuCategory, archiveMenuItem, createMenuCategory, createMenuItem, listMenuCategories, listMenuItemsByCatalogItem, listMenuItems, updateMenuCategory, updateMenuItem } from '../menu';
import { createMeasurementUnit, issueNumerator, listMeasurementUnits } from '../reference';
import { listRecipeVersions } from '../recipe';
import { listTaxProfileAssignments, listTaxProfiles } from '../pricing';
import { AnalyticsCategory, CatalogFolder, CatalogItem, CatalogItemTag, CatalogTag } from './';
import { Category, MenuItem, indexLinkedMenuItems } from '../menu';
import { Currency, MeasurementUnit } from '../reference';
import { RecipeVersionView } from '../recipe';
import { Restaurant } from '../organization';
import { TaxProfile } from '../pricing';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import Badge from '../../shared/ui/Badge';
import Button, { IconButton } from '../../shared/ui/Button';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import { fieldControlClass } from '../../shared/ui/Field';
import EntityLookup from '../../shared/ui/EntityLookup';
import InlineCreateInput from '../../shared/ui/InlineCreateInput';
import Modal from '../../shared/ui/Modal';
import ContextMenu from '../../shared/ui/ContextMenu';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { ModifiersPage } from '../modifiers';
import CatalogReviewTab from './CatalogReviewTab';
import MoneyInput from '../../shared/ui/MoneyInput';
import Popover from '../../shared/ui/Popover';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import Tabs from '../../shared/ui/Tabs';
import Toast, { useToast } from '../../shared/ui/Toast';
import { currencySettingsForCode, defaultCurrencySettings, formatMoneyMinor, type CurrencySettings } from '../../shared/utils/format';
import {
  buildCreateCatalogFolderPayload,
  buildCreateCatalogItemPayload,
  buildCreateCatalogTagPayload,
  buildUpdateCatalogItemPayload,
  defaultCatalogFolderValues,
  defaultCatalogItemValues,
  defaultCatalogTagValues,
  defaultStockProfileForKind,
  isBaseUnitWeightGramsInputValid,
  normalizeBaseUnitWeightGramsInput,
  numeratorTargetTypeForCatalogKind,
  suggestedBaseUnitWeightGrams,
  toCatalogFolderValues,
  toCatalogItemValues,
  toCatalogTagValues,
  type CatalogFolderFormValues,
  type CatalogItemFormValues,
  type CatalogKind,
  type CatalogTagFormValues,
} from './catalogForms';
import type { LifecycleStatus } from '../../shared/types';
import {
  buildCreateMenuItemPayload,
  defaultMenuCategoryValues,
  defaultMenuItemValues,
  normalizeMenuItemValues,
  toMenuItemValues,
  type MenuCategoryFormValues,
  type MenuItemFormValues,
  MenuBulkChangeModal,
} from '../menu';
import AvailabilityEditor from './AvailabilityEditor';
import { findDuplicateIngredients, isIngredient } from './duplicateIngredientNames';
import { IngredientNameWarning } from './IngredientNameWarning';
import { AnalyticsCategoryModal, MeasurementUnitModal, TagModal, type AnalyticsCategoryDraft, type TagDraft } from '../../shared/ui/ReferenceModals';

type Props = {
  entitlements: Record<string, boolean>;
  restaurantId?: string;
  restaurantCurrency?: string;
  currencySettings?: CurrencySettings;
  currencies?: Currency[];
  restaurants?: Restaurant[];
  // Переход "Новая техкарта" из карточки позиции каталога на вкладку
  // "Инвентарь → Техкарты" с предвыбранным владельцем.
  onOpenRecipeDraft?: (catalogItemId: string) => void;
};

type RouteStatus = 'loading' | 'ready' | 'blocked';
type CatalogItemWorkspaceTab = 'card' | 'menu' | 'recipes';
type NodeSelection =
  | { kind: 'catalog-folder'; id: string }
  | { kind: 'catalog-item'; id: string }
  | { kind: 'menu-category'; id: string }
  | { kind: 'menu-item'; id: string };
type DialogState =
  | { kind: 'catalog-folder-create' }
  | { kind: 'catalog-folder-edit'; folder: CatalogFolder }
  | { kind: 'catalog-item-create' }
  | { kind: 'catalog-item-edit'; item: CatalogItem; initialTab?: CatalogItemWorkspaceTab }
  | { kind: 'catalog-tag-create' }
  | { kind: 'catalog-tag-edit'; tag: CatalogTag }
  | { kind: 'menu-category-create' }
  | { kind: 'menu-category-edit'; category: Category }
  | { kind: 'menu-item-create'; catalogItem?: CatalogItem }
  | { kind: 'menu-item-edit'; item: MenuItem };
type ContextMenuState = { x: number; y: number; selection: NodeSelection | null } | null;

const lifecycleStatuses: LifecycleStatus[] = ['draft', 'published', 'archived'];
const catalogKinds: CatalogKind[] = ['dish', 'good', 'semi_finished', 'service'];

export default function CatalogPage({ entitlements, restaurantId = '', restaurantCurrency = 'IDR', currencySettings = defaultCurrencySettings, currencies = [], restaurants = [], onOpenRecipeDraft }: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const canViewRecipes = hasEntitlement(entitlements, 'kitchen-mode') && (canManage || Boolean(identity?.recipe_view));
  const canKitchenFields = hasEntitlement(entitlements, 'kitchen-mode');
  const canTable = hasEntitlement(entitlements, 'table-mode');
  const kitchenRef = useRef(canKitchenFields); kitchenRef.current = canKitchenFields;
  const kitchenScope = JSON.stringify([restaurantId, identity?.employee_id, canManage, canKitchenFields]);
  const kitchenContext = useRef({ kitchenScope });
  if (kitchenContext.current.kitchenScope !== kitchenScope) kitchenContext.current = { kitchenScope };
  const ownKitchenContext = kitchenContext.current;
  const canAssignKitchenTag = () => canKitchenFields && kitchenContext.current === ownKitchenContext;
  const canEditTicketFields = canManage && hasEntitlement(entitlements, 'ticket-mode');
  const { requestNavigation } = useNavigationGuard();
  const [activeTab, setActiveTab] = useWorkspaceTab('items', ['items', 'modifiers', 'review'] as const);
  const currentTab = activeTab === 'modifiers' && !canTable ? 'items' : activeTab;
  useEffect(() => { if (!canTable && activeTab === 'modifiers') setActiveTab('items'); }, [canTable, activeTab, setActiveTab]);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const mutationPending = useRef(false);
  const generation = useRef(0);
  const { toastMessage, showToast } = useToast();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [folders, setFolders] = useState<CatalogFolder[]>([]);
  const [tags, setTags] = useState<CatalogTag[]>([]);
  const [analyticsCategories, setAnalyticsCategories] = useState<AnalyticsCategory[]>([]);
  const [measurementUnits, setMeasurementUnits] = useState<MeasurementUnit[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<RouteStatus>('loading');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  // После частичного create+tag повтор сохраняет ту же позицию, а не создает дубль.
  const createdCatalogItemId = useRef('');
  useEffect(() => { createdCatalogItemId.current = ''; }, [dialog]);
  const [selection, setSelection] = useState<NodeSelection | null>(null);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isCreateMenuOpen, setCreateMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);
  const [archiveTarget, setArchiveTarget] = useState<NodeSelection | null>(null);
  // POS-167: multi-select каталожных позиций для документа «Изменение меню» —
  // независим от единичного selection/contextMenu выше.
  const [bulkSelection, setBulkSelection] = useState<Set<string>>(new Set());
  const [bulkChangeOpen, setBulkChangeOpen] = useState(false);
  const createMenuAnchorRef = useRef<HTMLDivElement>(null);
  const hasRestaurant = Boolean(restaurantId.trim());

  const reload = async () => {
    if (!mounted.current) return false;
    const own = ++generation.current;
    setStatus('loading');
    setError(null);
    try {
      const [nextItems, nextFolders, nextTags, nextAnalyticsCategories, nextMeasurementUnits, nextMenuItems, nextMenuCategories] = await Promise.all([
        listCatalogItems(),
        listCatalogFolders(),
        kitchenRef.current ? listCatalogTags() : Promise.resolve([]),
        // Аналитическая категория нужна для формы, но ее временная недоступность
        // не должна блокировать tenant catalog workspace.
        listAnalyticsCategories().catch(() => []),
        listMeasurementUnits(true),
        hasRestaurant ? listMenuItems(restaurantId) : Promise.resolve([]),
        hasRestaurant ? listMenuCategories(restaurantId) : Promise.resolve([]),
      ]);
      if (own !== generation.current) return false;
      setItems(nextItems);
      setFolders(nextFolders);
      setTags(nextTags);
      setAnalyticsCategories(nextAnalyticsCategories);
      setMeasurementUnits(nextMeasurementUnits);
      setMenuItems(nextMenuItems);
      setMenuCategories(nextMenuCategories);
      setStatus('ready');
      return true;
    } catch (nextError) {
      if (own === generation.current) { setStatus('blocked'); setError(nextError); }
      return false;
    }
  };

  useEffect(() => {
    void reload();
    setBulkSelection(new Set());
    return () => { generation.current++; };
  }, [restaurantId]);

  const toggleBulkSelection = (catalogItemId: string) => {
    setBulkSelection((current) => {
      const next = new Set(current);
      if (next.has(catalogItemId)) next.delete(catalogItemId);
      else next.add(catalogItemId);
      return next;
    });
  };

  const saleByCatalog = useMemo(() => indexLinkedMenuItems(menuItems), [menuItems]);
  const itemById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const folderById = useMemo(() => new Map(folders.map((folder) => [folder.id, folder])), [folders]);
  const categoryById = useMemo(() => new Map(menuCategories.map((category) => [category.id, category])), [menuCategories]);
  const menuItemById = useMemo(() => new Map(menuItems.map((item) => [item.id, item])), [menuItems]);
  const visibleItems = useMemo(() => filterCatalogItems(items, search).filter((item) => (!kindFilter || item.kind === kindFilter) && (!statusFilter || item.status === statusFilter)), [items, search, kindFilter, statusFilter]);

  const mutate = async (action: () => Promise<void>) => {
    if (!canManage || mutationPending.current) return;
    mutationPending.current = true;
    setLoading(true);
    setError(null);
    try {
      await action();
      if (!mounted.current) return;
      const refreshed = await reload();
      setDialog(null);
      if (refreshed) showToast(t('catalogMenu.toast.saved'));
    } catch (nextError) {
      setError(nextError);
    } finally {
      mutationPending.current = false;
      setLoading(false);
    }
  };

  const mutateInline = async <T,>(action: () => Promise<T>) => {
    setLoading(true);
    setError(null);
    try {
      const result = await action();
      await reload();
      return result;
    } catch (nextError) {
      setError(nextError);
      throw nextError;
    } finally {
      setLoading(false);
    }
  };

  const selectNode = (next: NodeSelection) => {
    requestNavigation(() => {
      setSelection(next); setContextMenu(null);
      if (next.kind === 'catalog-item') openEditDialog(next);
    });
  };

  const archiveSelected = (target: NodeSelection) => { if (canManage) setArchiveTarget(target); };

  const confirmArchive = () => {
    if (!canManage || !archiveTarget) return;
    void mutate(async () => {
      const target = archiveTarget;
      if (target.kind === 'catalog-folder') await archiveCatalogFolder(target.id);
      if (target.kind === 'catalog-item') await archiveCatalogItem(target.id);
      if (target.kind === 'menu-category') await archiveMenuCategory(target.id);
      if (target.kind === 'menu-item') await archiveMenuItem(target.id);
      setArchiveTarget(null);
      showToast(t('catalogMenu.toast.archived'));
    });
  };

  const openEditDialog = (target: NodeSelection) => {
    if (target.kind === 'catalog-folder') {
      const folder = folderById.get(target.id);
      if (folder) setDialog({ kind: 'catalog-folder-edit', folder });
    }
    if (target.kind === 'catalog-item') {
      const item = itemById.get(target.id);
      if (item) setDialog({ kind: 'catalog-item-edit', item });
    }
    if (target.kind === 'menu-category') {
      const category = categoryById.get(target.id);
      if (category) setDialog({ kind: 'menu-category-edit', category });
    }
    if (target.kind === 'menu-item') {
      const item = menuItemById.get(target.id);
      if (item) setDialog({ kind: 'menu-item-edit', item });
    }
    setContextMenu(null);
  };

  return (
    <section className="space-y-4" onClick={() => setContextMenu(null)}>
      <Tabs tabs={[{ id: 'items', label: t('catalogMenu.pageTitle') }, ...(canTable ? [{ id: 'modifiers', label: t('modifiers.pageTitle') }] : []), { id: 'review', label: t('catalogReview.title') }]} activeId={currentTab} onChange={(next) => requestNavigation(() => setActiveTab(next as 'items' | 'modifiers' | 'review'))} />
      {currentTab === 'modifiers' ? <ModifiersPage restaurantId={restaurantId} currencySettings={currencySettings} /> : null}
      {currentTab === 'review' ? <CatalogReviewTab restaurantId={restaurantId} /> : null}
      {currentTab === 'items' ? <>
      <div className="ui-toolbar">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t('catalogMenu.search.label')}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pos-text-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('catalogMenu.search.placeholder')}
                className="ui-input pl-9"
              />
            </label>
            <select className="ui-input sm:w-auto" aria-label={t('catalog.items.fields.kind')} value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}><option value="">{t('catalogBrowse.allKinds')}</option>{catalogKinds.map((kind) => <option key={kind} value={kind}>{t(`catalog.kinds.${kind}`)}</option>)}</select>
            <select className="ui-input sm:w-auto" aria-label={t('catalog.items.fields.status')} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">{t('catalogBrowse.allStatuses')}</option>{lifecycleStatuses.map((status) => <option key={status} value={status}>{t(`catalog.statuses.${status}`)}</option>)}</select>
            {canManage ? <div ref={createMenuAnchorRef}>
              <Button variant="primary" icon={Plus} onClick={() => setCreateMenuOpen((value) => !value)}>
                {t('catalogMenu.actions.new')}
              </Button>
              <Popover
                open={isCreateMenuOpen}
                anchorRef={createMenuAnchorRef}
                onClose={() => setCreateMenuOpen(false)}
                align="end"
                className="ui-popover w-64 p-1"
              >
                  <MenuButton onClick={() => { setDialog({ kind: 'catalog-folder-create' }); setCreateMenuOpen(false); }}>{t('catalogMenu.actions.newFolder')}</MenuButton>
                  <MenuButton onClick={() => { setDialog({ kind: 'catalog-item-create' }); setCreateMenuOpen(false); }}>{t('catalogMenu.actions.newItem')}</MenuButton>
              </Popover>
            </div> : null}
            <IconButton icon={RefreshCw} label={t('ui.retry')} onClick={() => void reload()} />
          </div>
          {canManage && bulkSelection.size > 0 ? (
            <Button variant="secondary" onClick={() => setBulkChangeOpen(true)}>
              {t('catalogMenu.bulkChange.action')} ({bulkSelection.size})
            </Button>
          ) : null}
        </div>
        {!hasRestaurant ? <p className="mt-3 text-xs leading-5 text-pos-text-muted">{t('catalogMenu.restaurantDisabledHint')}</p> : null}
      </div>

      {status === 'loading' ? <p role="status" className="text-pos-text-muted">{t('common.loading')}</p> : null}
      {status === 'blocked' ? <EmptyState title={t('catalog.blockedTitle')} description={t('catalog.blockedDescription')} /> : null}
      {error ? <SafeErrorBanner error={error} /> : null}

      {status === 'ready' ? (
        <div className="min-w-0">
          <section className="min-h-[520px]">
            <CatalogTree
              folders={folders}
              items={visibleItems}
              saleByCatalog={saleByCatalog}
              selected={selection}
              onSelect={selectNode}
              onEdit={(next) => requestNavigation(() => openEditDialog(next))}
              onContextMenu={setContextMenu}
              bulkSelection={bulkSelection}
              onToggleBulkSelection={toggleBulkSelection}
              bulkSelectionEnabled={canManage}
            />
          </section>


        </div>
      ) : null}

      {contextMenu ? <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
        {contextMenu.selection ? <>
          <MenuButton onClick={() => openEditDialog(contextMenu.selection!)}>{t('catalog.shared.edit')}</MenuButton>
          {canManage && contextMenu.selection.kind === 'catalog-item' ? <MenuButton disabled={!hasRestaurant} onClick={() => {
            const item = itemById.get(contextMenu.selection!.id);
            if (item) setDialog({ kind: 'catalog-item-edit', item, initialTab: 'menu' });
            setContextMenu(null);
          }}>{t('catalogMenu.workspace.addToMenu')}</MenuButton> : null}
          {canManage ? <MenuButton onClick={() => { archiveSelected(contextMenu.selection!); setContextMenu(null); }}>{t('catalog.shared.archive')}</MenuButton> : null}
        </> : canManage ? <>
          <MenuButton onClick={() => { setDialog({ kind: 'catalog-folder-create' }); setContextMenu(null); }}>{t('catalogMenu.actions.newFolder')}</MenuButton>
          <MenuButton onClick={() => { setDialog({ kind: 'catalog-item-create' }); setContextMenu(null); }}>{t('catalogMenu.actions.newItem')}</MenuButton>
        </> : null}
      </ContextMenu> : null}

      {bulkChangeOpen ? (
        <MenuBulkChangeModal
          preselectedRestaurantId={restaurantId}
          restaurants={restaurants}
          currencies={currencies}
          catalogItems={items}
          selectedCatalogItemIds={Array.from(bulkSelection)}
          onClose={() => setBulkChangeOpen(false)}
          onApplied={async () => {
            const refreshed = await reload();
            setBulkSelection(new Set());
            setBulkChangeOpen(false);
            if (refreshed) showToast(t('catalogMenu.bulkChange.applied'));
          }}
        />
      ) : null}

      {dialog?.kind === 'catalog-item-edit' ? (
        <CatalogItemWorkspaceModal
          canViewRecipes={canViewRecipes}
          canKitchenFields={canKitchenFields} canEditTicketFields={canEditTicketFields}
          item={dialog.item}
          items={items}
          folders={folders}
          measurementUnits={measurementUnits}
          analyticsCategories={analyticsCategories}
          restaurants={restaurants}
          currencies={currencies}
          preselectedRestaurantId={restaurantId}
          loading={loading}
          mutationError={error}
          initialTab={dialog.initialTab}
          onClose={() => { if (!loading) requestNavigation(() => setDialog(null)); }}
          onNavigateToRecipes={onOpenRecipeDraft ? (catalogItemId) => requestNavigation(() => { setDialog(null); onOpenRecipeDraft(catalogItemId); }) : undefined}
          onUpdateItem={(id, values) => mutate(async () => {
            await updateCatalogItem(id, buildUpdateCatalogItemPayload(values, canEditTicketFields, canKitchenFields));
            if (mounted.current && canAssignKitchenTag() && values.preparation_tag_id) await assignCatalogItemTag({ catalog_item_id: id, tag_id: values.preparation_tag_id });
          })}
          onCreateMeasurementUnit={(code) => mutateInline(() => createMeasurementUnit({ code }))}
          onCreateAnalyticsCategory={(values) => mutateInline(() => createAnalyticsCategory(createAnalyticsCategoryPayload(values)))}
          onCreateFolderInline={(name) => mutateInline(() => createCatalogFolder({ name, parent_id: '', sort_order: 0 }))}
        />
      ) : dialog ? (
        <CatalogMenuDialog
          canViewRecipes={canViewRecipes}
          canKitchenFields={canKitchenFields} canEditTicketFields={canEditTicketFields}
          dialog={dialog}
          folders={folders}
          items={items}
          tags={tags}
          analyticsCategories={analyticsCategories}
          menuCategories={menuCategories}
          restaurantId={restaurantId}
          restaurantCurrency={restaurantCurrency}
          currencySettings={currencySettings}
          loading={loading}
          error={error}
          onClose={() => { if (!loading) requestNavigation(() => setDialog(null)); }}
          onCreateFolder={(values) => mutate(async () => { await createCatalogFolder(buildCreateCatalogFolderPayload(values)); })}
          onUpdateFolder={(id, values) => mutate(async () => { await updateCatalogFolder(id, values); })}
          onCreateItem={(values) => mutate(async () => {
            if (createdCatalogItemId.current) {
              await updateCatalogItem(createdCatalogItemId.current, buildUpdateCatalogItemPayload(values, canEditTicketFields, canKitchenFields));
            } else {
              const created = await createCatalogItem(buildCreateCatalogItemPayload(values, canEditTicketFields, canKitchenFields));
              createdCatalogItemId.current = created.id;
            }
            if (mounted.current && canAssignKitchenTag() && values.preparation_tag_id) await assignCatalogItemTag({ catalog_item_id: createdCatalogItemId.current, tag_id: values.preparation_tag_id });
          })}
          onUpdateItem={(id, values) => mutate(async () => {
            await updateCatalogItem(id, buildUpdateCatalogItemPayload(values, canEditTicketFields, canKitchenFields));
            if (mounted.current && canAssignKitchenTag() && values.preparation_tag_id) await assignCatalogItemTag({ catalog_item_id: id, tag_id: values.preparation_tag_id });
          })}
          measurementUnits={measurementUnits}
          onCreateMeasurementUnit={(code) => mutateInline(() => createMeasurementUnit({ code }))}
          onCreateAnalyticsCategory={(values) => mutateInline(() => createAnalyticsCategory(createAnalyticsCategoryPayload(values)))}
          onCreateFolderInline={(name) => mutateInline(() => createCatalogFolder({ name, parent_id: '', sort_order: 0 }))}
          onCreateTag={(values) => mutate(async () => { await createCatalogTag(buildCreateCatalogTagPayload(values)); })}
          onCreateTagInline={(values) => mutateInline(() => createCatalogTag(createTagPayload(values)))}
          onUpdateTag={(id, values) => mutate(async () => { await updateCatalogTag(id, values); })}
          onCreateMenuCategory={(values) => mutate(async () => { await createMenuCategory({ ...values, restaurant_id: restaurantId }); })}
          onUpdateMenuCategory={(id, values) => mutate(async () => { await updateMenuCategory(id, values); })}
          onCreateMenuItem={(values) => mutate(async () => { await createMenuItem({ restaurant_id: restaurantId, ...buildCreateMenuItemPayload(values) }); })}
          onUpdateMenuItem={(id, values) => mutate(async () => { await updateMenuItem(id, normalizeMenuItemValues(values)); })}
        />
      ) : null}
      <ConfirmDialog
        open={archiveTarget !== null}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={confirmArchive}
        title={t('catalogMenu.archiveTitle')}
        description={t('catalogMenu.archiveConfirm')}
        confirmLabel={t('catalog.shared.archive')}
        cancelLabel={t('catalog.shared.cancel')}
      />
      </> : null}
      <Toast message={toastMessage} />
    </section>
  );
}

function CatalogTree({ folders, items, saleByCatalog, selected, onSelect, onEdit, onContextMenu, bulkSelection, onToggleBulkSelection, bulkSelectionEnabled }: {
  folders: CatalogFolder[];
  items: CatalogItem[];
  saleByCatalog: Map<string, MenuItem>;
  selected: NodeSelection | null;
  onSelect: (selection: NodeSelection) => void;
  onEdit: (selection: NodeSelection) => void;
  onContextMenu: (state: ContextMenuState) => void;
  bulkSelection: Set<string>;
  onToggleBulkSelection: (catalogItemId: string) => void;
  bulkSelectionEnabled: boolean;
}) {
  const { t } = useI18n();
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState('name'); const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const scopedFolders = new Set(activeFolderId ? [activeFolderId] : []);
  // Выбранная папка включает потомков; раскрытие дерева на этот scope не влияет.
  if (activeFolderId) { let size = 0; while (size !== scopedFolders.size) { size = scopedFolders.size; for (const folder of folders) if (scopedFolders.has(folder.parent_id)) scopedFolders.add(folder.id); } }
  const rows = [...(activeFolderId ? items.filter((item) => scopedFolders.has(item.folder_id)) : items)].sort((a, b) => (sortKey === 'sku' ? a.sku.localeCompare(b.sku) : a.name.localeCompare(b.name)) * (sortDirection === 'asc' ? 1 : -1));
  const columns: DataTableColumn<CatalogItem>[] = [
    {
      key: 'bulk',
      header: '',
      render: (item) => (
        <input
          type="checkbox"
          aria-label={t('catalogMenu.bulkChange.selectItem')}
          checked={bulkSelection.has(item.id)}
          disabled={!bulkSelectionEnabled}
          onClick={(event) => event.stopPropagation()}
          onChange={() => onToggleBulkSelection(item.id)}
          className="h-4 w-4 rounded border-pos-border-strong"
        />
      ),
    },
    { key: 'name', header: t('catalog.items.fields.name'), sortable: true, render: (item) => <button type="button" className="ui-link flex max-w-48 items-center gap-1 truncate text-left font-semibold" onClick={(event) => { event.stopPropagation(); onSelect({ kind: 'catalog-item', id: item.id }); }}>{item.name}{item.quarantined && <Badge>{t('catalogMenu.quarantineBadge')}</Badge>}</button> },
    { key: 'sku', header: t('catalog.items.fields.sku'), sortable: true, render: (item) => <span className="block max-w-52 truncate font-mono text-xs text-pos-text-secondary">{item.sku}</span> },
    { key: 'kind', header: t('catalog.items.fields.kind'), render: (item) => <Badge>{t(`catalog.kinds.${item.kind}`)}</Badge> },
    {
      key: 'status',
      header: t('catalog.items.fields.status'),
      render: (item) => <LifecycleBadge status={item.status} />,
    },
    {
      key: 'sale',
      header: t('catalogMenu.table.saleState'),
      render: (item) => saleByCatalog.has(item.id) ? <Badge tone="accent">{t('catalogMenu.saleState.forSale')}</Badge> : <span className="text-xs text-pos-text-muted">—</span>,
    },
    {
      key: 'actions',
      header: t('references.columns.actions'),
      align: 'right',
      render: (item) => <IconButton icon={bulkSelectionEnabled ? Pencil : Eye} label={`${t(bulkSelectionEnabled ? 'catalog.shared.edit' : 'catalogMenu.context.open')}: ${item.name}`} onClick={() => onSelect({ kind: 'catalog-item', id: item.id })} />,
    },
  ];

  if (folders.length === 0 && items.length === 0) {
    return <EmptyState title={t('catalogMenu.empty.catalogTitle')} description={t('catalog.items.empty')} />;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]" onContextMenu={(event) => { if (!event.defaultPrevented) { event.preventDefault(); onContextMenu({ x: event.clientX, y: event.clientY, selection: null }); } }}>
      <aside className="border-r border-pos-border pr-4">
        <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wide text-pos-text-muted">{t('catalogMenu.tree.folders')}</p>
        <TreeButton active={activeFolderId === null} label={t('catalogMenu.tree.allItems')} meta={String(items.length)} level={0} onClick={() => setActiveFolderId(null)} />
        {folders.filter((folder) => !folder.parent_id).sort(bySortOrder).map((folder) => (
          <FolderNode
            key={folder.id}
            folder={folder}
            folders={folders}
            items={items}
            level={0}
            activeFolderId={activeFolderId}
            onSelect={(value) => {
              setActiveFolderId(value.id);
              onSelect({ kind: 'catalog-folder', id: value.id });
            }}
            onContextMenu={onContextMenu}
            onEdit={bulkSelectionEnabled ? (value) => onEdit({ kind: 'catalog-folder', id: value.id }) : undefined}
          />
        ))}
      </aside>
      <div className="min-w-0">
        <DataTable
          columns={columns}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={(key) => { setSortKey(key); setSortDirection(sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc'); }}
          rows={rows}
          rowKey={(item) => item.id}
          emptyLabel={t('catalog.items.empty')}
          onRowClick={(item) => onSelect({ kind: 'catalog-item', id: item.id })}
          onRowContextMenu={(item, event) => onContextMenu(menuState(event, { kind: 'catalog-item', id: item.id }))}
          isRowSelected={(item) => selected?.kind === 'catalog-item' && selected.id === item.id}
        />
      </div>
    </div>
  );
}

function FolderNode({ folder, folders, items, level, activeFolderId, onSelect, onEdit, onContextMenu }: {
  folder: CatalogFolder;
  folders: CatalogFolder[];
  items: CatalogItem[];
  level: number;
  activeFolderId: string | null;
  onSelect: (folder: CatalogFolder) => void;
  onEdit?: (folder: CatalogFolder) => void;
  onContextMenu: (state: ContextMenuState) => void;
}) {
  const { t } = useI18n(); const [expanded, setExpanded] = useState(true);
  const children = folders.filter((value) => value.parent_id === folder.id).sort(bySortOrder);
  return <>
    <div className="flex items-center" style={{ paddingLeft: level * 14 }}>
      {children.length ? <button type="button" className="shrink-0 p-1 hover:bg-pos-surface-raised" aria-label={`${t(expanded ? 'catalogBrowse.collapse' : 'catalogBrowse.expand')}: ${folder.name}`} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><ChevronRight size={12} className={expanded ? 'rotate-90' : ''} /></button> : <span className="w-5 shrink-0" />}
      <TreeButton active={activeFolderId === folder.id} label={folder.name} meta={String(items.filter((item) => item.folder_id === folder.id).length)} level={0} onClick={() => onSelect(folder)} onContextMenu={(event) => onContextMenu(menuState(event, { kind: 'catalog-folder', id: folder.id }))} />
      {onEdit ? <IconButton icon={Pencil} variant="ghost" className="shrink-0" label={`${t('catalog.shared.edit')}: ${folder.name}`} onClick={() => onEdit(folder)} /> : null}
    </div>
    {expanded ? children.map((child) => <FolderNode key={child.id} folder={child} folders={folders} items={items} level={level + 1} activeFolderId={activeFolderId} onSelect={onSelect} onEdit={onEdit} onContextMenu={onContextMenu} />) : null}
  </>;
}


function TreeButton({ level, active, label, meta, onClick, onContextMenu }: {
  level: number;
  active: boolean;
  label: string;
  meta: string;
  onClick: () => void;
  onContextMenu?: (event: MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      className={`flex min-h-7 w-full min-w-0 items-center gap-2 rounded px-2 py-1 text-left transition-colors ${
        active ? 'bg-pos-accent-soft text-pos-accent' : 'text-pos-text-secondary hover:bg-pos-surface-raised hover:text-pos-text-primary'
      }`}
      style={{ paddingLeft: 8 + level * 16 }}
    >
      <Folder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-xs font-semibold">{label}</span>
      <span className="shrink-0 text-[11px] text-pos-text-muted">{meta}</span>
    </button>
  );
}

function LifecycleBadge({ status }: { status: LifecycleStatus }) {
  const { t } = useI18n();
  return <StatusBadge tone={status === 'published' ? 'success' : status === 'draft' ? 'warning' : 'neutral'}>{t(`catalog.statuses.${status}`)}</StatusBadge>;
}

function RuntimeStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const tone = status === 'available' ? 'success' : status === 'unavailable' ? 'warning' : 'neutral';
  return <StatusBadge tone={tone}>{t(`menu.items.runtimeStatuses.${status}`)}</StatusBadge>;
}

function CatalogMenuDialog(props: {
  canViewRecipes: boolean;
  canKitchenFields: boolean;
  canEditTicketFields: boolean;
  dialog: DialogState;
  folders: CatalogFolder[];
  items: CatalogItem[];
  tags: CatalogTag[];
  analyticsCategories: AnalyticsCategory[];
  measurementUnits: MeasurementUnit[];
  menuCategories: Category[];
  restaurantId: string;
  restaurantCurrency: string;
  currencySettings: CurrencySettings;
  loading: boolean;
  error?: unknown;
  onClose: () => void;
  onCreateFolder: (values: CatalogFolderFormValues) => Promise<void>;
  onUpdateFolder: (id: string, values: CatalogFolderFormValues) => Promise<void>;
  onCreateItem: (values: CatalogItemFormValues) => Promise<void>;
  onUpdateItem: (id: string, values: CatalogItemFormValues) => Promise<void>;
  onCreateMeasurementUnit: (code: string) => Promise<MeasurementUnit>;
  onCreateAnalyticsCategory: (values: AnalyticsCategoryDraft) => Promise<AnalyticsCategory>;
  onCreateFolderInline: (name: string) => Promise<CatalogFolder>;
  onCreateTag: (values: CatalogTagFormValues) => Promise<void>;
  onCreateTagInline: (values: TagDraft) => Promise<CatalogTag>;
  onUpdateTag: (id: string, values: CatalogTagFormValues) => Promise<void>;
  onCreateMenuCategory: (values: MenuCategoryFormValues) => Promise<void>;
  onUpdateMenuCategory: (id: string, values: MenuCategoryFormValues) => Promise<void>;
  onCreateMenuItem: (values: MenuItemFormValues) => Promise<void>;
  onUpdateMenuItem: (id: string, values: MenuItemFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <Modal
      width="lg"
      open
      onClose={props.onClose}
      title={dialogTitle(props.dialog, t)}
      closeLabel={t('catalog.shared.cancel')}
      footer={<Button disabled={props.loading} onClick={props.onClose}>{t('catalog.shared.cancel')}</Button>}
    >
      {props.error ? <SafeErrorBanner error={props.error} /> : null}
      <DialogBody {...props} />
    </Modal>
  );
}

type CatalogItemWorkspaceModalProps = {
  canViewRecipes: boolean;
  canKitchenFields: boolean;
  canEditTicketFields: boolean;
  item: CatalogItem;
  items?: CatalogItem[];
  folders: CatalogFolder[];
  measurementUnits: MeasurementUnit[];
  analyticsCategories: AnalyticsCategory[];
  restaurants: Restaurant[];
  currencies: Currency[];
  preselectedRestaurantId?: string;
  loading: boolean;
  mutationError?: unknown;
  initialTab?: CatalogItemWorkspaceTab;
  focusedMenuItemId?: string;
  onClose: () => void;
  onNavigateToRecipes?: (catalogItemId: string) => void;
  onUpdateItem: (id: string, values: CatalogItemFormValues) => Promise<void>;
  onCreateMeasurementUnit: (code: string) => Promise<MeasurementUnit>;
  onCreateAnalyticsCategory: (values: AnalyticsCategoryDraft) => Promise<AnalyticsCategory>;
  onCreateFolderInline: (name: string) => Promise<CatalogFolder>;
};

// Карточка каталога и ресторанные позиции меню используют общую боковую панель.
// Позиции меню всегда перечитываются одним backend read model по catalog_item_id.
export function CatalogItemWorkspaceModal({
  canViewRecipes,
  canKitchenFields,
  canEditTicketFields,
  item,
  items = [],
  folders,
  measurementUnits,
  analyticsCategories,
  restaurants,
  currencies,
  preselectedRestaurantId = '',
  loading,
  mutationError,
  initialTab = 'card',
  focusedMenuItemId = '',
  onClose,
  onNavigateToRecipes,
  onUpdateItem,
  onCreateMeasurementUnit,
  onCreateAnalyticsCategory,
  onCreateFolderInline,
}: CatalogItemWorkspaceModalProps) {
  const { t } = useI18n();
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const { requestNavigation } = useNavigationGuard();
  const recipeableKind = canViewRecipes && isRecipeOwnerKind(item.kind);
  const [activeTab, setActiveTab] = useState<CatalogItemWorkspaceTab>(recipeableKind ? initialTab : initialTab === 'recipes' ? 'card' : initialTab);
  const currentTab = activeTab === 'recipes' && !recipeableKind ? 'card' : activeTab;
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<Record<string, Category[]>>({});
  const [tags, setTags] = useState<CatalogTag[]>([]);
  const [itemTags, setItemTags] = useState<CatalogItemTag[]>([]);
  const [taxProfiles, setTaxProfiles] = useState<TaxProfile[]>([]);
  const [recipeVersions, setRecipeVersions] = useState<RecipeVersionView[]>([]);
  const [recipeStatus, setRecipeStatus] = useState<RouteStatus>('loading');
  const [recipeError, setRecipeError] = useState<unknown>(null);
  const [menuStatus, setMenuStatus] = useState<RouteStatus>('loading');
  const [menuError, setMenuError] = useState<unknown>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const workspaceGeneration = useRef(0);
  const workspaceCurrent = useRequestLifetime(JSON.stringify([item.id, preselectedRestaurantId]));

  const workspaceKitchen = useRef(canKitchenFields); workspaceKitchen.current = canKitchenFields;
  const reloadWorkspace = async () => {
    if (!workspaceCurrent()) return;
    const own = ++workspaceGeneration.current;
    setMenuStatus('loading');
    setMenuCategories({});
    setMenuError(null);
    try {
      const [nextMenuItems, nextTags, nextItemTags, nextTaxProfiles] = await Promise.all([
        listMenuItemsByCatalogItem(item.id),
        workspaceKitchen.current ? listCatalogTags() : Promise.resolve([]),
        workspaceKitchen.current ? listCatalogItemTags() : Promise.resolve([]),
        // Налоговый справочник нужен редактору, но его временная недоступность
        // не должна скрывать уже существующие позиции меню.
        listTaxProfiles().catch(() => []),
      ]);
      if (own !== workspaceGeneration.current) return;
      setMenuItems(nextMenuItems);
      setTags(nextTags);
      setItemTags(nextItemTags);
      setTaxProfiles(nextTaxProfiles);
      setMenuStatus('ready');
      // Категории читаются только для ресторанов существующих строк. Вспомогательное
      // чтение не скрывает меню при ошибке и не задерживает завершённый save/reread.
      const restaurantIDs = [...new Set(nextMenuItems.map(menuItem => menuItem.restaurant_id).filter(id => id.trim()))];
      void Promise.all(restaurantIDs.map(async id => [id, await listMenuCategories(id).catch(() => [])] as const))
        .then(categories => { if (own === workspaceGeneration.current) setMenuCategories(Object.fromEntries(categories)); });
    } catch (error) {
      if (own === workspaceGeneration.current) { setMenuStatus('blocked'); setMenuError(error); }
    }
  };

  useEffect(() => {
    setActiveTab(recipeableKind ? initialTab : initialTab === 'recipes' ? 'card' : initialTab);
    setAdding(false);
    setEditing(null);
    setRecipeVersions([]);
    setRecipeError(null);
    // Повторная выдача не возвращает закрытую вкладку без действия оператора.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.kind, initialTab]);

  useEffect(() => {
    if (!recipeableKind) {
      // Закрытый просмотр требует нового входа; независимый черновик карточки сохраняется.
      if (activeTab === 'recipes') onClose();
      setActiveTab(tab => tab === 'recipes' ? 'card' : tab);
      setRecipeVersions([]); setRecipeError(null);
    }
  }, [recipeableKind, activeTab, onClose]);

  useEffect(() => {
    void reloadWorkspace();
    return () => { workspaceGeneration.current++; };
  }, [item.id]);

  useEffect(() => {
    if (activeTab !== 'recipes' || !recipeableKind || !preselectedRestaurantId) return;
    let active = true;
    setRecipeStatus('loading');
    setRecipeError(null);
    void listRecipeVersions(preselectedRestaurantId, item.id)
      .then((versions) => {
        if (!active) return;
        setRecipeVersions(sortRecipeVersionsChronologically(versions));
        setRecipeStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        setRecipeVersions([]);
        setRecipeStatus('blocked');
        setRecipeError(error);
      });
    return () => { active = false; };
  }, [activeTab, item.id, preselectedRestaurantId, recipeableKind]);

  const previousKitchen = useRef(canKitchenFields);
  useEffect(() => {
    const granted = canKitchenFields && !previousKitchen.current;
    previousKitchen.current = canKitchenFields;
    if (!granted) return;
    let current = true;
    void Promise.all([listCatalogTags(), listCatalogItemTags()]).then(([nextTags, nextLinks]) => {
      if (current) { setTags(nextTags); setItemTags(nextLinks); }
    }).catch(error => { if (current) setMenuError(error); });
    return () => { current = false; };
  }, [canKitchenFields, item.id]);
  const assignedTagIDs = useMemo(
    () => new Set(itemTags.filter((link) => link.catalog_item_id === item.id).map((link) => link.tag_id)),
    [item.id, itemTags],
  );
  const assignedTags = useMemo(
    () => tags.filter((tag) => assignedTagIDs.has(tag.id)),
    [assignedTagIDs, tags],
  );
  const restaurantById = useMemo(() => new Map(restaurants.map((restaurant) => [restaurant.id, restaurant])), [restaurants]);
  const orderedMenuItems = useMemo(() => [...menuItems].sort((left, right) => {
    const leftRestaurant = restaurantById.get(left.restaurant_id)?.name ?? left.restaurant_id;
    const rightRestaurant = restaurantById.get(right.restaurant_id)?.name ?? right.restaurant_id;
    return leftRestaurant.localeCompare(rightRestaurant) || left.name.localeCompare(right.name);
  }), [menuItems, restaurantById]);

  return (
    <Modal width="lg" open onClose={() => { if (!loading) requestNavigation(onClose); }} title={item.name} closeLabel={t('catalog.shared.cancel')} footer={<Button disabled={loading} onClick={() => requestNavigation(onClose)}>{t('catalog.shared.cancel')}</Button>}>
      {mutationError ? <SafeErrorBanner error={mutationError} /> : null}
      <Tabs
        tabs={[
          { id: 'card', label: t('catalogMenu.workspace.tabs.card') },
          ...(recipeableKind ? [{ id: 'recipes', label: t('catalogMenu.workspace.tabs.recipes') }] : []),
          { id: 'menu', label: t('catalogMenu.workspace.tabs.menuPositions') },
        ]}
        activeId={currentTab}
        onChange={(tab) => { if (!loading) requestNavigation(() => setActiveTab(tab as CatalogItemWorkspaceTab)); }}
      />
      {currentTab === 'card' ? (
        <div className="space-y-4">
          {menuStatus === 'loading' ? <p className="text-sm text-pos-text-muted">{t('ui.loading')}</p> : null}
          {menuStatus === 'blocked' && menuError ? <SafeErrorBanner error={menuError} /> : null}
          {menuStatus === 'ready' ? (
            // CatalogItemForm инициализирует внутренний state из initialValues только
            // при монтировании (useState), поэтому форма не должна рендериться раньше
            // assignedTags (грузится асинхронно через reloadWorkspace/itemTags) —
            // иначе preparation_tag_id существующего блюда зафиксируется пустым и не
            // досинхронизируется: поле "Место приготовления" выглядит несохраненным,
            // хотя серверное назначение и маршрутизация кухонного тикета не затронуты.
            <CatalogItemForm
              canKitchenFields={canKitchenFields} canEditTicketFields={canEditTicketFields}
              mode="edit"
              items={items}
              editedId={item.id}
              restaurantId={preselectedRestaurantId}
              initialValues={{ ...toCatalogItemValues(item), preparation_tag_id: assignedTags[0]?.id ?? '' }}
              folders={folders}
              tags={tags}
              measurementUnits={measurementUnits}
              analyticsCategories={analyticsCategories}
              loading={loading}
              submitLabelKey="catalog.shared.save"
              onCreateMeasurementUnit={onCreateMeasurementUnit}
              onCreateAnalyticsCategory={onCreateAnalyticsCategory}
              onCreateFolderInline={onCreateFolderInline}
              onSubmit={(values) => onUpdateItem(item.id, values)}
            />
          ) : null}
        </div>
      ) : null}
      {currentTab === 'recipes' ? (
        <CatalogItemRecipesHistory
          item={item}
          restaurantId={preselectedRestaurantId}
          versions={recipeVersions}
          status={recipeStatus}
          error={recipeError}
          onCreateNew={onNavigateToRecipes && (canManage || identity?.recipe_edit) ? () => onNavigateToRecipes(item.id) : undefined}
        />
      ) : null}
      {currentTab === 'menu' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-pos-text-secondary">{t('catalogMenu.workspace.menuDescription')}</p>
            <div className="flex gap-2">
              {canManage ? <Button size="sm" variant="primary" onClick={() => { setAdding(true); setEditing(null); }} disabled={loading || restaurants.length === 0}>{t('catalogMenu.workspace.addToMenu')}</Button> : null}
            </div>
          </div>
          {menuStatus === 'loading' ? <p className="text-sm text-pos-text-muted">{t('ui.loading')}</p> : null}
          {menuError ? <SafeErrorBanner error={menuError} /> : null}
          {menuStatus === 'ready' && orderedMenuItems.length === 0 ? <EmptyState title={t('catalogMenu.workspace.emptyTitle')} description={t('catalogMenu.workspace.emptyDescription')} /> : null}
          {menuStatus === 'ready' ? (
            <div className="space-y-2">
              {orderedMenuItems.map((menuItem) => (
                <MenuPositionRow
                  canKitchenFields={canKitchenFields}
                  key={menuItem.id}
                  item={menuItem}
                  restaurant={restaurantById.get(menuItem.restaurant_id)}
                  currencies={currencies}
                  categories={menuCategories[menuItem.restaurant_id] ?? []}
                  tags={tags}
                  taxProfiles={taxProfiles}
                  focused={menuItem.id === focusedMenuItemId}
                  onEdit={() => { setEditing(menuItem); setAdding(false); }}
                />
              ))}
            </div>
          ) : null}
          {adding ? (
            <RestaurantMenuItemModal
              canKitchenFields={canKitchenFields}
              catalogItem={item}
              restaurants={restaurants}
              currencies={currencies}
              tags={tags}
              taxProfiles={taxProfiles}
              existingRestaurantIDs={new Set(menuItems.map((menuItem) => menuItem.restaurant_id))}
              initialRestaurantId={preselectedRestaurantId}
              onClose={() => setAdding(false)}
              onSaved={async () => { await reloadWorkspace(); setAdding(false); }}
            />
          ) : null}
          {editing ? (
            <RestaurantMenuItemModal
              canKitchenFields={canKitchenFields}
              catalogItem={item}
              item={editing}
              restaurant={restaurantById.get(editing.restaurant_id)}
              restaurants={restaurants}
              currencies={currencies}
              tags={tags}
              taxProfiles={taxProfiles}
              existingRestaurantIDs={new Set()}
              onClose={() => setEditing(null)}
              onSaved={async () => { await reloadWorkspace(); setEditing(null); }}
            />
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}

function CatalogItemRecipesHistory({ item, restaurantId, versions, status, error, onCreateNew }: {
  item: CatalogItem;
  restaurantId: string;
  versions: RecipeVersionView[];
  status: RouteStatus;
  error: unknown;
  onCreateNew?: () => void;
}) {
  const { t } = useI18n();
  if (!restaurantId) {
    return <EmptyState title={t('catalogMenu.workspace.recipesNoRestaurantTitle')} description={t('catalogMenu.workspace.recipesNoRestaurantDescription')} />;
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-pos-text-secondary">{t('catalogMenu.workspace.recipesDescription')}</p>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{t(`catalog.kinds.${item.kind}`)}</Badge>
          {onCreateNew ? (
            <Button size="sm" variant="primary" icon={Plus} onClick={onCreateNew}>
              {t('catalogMenu.workspace.recipesCreateNew')}
            </Button>
          ) : null}
        </div>
      </div>
      {status === 'loading' ? <p className="text-sm text-pos-text-muted">{t('ui.loading')}</p> : null}
      {error ? <SafeErrorBanner error={error} /> : null}
      {status === 'ready' && versions.length === 0 ? <EmptyState title={t('catalogMenu.workspace.recipesEmptyTitle')} description={t('catalogMenu.workspace.recipesEmptyDescription')} /> : null}
      {status === 'ready' && versions.length > 0 ? (
        <div className="space-y-2">
          {versions.map((view) => (
            <article key={view.version.id} className="rounded border border-pos-border bg-pos-surface-raised p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-pos-text-primary">
                    v{view.version.version} · {view.version.name}
                  </p>
                  <p className="mt-1 text-xs text-pos-text-secondary">
                    {t('inventory.recipes.effectiveDate')}: {view.version.effective_business_date_local || t('inventory.recipes.noEffectiveDate')}
                  </p>
                </div>
                <StatusBadge tone={recipeStatusTone(view.version.status)}>
                  {t(`inventory.recipes.status.${view.version.status}`)}
                </StatusBadge>
              </div>
              <dl className="mt-3 grid gap-2 text-xs text-pos-text-secondary sm:grid-cols-3">
                <RecipeHistoryLine label={t('inventory.recipes.yield')} value={`${view.version.yield_quantity} ${view.version.yield_unit}`} />
                <RecipeHistoryLine label={t('inventory.recipes.component')} value={String(view.lines.length)} />
                <RecipeHistoryLine label={t('inventory.recipes.updated')} value={formatRecipeHistoryDate(view.version.updated_at)} />
              </dl>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RecipeHistoryLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-semibold text-pos-text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-pos-text-primary [font-variant-numeric:tabular-nums]">{value || '-'}</dd>
    </div>
  );
}

function isRecipeOwnerKind(kind: CatalogItem['kind']) {
  return kind === 'dish' || kind === 'semi_finished';
}

function sortRecipeVersionsChronologically(versions: RecipeVersionView[]) {
  return [...versions].sort((left, right) => {
    const leftKey = left.version.effective_business_date_local || left.version.created_at || left.version.updated_at;
    const rightKey = right.version.effective_business_date_local || right.version.created_at || right.version.updated_at;
    return leftKey.localeCompare(rightKey) || left.version.version - right.version.version || left.version.id.localeCompare(right.version.id);
  });
}

function recipeStatusTone(status: RecipeVersionView['version']['status']) {
  if (status === 'active') return 'success';
  if (status === 'review_pending') return 'warning';
  return 'neutral';
}

function formatRecipeHistoryDate(value: string) {
  return value ? value.slice(0, 19).replace('T', ' ') : '-';
}

function MenuPositionRow({ canKitchenFields, item, restaurant, currencies, categories, tags, taxProfiles, focused, onEdit }: { canKitchenFields: boolean; item: MenuItem; restaurant?: Restaurant; currencies: Currency[]; categories: Category[]; tags: CatalogTag[]; taxProfiles: TaxProfile[]; focused: boolean; onEdit: () => void }) {
  const { t } = useI18n();
  return (
    <article className={`flex flex-wrap items-center justify-between gap-3 rounded border p-3 ${focused ? 'border-pos-accent bg-pos-accent-soft' : 'border-pos-border bg-pos-surface-raised'}`}>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-pos-text-muted">{restaurant?.name ?? '-'}</p>
        <p className="truncate text-sm font-semibold text-pos-text-primary">{item.name}</p>
        <p className="mt-1 text-xs text-pos-text-secondary">{t('menu.items.fields.menuCategory')}: {item.category_id ? categories.find(category => category.id === item.category_id && category.restaurant_id === item.restaurant_id)?.name ?? '-' : t('catalogMenu.menuTree.noCategory')}{canKitchenFields ? <> · {t('menu.items.fields.tag')}: {tags.find((tag) => tag.id === item.tag_id)?.name ?? '-'}</> : null} · {t('menu.items.fields.taxProfile')}: {taxProfiles.find((profile) => profile.id === item.tax_profile_id)?.name ?? '-'}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold [font-variant-numeric:tabular-nums]">{formatMenuItemMoney(item, restaurant, currencies)}</span>
        <Button size="sm" variant="secondary" onClick={onEdit}>{t('catalog.shared.edit')}</Button>
      </div>
    </article>
  );
}

export function RestaurantMenuItemModal({ canKitchenFields, catalogItem, catalogItems = [], item, restaurant, restaurants, currencies, tags, taxProfiles, existingRestaurantIDs, initialRestaurantId = '', initialCategoryId = '', fixedRestaurantId = '', onClose, onSaved }: {
  canKitchenFields: boolean;
  catalogItem?: CatalogItem;
  catalogItems?: CatalogItem[];
  item?: MenuItem;
  restaurant?: Restaurant;
  restaurants: Restaurant[];
  currencies: Currency[];
  tags: CatalogTag[];
  taxProfiles: TaxProfile[];
  existingRestaurantIDs: Set<string>;
  initialRestaurantId?: string;
  initialCategoryId?: string;
  fixedRestaurantId?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const { requestNavigation } = useNavigationGuard();
  const isEdit = Boolean(item);
  const availableCatalogItems = catalogItem ? [catalogItem] : catalogItems.filter((value) => value.status !== 'archived');
  const [catalogItemID, setCatalogItemID] = useState(item?.catalog_item_id ?? catalogItem?.id ?? '');
  const selectedCatalogItem = catalogItem ?? availableCatalogItems.find((value) => value.id === catalogItemID);
  const eligibleRestaurants = restaurants.filter((value) => value.status === 'active' && (isEdit ? value.id === item?.restaurant_id : fixedRestaurantId ? value.id === fixedRestaurantId : !existingRestaurantIDs.has(value.id)));
  const initialRestaurant = item?.restaurant_id ?? (fixedRestaurantId || (eligibleRestaurants.some((value) => value.id === initialRestaurantId) ? initialRestaurantId : ''));
  const [restaurantID, setRestaurantID] = useState(initialRestaurant);
  const [values, setValues] = useState<MenuItemFormValues>(() => item ? toMenuItemValues(item) : {
    ...defaultMenuItemValues,
    catalog_item_id: selectedCatalogItem?.id ?? '',
    category_id: initialCategoryId,
    name: selectedCatalogItem?.name ?? '',
    currency: restaurants.find((value) => value.id === initialRestaurant)?.currency ?? '',
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [enabledTaxProfileIDs, setEnabledTaxProfileIDs] = useState<Set<string>>(new Set());
  const [availableTags, setAvailableTags] = useState(tags);
  const [tagDraft, setTagDraft] = useState<CatalogTag | TagDraft | 'new' | null>(null);
  const [tagSaving, setTagSaving] = useState(false);
  const [tagError, setTagError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const pending = useRef(false);
  const savedMenuItemId = useRef(item?.id ?? '');
  const [initial] = useState(() => ({ values, restaurantID, catalogItemID }));
  useDraftGuard(JSON.stringify({ values, restaurantID, catalogItemID }) !== JSON.stringify(initial), () => {
    setValues(initial.values); setRestaurantID(initial.restaurantID); setCatalogItemID(initial.catalogItemID);
  });
  const close = () => { if (!saving && !tagSaving) requestNavigation(onClose); };
  const selectedRestaurant = restaurants.find((value) => value.id === restaurantID);
  const activeTags = availableTags.filter((tag) => tag.status !== 'archived');
  // Налоговая политика с валютой, отличной от валюты ресторана, для выбора не предлагается.
  const activeTaxProfiles = taxProfiles.filter((profile) => profile.status !== 'archived'
    && (!profile.currency_code || !selectedRestaurant || profile.currency_code === selectedRestaurant.currency)
    && (profile.id === values.tax_profile_id || enabledTaxProfileIDs.has(profile.id)));

  useEffect(() => {
    let active = true;
    setCategories([]);
    setEnabledTaxProfileIDs(new Set());
    if (!restaurantID) {
      setCategoriesLoading(false);
      return;
    }
    setCategoriesLoading(true);
    void Promise.all([
      listMenuCategories(restaurantID),
      listTaxProfileAssignments(restaurantID),
    ]).then(([nextCategories, assignments]) => {
      if (!active) return;
      setCategories(nextCategories);
      setEnabledTaxProfileIDs(new Set(assignments.filter((assignment) => assignment.enabled && assignment.status !== 'archived').map((assignment) => assignment.tax_profile_id)));
    }).catch((nextError) => { if (active) setError(nextError); }).finally(() => { if (active) setCategoriesLoading(false); });
    return () => { active = false; };
  }, [restaurantID]);

  const selectRestaurant = (nextRestaurantID: string) => {
    const nextRestaurant = restaurants.find((value) => value.id === nextRestaurantID);
    setRestaurantID(nextRestaurantID);
    setValues((current) => ({ ...current, category_id: nextRestaurantID === restaurantID ? current.category_id : '', tax_profile_id: nextRestaurantID === restaurantID ? current.tax_profile_id : '', currency: nextRestaurant?.currency ?? '' }));
  };

  const selectCatalogItem = (nextCatalogItemID: string) => {
    const nextCatalogItem = availableCatalogItems.find((value) => value.id === nextCatalogItemID);
    setCatalogItemID(nextCatalogItemID);
    setValues((current) => ({ ...current, catalog_item_id: nextCatalogItemID, name: nextCatalogItem?.name ?? current.name }));
  };

  const tagScope = JSON.stringify([canKitchenFields, restaurantID, identity?.employee_id, canManage]);
  const tagContext = useRef({ tagScope });
  if (tagContext.current.tagScope !== tagScope) tagContext.current = { tagScope };
  const ownTagContext = tagContext.current;
  const tagMounted = useRef(true);
  useEffect(() => { tagMounted.current = true; return () => { tagMounted.current = false; }; }, []);
  useEffect(() => { if (!canKitchenFields) { setTagDraft(null); setTagSaving(false); } }, [canKitchenFields]);
  const saveTag = async (draft: TagDraft) => {
    if (!canKitchenFields || !canManage) return;
    setTagSaving(true);
    setTagError('');
    try {
      const editing = tagDraft && tagDraft !== 'new' && 'id' in tagDraft ? tagDraft : null;
      const saved = editing
        ? await updateCatalogTag(editing.id, createTagPayload(draft))
        : await createCatalogTag(createTagPayload(draft));
      if (!tagMounted.current || tagContext.current !== ownTagContext) return;
      setAvailableTags((current) => [...current.filter((tag) => tag.id !== saved.id), saved].sort((left, right) => left.name.localeCompare(right.name)));
      setValues((current) => ({ ...current, tag_id: saved.id }));
      setTagDraft(null);
    } catch {
      if (tagMounted.current && tagContext.current === ownTagContext) setTagError(t('menu.items.fields.tagCreateFailed'));
    } finally {
      if (tagMounted.current && tagContext.current === ownTagContext) setTagSaving(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || pending.current || !restaurantID || !selectedCatalogItem || !values.name.trim()) return;
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      if (savedMenuItemId.current) {
        const normalized = normalizeMenuItemValues(values);
        const { catalog_item_id: _catalogItemID, tag_id: _tagID, ...basePayload } = normalized;
        const payload = { ...basePayload, ...(canKitchenFields ? { tag_id: normalized.tag_id } : {}) };
        await updateMenuItem(savedMenuItemId.current, payload);
      } else {
        const normalized = buildCreateMenuItemPayload({ ...values, catalog_item_id: selectedCatalogItem.id, currency: selectedRestaurant?.currency ?? values.currency });
        const { tag_id: _tagID, ...basePayload } = normalized;
        const created = await createMenuItem({ restaurant_id: restaurantID, ...basePayload, ...(canKitchenFields ? { tag_id: normalized.tag_id } : {}) });
        savedMenuItemId.current = created.id;
      }
      if (tagMounted.current) await onSaved();
    } catch (nextError) {
      setError(nextError);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal width="lg" open onClose={close} title={t(isEdit ? 'catalogMenu.workspace.editMenuPosition' : 'catalogMenu.workspace.addToMenu')} closeLabel={t('catalog.shared.cancel')}>
      <form className="ui-form-section" onSubmit={(event) => void submit(event)}>
        <fieldset className="contents" disabled={!canManage}>
        {!isEdit && !catalogItem ? <Field label={t('menu.items.fields.catalogItem')}><EntityLookup id="menu-item-catalog" value={availableCatalogItems.find((value) => value.id === catalogItemID) ?? null} items={availableCatalogItems} getKey={(value) => value.id} getTextValue={(value) => value.name} onChange={(value) => selectCatalogItem(value?.id ?? '')} clearable clearLabel={t('entityLookup.clear')} placeholder={t('menu.items.fields.selectCatalogItem')} inputLabel={t('menu.items.fields.catalogItem')} openLabel={t('entityLookup.open')} featuredLabel={t('entityLookup.featured')} resultsLabel={t('entityLookup.results')} loadingLabel={t('entityLookup.loading')} emptyLabel={t('entityLookup.empty')} disabled={saving} /></Field> : null}
        {!isEdit && !fixedRestaurantId ? <Field label={t('catalogMenu.workspace.restaurant')}><EntityLookup id="menu-item-restaurant" value={eligibleRestaurants.find((value) => value.id === restaurantID) ?? null} items={eligibleRestaurants} getKey={(value) => value.id} getTextValue={(value) => value.name} getSearchText={(value) => `${value.name} ${value.currency}`} renderItem={(value) => <><span className="block truncate font-medium">{value.name}</span><span className="block truncate text-pos-text-muted">{value.currency}</span></>} onChange={(value) => selectRestaurant(value?.id ?? '')} clearable clearLabel={t('entityLookup.clear')} placeholder={t('catalogMenu.workspace.selectRestaurant')} inputLabel={t('catalogMenu.workspace.restaurant')} openLabel={t('entityLookup.open')} featuredLabel={t('entityLookup.featured')} resultsLabel={t('entityLookup.results')} loadingLabel={t('entityLookup.loading')} emptyLabel={t('entityLookup.empty')} disabled={saving || eligibleRestaurants.length === 0} /></Field> : <p className="text-xs text-pos-text-muted">{restaurant?.name ?? item?.restaurant_id ?? selectedRestaurant?.name} · {item?.currency ?? selectedRestaurant?.currency}</p>}
        {!isEdit && eligibleRestaurants.length === 0 ? <p className="text-sm text-pos-text-muted">{t('catalogMenu.workspace.noEligibleRestaurants')}</p> : null}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('menu.items.fields.name')}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={inputClass()} disabled={saving} /></Field>
          <Field label={t('menu.items.fields.price')}><MoneyInput id={`menu-price-${item?.id ?? 'new'}`} valueMinor={values.price} currency={currencySettingsForCode(selectedRestaurant?.currency ?? item?.currency, currencies)} onChangeMinor={(price) => setValues({ ...values, price })} disabled={saving || !restaurantID} /></Field>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label={t('menu.items.fields.menuCategory')}>
            <EntityLookup
              id="menu-item-category"
              value={categories.find((category) => category.id === values.category_id) ?? null}
              items={categories.filter((category) => category.status !== 'archived')}
              getKey={(category) => category.id}
              getTextValue={(category) => category.name}
              onChange={(category) => setValues((current) => ({ ...current, category_id: category?.id ?? '' }))}
              onCreate={async (query) => {
                const name = query.trim();
                if (!name || !restaurantID) return null;
                const created = await createMenuCategory({ restaurant_id: restaurantID, name, sort_order: 0 });
                setCategories((current) => [...current, created]);
                return created;
              }}
              clearable
              clearLabel={t('entityLookup.clear')}
              disabled={saving || !restaurantID || categoriesLoading}
              loading={categoriesLoading}
              placeholder={t('catalogMenu.menuTree.noCategory')}
              inputLabel={t('menu.items.fields.menuCategory')}
              openLabel={t('entityLookup.open')}
              createLabel={t('menu.categories.actions.create')}
              featuredLabel={t('entityLookup.featured')}
              resultsLabel={t('entityLookup.results')}
              loadingLabel={t('entityLookup.loading')}
              emptyLabel={t('entityLookup.empty')}
            />
          </Field>
          {canKitchenFields ? <Field label={t('menu.items.fields.tag')}><EntityLookup id={`menu-item-tag-${item?.id ?? 'new'}`} describedBy={`menu-item-tag-${item?.id ?? 'new'}-hint`} value={availableTags.find((tag) => tag.id === values.tag_id) ?? null} items={activeTags} getKey={(tag) => tag.id} getTextValue={(tag) => tag.name} getSearchText={(tag) => `${tag.name} ${tag.code}`} renderItem={(tag) => <><span className="block truncate font-medium">{tag.name}</span><span className="block truncate font-mono text-pos-text-muted">{tag.code}</span></>} onChange={(tag) => setValues((current) => ({ ...current, tag_id: tag?.id ?? '' }))} onCreate={(query) => setTagDraft({ name: query.trim(), code: tagCodeFromName(query), status: 'published' })} onOpenDetails={(tag) => setTagDraft(tag)} placeholder={t('entityLookup.search')} inputLabel={t('menu.items.fields.tag')} openLabel={t('entityLookup.open')} createLabel={t('menu.items.fields.tagCreate')} detailsLabel={t('entityLookup.details')} clearLabel={t('entityLookup.clear')} featuredLabel={t('entityLookup.featured')} resultsLabel={t('entityLookup.results')} loadingLabel={t('entityLookup.loading')} emptyLabel={t('entityLookup.empty')} error={tagError || undefined} disabled={saving || tagSaving} clearable /><p id={`menu-item-tag-${item?.id ?? 'new'}-hint`} className="mt-1 text-xs text-pos-text-muted">{t('menu.items.fields.tagHint')}</p><TagModal tag={tagDraft} open={tagDraft !== null} saving={tagSaving} error={tagError || null} onClose={() => setTagDraft(null)} onSave={saveTag} /></Field> : null}
          <Field label={t('menu.items.fields.taxProfile')}><select id="menu-item-tax-profile" value={values.tax_profile_id} onChange={(event) => setValues({ ...values, tax_profile_id: event.target.value })} className={inputClass()} disabled={saving}><option value="">{t('catalogMenu.workspace.noTaxProfile')}</option>{activeTaxProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2"><Field label={t('menu.items.fields.runtimeStatus')}><RuntimeStatusSelect value={values.runtime_status} onChange={(runtime_status) => setValues({ ...values, runtime_status })} disabled={saving} /></Field>{isEdit ? <Field label={t('menu.items.fields.status')}><StatusSelect value={values.status} onChange={(status) => setValues({ ...values, status })} disabled={saving} /></Field> : null}</div>
        <AvailabilityEditor value={values.availability_json} onChange={(availability_json) => setValues({ ...values, availability_json })} disabled={saving} />
        </fieldset>
        {error ? <SafeErrorBanner error={error} /> : null}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={close} disabled={saving || tagSaving}>{t('catalog.shared.cancel')}</Button>{canManage ? <Button type="submit" variant="primary" disabled={saving || tagSaving || !restaurantID || !selectedCatalogItem || !values.name.trim()}>{t(isEdit ? 'catalog.shared.save' : 'catalogMenu.workspace.addToMenu')}</Button> : null}</div>
      </form>
    </Modal>
  );
}

function RuntimeStatusSelect({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const { t } = useI18n();
  return <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass()} disabled={disabled}><option value="available">{t('menu.items.runtimeStatuses.available')}</option><option value="unavailable">{t('menu.items.runtimeStatuses.unavailable')}</option><option value="hidden">{t('menu.items.runtimeStatuses.hidden')}</option></select>;
}

function formatMenuItemMoney(item: MenuItem, restaurant?: Restaurant, currencies: Currency[] = []) {
  return formatMoneyMinor(item.price, currencySettingsForCode(restaurant?.currency ?? item.currency, currencies));
}

function DialogBody(props: Parameters<typeof CatalogMenuDialog>[0]) {
  const { t } = useI18n();
  const dialog = props.dialog;
  if (dialog.kind === 'catalog-folder-create') {
    return <CatalogFolderForm initialValues={defaultCatalogFolderValues} folders={props.folders} loading={props.loading} submitLabelKey="catalog.folders.actions.create" onSubmit={props.onCreateFolder} />;
  }
  if (dialog.kind === 'catalog-folder-edit') {
    return <CatalogFolderForm initialValues={toCatalogFolderValues(dialog.folder)} folders={props.folders.filter((folder) => folder.id !== dialog.folder.id)} loading={props.loading} submitLabelKey="catalog.shared.save" onSubmit={(values) => props.onUpdateFolder(dialog.folder.id, values)} />;
  }
  if (dialog.kind === 'catalog-item-create') {
    return <><Tabs tabs={[{ id: 'card', label: t('catalogMenu.workspace.tabs.card') }, ...(props.canViewRecipes ? [{ id: 'recipes', label: t('catalogMenu.workspace.tabs.recipes'), disabled: true, title: t('catalogMenu.workspace.saveCardFirst') }] : []), { id: 'menu', label: t('catalogMenu.workspace.tabs.menuPositions'), disabled: true, title: t('catalogMenu.workspace.saveCardFirst') }]} activeId="card" onChange={() => undefined} /><CatalogItemForm items={props.items} canKitchenFields={props.canKitchenFields} canEditTicketFields={props.canEditTicketFields} mode="create" restaurantId={props.restaurantId} initialValues={defaultCatalogItemValues} folders={props.folders} tags={props.tags} measurementUnits={props.measurementUnits} analyticsCategories={props.analyticsCategories} loading={props.loading} submitLabelKey="catalog.items.actions.create" onCreateMeasurementUnit={props.onCreateMeasurementUnit} onCreateAnalyticsCategory={props.onCreateAnalyticsCategory} onCreateFolderInline={props.onCreateFolderInline} onSubmit={props.onCreateItem} /></>;
  }
  if (dialog.kind === 'catalog-item-edit') {
    return <CatalogItemForm items={props.items} canKitchenFields={props.canKitchenFields} canEditTicketFields={props.canEditTicketFields} mode="edit" editedId={dialog.item.id} restaurantId={props.restaurantId} initialValues={toCatalogItemValues(dialog.item)} folders={props.folders} tags={props.tags} measurementUnits={props.measurementUnits} analyticsCategories={props.analyticsCategories} loading={props.loading} submitLabelKey="catalog.shared.save" onCreateMeasurementUnit={props.onCreateMeasurementUnit} onCreateAnalyticsCategory={props.onCreateAnalyticsCategory} onCreateFolderInline={props.onCreateFolderInline} onSubmit={(values) => props.onUpdateItem(dialog.item.id, values)} />;
  }
  if (dialog.kind === 'catalog-tag-create') {
    return <CatalogTagForm initialValues={defaultCatalogTagValues} loading={props.loading} submitLabelKey="catalog.tags.actions.create" onSubmit={props.onCreateTag} />;
  }
  if (dialog.kind === 'catalog-tag-edit') {
    return <CatalogTagForm initialValues={toCatalogTagValues(dialog.tag)} loading={props.loading} submitLabelKey="catalog.shared.save" onSubmit={(values) => props.onUpdateTag(dialog.tag.id, values)} />;
  }
  if (dialog.kind === 'menu-category-create') {
    return <MenuCategoryForm initialValues={{ ...defaultMenuCategoryValues, restaurant_id: props.restaurantId }} loading={props.loading} submitLabelKey="menu.categories.actions.create" onSubmit={props.onCreateMenuCategory} />;
  }
  if (dialog.kind === 'menu-category-edit') {
    return <MenuCategoryForm initialValues={{ restaurant_id: dialog.category.restaurant_id, name: dialog.category.name, sort_order: dialog.category.sort_order }} loading={props.loading} submitLabelKey="catalog.shared.save" onSubmit={(values) => props.onUpdateMenuCategory(dialog.category.id, values)} />;
  }
  if (dialog.kind === 'menu-item-create') {
    const initial = {
      ...defaultMenuItemValues,
      catalog_item_id: dialog.catalogItem?.id ?? '',
      name: dialog.catalogItem?.name ?? '',
      currency: props.restaurantCurrency,
    };
    return <MenuItemForm canKitchenFields={props.canKitchenFields} initialValues={initial} items={props.items} categories={props.menuCategories} tags={props.tags} currencySettings={props.currencySettings} loading={props.loading} submitLabelKey="menu.items.actions.create" onCreateTag={props.onCreateTagInline} onSubmit={props.onCreateMenuItem} />;
  }
  return <MenuItemForm canKitchenFields={props.canKitchenFields} initialValues={toMenuItemValues(dialog.item)} items={props.items} categories={props.menuCategories} tags={props.tags} currencySettings={props.currencySettings} loading={props.loading} submitLabelKey="catalog.shared.save" onCreateTag={props.onCreateTagInline} onSubmit={(values) => props.onUpdateMenuItem(dialog.item.id, values)} />;
}

function CatalogFolderForm({ initialValues, folders, loading, submitLabelKey, onSubmit }: {
  initialValues: CatalogFolderFormValues;
  folders: CatalogFolder[];
  loading: boolean;
  submitLabelKey: string;
  onSubmit: (values: CatalogFolderFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const initialSnapshot = useRef(initialValues);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initialSnapshot.current), () => setValues(initialSnapshot.current));
  return (
    <BaseForm onSubmit={() => onSubmit({ ...values, name: values.name.trim() })}>
      <Field label={t('catalog.folders.fields.name')}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      <Field label={t('catalog.folders.fields.parent')}><select value={values.parent_id} onChange={(event) => setValues({ ...values, parent_id: event.target.value })} className={inputClass()} disabled={loading}><option value="">{t('catalog.folders.fields.root')}</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></Field>
      <Field label={t('catalog.folders.fields.sortOrder')}><input type="number" value={values.sort_order} onChange={(event) => setValues({ ...values, sort_order: Number(event.target.value) || 0 })} className={inputClass()} disabled={loading} /></Field>
      <Field label={t('catalog.folders.fields.status')}><StatusSelect value={values.status} onChange={(status) => setValues({ ...values, status })} disabled={loading} /></Field>
      <SubmitButton disabled={loading || !values.name.trim()}>{t(submitLabelKey)}</SubmitButton>
    </BaseForm>
  );
}

function CatalogItemForm({ items, editedId, canKitchenFields, canEditTicketFields, mode, restaurantId, initialValues, folders, tags, measurementUnits, analyticsCategories, loading, submitLabelKey, onCreateMeasurementUnit, onCreateAnalyticsCategory, onCreateFolderInline, onSubmit }: {
  items: CatalogItem[];
  editedId?: string;
  mode: 'create' | 'edit';
  canKitchenFields: boolean;
  canEditTicketFields: boolean;
  restaurantId: string;
  initialValues: CatalogItemFormValues;
  folders: CatalogFolder[];
  tags: CatalogTag[];
  measurementUnits: MeasurementUnit[];
  analyticsCategories: AnalyticsCategory[];
  loading: boolean;
  submitLabelKey: string;
  onCreateMeasurementUnit: (code: string) => Promise<MeasurementUnit>;
  onCreateAnalyticsCategory: (values: AnalyticsCategoryDraft) => Promise<AnalyticsCategory>;
  onCreateFolderInline: (name: string) => Promise<CatalogFolder>;
  onSubmit: (values: CatalogItemFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const duplicates = isIngredient(values) ? findDuplicateIngredients(values.name, items, editedId) : [];
  const initialSnapshot = useRef(initialValues);
  useEffect(() => {
    const previous = initialSnapshot.current.preparation_tag_id;
    initialSnapshot.current = { ...initialSnapshot.current, preparation_tag_id: initialValues.preparation_tag_id };
    setValues(current => current.preparation_tag_id === previous ? { ...current, preparation_tag_id: initialValues.preparation_tag_id } : current);
  }, [initialValues.preparation_tag_id]);
  const comparable = (draft: CatalogItemFormValues) => ({ ...buildUpdateCatalogItemPayload({ ...draft, sku: mode === 'create' ? '' : draft.sku }, canEditTicketFields, canKitchenFields), ...(canKitchenFields ? { preparation_tag_id: draft.preparation_tag_id } : {}) });
  useDraftGuard(JSON.stringify(comparable(values)) !== JSON.stringify(comparable(initialSnapshot.current)), () => setValues(initialSnapshot.current));
  useEffect(() => {
    if (!canEditTicketFields) setValues(current => ({ ...current, qr_confirmation_enabled: initialSnapshot.current.qr_confirmation_enabled, validity_mode: initialSnapshot.current.validity_mode, validity_expires_at: initialSnapshot.current.validity_expires_at }));
  }, [canEditTicketFields]);
  useEffect(() => { if (!canKitchenFields) setValues(current => ({ ...current, preparation_tag_id: initialSnapshot.current.preparation_tag_id, base_unit_weight_grams: initialSnapshot.current.base_unit_weight_grams })); }, [canKitchenFields]);
  const [customUnitCode, setCustomUnitCode] = useState('');
  const [customUnitError, setCustomUnitError] = useState('');
  const [customUnitSaving, setCustomUnitSaving] = useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState<AnalyticsCategoryDraft | 'new' | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState<unknown>(null);
  const [skuGenerating, setSkuGenerating] = useState(false);
  const [skuGenerationError, setSkuGenerationError] = useState(false);
  const skuGeneration = useRef(0);

  // Артикул создаваемой позиции выдается нумератором автоматически и не
  // вводится вручную: ручной ввод исключен по решению POS-162, регенерация
  // доступна только до сохранения. У service-позиций нет сконфигурированного
  // target_type — для них поле остается пустым, пока нумератор не расширят.
  const generateSku = async (kind: CatalogKind) => {
    const own = ++skuGeneration.current;
    const targetType = numeratorTargetTypeForCatalogKind(kind);
    if (!targetType) { setSkuGenerating(false); return; }
    setSkuGenerating(true);
    setSkuGenerationError(false);
    try {
      const code = await issueNumerator(targetType, restaurantId);
      if (own === skuGeneration.current) setValues((current) => ({ ...current, sku: code }));
    } catch {
      if (own === skuGeneration.current) setSkuGenerationError(true);
    } finally {
      if (own === skuGeneration.current) setSkuGenerating(false);
    }
  };

  useEffect(() => {
    if (mode === 'create') void generateSku(initialValues.kind);
    return () => { skuGeneration.current++; };
    // Повторная генерация нужна только при явном переключении вида (changeKind)
    // или запросе оператора (кнопка "обновить") — не при каждом рендере формы.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const unitOptions = measurementUnits.length > 0 ? measurementUnits : [{ code: values.base_unit || 'pcs', active: true, is_system: true, version: 1, created_at: '', updated_at: '' }];
  const activeTags = tags.filter((tag) => tag.status !== 'archived');
  const categoryOptions = analyticsCategories.filter((category) => category.status !== 'archived');
  const baseUnitWeightValid = isBaseUnitWeightGramsInputValid(values.base_unit_weight_grams);

  const changeKind = (kind: CatalogKind) => {
    setValues({
      ...values,
      kind,
      preparation_tag_id: kind === 'dish' ? values.preparation_tag_id : '',
      ...defaultStockProfileForKind(kind, values.base_unit),
    });
    if (mode === 'create') void generateSku(kind);
  };

  const changeBaseUnit = (code: string) => {
    setValues({
      ...values,
      base_unit: code,
      base_unit_weight_grams: suggestedBaseUnitWeightGrams(code),
      ...defaultStockProfileForKind(values.kind, code),
    });
  };

  const createCustomUnitWithCode = async (rawCode: string) => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return false;
    setCustomUnitSaving(true);
    setCustomUnitError('');
    try {
      const created = await onCreateMeasurementUnit(code);
      setValues((current) => ({
        ...current,
        base_unit: created.code,
        base_unit_weight_grams: suggestedBaseUnitWeightGrams(created.code),
        ...defaultStockProfileForKind(current.kind, created.code),
      }));
      setCustomUnitCode('');
      return true;
    } catch {
      setCustomUnitError(t('catalog.items.fields.baseUnitCreateFailed'));
      return false;
    } finally {
      setCustomUnitSaving(false);
    }
  };

  const createCategory = async (draft: AnalyticsCategoryDraft) => {
    setCategorySaving(true);
    setCategoryError(null);
    try {
      const created = await onCreateAnalyticsCategory(draft);
      setValues((current) => ({ ...current, accounting_category: created.code }));
      setCategoryDraft(null);
    } catch (nextError) {
      setCategoryError(nextError);
    } finally {
      setCategorySaving(false);
    }
  };

  return (
    <BaseForm onSubmit={() => onSubmit({
      ...values,
      name: values.name.trim(),
      sku: values.sku.trim(),
      base_unit: values.base_unit.trim(),
      base_unit_weight_grams: normalizeBaseUnitWeightGramsInput(values.base_unit_weight_grams),
    })}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('catalog.items.fields.name')}>
          <input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} aria-describedby={duplicates.length ? 'ingredient-name-warning' : undefined} className={inputClass()} disabled={loading} />
          <IngredientNameWarning id="ingredient-name-warning" items={duplicates} />
        </Field>
        <Field label={t('catalog.items.fields.sku')}>
          {mode === 'create' && values.kind !== 'service' ? (
            <>
              <div className="flex items-center gap-2">
                <input value={skuGenerating ? '' : values.sku} placeholder={skuGenerating ? t('catalog.items.fields.skuGenerating') : ''} readOnly className={`${inputClass()} font-mono`} disabled={loading} />
                <IconButton icon={RefreshCw} label={t('catalog.items.fields.skuRegenerate')} disabled={loading || skuGenerating} onClick={() => void generateSku(values.kind)} />
              </div>
              <span className={`mt-1.5 block text-xs ${skuGenerationError ? 'text-pos-danger' : 'text-pos-text-muted'}`}>
                {t(skuGenerationError ? 'catalog.items.fields.skuGenerationError' : 'catalog.items.fields.skuGeneratedHint')}
              </span>
            </>
          ) : mode === 'create' ? (
            // service-позиции не имеют сконфигурированного numerator target_type
            // (POS-162): SKU остается ручным полем, как и раньше.
            <input value={values.sku} onChange={(event) => setValues({ ...values, sku: event.target.value })} className={inputClass()} disabled={loading} />
          ) : (
            <input value={values.sku} readOnly className={`${inputClass()} font-mono`} disabled={loading} />
          )}
        </Field>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('catalog.items.fields.kind')}><select value={values.kind} onChange={(event) => changeKind(event.target.value as CatalogKind)} className={inputClass()} disabled={loading}>{catalogKinds.map((kind) => <option key={kind} value={kind}>{t(`catalog.kinds.${kind}`)}</option>)}</select></Field>
        {canKitchenFields && values.kind === 'dish' ? (
          <Field label={t('catalog.items.fields.preparationTag')}>
            <select
              aria-describedby="catalog-item-preparation-tag-hint"
              value={values.preparation_tag_id}
              onChange={(event) => setValues({ ...values, preparation_tag_id: event.target.value })}
              className={inputClass()}
              disabled={loading || activeTags.length === 0}
            >
              <option value="">{t('catalog.items.fields.preparationTagEmpty')}</option>
              {activeTags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
            <p id="catalog-item-preparation-tag-hint" className="mt-1 text-xs text-pos-text-muted">{t('catalog.items.fields.preparationTagHint')}</p>
          </Field>
        ) : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('catalog.items.fields.baseUnit')}>
          <InlineCreateInput
            id="catalog-item-base-unit"
            value={customUnitCode || values.base_unit}
            options={unitOptions.map((unit) => ({ value: unit.code, label: measurementUnitLabel(unit, t) }))}
            addLabel={t('catalog.items.fields.baseUnitCreate')}
            placeholder={t('catalog.items.fields.baseUnitCustomPlaceholder')}
            disabled={loading}
            saving={customUnitSaving}
            error={customUnitError}
            onChange={(code) => {
              setCustomUnitCode(code);
              changeBaseUnit(code);
            }}
            onAdd={() => setUnitDialogOpen(true)}
          />
          <MeasurementUnitModal open={unitDialogOpen} saving={customUnitSaving} error={customUnitError ? new Error(customUnitError) : null} initialCode={customUnitCode || values.base_unit} onClose={() => setUnitDialogOpen(false)} onSave={async (code) => { if (await createCustomUnitWithCode(code)) setUnitDialogOpen(false); }} />
        </Field>
        {canKitchenFields ? <Field label={t('catalog.items.fields.baseUnitWeightGrams')}>
          <input
            id="catalog-item-base-unit-weight-grams"
            inputMode="decimal"
            value={values.base_unit_weight_grams}
            onChange={(event) => setValues({ ...values, base_unit_weight_grams: event.target.value })}
            className={inputClass()}
            disabled={loading}
            aria-invalid={!baseUnitWeightValid}
            aria-describedby="catalog-item-base-unit-weight-grams-hint"
          />
          <span
            id="catalog-item-base-unit-weight-grams-hint"
            className={`mt-1.5 block text-xs ${baseUnitWeightValid ? 'text-pos-text-muted' : 'text-pos-danger'}`}
          >
            {t(baseUnitWeightValid ? 'catalog.items.fields.baseUnitWeightGramsHint' : 'catalog.items.fields.baseUnitWeightGramsInvalid')}
          </span>
        </Field> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('catalog.items.fields.folder')}>
          <EntityLookup
            id="catalog-item-folder"
            value={folders.find((folder) => folder.id === values.folder_id) ?? null}
            items={folders}
            getKey={(folder) => folder.id}
            getTextValue={(folder) => folder.name}
            onChange={(folder) => setValues({ ...values, folder_id: folder?.id ?? '' })}
            onCreate={async (query) => {
              const name = query.trim();
              if (!name) return null;
              return onCreateFolderInline(name);
            }}
            clearable
            clearLabel={t('entityLookup.clear')}
            disabled={loading}
            placeholder={t('catalog.shared.noFolder')}
            inputLabel={t('catalog.items.fields.folder')}
            openLabel={t('entityLookup.open')}
            createLabel={t('catalog.folders.actions.create')}
            featuredLabel={t('entityLookup.featured')}
            resultsLabel={t('entityLookup.results')}
            loadingLabel={t('entityLookup.loading')}
            emptyLabel={t('entityLookup.empty')}
          />
        </Field>
        <Field label={t('catalog.items.fields.accountingCategory')}>
          <InlineCreateInput
            id="catalog-accounting-category"
            value={values.accounting_category}
            options={categoryOptions.map((category) => ({ value: category.code, label: category.name }))}
            addLabel={t('catalog.items.fields.accountingCategoryCreate')}
            disabled={loading}
            onChange={(accounting_category) => setValues({ ...values, accounting_category })}
            onAdd={() => setCategoryDraft({ name: values.accounting_category.trim(), code: tagCodeFromName(values.accounting_category), status: 'published' })}
          />
          <AnalyticsCategoryModal category={categoryDraft} open={categoryDraft !== null} saving={categorySaving} error={categoryError} onClose={() => setCategoryDraft(null)} onSave={createCategory} />
        </Field>
      </div>
      {/* QR-подтверждение и параметры билета — в одной строке с галкой, без раздвигания модалки. */}
      {canEditTicketFields && values.kind === 'service' ? (
        <div className="flex flex-wrap items-center gap-3 rounded border border-pos-border bg-pos-surface-raised p-3">
          <label className="flex items-center gap-2 text-sm text-pos-text-secondary">
            <input type="checkbox" checked={values.qr_confirmation_enabled} onChange={(event) => setValues({ ...values, qr_confirmation_enabled: event.target.checked, validity_mode: event.target.checked ? values.validity_mode : '', validity_expires_at: event.target.checked ? values.validity_expires_at : '' })} disabled={loading} />
            {t('catalog.items.fields.qrConfirmationEnabled')}
          </label>
          {values.qr_confirmation_enabled ? (
            <>
              <select value={values.validity_mode} onChange={(event) => setValues({ ...values, validity_mode: event.target.value as typeof values.validity_mode })} className="h-7 max-[800px]:h-9 rounded border border-pos-border bg-pos-surface px-3 text-sm outline-none transition-colors focus:border-pos-accent disabled:opacity-60" disabled={loading} aria-label={t('catalog.items.fields.validityMode')}>
                <option value="">{t('catalog.items.fields.validityMode')}</option>
                <option value="cash_session">{t('catalog.items.fields.validityModes.cash_session')}</option>
                <option value="business_date">{t('catalog.items.fields.validityModes.business_date')}</option>
                <option value="absolute_date">{t('catalog.items.fields.validityModes.absolute_date')}</option>
              </select>
              {values.validity_mode === 'absolute_date' ? (
                <input type="datetime-local" value={values.validity_expires_at} onChange={(event) => setValues({ ...values, validity_expires_at: event.target.value })} className="h-7 max-[800px]:h-9 rounded border border-pos-border bg-pos-surface px-3 text-sm outline-none transition-colors focus:border-pos-accent disabled:opacity-60" disabled={loading} aria-label={t('catalog.items.fields.validityExpiresAt')} />
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
      <SubmitButton disabled={loading || !values.name.trim() || !values.sku.trim() || !values.base_unit.trim() || (canKitchenFields && !baseUnitWeightValid) || (canEditTicketFields && values.qr_confirmation_enabled && !values.validity_mode) || (canEditTicketFields && values.qr_confirmation_enabled && values.validity_mode === 'absolute_date' && !values.validity_expires_at)}>{t(submitLabelKey)}</SubmitButton>
    </BaseForm>
  );
}

function CatalogTagForm({ initialValues, loading, submitLabelKey, onSubmit }: {
  initialValues: CatalogTagFormValues;
  loading: boolean;
  submitLabelKey: string;
  onSubmit: (values: CatalogTagFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const initialSnapshot = useRef(initialValues);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initialSnapshot.current), () => setValues(initialSnapshot.current));
  return (
    <BaseForm onSubmit={() => onSubmit({ ...values, name: values.name.trim(), code: values.code.trim() })}>
      <Field label={t('catalog.tags.fields.name')}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      <Field label={t('catalog.tags.fields.code')}><input value={values.code} onChange={(event) => setValues({ ...values, code: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      <Field label={t('catalog.tags.fields.status')}><StatusSelect value={values.status} onChange={(status) => setValues({ ...values, status })} disabled={loading} /></Field>
      <SubmitButton disabled={loading || !values.name.trim() || !values.code.trim()}>{t(submitLabelKey)}</SubmitButton>
    </BaseForm>
  );
}

function MenuCategoryForm({ initialValues, loading, submitLabelKey, onSubmit }: {
  initialValues: MenuCategoryFormValues;
  loading: boolean;
  submitLabelKey: string;
  onSubmit: (values: MenuCategoryFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const initialSnapshot = useRef(initialValues);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initialSnapshot.current), () => setValues(initialSnapshot.current));
  return (
    <BaseForm onSubmit={() => onSubmit({ ...values, name: values.name.trim() })}>
      <Field label={t('menu.categories.fields.name')}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      <Field label={t('menu.categories.fields.sortOrder')}><input type="number" value={values.sort_order} onChange={(event) => setValues({ ...values, sort_order: Number(event.target.value) || 0 })} className={inputClass()} disabled={loading} /></Field>
      <SubmitButton disabled={loading || !values.name.trim()}>{t(submitLabelKey)}</SubmitButton>
    </BaseForm>
  );
}

function MenuItemForm({ canKitchenFields, initialValues, items, categories, tags, currencySettings, loading, submitLabelKey, onCreateTag, onSubmit }: {
  canKitchenFields: boolean;
  initialValues: MenuItemFormValues;
  items: CatalogItem[];
  categories: Category[];
  tags: CatalogTag[];
  currencySettings: CurrencySettings;
  loading: boolean;
  submitLabelKey: string;
  onCreateTag: (values: TagDraft) => Promise<CatalogTag>;
  onSubmit: (values: MenuItemFormValues) => Promise<void>;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState(initialValues);
  const initialSnapshot = useRef(initialValues);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initialSnapshot.current), () => setValues(initialSnapshot.current));
  const [tagInput, setTagInput] = useState(() => tags.find((tag) => tag.id === initialValues.tag_id)?.name ?? '');
  const [tagSaving, setTagSaving] = useState(false);
  const [tagError, setTagError] = useState('');
  const [tagDraft, setTagDraft] = useState<TagDraft | 'new' | null>(null);
  const activeTags = tags.filter((tag) => tag.status !== 'archived');
  const createTag = async (draft: TagDraft) => {
    setTagSaving(true);
    setTagError('');
    try {
      const created = await onCreateTag(draft);
      setValues((current) => ({ ...current, tag_id: created.id }));
      setTagInput(created.name);
      setTagDraft(null);
    } catch {
      setTagError(t('menu.items.fields.tagCreateFailed'));
    } finally {
      setTagSaving(false);
    }
  };
  return (
    <BaseForm onSubmit={() => onSubmit(normalizeMenuItemValues(values))}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('menu.items.fields.catalogItem')}><select value={values.catalog_item_id} onChange={(event) => setValues({ ...values, catalog_item_id: event.target.value })} className={inputClass()} disabled={loading}><option value="">{t('menu.items.fields.selectCatalogItem')}</option>{items.filter((item) => item.status !== 'archived').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label={t('menu.items.fields.name')}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label={t('menu.items.fields.category')}><select value={values.category_id} onChange={(event) => setValues({ ...values, category_id: event.target.value })} className={inputClass()} disabled={loading}><option value="">{t('catalogMenu.menuTree.noCategory')}</option>{categories.filter((category) => category.status !== 'archived').map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
        {canKitchenFields ? <Field label={t('menu.items.fields.tag')}>
          <InlineCreateInput
            id="menu-item-tag"
            describedBy="menu-item-tag-hint"
            value={tagInput}
            options={activeTags.map((tag) => ({ value: tag.name, label: tag.code }))}
            addLabel={t('menu.items.fields.tagCreate')}
            disabled={loading}
            saving={tagSaving}
            error={tagError}
            onChange={(name) => {
              setTagInput(name);
              setValues({ ...values, tag_id: activeTags.find((tag) => tag.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase())?.id ?? '' });
            }}
            onAdd={() => setTagDraft({ name: tagInput.trim(), code: tagCodeFromName(tagInput), status: 'published' })}
          />
          <p id="menu-item-tag-hint" className="mt-1 text-xs text-pos-text-muted">{t('menu.items.fields.tagHint')}</p>
          <TagModal tag={tagDraft} open={tagDraft !== null} saving={tagSaving} error={tagError || null} onClose={() => setTagDraft(null)} onSave={createTag} />
        </Field> : null}
        <Field label={t('menu.items.fields.taxProfile')}><input value={values.tax_profile_id} onChange={(event) => setValues({ ...values, tax_profile_id: event.target.value })} className={inputClass()} disabled={loading} /></Field>
      </div>
      {/* Валюта позиции меню не редактируется — её определяет ресторан (restaurantCurrency),
          значение течёт из initialValues, поле в форме не показываем. */}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('menu.items.fields.price')}><MoneyInput id="menu-item-price" valueMinor={values.price} currency={currencySettings} onChangeMinor={(price) => setValues({ ...values, price })} disabled={loading} /></Field>
        <Field label={t('menu.items.fields.runtimeStatus')}><select value={values.runtime_status} onChange={(event) => setValues({ ...values, runtime_status: event.target.value })} className={inputClass()} disabled={loading}>
          <option value="available">{t('menu.items.runtimeStatuses.available')}</option>
          <option value="unavailable">{t('menu.items.runtimeStatuses.unavailable')}</option>
          <option value="hidden">{t('menu.items.runtimeStatuses.hidden')}</option>
        </select></Field>
      </div>
      <AvailabilityEditor value={values.availability_json} onChange={(availability_json) => setValues({ ...values, availability_json })} disabled={loading} />
      <SubmitButton disabled={loading || !values.catalog_item_id || !values.name.trim()}>{t(submitLabelKey)}</SubmitButton>
    </BaseForm>
  );
}

function StatusSelect({ value, onChange, disabled }: { value: LifecycleStatus; onChange: (status: LifecycleStatus) => void; disabled: boolean }) {
  const { t } = useI18n();
  return <select value={value} onChange={(event) => onChange(event.target.value as LifecycleStatus)} className={inputClass()} disabled={disabled}>{lifecycleStatuses.map((status) => <option key={status} value={status}>{t(`catalog.statuses.${status}`)}</option>)}</select>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-pos-text-secondary">{label}</span>{children}</label>;
}

function BaseForm({ children, onSubmit }: { children: ReactNode; onSubmit: () => Promise<void> }) {
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const pending = useRef(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || pending.current) return;
    pending.current = true;
    try { await onSubmit(); } finally { pending.current = false; }
  };
  return <form className="ui-form-section" onSubmit={(event) => void submit(event)}><fieldset className="contents" disabled={!canManage}>{children}</fieldset></form>;
}

function SubmitButton({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  const { identity } = useUserProfile();
  return identity?.organization_manage ? <Button type="submit" variant="primary" disabled={disabled}>{children}</Button> : null;
}

function MenuButton({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick?: () => void }) {
  return <button type="button" disabled={disabled} onClick={onClick} role="menuitem" className="ui-menu-item">{children}</button>;
}

function filterCatalogItems(items: CatalogItem[], search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return items;
  return items.filter((item) => `${item.name} ${item.sku} ${item.kind}`.toLowerCase().includes(query));
}

function bySortOrder<T extends { sort_order: number; id: string }>(a: T, b: T) {
  return a.sort_order - b.sort_order || a.id.localeCompare(b.id);
}

function createTagPayload(draft: TagDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}

function createAnalyticsCategoryPayload(draft: AnalyticsCategoryDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}

function tagCodeFromName(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return code || `tag-${Date.now()}`;
}

function menuState(event: MouseEvent, selection: NodeSelection): ContextMenuState {
  event.preventDefault();
  return { x: event.clientX, y: event.clientY, selection };
}

function measurementUnitLabel(unit: MeasurementUnit, t: (key: string) => string) {
  const key = `technical.measurementUnits.${unit.code}`;
  const translated = t(key);
  return translated === key ? unit.code : translated;
}

function inputClass() {
  return fieldControlClass();
}

function dialogTitle(dialog: DialogState, t: (key: string) => string) {
  if (dialog.kind === 'catalog-folder-create') return t('catalogMenu.dialogTitles.createFolder');
  if (dialog.kind === 'catalog-folder-edit') return t('catalogMenu.dialogTitles.editFolder');
  if (dialog.kind === 'catalog-item-create') return t('catalogMenu.dialogTitles.createItem');
  if (dialog.kind === 'catalog-item-edit') return t('catalogMenu.dialogTitles.editItem');
  if (dialog.kind === 'catalog-tag-create') return t('catalogMenu.dialogTitles.createTag');
  if (dialog.kind === 'catalog-tag-edit') return t('catalogMenu.dialogTitles.editTag');
  if (dialog.kind === 'menu-category-create') return t('catalogMenu.dialogTitles.createMenuCategory');
  if (dialog.kind === 'menu-category-edit') return t('catalogMenu.dialogTitles.editMenuCategory');
  if (dialog.kind === 'menu-item-create') return t('catalogMenu.dialogTitles.createMenuItem');
  return t('catalogMenu.dialogTitles.editMenuItem');
}
