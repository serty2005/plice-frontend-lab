import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { chartFraction, ratio, type Sale, type Snapshot } from './demoModel';
import RevenueChart from './RevenueChart';
import RevenueInspection, { nearestChartIndex, type RevenueTarget } from './RevenueInspection';
import { downloadCsv, sectorColors, useAnalyticsLabels } from './presentation';

export default function RevenueReport({snapshot,compare}:{snapshot:Snapshot;compare:boolean}){
  const {t,money,percent}=useAnalyticsLabels();
  const [hidden,setHidden]=useState<string[]>([]),[search,setSearch]=useState('');
  const checks=BigInt(snapshot.totals.checks);
  return <div className="aw-report"><div className="aw-kpis">{[{key:'revenue',value:money(snapshot.totals.revenue)},{key:'checks',value:String(snapshot.totals.checks)},{key:'average',value:checks?money((snapshot.totals.revenue+checks/2n)/checks):'—'},{key:'guests',value:String(snapshot.totals.guests)}].map(row=><article key={row.key}><span>{t(row.key)}</span><strong>{row.value}</strong></article>)}</div>
    {compare?<p className="aw-note">{t('previous')}: {money(snapshot.previous.revenue)} · {percent(ratio(snapshot.totals.revenue-snapshot.previous.revenue,snapshot.previous.revenue))}</p>:null}
    <RevenueChart snapshot={snapshot} group="week" hidden={hidden} onHidden={setHidden} search={search} onSearch={setSearch}/>
    {(['menu','sections','payments','warehouses','stations'] as const).map(dimension=><BreakdownPanel key={dimension} snapshot={snapshot} dimension={dimension}/>)}
    <MenuTable snapshot={snapshot}/>
  </div>;
}

type Dimension='menu'|'sections'|'payments'|'warehouses'|'stations';
function dimensionKey(row:Sale,dimension:Dimension){
  return dimension==='menu'?row.category:dimension==='sections'?row.section:dimension==='payments'?row.payment:dimension==='warehouses'?(row.category==='drinks'?'bar':'kitchen'):(row.category==='drinks'?'bar':row.category==='desserts'?'pastry':'kitchen');
}
function BreakdownPanel({snapshot,dimension}:{snapshot:Snapshot;dimension:Dimension}){
  const {t,money}=useAnalyticsLabels();
  const [measure,setMeasure]=useState<'revenue'|'quantity'>('revenue'),[selected,setSelected]=useState('all'),[mode,setMode]=useState<'bars'|'lines'>('bars');
  const groups=useMemo(()=>{const values=new Map<string,{id:string;label:string;revenue:bigint;quantity:bigint;days:Record<string,bigint>}>();
    for(const row of snapshot.sales){const id=dimensionKey(row,dimension);
      let value=values.get(id);if(!value){value={id,label:dimension==='menu'?'categories.'+id:id,revenue:0n,quantity:0n,days:{}};values.set(id,value);}value.revenue+=row.revenue;value.quantity+=BigInt(row.quantity);value.days[row.date]=(value.days[row.date]??0n)+(measure==='revenue'?row.revenue:BigInt(row.quantity));}
    return [...values.values()].sort((a,b)=>a.revenue>b.revenue?-1:1);},[snapshot.sales,dimension,measure]);
  const rows=groups.filter(row=>selected==='all'||selected===row.id),max=rows.reduce((max,row)=>Object.values(row.days).reduce((v,amount)=>amount>v?amount:v,max),0n);
  const dates=snapshot.daily.map(row=>row.date),x=(index:number)=>50+(index+.5)*1000/Math.max(1,dates.length),y=(value:bigint)=>220-chartFraction(value,max)*175;
  return <section className="aw-panel aw-breakdown-panel" data-revenue-dimension={dimension}><div className="aw-section-head"><h2>{t(dimension)}</h2><div className="aw-chart-toolbar"><label>{t('amount')}<select value={measure} onChange={event=>setMeasure(event.target.value as typeof measure)}><option value="revenue">{t('revenue')}</option><option value="quantity">{t('quantity')}</option></select></label><select aria-label={t(dimension)} value={selected} onChange={event=>setSelected(event.target.value)}><option value="all">{t('all')}</option>{groups.map(row=><option key={row.id} value={row.id}>{t(row.label)}</option>)}</select><div className="aw-segment"><button aria-pressed={mode==='bars'} onClick={()=>setMode('bars')}>{t('bars')}</button><button aria-pressed={mode==='lines'} onClick={()=>setMode('lines')}>{t('lines')}</button></div></div></div>
    <div className="aw-breakdown-cards">{groups.map((row,index)=><button key={row.id} aria-pressed={selected===row.id} onClick={()=>setSelected(selected===row.id?'all':row.id)}><i style={{background:sectorColors.revenue[index%4]}}/><span>{t(row.label)}</span><strong>{measure==='revenue'?money(row.revenue):row.quantity.toString()}</strong></button>)}</div>
    <RevenueInspection key={snapshot.range.from+snapshot.range.to+snapshot.restaurants.map(row=>row.id).join(',')+measure+selected+mode} snapshot={snapshot}>{inspector=><div data-inspection-area="breakdown">
      <svg viewBox="0 0 1100 270" role="group" aria-label={t(dimension)} className="aw-breakdown-svg"><line x1="50" x2="1050" y1="220" y2="220" stroke="var(--ui-border)"/>{rows.map((row,index)=>{
        const color=sectorColors.revenue[groups.findIndex(group=>group.id===row.id)%4];
        const target=(di:number):RevenueTarget=>({key:dimension+'-'+row.id+'-'+dates[di],title:t(row.label),color,range:{from:dates[di],to:dates[di]},filter:sale=>dimensionKey(sale,dimension)===row.id,category:dimension==='menu'});
        const points=dates.map((date,di)=>`${x(di)},${y(row.days[date]??0n)}`).join(' ');
        return <g key={row.id}>{mode==='lines'?<><polyline points={points} stroke={color} strokeWidth="2.5" fill="none" pointerEvents="none"/><polyline data-revenue-line={row.id} points={points} stroke="transparent" strokeWidth="10" fill="none" onPointerMove={event=>{if(dates.length)inspector.inspect(target(nearestChartIndex(event.currentTarget,event.clientX,event.clientY,dates.length,x(0),1000/Math.max(1,dates.length))),event.currentTarget,{x:event.clientX,y:event.clientY});}} onPointerLeave={inspector.leave} onClick={event=>{if(dates.length)inspector.inspect(target(nearestChartIndex(event.currentTarget,event.clientX,event.clientY,dates.length,x(0),1000/Math.max(1,dates.length))),event.currentTarget,{x:event.clientX,y:event.clientY},true);}}/></>:null}{dates.map((date,di)=>{
          const value=row.days[date]??0n,bar=Math.min(20,700/Math.max(1,dates.length)/Math.max(1,rows.length));
          const props={...inspector.mark(target(di)),'data-revenue-mark':row.id,'aria-label':date+' · '+t(row.label)+' · '+(measure==='revenue'?money(value):value.toString())};
          return mode==='lines'?<circle key={date} {...props} cx={x(di)} cy={y(value)} r="4" fill={color}/>:<rect key={date} {...props} x={x(di)+(index-rows.length/2)*bar} y={y(value)} width={bar-1} height={Math.max(1,220-y(value))} fill={color}/>;
        })}</g>;
      })}<text x="50" y="250" fill="var(--ui-secondary)" fontSize="12">{snapshot.range.from}</text><text x="1050" y="250" textAnchor="end" fill="var(--ui-secondary)" fontSize="12">{snapshot.range.to}</text></svg>
    </div>}</RevenueInspection>
    <div className="aw-table-scroll"><table><thead><tr><th>{t(dimension)}</th><th>{t('revenue')}</th><th>{t('quantity')}</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{t(row.label)}</td><td>{money(row.revenue)}</td><td>{row.quantity.toString()}</td></tr>)}</tbody></table></div>
  </section>;
}

