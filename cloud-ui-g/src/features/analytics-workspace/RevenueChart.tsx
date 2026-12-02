import { useMemo, useRef, useState } from 'react';
import { Copy, Download, Maximize } from 'lucide-react';
import Insights from './Insights';
import RevenueInspection, { nearestChartIndex, type RevenueInspector, type RevenueTarget } from './RevenueInspection';
import Modal from '../../shared/ui/Modal';
import { addDays, buildDemoSnapshot, chartFraction, revenueBuckets, type Range, type Snapshot } from './demoModel';
import { chartPng, downloadCsv, downloadFile, useAnalyticsLabels } from './presentation';

type Props={snapshot:Snapshot;group:'week'|'month';hidden:string[];onHidden:(ids:string[])=>void;search:string;onSearch:(query:string)=>void;showInsights?:boolean;compare?:boolean};
export default function RevenueChart({snapshot,group,hidden,onHidden,search,onSearch,showInsights=false,compare=true}:Props){
  const {t}=useAnalyticsLabels(),[mode,setMode]=useState<'bars'|'lines'>(group==='week'?'bars':'lines'),[fullscreen,setFullscreen]=useState(false),[table,setTable]=useState(false),[large,setLarge]=useState(false),[notice,setNotice]=useState('');
  const [window,setWindow]=useState<number|null>(group==='month'?6:null);
  const svg=useRef<SVGSVGElement|null>(null);
  const range:Range=useMemo(()=>{
    if(window===null)return snapshot.range;
    if(group==='week')return {from:addDays(snapshot.range.to,-window*7+1),to:snapshot.range.to};
    const date=new Date(snapshot.range.to);return {from:new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-window+1,1)).toISOString().slice(0,10),to:snapshot.range.to};
  },[snapshot.range,group,window]);
  const chartSnapshot=useMemo(()=>buildDemoSnapshot(range,snapshot.restaurants.map(row=>row.id)),[range,snapshot.restaurants]);
  const rows=useMemo(()=>revenueBuckets(chartSnapshot,group),[chartSnapshot,group]);
  const visible=chartSnapshot.restaurants.filter(row=>!hidden.includes(row.id));
  const title=t(group==='week'?'weekly':'monthly');
  const exportPng=async(copy:boolean)=>{try{if(!svg.current)return;const blob=await chartPng(svg.current);if(copy&&navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);setNotice(t('copied'));}else {downloadFile(blob,`plice-${group}-${range.from}-${range.to}.png`);setNotice(t('downloaded'));}}catch{setNotice(t('copyFailed'));}};
  const content=<div className={'aw-revenue-chart '+(large?'is-large':'')}>
    <div className="aw-chart-toolbar"><div className="aw-segment"><button aria-pressed={mode==='bars'} onClick={()=>setMode('bars')}>{t('bars')}</button><button aria-pressed={mode==='lines'} onClick={()=>setMode('lines')}>{t('lines')}</button></div>
      <label>{t('presets')}<select value={window??'scope'} onChange={event=>setWindow(event.target.value==='scope'?null:Number(event.target.value))}><option value="scope">{t('financialPeriod')}</option>{(group==='week'?[4,8,12]:[3,6,12]).map(value=><option key={value} value={value}>{value} · {t(group==='week'?'weekGroup':'monthGroup')}</option>)}</select></label>
      <label>{t('height')}<select value={large?'large':'normal'} onChange={event=>setLarge(event.target.value==='large')}><option value="normal">{t('normal')}</option><option value="large">{t('large')}</option></select></label>
      <button onClick={()=>setTable(value=>!value)} aria-pressed={table}>{t(table?'chart':'table')}</button>
    </div>
    <div className="aw-chart-legend"><div className="aw-legend-actions"><button onClick={()=>onHidden([])}>{t('all')}</button><button onClick={()=>onHidden(chartSnapshot.restaurants.slice().sort((a,b)=>a.revenue>b.revenue?-1:1).slice(5).map(row=>row.id))}>{t('top5')}</button><button onClick={()=>onHidden(chartSnapshot.restaurants.map(row=>row.id))}>{t('hideAll')}</button></div>
      <input type="search" placeholder={t('searchSeries')} aria-label={t('searchSeries')} value={search} onChange={event=>onSearch(event.target.value)}/>
      {chartSnapshot.restaurants.filter(row=>row.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(row=><button key={row.id} className="aw-series-chip" aria-pressed={!hidden.includes(row.id)} onClick={()=>onHidden(hidden.includes(row.id)?hidden.filter(id=>id!==row.id):[...hidden,row.id])}><i style={{background:row.color,opacity:hidden.includes(row.id)?.2:1}}/>{row.name}</button>)}
      {!chartSnapshot.restaurants.some(row=>row.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))?<span className="aw-note">{t('noMatches')}</span>:null}
    </div>
    {!visible.length?<div className="aw-chart-empty"><p>{t('noSeries')}</p><button onClick={()=>onHidden([])}>{t('showAll')}</button></div>:table?<div className="aw-table-scroll"><table><thead><tr><th>{t('date')}</th>{visible.map(row=><th key={row.id}>{row.name}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.date}><td>{row.date}</td>{visible.map(series=><td key={series.id}>{(row.values[series.id]??0n).toString()} IDR</td>)}</tr>)}</tbody></table><button className="aw-icon-button" aria-label={t('downloadTable')} title={t('downloadTable')} onClick={()=>downloadCsv([[t('date'),...visible.map(row=>row.name)],...rows.map(row=>[row.date,...visible.map(series=>(row.values[series.id]??0n).toString())])],`plice-${group}.csv`)}><Download size={16}/></button></div>:<RevenueSvg snapshot={chartSnapshot} rows={rows} series={visible} mode={mode} title={title} range={range} svgRef={svg}/>}
  </div>;
  const panel=<section className="aw-panel aw-revenue-panel"><div className="aw-section-head"><div><h2>{title}</h2><p className="aw-note">{range.from} — {range.to} · IDR</p></div><div className="aw-chart-actions"><button className="aw-icon-button" aria-label={t('copyChart')} title={t('copyChart')} disabled={!visible.length||table} onClick={()=>void exportPng(true)}><Copy size={16}/></button><button className="aw-icon-button" aria-label={t('downloadChart')} title={t('downloadChart')} disabled={!visible.length||table} onClick={()=>void exportPng(false)}><Download size={16}/></button><button className="aw-icon-button" aria-label={t('fullscreen')} title={t('fullscreen')} onClick={()=>setFullscreen(true)}><Maximize size={16}/></button></div></div>
    {fullscreen?null:content}{notice?<p role="status" className="aw-notice">{notice}</p>:null}
    <Modal open={fullscreen} title={title} closeLabel={t('close')} width="xl" onClose={()=>setFullscreen(false)}><div className="aw-root aw-fullscreen">{content}</div></Modal>
  </section>;
  return showInsights?<div className="aw-dashboard-main" data-chart-overview={group}>{panel}<Insights snapshot={chartSnapshot} compare={compare}/></div>:panel;
}

