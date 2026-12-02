import { useEffect, useRef, useState, type ReactNode, type PointerEvent, type FocusEvent, type MouseEvent, type KeyboardEvent } from 'react';
import CategoryPopover, { type PopoverSelection } from './CategoryPopover';
import { revenueDetails, type DetailNode, type Range, type Sale, type Snapshot } from './demoModel';

export type RevenueTarget={key:string;title:string;color:string;range:Range;filter:(sale:Sale)=>boolean;category?:boolean};
export type RevenueInspector={
  inspect:(target:RevenueTarget,element:Element,point?:{x:number;y:number},immediate?:boolean)=>void;
  leave:()=>void;
  mark:(target:RevenueTarget)=>{
    tabIndex:number;role:'button';'aria-haspopup':'dialog';className:string;
    onPointerEnter:(event:PointerEvent<SVGElement>)=>void;onPointerLeave:()=>void;
    onFocus:(event:FocusEvent<SVGElement>)=>void;onClick:(event:MouseEvent<SVGElement>)=>void;onKeyDown:(event:KeyboardEvent<SVGElement>)=>void;
  };
};

/** Учитываем масштаб SVG и поля preserveAspectRatio при выборе точки отрезка. */
export function nearestChartIndex(element:SVGElement,clientX:number,clientY:number,count:number,origin:number,step:number){
  const svg=element.ownerSVGElement,matrix=svg?.getScreenCTM();
  if(!svg||!matrix)return 0;
  const point=svg.createSVGPoint();point.x=clientX;point.y=clientY;
  return Math.max(0,Math.min(count-1,Math.round((point.matrixTransform(matrix.inverse()).x-origin)/step)));
}

