import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Popover from '../../shared/ui/Popover';
import { useAnalyticsLabels } from './presentation';

export default function PeriodPicker({presets,active,onChoose}:{presets:string[];active:string;onChoose:(preset:string)=>void}){
  const {t}=useAnalyticsLabels(),[open,setOpen]=useState(false),ref=useRef<HTMLButtonElement>(null),id=useId();
  useEffect(()=>{if(open){const frame=requestAnimationFrame(()=>(document.getElementById(id)?.querySelector('[aria-checked="true"]') as HTMLElement|null)?.focus());return()=>cancelAnimationFrame(frame);}},[open,id]);
  return <div className="aw-period-control"><span>{t('presets')}</span><button type="button" ref={ref} data-period-picker aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen(value=>!value)}>{t(active)}<ChevronDown size={14}/></button><Popover id={id} open={open} anchorRef={ref} onClose={()=>setOpen(false)} role="menu" className="aw-appearance-menu">{[...presets,'custom'].map(preset=><button type="button" key={preset} role="menuitemradio" aria-checked={active===preset} onClick={()=>{setOpen(false);ref.current?.focus();onChoose(preset);}}>{t(preset)}</button>)}</Popover></div>;
}
