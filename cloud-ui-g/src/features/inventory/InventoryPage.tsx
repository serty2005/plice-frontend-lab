import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';

import { listInventoryLedger, listInventoryProblems, listInventoryRecalculationJobs, listInventoryValuationStates, listWarehouses } from './';
import { listCatalogItems } from '../catalog';
import { listRestaurantSections } from '../topology';
import { CatalogItem } from '../catalog';
import { InventoryLedgerEntry, InventoryProblem, InventoryRecalculationJob, InventoryValuationState, Warehouse as WarehouseRecord } from './';
import { RestaurantSection } from '../topology';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import Badge from '../../shared/ui/Badge';
import DataTable, { Pagination, type DataTableColumn } from '../../shared/ui/DataTable';
import InventoryReadinessNotice from './InventoryReadinessNotice';
import InventoryDocumentsWorkspace from './documents/InventoryDocumentsWorkspace';
import InventoryBalancesView from './InventoryBalancesView';
import InventoryRecoveryView from './InventoryRecoveryView';
import EmptyState from '../../shared/ui/EmptyState';
import Button from '../../shared/ui/Button';
import type { CloudRouteId } from '../../app/routes';

type Tab = 'documents' | 'balances' | 'costing' | 'movements' | 'problems' | 'recovery';

const MOVEMENTS_PAGE_LIMIT = 50;

const buttonClass = 'inline-flex h-7 items-center justify-center gap-2 rounded border border-pos-border-strong px-3 text-sm font-medium text-pos-text-secondary transition-colors hover:bg-pos-surface-raised disabled:cursor-not-allowed disabled:opacity-45';

type Props = {
  restaurantId: string;
  onNavigate?: (routeId: CloudRouteId, section?: string, tab?: string) => void;
};

