// Presentation only: persisted text and generation/audit inputs stay unchanged.
export const READING_BLUE_V148='#1767ab';
export const READING_BLUE_RGB_V148=[23,103,171];
const escapeRegex=s=>Array.from(s).map(ch=>'\\^$.*+?()[]{}|'.includes(ch)?'\\'+ch:ch).join('');
export function readingRunsV148(value,glossary=[]){
 const source=String(value??'');
 const terms=[...new Set(glossary.map(x=>String(typeof x==='string'?x:x?.term||'').trim()).filter(x=>x&&x.length<=100))].sort((a,b)=>b.length-a.length);
 const termPattern=terms.length?new RegExp('(?<![\\p{L}\\p{N}])(?:'+terms.map(t=>escapeRegex(t).replace(/\s+/gu,'\\s+')).join('|')+')(?![\\p{L}\\p{N}])','giu'):null;
 const result=[];
 const push=(text,kind='plain')=>{if(!text)return;const last=result.at(-1);if(last?.kind===kind&&kind!=='term')last.text+=text;else result.push({text,kind});};
 const plain=(text,kind='plain')=>{
  if(!termPattern){push(text,kind);return;}
  let cursor=0;
  for(const m of text.matchAll(termPattern)){push(text.slice(cursor,m.index),kind);push(m[0],'term');cursor=m.index+m[0].length;}
  push(text.slice(cursor),kind);
 };
 const marker=/\*\*\s*\(([^()\n]+)\)\s*\*\*|\*\*([^*\n]+)\*\*/gu;
 let cursor=0;
 for(const m of source.matchAll(marker)){
  plain(source.slice(cursor,m.index));
  if(m[1]!=null)push(m[1].trim(),'term');
  else plain(m[2],'bold');
  cursor=m.index+m[0].length;
 }
 plain(source.slice(cursor));
 return result;
}
export const visibleReadingTextV148=value=>readingRunsV148(value).map(x=>x.text).join('');
