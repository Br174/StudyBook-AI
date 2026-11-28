// Short local estimates only: actual provider and daily quotas are preserved.
export function shortGlobalSecondsV155(attempts){return Math.min(120,60+30*Math.max(0,(Number(attempts)||1)-1));}
export function isShortGlobalPauseV155(p){return p?.automatic!==false&&p?.estimated===true&&['unknown','requests-minute','tokens-minute','overload'].includes(p.kind);}
export function normalizeGlobalPauseV155(p){
 if(!isShortGlobalPauseV155(p))return p;
 const from=Date.parse(p.registeredAt||''),until=Date.parse(p.retryAt||'');
 if(!Number.isFinite(from)||!Number.isFinite(until))return p;
 return {...p,retryAt:new Date(Math.min(until,from+shortGlobalSecondsV155(p.attempts)*1000)).toISOString()};
}
export function nextGlobalMapV155(blocks,cursor,cap=72000){
 const items=[];let next=cursor,size=0;
 while(next<blocks.length){
  const batch=blocks[next].items,add=batch.reduce((n,x)=>n+JSON.stringify(x).length+1,0);
  if(next>cursor&&size+add>cap)break;
  items.push(...batch);size+=add;next++;
 }
 return {block:{id:cursor+1,items},next};
}