export default function InventoryPage({ restaurantId, onNavigate }: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile();
  const [tab, setTab] = useWorkspaceTab<Tab>('documents', ['documents', 'balances', 'costing', 'movements', 'problems', 'recovery']);
  const [warehouses, setWarehouses] = useState<WarehouseRecord[]>([]);
  const [sections, setSections] = useState<RestaurantSection[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [valuations, setValuations] = useState<InventoryValuationState[]>([]);
  const [jobs, setJobs] = useState<InventoryRecalculationJob[]>([]);
  const [problems, setProblems] = useState<InventoryProblem[]>([]);
  const [loading, setLoading] = useState(true);
  const [safeError, setSafeError] = useState('');
  const loadVersion = useRef(0);

  const failedJobs = useMemo(() => jobs.filter((job) => job.status === 'failed'), [jobs]);
  const canView = Boolean(identity?.organization_manage || identity?.inventory_view);
  const canCapture = Boolean(identity?.organization_manage || identity?.inventory_capture);
  const canRecipeView = Boolean(identity?.organization_manage || identity?.recipe_view);
  const canManageWarehouses = Boolean(identity?.organization_manage || identity?.inventory_warehouses_manage);

  // Вкладки документов и движений грузят собственные данные отдельно: общий
  // реестр не должен заново дергать costing/problems при их фильтрах.
  const reload = async () => {
    const version = ++loadVersion.current;
    if (!canView || !restaurantId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setSafeError('');
    try {
      const [nextWarehouses, nextSections, nextValuations, nextJobs, nextProblems, nextCatalogItems] = await Promise.all([
        listWarehouses(restaurantId),
        listRestaurantSections(restaurantId),
        tab === 'costing' ? listInventoryValuationStates(restaurantId) : Promise.resolve(valuations),
        listInventoryRecalculationJobs(restaurantId),
        tab === 'problems' ? listInventoryProblems(restaurantId) : Promise.resolve(problems),
        listCatalogItems(restaurantId).catch((): CatalogItem[] => []),
      ]);
      if (version !== loadVersion.current) return;
      setWarehouses(nextWarehouses.filter((warehouse) => warehouse.is_active));
      setSections(nextSections);
      setValuations(nextValuations);
      setJobs(nextJobs);
      setProblems(nextProblems);
      setCatalogItems(nextCatalogItems);
    } catch {
      if (version === loadVersion.current) setSafeError(t('inventory.loadError'));
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
    return () => { loadVersion.current += 1; };
  }, [restaurantId, canView, tab]);

  if (!canView) {
    return <Notice title={t('inventory.noPermission')} />;
  }

  if (!restaurantId) return <EmptyState title={t('reports.restaurantRequiredTitle')} description={t('reports.restaurantRequiredDescription')} />;

  return (
    <div className="min-w-0 space-y-4">
      <header className="ui-toolbar justify-between">
        <div>
          <h2 className="sr-only">{t('inventory.title')}</h2>

        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && canRecipeView ? <Button variant="ghost" onClick={() => onNavigate('recipes')}>{t('inventory.tabs.recipes')}</Button> : null}
          {onNavigate && canManageWarehouses ? <Button variant="ghost" onClick={() => onNavigate('restaurants', 'kitchen')}>{t('inventory.tabs.warehouses')}</Button> : null}
        {tab === 'costing' || tab === 'problems' ? (
          <button type="button" className={buttonClass} disabled={loading} onClick={() => void reload()}>
            <RefreshCw className="h-4 w-4" />{t('inventory.refresh')}
          </button>
        ) : null}
        </div>
      </header>

      {safeError ? <Notice title={safeError} danger /> : null}
      {!loading && canView ? <InventoryReadinessNotice sections={sections} /> : null}
      {failedJobs.length > 0 ? (
        <Notice title={t('inventory.failedJobs').replace('{count}', String(failedJobs.length))} danger />
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-pos-border">
        {(['documents', 'balances', 'costing', 'movements', 'problems', 'recovery'] as Tab[])
          .map((item) => (
          <button
            key={item}
            type="button"
            className={`border-b-2 px-3 py-2 text-sm font-medium ${tab === item ? 'border-pos-border-strong text-pos-text-primary' : 'border-transparent text-pos-text-muted hover:text-pos-text-primary'}`}
            onClick={() => setTab(item)}
          >
            {t(item === 'balances' || item === 'recovery' ? `ringInventory.${item}` : `inventory.tabs.${item}`)}
          </button>
        ))}
      </div>

      {loading && tab !== 'documents' && tab !== 'movements' ? <Notice title={t('inventory.loading')} /> : null}
      {tab === 'documents' ? (
        <InventoryDocumentsWorkspace
          restaurantId={restaurantId}
          permissions={{
            capture: canCapture,
            approve: Boolean(identity?.organization_manage || identity?.inventory_approve),
            post: Boolean(identity?.organization_manage || identity?.inventory_post),
            unpost: Boolean(identity?.organization_manage || identity?.inventory_unpost),
            delete: Boolean(identity?.organization_manage || identity?.inventory_delete),
          }}
        />
      ) : null}
      {!loading && tab === 'costing' ? <CostingView valuations={valuations} jobs={jobs} warehouses={warehouses} catalogItems={catalogItems} /> : null}
      {tab === 'balances' ? <InventoryBalancesView restaurantId={restaurantId} warehouses={warehouses} catalogItems={catalogItems} /> : null}
      {tab === 'recovery' ? <InventoryRecoveryView restaurantId={restaurantId} canRetry={Boolean(identity?.organization_manage || identity?.inventory_post)} canRebuild={Boolean(identity?.organization_manage)} /> : null}
      {tab === 'movements' ? <MovementsView restaurantId={restaurantId} warehouses={warehouses} catalogItems={catalogItems} /> : null}
      {!loading && tab === 'problems' ? <ProblemsView problems={problems} /> : null}

    </div>
  );
}

function Notice({ title, danger = false }: { title: string; danger?: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded border p-4 text-sm ${danger ? 'border-pos-danger bg-pos-danger-soft text-pos-danger' : 'border-pos-border bg-pos-surface text-pos-text-secondary'}`}>
      {danger ? <AlertTriangle className="h-4 w-4 shrink-0" /> : null}{title}
    </div>
  );
}

function CatalogItemName({ id, catalogItems }: { id: string; catalogItems: CatalogItem[] }) {
  const item = catalogItems.find((candidate) => candidate.id === id);
  return item ? <span title={id}>{item.name}</span> : <span className="font-mono text-xs">{id}</span>;
}

// Append-only read-модель поверх Cloud stock ledger: без мутаций, без ретраев
// финансовых пересчётов из request path (см. inventory/api/router.go:44-47).
function MovementsView({ restaurantId, warehouses, catalogItems }: { restaurantId: string; warehouses: WarehouseRecord[]; catalogItems: CatalogItem[] }) {
  const { t, locale } = useI18n();
  const [warehouseId, setWarehouseId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [offset, setOffset] = useState(0);
  const [entries, setEntries] = useState<InventoryLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setOffset(0);
  }, [restaurantId, warehouseId, dateFrom, dateTo]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    listInventoryLedger(restaurantId, {
      warehouseId,
      businessDateFrom: dateFrom,
      businessDateTo: dateTo,
      limit: MOVEMENTS_PAGE_LIMIT,
      offset,
    })
      .then((next) => { if (!cancelled) setEntries(next); })
      .catch(() => { if (!cancelled) setError(t('inventory.loadError')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [restaurantId, warehouseId, dateFrom, dateTo, offset, t]);

  const formatDateTime = (value: string) => new Intl.DateTimeFormat(({ ru: 'ru-RU', en: 'en-US', id: 'id-ID' }[locale]), {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));

  const hasActiveFilters = Boolean(warehouseId || dateFrom || dateTo);
  const resetFilters = () => { setWarehouseId(''); setDateFrom(''); setDateTo(''); };

  const columns: DataTableColumn<InventoryLedgerEntry>[] = [
    { key: 'occurred_at', header: t('inventory.documents.summary.occurredAt'), render: (entry) => formatDateTime(entry.occurred_at) },
    { key: 'warehouse', header: t('inventory.warehouse'), render: (entry) => warehouses.find((warehouse) => warehouse.id === entry.warehouse_id)?.name || entry.warehouse_id },
    { key: 'item', header: t('inventory.catalogItemId'), render: (entry) => <CatalogItemName id={entry.catalog_item_id} catalogItems={catalogItems} /> },
    { key: 'movement', header: t('inventory.documents.ledger.movement'), render: (entry) => <Badge tone={entry.movement_type === 'IN' ? 'success' : 'warning'}>{entry.movement_type}</Badge> },
    { key: 'quantity', header: t('inventory.quantity'), align: 'right', render: (entry) => <span className="font-mono tabular-nums">{entry.quantity} {entry.unit_code}</span> },
    { key: 'cost', header: t('inventory.documents.lines.cost'), align: 'right', render: (entry) => <span className="font-mono tabular-nums">{entry.costing_status === 'final' ? entry.total_cost_minor : <span title={t('inventory.costUnknownHint')}>{t('inventory.costUnknown')}</span>}</span> },
    { key: 'document', header: t('inventory.movements.columns.document'), render: (entry) => <span className="font-mono text-xs">{entry.stock_document_id}</span> },
    { key: 'source_event', header: t('inventory.sourceEvent'), render: (entry) => entry.source_event_type },
    { key: 'costing_status', header: t('inventory.costingStatus'), render: (entry) => <StatusBadge value={entry.costing_status} /> },
  ];

  return (
    <section className="space-y-3">
      {error ? <Notice title={error} danger /> : null}
      <div className="flex flex-wrap items-end gap-2 ui-section p-3">
        <select
          className="h-7 rounded border border-pos-border-strong px-3 text-sm text-pos-text-primary outline-none focus:border-pos-border-strong"
          value={warehouseId}
          aria-label={t('inventory.documents.filters.warehouse')}
          onChange={(event) => setWarehouseId(event.target.value)}
        >
          <option value="">{t('inventory.documents.filters.allWarehouses')}</option>
          {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}
        </select>
        <label className="flex flex-col text-xs text-pos-text-muted">
          {t('inventory.movements.filters.dateFrom')}
          <input type="date" className="h-7 rounded border border-pos-border-strong px-3 text-sm text-pos-text-primary outline-none focus:border-pos-border-strong" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </label>
        <label className="flex flex-col text-xs text-pos-text-muted">
          {t('inventory.movements.filters.dateTo')}
          <input type="date" className="h-7 rounded border border-pos-border-strong px-3 text-sm text-pos-text-primary outline-none focus:border-pos-border-strong" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </label>
        {hasActiveFilters ? (
          <button type="button" className={buttonClass} onClick={resetFilters}>{t('inventory.documents.filters.reset')}</button>
        ) : null}
      </div>
      {loading ? <Notice title={t('inventory.loading')} /> : (
        <>
          <DataTable
            columns={columns}
            rows={entries}
            rowKey={(entry) => entry.id}
            emptyLabel={hasActiveFilters ? t('inventory.movements.emptyDescription') : t('inventory.movements.emptyTitle')}
          />
          <Pagination
            offset={offset}
            limit={MOVEMENTS_PAGE_LIMIT}
            rowCount={entries.length}
            previousLabel={t('inventory.documents.pagination.previous')}
            nextLabel={t('inventory.documents.pagination.next')}
            rangeLabel={(from, to) => t('inventory.documents.pagination.range')
              .replace('{from}', String(to > from ? from + 1 : 0))
              .replace('{to}', String(to))}
            onPrev={() => setOffset((current) => Math.max(0, current - MOVEMENTS_PAGE_LIMIT))}
            onNext={() => setOffset((current) => current + MOVEMENTS_PAGE_LIMIT)}
            disabled={loading}
          />
        </>
      )}
    </section>
  );
}

function CostingView({ valuations, jobs, warehouses, catalogItems }: { valuations: InventoryValuationState[]; jobs: InventoryRecalculationJob[]; warehouses: WarehouseRecord[]; catalogItems: CatalogItem[] }) {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <section className="overflow-x-auto rounded border border-pos-border bg-pos-surface">
        <table className="ui-table w-full min-w-[760px] text-left">
          <thead className="bg-pos-surface-raised text-xs text-pos-text-muted"><tr><th className="p-3">{t('inventory.warehouse')}</th><th className="p-3">{t('inventory.catalogItemId')}</th><th className="p-3">{t('inventory.balance')}</th><th className="p-3">{t('inventory.averageCost')}</th><th className="p-3">{t('inventory.costingStatus')}</th></tr></thead>
          <tbody className="divide-y divide-pos-border">{valuations.map((state) => <tr key={`${state.warehouse_id}|${state.catalog_item_id}|${state.unit_code}`}><td className="p-3">{warehouses.find((warehouse) => warehouse.id === state.warehouse_id)?.name || state.warehouse_id}</td><td className="p-3"><CatalogItemName id={state.catalog_item_id} catalogItems={catalogItems} /></td><td className="p-3 font-mono">{state.quantity_on_hand} {state.unit_code}</td><td className="p-3 font-mono">{state.cost_basis_complete ? state.average_unit_cost_minor : <span title={t('inventory.costUnknownHint')}>{t('inventory.costUnknown')}</span>}</td><td className="p-3"><StatusBadge value={state.is_frozen ? 'frozen' : state.cost_basis_complete ? 'final' : 'estimated'} /></td></tr>)}</tbody>
        </table>
      </section>
      <section className="ui-section">
        <h2 className="font-semibold text-pos-text-primary">{t('inventory.recalculationJobs')}</h2>
        <div className="mt-3 space-y-2">
          {jobs.length === 0 ? <p className="text-sm text-pos-text-muted">{t('inventory.emptyJobs')}</p> : jobs.map((job) => (
            <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-pos-border p-3 text-sm">
              <span><span className="font-medium text-pos-text-primary">{job.trigger_type}</span><span className="ml-2 font-mono text-xs text-pos-text-muted">{job.id}</span></span>
              <span className="flex items-center gap-2">{job.failure_code ? <span className="text-xs text-pos-danger">{job.failure_code}</span> : null}<StatusBadge value={job.status} /></span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ProblemsView показывает только безопасную bounded-проекцию отказов. Raw
// payload и internal error отсутствуют в API-контракте и не имеют UI fallback.
function ProblemsView({ problems }: { problems: InventoryProblem[] }) {
  const { t, locale } = useI18n();
  const formatDateTime = (value: string) => new Intl.DateTimeFormat(({ ru: 'ru-RU', en: 'en-US', id: 'id-ID' }[locale]), {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));

  return (
    <section className="overflow-hidden rounded border border-pos-border bg-pos-surface">
      <div className="flex items-start gap-3 border-b border-pos-border px-4 py-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-pos-danger" />
        <div>
          <h2 className="text-sm font-semibold text-pos-text-primary">{t('inventory.problems.title')}</h2>
          <p className="mt-0.5 text-xs text-pos-text-muted">{t('inventory.problems.description')}</p>
        </div>
      </div>
      {problems.length === 0 ? (
        <div className="p-8 text-center text-sm text-pos-text-muted">{t('inventory.problems.empty')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="ui-table w-full min-w-[860px] text-left">
            <thead className="bg-pos-surface-raised text-xs text-pos-text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">{t('inventory.problems.source')}</th>
                <th className="px-4 py-2 font-medium">{t('inventory.problems.event')}</th>
                <th className="px-4 py-2 font-medium">{t('inventory.problems.reason')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('inventory.problems.attempts')}</th>
                <th className="px-4 py-2 font-medium">{t('inventory.problems.failedAt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pos-border">
              {problems.map((problem) => (
                <tr key={`${problem.source}|${problem.id}`} className="align-top">
                  <td className="px-4 py-3">
                    <span className="font-medium text-pos-text-primary">{t(`inventory.problems.sources.${problem.source}`)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-pos-text-primary">{problem.event_type}</div>
                    <div className="mt-1 font-mono text-xs text-pos-text-muted">{problem.event_id}</div>
                    {problem.aggregate_id ? <div className="mt-1 font-mono text-xs text-pos-text-muted">{problem.aggregate_id}</div> : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-pos-text-primary">{t(problem.message_key)}</div>
                    <div className="mt-1 font-mono text-xs text-pos-danger">{problem.failure_code}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-pos-text-secondary">
                    {problem.max_attempts > 0 ? `${problem.attempts}/${problem.max_attempts}` : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-pos-text-secondary">{formatDateTime(problem.failed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function StatusBadge({ value }: { value: string }) {
  const { t } = useI18n();
  const key = `ringInventory.states.${value}`;
  const danger = ['failed', 'frozen', 'needs_recalculation'].includes(value);
  const success = ['posted', 'final', 'completed'].includes(value);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${danger ? 'bg-pos-danger-soft text-pos-danger' : success ? 'bg-pos-success-soft text-pos-success' : 'bg-pos-warning-soft text-pos-warning'}`}>{t(key) === key ? value : t(key)}</span>;
}
