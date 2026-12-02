import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import Modal from '../../shared/ui/Modal';
import type { Snapshot } from './demoModel';
import type { AnalyticsReport } from './analyticsReport';
import { downloadFile, useAnalyticsLabels } from './presentation';

const formats=['txt','docx','xlsx','pdf'] as const;
type Format=typeof formats[number];
const mime:Record<Format,string>={txt:'text/plain;charset=utf-8',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pdf:'application/pdf'};
type Props = { onOpen: () => void } & (
  { snapshot: Snapshot; report?: never; scopeKey?: never; description?: never } |
  { snapshot?: never; report: AnalyticsReport; scopeKey: string; description: string }
);
export default function AnalyticsExportDialog({snapshot,report:liveReport,scopeKey,description,onOpen}:Props){
  const {t}=useAnalyticsLabels(),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
  const generation=useRef(0);
  useEffect(()=>()=>{generation.current++;},[scopeKey,snapshot]);
  const close=()=>{generation.current++;setOpen(false);setBusy(false);};
  const run=async(format:Format)=>{
    const request=++generation.current;setBusy(true);setError(false);
    try{
      const api=await import('./analyticsExport');
      const report=snapshot?api.buildAnalyticsReport(snapshot,t):liveReport,stem=snapshot?`plice-analytics-${snapshot.range.from}-${snapshot.range.to}`:`plice-sales-${scopeKey}`;
      const data=format==='txt'?new TextEncoder().encode(api.renderText(report)):format==='docx'?api.renderDocx(report):format==='xlsx'?api.renderXlsx(report):await api.renderPdf(report);
      if(request!==generation.current)return;
      downloadFile(new Blob([new Uint8Array(data).buffer],{type:mime[format]}),stem+'.'+format);
      setBusy(false);
    }catch{if(request===generation.current){setBusy(false);setError(true);}}
  };
  return <><button className="aw-icon-button" aria-label={t('exportAll')} onClick={()=>{onOpen();setOpen(true);setError(false);}}><Download size={18}/></button><Modal open={open} title={t('exportAll')} closeLabel={t('close')} onClose={close} width="md"><div className="aw-export-dialog"><p>{snapshot?t('exportDescription'):description}</p>{snapshot?<><p>{snapshot.range.from} — {snapshot.range.to} · IDR</p><p>{snapshot.restaurants.map(row=>row.name).join(', ')}</p></>:liveReport.meta.slice(0,2).map((line,index)=><p key={index}>{line}</p>)}<div role="group" aria-label={t('formats')} className="aw-export-formats">{formats.map(format=><button key={format} disabled={busy} onClick={()=>void run(format)}>{format==='docx'?'Word':format==='xlsx'?'Excel':format.toUpperCase()}</button>)}</div>{error?<p role="alert">{t('exportFailed')}</p>:null}<span role="status">{busy?t('exportBusy'):''}</span></div></Modal></>;
}