type RevenueSvgProps={rows:ReturnType<typeof revenueBuckets>;series:Snapshot['restaurants'];mode:'bars'|'lines';title:string;range:Range;svgRef:React.RefObject<SVGSVGElement|null>;snapshot:Snapshot};
function RevenueSvg(props:RevenueSvgProps){
  return <RevenueInspection key={props.range.from+props.range.to+props.series.map(row=>row.id).join(',')+props.mode} snapshot={props.snapshot}>{inspector=><RevenuePlot {...props} inspector={inspector}/>}</RevenueInspection>;
}
function RevenuePlot({rows,series,mode,title,range,svgRef,inspector}:{rows:ReturnType<typeof revenueBuckets>;series:Snapshot['restaurants'];mode:'bars'|'lines';title:string;range:Range;svgRef:React.RefObject<SVGSVGElement|null>;inspector:RevenueInspector}){
  const {t,money,compact}=useAnalyticsLabels();
  const max=rows.reduce((max,row)=>series.reduce((value,restaurant)=>(row.values[restaurant.id]??0n)>value?row.values[restaurant.id]:value,max),0n);
  const left=82,width=1050,top=100,height=280;
  const x=(index:number)=>left+width*(index+.5)/Math.max(1,rows.length),y=(amount:bigint)=>top+height-chartFraction(amount,max)*height;
  const bar=Math.min(28,width/Math.max(rows.length,1)/Math.max(series.length,1)*.7);
  const target=(restaurant:Snapshot['restaurants'][number],index:number):RevenueTarget=>({key:restaurant.id+'-'+rows[index].date,title:restaurant.name,color:restaurant.color,range:{from:rows[index].date<range.from?range.from:rows[index].date,to:rows[index].end>range.to?range.to:rows[index].end},filter:sale=>sale.restaurant===restaurant.id});
  return <div className="aw-chart-canvas" data-inspection-area="revenue"><svg ref={svgRef} viewBox="0 0 1200 480" role="group" aria-label={title}>
    <rect width="1200" height="480" fill="var(--ui-bg)"/><text x="24" y="27" fill="var(--ui-text)" fontSize="17" fontFamily="var(--font-sans)">{title}</text><text x="24" y="48" fill="var(--ui-secondary)" fontSize="12" fontFamily="var(--font-sans)">{range.from} — {range.to} · IDR · {t('demo')}</text>
    {series.map((row,index)=><g key={row.id}><rect x={24+index*260} y="64" width="9" height="9" fill={row.color}/><text x={39+index*260} y="72" fill="var(--ui-secondary)" fontSize="12" fontFamily="var(--font-sans)">{row.name}</text></g>)}
    {[0,1,2,3,4].map(tick=><g key={tick}><line x1={left} x2={left+width} y1={top+height*tick/4} y2={top+height*tick/4} stroke="var(--ui-border)"/><text x="70" y={top+height*tick/4+4} textAnchor="end" fill="var(--ui-secondary)" fontSize="11" fontFamily="var(--font-sans)">{compact(max*BigInt(4-tick)/4n)}</text></g>)}
    {series.map((restaurant,si)=><g key={restaurant.id}>
      {mode==='lines'?<><polyline points={rows.map((row,index)=>`${x(index)},${y(row.values[restaurant.id]??0n)}`).join(' ')} stroke={restaurant.color} strokeWidth="2.5" fill="none" pointerEvents="none"/><polyline data-revenue-line={restaurant.id} points={rows.map((row,index)=>`${x(index)},${y(row.values[restaurant.id]??0n)}`).join(' ')} stroke="transparent" strokeWidth="10" fill="none" onPointerMove={event=>{if(rows.length)inspector.inspect(target(restaurant,nearestChartIndex(event.currentTarget,event.clientX,event.clientY,rows.length,x(0),width/Math.max(1,rows.length))),event.currentTarget,{x:event.clientX,y:event.clientY});}} onPointerLeave={inspector.leave} onClick={event=>{if(rows.length)inspector.inspect(target(restaurant,nearestChartIndex(event.currentTarget,event.clientX,event.clientY,rows.length,x(0),width/Math.max(1,rows.length))),event.currentTarget,{x:event.clientX,y:event.clientY},true);}}/></>:null}
      {rows.map((row,index)=>{const value=row.values[restaurant.id]??0n,plotX=x(index)+(si-(series.length-1)/2)*(bar+2),props={...inspector.mark(target(restaurant,index)),'data-revenue-mark':restaurant.id,'aria-label':restaurant.name+' · '+row.date+' · '+money(value)};
        return mode==='lines'?<circle key={row.date} {...props} cx={x(index)} cy={y(value)} r="4" fill={restaurant.color}/>:<rect key={row.date} {...props} x={plotX-bar/2} y={y(value)} width={bar} height={Math.max(1,top+height-y(value))} fill={restaurant.color} rx="1"/>;
      })}
    </g>)}
    {rows.filter((_,index)=>index%Math.max(1,Math.ceil(rows.length/12))===0).map(row=><text key={row.date} x={x(rows.indexOf(row))} y="408" textAnchor="middle" fill="var(--ui-secondary)" fontSize="11" fontFamily="var(--font-sans)">{row.date.slice(5)}</text>)}
    {!rows.length?<text x="600" y="240" textAnchor="middle" fill="var(--ui-secondary)" fontSize="16">{t('empty')}</text>:null}
  </svg></div>;
}
