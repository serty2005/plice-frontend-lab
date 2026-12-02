import { Plus, RefreshCw } from 'lucide-react';

import { InventoryCalculationState } from '..';
import { RecipeFeedItem, RecipeVersion } from '../../recipe';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import Badge from '../../../shared/ui/Badge';
import Button from '../../../shared/ui/Button';
import DataTable, { type DataTableColumn } from '../../../shared/ui/DataTable';
import EmptyState from '../../../shared/ui/EmptyState';
import LoadingSkeleton from '../../../shared/ui/LoadingSkeleton';
import StatusBadge from '../../../shared/ui/StatusBadge';

const inputClass = 'h-7 w-full rounded border border-pos-border-strong bg-pos-surface px-3 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft';

const versionTone: Record<string, 'neutral' | 'accent' | 'success' | 'warning'> = {
  draft: 'neutral',
  review_pending: 'warning',
  active: 'success',
  archived: 'neutral',
};

// calculationTone: неуспешный пересчет читается и без цвета — тон только
// усиливает подпись статуса.
const calculationTone: Record<string, 'neutral' | 'accent' | 'success' | 'warning' | 'danger'> = {
  consistent: 'success',
  queued: 'warning',
  recalculating: 'accent',
  failed: 'danger',
};

type RecipesFeedProps = {
  feed: RecipeFeedItem[];
  calculation: InventoryCalculationState | null;
  loading: boolean;
  busy: boolean;
  canEdit: boolean;
  canRebuild: boolean;
  stateFilter: string;
  query: string;
  onStateFilter: (value: string) => void;
  onQuery: (value: string) => void;
  onOpenVersion: (versionId: string) => void;
  onCreateDraft: (item: RecipeFeedItem) => void;
  onRebuild: () => void;
};

