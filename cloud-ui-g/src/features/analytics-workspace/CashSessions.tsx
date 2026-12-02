import { useMemo, useState } from 'react';
import Modal from '../../shared/ui/Modal';
import { buildCashSessions, sessionChecks, type CashSession } from './cashSessionsModel';
import { type Snapshot } from './demoModel';
import { useAnalyticsLabels } from './presentation';

const pageSize=20;
export default function CashSessions({snapshot}:{snapshot:Snapshot}){
  const {t,money}=useAnalyticsLabels();
  const sessions=useMemo(()=>buildCashSessions(snapshot),[snapshot]);
  const [search,setSearch]=useState(''),[status,setStatus]=useState('all'),[page,setPage]=useState(0),[selected,setSelected]=useState<CashSession|null>(null);
  const filtered=sessions.filter(row=>(status==='all'||row.status===status)&&`${row.location} ${row.register} ${row.cashier} ${row.openedAt}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
  return <section className="aw-panel aw-sessions" data-cash-sessions>
    <div className="aw-session-summary"><article><span>{t('sessions.count')}</span><strong>{sessions.length}</strong></article><article><span>{t('revenue')}</span><strong>{money(snapshot.totals.revenue)}</strong></article><article><span>{t('checks')}</span><strong>{snapshot.totals.checks}</strong></article><article><span>{t('sessions.withVariance')}</span><strong>{sessions.filter(row=>row.status==='closed'&&row.variance!==0n).length}</strong></article></div>
    <div className="aw-session-tools"><label>{t('search')}<input type="search" value={search} onChange={event=>{setSearch(event.target.value);setPage(0);}}/></label><label>{t('sessions.status')}<select value={status} onChange={event=>{setStatus(event.target.value);setPage(0);}}>{['all','open','closed'].map(value=><option key={value} value={value}>{t(value==='all'?'all':'sessions.'+value)}</option>)}</select></label><small>{filtered.length} / {sessions.length} · {t('sessions.timezone')}</small></div>
    <div className="aw-table-scroll"><table><thead><tr>{['sessions.session','restaurant','sessions.cashier','sessions.status','checks','revenue','sessions.variance'].map(key=><th key={key}>{t(key)}</th>)}</tr></thead><tbody>{filtered.slice(page*pageSize,(page+1)*pageSize).map(row=><tr key={row.id} data-session-row onClick={()=>setSelected(row)}><td><button onClick={event=>{event.stopPropagation();setSelected(row);}}>{row.register} · {row.openedAt}</button></td><td>{row.location}</td><td>{row.cashier}</td><td><span className={'aw-session-status '+row.status}>{t('sessions.'+row.status)}</span></td><td>{row.checks}</td><td>{money(row.revenue)}</td><td>{row.variance===null?'—':money(row.variance)}</td></tr>)}</tbody></table></div>
    {!filtered.length?<p>{t('noMatches')}</p>:null}
    <Pagination page={page} pages={pages} onChange={setPage}/>
    <Modal open={!!selected} onClose={()=>setSelected(null)} title={t('sessions.detail')} width="xl" closeLabel={t('close')}>{selected?<SessionDetail key={selected.id} session={selected}/>:null}</Modal>
  </section>;
}

function Pagination({page,pages,onChange}:{page:number;pages:number;onChange:(page:number)=>void}){
  const {t}=useAnalyticsLabels();
  return <div className="aw-pagination"><button disabled={page===0} onClick={()=>onChange(page-1)}>{t('sessions.previousPage')}</button><span>{page+1} / {pages}</span><button disabled={page+1>=pages} onClick={()=>onChange(page+1)}>{t('sessions.nextPage')}</button></div>;
}

function SessionDetail({session}:{session:CashSession}){
  const {t,money}=useAnalyticsLabels();
  const checks=useMemo(()=>sessionChecks(session),[session]);
  const [search,setSearch]=useState(''),[page,setPage]=useState(0);
  const filtered=checks.filter(row=>`${row.number} ${t('items.'+row.item)} ${t(row.payment)}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const cashRows=[['opening',session.opening],['cashSales',session.cash],['deposit',session.deposit],['payout',-session.payout],['withdrawal',-session.withdrawal],['expected',session.expected],['counted',session.counted],['variance',session.variance]] as const;
  return <div className="aw-session-detail" data-session-detail>
    <div className="aw-session-meta"><strong>{session.location} · {session.register}</strong><span>{t('sessions.'+session.status)}</span><span>{t('sessions.cashier')}: {session.cashier}</span><span>{t('sessions.openedAt')}: {session.openedAt}</span><span>{t('sessions.closedAt')}: {session.closedAt??'—'}</span><small>{t('sessions.timezone')}</small></div>
    <div className="aw-session-summary"><article><span>{t('revenue')}</span><strong>{money(session.revenue)}</strong></article><article><span>{t('checks')}</span><strong>{session.checks}</strong></article><article><span>{t('average')}</span><strong>{money(session.checks?session.revenue/BigInt(session.checks):0n)}</strong></article></div>
    <div className="aw-session-finances"><section><h3>{t('payments')}</h3><dl><dt>{t('cash')}</dt><dd>{money(session.cash)}</dd><dt>{t('card')}</dt><dd>{money(session.card)}</dd><dt>{t('total')}</dt><dd>{money(session.revenue)}</dd></dl></section><section><h3>{t('sessions.cashMovements')}</h3><dl>{cashRows.map(([key,value])=><div key={key}><dt>{t('sessions.'+key)}</dt><dd>{value===null?'—':money(value)}</dd></div>)}</dl><small>{t('sessions.reconcileNote')}</small></section></div>
    <section><h3>{t('sessions.checkList')}</h3><label className="aw-session-check-search">{t('search')}<input type="search" value={search} onChange={event=>{setSearch(event.target.value);setPage(0);}}/></label>
      <div className="aw-session-checks">{filtered.slice(page*pageSize,(page+1)*pageSize).map(row=><details key={row.id} data-session-check><summary><span>{row.time} · #{row.number}</span><span>{t(row.payment)} · {money(row.amount)}</span></summary><p>{t('items.'+row.item)} × {row.quantity} · {money(row.amount)}</p></details>)}</div>
      {!filtered.length?<p>{t('noMatches')}</p>:null}<Pagination page={page} pages={Math.max(1,Math.ceil(filtered.length/pageSize))} onChange={setPage}/>
    </section>
  </div>;
}
