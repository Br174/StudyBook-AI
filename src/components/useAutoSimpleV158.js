import {useEffect,useRef,useState} from 'react';
import {useCompletionNoticeV161} from './useCompletionNoticeV161.js';
import {getLibraryBook} from '../lib/library.js';
import {readGeminiPause,quotaDisplayV36} from '../lib/geminiQuotaControllerV36.js';
import {isExplainedBookV122} from '../lib/explainedViewV122.js';
import {listSimplePagesV50,restoreSimpleEdition159} from '../lib/simplePagesStoreV50.js';
import {loadResumeState,saveResumeState,deleteResumeState} from '../lib/resumeStore.js';
import {simpleBaselineKey159} from '../lib/manualStopV159.js';
import {runAutoSimple160} from '../lib/autoSimpleV160.js';
import {runAutoSimple158,planSimple158,matchesSimple158} from '../lib/autoSimpleV158.js';
import {settleSimpleStop162} from '../lib/simpleStopV162.js';
import {isNativeStudyBook} from '../lib/apiEndpoint.js';
const key='studybook:auto-simple158';
function load(){try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(x=>x.id&&x.profileId):[];}catch{return [];}}
function save(rows){localStorage.setItem(key,JSON.stringify(rows));}
export default function useAutoSimpleV158({profileId,items,blocked,onError}){
 const [jobs,setJobs]=useState(load),[status,setStatus]=useState(null),[tick,wake]=useState(0);
 useCompletionNoticeV161(status,setStatus);
 const active=useRef(null),blockedRef=useRef(blocked),mounted=useRef(true),stopping162=useRef(null);
 blockedRef.current=blocked;
 function update(fn){const old=load(),next=fn(old);if(next===old)return;save(next);if(mounted.current)setJobs(next);}
 function register(id,profile){
  if(!id)return;
  try{update(rows=>rows.some(x=>x.id===id)?rows.map(x=>x.id===id?{...x,done:false,retryAt:0,manual:false,userPaused159:false}:x):[...rows,{id,profileId:profile,retryAt:0}]);}
  catch(e){onError?.('In parole semplici: ripresa non salvata. '+e.message);}
 }
 function suppress(id){try{update(rows=>rows.some(x=>x.id===id)?rows.map(x=>x.id===id?{...x,done:true,manual:true,userPaused159:false}:x):[...rows,{id,profileId,done:true,manual:true}]);}catch(e){onError?.(e.message);}}
 function remove(id){try{update(rows=>rows.filter(x=>x.id!==id));}catch(e){onError?.(e.message);}}
 function retry(id){if(stopping162.current||load().find(x=>x.id===id)?.stopPending162)return;try{update(rows=>rows.map(x=>x.id===id?{...x,done:false,retryAt:0,manual:false,userPaused159:false,pausedStatus162:null}:x));setStatus(old=>old?.bookId===id?null:old);wake(n=>n+1);}catch(e){onError?.(e.message);}}
 async function describe162(id){
  const record=await getLibraryBook(id);
  if(!record)throw Error('Libro non disponibile.');
  const pages=await planSimple158(record.studyBook,id);
  const rows=new Map((await listSimplePagesV50(id)).map(x=>[x.label,x]));
  return {title:record.fileName,done:pages.filter(x=>matchesSimple158(rows.get(x.label),x)).length,total:pages.length};
 }
 async function stop(id,mode){
  if(stopping162.current)throw Error('Interruzione già in corso.');
  if(!load().some(x=>x.id===id&&x.profileId===profileId))throw Error('Elaborazione non disponibile.');
  if(active.current?.id&&active.current.id!==id)throw Error('È attivo un altro libro.');
  stopping162.current=id;
  try{
   const next=await settleSimpleStop162({id,mode,active,update,describe:describe162});
   if(mounted.current)setStatus(next);
  }catch(e){
   if(mounted.current)setStatus(old=>({...old,bookId:id,running:false,complete:false,suspended:true,stopError162:mode,error:e.message}));
   throw e;
  }finally{stopping162.current=null;if(mounted.current)wake(n=>n+1);}
 }
 // Recover an interrupted explicit stop, not an ordinary voluntary pause.
 useEffect(()=>{
  if(active.current||stopping162.current)return;
  const job=load().find(x=>x.profileId===profileId&&x.stopPending162);
  if(job)void stop(job.id,job.stopPending162).catch(e=>{if(mounted.current)setStatus(old=>({...old,bookId:job.id,title:items.find(x=>x.id===job.id)?.fileName||'Libro',running:false,complete:false,suspended:true,stopError162:job.stopPending162,error:e.message}));});
 },[profileId]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;active.current?.controller.abort();};},[]);
 // One-time enrollment of already completed 50% editions, including books made on older LABs.
 useEffect(()=>{
  try{update(rows=>{const fresh=items.filter(x=>x.metadata?.hasProcessed&&!x.metadata?.geminiEditionIncomplete&&x.metadata?.geminiEditionTotal>0&&!rows.some(j=>j.id===x.id)).map(x=>({id:x.id,profileId:x.profileId||profileId,retryAt:0}));return fresh.length?[...rows,...fresh]:rows;});}catch(e){onError?.(e.message);}
 },[items,profileId]);
 useEffect(()=>{
  if(blocked||active.current||stopping162.current)return;
  let live=true,timer=null;
  const dispatch=async()=>{
   if(!live||blockedRef.current||active.current||stopping162.current||document.visibilityState==='hidden')return;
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
     if(!live||blockedRef.current||stopping162.current||controller.signal.aborted)return;
     const record=await getLibraryBook(job.id);
     if(!record||(record.profileId||'default')!==profileId){remove(job.id);continue;}
     if(!isExplainedBookV122(record.studyBook)){if(record.studyBook?.editionsV36?.complete)update(rows=>rows.map(x=>x.id===job.id?{...x,done:true}:x));continue;}
     if(record.studyBook.editionsV36.complete!==true)continue;
     selected=job;lock.id=job.id;
     if(!live||blockedRef.current||controller.signal.aborted||load().find(x=>x.id===job.id)?.manual)return;
     if(!await loadResumeState(simpleBaselineKey159(job.id))){const rows=await listSimplePagesV50(job.id);if(!await saveResumeState(simpleBaselineKey159(job.id),{rows}))throw Error('Backup delle spiegazioni precedenti non disponibile.');}
     if(controller.signal.aborted||load().find(x=>x.id===job.id)?.manual)return;
     setStatus({bookId:job.id,title:record.fileName,running:true,done:0,total:0,unreadable:[]});
     const run=isNativeStudyBook()&&import.meta.env?.VITE_NATIVE_SIMPLE160_BASE?runAutoSimple160:runAutoSimple158;
     const result=await run(record,{signal:controller.signal,adaptive:job.adaptive160,onAdaptive:adaptive160=>{update(rows=>rows.map(x=>x.id===job.id?{...x,adaptive160}:x));},onProgress:p=>{if(mounted.current&&!controller.signal.aborted)setStatus({...p,running:true});}});
     if(controller.signal.aborted)return;
     update(rows=>rows.map(x=>x.id===job.id?{...x,done:true,retryAt:0,attempts:0,userPaused159:false}:x));
     await deleteResumeState(simpleBaselineKey159(job.id));
     if(mounted.current)setStatus({...result,running:false,complete:true});break;
    }
   }catch(e){
    if(controller.signal.aborted||!selected||load().find(x=>x.id===selected.id)?.userPaused159)return;
    const pause=e.pause||await readGeminiPause().catch(()=>null);
    if(controller.signal.aborted||load().find(x=>x.id===selected.id)?.userPaused159)return;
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
 useEffect(()=>{if(status||active.current)return;const job=jobs.find(x=>x.profileId===profileId&&x.userPaused159);if(job){if(job.pausedStatus162)setStatus(job.pausedStatus162);else void describe162(job.id).then(info=>{if(mounted.current&&!active.current)setStatus(old=>old||{...info,bookId:job.id,running:false,suspended:true,error:'Elaborazione sospesa volontariamente. Riprendi quando desideri.'});}).catch(()=>{});}},[jobs,items,profileId,status]);
 return {register,remove,retry,stop,suppress,status,active};
}
