import { useMemo, useState } from 'react';
import { addDays, chartFraction, type Metric, type Range, type Snapshot } from './demoModel';
import { useAnalyticsLabels } from './presentation';

export type InspectMetric=(metric:Metric,range:Range,element:Element,point?:{x:number;y:number},immediate?:boolean)=>void;
const metrics:Metric[]=['profit','costs','revenue'];
export default function MetricComparisonChart({snapshot,color,onInspect,onLeave,active,compare}:{snapshot:Snapshot;color:(metric:Metric)=>string;onInspect:InspectMetric;onLeave:()=>void;active:Metric|null;compare:boolean}){
  const {t,money,compact,change,percent}=useAnalyticsLabels();
  const [group,setGroup]=useState<'day'|'week'|'month'>('week'),[hidden,setHidden]=useState<Metric[]>([]);
  const rows=useMemo(()=>{
    const buckets=new Map<string,{date:string;end:string;profit:bigint;costs:bigint;revenue:bigint}>();
    for(const day of snapshot.daily){const key=group==='month'?day.date.slice(0,7)+'-01':group==='week'?addDays(day.date,-((new Date(day.date).getUTCDay()+6)%7)):day.date;const bucket=buckets.get(key)??{date:day.date,end:day.date,profit:0n,costs:0n,revenue:0n};bucket.end=day.date;for(const metric of metrics)bucket[metric]+=day[metric];buckets.set(key,bucket);}
    return [...buckets.values()];
  },[snapshot,group]);
  const visible=metrics.filter(metric=>!hidden.includes(metric));
  const max=rows.reduce((value,row)=>visible.reduce((v,metric)=>row[metric]>v?row[metric]:v,value),0n)||1n;
  const min=rows.reduce((value,row)=>visible.reduce((v,metric)=>row[metric]<v?row[metric]:v,value),0n),span=max-min;
  const y=(value:bigint)=>70+330-chartFraction(value-min,span)*330;
  const step=1040/Math.max(1,rows.length),bar=Math.min(42,step/Math.max(1,visible.length)*.72);
  return <div data-metric-comparison data-inspection-area="bars" className="aw-metric-comparison"><div className="aw-comparison-totals">{metrics.map(metric=>{const delta=change(snapshot.totals[metric],snapshot.previous[metric]);return <article key={metric} data-metric-chart={metric}><span style={{color:color(metric)}}>{t(metric)}</span><strong data-metric-total>{money(snapshot.totals[metric])}</strong>{compare?<small data-metric-change style={{color:color(metric)}}>{delta===null?t('noComparison'):(delta>0?'+':'')+percent(delta)+' · '+t('previous')}</small>:null}</article>;})}</div>
    <div className="aw-chart-toolbar aw-metric-controls"><label>{t('groupBy')}<select value={group} onChange={event=>setGroup(event.target.value as typeof group)}>{['day','week','month'].map(value=><option key={value} value={value}>{t(value==='day'?'day':value==='week'?'weekGroup':'monthGroup')}</option>)}</select></label>{metrics.map(metric=>{const last=visible.length===1&&visible[0]===metric;return <button key={metric} aria-pressed={!hidden.includes(metric)} aria-disabled={last} title={last?t('keepOneSeries'):t(metric)} onClick={()=>{if(!last)setHidden(old=>old.includes(metric)?old.filter(id=>id!==metric):[...old,metric]);}} style={{color:color(metric)}}>{t(metric)}</button>;})}</div>
    <div className="aw-metric-chart-scroll"><svg viewBox="0 0 1200 465" role="group" aria-label={t('comparisonChart')}><text x="80" y="26" fill="var(--ui-secondary)" fontSize="12">{snapshot.range.from} — {snapshot.range.to} · IDR</text>{[0,1,2,3,4].map(tick=>{const value=min+span*BigInt(tick)/4n;return <g key={tick}><line x1="80" x2="1120" y1={y(value)} y2={y(value)} stroke="var(--ui-border)"/><text x="70" y={y(value)+4} textAnchor="end" fill="var(--ui-secondary)" fontSize="11">{compact(value)}</text></g>;})}<line x1="80" x2="1120" y1={y(0n)} y2={y(0n)} stroke="var(--ui-border-strong)"/>
      {rows.map((row,index)=><g key={row.date}>{visible.map((metric,si)=>{const x=80+step*(index+.5)+(si-(visible.length-1)/2)*(bar+2),value=row[metric],range={from:row.date,to:row.end};return <g key={metric} className={'aw-inspect-series '+(active&&active!==metric?'is-muted':'')}><rect data-bar data-inspect-bar={metric} data-inspect-mark className="aw-inspect-mark" role="button" aria-label={t(metric)+' · '+money(value)+' · '+row.date+' — '+row.end} x={x-bar/2} y={Math.min(y(value),y(0n))} width={bar} height={Math.max(1,Math.abs(y(value)-y(0n)))} fill={color(metric)} tabIndex={0} onPointerEnter={event=>onInspect(metric,range,event.currentTarget,{x:event.clientX,y:event.clientY})} onPointerLeave={onLeave} onFocus={event=>onInspect(metric,range,event.currentTarget)} onClick={event=>onInspect(metric,range,event.currentTarget,{x:event.clientX,y:event.clientY},true)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onInspect(metric,range,event.currentTarget,undefined,true);}}}/>{bar>=24?<text x={x} y={value<0n?y(value)+14:y(value)-7} textAnchor="middle" fill={color(metric)} fontSize="10" pointerEvents="none">{compact(value)}</text>:null}</g>;})}{index%Math.max(1,Math.ceil(rows.length/12))===0?<text x={80+step*(index+.5)} y="430" textAnchor="middle" fill="var(--ui-secondary)" fontSize="11">{row.date.slice(5)}</text>:null}</g>)}
    </svg></div>
  </div>;
}
