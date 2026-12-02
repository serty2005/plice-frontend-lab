import { useMemo, useState, type ReactNode } from 'react';
import { Plus, Search, Utensils } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { PosButton, PosEmptyState, PosInlineStatusBadge, PosSearchInput, PosSelectableChip, PosSelectableTile } from '../../shared/ui';
import type { MenuFolder, MenuItem } from '../../types';

type FolderGroup = { id: string; name: string; items: MenuItem[] };
type CatalogProps = {
  items: MenuItem[];
  folders: MenuFolder[];
  hasOrder: boolean;
  tableModeEnabled: boolean;
  kitchenModeEnabled: boolean;
  canExpandOrder: boolean;
  canCreateOrder: boolean;
  currencySettings: CurrencySettings;
  header: ReactNode;
  tools: ReactNode;
  navigation: ReactNode;
  onCreateOrder: () => void;
  onOpenFloor: () => void;
  onItemClick: (item: MenuItem) => void;
};

const gridClass = 'grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(156px,1fr))] gap-3';

/** Фильтры витрины принадлежат каталогу и не сбрасываются при открытии корзины.
 * Выбор позиции передаётся прежнему owner-командному обработчику экрана. */
export function POSMenuCatalog(props: CatalogProps) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [hideStopListed, setHideStopListed] = useState(false);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const filteredItems = filterItems(props.items, searchQuery, hideStopListed);
  const folderGroups = useMemo(() => searchQuery ? [] : groupFolders(filteredItems, props.folders, t('menu.unassignedFolder')), [filteredItems, props.folders, searchQuery]);
  const activeFolder = folderGroups.find(folder => folder.id === activeFolderId) ?? folderGroups[0];
  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0">
      {props.header}
      <div className="border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 flex flex-wrap items-center gap-2 shrink-0">
        {props.tools}
        <PosSearchInput id="dish-search-input" value={searchQuery} onChange={setSearchQuery} placeholder={t('common.search')} clearLabel={t('common.clearSearch')} className="min-w-0 flex-1 basis-48" />
        <PosSelectableChip onClick={() => setHideStopListed(value => !value)} active={hideStopListed} className="shrink-0">{t('menu.notInStopList')}</PosSelectableChip>
      </div>
      {props.navigation}
      <CategoryTabs visible={props.hasOrder && !searchQuery && folderGroups.length > 0} groups={folderGroups} activeFolder={activeFolder} onSelect={setActiveFolderId} />
      <div className="flex-1 p-3 sm:p-4 overflow-y-auto pos-scrollarea-y pos-scrollbar-thin">
        <MenuGrid {...props} searching={Boolean(searchQuery)} filteredItems={filteredItems} groups={folderGroups} activeFolder={activeFolder} />
      </div>
    </div>
  );
}

function filterItems(items: MenuItem[], query: string, hideStopListed: boolean) {
  return items.filter(item => item.name.toLowerCase().includes(query.toLowerCase()) && (!hideStopListed || !item.stopListActive));
}

function itemBuckets(items: MenuItem[]) {
  const buckets = new Map<string, MenuItem[]>();
  for (const item of items) {
    const key = item.folderId || '';
    const bucket = buckets.get(key) ?? [];
    bucket.push(item);
    buckets.set(key, bucket);
  }
  return buckets;
}

function groupFolders(items: MenuItem[], folders: MenuFolder[], unassignedLabel: string): FolderGroup[] {
  const buckets = itemBuckets(items);
  const groups = folders
    .filter(folder => folder.active && buckets.has(folder.id))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map(folder => ({ id: folder.id, name: folder.name, items: buckets.get(folder.id) ?? [] }));
  const unassigned = buckets.get('');
  if (unassigned && unassigned.length > 0) groups.push({ id: '', name: unassignedLabel, items: unassigned });
  return groups;
}

