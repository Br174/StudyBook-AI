#!/usr/bin/env node
// LAB143 regression: exact physical PDF map, page-local reservations, source-only
// recheck, restored page checkpoints, one-pass 50% generation. Offline only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCanonicalBookMap} from '../src/lib/libroSpecchioV35.js';
import {auditIntegrityPages,requireIntegrityForStudy} from '../src/lib/integrity360Core.js';
import {auditSourceAgainstOriginal} from '../src/lib/sourceShieldV34.js';
import {preparePdfStudySourceV143,buildPdfStudyShellV143,samePdfPageMapV143,migratePdfCheckpointV143} from '../src/lib/pdfStudyShellV143.js';
import {originalExplainedPagesV122} from '../src/lib/explainedPolicyV122.js';
import {generateExplainedBookV126} from '../src/lib/explainedGeneratorV126.js';
import {EXPLAINED_POLICY_V126,studyUnitsV126} from '../src/lib/explainedStagesV126.js';
import {reserveAcceptedV127} from '../src/lib/explainedRepairV127.js';
import {composeExplainedSheetsV122} from '../src/lib/explainedLayoutV122.js';
import {reacquireFromSavedPdf} from '../src/lib/sourceRecoveryV34.js';
const sha='b'.repeat(64);
const body='La storia descrive fatti e relazioni.\nLa società cambia nel tempo.\nLe persone prendono decisioni.\nLe istituzioni hanno regole.\nLe fonti documentano gli eventi.\nIl contesto aiuta a capire.';
function fixture(n,recovered=false){
 const unavailable=new Set(recovered?[n]:[2,n]);
 const pages=Array.from({length:n},(_,i)=>({pageNumber:i+1,
  status:unavailable.has(i+1)?(i===1?'text-unavailable':'failed'):'verified',
  text:unavailable.has(i+1)?'':body,widthPt:595,heightPt:842}));
 const readable=pages.filter(p=>p.status==='verified');
 const chapters=[{title:'Storia',pageStart:1,pageEnd:n,sections:[],
  paragraphs:readable.map(p=>p.text),paragraphMeta:readable.map(p=>({pageStart:p.pageNumber,pageEnd:p.pageNumber}))}];
 return {sourceFormat:'pdf',originalFingerprint:sha,pages,chapters,
  structure:{pageCount:n,chapterCount:1},fullText:readable.map(p=>p.text).join('\n\n'),
  integrity360:auditIntegrityPages(pages,n),
  sourceShield:auditSourceAgainstOriginal({pages,pdfPageCount:n,fingerprint:sha}),
  canonicalBookMap:buildCanonicalBookMap({pages,chapters,pdfPageCount:n,originalFingerprint:sha,pageLabels:pages.map(p=>String(p.pageNumber))})};
}
for(const n of [44,653,2000]){
 const original=fixture(n);
 assert.throws(()=>requireIntegrityForStudy(original),/non ancora verificato/);
 const prepared=preparePdfStudySourceV143(original);
 assert.equal(prepared.integrity360.ready,false,'Do not falsify integrity');
 assert.deepEqual(prepared.sourceAvailabilityV143.reservedSourcePages,[2,n]);
 assert.equal(prepared.sourceAvailabilityV143.readablePages,n-2);
 const shell=buildPdfStudyShellV143(prepared);
 const mapped=originalExplainedPagesV122(shell);
 assert.equal(mapped.length,n);
 assert.ok(mapped.every((p,i)=>p.physicalPage===i+1));
 assert.equal(mapped.filter(p=>p.sourceUnavailableV143).length,2);
 assert.ok(shell.quality.mirrorStructureAudit.valid);
 assert.equal(shell.quality.fidelityGate.paragraphsChecked,0);
 assert.throws(()=>preparePdfStudySourceV143({...original,pages:original.pages.slice(1)}),/incompleta/);
 assert.throws(()=>preparePdfStudySourceV143({...original,originalFingerprint:'f'.repeat(64)}),/incompleta/);
 assert.throws(()=>preparePdfStudySourceV143({...original,integrity360:{issues:[{type:'page-duplicate',severity:'block'}]}}),/struttura/);
 assert.throws(()=>originalExplainedPagesV122({canonicalBookMap:original.canonicalBookMap}),/non verificata/);
 console.log('LAB143 physical map PASS: '+n+' pages, exact positions and two honest source reservations.');
}
const source=fixture(44),shell=buildPdfStudyShellV143(source);
const originals=originalExplainedPagesV122(shell);
const book={...shell,editionsV36:{version:EXPLAINED_POLICY_V126,sourceFingerprint:sha,onePassV135:true,
 pages:[],originalPages:44,totalChunkVariants:44,verifiedChunkVariants:0,complete:false}};
