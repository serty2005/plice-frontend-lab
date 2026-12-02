import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatExactMoney } from '../finance';
import { createContext, useContext } from 'react';
import { ratio } from './chartMath';

/** Валюта графика приходит из серверного профиля; preview использует IDR. */
export const AnalyticsCurrencyContext = createContext({ code: 'IDR', digits: 0 });

export function useAnalyticsLabels() {
  const { t, locale }=useI18n();
  const currency=useContext(AnalyticsCurrencyContext);
  return {t:(key:string)=>key.startsWith('name:')?key.slice(5):t('analyticsWorkspace.'+key),locale,
    money:(value:bigint)=>formatExactMoney(value.toString(),currency.code,currency.digits,locale),
    compact:(value:bigint)=>new Intl.NumberFormat(locale,{notation:'compact',maximumFractionDigits:1}).format(value),
    percent:(value:number|null)=>value===null?'—':new Intl.NumberFormat(locale,{maximumFractionDigits:1,minimumFractionDigits:1}).format(value)+'%',
    change:(current:bigint,previous:bigint)=>previous===0n?null:ratio(current-previous,previous<0n?-previous:previous),
  };
}
export const metricColors={profit:'var(--ui-success)',costs:'var(--ui-warning)',revenue:'var(--ui-accent)'};
export const sectorColors={profit:['#0B7F7F','#449B88','#6D9E8C','#8CC49A'],costs:['#9A5B00','#A17631','#B3955F','#8D8871','#557D75'],revenue:['var(--ui-accent)','#24B7B0','#8CC49A','#557D75']};
export const pliceColorSwatches=['#0B7F7F','#0FA3A3','#24B7B0','#8CC49A','#557D75','#2E7A4B','#9A5B00','#B42D2D','#1F2426','#5E6867','#94A09E','#DDE3E1'];

/** Цветовая палитра показывает HEX текущей темы, а не имя CSS-токена. */
export function resolveChartColor(value:string){
  const token=/^var\((--ui-[a-z-]+)\)$/.exec(value);
  return token?getComputedStyle(document.documentElement).getPropertyValue(token[1]).trim()||'#0B7F7F':value;
}

export function downloadFile(body: Blob,filename:string){const url=URL.createObjectURL(body);const link=document.createElement('a');link.href=url;link.download=filename;link.click();globalThis.setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function csvCell(value:string){return '"'+(/^[=+@\-]/.test(value)?"'"+value:value).replaceAll('"','""')+'"';}
export function downloadCsv(rows:string[][],filename:string){downloadFile(new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),filename);}
/** Отдельное изображение не наследует тему страницы: закрепляем видимые SVG-стили. */
function copyChartStyles(source:SVGSVGElement,clone:SVGSVGElement){
  const originals=[source,...source.querySelectorAll<SVGElement>('*')];
  const copies=[clone,...clone.querySelectorAll<SVGElement>('*')];
  originals.forEach((element,index)=>{
    const style=getComputedStyle(element);
    for(const property of ['fill','stroke','stroke-width','font-family','font-size','font-weight','letter-spacing','color','opacity'])copies[index].style.setProperty(property,style.getPropertyValue(property));
  });
}
/** PNG содержит график, заголовок, scope и выбранные серии из его SVG. */
export async function chartPng(svg:SVGSVGElement):Promise<Blob>{
  const clone=svg.cloneNode(true) as SVGSVGElement;clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
  copyChartStyles(svg,clone);
  clone.setAttribute('width','1200');clone.setAttribute('height','480');
  const data=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'});
  const url=URL.createObjectURL(data);
  try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=480;
    const context=canvas.getContext('2d');if(!context)throw new Error('CANVAS_UNAVAILABLE');context.drawImage(image,0,0,1200,480);
    return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG_UNAVAILABLE')),'image/png'));
  }finally{URL.revokeObjectURL(url);}
}
