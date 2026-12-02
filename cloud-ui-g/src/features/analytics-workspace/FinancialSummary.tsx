import { useEffect, useRef, useState } from 'react';
import type { DetailNode, Metric, Snapshot } from './demoModel';
import { chartFraction, buildDemoSnapshot } from './demoModel';
import CategoryPopover, {type PopoverSelection} from './CategoryPopover';
import { useAnalyticsLabels } from './presentation';
import { AppearanceSettings, ColorPalette, useRingAppearance } from './RingAppearance';
import MetricComparisonChart, {type InspectMetric} from './MetricComparisonChart';
import AnalyticsExportDialog from './AnalyticsExportDialog';
import MetricDistribution from './MetricDistribution';

export default function FinancialSummary({snapshot,view,onView,compare}:{snapshot:Snapshot;view:'rings'|'charts';onView:(view:'rings'|'charts')=>void;compare:boolean}) {
  const {t}=useAnalyticsLabels();
  const appearance=useRingAppearance();
  const [editing,setEditing]=useState(false),[palette,setPalette]=useState<{metric:Metric;node?:DetailNode;left:number;top:number;trigger:Element}|null>(null);
  const [selected,setSelected]=useState<PopoverSelection|null>(null);
  const [active,setActive]=useState<{metric:Metric;id:string}|null>(null);
  const selectedRef=useRef(selected);selectedRef.current=selected;
  const groupRef=useRef<HTMLDivElement|null>(null);
  const inspectionCache=useRef(new Map<string,Snapshot>());
  const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const switchTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const pending=useRef<PopoverSelection|null>(null);
  const pointer=useRef<{x:number;y:number}|null>(null);
  const blockedActivation=useRef<Element|null>(null);
  const restore=useRef(false),keyboard=useRef(false),touch=useRef(false);
  const cancelClose=()=>{if(closeTimer.current)clearTimeout(closeTimer.current);};
  const cancelSwitch=()=>{if(switchTimer.current)clearTimeout(switchTimer.current);pending.current=null;};
  const show=(next:PopoverSelection)=>{selectedRef.current=next;setSelected(next);};
  const hide=(returnFocus=false)=>{
    const trigger=selectedRef.current?.trigger;
    cancelClose();cancelSwitch();selectedRef.current=null;setSelected(null);setActive(null);
    if(returnFocus&&trigger?.isConnected){restore.current=true;(trigger as HTMLElement).focus?.();requestAnimationFrame(()=>{restore.current=false;});}
  };
  const scheduleClose=()=>{
    cancelClose();cancelSwitch();
    if(touch.current)return;
    closeTimer.current=setTimeout(()=>{
      if(!keyboard.current||!groupRef.current?.contains(document.activeElement))hide();
    },500);
  };
  const deferSwitch=(next:PopoverSelection)=>{
    if(switchTimer.current)clearTimeout(switchTimer.current);
    pending.current=next;
    switchTimer.current=setTimeout(()=>{if(pending.current){show(pending.current);pending.current=null;}},180);
  };
  useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current);if(switchTimer.current)clearTimeout(switchTimer.current);},[]);
  useEffect(()=>{
    const outside=(event:PointerEvent)=>{if(event.target instanceof Element&&!event.target.closest('[data-category-popup],[data-category-explanation],[data-color-palette]')){setPalette(null);if(selectedRef.current){blockedActivation.current=event.target.closest('.aw-sector,[data-inspect-mark]');hide();}}};
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  });
  const revealTouch=()=>{if(touch.current)requestAnimationFrame(()=>groupRef.current?.querySelector('[data-ring-popovers]')?.scrollIntoView({block:'nearest'}));};
  const activate=(node:DetailNode,metric:Metric,element:Element,point?:{x:number;y:number},immediate=false,source=snapshot)=>{
    cancelClose();if(restore.current)return;
    if(blockedActivation.current===element){if(immediate)blockedActivation.current=null;return;}
    if(point&&pointer.current&&Math.hypot(point.x-pointer.current.x,point.y-pointer.current.y)>1)keyboard.current=false;
    setActive(current=>current?.metric===metric&&current.id===node.id?current:{metric,id:node.id});
    if(editing){if(immediate)openColor(metric,element,node);return;}
    if(selectedRef.current?.node.id===node.id&&selectedRef.current.metric===metric){cancelSwitch();if(immediate)revealTouch();return;}
    const group=groupRef.current?.getBoundingClientRect(),ring=element.closest('.aw-distribution')?.getBoundingClientRect();
    const index=source.parts[metric].findIndex(part=>part.id===node.id),area=element.closest('[data-inspection-area]')?.getBoundingClientRect();
    const next:PopoverSelection={node,metric,total:source.totals[metric],color:index<0?appearance.center(metric):appearance.sector(metric,node.id,index),trigger:element,left:group?Math.max(0,Math.min((ring??element.getBoundingClientRect()).left-group.left+(ring??element.getBoundingClientRect()).width/2-160,group.width-380)):0,top:group&&area?area.bottom-group.top:0,context:index<0?source.range.from+' — '+source.range.to:undefined};
    if(point&&!immediate&&selectedRef.current&&pointer.current){
      // Переход вниз к окну сохраняет выбранный сектор, даже при пересечении соседних.
      if(Math.hypot(point.x-pointer.current.x,point.y-pointer.current.y)<1)return;
      if(point.y>pointer.current.y+1){deferSwitch(next);return;}
    }
    cancelSwitch();show(next);if(point)pointer.current=point;
    if(immediate){revealTouch();if(!point)requestAnimationFrame(()=>(groupRef.current?.querySelector('[data-category-popup] .aw-popup-close') as HTMLElement|null)?.focus());}
  };
  const openColor=(metric:Metric,element:Element,node?:DetailNode)=>{
    const group=groupRef.current?.getBoundingClientRect(),ring=element.closest('.aw-distribution')?.getBoundingClientRect();
    const area=element.closest('[data-inspection-area]')?.getBoundingClientRect();
    setPalette({metric,node,trigger:element,top:group&&area?area.bottom-group.top:0,left:group&&ring?Math.max(0,Math.min(ring.left-group.left+ring.width/2-160,group.width-380)):0});
  };
  const inspect:InspectMetric=(metric,range,element,point,immediate)=>{
    const key=range.from+'|'+range.to;
    let source=inspectionCache.current.get(key);
    if(!source){source=buildDemoSnapshot(range,snapshot.restaurants.map(row=>row.id));inspectionCache.current.set(key,source);}
    activate({id:'inspection-'+metric+'-'+key,label:metric,amount:source.totals[metric],children:source.parts[metric]},metric,element,point,immediate,source);
  };
  const leave=()=>{blockedActivation.current=null;setActive(null);scheduleClose();};
  const activeMetric=active?.id.startsWith('inspection-')?active.metric:null;
  return <section className="aw-panel aw-financial" aria-label={t('view')}>
    <div className="aw-section-head"><span className="aw-eyebrow">{editing?t('colorMode'):t('operating')+' · IDR'}</span><div className="aw-summary-actions"><AppearanceSettings view={view} onView={mode=>{hide();setPalette(null);onView(mode);}} editing={editing} onEdit={value=>{hide();setPalette(null);setEditing(value);}} onReset={appearance.reset}/><AnalyticsExportDialog snapshot={snapshot} onOpen={()=>{hide();setPalette(null);}}/></div></div>
    <div className="aw-ring-interaction" ref={groupRef} onPointerEnter={cancelClose} onPointerLeave={scheduleClose}
      onPointerDownCapture={event=>{keyboard.current=false;touch.current=event.pointerType==='touch';}}
      onKeyDownCapture={()=>{keyboard.current=true;cancelClose();}}
      onFocusCapture={cancelClose} onBlurCapture={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))scheduleClose();}}
      onPointerMove={event=>{
        if(event.pointerType!=='touch'&&pointer.current&&Math.hypot(event.clientX-pointer.current.x,event.clientY-pointer.current.y)>1){keyboard.current=false;touch.current=false;}
        if(event.target instanceof Element&&event.target.closest('[data-ring-popovers]'))cancelSwitch();
        else if(pending.current&&(!pointer.current||event.clientY>=pointer.current.y-2))deferSwitch(pending.current);
        pointer.current={x:event.clientX,y:event.clientY};
      }}>
      {view==='rings'?<div className="aw-rings-grid" data-inspection-area="rings">{(['profit','costs','revenue'] as const).map(metric=><MetricDistribution key={metric} parts={snapshot.parts[metric]} total={snapshot.totals[metric]} previous={snapshot.previous[metric]} metric={metric} view={view} compare={compare} active={active?.metric===metric&&!active.id.startsWith('inspection-')?active.id:null} onActivate={activate} onLeave={leave} editing={editing} center={appearance.center(metric)} color={(node,index)=>appearance.sector(metric,node.id,index)} onCenter={element=>openColor(metric,element)}/>)}</div>:<MetricComparisonChart snapshot={snapshot} compare={compare} color={appearance.center} onInspect={inspect} onLeave={leave} active={activeMetric}/>}
      <SummaryTrend snapshot={snapshot} color={appearance.center} onInspect={inspect} onLeave={leave} active={activeMetric}/>
      {selected?<CategoryPopover key={selected.metric+selected.node.id} selection={selected} onEnter={()=>{cancelClose();cancelSwitch();}} onLeave={scheduleClose} onClose={()=>hide(true)}/>:null}
      {palette?<ColorPalette label={palette.node?t(palette.node.label):t(palette.metric)+' · '+t('centerColor')} color={palette.node?appearance.sector(palette.metric,palette.node.id,snapshot.parts[palette.metric].findIndex(node=>node.id===palette.node?.id)):appearance.center(palette.metric)} left={palette.left} top={palette.top} onChange={color=>appearance.set(palette.metric+':'+(palette.node?.id??'center'),color)} onClose={()=>{const trigger=palette.trigger;setPalette(null);requestAnimationFrame(()=>(trigger as HTMLElement).focus?.({preventScroll:true}));}}/>:null}
    </div>
  </section>;
}