const originalFetch=globalThis.fetch,requests=[];
try{
 globalThis.fetch=async(url,options)=>{
  const pages=JSON.parse(options.body).pages||[];
  assert.ok(String(url).endsWith('/api/explained/v141'));
  requests.push(...pages.map(p=>p.id));
  assert.ok(pages.every(p=>p.id!=='p2'&&p.id!=='p44'));
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({engine:'ai',
   version:EXPLAINED_POLICY_V126,phase:'explain',repairContractV127:'lab127-automatic-recovery-v1',
   pages:pages.map(p=>({id:p.id,glossary:[],segments:p.segments.map(x=>({id:x.id,
     text:'z'.repeat(Math.max(1,Math.round(studyUnitsV126(x.source)/2)))}))}))})};
 };
 const out=await generateExplainedBookV126(book,{fastLengthV139:true,glossaryPrecisionV140:true,tailReliableV141:true});
 assert.equal(out.complete,true);assert.equal(out.completeWithReservations,true);
 assert.equal(out.verifiedChunkVariants,42);assert.equal(out.acceptedWithReserveV127,2);
 assert.equal(out.localReadV135.pages,42);
 assert.equal(requests.length,42);assert.equal(new Set(requests).size,42);
 for(const i of [1,43]){
  const row=out.pages[i];assert.equal(row.review.ready,false);
  assert.equal(row.review.sourceUnavailableV143,true);
  assert.ok(reserveAcceptedV127(originals[i],row));
  assert.deepEqual(row.segments,[]);
 }
 const complete={...book,editionsV36:out};
 const layout=composeExplainedSheetsV122(complete,{requireComplete:true});
 assert.equal(layout.sourcePages,44);
 assert.ok(layout.pages.some(p=>p.sourcePage===2&&p.reserved&&p.rows.some(r=>r.text.includes('senza testo selezionabile'))));
 const recovered=fixture(44,true),next=buildPdfStudyShellV143(recovered);
 assert.equal(samePdfPageMapV143(shell.canonicalBookMap,next.canonicalBookMap),false);
 const migrated=migratePdfCheckpointV143(complete,next);
 assert.equal(migrated.editionsV36.complete,false);
 assert.equal(migrated.editionsV36.pages[1],null);
 // Chapter anchors can move during recheck; never retain a changed page's input.
 assert.equal(migrated.editionsV36.pages[0]?.id,'p1');
 assert.equal(migrated.editionsV36.pages[43]?.review.sourceUnavailableV143,true);
 const record={id:'test',originalFile:{type:'application/pdf',name:'test.pdf'},fileName:'test.pdf',sourceData:source,studyBook:null};
 let saved,readOpts;
 const result=await reacquireFromSavedPdf('test',{allowPartialPdfV143:true,loadBook:async()=>record,
  read:async(file,opts)=>{readOpts=opts;return recovered;},saveBook:async(row)=>{saved=row;return row;},
  build:async()=>{throw Error('Legacy builder must not run');}});
 assert.equal(result.record.id,'test');assert.equal(saved.originalFile,record.originalFile);
 assert.ok(readOpts.retryPages.includes(2)&&readOpts.retryPages.includes(44));
 assert.deepEqual(saved.sourceData.sourceAvailabilityV143.reservedSourcePages,[44]);
 assert.equal(saved.studyBook,null);
 console.log('LAB143 PASS: generation completes 42 readable + 2 reserved; local targeted recheck, no fictitious text.');
}finally{globalThis.fetch=originalFetch;}
const app=readFileSync('src/AppV15.jsx','utf8');
assert.ok(app.includes('buildPdfStudyShellV143(sourceData)'));
assert.ok(app.includes('allowPartialPdfV143:true'));
assert.ok(app.includes('sourceMapMatch:sourceData.sourceFormat'));
