import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ReportingScopeContext } from '../../shared/navigation/ReportingScope';
import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { buildDemoSnapshot, demoRestaurants, demoToday, presetRange, previousRange, ratio, validRange, type Range, type Snapshot } from './demoModel';
import FinancialSummary from './FinancialSummary';
import RevenueChart from './RevenueChart';
import PortfolioTable from './PortfolioTable';
import RevenueReport from './RevenueReport';
import CashSessions from './CashSessions';
import { useAnalyticsLabels } from './presentation';
import PeriodPicker from './PeriodPicker';
import './analyticsWorkspace.css';

const viewKey='plice.analytics.home-view.v1';
const tabs=['overview','revenue','cash-sessions'] as const;
export default function AnalyticsWorkspace({restaurantId,allowedRestaurantIds,onOpenRevenue}:{restaurantId:string;allowedRestaurantIds?:string[];onOpenRevenue?:(id:string,range:Range)=>void}){
  const {t}=useAnalyticsLabels();
  const addressed=useContext(ReportingScopeContext),[localRange,setLocalRange]=useState<Range>(()=>presetRange('last30'));
  const range={from:addressed?.scope.dateFrom??localRange.from,to:addressed?.scope.dateTo??localRange.to};
  const [chosenPreset,setChosenPreset]=useState<{id:string;from:string;to:string}|null>(null),dateFromRef=useRef<HTMLInputElement>(null);
  const [draft,setDraft]=useState(range),[localSelected,setLocalSelected]=useState('all'),[compare,setCompare]=useState(true),[hidden,setHidden]=useState<string[]>([]),[search,setSearch]=useState('');
  const selected=addressed?.scope.analyticsLocation??localSelected;
  const selectLocation=(id:string)=>{setLocalSelected(id);addressed?.onChange({analyticsLocation:id});setHidden([]);};
  const [page,setPage]=useWorkspaceTab('overview',tabs);
  const [view,setView]=useState<'rings'|'charts'>(()=>{try{return localStorage.getItem(viewKey)==='charts'?'charts':'rings';}catch{return 'rings';}});
  useEffect(()=>{setDraft({from:range.from,to:range.to});},[range.from,range.to]);
  const available=demoRestaurants.filter(row=>!allowedRestaurantIds||allowedRestaurantIds.includes(row.id));
  const ids=available.filter(row=>selected==='all'||selected===row.id).map(row=>row.id);
  const idsKey=ids.join(',');
  const valid=validRange(range);
  const presets=['week','previousWeek','last7','month','previousMonth','last30','year'];
  const activePreset=presets.find(preset=>{const value=presetRange(preset);return value.from===range.from&&value.to===range.to;});
  const displayedPreset=chosenPreset?.from===range.from&&chosenPreset.to===range.to?chosenPreset.id:activePreset??'custom';
  const snapshot=useMemo(()=>valid?buildDemoSnapshot(range,ids):null,[range.from,range.to,idsKey,valid]);
  const apply=(next:Range)=>{if(validRange(next)){if(addressed)addressed.onChange({dateFrom:next.from,dateTo:next.to});else setLocalRange(next);}};
  const setMode=(mode:'rings'|'charts')=>{setView(mode);try{localStorage.setItem(viewKey,mode);}catch{/* Недоступное storage не блокирует графики. */}};
  return <div className="aw-root" data-analytics-workspace data-restaurant-context={restaurantId}>
    {page==='overview'&&snapshot?<KpiStrip snapshot={snapshot} compare={compare}/>:null}
    {page!=='overview'?<div className="aw-subpage-heading"><button onClick={()=>setPage('overview')}>← {t('overview')}</button><h1>{t(page==='cash-sessions'?'sessions.title':'salesReport')}</h1></div>:null}
    <section className="aw-panel aw-filter-panel" aria-label={t('presets')}>
      <form className="aw-filter-form" onSubmit={event=>{event.preventDefault();if(validRange(draft)){setChosenPreset({id:'custom',...draft});apply(draft);}}}>
        <PeriodPicker presets={presets} active={displayedPreset} onChoose={preset=>{if(preset==='custom'){setChosenPreset({id:preset,...range});requestAnimationFrame(()=>dateFromRef.current?.focus());}else{const next=presetRange(preset);setChosenPreset({id:preset,...next});apply(next);}}}/>
        <label>{t('from')}<input ref={dateFromRef} type="date" value={draft.from} onChange={event=>setDraft(current=>({...current,from:event.target.value}))}/></label><label>{t('to')}<input type="date" value={draft.to} onChange={event=>setDraft(current=>({...current,to:event.target.value}))}/></label><button type="submit" disabled={!validRange(draft)}>{t('apply')}</button>
        <div className="aw-filter-nav">{page!=='revenue'?<button type="button" title={t('salesReport')} aria-label={t('salesReport')} onClick={()=>setPage('revenue')}>{t('revenue')}</button>:null}{page!=='cash-sessions'?<button type="button" onClick={()=>setPage('cash-sessions')}>{t('sessions.title')}</button>:null}</div>
      </form>
      <div className="aw-filter-actions aw-filter-bottom"><label className="aw-check"><input type="checkbox" checked={compare} onChange={event=>setCompare(event.target.checked)}/>{t('compare')}</label><details><summary>{t('restaurant')}</summary><select aria-label={t('restaurant')} value={selected} onChange={event=>selectLocation(event.target.value)}><option value="all">{t('allLocations')}</option>{available.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></details></div>
      {!validRange(draft)?<p role="alert" className="aw-error">{t('rangeInvalid')}</p>:null}{compare&&valid?<p className="aw-note">{t('previous')}: {previousRange(range).from} — {previousRange(range).to}</p>:null}
    </section>
    {!snapshot?<p role="alert">{t('rangeInvalid')}</p>:<>{page==='overview'?<>
      <FinancialSummary key={range.from+range.to+idsKey} snapshot={snapshot} view={view} onView={setMode} compare={compare}/>
      <RevenueChart snapshot={snapshot} group="week" hidden={hidden} onHidden={setHidden} search={search} onSearch={setSearch} showInsights compare={compare}/>
      <RevenueChart snapshot={snapshot} group="month" hidden={hidden} onHidden={setHidden} search={search} onSearch={setSearch} showInsights compare={compare}/>
      <PortfolioTable snapshot={snapshot} compare={compare} onSelect={id=>{if(onOpenRevenue)onOpenRevenue(id,range);else{selectLocation(id);setPage('revenue');}}}/>
    </>:page==='cash-sessions'?<CashSessions key={range.from+range.to+idsKey} snapshot={snapshot}/>:<RevenueReport snapshot={snapshot} compare={compare}/>}</>}
    <details className="aw-methodology"><summary>{t('methodology')}</summary><p>{t('demoDescription')} {t('modelNote')}</p><p>{t('profitDescription')}</p><p>{t('asOf')}: {demoToday}. {t('financialPeriod')}: {range.from} — {range.to}.</p></details>
  </div>;
}

export function KpiStrip({snapshot,compare}:{snapshot:Snapshot;compare:boolean}){
  const {t,money,percent,change}=useAnalyticsLabels();
  const rows=[{key:'revenue',value:money(snapshot.totals.revenue),delta:change(snapshot.totals.revenue,snapshot.previous.revenue)},
    {key:'cogs',value:money(snapshot.totals.cogs),delta:change(snapshot.totals.cogs,snapshot.previous.cogs)},
    {key:'grossProfit',value:money(snapshot.totals.revenue-snapshot.totals.cogs),delta:change(snapshot.totals.revenue-snapshot.totals.cogs,snapshot.previous.revenue-snapshot.previous.cogs)},
    {key:'foodCost',value:percent(ratio(snapshot.totals.cogs,snapshot.totals.revenue)),delta:null}];
  return <div className="aw-kpis">{rows.map(row=><article key={row.key}><span>{t(row.key)}</span><strong>{row.value}</strong>{compare&&row.key!=='foodCost'?<small>{row.delta===null?t('noComparison'):(row.delta>0?'+':'')+percent(row.delta)+' · '+t('previous')}</small>:null}</article>)}</div>;
}
