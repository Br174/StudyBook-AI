#!/usr/bin/env node
import assert from 'node:assert/strict';
import {nextTargetV144,adaptiveStateV144,adaptBlockV144,normalizeSegmentOrderV144,shortProviderPauseV144} from '../src/lib/explainedAdaptiveV144.js';
import {nextLengthTargetScaleV140} from '../src/lib/explainedQualityV140.js';
import {generateExplainedBookV126} from '../src/lib/explainedGeneratorV126.js';
import {EXPLAINED_POLICY_V126,studyUnitsV126,auditExplainedPageV139} from '../src/lib/explainedStagesV126.js';
const bad={ready:false,shortPage:false,sourceUnits:1000,outputUnits:370,issues:['V139_PAGE_REDUCTION_OUT_OF_RANGE']};
assert.equal(nextLengthTargetScaleV140(1,[bad]),1);
assert.ok(nextTargetV144(1,[bad])>1.08);
assert.ok(nextTargetV144(1,[{...bad,outputUnits:700}])<0.92);
assert.equal(nextTargetV144(1,[{...bad,issues:[...bad.issues,'V139_SEGMENT_ORDER_OR_COUNT']}]),1);
assert.equal(nextTargetV144(1,[{...bad,shortPage:true}]),1);
assert.equal(adaptiveStateV144(null,null).cap,40000);
assert.equal(adaptiveStateV144(undefined,null).cap,40000);
let state=adaptiveStateV144();
state=adaptBlockV144(state,{status:200,count:20,ready:2});assert.equal(state.cap,40000);
state=adaptBlockV144(state,{status:200,count:20,ready:3});assert.equal(state.cap,26000);
state=adaptBlockV144(state,{status:200,count:20,ready:19});assert.equal(state.cap,26000);
state=adaptBlockV144(state,{status:200,count:20,ready:20});assert.ok(state.cap>26000);
let overloaded=adaptBlockV144(state,{status:503});assert.equal(overloaded.cap,state.cap);
overloaded=adaptBlockV144(overloaded,{status:503});assert.ok(overloaded.cap<state.cap);
assert.equal(shortProviderPauseV144({seconds:120},180,0).seconds,180);
assert.equal(shortProviderPauseV144({seconds:120},null,0).seconds,90);
assert.equal(adaptiveStateV144(undefined,{draftUnitsSaved:496,verifiedChunkVariants:57}).cap,20000);
const segs={id:'p1',segments:[{id:'p1-s0',source:'a'},{id:'p1-s1',source:'b'}]};
const reverse={id:'p1',segments:[{id:'p1-s1',text:'B'},{id:'p1-s0',text:'A'}]};
assert.deepEqual(normalizeSegmentOrderV144(segs,reverse).segments.map(s=>s.text),['A','B']);
const duplicate={...reverse,segments:[reverse.segments[0],reverse.segments[0]]};
assert.equal(normalizeSegmentOrderV144(segs,duplicate),duplicate);
const fp='e'.repeat(64);
const sourceText=Array.from({length:6},()=>('La società cambia e le istituzioni documentano la storia. '.repeat(4))).join('\n');
const sourceUnits=studyUnitsV126(sourceText);
const makeBook=n=>({canonicalBookMap:{originalFingerprint:fp,pageCount:n,chapters:[],
 pages:Array.from({length:n},(_,i)=>({physicalPage:i+1,label:String(i+1),text:sourceText,sourceStatus:'verified',widthPt:595,heightPt:842}))},
 chapters:[],editionsV36:{version:EXPLAINED_POLICY_V126,sourceFingerprint:fp,onePassV135:true,complete:false,pages:[],originalPages:n,totalChunkVariants:n}});
