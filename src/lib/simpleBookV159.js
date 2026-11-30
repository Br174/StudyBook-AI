import {studyBlocks159} from './studyPresentationV159.js';
import {planSimple158} from './autoSimpleV158.js';
import {getLibraryBook} from './library.js';
import {globalGlossary157} from './globalReaderV157.js';
import {buildGlobalPdf157} from './exportGlobalPdfV157.js';
import {deliverBlob} from './fileDelivery.js';
export async function simpleBookPages159(id,records){
 const record=await getLibraryBook(id);
 let plan=[];if(record?.studyBook?.editionsV36?.complete)try{plan=await planSimple158(record.studyBook,id);}catch{}
 const byLabel=new Map(plan.map(p=>[p.label,p]));
 return records.map(p=>({...p,headings159:p.headings159||byLabel.get(p.label)?.headings||[]}));
}
export function simpleState159(title,records){
 return {title,kind159:'In parole semplici',pages:records.map(p=>({label:p.label,title:'',text:p.text,blocks159:studyBlocks159(p.text,p.headings159),source:p.source}))};
}
export function simpleStudyBook159(state){
 return {chapters:state.pages.map((p,i)=>({title:p.blocks159.find(b=>b.kind!=='paragraph')?.text||'Pagina '+p.label,pageStart:i+1,paragraphs:[{original:p.text,summary:p.text,dsaSummary:p.text,sourcePageStart:i+1,sourcePageEnd:i+1,glossary:[]}]}))};
}
export async function simpleGlossary159(id,state,page,options){
 if(page.source==='no-text'||!page.text.trim())return [];
 return globalGlossary157('simple:'+id,state,page,options);
}
export async function exportSimpleBook159(id,title,records,accessibility,{onProgress=()=>{},signal}={}){
 const state=simpleState159(title,records),notes=[];
 for(const p of state.pages){if(signal?.aborted)throw Error('Esportazione annullata.');onProgress('Glossario PDF · '+(notes.length+1)+'/'+state.pages.length);notes.push(await simpleGlossary159(id,state,p,{signal}));}
 const pdf=buildGlobalPdf157(state,notes,accessibility);
 return deliverBlob(pdf.output('blob'),title.replace(/\.[^.]+$/,'')+'_in_parole_semplici.pdf');
}
