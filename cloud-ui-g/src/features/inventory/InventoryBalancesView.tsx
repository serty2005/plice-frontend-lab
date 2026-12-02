import { useEffect, useState } from 'react';
import { listInventoryStockBalances, type InventoryStockBalance, type Warehouse } from './';
import type { CatalogItem } from '../catalog';
import { useI18n } from '../../shared/i18n/I18nProvider';
import DataTable from '../../shared/ui/DataTable';
import Badge from '../../shared/ui/Badge';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { fieldControlClass } from '../../shared/ui/Field';
import { formatIsoDateTime } from '../../shared/utils/format';

/** Количество берётся из текущей stock balance projection, независимо от valuation. */
export default function InventoryBalancesView({ restaurantId, warehouses, catalogItems }: { restaurantId: string; warehouses: Warehouse[]; catalogItems: CatalogItem[] }) {
  const { t, locale } = useI18n();
  const [balances, setBalances] = useState<InventoryStockBalance[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    void listInventoryStockBalances(restaurantId).then(next => { if (!cancelled) setBalances(next); })
      .catch(cause => { if (!cancelled) setError(cause); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [restaurantId]);
  const itemName = (id: string) => catalogItems.find(item => item.id === id)?.name ?? id;
  const status = (value: string) => {
    const key = `ringInventory.states.${value}`;
    return t(key) === key ? value : t(key);
  };
  const rows = balances.filter(item => (!warehouseId || item.warehouse_id === warehouseId) && itemName(item.catalog_item_id).toLowerCase().includes(query.toLowerCase()));
  return <section className="space-y-3">
    <div className="ui-toolbar flex flex-wrap gap-2"><input className={`${fieldControlClass()} max-w-sm`} aria-label={t('inventory.recipes.search')} placeholder={t('inventory.recipes.search')} value={query} onChange={event => setQuery(event.target.value)} /><select className={`${fieldControlClass()} max-w-xs`} aria-label={t('inventory.documents.filters.warehouse')} value={warehouseId} onChange={event => setWarehouseId(event.target.value)}><option value="">{t('inventory.documents.filters.allWarehouses')}</option>{warehouses.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
    {error ? <SafeErrorBanner error={error} /> : null}
    {loading ? <LoadingSkeleton cards={3} /> : <DataTable rows={rows} rowKey={item => `${item.warehouse_id}:${item.catalog_item_id}`} emptyLabel={t('ringInventory.balancesEmpty')} columns={[
      { key: 'item', header: t('ringOperations.stopList.item'), render: item => itemName(item.catalog_item_id) },
      { key: 'warehouse', header: t('inventory.warehouse'), render: item => warehouses.find(warehouse => warehouse.id === item.warehouse_id)?.name ?? item.warehouse_id },
      { key: 'quantity', header: t('inventory.quantity'), align: 'right', render: item => <span className="tabular-nums">{item.quantity_on_hand} {item.unit_code}</span> },
      { key: 'date', header: t('reports.table.businessDate'), render: item => item.business_date_to || '—' },
      { key: 'movement', header: t('ringInventory.lastMovement'), render: item => item.last_movement_at ? formatIsoDateTime(item.last_movement_at, locale) : '—' },
      { key: 'state', header: t('inventory.costingStatus'), render: item => <Badge tone={item.needs_recalculation ? 'warning' : 'neutral'}>{item.needs_recalculation ? status('needs_recalculation') : status(item.costing_status)}</Badge> },
    ]} />}
  </section>;
}
