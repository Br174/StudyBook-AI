import {SYSTEM} from '../api/pageSimpleV49.js';
import {diagnoseGeminiQuota,quotaPublicMessage} from '../api/geminiQuotaV36.js';
import {SIMPLE_BATCH160,estimateSimple160,validBatchAnswers160} from '../src/lib/simpleBatchPolicyV160.js';
const ROUTE='/api/page-simple/batch/v160',CONTRACT='lab160-simple-batch-v1';
const FREE_MODELS=['gemini-3.5-flash-lite','gemini-3.1-flash-lite'];
const native=new Set(['http://localhost','https://localhost','capacitor://localhost']);
const system=SYSTEM.replace('Spiega l INTERA pagina ridotta che lo studente sta guardando adesso.','Spiega separatamente l INTERA pagina ridotta per ciascuna voce ricevuta. Conserva ESATTAMENTE ogni label; non unire pagine.').replace('Restituisci soltanto JSON valido con campo "explanation" stringa.','Restituisci soltanto JSON valido con campo "pages", array di oggetti label, explanation. Una voce distinta per ogni pagina.');
const schema={type:'json_schema',json_schema:{name:'studybook_simple_batch160',strict:true,schema:{type:'object',properties:{pages:{type:'array',items:{type:'object',properties:{label:{type:'string'},explanation:{type:'string'}},required:['label','explanation'],additionalProperties:false}}},required:['pages'],additionalProperties:false}}};
export async function handleSimple160(req,env={},upstreamFetch=fetch){
 const headers=new Headers({'X-StudyBook-Simple-Contract':CONTRACT,'Cache-Control':'no-store'});
 const origin=req.headers.get('Origin');
 if(native.has(origin)){headers.set('Access-Control-Allow-Origin',origin);headers.set('Access-Control-Allow-Methods','POST, HEAD, OPTIONS');headers.set('Access-Control-Allow-Headers','Content-Type');headers.append('Vary','Origin');}
 const reply=(status,data)=>Response.json(data,{status,headers});
 if(new URL(req.url).pathname!==ROUTE)return reply(404,{code:'NOT_FOUND'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method==='HEAD')return new Response(null,{status:405,headers});
 if(req.method!=='POST')return reply(405,{code:'METHOD_NOT_ALLOWED'});
 let body;try{const raw=await req.text();if(raw.length>90000)return reply(413,{code:'BATCH_TOO_LARGE'});body=JSON.parse(raw);}catch{return reply(400,{code:'INVALID_JSON'});}
 const pages=body?.pages;
 if(!Array.isArray(pages)||!pages.length||pages.length>SIMPLE_BATCH160.maxPages||pages.some(p=>typeof p?.label!=='string'||!p.label||p.label.length>80||typeof p?.text!=='string'||!p.text.trim())||new Set(pages.map(p=>p.label)).size!==pages.length)return reply(400,{code:'INVALID_BATCH'});
 if(pages.reduce((s,p)=>s+p.text.length,0)>SIMPLE_BATCH160.maxChars||pages.reduce((s,p)=>s+estimateSimple160(p),400)>SIMPLE_BATCH160.maxOutputTokens*.8)return reply(413,{code:'BATCH_TOO_LARGE'});
 const key=env.AI_API_KEY||env.GEMINI_API_KEY,model=FREE_MODELS.includes(env.AI_MODEL)?env.AI_MODEL:FREE_MODELS[0];
 if(!key)return reply(503,{code:'AI_NOT_CONFIGURED'});
 const controller=new AbortController(),abort=()=>controller.abort();
 req.signal?.addEventListener('abort',abort,{once:true});if(req.signal?.aborted)abort();
 const timer=setTimeout(abort,100000);
 try{
  const response=await upstreamFetch(env.AI_API_URL||'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model,temperature:.2,reasoning_effort:'low',max_tokens:SIMPLE_BATCH160.maxOutputTokens,response_format:schema,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify({bookTitle:String(body.bookTitle||'').slice(0,180),pages:pages.map(p=>({label:p.label,verifiedStudyText:p.text}))})}]})});
  const data=await response.json().catch(()=>null);
  if(response.status===429||response.status===503){const quota=diagnoseGeminiQuota({status:response.status,body:data,headers:response.headers,model});if(!quota.estimated&&quota.retryAfterSeconds!=null)headers.set('Retry-After',String(quota.retryAfterSeconds));return reply(response.status,{code:response.status===429?'AI_QUOTA_LIMIT':'AI_TEMPORARY_OVERLOAD',error:quotaPublicMessage(quota.kind),quota});}
  if(!response.ok)return reply(response.status===413?413:502,{code:response.status===413?'BATCH_TOO_LARGE':'AI_PROVIDER_REJECTED'});
  const choice=data?.choices?.[0];let raw=choice?.message?.content;
  if(Array.isArray(raw))raw=raw.filter(v=>v?.type==='text').map(v=>v.text).join('');
  let parsed;try{parsed=JSON.parse(String(raw||'').replace(/^\x60\x60\x60json\s*|^\x60\x60\x60\s*|\s*\x60\x60\x60$/gi,''));}catch{}
  const valid=validBatchAnswers160(pages,parsed?.pages);
  if(!valid.size)return reply(422,{code:'AI_INVALID_BATCH',truncated:choice?.finish_reason==='length'});
  return reply(200,{engine:'gemini-live',pages:[...valid].map(([label,explanation])=>({label,explanation})),partial:valid.size!==pages.length,model,usage:{input:Number(data?.usage?.prompt_tokens)||null,output:Number(data?.usage?.completion_tokens)||null}});
 }catch{return reply(controller.signal.aborted?504:502,{code:controller.signal.aborted?'AI_PROVIDER_TIMEOUT':'AI_PROVIDER_NETWORK'});}
 finally{clearTimeout(timer);req.signal?.removeEventListener('abort',abort);}
}
export default {fetch(request,env){return handleSimple160(request,env);}};
