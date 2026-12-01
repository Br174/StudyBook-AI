import {useEffect,useRef,useState} from 'react';
import {useCompletionNoticeV161} from './useCompletionNoticeV161.js';
import {getLibraryBook} from '../lib/library.js';
import {readGeminiPause,quotaDisplayV36} from '../lib/geminiQuotaControllerV36.js';
import {isExplainedBookV122} from '../lib/explainedViewV122.js';
import {listSimplePagesV50,restoreSimpleEdition159} from '../lib/simplePagesStoreV50.js';
import {loadResumeState,saveResumeState,deleteResumeState} from '../lib/resumeStore.js';
import {simpleBaselineKey159} from '../lib/manualStopV159.js';
import {runAutoSimple160} from '../lib/autoSimpleV160.js';
import {runAutoSimple158} from '../lib/autoSimpleV158.js';
import {isNativeStudyBook} from '../lib/apiEndpoint.js';
const key='studybook:auto-simple158';
function load(){try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(x=>x.id&&x.profileId):[];}catch{return [];}}
function save(rows){localStorage.setItem(key,JSON.stringify(rows));}
export default function useAutoSimpleV158({profileId,items,blocked,onError}){
 const [jobs,setJobs]=useState(load),[status,setStatus]=useState(null),[tick,wake]=useState(0);
 useCompletionNoticeV161(status,setStatus);
 const active=useRef(null),blockedRef=useRef(blocked),mounted=useRef(true);
 blockedRef.current=blocked;
 function update(fn){const old=load(),next=fn(old);if(next===old)return;save(next);if(mounted.current)setJobs(next);}
 function register(id,profile){
  if(!id)return;
  try{update(rows=>rows.some(x=>x.id===id)?rows.map(x=>x.id===id?{...x,done:false,retryAt:0,manual:false,userPaused159:false}:x):[...rows,{id,profileId:profile,retryAt:0}]);}
  catch(e){onError?.('In parole semplici: ripresa non salvata. '+e.message);}
 }
 function suppress(id){try{update(rows=>rows.some(x=>x.id===id)?rows.map(x=>x.id===id?{...x,done:true,manual:true,userPaused159:false}:x):[...rows,{id,profileId,done:true,manual:true}]);}catch(e){onError?.(e.message);}}
 function remove(id){try{update(rows=>rows.filter(x=>x.id!==id));}catch(e){onError?.(e.message);}}
 function retry(id){try{update(rows=>rows.map(x=>x.id===id?{...x,done:false,retryAt:0,manual:false,userPaused159:false}:x));wake(n=>n+1);}catch(e){onError?.(e.message);}}
 async function stop(id,mode){
  if(!id)throw Error('Libro non disponibile.');
  update(rows=>rows.map(x=>x.id===id?{...x,manual:true,userPaused159:true,done:false}:x));
  const lock=active.current;if(lock?.id===id){lock.controller.abort();await lock.finished;}
  if(mode==='discard'){const baseline=await loadResumeState(simpleBaselineKey159(id));await restoreSimpleEdition159(id,baseline?.rows||[]);await deleteResumeState(simpleBaselineKey159(id));}
  setStatus(old=>({...old,bookId:id,running:false,complete:false,suspended:true,error:mode==='discard'?'Elaborazione eliminata. Riprendi per ricominciare.':'Elaborazione sospesa. Pagine salvate conservate.'}));
 }
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;active.current?.controller.abort();};},[]);
 // One-time enrollment of already completed 50% editions, including books made on older LABs.
 useEffect(()=>{
  try{update(rows=>{const fresh=items.filter(x=>x.metadata?.hasProcessed&&!x.metadata?.geminiEditionIncomplete&&x.metadata?.geminiEditionTotal>0&&!rows.some(j=>j.id===x.id)).map(x=>({id:x.id,profileId:x.profileId||profileId,retryAt:0}));return fresh.length?[...rows,...fresh]:rows;});}catch(e){onError?.(e.message);}
 },[items,profileId]);
 useEffect(()=>{
  if(blocked||active.current)return;
  let live=true,timer=null;
  const dispatch=async()=>{
   if(!live||blockedRef.current||active.current||document.visibilityState==='hidden')return;
   const now=Date.now(),rows=load().filter(x=>x.profileId===profileId&&!x.done);
   if(!rows.length)return;
   const future=rows.filter(x=>!x.manual&&x.retryAt>now).map(x=>x.retryAt);
   if(future.length)timer=setTimeout(()=>wake(n=>n+1),Math.max(250,Math.min(...future)-now));
   const candidates=rows.filter(x=>!x.manual&&!(x.retryAt>now));
   if(!candidates.length)return;
   const controller=new AbortController();let finish;const finished=new Promise(resolve=>{finish=resolve;});const lock={controller,id:null,finished};active.current=lock;
   let selected=null;
   try{
    for(const job of candidates){
     if(!live||blockedRef.current||controller.signal.aborted)return;
     const record=await getLibraryBook(job.id);
     if(!record||(record.profileId||'default')!==profileId){remove(job.id);continue;}
     if(!isExplainedBookV122(record.studyBook)){if(record.studyBook?.editionsV36?.complete)update(rows=>rows.map(x=>x.id===job.id?{...x,done:true}:x));continue;}
     if(record.studyBook.editionsV36.complete!==true)continue;
     selected=job;lock.id=job.id;
     if(!live||blockedRef.current||controller.signal.aborted||load().find(x=>x.id===job.id)?.manual)return;
     if(!await loadResumeState(simpleBaselineKey159(job.id))){const rows=await listSimplePagesV50(job.id);if(!await saveResumeState(simpleBaselineKey159(job.id),{rows}))throw Error('Backup delle spiegazioni precedenti non disponibile.');}
     if(controller.signal.aborted)return;
     setStatus({bookId:job.id,title:record.fileName,running:true,done:0,total:0,unreadable:[]});
     const run=isNativeStudyBook()&&import.meta.env?.VITE_NATIVE_SIMPLE160_BASE?runAutoSimple160:runAutoSimple158;
     const result=await run(record,{signal:controller.signal,adaptive:job.adaptive160,onAdaptive:adaptive160=>{update(rows=>rows.map(x=>x.id===job.id?{...x,adaptive160}:x));},onProgress:p=>{if(mounted.current)setStatus({...p,running:true});}});
     if(controller.signal.aborted)return;
     update(rows=>rows.map(x=>x.id===job.id?{...x,done:true,retryAt:0,attempts:0,userPaused159:false}:x));
     await deleteResumeState(simpleBaselineKey159(job.id));
     if(mounted.current)setStatus({...result,running:false,complete:true});break;
    }
   }catch(e){
    if(controller.signal.aborted||!selected)return;
    const pause=e.pause||await readGeminiPause().catch(()=>null);
    const permanent=pause?.automatic===false||['AI_NOT_CONFIGURED','NOT_FOUND','HTTP_404','HTTP_401','HTTP_403'].includes(e.code)||[401,403,404].includes(e.httpStatus);
    const retryAt=Date.parse(pause?.retryAt||'')||Date.now()+Math.min(120000,30000*(1+(selected.attempts||0)));
    try{update(rows=>rows.map(x=>x.id===selected.id?{...x,retryAt,manual:permanent,attempts:(x.attempts||0)+1}:x));}catch(err){onError?.(err.message);}
    if(mounted.current)setStatus(old=>({...old,bookId:selected.id,running:false,error:pause?quotaDisplayV36(pause):e.message,retryAt:permanent?null:retryAt}));
   }finally{
    if(active.current===lock)active.current=null;finish();
    if(selected&&mounted.current)wake(n=>n+1);
   }
  };
  const visible=()=>{if(document.visibilityState!=='hidden')wake(n=>n+1);};
  document.addEventListener('visibilitychange',visible);
  void dispatch();
  return()=>{live=false;clearTimeout(timer);document.removeEventListener('visibilitychange',visible);};
 },[profileId,blocked,jobs,tick]);
 useEffect(()=>{if(status||active.current)return;const job=jobs.find(x=>x.profileId===profileId&&x.userPaused159);if(job)setStatus({bookId:job.id,title:items.find(x=>x.id===job.id)?.fileName||'Libro',running:false,suspended:true,error:'Elaborazione sospesa volontariamente. Riprendi quando desideri.'});},[jobs,items,profileId,status]);
 return {register,remove,retry,stop,suppress,status,active};
}
