import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { createUuidV7, getInventoryCalculationState, listInventoryReplayJobs, retryInventoryReplayJob, triggerInventoryFullRebuild, type InventoryCalculationState, type InventoryReplayJob } from './';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Button from '../../shared/ui/Button';
import Badge from '../../shared/ui/Badge';
import DataTable, { Pagination } from '../../shared/ui/DataTable';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { formatIsoDateTime } from '../../shared/utils/format';

/** Recovery использует существующие команды worker; успех POST не выдаётся за законченный расчёт. */
export default function InventoryRecoveryView({ restaurantId, canRetry, canRebuild }: { restaurantId: string; canRetry: boolean; canRebuild: boolean }) {
  const { t, locale } = useI18n();
  const [state, setState] = useState<InventoryCalculationState | null>(null);
  const [jobs, setJobs] = useState<InventoryReplayJob[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<InventoryReplayJob | 'rebuild' | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const version = useRef(0);
  const reload = useCallback(async () => {
    const current = ++version.current;
    setLoading(true); setError(null);
    try {
      const [nextState, nextJobs] = await Promise.all([getInventoryCalculationState(restaurantId), listInventoryReplayJobs(restaurantId, offset)]);
      if (current !== version.current) return;
      setState(nextState); setJobs(nextJobs); setActionError(null);
    } catch (cause) { if (current === version.current) setError(cause); }
    finally { if (current === version.current) setLoading(false); }
  }, [restaurantId, offset]);
  useEffect(() => { void reload(); return () => { version.current += 1; }; }, [reload]);
  const execute = async () => {
    if (!confirmation || busy) return;
    setBusy(true); setActionError(null);
    try {
      if (confirmation === 'rebuild') await triggerInventoryFullRebuild(restaurantId, createUuidV7());
      else await retryInventoryReplayJob(restaurantId, confirmation.id);
      setConfirmation(null); await reload();
    } catch (cause) { setConfirmation(null); setActionError(cause); }
    finally { setBusy(false); }
  };
  const status = (value: string) => {
    const key = `ringInventory.states.${value}`;
    return t(key) === key ? value : t(key);
  };
  return <section className="space-y-4">
    <div className="ui-toolbar flex flex-wrap gap-2"><Button icon={RefreshCw} disabled={busy || loading} onClick={() => { void reload(); }}>{t('inventory.refresh')}</Button>{canRebuild ? <Button disabled={busy || loading || Boolean(actionError)} onClick={() => setConfirmation('rebuild')}>{t('inventory.recipes.fullRebuild')}</Button> : null}</div>
    {error ? <SafeErrorBanner error={error} /> : null}{actionError ? <SafeErrorBanner error={actionError} /> : null}
    {state ? <dl className="ui-metrics grid gap-3 sm:grid-cols-4"><div><dt>{t('inventory.recipes.impactCalculation')}</dt><dd><Badge tone={state.is_stale ? 'warning' : 'success'}>{status(state.status)}</Badge></dd></div><div><dt>{t('restaurantWorkspace.sourceRevision')}</dt><dd>{state.active_source_revision} / {state.source_revision}</dd></div><div><dt>{t('inventory.recipes.dirtyFrom')}</dt><dd>{state.dirty_from.business_date_local || '—'}</dd></div><div><dt>{t('ringInventory.lastSuccess')}</dt><dd>{state.last_successful_at ? formatIsoDateTime(state.last_successful_at, locale) : '—'}</dd></div></dl> : null}
    {loading ? <LoadingSkeleton cards={3} /> : <DataTable rows={jobs} rowKey={item => item.id} emptyLabel={t('inventory.emptyJobs')} columns={[
      { key: 'time', header: t('ringInventory.created'), render: item => formatIsoDateTime(item.created_at, locale) },
      { key: 'state', header: t('inventory.documents.columns.status'), render: item => <Badge tone={item.status === 'failed' ? 'danger' : item.status === 'completed' ? 'success' : 'neutral'}>{status(item.status)}</Badge> },
      { key: 'revision', header: t('restaurantWorkspace.sourceRevision'), align: 'right', render: item => item.target_source_revision },
      { key: 'scope', header: t('ringInventory.affected'), render: item => `${item.affected_document_count} / ${item.affected_catalog_item_count} / ${item.affected_warehouse_count}` },
      { key: 'attempts', header: t('inventory.problems.attempts'), align: 'right', render: item => item.attempts },
      { key: 'failure', header: t('publications.fields.error'), render: item => <span className="font-mono text-xs">{item.failure_code || '—'}</span> },
      { key: 'retry', header: t('restaurants.salesPoints.fields.actions'), render: item => item.status === 'failed' && canRetry ? <Button disabled={busy || Boolean(actionError)} onClick={() => setConfirmation(item)}>{t('ui.retry')}</Button> : '—' },
    ]} />}
    <Pagination offset={offset} limit={50} rowCount={jobs.length} onPrev={() => setOffset(Math.max(0, offset - 50))} onNext={() => setOffset(offset + 50)} previousLabel={t('reports.pagination.previous')} nextLabel={t('reports.pagination.next')} rangeLabel={(from, to) => `${from + 1}–${to}`} />
    <ConfirmDialog open={confirmation !== null} disabled={busy} tone="default" title={confirmation === 'rebuild' ? t('inventory.recipes.fullRebuild') : t('ringInventory.retryTitle')} description={confirmation === 'rebuild' ? t('inventory.recipes.fullRebuildConfirm') : t('ringInventory.retryBody')} confirmLabel={confirmation === 'rebuild' ? t('inventory.recipes.fullRebuild') : t('ui.retry')} cancelLabel={t('suppliers.actions.cancel')} onCancel={() => setConfirmation(null)} onConfirm={() => { void execute(); }} />
  </section>;
}
