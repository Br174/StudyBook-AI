import {Capacitor} from '@capacitor/core';
import {loadResumeState,saveResumeState,deleteResumeState} from './resumeStore.js';
import {readGeminiPause,registerGeminiPause} from './geminiQuotaControllerV36.js';
import {globalPauseErrorV154} from './globalAutoResumeV154.js';
import {nextGlobalMapV155} from './globalQuotaV155.js';
import {GLOBAL_CONTRACT,sourceBlocksV152,groupNotesV152,validatePlanV152,validateOutputV152} from './globalSynthesisPolicyV152.js';
const key=id=>'studybook-global-v152:'+id;
const publishedKey=id=>key(id)+':ready';
export const readGlobalDraftV152=id=>loadResumeState(key(id));
const readDraft=readGlobalDraftV152;
export const readGlobalV152=id=>loadResumeState(publishedKey(id));
export async function discardGlobalDraft159(id,priorReady){const prior=priorReady===undefined?await readGlobalV152(id):priorReady;if(prior){if(!await saveResumeState(key(id),prior)||!await saveResumeState(publishedKey(id),prior))throw Error('Ripristino sintesi precedente non riuscito.');}else{await deleteResumeState(key(id));await deleteResumeState(publishedKey(id));}}
export async function deleteGlobalV152(id){await deleteResumeState(key(id));await deleteResumeState(publishedKey(id));}
async function persist(id,state){if(!await saveResumeState(key(id),state))throw Error('Impossibile salvare la sintesi sul dispositivo.');}
async function invoke(mode,payload,signal){
 const pause=await readGeminiPause({globalSynthesis:true});
 if(pause)throw globalPauseErrorV154(pause,mode);
 const base=Capacitor.isNativePlatform()?'https://studybook-ai-synthesis152.brunoverlezza.workers.dev':'';
 const c=new AbortController(),abort=()=>c.abort();signal?.addEventListener('abort',abort,{once:true});
 if(signal?.aborted)c.abort();
 const timer=setTimeout(abort,125000);
 try{
  const r=await fetch(base+'/api/global/v152',{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,payload})});
  const data=await r.json().catch(()=>null);
  if(!r.ok){if(data?.quota){const saved=await registerGeminiPause(data.quota,{globalSynthesis:true});throw globalPauseErrorV154(saved,mode);}throw Object.assign(Error(data?.error||'Servizio sintesi non disponibile (HTTP '+r.status+').'),{code:data?.code||'GLOBAL_HTTP',status:r.status,stage:mode});}
  if(data?.contract!==GLOBAL_CONTRACT||data.engine!=='gemini-live')throw Error('Servizio sintesi non aggiornato.');
  return data.result;
 }catch(e){if(c.signal.aborted&&!signal?.aborted)throw Object.assign(Error('Tempo di risposta Gemini superato.'),{code:'GLOBAL_TIMEOUT',stage:mode});throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export async function prepareGlobalV152(id,source,title,{onProgress=()=>{},signal,request=invoke}={}){
 const input=sourceBlocksV152(source),fingerprint=source?.canonicalBookMap?.originalFingerprint||source?.originalFingerprint||null;
 // For formats without a canonical fingerprint use exact text hash.
 const identity=fingerprint||Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(input.blocks))))).map(x=>x.toString(16).padStart(2,'0')).join('');
 let s=await readDraft(id);
 if(s?.identity!==identity)s={identity,title,notes:[],fusion:{},pages:[],missing:input.missing,sourcePages:input.pages,sourceChars:input.chars};
 if(s.plan){onProgress('Proposte recuperate');return s;}
 let cursor=s.mappedBlocks155??s.notes.length;
 let cap=Math.max(36000,Math.min(72000,Number(s.mapCap155)||72000));
 while(cursor<input.blocks.length){
  if(signal?.aborted)throw Error('Analisi interrotta.');
  const batch=nextGlobalMapV155(input.blocks,cursor,cap);
  onProgress('Analisi globale · '+cursor+'/'+input.blocks.length+' blocchi acquisiti');
  let out;
  try{
   out=await boundedGlobal153(async()=>{
    const v=await request('map',{title,block:batch.block},signal);
    if(!v?.notes?.trim()||v.notes.length>5000)throw Object.assign(Error('Dossier mancante o non valido.'),{code:'GLOBAL_INVALID_LOCAL'});
    return v;
   },signal);
  }catch(e){
   if(batch.next>cursor+1&&(e?.pause?.kind==='tokens-minute'||e?.pause?.kind==='unknown'||recoverableGlobal153(e,signal))){
    cap=36000;s={...s,mappedBlocks155:cursor,mapCap155:cap};await persist(id,s);
    if(!e?.pause)continue;
   }
   throw e;
  }
  cursor=batch.next;
  s={...s,notes:[...s.notes,out.notes],mappedBlocks155:cursor,mapCap155:cap};await persist(id,s);
 }
 let notes=s.notes,level=0;
 while(groupNotesV152(notes).length>1){
  const groups=groupNotesV152(notes),next=[];
  for(let i=0;i<groups.length;i++){
   const k=level+':'+i;
   let value=s.fusion[k];
   if(!value){onProgress('Fusione globale · '+(i+1)+'/'+groups.length);const out=await request('fuse',{title,notes:groups[i]},signal);value=out.notes;if(!value?.trim()||value.length>10000)throw Error('Fusione incompleta.');s={...s,fusion:{...s.fusion,[k]:value}};await persist(id,s);}
   next.push(value);
  }
  if(next.length>=notes.length)throw Error('Fusione non progressiva.');
  notes=next;level++;
 }
 const plan=validatePlanV152(await request('plan',{title,sourcePages:input.pages,sourceChars:input.chars,notes,missing:input.missing.length},signal));
 s={...s,globalNotes:notes,plan};await persist(id,s);return s;
}
function recoverableGlobal153(e,signal){
 return !signal?.aborted&&!([429,503].includes(e?.status)||e?.code==='GLOBAL_PROVIDER_PAUSE')&&
 ['GLOBAL_JSON','GLOBAL_SHAPE','GLOBAL_TRUNCATED','GLOBAL_TIMEOUT','GLOBAL_NETWORK','GLOBAL_INVALID_LOCAL'].includes(e?.code);
}
async function boundedGlobal153(fn,signal){
 try{return await fn();}catch(e){if(!recoverableGlobal153(e,signal))throw e;return fn();}
}
export async function writeGlobalV152(id,state,count,{onProgress=()=>{},signal,request=invoke,repeat=false}={}){
 validatePlanV152(state.plan);
 if(!state.plan.options.some(x=>x.pages===count))throw Error('Lunghezza non proposta.');
 let s=state.selected===count&&!(repeat&&state.complete)?{...state}:{...state,selected:count,pages:[],outline:null,complete:false};
 await persist(id,s);
 if(s.complete){if(!await saveResumeState(publishedKey(id),s))throw Error('Salvataggio sintesi non riuscito.');return s;}
 if(!s.outline){
  onProgress('Organizzazione del testo unico');
  const out=await boundedGlobal153(async()=>{
   const v=await request('outline',{title:s.title,notes:s.globalNotes,total:count},signal);
   if(!v?.notes?.trim())throw Object.assign(Error('Piano della sintesi non disponibile.'),{code:'GLOBAL_INVALID_LOCAL'});
   return v;
  },signal);
  s={...s,outline:out.notes};await persist(id,s);
 }
 let cap=Math.min(4,Math.max(1,Number(s.writeCap153)||4)),singleRetry=false;
 while(s.pages.length<count){
  if(signal?.aborted)throw Error('Sintesi interrotta.');
  const start=s.pages.length+1,n=Math.min(cap,count-s.pages.length);
  onProgress('Sintesi generale · '+s.pages.length+'/'+count+' pagine · blocco '+n);
  let pages;
  try{
   const out=await request('write',{title:s.title,notes:s.globalNotes,outline:s.outline,total:count,start,count:n,previous:s.pages.slice(-1).map(p=>p.text.slice(-1000))},signal);
   try{pages=validateOutputV152(out,n).map((p,i)=>({...p,label:String(start+i)}));}
   catch(e){throw Object.assign(e,{code:'GLOBAL_INVALID_LOCAL'});}
  }catch(e){
   if(!recoverableGlobal153(e,signal))throw e;
   if(n>1){cap=Math.max(1,Math.floor(n/2));singleRetry=false;s={...s,writeCap153:cap};await persist(id,s);continue;}
   if(!singleRetry){singleRetry=true;continue;}
   throw e;
  }
  singleRetry=false;s={...s,pages:[...s.pages,...pages],writeCap153:cap};await persist(id,s);
 }
 if(signal?.aborted)throw Error('Sintesi interrotta.');
 s={...s,complete:true};await persist(id,s);if(!await saveResumeState(publishedKey(id),s))throw Error('Salvataggio sintesi non riuscito.');return s;
}