/** Графики выручки используют ту же карточку состава и правила закрытия, что кольца. */
export default function RevenueInspection({snapshot,children}:{snapshot:Snapshot;children:(inspector:RevenueInspector)=>ReactNode}){
  const host=useRef<HTMLDivElement>(null),selection=useRef<PopoverSelection|null>(null);
  const [selected,setSelected]=useState<PopoverSelection|null>(null);
  const cache=useRef(new Map<string,{node:DetailNode;total:bigint}>());
  const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null),switchTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const pointer=useRef<{x:number;y:number}|null>(null),pending=useRef<PopoverSelection|null>(null);
  const touch=useRef(false),keyboard=useRef(false),restoring=useRef(false);
  const blocked=useRef<Element|null>(null);
  const cancelClose=()=>{if(closeTimer.current)clearTimeout(closeTimer.current);};
  const cancelSwitch=()=>{if(switchTimer.current)clearTimeout(switchTimer.current);pending.current=null;};
  const show=(next:PopoverSelection)=>{selection.current=next;setSelected(next);};
  const hide=(focus=false)=>{
    const trigger=selection.current?.trigger;cancelClose();cancelSwitch();selection.current=null;setSelected(null);
    if(focus&&trigger?.isConnected){restoring.current=true;(trigger as HTMLElement).focus?.({preventScroll:true});requestAnimationFrame(()=>{restoring.current=false;});}
  };
  const leave=()=>{blocked.current=null;cancelClose();cancelSwitch();if(!touch.current)closeTimer.current=setTimeout(()=>{if(!keyboard.current||!host.current?.contains(document.activeElement))hide();},500);};
  const defer=(next:PopoverSelection)=>{if(switchTimer.current)clearTimeout(switchTimer.current);pending.current=next;switchTimer.current=setTimeout(()=>{if(pending.current)show(pending.current);pending.current=null;},180);};
  useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current);if(switchTimer.current)clearTimeout(switchTimer.current);},[]);
  useEffect(()=>{
    const outside=(event:globalThis.PointerEvent)=>{
      if(event.target instanceof Element){const panel=event.target.closest('[data-category-popup],[data-category-explanation]');if((!panel||!host.current?.contains(panel))&&selection.current){blocked.current=event.target.closest('[data-revenue-mark],[data-revenue-line]');hide();}}
    };
    document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
  });
  const reveal=(withPointer:boolean)=>requestAnimationFrame(()=>{
    if(touch.current||!withPointer)host.current?.querySelector('[data-ring-popovers]')?.scrollIntoView({block:'nearest'});
    if(!touch.current&&!withPointer)(host.current?.querySelector('.aw-popup-close') as HTMLElement|null)?.focus({preventScroll:true});
  });
  const inspect:RevenueInspector['inspect']=(target,element,point,immediate=false)=>{
    cancelClose();if(restoring.current)return;
    if(blocked.current===element){if(immediate)blocked.current=null;return;}
    if(point&&pointer.current&&Math.hypot(point.x-pointer.current.x,point.y-pointer.current.y)>1)keyboard.current=false;
    if(selection.current?.node.id===target.key){cancelSwitch();if(immediate)reveal(Boolean(point));return;}
    let data=cache.current.get(target.key);
    if(!data){
      const interval=snapshot.sales.filter(sale=>sale.date>=target.range.from&&sale.date<=target.range.to);
      const facts=interval.filter(target.filter),ids=[...new Set(facts.map(sale=>sale.restaurant))];
      const parts=revenueDetails(facts,ids),amount=facts.reduce((sum,sale)=>sum+sale.revenue,0n);
      data={node:target.category&&parts.length===1?{...parts[0],id:target.key}:{id:target.key,label:'revenue',amount,children:parts,description:'revenueDescription'},total:interval.reduce((sum,sale)=>sum+sale.revenue,0n)};
      cache.current.set(target.key,data);
    }
    const box=host.current?.getBoundingClientRect(),area=element.closest('[data-inspection-area]')?.getBoundingClientRect(),mark=element.getBoundingClientRect();
    const next:PopoverSelection={...data,metric:'revenue',title:target.title,color:target.color,trigger:element,context:target.range.from+' — '+target.range.to,left:box?Math.max(0,Math.min(mark.left+mark.width/2-box.left-160,box.width-380)):0,top:box&&area?area.bottom-box.top:0};
    if(point&&!immediate&&selection.current&&pointer.current&&point.y>pointer.current.y+1){defer(next);return;}
    cancelSwitch();show(next);
    if(immediate)reveal(Boolean(point));
  };
  const mark:RevenueInspector['mark']=target=>({tabIndex:0,role:'button','aria-haspopup':'dialog',className:'aw-inspect-mark',
    onPointerEnter:event=>inspect(target,event.currentTarget,{x:event.clientX,y:event.clientY}),onPointerLeave:leave,
    onFocus:event=>inspect(target,event.currentTarget),onClick:event=>inspect(target,event.currentTarget,{x:event.clientX,y:event.clientY},true),
    onKeyDown:event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();inspect(target,event.currentTarget,undefined,true);}},
  });
  return <div className="aw-revenue-inspection" ref={host}
    onPointerDownCapture={event=>{touch.current=event.pointerType==='touch';keyboard.current=false;}}
    onKeyDownCapture={()=>{keyboard.current=true;cancelClose();}} onFocusCapture={cancelClose}
    onBlurCapture={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))leave();}}
    onPointerLeave={leave} onPointerMove={event=>{
      if(event.pointerType!=='touch'&&pointer.current&&Math.hypot(event.clientX-pointer.current.x,event.clientY-pointer.current.y)>1){keyboard.current=false;touch.current=false;}
      if(event.target instanceof Element&&event.target.closest('[data-ring-popovers]'))cancelSwitch();
      else if(pending.current&&(!pointer.current||event.clientY>=pointer.current.y-2))defer(pending.current);
      pointer.current={x:event.clientX,y:event.clientY};
    }}>
    {children({inspect,leave,mark})}
    {selected?<CategoryPopover key={selected.node.id} selection={selected} onEnter={()=>{cancelClose();cancelSwitch();}} onLeave={leave} onClose={()=>hide(true)}/>:null}
  </div>;
}