function MenuTable({snapshot}:{snapshot:Snapshot}){
  const {t,money,percent}=useAnalyticsLabels();const [query,setQuery]=useState(''),[sort,setSort]=useState<'revenue'|'quantity'>('revenue');
  const rows=useMemo(()=>{const values=new Map<string,{id:string;category:string;quantity:number;revenue:bigint;cogs:bigint}>();for(const sale of snapshot.sales){const row=values.get(sale.item)??{id:sale.item,category:sale.category,quantity:0,revenue:0n,cogs:0n};row.quantity+=sale.quantity;row.revenue+=sale.revenue;row.cogs+=sale.cogs;values.set(row.id,row);}return [...values.values()];},[snapshot.sales]);
  const filtered=rows.filter(row=>t('items.'+row.id).toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a,b)=>a[sort]>b[sort]?-1:1);
  return <section className="aw-panel"><div className="aw-section-head"><h2>{t('itemsTitle')}</h2><button className="aw-icon-button" aria-label={t('downloadTable')} title={t('downloadTable')} onClick={()=>downloadCsv([[t('item'),t('quantity'),t('revenue'),t('cogs')],...filtered.map(row=>[t('items.'+row.id),String(row.quantity),row.revenue.toString(),row.cogs.toString()])],'plice-menu-sales.csv')}><Download size={16}/></button></div><div className="aw-table-controls"><input type="search" aria-label={t('search')} placeholder={t('search')} value={query} onChange={event=>setQuery(event.target.value)}/><label>{t('sort')}<select value={sort} onChange={event=>setSort(event.target.value as typeof sort)}><option value="revenue">{t('revenue')}</option><option value="quantity">{t('quantity')}</option></select></label></div>
    <div className="aw-table-scroll"><table><thead><tr><th>{t('item')}</th><th>{t('menu')}</th><th>{t('quantity')}</th><th>{t('revenue')}</th><th>{t('cogs')}</th><th>{t('foodCost')}</th></tr></thead><tbody>{filtered.map(row=><tr key={row.id}><td>{t('items.'+row.id)}</td><td>{t('categories.'+row.category)}</td><td>{row.quantity}</td><td>{money(row.revenue)}</td><td>{money(row.cogs)}</td><td>{percent(ratio(row.cogs,row.revenue))}</td></tr>)}</tbody></table></div>{!filtered.length?<p>{t('noMatches')}</p>:null}
  </section>;
}
