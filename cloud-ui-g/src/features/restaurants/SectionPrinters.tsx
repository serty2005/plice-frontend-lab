import { useEffect, useState } from 'react';
import { listSectionPrintRoutes, type SectionPrintRoute } from '../printing';
import { useI18n } from '../../shared/i18n/I18nProvider';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';

/** Показывает последнее принятое назначение по каждому Edge; редактирование остаётся на Edge. */
export default function SectionPrinters({restaurantId,sectionId}:{restaurantId:string;sectionId:string}){
 const {t,locale}=useI18n();
 const [routes,setRoutes]=useState<SectionPrintRoute[]|null>(null);
 const [error,setError]=useState<unknown>(null);
 useEffect(()=>{
  let current=true;setRoutes(null);setError(null);
  void listSectionPrintRoutes(restaurantId).then(rows=>{if(current)setRoutes(rows.filter(row=>row.section_id===sectionId));}).catch(next=>{if(current)setError(next);});
  return()=>{current=false;};
 },[restaurantId,sectionId]);
 const edges=new Map<string,SectionPrintRoute[]>();
 for(const route of routes??[]){const rows=edges.get(route.node_device_id)??[];rows.push(route);edges.set(route.node_device_id,rows);}
 return <div className="space-y-2 rounded-lg border border-pos-border p-3" aria-label={t('sectionPrinters.title')}>
  <p className="text-sm font-medium">{t('sectionPrinters.title')}</p>
  <p className="text-xs text-pos-text-muted">{t('sectionPrinters.edgeOnly')}</p>
  {error?<SafeErrorBanner error={error}/>:routes===null?<p className="text-sm">{t('common.loading')}</p>:edges.size===0?<p className="text-sm text-pos-text-muted">{t('sectionPrinters.empty')}</p>:[...edges].map(([id,rows])=><div key={id} className="text-sm">
    <p>{t('sectionPrinters.title')}: {rows[0].edge_name} → {rows.map(row=>`${row.printer_name}${row.is_active?'':` (${t('sectionPrinters.inactive')})`}`).join(', ')}</p>
    <p className="text-xs text-pos-text-muted">{t('sectionPrinters.synced')}: {new Date(rows.reduce((last,row)=>row.cloud_received_at>last?row.cloud_received_at:last,'')).toLocaleString(locale)}</p>
  </div>)}
 </div>;
}
