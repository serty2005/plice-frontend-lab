import { useMemo, useRef, useState } from 'react';
import { Copy, Download, Maximize } from 'lucide-react';
import type { SalesOverview } from '../analytics';
import Modal from '../../shared/ui/Modal';
import { chartFraction } from './chartMath';
import { chartPng, downloadCsv, downloadFile, useAnalyticsLabels } from './presentation';
import { groupLiveRevenue, type LiveBucket, type LiveRange } from './liveSalesModel';
import type { LiveReportScope } from './LiveSalesOverview';

type Props = { data: SalesOverview; currency: SalesOverview['totals'][number]; range: LiveRange; group: 'week' | 'month'; onOpenReport?: (scope?: LiveReportScope) => void };

/** График и таблица используют одни полные daily facts выбранной валюты. */
export default function LiveRevenueChart({ data, currency, range, group, onOpenReport }: Props) {
  const { t, money, compact } = useAnalyticsLabels();
  const [mode, setMode] = useState<'bars' | 'lines'>(group === 'week' ? 'bars' : 'lines');
  const [table, setTable] = useState(false), [fullscreen, setFullscreen] = useState(false), [notice, setNotice] = useState('');
  const svg = useRef<SVGSVGElement>(null);
  const rows = useMemo(() => groupLiveRevenue(data.daily, currency, range, group), [data.daily, currency, range.from, range.to, group]);
  const title = t(group === 'week' ? 'weekly' : 'monthly');
  const max = rows.reduce((value, row) => row.amount > value ? row.amount : value, 1n);
  const begin = Date.parse(range.from), span = Math.max(86400000, Date.parse(range.to) - begin);
  const x = (row: LiveBucket) => 100 + (Date.parse(row.from) - begin) / span * 1000;
  const y = (row: LiveBucket) => 380 - chartFraction(row.amount, max) * 270;
  const open = (row: LiveBucket) => onOpenReport?.({ dateFrom: row.from, dateTo: row.to, currency: currency.currency_code });
  const exportPng = async (copy: boolean) => {
    try {
      if (!svg.current) return;
      const blob = await chartPng(svg.current);
      if (copy && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      else downloadFile(blob, `plice-${currency.currency_code}-${group}-${range.from}-${range.to}.png`);
      setNotice(t(copy ? 'copied' : 'downloaded'));
    } catch { setNotice(t('copyFailed')); }
  };
  const content = <div className="aw-revenue-chart">
    <div className="aw-chart-toolbar"><div className="aw-segment"><button aria-pressed={mode === 'bars'} onClick={() => setMode('bars')}>{t('bars')}</button><button aria-pressed={mode === 'lines'} onClick={() => setMode('lines')}>{t('lines')}</button></div><button aria-pressed={table} onClick={() => setTable(value => !value)}>{t(table ? 'chart' : 'table')}</button></div>
    {table ? <div className="aw-table-scroll"><table><thead><tr><th>{t('date')}</th><th>{t('revenue')}</th></tr></thead><tbody>{rows.map(row => <tr key={row.from}><td>{row.from} — {row.to}</td><td>{money(row.amount)}</td></tr>)}</tbody></table><button className="aw-icon-button" aria-label={t('downloadTable')} onClick={() => downloadCsv([[t('date'), currency.currency_code, t('live.minorDigits')], ...rows.map(row => [row.from + ' — ' + row.to, row.amount.toString(), String(currency.currency_minor_unit_digits)])], `plice-${group}-${currency.currency_code}.csv`)}><Download size={16} /></button></div> : <div className="aw-chart-canvas aw-live-canvas"><svg ref={svg} viewBox="0 0 1200 480" role="group" aria-label={title}>
      <rect width="1200" height="480" fill="var(--ui-bg)" /><text x="24" y="30" fill="var(--ui-text)" fontSize="17">{title}</text><text x="24" y="52" fill="var(--ui-secondary)" fontSize="12">{range.from} — {range.to} · {currency.currency_code}</text>
      {[0, 1, 2, 3].map(tick => <g key={tick}><line x1="90" x2="1140" y1={110 + tick * 90} y2={110 + tick * 90} stroke="var(--ui-border)" /><text x="78" y={114 + tick * 90} textAnchor="end" fill="var(--ui-secondary)" fontSize="12">{compact(max * BigInt(3 - tick) / 3n / 10n ** BigInt(currency.currency_minor_unit_digits))}</text></g>)}
      {mode === 'lines' ? <polyline points={rows.map(row => `${x(row)},${y(row)}`).join(' ')} fill="none" stroke="var(--ui-accent)" strokeWidth="3" /> : null}
      {rows.map(row => {
        const mark = { 'data-live-revenue-mark': row.from, tabIndex: onOpenReport ? 0 : undefined, role: onOpenReport ? 'button' : undefined, 'aria-label': row.from + ' — ' + row.to + ' · ' + money(row.amount), onClick: () => open(row), onKeyDown: (event: React.KeyboardEvent<SVGElement>) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(row); } } };
        return <g key={row.from}>{mode === 'bars' ? <rect {...mark} x={x(row) - 12} y={y(row)} width="24" height={Math.max(1, 380 - y(row))} fill="var(--ui-accent)"><title>{mark['aria-label']}</title></rect> : <circle {...mark} cx={x(row)} cy={y(row)} r="5" fill="var(--ui-accent)"><title>{mark['aria-label']}</title></circle>}</g>;
      })}
      <text x="100" y="420" fill="var(--ui-secondary)" fontSize="12">{range.from}</text><text x="1100" y="420" textAnchor="end" fill="var(--ui-secondary)" fontSize="12">{range.to}</text>
    </svg></div>}
  </div>;
  return <section className="aw-panel aw-revenue-panel"><div className="aw-section-head"><h2>{title} · {currency.currency_code}</h2><div className="aw-chart-actions"><button className="aw-icon-button" aria-label={t('copyChart')} disabled={table} onClick={() => void exportPng(true)}><Copy size={16} /></button><button className="aw-icon-button" aria-label={t('downloadChart')} disabled={table} onClick={() => void exportPng(false)}><Download size={16} /></button><button className="aw-icon-button" aria-label={t('fullscreen')} onClick={() => setFullscreen(true)}><Maximize size={16} /></button></div></div>
    {fullscreen ? null : content}{notice ? <p role="status">{notice}</p> : null}<Modal open={fullscreen} title={title} closeLabel={t('close')} onClose={() => setFullscreen(false)} width="xl"><div className="aw-root aw-fullscreen">{content}</div></Modal>
  </section>;
}
