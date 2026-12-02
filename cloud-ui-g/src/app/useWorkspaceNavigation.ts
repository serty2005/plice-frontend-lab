import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigationGuard } from '../shared/navigation/DraftGuard';
import { readWorkspaceLocation, workspaceUrl, type WorkspaceLocation } from './routes';

type HistoryState = { cloudWorkspaceIndex?: number };

/** Browser history возвращается к текущему entry до dirty confirmation; cancel сохраняет URL и форму. */
export function useWorkspaceNavigation() {
 const [location,setLocation]=useState<WorkspaceLocation>(()=>readWorkspaceLocation()); const current=useRef(location); current.current=location;
 const index=useRef((window.history.state as HistoryState|null)?.cloudWorkspaceIndex??0);
 const guard=useNavigationGuard(); const guardRef=useRef(guard);guardRef.current=guard;
 const restoring=useRef<{target:WorkspaceLocation;targetIndex:number;delta:number}|null>(null); const bypass=useRef(false);
 useEffect(()=>{
  window.history.replaceState({...window.history.state,cloudWorkspaceIndex:index.current},'',workspaceUrl(current.current));
  const onPop=(event:PopStateEvent)=>{
   const target=readWorkspaceLocation();const targetIndex=(event.state as HistoryState|null)?.cloudWorkspaceIndex??0;
   if(restoring.current){const pending=restoring.current;restoring.current=null;guardRef.current.requestNavigation(()=>{bypass.current=true;window.history.go(-pending.delta);});return;}
   if(bypass.current||!guardRef.current.hasDrafts()){bypass.current=false;index.current=targetIndex;setLocation(target);return;}
   const delta=index.current-targetIndex;
   if(delta){restoring.current={target,targetIndex,delta};window.history.go(delta);}
   else{window.history.replaceState({...window.history.state,cloudWorkspaceIndex:index.current},'',workspaceUrl(current.current));guardRef.current.requestNavigation(()=>{window.history.replaceState({...window.history.state,cloudWorkspaceIndex:targetIndex},'',workspaceUrl(target));setLocation(target);});}
  };
  window.addEventListener('popstate',onPop);return()=>window.removeEventListener('popstate',onPop);
 },[]);
 const navigate=useCallback((patch:Partial<WorkspaceLocation>)=>{
  const next={...current.current,...patch};if(workspaceUrl(next)===workspaceUrl(current.current))return;
  guardRef.current.requestNavigation(()=>{index.current+=1;window.history.pushState({cloudWorkspaceIndex:index.current},'',workspaceUrl(next));setLocation(next);});
 },[]);
 return {location,navigate};
}
