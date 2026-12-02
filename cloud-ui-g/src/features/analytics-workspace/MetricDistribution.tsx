import type { DetailNode, Metric } from './demoModel';
import { chartFraction } from './chartMath';
import { useAnalyticsLabels } from './presentation';

/** Заполненный сектор совпадает с областью наведения, включая внутренний вырез и зазоры. */
function sectorPath(start:number,end:number){
  const point=(radius:number,angle:number)=>`${180+radius*Math.cos(angle)},${180+radius*Math.sin(angle)}`;
  const large=end-start>Math.PI?1:0;
  return `M${point(145,start)} A145,145 0 ${large} 1 ${point(145,end)} L${point(94,end)} A94,94 0 ${large} 0 ${point(94,start)} Z`;
}

/** Общая геометрия колец и категорий; источник и точные суммы задаёт вызывающий экран. */
export default function MetricDistribution({parts,total,previous,metric,view,compare,active,onActivate,onLeave,editing,center,color,onCenter}:{parts:DetailNode[];total:bigint;previous:bigint|null;metric:Metric;view:'rings'|'charts';compare:boolean;active:string|null;onActivate:(node:DetailNode,metric:Metric,element:Element,point?:{x:number;y:number},immediate?:boolean)=>void;onLeave:()=>void;editing:boolean;center:string;color:(node:DetailNode,index:number)=>string;onCenter:(element:Element)=>void}){
  const {t,money,percent,change}=useAnalyticsLabels();
  const delta=previous===null?null:change(total,previous);
  const negative=parts.some(part=>part.amount<0n),max=parts.reduce((value,part)=>part.amount>value?part.amount:value,0n);
  let offset=-Math.PI/2;
  const focusPopup=()=>requestAnimationFrame(()=>{(document.querySelector('[data-category-popup] .aw-popup-close') as HTMLElement|null)?.focus();});
  const callbacks=(node:DetailNode)=>({onPointerEnter:(event:React.PointerEvent<Element>)=>onActivate(node,metric,event.currentTarget,{x:event.clientX,y:event.clientY}),onPointerLeave:onLeave,onFocus:(event:React.FocusEvent<Element>)=>onActivate(node,metric,event.currentTarget),onClick:(event:React.MouseEvent<Element>)=>{onActivate(node,metric,event.currentTarget,{x:event.clientX,y:event.clientY},true);if(event.detail===0)focusPopup();}});
  if(view==='charts'||negative)return <article className="aw-distribution aw-category-chart" data-metric-chart={metric}>
    <h2 style={{color:center}}>{t(metric)}</h2><strong data-metric-total>{money(total)}</strong>{compare?<span className="aw-note">{delta===null?t('noComparison'):percent(delta)+' · '+t('previous')}</span>:null}
    {negative?<p className="aw-note">{t('negative')}</p>:null}
    <div className="aw-category-bars">{parts.map((node,index)=><button key={node.id} {...callbacks(node)} className={active&&active!==node.id?'is-muted':''} style={{'--aw-sector':color(node,index)} as React.CSSProperties}>
      <span>{t(node.label)}</span><b>{money(node.amount)}</b><i style={{width:Math.max(1,chartFraction(node.amount<0n?-node.amount:node.amount,max)*100)+'%'}}/></button>)}</div>
    {!parts.length?<p>{t('empty')}</p>:null}
  </article>;
  return <article className="aw-distribution" data-analytics-ring={metric}>
    <svg viewBox="0 0 360 360" role="group" aria-label={t(metric)}>
      <circle cx="180" cy="180" r="96" fill="var(--ui-bg)"/><circle cx="180" cy="180" r="119.5" fill="none" stroke="var(--ui-border)" strokeWidth="51"/>
      {parts.map((node,index)=>{const angle=chartFraction(node.amount,total)*2*Math.PI,start=offset;offset+=angle;
        return <path key={node.id} className={'aw-sector '+(active&&active!==node.id?'is-muted':'')} d={sectorPath(start,start+Math.max(0,angle-3/119.5))} fill={color(node,index)} tabIndex={0} role="button" aria-label={t(node.label)+' · '+money(node.amount)} aria-haspopup="dialog" {...callbacks(node)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onActivate(node,metric,event.currentTarget,undefined,true);if(!editing)focusPopup();}}}><title>{t(node.label)+' · '+money(node.amount)}</title></path>;
      })}
      <text x="180" y="151" textAnchor="middle" fill={center} className="aw-ring-label">{t(metric)}</text>
      {editing?<circle data-color-center={metric} cx="180" cy="180" r="86" fill="transparent" role="button" aria-label={t(metric)+' · '+t('centerColor')} tabIndex={0} onClick={event=>onCenter(event.currentTarget)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onCenter(event.currentTarget);}}}/>:null}
      {!editing?<text x="180" y="185" textAnchor="middle" className="aw-ring-total" data-metric-total textLength={money(total).length>16?160:undefined} lengthAdjust="spacingAndGlyphs" style={{fontSize:money(total).length>16?17:21}}>{money(total)}</text>:<text x="180" y="198" textAnchor="middle" fill={center} className="aw-ring-context">{t('centerColor')}</text>}
      {compare&&!editing?<><text x="180" y="214" textAnchor="middle" fill={center} className="aw-ring-change">{delta===null?'—':(delta>0?'+':'')+percent(delta)}</text><text x="180" y="235" textAnchor="middle" className="aw-ring-context">{t('previous')}</text></>:null}
    </svg>
    {!parts.length?<p className="aw-note">{t('empty')}</p>:null}
  </article>;
}