const options={fastLengthV139:true,glossaryPrecisionV140:true,tailReliableV141:true};
const oldFetch=globalThis.fetch;
const simulate=async(book,adaptive,behavior)=>{
 const reqs=[];
 globalThis.fetch=async(url,options)=>{
  const req=JSON.parse(options.body);reqs.push(req);
  assert.ok(String(url).endsWith('/api/explained/v141'));
  const response=behavior(req,reqs.length);
  if(response?.status===503)return {ok:false,status:503,headers:{get:()=> '180'},json:async()=>({code:'AI_PROVIDER_OVERLOAD',retryAfterSeconds:180})};
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({engine:'ai',version:EXPLAINED_POLICY_V126,phase:'explain',repairContractV127:'lab127-automatic-recovery-v1',
   pages:req.pages.map(p=>({id:p.id,glossary:[],segments:p.segments.map(s=>({id:s.id,text:'z'.repeat(Math.max(1,Math.round(studyUnitsV126(s.source)*response.ratio)))}))}))})};
 };
 const result=await generateExplainedBookV126(book,{...options,adaptiveV144:adaptive});
 return {result,reqs,sent:reqs.reduce((n,r)=>n+r.pages.length,0)};
};
try{
 // Same simulated biased provider on both algorithms, identical tolerance.
 const biased=req=>({ratio:0.37*(req.targetScaleV140||1)});
 const old=await simulate(makeBook(653),false,biased);
 const modern=await simulate(makeBook(653),true,biased);
 assert.ok(old.result.verifiedChunkVariants<modern.result.verifiedChunkVariants);
 assert.equal(modern.result.verifiedChunkVariants,653);
 assert.equal(modern.result.acceptedWithReserveV127,0);
 assert.ok(modern.sent<old.sent);
 assert.ok(modern.reqs.length<old.reqs.length);
 console.log('LAB144 simulated 653-page comparison: baseline '+old.result.verifiedChunkVariants+' conforming, '+old.reqs.length+' requests, '+old.sent+' page sends; adaptive '+modern.result.verifiedChunkVariants+' conforming, '+modern.reqs.length+' requests, '+modern.sent+' page sends.');
 // Resume the user's observed pattern, scaled to an offline synthetic source.
 const book=makeBook(653);
 const record=(i,ratio,ready)=>({id:'p'+i,sourcePage:i,physicalPage:i,label:String(i),segments:[{id:'p'+i+'-s0',text:'z'.repeat(Math.round(sourceUnits*ratio))}],glossary:[],review:{ready,sourceUnits,outputUnits:Math.round(sourceUnits*ratio),shortPage:false,exactReduction:(1-ratio)*100,issues:ready?[]:['V139_PAGE_REDUCTION_OUT_OF_RANGE']}});
 book.editionsV36.pages=Array.from({length:653},(_,i)=>i<57?record(i+1,0.5,true):i<496?record(i+1,0.7,false):null);
 book.editionsV36.verifiedChunkVariants=57;book.editionsV36.draftUnitsSaved=496;
 const resumed=await simulate(book,true,()=>({ratio:0.5}));
 assert.equal(resumed.result.complete,true);
 assert.equal(resumed.result.verifiedChunkVariants,653);
 const ids=resumed.reqs.flatMap(r=>r.pages.map(p=>Number(p.id.slice(1))));
 assert.deepEqual(ids.slice(0,157),Array.from({length:157},(_,i)=>497+i));
 assert.ok(ids.every(i=>i>57));
 assert.equal(ids.length,596);assert.equal(new Set(ids).size,596);
 console.log('LAB144 resume PASS: 57 accepted unchanged, 157 fresh pages first, then 439 saved drafts once.');
 const outage=await simulate(makeBook(44),true,()=>({status:503}));
 assert.equal(outage.reqs.length,1);
 assert.equal(outage.result.diagnostics.retrySeconds,180);
 assert.equal(outage.result.verifiedChunkVariants,0);
 assert.equal(outage.result.adaptiveV144.cap,40000);
 const retry=await simulate({...makeBook(44),editionsV36:outage.result},true,()=>({status:503}));
 assert.equal(retry.result.adaptiveV144.cap,28000);
 assert.equal(retry.result.diagnostics.retrySeconds,180);
 assert.equal(Object.keys(retry.result.repairStateV127).length,0);
 console.log('LAB144 503 PASS: provider wait respected, no quality-attempt penalty, two-strike block probe.');
}finally{globalThis.fetch=oldFetch;}
