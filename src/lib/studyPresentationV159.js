import {visibleReadingTextV148} from './readingTypographyV148.js';
export const TITLE_RGB159=[23,70,120],SUBTITLE_RGB159=[41,121,185],TERM_RGB159=[0,0,0];
// Explicit Markdown headings only; never guess whether a sentence is a heading.
export function studyBlocks159(text,headings=[]){
 const result=[],source=String(text||'');
 const normalized=new Set();
 const add=(kind,text)=>{if(!String(text||'').trim())return;result.push({kind,text:String(text).trim()});};
 for(const h of headings||[]){const key=visibleReadingTextV148(h.text).trim().toLocaleLowerCase('it-IT');if(!key||normalized.has(key))continue;normalized.add(key);add(h.kind==='chapter-title'?'chapter-title':'section-title',h.text);}
 for(const raw of source.split(/\n+/u)){
  const line=raw.trim();if(!line)continue;
  const marker=line.match(/^(#{1,6})\s+(.+)$/u);
  const title=marker?marker[2]:line;
  const key=visibleReadingTextV148(title).trim().toLocaleLowerCase('it-IT');
  if(normalized.has(key))continue;
  if(marker){normalized.add(key);add(marker[1].length===1?'chapter-title':'section-title',title);}
  else add('paragraph',line);
 }
 return result;
}
export function keepGroup159(rows,start,capacity){
 let end=start+1;
 if(rows[start]?.heading){while(end<rows.length&&rows[end].heading)end++;if(end<rows.length)end++;}
 const group=rows[end-1]?.concept159;
 if(group!==undefined)while(end<rows.length&&rows[end].concept159===group&&!rows[end].heading)end++;
 const total=rows.slice(start,end).reduce((n,r)=>n+r.height,0);
 return total<=capacity?total:rows[start].height;
}
// Only move a break; never alter font size, text, page anchors or chosen margins.
export function breakBefore159(rows,index,used,capacity){
 return used>0&&used+keepGroup159(rows,index,capacity)>capacity;
}
