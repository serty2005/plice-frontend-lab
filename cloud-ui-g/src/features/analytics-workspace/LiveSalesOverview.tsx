import { useMemo, useState } from 'react';
import { getSalesOverview, type SalesOverview, type SalesOverviewFilter } from '../analytics';
import { useFinanceData } from '../finance';
import { useI18n } from '../../shared/i18n/I18nProvider';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Modal from '../../shared/ui/Modal';
import MetricDistribution from './MetricDistribution';
import { AppearanceSettings, ColorPalette, useRingAppearance } from './RingAppearance';
import { AnalyticsCurrencyContext, useAnalyticsLabels } from './presentation';
import type { DetailNode } from './demoModel';
import { buildLiveSalesReport, precedingPeriod, sameLiveCurrency } from './liveSalesModel';
import AnalyticsExportDialog from './AnalyticsExportDialog';
import LiveRevenueChart from './LiveRevenueChart';
import './analyticsWorkspace.css';

/** Scope drill-down сохраняет выбранную денежную группу и границы графика. */
export type LiveReportScope = { dateFrom: string; dateTo: string; currency: string };
type Props = { data: SalesOverview; filter: SalesOverviewFilter; restaurantName?: string; onOpenReport?: (scope?: LiveReportScope) => void };

/** Новый вид использует только полные server snapshots; preview-model не вызывается. */
export default function LiveSalesOverview({ data, filter, restaurantName = filter.restaurant_id, onOpenReport }: Props) {
  const { t } = useI18n();
  const [compare, setCompare] = useState(true);
  const [view, setView] = useState<'rings' | 'charts'>(() => {
    try { return localStorage.getItem('plice.analytics.home-view.v1') === 'charts' ? 'charts' : 'rings'; } catch { return 'rings'; }
  });
  const range = useMemo(() => ({ from: filter.business_date_from, to: filter.business_date_to }), [filter.business_date_from, filter.business_date_to]);
  const before = precedingPeriod(range);
  const previous = useFinanceData(JSON.stringify([filter, before, data.computed_at]), compare, signal => getSalesOverview({ ...filter, business_date_from: before.from, business_date_to: before.to, offset: 0, limit: 1 }, signal));
  const report = useMemo(() => buildLiveSalesReport(data, range, restaurantName, t), [data, range, restaurantName, t]);
  const changeView = (next: 'rings' | 'charts') => {
    setView(next);
    try { localStorage.setItem('plice.analytics.home-view.v1', next); } catch { /* Недоступное storage не блокирует отчёт. */ }
  };
  return <div className="aw-root aw-live" data-live-analytics>
    <div className="aw-filter-actions">
      <label className="aw-check"><input type="checkbox" checked={compare} onChange={event => setCompare(event.target.checked)} />{t('analyticsWorkspace.compare')}</label>
      {compare ? <span className="aw-note">{before.from} — {before.to}</span> : null}
      <button type="button" disabled={!compare || previous.loading} aria-label={t('analyticsWorkspace.live.refreshComparison')} onClick={previous.reload}>{t('finance.refresh')}</button>
      <AnalyticsExportDialog key={JSON.stringify(filter)} report={report} scopeKey={range.from + '-' + range.to} description={t('analyticsWorkspace.live.exportNote')} onOpen={() => {}} />
    </div>
    {compare && previous.loading ? <p role="status">{t('ui.loading')}</p> : null}
    {compare && previous.error ? <SafeErrorBanner error={previous.error} /> : null}
    {!data.totals.length ? <p className="aw-note">{t('analyticsWorkspace.empty')}</p> : null}
    {data.totals.map(total => <AnalyticsCurrencyContext.Provider key={total.currency_code + ':' + total.currency_minor_unit_digits} value={{ code: total.currency_code, digits: total.currency_minor_unit_digits }}>
      <LiveCurrencyOverview data={data} filter={filter} total={total} previous={previous.data?.totals.find(row => sameLiveCurrency(row, total))?.gross_minor ?? null} compare={compare} view={view} onView={changeView} onOpenReport={onOpenReport} />
    </AnalyticsCurrencyContext.Provider>)}
    <p className="aw-note" role="note">{t('analyticsWorkspace.live.unavailable')}</p>
  </div>;
}

