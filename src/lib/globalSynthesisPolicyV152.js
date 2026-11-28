// LAB152: no book page ceiling; exact bounded source batches and hierarchical fusion.
export const GLOBAL_CONTRACT='lab152-global-synthesis-v1';
export const SOURCE_CAP=36000;
export const NOTE_CAP=2200;
export function sourceBlocksV152(source,cap=SOURCE_CAP){
 const pages=source?.canonicalBookMap?.pages||source?.pages;
 const raw=Array.isArray(pages)&&pages.length?pages.map((p,i)=>({label:String(p.physicalPage??p.pageNumber??i+1),text:String(p.text||''),missing:['failed','ocr-pending','text-unavailable'].includes(p.sourceStatus??p.status)})):
  (source?.chapters||[]).map((c,i)=>({label:'Capitolo '+(i+1),text:[c.title,...(c.paragraphs||[]).map(p=>typeof p==='string'?p:String(p.original||p.text||''))].join('\n\n'),missing:false}));
 if(!raw.length||!raw.some(p=>p.text.trim()))throw Error('Testo originale non disponibile.');
 const blocks=[];let items=[],used=0;
 function flush(){if(items.length){blocks.push({id:blocks.length+1,items});items=[];used=0;}}
 for(const p of raw){
  if(p.missing)continue;
  let start=0;
  while(start<p.text.length){
   let end=Math.min(p.text.length,start+cap-180);
   if(end<p.text.length&&/[\uD800-\uDBFF]/u.test(p.text.charAt(end-1)))end--;
   let item={label:p.label,offset:start,text:p.text.slice(start,end)};
   let size=JSON.stringify(item).length+1;
   while(size>cap&&end>start+1){end=start+Math.max(1,Math.floor((end-start)*0.7));if(end>start+1&&/[\uD800-\uDBFF]/u.test(p.text.charAt(end-1)))end--;item={label:p.label,offset:start,text:p.text.slice(start,end)};size=JSON.stringify(item).length+1;}
   if(items.length&&used+size>cap)flush();
   items.push(item);used+=size;start=end;
  }
 }
 flush();
 return {blocks,pages:raw.length,missing:raw.filter(p=>p.missing).map(p=>p.label),chars:raw.reduce((n,p)=>n+p.text.length,0)};
}
export function validatePlanV152(plan){
 const options=plan?.options;
 if(!Array.isArray(options)||options.length!==4||options.some(x=>!Number.isSafeInteger(x.pages)||x.pages<1||typeof x.label!=='string'||!x.label.trim())||
  options.some((x,i)=>i>0&&x.pages<=options[i-1].pages)||!options.some(x=>x.pages===plan.recommended)||typeof plan.reason!=='string'||!plan.reason.trim())
  throw Error('Gemini non ha restituito quattro proposte valide.');
 return plan;
}
export function validateOutputV152(out,count){
 if(!Array.isArray(out?.pages)||out.pages.length!==count||out.pages.some(p=>typeof p.title!=='string'||typeof p.text!=='string'||!p.text.trim()))throw Error('Sintesi incompleta: il checkpoint resta disponibile.');
 return out.pages;
}
// Deterministic grouping of already compressed notes; no original input dropped.
export function groupNotesV152(notes,cap=SOURCE_CAP){
 const groups=[];let group=[],size=0;
 for(const note of notes){const n=JSON.stringify(note).length+1;if(group.length&&size+n>cap){groups.push(group);group=[];size=0;}group.push(note);size+=n;}
 if(group.length)groups.push(group);return groups;
}
