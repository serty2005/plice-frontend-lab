import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { NavigationItem } from './navigation';
import type { CloudRouteId } from './routes';
import { useI18n } from '../shared/i18n/I18nProvider';
import Modal from '../shared/ui/Modal';

type Props={open:boolean;onClose:()=>void;items:NavigationItem[];onNavigate:(route:CloudRouteId)=>void};

/** Поиск открывает разрешённую область и сохраняет явный контекст; клавиатура работает при пустой выдаче. */
export default function CommandPalette({open,onClose,items,onNavigate}:Props){
 const {t}=useI18n();const [query,setQuery]=useState('');const [index,setIndex]=useState(0);
 useEffect(()=>{if(open){setQuery('');setIndex(0);}},[open]);
 const results=useMemo(()=>items.filter((item)=>t(item.labelKey).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),[items,query,t]);
 const selected=Math.min(index,Math.max(0,results.length-1));
 const activate=(route:CloudRouteId)=>{onClose();onNavigate(route);};
 return <Modal open={open} title={t('workspace.search')} closeLabel={t('common.close')} onClose={onClose} width="lg">
  <div className="flex items-center gap-2"><Search className="h-4 w-4 shrink-0 text-pos-text-secondary"/><input role="combobox" aria-label={t('workspace.search')} aria-controls="cloud-command-options" aria-expanded="true" aria-activedescendant={results.length?`cloud-command-${selected}`:undefined} value={query} onChange={(event)=>{setQuery(event.target.value);setIndex(0);}} className="ui-input" onKeyDown={(event)=>{
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(results.length)setIndex((selected+(event.key==='ArrowDown'?1:-1)+results.length)%results.length);}
   if(event.key==='Enter'&&results[selected]){event.preventDefault();activate(results[selected].route.id);}
  }}/></div>
  <div role="listbox" id="cloud-command-options" className="ui-command-results">{results.map((item,i)=><button key={item.route.id} id={`cloud-command-${i}`} type="button" role="option" aria-selected={i===selected} className="ui-command-option" onMouseEnter={()=>setIndex(i)} onClick={()=>activate(item.route.id)}>{t(item.labelKey)}</button>)}{!results.length?<p className="py-6 text-center text-pos-text-secondary">{t('workspace.noResults')}</p>:null}</div>
  <p className="text-xs text-pos-text-secondary">{t('workspace.keyboardHint')}</p>
 </Modal>;
}
