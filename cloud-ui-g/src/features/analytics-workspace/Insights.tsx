import {ratio,type Snapshot} from './demoModel';
import {useAnalyticsLabels} from './presentation';

export default function Insights({snapshot,compare}:{snapshot:Snapshot;compare:boolean}){
  const {t,money,percent,change}=useAnalyticsLabels();
  const leader=snapshot.restaurants.reduce<typeof snapshot.restaurants[number]|null>((current,row)=>!current||row.revenue>current.revenue?row:current,null);
  return <aside className="aw-panel aw-insights"><h2>{t('insights')}</h2><p className="aw-note">{snapshot.range.from} — {snapshot.range.to}</p>
    <article><span>{t('margin')}</span><strong>{percent(ratio(snapshot.totals.profit,snapshot.totals.revenue))}</strong><p>{t('operating')}: {money(snapshot.totals.profit)}</p></article>
    {compare?<article><span>{t('growth')}</span><strong>{percent(change(snapshot.totals.revenue,snapshot.previous.revenue))}</strong><p>{t('previous')}: {money(snapshot.previous.revenue)}</p></article>:null}
    {leader?<article><span>{t('leader')}</span><strong>{leader.name}</strong><p>{money(leader.revenue)} · {percent(ratio(leader.revenue,snapshot.totals.revenue))}</p></article>:null}
    <article><span>{t('costShare')}</span><strong>{percent(ratio(snapshot.totals.costs,snapshot.totals.revenue))}</strong><p>{t('costs')}: {money(snapshot.totals.costs)}</p></article>
  </aside>;
}
