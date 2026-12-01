import {apiEndpoint,isNativeStudyBook} from './apiEndpoint.js';
import {readGeminiPause,registerGeminiPause,quotaDisplayV36,resetExpiredSimpleOverload160} from './geminiQuotaControllerV36.js';
import {validBatchAnswers160} from './simpleBatchPolicyV160.js';
export async function requestSimpleBatch160(pages,{bookTitle='',signal}={}){
 const pause=await readGeminiPause();if(pause)throw Object.assign(Error(quotaDisplayV36(pause)),{pause,code:'GEMINI_COOLDOWN'});
 if(signal?.aborted)throw Error('Elaborazione sospesa.');
 const path='/api/page-simple/batch/v160',base=String(import.meta.env?.VITE_NATIVE_SIMPLE160_BASE||'').replace(/\/$/,'');
 // Dedicated transport only for phase 3. Other study endpoints keep their original base.
 const url=isNativeStudyBook()&&base?base+path:apiEndpoint(path);
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({bookTitle,pages:pages.map(p=>({label:p.label,text:p.text}))})});
 const body=await response.json().catch(()=>null);
 if(!response.ok){
  let quota=null;if([429,503].includes(response.status)&&body?.quota)quota=await registerGeminiPause(body.quota);
  throw Object.assign(Error(body?.error||'Risposta Gemini non disponibile ('+response.status+').'),{code:body?.code||'HTTP_'+response.status,httpStatus:response.status,pause:quota});
 }
 if(body?.engine!=='gemini-live')throw Object.assign(Error('Risposta batch non valida.'),{code:'AI_INVALID_BATCH'});
 const results=validBatchAnswers160(pages,body.pages);
 if(!results.size)throw Object.assign(Error('Nessuna pagina valida ricevuta.'),{code:'AI_INVALID_BATCH'});
 await resetExpiredSimpleOverload160();
 return results;
}