function CategoryTabs({ visible, groups, activeFolder, onSelect }: { visible: boolean; groups: FolderGroup[]; activeFolder?: FolderGroup; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  if (!visible) return null;
  return (
    <div role="tablist" aria-label={t('menu.categories')} className="flex shrink-0 gap-2 overflow-x-auto border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 pos-scrollbar-thin">
      {groups.map(folder => (
        <button key={folder.id} id={`menu-folder-toggle-${folder.id}`} type="button" role="tab" aria-selected={activeFolder?.id === folder.id} aria-controls="menu-category-panel" onClick={() => onSelect(folder.id)} className={`min-h-12 shrink-0 rounded-pos-sm border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] ${activeFolder?.id === folder.id ? 'border-[var(--pos-action-primary)] bg-[var(--pos-primary-soft)] text-[var(--pos-text-primary)]' : 'border-[var(--pos-border)] text-[var(--pos-text-secondary)]'}`}>
          {folder.name}<span className="ml-2 tabular-nums text-[var(--pos-text-muted)]">{folder.items.length}</span>
        </button>
      ))}
    </div>
  );
}

function MenuGrid(props: CatalogProps & { searching: boolean; filteredItems: MenuItem[]; groups: FolderGroup[]; activeFolder?: FolderGroup }) {
  if (!props.hasOrder) return <NoSelectedOrder {...props} />;
  if (props.searching) return <FlatMenu {...props} />;
  if (props.groups.length === 0) return <EmptyMenu />;
  return (
    <div id="menu-category-panel" role="tabpanel" aria-labelledby={`menu-folder-toggle-${props.activeFolder?.id}`} className={gridClass}>
      {props.activeFolder?.items.map(item => <MenuTile key={item.id} item={item} {...props} />)}
    </div>
  );
}

function FlatMenu(props: CatalogProps & { filteredItems: MenuItem[] }) {
  if (props.filteredItems.length === 0) return <EmptyMenu />;
  return <div className={gridClass}>{props.filteredItems.map(item => <MenuTile key={item.id} item={item} {...props} />)}</div>;
}

function EmptyMenu() {
  const { t } = useI18n();
  return <PosEmptyState title={t('menu.noItemsTitle')} description={t('menu.noItemsDesc')} icon={<Search className="w-12 h-12" />} />;
}

function NoSelectedOrder(props: CatalogProps) {
  const { t } = useI18n();
  if (props.tableModeEnabled) return <PosEmptyState title={t('blocks.noOrderSelected')} description={t('blocks.noOrderSelectedDesc')} buttonLabel={t('blocks.toTables')} onAction={props.onOpenFloor} icon={<Utensils className="w-12 h-12" />} />;
  return (
    <div className="h-full min-h-[360px] flex flex-col items-center justify-center gap-5 text-center">
      <PosButton id="counter-start-order-plus-btn" variant="primary" size="critical" onClick={props.onCreateOrder} aria-label={t('menu.startCounterOrder')} disabled={!props.canCreateOrder} className="h-28 w-28 rounded-pos px-0 text-5xl">
        <Plus className="h-14 w-14" aria-hidden="true" />
      </PosButton>
      <div className="space-y-1">
        <div className="tabular-nums text-sm font-semibold   text-[var(--pos-text-primary)]">{t('menu.noSaleOrderTitle')}</div>
        <div className="font-sans text-xs text-[var(--pos-text-muted)]">{t('menu.noSaleOrderDesc')}</div>
      </div>
    </div>
  );
}

function MenuTile({ item, canExpandOrder, currencySettings, onItemClick, ...props }: CatalogProps & { item: MenuItem }) {
  const available = item.isAvailable && !item.stopListBlocked;
  return (
    <PosSelectableTile key={item.id} id={`menu-tile-${item.id}`} onClick={() => onItemClick(item)} disabled={!canExpandOrder} className={`min-h-[112px] p-3 text-left border rounded-pos flex flex-col justify-between cursor-pointer select-none relative group transition-colors text-[var(--pos-text-primary)] focus:ring-2 focus:ring-[var(--pos-focus-ring)] outline-none
          ${available
            ? 'bg-[var(--pos-surface)] border-[var(--pos-border)] hover:bg-[var(--pos-surface-raised)] hover:border-[var(--pos-border-strong)]'
            : 'bg-[var(--pos-surface-raised)] border-dashed border-[var(--pos-border)] opacity-40 cursor-not-allowed filter saturate-50'
          }`}>
      <span id={`menu-tile-title-${item.id}`} className="min-w-0 break-words text-[15px] font-semibold text-[var(--pos-text-secondary)] line-clamp-2 pr-1 select-none leading-snug">{item.name}</span>
      <div className="flex flex-wrap items-center justify-between gap-2 w-full mt-auto">
        <span className="text-[15px] font-semibold tabular-nums text-[var(--pos-text-primary)]">{formatMoneyMinor(item.price, currencySettings)}</span>
        <MenuBadges item={item} available={available} tableModeEnabled={props.tableModeEnabled} kitchenModeEnabled={props.kitchenModeEnabled} />
      </div>
    </PosSelectableTile>
  );
}

function MenuBadges({ item, available, tableModeEnabled, kitchenModeEnabled }: { item: MenuItem; available: boolean; tableModeEnabled: boolean; kitchenModeEnabled: boolean }) {
  const { t } = useI18n();
  const hasModifiers = tableModeEnabled && item.modifierGroups && item.modifierGroups.length > 0;
  return (
    <>
      {hasModifiers && available && <PosInlineStatusBadge variant="neutral" className="shrink-0">{t('menu.modifierShort')}</PosInlineStatusBadge>}
      {!available && <PosInlineStatusBadge variant="danger" className="shrink-0">{t(kitchenModeEnabled ? 'menu.stopListBlocked' : 'menu.itemUnavailable')}</PosInlineStatusBadge>}
      <StockQuantityBadge item={item} kitchenModeEnabled={kitchenModeEnabled} />
    </>
  );
}

function StockQuantityBadge({ item, kitchenModeEnabled }: { item: MenuItem; kitchenModeEnabled: boolean }) {
  const { t } = useI18n();
  if (!kitchenModeEnabled || !item.stopListActive || item.stopListBlocked || item.stopListAvailableQuantity === undefined) return null;
  return <PosInlineStatusBadge variant="warning" className="shrink-0">{t('menu.stopListQty')}: {item.stopListAvailableQuantity}</PosInlineStatusBadge>;
}