type CurrencyProps = Pick<Props, 'data' | 'filter' | 'onOpenReport'> & { total: SalesOverview['totals'][number]; previous: string | null; compare: boolean; view: 'rings' | 'charts'; onView: (view: 'rings' | 'charts') => void };
function LiveCurrencyOverview({ data, filter, total, previous, compare, view, onView, onOpenReport }: CurrencyProps) {
  const { t, money } = useAnalyticsLabels();
  const appearance = useRingAppearance();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<DetailNode | null>(null);
  const [palette, setPalette] = useState<{ key: string; label: string; color: string; trigger: Element } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const parts = data.categories.filter(row => sameLiveCurrency(row, total)).map(row => ({ id: row.category_id || 'uncategorized', label: 'name:' + (row.category_name || t('live.uncategorized')), amount: BigInt(row.gross_minor), children: [] }));
  const activateCategory = (node: DetailNode, element: Element) => {
    if (editing) setPalette({ key: 'revenue:' + node.id, label: t(node.label), color: appearance.sector('revenue', node.id, parts.findIndex(part => part.id === node.id)), trigger: element });
    else setSelected(node);
  };
  const closePalette = () => { const trigger = palette?.trigger; setPalette(null); if (trigger?.isConnected) (trigger as HTMLElement).focus?.(); };
  return <section data-live-currency={total.currency_code + ':' + total.currency_minor_unit_digits}>
    <section className="aw-panel aw-live-distribution">
      <div className="aw-section-head"><h2>{t('revenue')} · {total.currency_code}</h2><div className="aw-summary-actions"><AppearanceSettings view={view} onView={onView} editing={editing} onEdit={setEditing} onReset={appearance.reset} /></div></div>
      <div className="aw-live-mix"><MetricDistribution parts={parts} total={BigInt(total.gross_minor)} previous={previous === null ? null : BigInt(previous)} metric="revenue" view={view} compare={compare} active={active} editing={editing} center={appearance.center('revenue')} color={(node, index) => appearance.sector('revenue', node.id, index)}
        onLeave={() => setActive(null)} onActivate={(node, _metric, element, _point, immediate) => {
          setActive(node.id);
          if (!immediate) return;
          activateCategory(node, element);
        }} onCenter={element => setPalette({ key: 'revenue:center', label: t('centerColor'), color: appearance.center('revenue'), trigger: element })} />
      <ul className="aw-live-legend">{parts.map((node, index) => <li key={node.id}><button type="button" onPointerEnter={() => setActive(node.id)} onPointerLeave={() => setActive(null)} onClick={event => activateCategory(node, event.currentTarget)}><span><i style={{background:appearance.sector('revenue',node.id,index)}} />{t(node.label)}</span><b>{money(node.amount)}</b></button></li>)}</ul></div>
      {palette ? <ColorPalette label={palette.label} color={palette.color} onChange={color => { appearance.set(palette.key, color); setPalette({ ...palette, color }); }} onClose={closePalette} left={0} top={48} /> : null}
      <p className="aw-note">{t('live.categoryNote')}</p>
    </section>
    <Modal open={selected !== null} title={selected ? t(selected.label) : ''} closeLabel={t('close')} onClose={() => setSelected(null)}>
      {selected ? <><strong>{money(selected.amount)}</strong><p>{filter.business_date_from} — {filter.business_date_to}</p><p>{t('live.categoryNote')}</p>{onOpenReport ? <button type="button" onClick={() => { setSelected(null); onOpenReport(); }}>{t('salesReport')}</button> : null}</> : null}
    </Modal>
    <LiveRevenueChart data={data} currency={total} range={{ from: filter.business_date_from, to: filter.business_date_to }} group="week" onOpenReport={onOpenReport} />
    <LiveRevenueChart data={data} currency={total} range={{ from: filter.business_date_from, to: filter.business_date_to }} group="month" onOpenReport={onOpenReport} />
  </section>;
}
