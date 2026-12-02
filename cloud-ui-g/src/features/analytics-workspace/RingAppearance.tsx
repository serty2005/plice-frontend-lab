import { useEffect, useId, useRef, useState } from 'react';
import { Settings, ChartColumn, Donut } from 'lucide-react';
import Popover from '../../shared/ui/Popover';
import type { Metric } from './demoModel';
import { metricColors, sectorColors, useAnalyticsLabels, pliceColorSwatches, resolveChartColor } from './presentation';

const storageKey='plice.analytics.colors.v1';
export function useRingAppearance(){
  const [colors,setColors]=useState<Record<string,string>>(()=>{
    try{const parsed:unknown=JSON.parse(localStorage.getItem(storageKey)??'{}');
      if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};
      return Object.fromEntries(Object.entries(parsed).filter(([key,value])=>/^(profit|costs|revenue):[a-zA-Z0-9_-]+$/.test(key)&&typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)));
    }catch{return {};}
  });
  const save=(next:Record<string,string>)=>{setColors(next);try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{/* Настройка работает и без localStorage. */}};
  return {center:(metric:Metric)=>colors[metric+':center']??metricColors[metric],sector:(metric:Metric,id:string,index:number)=>colors[metric+':'+id]??sectorColors[metric][index%sectorColors[metric].length],set:(key:string,color:string)=>{if(/^#[0-9a-f]{6}$/i.test(color))save({...colors,[key]:color});},reset:()=>save({})};
}

export function AppearanceSettings({view,onView,editing,onEdit,onReset}:{view:'rings'|'charts';onView:(view:'rings'|'charts')=>void;editing:boolean;onEdit:(value:boolean)=>void;onReset:()=>void}){
  const {t}=useAnalyticsLabels(),[open,setOpen]=useState(false),ref=useRef<HTMLButtonElement>(null),id=useId();
  useEffect(()=>{if(open){const frame=requestAnimationFrame(()=>document.getElementById(id)?.querySelector('button')?.focus());return()=>cancelAnimationFrame(frame);}},[open,id]);
  const target=view==='rings'?'charts':'rings';
  return <><button className="aw-icon-button" aria-label={t('toggleView')+': '+t(target)} title={t(target)} onClick={()=>{onEdit(false);onView(target);setOpen(false);}}>{target==='rings'?<Donut size={18}/>:<ChartColumn size={18}/>}</button><button className="aw-icon-button" ref={ref} aria-label={t('settings')} aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Settings size={18}/></button>
    <Popover id={id} open={open} anchorRef={ref} onClose={()=>setOpen(false)} align="end" className="aw-appearance-menu">{editing?<button onClick={()=>{onEdit(false);setOpen(false);}}>{t('finishColors')}</button>:null}<button onClick={()=>{onView('rings');onEdit(true);setOpen(false);}}>{t('colors')}</button><button onClick={()=>{onReset();setOpen(false);}}>{t('resetColors')}</button></Popover>
  </>;
}

export function ColorPalette({label,color,onChange,onClose,left,top}:{label:string;color:string;onChange:(color:string)=>void;onClose:()=>void;left:number;top:number}){
  const {t}=useAnalyticsLabels(),panel=useRef<HTMLElement>(null);
  const displayedColor=resolveChartColor(color);
  useEffect(()=>{panel.current?.querySelector('button')?.focus({preventScroll:true});},[label]);
  return <div className="aw-popovers" data-ring-popovers style={{'--aw-popup-left':left+'px','--aw-popup-top':top+'px'} as React.CSSProperties}><section className="aw-category-popup" data-color-palette ref={panel} role="dialog" aria-label={label} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose();}}}><header><h3>{label}</h3><button className="aw-popup-close" aria-label={t('close')} onClick={onClose}>×</button></header><div className="aw-color-swatches">{pliceColorSwatches.map(value=><button key={value} aria-label={value} aria-pressed={displayedColor.toLowerCase()===value.toLowerCase()} style={{background:value}} onClick={()=>onChange(value)}/>)}</div><label className="aw-color-custom">{t('chooseColor')}<input type="color" value={displayedColor} onChange={event=>onChange(event.target.value)}/><code>{displayedColor}</code></label></section></div>;
}
