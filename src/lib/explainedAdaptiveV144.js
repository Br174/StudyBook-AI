// LAB144: bounded adaptive calibration using the existing V141 Worker contract.
import {targetScaleV140} from './explainedQualityV140.js';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const num=(x,d)=>Number.isFinite(Number(x))?Number(x):d;
const LENGTH='V139_PAGE_REDUCTION_OUT_OF_RANGE';
export function validLengthObservationV144(r){
 return Boolean(r&&!r.shortPage&&r.sourceUnits>=400&&r.outputUnits>0&&
  Number.isFinite(r.sourceUnits)&&Number.isFinite(r.outputUnits)&&
  (r.ready===true||(Array.isArray(r.issues)&&r.issues.length===1&&r.issues[0]===LENGTH))&&
  r.outputUnits/r.sourceUnits>=0.12&&r.outputUnits/r.sourceUnits<=1.25);
}
// Learn from structurally sound out-of-band drafts as well as accepted pages.
// Median relative output avoids letting a single extreme answer drive a book.
export function nextTargetV144(current,observations=[]){
 const base=targetScaleV140(current);
 const ratios=observations.filter(validLengthObservationV144)
  .map(r=>r.outputUnits/(r.sourceUnits*0.5*base)).sort((a,b)=>a-b);
 if(!ratios.length)return base;
 const k=Math.floor(ratios.length/2),median=ratios.length%2?ratios[k]:(ratios[k-1]+ratios[k])/2;
 const desired=clamp(1/median,0.88,1.12);
 return targetScaleV140(Math.round((base+(desired-base)*0.8)*1000)/1000);
}
export function adaptiveStateV144(prior={},legacy={}){
 const x=prior||{};
 const drafts=num(legacy?.draftUnitsSaved,0),good=num(legacy?.verifiedChunkVariants,0);
 const poorLegacy=drafts>=20&&good/drafts<0.45;
 return {cap:Math.round(clamp(num(x.cap,poorLegacy?20000:40000),8000,40000)),
  bad:clamp(num(x.bad,0),0,1),good:clamp(num(x.good,0),0,1),
  overload:clamp(num(x.overload,0),0,1),lastReason:String(x.lastReason||''),
  changes:Math.max(0,num(x.changes,0))};
}
export function adaptBlockV144(prior,event){
 const s=adaptiveStateV144(prior);
 let cap=s.cap;
 if(event.status===503){
  s.overload++;s.good=0;s.bad=0;
  if(s.overload>=2){cap=Math.max(8000,Math.floor(cap*0.7));s.overload=0;s.lastReason='two-503-cap-probe';}
 }else if(event.status===200){
  s.overload=0;
  if(event.count<2)return s;
  const yieldRatio=event.ready/event.count;
  if(yieldRatio<0.45){s.bad++;s.good=0;}
  else if(yieldRatio>=0.8){s.good++;s.bad=0;}
  else{s.bad=0;s.good=0;}
  if(s.bad>=2){cap=Math.max(8000,Math.floor(cap*0.65));s.bad=0;s.lastReason='two-low-yield-blocks';}
  if(s.good>=2){cap=Math.min(40000,Math.ceil(cap*1.35));s.good=0;s.lastReason='two-high-yield-blocks';}
 }
 if(cap!==s.cap)s.changes++;
 return {...s,cap};
}
// A model may return all segment IDs in the wrong order. Reorder ONLY if
// each expected ID is present exactly once; never reconstruct missing text.
export function normalizeSegmentOrderV144(source,answer){
 const expected=source?.segments,actual=answer?.segments;
 if(!Array.isArray(expected)||!Array.isArray(actual)||expected.length!==actual.length||
    source.id!==answer.id)return answer;
 const lookup=new Map(actual.map(s=>[s?.id,s]));
 if(lookup.size!==actual.length||!expected.every(s=>lookup.has(s.id)))return answer;
 if(expected.every((s,i)=>s.id===actual[i]?.id))return answer;
 return {...answer,segments:expected.map(s=>lookup.get(s.id))};
}
// Keep provider minimum and bounded jitter; only local 503 waits are capped.
export function shortProviderPauseV144(pause,retryAfterSeconds,now=Date.now()){
 const official=Number(retryAfterSeconds);
 const floor=Number.isFinite(official)&&official>0?official:0;
 const seconds=Math.max(floor,Math.min(pause.seconds,90));
 return {...pause,seconds,retryAt:new Date(now+seconds*1000).toISOString()};
}
