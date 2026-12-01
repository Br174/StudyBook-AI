import {planSimple158,matchesSimple158,generateSimple158,queueSimpleRequest160} from './autoSimpleV158.js';
import {listSimplePagesV50,readSimplePageV50,saveSimplePageV50} from './simplePagesStoreV50.js';
import {readGeminiPause,quotaDisplayV36} from './geminiQuotaControllerV36.js';
import {planBatches160,normalizeAdaptive160,adaptSimple160,SIMPLE_BATCH160} from './simpleBatchPolicyV160.js';
import {requestSimpleBatch160} from './simpleBatchClientV160.js';
const localFailure=e=>[400,413,422].includes(e?.httpStatus)||['INVALID_BATCH','AI_INVALID_BATCH','BATCH_TOO_LARGE','AI_INVALID_PAGE_EXPLANATION','INVALID_PAGE_ANSWER','EMPTY_VERIFIED_PAGE','PAGE_TOO_LONG'].includes(e?.code);
const temporary=e=>[429,503,504].includes(e?.httpStatus)||['AI_PROVIDER_TIMEOUT','AI_PROVIDER_NETWORK','AI_TEMPORARY_OVERLOAD','GEMINI_COOLDOWN','AI_QUOTA_LIMIT'].includes(e?.code)||e?.pause;
export async function runAutoSimple160(record,{signal,onProgress=()=>{},requestBatch=requestSimpleBatch160,requestSingle,readPause=readGeminiPause,plan=planSimple158,adaptive,onAdaptive=()=>{}}={}){
 const {id,studyBook,fileName}=record,pages=await plan(studyBook,id),saved=new Map((await listSimplePagesV50(id)).map(x=>[x.label,x]));
 let state=normalizeAdaptive160(adaptive),done=pages.filter(x=>matchesSimple158(saved.get(x.label),x)).length,requests=0,plannedRequests=0;
 const total=pages.length,unreadable=pages.filter(x=>x.unreadable).map(x=>x.label),deferred=[];
 const replan=()=>{plannedRequests=requests+planBatches160(pages.filter(x=>!matchesSimple158(saved.get(x.label),x)),state.budget).length;};
 const report=()=>({done,total,unreadable,bookId:id,title:fileName,requests,plannedRequests:Math.max(requests,plannedRequests)});
 const adapt=async event=>{const before=state.budget;state=adaptSimple160(state,event);if(before!==state.budget)replan();await onAdaptive(state);};
 const check=()=>{if(signal?.aborted)throw Error('Elaborazione sospesa.');};
 const mark=(input,row)=>{if(!matchesSimple158(saved.get(input.label),input)){saved.set(input.label,row);done++;onProgress(report());}};
 const timed=async(fn,ms=150000)=>{const c=new AbortController(),abort=()=>c.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();const timer=setTimeout(abort,ms);try{return await fn(c.signal);}catch(e){if(c.signal.aborted&&!signal?.aborted)throw Object.assign(Error('Tempo risposta superato.'),{code:'AI_PROVIDER_TIMEOUT'});throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}};
 async function single(p){check();if(!p.unreadable)requests++;const row=await timed(s=>generateSimple158({bookId:id,bookTitle:fileName,input:p,signal:s,...(requestSingle?{request:requestSingle}:{})}),180000);mark(p,row);}
 async function process(group,depth=0){
  check();group=group.filter(p=>!matchesSimple158(saved.get(p.label),p));if(!group.length)return;
  // Blank sheets retain their labels without a provider request.
  if(group.length===1&&group[0].unreadable){await single(group[0]);return;}
  const pause=await readPause();if(pause)throw Object.assign(Error(quotaDisplayV36(pause)),{pause});
  try{
   if(group.length===1&&group[0].text.length>SIMPLE_BATCH160.maxChars){await single(group[0]);return;}
   const result=await queueSimpleRequest160(async()=>{
    check();const remaining=[];
    for(const p of group){const prior=await readSimplePageV50(id,p.label);if(matchesSimple158(prior,p))mark(p,prior);else remaining.push(p);}
    if(!remaining.length)return [];
    check();requests++;onProgress(report());
    const answers=await timed(s=>requestBatch(remaining,{bookTitle:fileName,signal:s}));
    check();const missing=[];
    for(const p of remaining){
     const text=answers.get(p.label);
     if(!text?.trim()){missing.push(p);continue;}
     check();const row=await saveSimplePageV50({bookId:id,label:p.label,text,bookTitle:fileName,sourceText158:p.text,headings159:p.headings,source:'gemini-manual'});mark(p,row);
    }
    return missing;
   });
   if(!result.length){await adapt('success');return;}
   await adapt('size');
   // Only retry missing answers. After one split, defer unresolved single pages.
   if(depth>=1||result.length===1){deferred.push(...result);return;}
   const mid=Math.ceil(result.length/2);await process(result.slice(0,mid),depth+1);await process(result.slice(mid),depth+1);
  }catch(e){
   check();
   if(temporary(e)){if(!e.pause||e.pause.kind==='overload')await adapt('temporary');throw e;}
   if(!localFailure(e))throw e; // storage, auth and unclassified errors must remain visible.
   await adapt('size');
   if(group.length===1||depth>=2){deferred.push(...group);return;}
   const mid=Math.ceil(group.length/2);await process(group.slice(0,mid),depth+1);await process(group.slice(mid),depth+1);
  }
 }
 replan();onProgress(report());
 let remaining=pages.filter(p=>!matchesSimple158(saved.get(p.label),p));
 while(remaining.length){check();const budget=state.budget,groups=planBatches160(remaining,budget);let consumed=0;for(const group of groups){await process(group);consumed+=group.length;if(state.budget!==budget)break;}remaining=remaining.slice(consumed);}
 // Try only the isolated failures at the end; never stall healthy pages behind a page-specific failure.
 for(const p of deferred){check();if(matchesSimple158(saved.get(p.label),p))continue;const pause=await readPause();if(pause)throw Object.assign(Error(quotaDisplayV36(pause)),{pause});
  try{await single(p);}catch(e){check();if(temporary(e)||!localFailure(e))throw e;}
 }
 if(done!==total)throw Object.assign(Error('Pagine ancora da completare: '+pages.filter(x=>!matchesSimple158(saved.get(x.label),x)).map(x=>x.label).join(', ')+'. Le altre pagine sono salvate.'),{code:'SIMPLE_PAGES_PENDING',pending:pages.filter(x=>!matchesSimple158(saved.get(x.label),x)).map(x=>x.label)});
 plannedRequests=requests;return report();
}
