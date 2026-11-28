// LAB150: one glossary recovery per physical source page, independent of summary generation.
import {glossaryTermMentionedV140} from './explainedQualityV140.js';
export function mergePageGlossaryV150(text,...lists){
 const result=[],seen=new Set();
 for(const entries of lists)for(const item of Array.isArray(entries)?entries:[]){
  const term=String(item?.term||'').normalize('NFC').trim();
  const definition=String(item?.definition||'').trim();
  const key=term.toLocaleLowerCase('it-IT').replace(/\s+/gu,' ');
  if(!term||!definition||seen.has(key)||!glossaryTermMentionedV140(text,term))continue;
  seen.add(key);result.push({term,definition});
 }
 return result;
}
export function needsGlossaryV150(text,entries){
 if(!/\p{L}/u.test(String(text||'')))return false;
 if(!entries.length)return true;
 const markers=[...String(text).matchAll(/\*\*\s*\(([^()]+)\)\s*\*\*/gu)];
 return markers.some(m=>!entries.some(e=>e.term.normalize('NFC').toLocaleLowerCase('it-IT').replace(/\s+/gu,' ').trim()===m[1].normalize('NFC').toLocaleLowerCase('it-IT').replace(/\s+/gu,' ').trim()));
}
// Only presentation of raw source fallbacks. Preserve paragraphs, lists,
// formula lines, punctuation and all original characters in persisted text.
export function flowWrappedSourceV150(value){
 const lines=String(value||'').split(/\r?\n/u);
 const output=[];let current='';
 const list=line=>/^\s*(?:[-•–]\s|\d+[.)]\s|[a-z][.)]\s)/iu.test(line);
 const formula=line=>/[=∑√∫≤≥]/u.test(line);
 const flush=()=>{if(current){output.push(current);current='';}};
 for(const raw of lines){
  const line=raw.trim();
  if(!line){flush();output.push('');continue;}
  if(list(line)||formula(line)){flush();current=line;if(formula(line))flush();continue;}
  if(current&&/[.!?;:]\s*$/u.test(current)){flush();}
  current+=(current?' ':'')+line;
 }
 flush();return output.join('\n');
}
