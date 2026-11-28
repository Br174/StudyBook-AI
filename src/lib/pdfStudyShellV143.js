// LAB143: allow a PDF's readable pages to proceed without asserting that
// pages with absent text have been read. Physical numbering and original bytes
// are still mandatory. No OCR, no visual extraction, no invented source.
import {auditMirrorAgainstSource} from './libroSpecchioV35.js';
import {originalExplainedPagesV122} from './explainedPolicyV122.js';
import {EXPLAINED_POLICY_V126} from './explainedStagesV126.js';
export const PDF_PARTIAL_POLICY_V143='lab143-pdf-page-local-source-reservation-v1';
const unavailable=new Set(['text-unavailable','failed','ocr-pending']);
const text=x=>String(x??'');
export function preparePdfStudySourceV143(source){
 const m=source?.canonicalBookMap,raw=source?.pages;
 if(source?.sourceFormat!=='pdf'||!m||!Array.isArray(raw)||!Array.isArray(m.pages)||
    !Number.isInteger(m.pageCount)||m.pageCount<1||m.pageCount>2000||
    raw.length!==m.pageCount||m.pages.length!==m.pageCount||
    !/^[a-f0-9]{64}$/iu.test(m.originalFingerprint||'')||
    source.originalFingerprint!==m.originalFingerprint)
  throw Error('Mappa PDF originale incompleta: riesaminare il file conservato.');
 const hard=(source.integrity360?.issues||[]).filter(x=>x.severity==='block'&&x.type!=='page-unverified');
 if(hard.length)throw Error('Numerazione o struttura PDF non valida: riesaminare il file originale.');
 let readable=0;
 const pending=[];
 for(let i=0;i<m.pageCount;i++){
  const p=raw[i],c=m.pages[i];
  if(p?.pageNumber!==i+1||c?.physicalPage!==i+1||text(p.text)!==text(c.text)||
     p.status!==c.sourceStatus||!(p.status==='verified'||unavailable.has(p.status)))
   throw Error('Mappa PDF incoerente alla pagina '+(i+1)+'.');
  if(p.status!=='verified')pending.push(i+1);
  else if(text(p.text).trim())readable++;
 }
 if(!readable||!source.chapters?.some(c=>c.paragraphs?.length))
  throw Error('Nessun testo PDF selezionabile: usare lo Scanner per le pagine immagine.');
 return {...source,canonicalBookMap:{...m,sourceFormat:'pdf',partialPdfPolicyV143:PDF_PARTIAL_POLICY_V143},
  sourceAvailabilityV143:{readablePages:readable,reservedSourcePages:pending,
    pageCount:m.pageCount,semanticCertified:false}};
}
export function buildPdfStudyShellV143(source){
 const prepared=preparePdfStudySourceV143(source),map=prepared.canonicalBookMap;
 const chapters=prepared.chapters.map((chapter,ci)=>({...chapter,
  sections:(chapter.sections||[]).map(x=>({...x})),
  paragraphs:(chapter.paragraphs||[]).map((p,i)=>{
   const meta=chapter.paragraphMeta?.[i]||{};
   const original=typeof p==='string'?p:text(p?.original||p?.text);
   return {original,summary:original,dsaSummary:original,sourcePageStart:meta.pageStart||chapter.pageStart,
    sourcePageEnd:meta.pageEnd||meta.pageStart||chapter.pageStart,
    sourceSection:meta.sectionTitle||null,sourceChapterIndex:ci,sourceParagraphIndex:i,
    engine:'locale',editionPending:true,semanticCertified:false};
  })}));
 const audit=auditMirrorAgainstSource(map,{chapters});
 if(!audit.valid)throw Error('Capitoli PDF fuori ordine: originale conservato.');
 const paragraphs=chapters.reduce((n,c)=>n+c.paragraphs.length,0);
 return {version:9,engine:'locale',sourceStructure:prepared.structure,chapters,
  canonicalBookMap:map,sourceAvailabilityV143:prepared.sourceAvailabilityV143,
  studyShellV143:PDF_PARTIAL_POLICY_V143,
  quality:{mirrorStructureAudit:audit,paragraphs,localParagraphs:paragraphs,
   aiParagraphs:0,mixedParagraphs:0,
   sourceProvenance:{originalFingerprint:map.originalFingerprint,
    pageCount:map.pageCount,verifiedPages:prepared.integrity360?.verifiedPages,
    reservedSourcePages:prepared.sourceAvailabilityV143.reservedSourcePages,semanticCertified:false},
   fidelityGate:{paragraphsChecked:0,paragraphsPassed:0,paragraphsFailed:0,
    conceptUnits:null,protectedItems:null,recoveredUnits:0,averageCoveragePercent:null,
    compressionPercent:null,passed:null,semanticCertified:false}}};
}
// Same bytes alone do not guarantee identical extraction. Only reuse a full
// checkpoint when the canonical page content/status and chapter anchors match.
export function samePdfPageMapV143(a,b){
 if(!a||!b||a.originalFingerprint!==b.originalFingerprint||a.pageCount!==b.pageCount||
    a.pages?.length!==a.pageCount||b.pages?.length!==b.pageCount)return false;
 if(JSON.stringify(a.chapters||[])!==JSON.stringify(b.chapters||[]))return false;
 return a.pages.every((p,i)=>p.physicalPage===b.pages[i]?.physicalPage&&
  p.sourceStatus===b.pages[i]?.sourceStatus&&text(p.text)===text(b.pages[i]?.text));
}
// Explicit source recheck: preserve only checkpoints whose exact page inputs
// are unchanged. Recovered pages become pending, not falsely completed.
export function migratePdfCheckpointV143(oldBook,shell){
 const old=oldBook?.editionsV36;
 if(old?.version!==EXPLAINED_POLICY_V126)
  throw Error('Edizione precedente conservata: aprire il PDF originale per il nuovo studio.');
 if(old.sourceFingerprint!==shell.canonicalBookMap.originalFingerprint)
  throw Error('Checkpoint di un PDF diverso: precedente conservato.');
 const before=originalExplainedPagesV122(oldBook),after=originalExplainedPagesV122(shell);
 const signature=p=>JSON.stringify([p?.id,p?.sourceUnavailableV143===true,p?.sourceLineCount,
  p?.segments,p?.headings]);
 const pages=after.map((p,i)=>signature(p)===signature(before[i])&&old.pages?.[i]?.id===p.id
  ?old.pages[i]:null);
 if(samePdfPageMapV143(oldBook.canonicalBookMap,shell.canonicalBookMap))
  return {...oldBook,canonicalBookMap:shell.canonicalBookMap,sourceAvailabilityV143:shell.sourceAvailabilityV143};
 const verified=pages.filter(p=>p?.review?.ready===true).length;
 return {...shell,editionsV36:{version:EXPLAINED_POLICY_V126,
  sourceFingerprint:shell.canonicalBookMap.originalFingerprint,onePassV135:true,
  pages,originalPages:after.length,totalChunkVariants:after.length,
  verifiedChunkVariants:verified,verifiedChunks:verified,draftUnitsSaved:pages.filter(Boolean).length,
  complete:false,status:'partial',phase:'draft',checkpointPersistent:true,semanticCertified:false}};
}