// RecipesFeed — owner-centric список: одна строка на блюдо или полуфабрикат,
// вместе показываются применимая сейчас версия и рабочая. Архивные версии
// строки не размножают и доступны в истории редактора.
export default function RecipesFeed({
  feed,
  calculation,
  loading,
  busy,
  canEdit,
  canRebuild,
  stateFilter,
  query,
  onStateFilter,
  onQuery,
  onOpenVersion,
  onCreateDraft,
  onRebuild,
}: RecipesFeedProps) {
  const { t } = useI18n();

  const openRecipe = (row: RecipeFeedItem) => {
    if (busy) return;
    const versionId = row.working_version?.id || row.current_version?.id;
    if (versionId) onOpenVersion(versionId);
    else if (canEdit) onCreateDraft(row);
  };

  const columns: DataTableColumn<RecipeFeedItem>[] = [
    {
      key: 'owner',
      header: t('inventory.recipes.owner'),
      render: (row) => (
        <div className="min-w-0">
          {row.working_version || row.current_version || canEdit
            ? <button type="button" className="ui-link truncate text-left font-semibold aria-disabled:opacity-50" aria-disabled={busy} onClick={() => openRecipe(row)}>{row.owner.name}</button>
            : <div className="truncate font-semibold text-pos-text-primary">{row.owner.name}</div>}
          <div className="mt-0.5 truncate text-xs text-pos-text-secondary">{row.owner.sku || row.owner.id}</div>
        </div>
      ),
    },
    {
      key: 'kind',
      header: t('inventory.recipes.kind'),
      render: (row) => <Badge tone="neutral">{t(`inventory.recipes.kinds.${row.owner.kind}`)}</Badge>,
    },
    {
      key: 'current',
      header: t('inventory.recipes.current'),
      render: (row) => (row.current_version
        ? <VersionCell version={row.current_version} />
        : <span className="text-xs text-pos-text-muted">{t('inventory.recipes.noCurrent')}</span>),
    },
    {
      key: 'working',
      header: t('inventory.recipes.working'),
      render: (row) => (row.working_version
        ? <VersionCell version={row.working_version} />
        : <span className="text-xs text-pos-text-muted">{t('inventory.recipes.noWorking')}</span>),
    },
    {
      key: 'yield',
      header: t('inventory.recipes.yield'),
      align: 'right',
      render: (row) => {
        const version = row.working_version ?? row.current_version;
        return (
          <span className="[font-variant-numeric:tabular-nums] text-sm text-pos-text-primary">
            {version ? `${version.yield_quantity} ${version.yield_unit}` : '—'}
          </span>
        );
      },
    },
    {
      key: 'updated',
      header: t('inventory.recipes.updated'),
      render: (row) => (
        <span className="text-xs text-pos-text-secondary">{row.latest_updated_at ? row.latest_updated_at.slice(0, 10) : '—'}</span>
      ),
    },
    {
      key: 'versions',
      header: t('inventory.recipes.versions'),
      align: 'right',
      render: (row) => <span className="[font-variant-numeric:tabular-nums] text-sm text-pos-text-secondary">{row.version_count}</span>,
    },
    {
      key: 'action',
      header: t('inventory.recipes.action'),
      align: 'right',
      render: (row) => {
        const openID = row.working_version?.id || row.current_version?.id;
        if (openID) {
          return (
            <Button size="sm" aria-disabled={busy} className="aria-disabled:opacity-50" onClick={() => openRecipe(row)}>
              {row.working_version ? t('inventory.recipes.openWorking') : t('inventory.recipes.open')}
            </Button>
          );
        }
        if (!canEdit) return <span className="text-xs text-pos-text-muted">—</span>;
        return (
          <Button size="sm" variant="primary" icon={Plus} aria-disabled={busy} className="aria-disabled:opacity-50" onClick={() => openRecipe(row)}>
            {t('inventory.recipes.createDraft')}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(200px,1fr)_220px]">
        <label className="block">
          <span className="sr-only">{t('inventory.recipes.search')}</span>
          <input className={inputClass} value={query} placeholder={t('inventory.recipes.search')} onChange={(event) => onQuery(event.target.value)} />
        </label>
        <label className="block">
          <span className="sr-only">{t('inventory.recipes.allStates')}</span>
          <select className={inputClass} value={stateFilter} onChange={(event) => onStateFilter(event.target.value)}>
            <option value="">{t('inventory.recipes.allStates')}</option>
            {['attention', 'draft', 'review_pending', 'active', 'missing_active'].map((state) => (
              <option key={state} value={state}>{t(`inventory.recipes.states.${state}`)}</option>
            ))}
          </select>
        </label>
      </div>

      {calculation ? (
        <div className="flex flex-wrap items-center gap-2 rounded border border-pos-border bg-pos-surface px-3 py-2 text-xs text-pos-text-secondary">
          <StatusBadge tone={calculationTone[calculation.status] ?? 'neutral'}>
            {t(`inventory.recipes.calculation.${calculation.status}`)}
          </StatusBadge>
          <span>{t('inventory.recipes.calculationHint')}</span>
          {calculation.dirty_from?.business_date_local ? (
            <span className="[font-variant-numeric:tabular-nums]">
              {t('inventory.recipes.dirtyFrom')}: {calculation.dirty_from.business_date_local}
            </span>
          ) : null}
          {calculation.status === 'failed' && canRebuild ? (
            <Button size="sm" icon={RefreshCw} disabled={busy} onClick={onRebuild}>
              {t('inventory.recipes.fullRebuild')}
            </Button>
          ) : null}
        </div>
      ) : null}

      {loading ? <LoadingSkeleton cards={3} /> : (
        feed.length === 0
          ? (
            <EmptyState
              title={t(query || stateFilter ? 'inventory.recipes.emptyFiltered' : 'inventory.recipes.empty')}
              description={t(query || stateFilter ? 'inventory.recipes.emptyFilteredHint' : 'inventory.recipes.emptyHint')}
            />
          )
          : (
            <DataTable
              columns={columns}
              rows={feed}
              rowKey={(row) => row.owner.id}
              emptyLabel={t('inventory.recipes.empty')}
            />
          )
      )}
    </div>
  );
}

function VersionCell({ version }: { version: RecipeVersion }) {
  const { t } = useI18n();
  return (
    <div className="min-w-0">
      <Badge tone={versionTone[version.status] ?? 'neutral'}>
        v{version.version} · {t(`inventory.recipes.status.${version.status}`)}
      </Badge>
      <div className="mt-0.5 text-xs text-pos-text-secondary [font-variant-numeric:tabular-nums]">
        {version.effective_business_date_local || t('inventory.recipes.noEffectiveDate')}
      </div>
    </div>
  );
}
