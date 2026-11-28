import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import handler from '../api/globalSynthesisV152.js';
import {writeGlobalV152,readGlobalDraftV152,readGlobalV152} from '../src/lib/globalSynthesisV152.js';
const plan={options:[3,6,10,15].map(pages=>({pages,label:'Proposta '+pages})),recommended:6,reason:'Equilibrio'};
const state={identity:'test',title:'Filosofia del diritto',plan,globalNotes:['Normativismo, istituzionalismo, realismo'],pages:[],missing:[]};
let writes=[],outline=0;
const request=async(mode,payload)=>{
 if(mode==='outline'){if(++outline===1)throw Object.assign(Error('JSON'),{code:'GLOBAL_JSON'});return {notes:'Piano organico'};}
 writes.push([payload.start,payload.count]);
 if(payload.count>2)return {pages:[{title:'Uno',text:'Testo incompleto'}]};
 return {pages:Array.from({length:payload.count},(_,i)=>({title:'Capitolo '+(payload.start+i),text:'Testo valido '+(payload.start+i)}))};
};
const out=await writeGlobalV152('lab153-six',state,6,{request});
assert.deepEqual(writes,[[1,4],[1,2],[3,2],[5,2]]);
assert.deepEqual(out.pages.map(p=>p.label),['1','2','3','4','5','6']);assert.equal(outline,2);
assert.equal((await readGlobalV152('lab153-six')).complete,true);
let calls=0;
await assert.rejects(()=>writeGlobalV152('lab153-resume',state,6,{request:async(mode,p)=>{if(mode==='outline')return {notes:'piano'};if(++calls===2)throw Object.assign(Error('quota'),{status:429});return {pages:Array.from({length:p.count},()=>({title:'X',text:'testo'}))};}}));
let draft=await readGlobalDraftV152('lab153-resume');assert.equal(draft.pages.length,4);assert.equal(calls,2);
await writeGlobalV152('lab153-resume',draft,6,{request:async(mode,p)=>{assert.equal(mode,'write');assert.equal(p.start,5);return {pages:Array.from({length:p.count},()=>({title:'Y',text:'testo'}))};}});
const originalFetch=globalThis.fetch;
let captured;
function response(){return {statusCode:200,setHeader(){},status(s){this.statusCode=s;return this;},json(data){this.data=data;return this;}};}
try{
 const req={method:'POST',body:{mode:'write',payload:{count:2,start:1,total:6}},env:{AI_API_KEY:'mock'}};
 globalThis.fetch=async(url,init)=>{captured=JSON.parse(init.body);return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'not json'}}]}),{status:200});};
 let res=response();await handler(req,res);assert.equal(res.statusCode,422);assert.equal(res.data.code,'GLOBAL_JSON');assert.equal(captured.response_format.type,'json_schema');
 globalThis.fetch=async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify({pages:[{title:'A',text:'B'}]})}}]}),{status:200});
 res=response();await handler(req,res);assert.equal(res.data.code,'GLOBAL_SHAPE');
 globalThis.fetch=async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify({pages:[{title:'A',text:'B'},{title:'C',text:'D'}]})}}]}),{status:200});
 res=response();await handler(req,res);assert.equal(res.statusCode,200);assert.equal(res.data.result.pages.length,2);
}finally{globalThis.fetch=originalFetch;}
console.log('LAB153 PASS: invalid JSON, wrong page count, 6-page split, quota checkpoint and direct resume (mock provider).');
