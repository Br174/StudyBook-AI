// Presentation and on-demand study extras only; never mutate the published synthesis.
import {glossaryCacheKeyV140,readLegacyGlossaryV140,saveLegacyGlossaryV140,requestLegacyGlossaryV140} from './legacyGlossaryV140.js';
import {mergePageGlossaryV150} from './glossaryRecoveryV150.js';
import {readSimplePageV50,saveSimplePageV50,listSimplePagesV50} from './simplePagesStoreV50.js';
import {explainStudyPageOnDemandV49} from './pageSimpleV49.js';
import {readGeminiPause} from './geminiQuotaControllerV36.js';
import {visibleReadingTextV148} from './readingTypographyV148.js';
export const globalSimpleLabel157=label=>String(label)+' · Sintesi generale';
export const globalPageText157=p=>[p.title,p.text].filter(Boolean).join('\n\n');
const pending=new Map();
export function globalGlossaryKey157(id,state,page){
 const text=String(page.text||'');
 if(/^[a-f0-9]{64}$/iu.test(state.identity||'')&&Number.isInteger(Number(page.label))&&Number(page.label)>0)
  return glossaryCacheKeyV140('global:'+id,state.identity,Number(page.label),text);
 return JSON.stringify(['global:'+id,String(state.identity||''),String(page.label),text]);
}
export async function globalGlossary157(id,state,page,{request=requestLegacyGlossaryV140,signal}={}){
 const key=globalGlossaryKey157(id,state,page);
 const initial=mergePageGlossaryV150(page.text,page.glossary);
 if(initial.length)return initial;
 const saved=await readLegacyGlossaryV140(key);
 if(saved)return mergePageGlossaryV150(page.text,saved.glossary);
 if(pending.has(key))return pending.get(key);
 if(signal?.aborted)throw Error('Richiesta interrotta.');
 const task=(async()=>{
  const pause=await readGeminiPause();
  if(pause)throw Error('Gemini in pausa. Riprova dopo '+new Date(pause.retryAt).toLocaleString('it-IT')+'.');
  const text=String(page.text||'');
  if(text.length>16000)throw Error('Pagina troppo lunga per il glossario: nessun testo tagliato.');
  const entries=mergePageGlossaryV150(text,await request({originalText:globalPageText157(page),explainedText:text,signal}));
  await saveLegacyGlossaryV140(key,entries,{autoAttemptedV150:true});
  return entries;
 })();
 pending.set(key,task);
 try{return await task;}finally{if(pending.get(key)===task)pending.delete(key);}
}
export async function readGlobalSimple157(id,page){
 const record=await readSimplePageV50(id,globalSimpleLabel157(page.label));
 return record?.sourceText157===globalPageText157(page)?record:null;
}
export async function makeGlobalSimple157(id,state,page,{signal,request=explainStudyPageOnDemandV49}={}){
 const sourceText157=globalPageText157(page);
 const result=await request({kind:'text',label:globalSimpleLabel157(page.label),blocks:[{kind:'chapter-title',text:page.title},{kind:'paragraph',text:page.text}]},{bookTitle:state.title,signal});
 if(signal?.aborted)throw Error('Richiesta interrotta.');
 return saveSimplePageV50({bookId:id,label:globalSimpleLabel157(page.label),text:result.text,bookTitle:state.title,sourceText157});
}
export async function globalSimpleVoice157(id,state){
 const saved=new Map((await listSimplePagesV50(id)).map(x=>[x.label,x]));
 return state.pages.flatMap(p=>{const v=saved.get(globalSimpleLabel157(p.label));return v?.sourceText157===globalPageText157(p)?[{label:String(p.label),text:visibleReadingTextV148(v.text)}]:[];});
}