function SummaryTrend({snapshot,color,onInspect,onLeave,active}:{snapshot:Snapshot;color:(metric:Metric)=>string;onInspect:InspectMetric;onLeave:()=>void;active:Metric|null}){
  const {t,money,compact}=useAnalyticsLabels();
  const [hidden,setHidden]=useState<Metric[]>([]);
  const visible=(['profit','costs','revenue'] as const).filter(metric=>!hidden.includes(metric));
  const max=snapshot.daily.reduce((value,day)=>visible.reduce((v,metric)=>day[metric]>v?day[metric]:v,value),0n);
  const x=(i:number)=>60+i*1020/Math.max(1,snapshot.daily.length-1),y=(value:bigint)=>195-chartFraction(value,max)*145;
  const inspectDay=(metric:Metric,index:number,element:Element,point?:{x:number;y:number},immediate=false)=>{const day=snapshot.daily[index];if(day)onInspect(metric,{from:day.date,to:day.date},element,point,immediate);};
  const nearest=(element:SVGElement,clientX:number)=>{const box=element.ownerSVGElement!.getBoundingClientRect();return Math.max(0,Math.min(snapshot.daily.length-1,Math.round(((clientX-box.left)/box.width*1140-60)/1020*(snapshot.daily.length-1))));};
  return <div className="aw-summary-trend" data-inspection-area="lines"><div className="aw-section-head"><h3>{t('daily')}</h3><div className="aw-line-legend">{(['profit','costs','revenue'] as const).map(metric=>{const last=visible.length===1&&visible[0]===metric;return <button key={metric} style={{color:color(metric)}} aria-pressed={!hidden.includes(metric)} aria-disabled={last} title={last?t('keepOneSeries'):t(metric)} onClick={()=>{if(!last)setHidden(current=>current.includes(metric)?current.filter(id=>id!==metric):[...current,metric]);}}><i style={{background:color(metric),opacity:hidden.includes(metric)?.2:1}}/>{t(metric)}</button>;})}</div></div>
    <svg viewBox="0 0 1140 245" className="aw-summary-svg" role="group" aria-label={t('daily')}>
      {[0,1,2,3].map(tick=><g key={tick}><line x1="60" x2="1080" y1={50+tick*48.3} y2={50+tick*48.3} stroke="var(--ui-border)"/><text x="50" y={54+tick*48.3} textAnchor="end" fill="var(--ui-secondary)" fontSize="11">{compact(max*BigInt(3-tick)/3n)}</text></g>)}
      {visible.map(metric=><g key={metric} className={'aw-inspect-series '+(active&&active!==metric?'is-muted':'')}><polyline fill="none" stroke={color(metric)} strokeWidth="2.5" pointerEvents="none" points={snapshot.daily.map((day,index)=>`${x(index)},${y(day[metric])}`).join(' ')}/><polyline data-inspect-line={metric} data-inspect-mark fill="none" stroke="transparent" strokeWidth="10" points={snapshot.daily.map((day,index)=>`${x(index)},${y(day[metric])}`).join(' ')} onPointerEnter={event=>inspectDay(metric,nearest(event.currentTarget,event.clientX),event.currentTarget,{x:event.clientX,y:event.clientY})} onPointerMove={event=>inspectDay(metric,nearest(event.currentTarget,event.clientX),event.currentTarget,{x:event.clientX,y:event.clientY})} onPointerLeave={onLeave} onClick={event=>inspectDay(metric,nearest(event.currentTarget,event.clientX),event.currentTarget,{x:event.clientX,y:event.clientY},true)}/>{snapshot.daily.map((day,index)=><circle key={day.date} data-summary-point={metric} data-inspect-mark className="aw-inspect-mark" role="button" aria-label={t(metric)+' · '+day.date+' · '+money(day[metric])} cx={x(index)} cy={y(day[metric])} r="4" fill={color(metric)} tabIndex={0} onPointerEnter={event=>inspectDay(metric,index,event.currentTarget,{x:event.clientX,y:event.clientY})} onPointerLeave={onLeave} onFocus={event=>inspectDay(metric,index,event.currentTarget)} onClick={event=>inspectDay(metric,index,event.currentTarget,{x:event.clientX,y:event.clientY},true)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();inspectDay(metric,index,event.currentTarget,undefined,true);}}}/>)}</g>)}
      <text x="60" y="226" fill="var(--ui-secondary)" fontSize="12">{snapshot.range.from}</text><text x="1080" y="226" textAnchor="end" fill="var(--ui-secondary)" fontSize="12">{snapshot.range.to}</text>
    </svg>
  </div>;
}
