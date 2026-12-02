import { Copy, Download } from 'lucide-react';
import { useState } from 'react';
import type { PortfolioRow, Snapshot } from './demoModel';
import { ratio } from './demoModel';
import { downloadCsv, useAnalyticsLabels } from './presentation';

export default function PortfolioTable({snapshot,onSelect,compare}:{snapshot:Snapshot;onSelect:(id:string)=>void;compare:boolean}){
  const {t,money,percent,change}=useAnalyticsLabels();
  const [search,setSearch]=useState(''),[sort,setSort]=useState<keyof Pick<PortfolioRow,'revenue'|'profit'|'costs'>>('revenue'),[ascending,setAscending]=useState(false),[notice,setNotice]=useState('');
  const rows=snapshot.restaurants.filter(row=>row.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())).sort((a,b)=>(a[sort]===b[sort]?a.id.localeCompare(b.id):a[sort]>b[sort]?-1:1)*(ascending?-1:1));
  const headers=[t('restaurant'),t('revenue'),t('cogs'),t('costs'),t('operating'),t('foodCost'),...(compare?[t('change')]:[])];
  const values=[headers,...rows.map(row=>[row.name,row.revenue.toString(),row.cogs.toString(),row.costs.toString(),row.profit.toString(),percent(ratio(row.cogs,row.revenue)),...(compare?[percent(change(row.revenue,row.previous.revenue))]:[])])];
  const copy=async()=>{try{await navigator.clipboard.writeText(values.map(row=>row.join('\t')).join('\n'));setNotice(t('copied'));}catch{setNotice(t('copyFailed'));}};
  return <section className="aw-panel" data-portfolio-table><div className="aw-section-head"><div><h2>{t('portfolio')}</h2><p className="aw-note">{t('portfolioDescription')}</p></div><div className="aw-chart-actions"><button className="aw-icon-button" aria-label={t('copyTable')} title={t('copyTable')} onClick={()=>void copy()}><Copy size={16}/></button><button className="aw-icon-button" aria-label={t('downloadTable')} title={t('downloadTable')} onClick={()=>downloadCsv(values,'plice-portfolio.csv')}><Download size={16}/></button></div></div>
    <div className="aw-table-controls"><input type="search" aria-label={t('search')} placeholder={t('search')} value={search} onChange={event=>setSearch(event.target.value)}/><span className="aw-note">{rows.length} / {snapshot.restaurants.length} · IDR</span></div>
    <div className="aw-table-scroll"><table><thead><tr>{headers.map((header,index)=><th key={header}>{[1,3,4].includes(index)?<button onClick={()=>{const next=index===1?'revenue':index===3?'costs':'profit';if(sort===next)setAscending(value=>!value);else {setSort(next);setAscending(false);}}}>{header} {sort===(index===1?'revenue':index===3?'costs':'profit')?(ascending?'↑':'↓'):''}</button>:header}</th>)}</tr></thead>
      <tbody>{rows.map(row=><tr key={row.id}><td><button className="aw-location-link" onClick={()=>onSelect(row.id)}><i style={{background:row.color}}/>{row.name}</button></td><td>{money(row.revenue)}</td><td>{money(row.cogs)}</td><td>{money(row.costs)}</td><td>{money(row.profit)}</td><td>{percent(ratio(row.cogs,row.revenue))}</td>{compare?<td>{percent(change(row.revenue,row.previous.revenue))}</td>:null}</tr>)}</tbody>
      <tfoot><tr><th>{t('total')}</th><td>{money(snapshot.totals.revenue)}</td><td>{money(snapshot.totals.cogs)}</td><td>{money(snapshot.totals.costs)}</td><td>{money(snapshot.totals.profit)}</td><td>{percent(ratio(snapshot.totals.cogs,snapshot.totals.revenue))}</td>{compare?<td>{percent(change(snapshot.totals.revenue,snapshot.previous.revenue))}</td>:null}</tr></tfoot>
    </table></div>{!rows.length?<div className="aw-chart-empty"><p>{t('noMatches')}</p><button onClick={()=>setSearch('')}>{t('reset')}</button></div>:null}
    {notice?<p role="status">{notice}</p>:null}
  </section>;
}
