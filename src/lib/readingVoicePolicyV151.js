// LAB151: immutable mode-specific queues, no network or fallback across modes.
export function readingQueueV151(mode,items,startLabel,offset=0,continuous=false){
 if(!['original','explained','simple','global'].includes(mode))throw Error('Percorso vocale non valido.');
 const list=items.filter(x=>x&&typeof x.label!=='undefined'&&typeof x.text==='string');
 const start=list.findIndex(x=>String(x.label)===String(startLabel));
 if(start<0||!list[start].text.trim())return [];
 const selected=continuous?list.slice(start):[list[start]];
 const out=[];
 for(let i=0;i<selected.length;i++){
  const entry=selected[i];
  if(!entry.text.trim()){if(mode==='simple')continue;break;}
  const n=i===0?Math.max(0,Math.min(entry.text.length,Number(offset)||0)):0;
  const text=entry.text.slice(n).trim();
  if(text)out.push({label:String(entry.label),text,mode});
 }
 return out;
}
export function originalVoicePagesV151(record){
 const source=record?.sourceData||{};
 const mapped=source.canonicalBookMap?.pages;
 const raw=Array.isArray(mapped)&&mapped.length?mapped:source.pages;
 if(Array.isArray(raw)&&raw.length)return raw.map((p,i)=>({
  label:String(p.label??p.physicalPage??p.pageNumber??i+1),
  text:['text-unavailable','failed','ocr-pending'].includes(p.sourceStatus??p.status)?'':String(p.text||'')
 }));
 return [];
}
export function wordsV151(text){
 return [...String(text??'').matchAll(/\S+/gu)].map(m=>({text:m[0],offset:m.index}));
}
