// Candidate transport profile for phase 3 only; no percentage or page-layout change.
// Output may be longer than input. Bound predicted output, input chars and schema overhead.
export const SIMPLE_BATCH160={maxChars:9000,maxPages:12,maxOutputTokens:12288,minBudget:1600,initialBudget:6000};
export const estimateSimple160=p=>Math.ceil(String(p.text||'').length*.9)+180;
export function planBatches160(pages,budget=SIMPLE_BATCH160.initialBudget){
 const cap=Math.max(SIMPLE_BATCH160.minBudget,Math.min(SIMPLE_BATCH160.maxChars,Number(budget)||SIMPLE_BATCH160.initialBudget));
 const out=[];let batch=[],chars=0,tokens=400;
 const flush=()=>{if(batch.length)out.push(batch);batch=[];chars=0;tokens=400;};
 for(const p of pages){
  if(p.unreadable||p.text.length>cap||estimateSimple160(p)+400>SIMPLE_BATCH160.maxOutputTokens*.8){flush();out.push([p]);continue;}
  const cost=estimateSimple160(p);
  if(batch.length&&(batch.length>=SIMPLE_BATCH160.maxPages||chars+p.text.length>cap||tokens+cost>SIMPLE_BATCH160.maxOutputTokens*.8))flush();
  batch.push(p);chars+=p.text.length;tokens+=cost;
 }flush();return out;
}
export function normalizeAdaptive160(value={}){
 return {budget:Math.max(SIMPLE_BATCH160.minBudget,Math.min(SIMPLE_BATCH160.maxChars,Number(value.budget)||SIMPLE_BATCH160.initialBudget)),successes:Math.max(0,Number(value.successes)||0),failures:Math.max(0,Number(value.failures)||0)};
}
export function adaptSimple160(value,event){
 const v=normalizeAdaptive160(value);
 if(event==='success'){v.failures=0;if(++v.successes>=2){v.budget=Math.min(SIMPLE_BATCH160.maxChars,Math.ceil(v.budget*1.25));v.successes=0;}}
 else if(event==='size'){v.successes=0;v.failures=0;v.budget=Math.max(SIMPLE_BATCH160.minBudget,Math.floor(v.budget*.65));}
 else if(event==='temporary'){v.successes=0;if(++v.failures>=2){v.budget=Math.max(SIMPLE_BATCH160.minBudget,Math.floor(v.budget*.75));v.failures=0;}}
 return v;
}
// Exact IDs only; missing/duplicate/invalid items remain pending, never attach wrong text to a page.
export function validBatchAnswers160(pages,answers){
 const allowed=new Set(pages.map(p=>String(p.label))),seen=new Map(),duplicates=new Set();
 for(const a of Array.isArray(answers)?answers:[]){
  const label=typeof a?.label==='string'?a.label:'';
  if(!allowed.has(label))continue;
  if(seen.has(label)||duplicates.has(label)){seen.delete(label);duplicates.add(label);continue;}
  if(typeof a.explanation!=='string'||a.explanation.trim().length<30){duplicates.add(label);continue;}
  seen.set(label,a.explanation.trim());
 }
 return seen;
}
