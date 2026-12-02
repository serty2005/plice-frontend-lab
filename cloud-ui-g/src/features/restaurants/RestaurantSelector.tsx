import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Restaurant } from '../organization';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Popover from '../../shared/ui/Popover';

type Props = { restaurants: Restaurant[]; status: 'idle'|'loading'|'ready'|'blocked'; error: unknown; selectedRestaurantId: string; onSelectRestaurant: (id: string) => void; onRetry: () => void };

/** Явный network/restaurant context в header; disabled состояние не подставляет первый ресторан. */
export default function RestaurantSelector({ restaurants,status,selectedRestaurantId,onSelectRestaurant,onRetry }: Props) {
 const { t }=useI18n(); const [open,setOpen]=useState(false); const ref=useRef<HTMLButtonElement>(null);
 const selected=restaurants.find((restaurant)=>restaurant.id===selectedRestaurantId);
 const label=selected?.name??t('restaurants.selectorAll');
 const select=(id:string)=>{onSelectRestaurant(id);setOpen(false);};
 return <>
  <button ref={ref} type="button" className="ui-header-button ui-header-context min-w-0" aria-label={`${t('restaurants.sidebarLabel')}: ${label}`} aria-haspopup="listbox" aria-expanded={open} disabled={status==='loading'} onClick={()=>status==='blocked'?onRetry():setOpen((value)=>!value)}>
   <span className="max-w-[220px] truncate">{status==='blocked'?t('ui.retry'):label}</span>{selected?<span className="hidden rounded border border-white/20 px-1 font-mono text-[11px] text-[var(--ui-header-muted)] md:inline">{selected.currency}</span>:null}{status==='loading'?<RefreshCw className="h-3.5 w-3.5 animate-spin"/>:<ChevronDown className="h-3.5 w-3.5 shrink-0"/>}
  </button>
  <Popover open={open} anchorRef={ref} onClose={()=>setOpen(false)} role="listbox" className="ui-popover" >
   <button type="button" role="option" aria-selected={!selectedRestaurantId} className="ui-menu-item" onClick={()=>select('')}><span className="flex-1">{t('restaurants.selectorAll')}</span>{!selectedRestaurantId?<Check className="h-4 w-4"/>:null}</button>
   <div className="my-1 border-t border-pos-border" />
   {restaurants.filter((restaurant)=>restaurant.status!=='archived').map((restaurant)=><button type="button" role="option" aria-selected={restaurant.id===selectedRestaurantId} className="ui-menu-item" key={restaurant.id} onClick={()=>select(restaurant.id)}><span className="flex-1">{restaurant.name}</span><span className="font-mono text-xs text-pos-text-secondary">{restaurant.currency}</span>{restaurant.id===selectedRestaurantId?<Check className="h-4 w-4"/>:null}</button>)}
   {!restaurants.length?<p className="px-4 py-2 text-pos-text-secondary">{t('entityLookup.empty')}</p>:null}
  </Popover>
 </>;
}
