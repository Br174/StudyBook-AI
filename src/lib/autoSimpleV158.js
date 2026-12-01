// Phase 3 shares the exact on-screen 50% sheet layout, including reservations.
import {composeExplainedSheetsV122} from './explainedLayoutV122.js';
import {isExplainedBookV122} from './explainedViewV122.js';
import {readReformulationsV132} from './reformulationsStoreV132.js';
import {applyApprovedReformulationsV132} from './pageReformulationV132.js';
import {readSimplePageV50,saveSimplePageV50,listSimplePagesV50} from './simplePagesStoreV50.js';
import {explainStudyPageOnDemandV49} from './pageSimpleV49.js';
import {readGeminiPause,quotaDisplayV36} from './geminiQuotaControllerV36.js';
const running=new Map();let tail=Promise.resolve();
export function queueSimpleRequest160(work){const task=tail.catch(()=>{}).then(work);tail=task.catch(()=>{});return task;}
export function simpleInput158(sheet){
 const blocks=(sheet?.rows||[]).filter(x=>['paragraph','chapter-title','section-title'].includes(x.kind)&&String(x.text||'').trim()).map(x=>({kind:x.kind,text:String(x.text),editionPending:false}));
 const text=blocks.map(x=>x.text.trim()).join('\n\n');
 return {label:String(sheet.label),sourcePage:sheet.sourcePage,text,headings:blocks.filter(b=>b.kind!=='paragraph').map(b=>({kind:b.kind,text:b.text})),reserved:!!sheet.reserved,unreadable:!text};
}
export function splitSimple158(text,max=11000){
 const out=[];let cursor=0;
 while(cursor<text.length){let end=Math.min(text.length,cursor+max);
  if(end<text.length){const boundary=text.lastIndexOf(' ',end);if(boundary>cursor+Math.floor(max/2))end=boundary+1;
   if(/[\uD800-\uDBFF]/u.test(text.charAt(end-1)))end--;}
  out.push(text.slice(cursor,end));cursor=end;
 }return out;
}
export async function planSimple158(book,id){
 if(!isExplainedBookV122(book)||book.editionsV36.complete!==true)throw Error('Riassunto al 50% non completato.');
 const revisions=await readReformulationsV132(id);
 let current;try{current=applyApprovedReformulationsV132(book,revisions);}catch{current=book;}
 const sheets=composeExplainedSheetsV122(current).pages;
 return sheets.map(simpleInput158);
}
export function matchesSimple158(record,input){return Boolean(record?.text&&input&&record.sourceText158===input.text);}
export async function generateSimple158({bookId,bookTitle,input,signal,force=false,request=explainStudyPageOnDemandV49}){
 if(!input)throw Error('Pagina del riassunto al 50% non disponibile.');
 const label=input.label,key=JSON.stringify([bookId,label]);
 if(running.has(key)){try{const previous=await running.get(key);if(matchesSimple158(previous,input))return previous;}catch(e){if(signal?.aborted)throw e;}}
 const task=queueSimpleRequest160(async()=>{
  if(signal?.aborted)throw Error('Richiesta interrotta.');
  if(!force){const prior=await readSimplePageV50(bookId,label);if(matchesSimple158(prior,input))return prior;}
  const parts=[];
  for(const chunk of splitSimple158(input.text)){
   if(signal?.aborted)throw Error('Richiesta interrotta.');
   const result=await request({kind:'text',label,sourcePage:input.sourcePage,blocks:[{kind:'paragraph',text:chunk,editionPending:false}]},{bookTitle,signal});
   if(!result?.text?.trim())throw Error('Spiegazione non valida.');
   parts.push(result.text.trim());
  }
  if(signal?.aborted)throw Error('Richiesta interrotta.');
  // A genuinely blank/unreadable page retains its label without fabricating a Gemini answer.
  const text=input.unreadable?'Questa pagina non contiene testo disponibile da semplificare.':parts.join('\n\n');
  return saveSimplePageV50({bookId,label,text,bookTitle,incompleteSource:input.unreadable,sourceText158:input.text,headings159:input.headings,source:input.unreadable?'no-text':'gemini-manual'});
 });
 running.set(key,task);
 try{return await task;}finally{if(running.get(key)===task)running.delete(key);}
}
export async function runAutoSimple158(record,{signal,onProgress=()=>{},request=explainStudyPageOnDemandV49,readPause=readGeminiPause,plan=planSimple158}={}){
 const {id,studyBook,fileName}=record;
 const pages=await plan(studyBook,id);
 const saved=new Map((await listSimplePagesV50(id)).map(x=>[x.label,x]));
 const unreadable=pages.filter(x=>x.unreadable).map(x=>x.label);
 const total=pages.length;
 let done=pages.filter(x=>matchesSimple158(saved.get(x.label),x)).length;
 const report=()=>({done,total,unreadable,bookId:id,title:fileName});
 onProgress(report());
 for(const input of pages){
  if(matchesSimple158(saved.get(input.label),input))continue;
  if(signal?.aborted)throw Error('Elaborazione sospesa.');
  if(!input.unreadable){const pause=await readPause();if(pause)throw Object.assign(Error(quotaDisplayV36(pause)),{pause});}
  const controller=new AbortController(),abort=()=>controller.abort();
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  const timer=setTimeout(abort,180000);
  try{await generateSimple158({bookId:id,bookTitle:fileName,input,signal:controller.signal,request});}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  done++;onProgress(report());
 }
 return report();
}
