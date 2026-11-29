import React,{useEffect,useMemo,useRef,useState} from 'react';
import {composeExplainedSheetsV122} from '../lib/explainedLayoutV122.js';
import {explainStudyPageOnDemandV49} from '../lib/pageSimpleV49.js';
import {readSimplePageV50,saveSimplePageV50,listSimplePagesV50} from '../lib/simplePagesStoreV50.js';
import {mergePageGlossaryV150,needsGlossaryV150} from '../lib/glossaryRecoveryV150.js';
import {glossaryCacheKeyV140,readLegacyGlossaryV140,
 saveLegacyGlossaryV140,requestLegacyGlossaryV140} from '../lib/legacyGlossaryV140.js';
import {requestPageReformulationV132,applyApprovedReformulationsV132} from '../lib/pageReformulationV132.js';
import {readReformulationsV132,acceptReformulationV132} from '../lib/reformulationsStoreV132.js';
import './ExplainedReaderV122.css';
import {VoiceButtonV151,VoiceWordsV151,useReadingVoiceV151,toggleVoiceV151} from './ReadingVoiceV151.jsx';
import {leaveBookVoiceV151} from '../lib/bookSpeechV151.js';

import {readingRunsV148,visibleReadingTextV148} from '../lib/readingTypographyV148.js';
import {readerCssVariables} from '../lib/accessibility.js';
import {createPortal} from 'react-dom';
const termKey156=v=>visibleReadingTextV148(v).trim().replace(/\s+/gu,' ').toLocaleLowerCase('it-IT');
export function GlossaryDialog156({entry,onClose,style}){
 const ref=useRef(null);
 useEffect(()=>{const d=ref.current;d.showModal();return()=>{if(d.open)d.close();};},[]);
 return createPortal(<dialog ref={ref} className="sb-glossary-dialog156" style={style} aria-label={'Glossario: '+entry.term} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
 <div className="sb-glossary-content156"><header><strong>{visibleReadingTextV148(entry.term)}</strong><button type="button" aria-label="Chiudi definizione" onClick={onClose}>×</button></header><p>{visibleReadingTextV148(entry.definition)}</p></div></dialog>,document.body);
}
export function RichText({value,glossary=[],onWord,base=0,selected=-1,onTerm}){
 let position=base;
 return <>{readingRunsV148(value,glossary).map((run,i)=>{const offset=position;position+=run.text.length;
 const entry=run.kind==='term'&&onTerm?glossary.find(g=>termKey156(g?.term)===termKey156(run.text)&&String(g?.definition||'').trim()):null;
 if(entry)return <button type="button" key={i} className={'sb-term148 sb-term156'+(selected>=offset&&selected<position?' sb-voice-selected151':'')} aria-haspopup="dialog" aria-label={'Definizione: '+entry.term} onClick={()=>{onWord?.(offset);onTerm(entry);}}>{run.text}</button>;
 const content=onWord?<VoiceWordsV151 text={run.text} base={offset} selected={selected} onSelect={onWord}/>:run.text;
 return run.kind==='plain'?<React.Fragment key={i}>{content}</React.Fragment>:<strong key={i} className={run.kind==='term'?'sb-term148':'sb-bold148'}>{content}</strong>;
 })}</>;
}

export default function ExplainedReaderV122({book,bookId='',bookTitle='',chapterIndex=0,onClose,onStudy,onReformulated,accessibility}){
 const [accepted,setAccepted]=useState(null),[candidate,setCandidate]=useState(null);
 const [rewriteBusy,setRewriteBusy]=useState(false),[rewriteError,setRewriteError]=useState('');
 const rewriteRequest=useRef(null);
 const rewriteVariant=useRef(0);
 useEffect(()=>{
  let live=true;setAccepted(null);setCandidate(null);setRewriteError('');
  if(bookId)void readReformulationsV132(bookId).then(x=>{if(live)setAccepted(x);})
   .catch(e=>{if(live)setRewriteError(e.message);});
  return ()=>{live=false;};
 },[bookId,book?.canonicalBookMap?.originalFingerprint]);
 const readingBook=useMemo(()=>{
  try{return applyApprovedReformulationsV132(book,accepted);}
  catch{return book;} // source changed: preserve the verified original reader
 },[book,accepted]);
 const output=useMemo(()=>composeExplainedSheetsV122(readingBook),[readingBook]);
 const pages=output.pages;
 const [index,setIndex]=useState(0);
 const [term156,setTerm156]=useState(null);
 const readerStyle156=readerCssVariables(accessibility);
 const [simple,setSimple]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const activeRequest=useRef(null);
 const simpleRequests=useRef(new Map());
 const simpleLabelRef=useRef('');
 const [voiceOffset,setVoiceOffset]=useState(-1),[simpleOffset,setSimpleOffset]=useState(-1);
 const [voiceAutoPage,setVoiceAutoPage]=useState(false);
 const voiceOwner='explained:'+bookId;
 const voice=useReadingVoiceV151(voiceOwner);
 const scrollRoot=useRef(null);
 const explanationRef=useRef(null);
 useEffect(()=>{
  const start=book?.chapters?.[chapterIndex]?.pageStart||1;
  const position=pages.findIndex(p=>p.sourcePage===start);
  setIndex(Math.max(0,position));
 },[chapterIndex,book?.canonicalBookMap?.originalFingerprint]);
 const page=pages[Math.min(index,Math.max(0,pages.length-1))];
 simpleLabelRef.current=String(page?.label||'');
 const spokenPages=useMemo(()=>pages.map(p=>({label:p.label,text:p.ready?p.rows.filter(r=>['paragraph','chapter-title','section-title'].includes(r.kind)).map(r=>visibleReadingTextV148(r.text)).join('\n'):''})),[pages]);
 const rowOffsets=useMemo(()=>{let offset=0;return (page?.rows||[]).map(r=>{const n=offset;if(['paragraph','chapter-title','section-title'].includes(r.kind))offset+=visibleReadingTextV148(r.text).length+1;return n;});},[page]);
 useEffect(()=>{setVoiceOffset(-1);setSimpleOffset(-1);setTerm156(null);},[page?.label]);
 useEffect(()=>{
  if(!voice.playing||voice.owner!==voiceOwner||!voice.label)return;
  const next=pages.findIndex(p=>String(p.label)===String(voice.label));
  if(next>=0&&next!==index){setVoiceAutoPage(true);navigatePage(next,true);}
 },[voice.label,voice.playing,voice.owner]);
 async function speakPage(mode){
  if(mode==='simple'){
   if(!simple?.text||String(simple.label)!==String(page?.label))return;
   if(voice.playing&&voice.owner===voiceOwner&&voice.mode==='simple'){toggleVoiceV151({state:voice,owner:voiceOwner,mode});return;}
   const items=(await listSimplePagesV50(bookId)).map(p=>({label:p.label,text:visibleReadingTextV148(p.text)}));
   // The current displayed record is authoritative, even if IndexedDB read is delayed.
   const here=items.findIndex(p=>String(p.label)===String(page.label));
   const current={label:page.label,text:visibleReadingTextV148(simple.text)};
   if(here>=0)items[here]=current;else items.push(current);
   items.sort((a,b)=>String(a.label).localeCompare(String(b.label),'it',{numeric:true}));
   toggleVoiceV151({state:voice,owner:voiceOwner,mode,items,label:page.label,offset:simpleOffset,settings:accessibility,title:bookTitle});
  }else toggleVoiceV151({state:voice,owner:voiceOwner,mode,items:spokenPages,label:page.label,offset:voiceOffset,settings:accessibility,title:bookTitle});
 }
 const [glossaryRetry,setGlossaryRetry]=useState(0);
 const [manualGlossary,setManualGlossary]=useState(null);
 const [glossaryBusy,setGlossaryBusy]=useState(false);
 const [glossaryError,setGlossaryError]=useState('');
 const glossaryRequest=useRef(null);
 const sourceRecord=useMemo(()=>readingBook?.editionsV36?.pages?.find(p=>Number(p?.sourcePage)===Number(page?.sourcePage)||p?.id==='p'+page?.sourcePage),[readingBook,page?.sourcePage]);
 const explainedFullText=useMemo(()=>(sourceRecord?.segments||[]).map(part=>String(part.text||'')).join('\n'),[sourceRecord]);
 const originalText=String(book?.canonicalBookMap?.pages?.[page?.sourcePage-1]?.text||'');
 const automaticGlossary=useMemo(()=>mergePageGlossaryV150(explainedFullText,sourceRecord?.glossary),[explainedFullText,sourceRecord]);
 const sheetText=useMemo(()=>(page?.rows||[]).map(r=>r.text).join('\n'),[page]);
 const glossaryKey=useMemo(()=>{
  try{return glossaryCacheKeyV140(bookId,
    book?.canonicalBookMap?.originalFingerprint,page?.sourcePage,explainedFullText);}
  catch{return null;}
 },[bookId,book?.canonicalBookMap?.originalFingerprint,page?.sourcePage,explainedFullText]);
 const fullGlossary=useMemo(()=>mergePageGlossaryV150(explainedFullText,automaticGlossary,
  manualGlossary?.key===glossaryKey?manualGlossary.glossary:[]),[explainedFullText,automaticGlossary,manualGlossary,glossaryKey]);
 const glossary=useMemo(()=>mergePageGlossaryV150(sheetText,fullGlossary),[sheetText,fullGlossary]);
 const canRecover=Boolean(page?.ready&&bookId&&glossaryKey&&originalText.trim()&&explainedFullText.trim());
 useEffect(()=>{
  setManualGlossary(null);setGlossaryError('');setGlossaryBusy(false);
  if(!canRecover)return;
  let live=true;
  const controller=new AbortController();glossaryRequest.current=controller;
  void (async()=>{
   try{
    const saved=await readLegacyGlossaryV140(glossaryKey).catch(()=>null);
    if(!live)return;
    if(saved)setManualGlossary(saved);
    const merged=mergePageGlossaryV150(explainedFullText,automaticGlossary,saved?.glossary);
    if(!needsGlossaryV150(explainedFullText,merged))return;
    if(voiceAutoPage)return; // continuous speech itself never requests Gemini
    // A successful empty/partial response is cached, not retried on every visit.
    if(saved?.autoAttemptedV150===true&&glossaryRetry===0)return;
    setGlossaryBusy(true);
    const items=await requestLegacyGlossaryV140({
     originalText,explainedText:explainedFullText,signal:controller.signal});
    if(!live||controller.signal.aborted)return;
    const combined=mergePageGlossaryV150(explainedFullText,merged,items);
    const record=await saveLegacyGlossaryV140(glossaryKey,combined,{autoAttemptedV150:true}).catch(()=>({key:glossaryKey,glossary:combined,autoAttemptedV150:true}));
    if(live&&!controller.signal.aborted)setManualGlossary(record);
   }catch(error){
    if(live&&!controller.signal.aborted)setGlossaryError(error?.message||'Definizioni non disponibili.');
   }finally{
    if(live){setGlossaryBusy(false);if(glossaryRequest.current===controller)glossaryRequest.current=null;}
   }
  })();
  return ()=>{live=false;controller.abort();if(glossaryRequest.current===controller)glossaryRequest.current=null;};
 },[glossaryKey,canRecover,originalText,explainedFullText,automaticGlossary,glossaryRetry,voiceAutoPage]);
 function defineLegacyTerms(){if(canRecover&&!glossaryBusy)setGlossaryRetry(n=>n+1);}
 useEffect(()=>{
  let active=true;
  setSimple(null);setError('');setBusy(simpleRequests.current.has(String(page?.label||'')));
  if(bookId&&page?.label)readSimplePageV50(bookId,page.label).then(x=>{
   if(active)setSimple(old=>old?.label===page.label?old:x);
  }).catch(()=>{});
  return ()=>{active=false;};
 },[bookId,page?.label]);
 useEffect(()=>()=>{
  for(const c of simpleRequests.current.values())c.abort();simpleRequests.current.clear();
  activeRequest.current?.abort();
  rewriteRequest.current?.abort();
  glossaryRequest.current?.abort();
 },[]);
 async function rewritePage(){
  if(!page?.ready||!bookId||rewriteBusy)return;
  rewriteRequest.current?.abort();
  const controller=new AbortController();
  rewriteRequest.current=controller;setRewriteBusy(true);setRewriteError('');
  setCandidate(null);
  try{
   const proposal=await requestPageReformulationV132(book,page.sourcePage,{
    signal:controller.signal,variant:++rewriteVariant.current});
   if(!controller.signal.aborted)setCandidate(proposal);
  }catch(e){if(!controller.signal.aborted)setRewriteError(e.message||'Riformulazione non riuscita.');}
  finally{if(rewriteRequest.current===controller){rewriteRequest.current=null;setRewriteBusy(false);}}
 }
 function keepCurrentPage(){
  // Discard only the proposal. No change to book, accepted revisions or IndexedDB.
  setCandidate(null);setRewriteError('');
 }
 async function acceptPage(){
  if(!candidate||rewriteBusy)return;
  setRewriteBusy(true);setRewriteError('');
  try{
   const next=await acceptReformulationV132(bookId,candidate);
   setAccepted(next);setCandidate(null);
   // A bis/tris continuation can disappear after reflow: return to the source page.
   const first=pages.findIndex(p=>p.sourcePage===candidate.sourcePage);
   if(first>=0)setIndex(first);
   onReformulated?.();
  }catch(e){setRewriteError(e.message||'Salvataggio non riuscito.');}
  finally{setRewriteBusy(false);}
 }
 function navigatePage(next,automatic=false){
  const value=Number(next);
  if(!Number.isInteger(value)||value<0||value>=pages.length||value===index)return;
  if(!automatic){setVoiceAutoPage(false);leaveBookVoiceV151(voiceOwner);}
  rewriteRequest.current?.abort();rewriteRequest.current=null;
  if(pages[value]?.sourcePage!==page?.sourcePage){
   glossaryRequest.current?.abort();glossaryRequest.current=null;
   setGlossaryBusy(false);setGlossaryError('');setManualGlossary(null);setGlossaryRetry(0);
  }
  setRewriteBusy(false);setCandidate(null);setRewriteError('');
  setBusy(simpleRequests.current.has(String(pages[value]?.label||'')));setError('');rewriteVariant.current=0;
  setIndex(value);
  scrollRoot.current?.scrollTo?.({top:0,behavior:'instant'});
 }
 async function explainAgain(){
  if(!page?.ready||!bookId)return;
  const label=String(page.label);
  if(simpleRequests.current.has(label))return;
  const controller=new AbortController();
  simpleRequests.current.set(label,controller);setBusy(true);setError('');
  const timer=setTimeout(()=>controller.abort(),120000);
  try{
   const blocks=page.rows.filter(x=>['paragraph','chapter-title','section-title'].includes(x.kind))
    .map(x=>({kind:x.kind,text:x.text,editionPending:false}));
   if(!blocks.length)throw Error('Questa pagina non è ancora verificata.');
   const result=await explainStudyPageOnDemandV49({
    kind:'text',label,sourcePage:page.sourcePage,blocks
   },{bookTitle,signal:controller.signal});
   if(controller.signal.aborted)return;
   const saved=await saveSimplePageV50({bookId,label,text:result.text,bookTitle,incompleteSource:false});
   if(!controller.signal.aborted&&simpleLabelRef.current===label)setSimple(saved);
  }catch(e){if(simpleLabelRef.current===label)setError(controller.signal.aborted?'Richiesta interrotta. Riprova.':e?.message||'Spiegazione non disponibile.');}
  finally{
   clearTimeout(timer);
   if(simpleRequests.current.get(label)===controller)simpleRequests.current.delete(label);
   if(simpleLabelRef.current===label)setBusy(false);
  }
 }
 if(!page)return <p role="status">La mappa delle pagine non è disponibile.</p>;
 return <section className="sb-explained-reader sb-mobile-reader156" style={readerStyle156} ref={scrollRoot} aria-label="Libro spiegato">
  <header className="sb-explained-toolbar">
   <div className="sb-explained-toolbar-top">
    <button type="button" className="sb-explained-back" onClick={()=>onClose?.()}>← Torna al libro</button>
    <button type="button" className="sb-explained-simple" onClick={()=>void explainAgain()}
      disabled={!page.ready||busy||!bookId}
      title="Genera solo su richiesta; la spiegazione precedente resta memorizzata">
      {busy?'Gemini sta spiegando…':'In parole semplici'}
    </button>
   </div>
   <nav className="sb-explained-page-controls" aria-label="Navigazione pagine Libro spiegato">
    <button type="button" aria-label="Pagina precedente" disabled={index===0}
     onClick={()=>navigatePage(index-1)}>‹</button>
    <label className="sb-explained-page-select">Pagina
     <select value={index} aria-label="Scegli pagina" onChange={e=>navigatePage(Number(e.target.value))}>
      {pages.map((p,i)=><option value={i} key={p.label+'-'+i}>{p.label}</option>)}
     </select>
     <span className="sb-explained-page-total">di {pages.length}</span>
    </label>
    <button type="button" aria-label="Pagina successiva" disabled={index===pages.length-1}
     onClick={()=>navigatePage(index+1)}>›</button>
   </nav>
   {typeof onStudy==='function'&&<button type="button" className="sb-explained-study-link"
    onClick={()=>onStudy()}>Studia: carte, quiz e interrogazione</button>}
  </header>
  {!page.ready&&<p role="status" className="sb-explained-notice">
   {page.draft?'Bozza di Gemini da verificare. Il testo può contenere omissioni.':
    'Il testo elaborato di questa pagina non è ancora disponibile.'}</p>}
  <article className="sb-explained-sheet" aria-label={'Pagina '+page.label}>
   <header className="sb-explained-pagehead sb-rewrite-head">
    <span>Libro spiegato · Pagina {page.label}</span>
    <div className="sb-voice-actions151"><button type="button" disabled={!page.ready||!bookId||rewriteBusy}
     onClick={()=>void rewritePage()}>{rewriteBusy?'Riformulo…':'Riformula'}</button>
     <VoiceButtonV151 playing={voice.playing&&voice.owner===voiceOwner&&voice.mode==='explained'} disabled={!page.ready} onClick={()=>void speakPage('explained')}/></div>
   </header>
   <div className="sb-explained-grid sb-explained-no-glossary">
    <div className="sb-explained-body">
     {page.rows.map((r,i)=><div key={page.label+'-'+i} className="sb-explained-paragraph">
      {r.kind==='chapter-title'?<h2><VoiceWordsV151 text={visibleReadingTextV148(r.text)} base={rowOffsets[i]} selected={voiceOffset} onSelect={setVoiceOffset}/></h2>:
       r.kind==='section-title'?<h3><VoiceWordsV151 text={visibleReadingTextV148(r.text)} base={rowOffsets[i]} selected={voiceOffset} onSelect={setVoiceOffset}/></h3>:
       <p><RichText value={r.text} glossary={glossary} onTerm={setTerm156} base={rowOffsets[i]} selected={voiceOffset} onWord={r.kind==='paragraph'?setVoiceOffset:undefined}/></p>}
     </div>)}
    </div>
    {Boolean(page.ready&&bookId)&&(glossary.length===0||glossaryError)&&<div className="sb-glossary-recovery156">
     {(glossary.length===0||glossaryError)&&<div className="sb-explained-glossary-request">
      <p role="status">{glossaryBusy?'Ricerca automatica dei termini…':glossaryError?'Recupero non riuscito.': 'Nessuna definizione disponibile per i termini di questa pagina.'}</p>
      <button type="button" disabled={glossaryBusy||!canRecover}
       onClick={()=>void defineLegacyTerms()}>
       {glossaryBusy?'Definizioni in corso…':'Riprova definizioni'}
      </button>
      <small>Recupero separato dal riassunto, senza riscrivere la pagina.</small>
     </div>}
     {glossaryError&&<small role="alert" className="sb-explained-glossary-error">{glossaryError}</small>}
    </div>}
   </div>
   <footer>Pagina originale {page.sourcePage}
    {Number.isFinite(page.reduction)&&' · Riduzione '+page.reduction.toFixed(1)+'%'}
   </footer>
  </article>
  {(candidate||rewriteBusy||rewriteError)&&<section className="sb-rewrite-panel">
    <strong>Nuova riformulazione · Pagina {page.label}{String(page.label)!==String(page.sourcePage)?' (originale '+page.sourcePage+')':''}</strong>
    {rewriteBusy&&<p role="status">Gemini riformula la pagina originale. Una richiesta per ogni pressione; il testo salvato resta invariato.</p>}
    {rewriteError&&<p role="alert">{rewriteError}</p>}
    {candidate&&<>
     <article className="sb-rewrite-preview">
      {candidate.segments.map(seg=><p key={seg.id}><RichText value={seg.text} glossary={candidate.glossary||[]} onTerm={setTerm156}/></p>)}
      <small>Riduzione effettiva: {Number(candidate.review?.reduction||0).toFixed(1)}% · Obiettivo circa 50%</small>
      {!candidate.review?.sizeCompliant&&<p role="status">La riduzione è distante dal 50%. Può premere «Riformula ancora» se preferisce una nuova proposta.</p>}
     </article>
     <div className="sb-rewrite-buttons">
      <button type="button" disabled={rewriteBusy} onClick={()=>void acceptPage()}>Tieni riformulazione</button>
      <button type="button" disabled={rewriteBusy} onClick={keepCurrentPage}>Tieni versione corrente</button>
      <button type="button" disabled={rewriteBusy} onClick={()=>void rewritePage()}>Riformula ancora</button>
     </div>
    </>}
   </section>}
  {voice.owner===voiceOwner&&voice.error&&<p role="alert">{voice.error}</p>}
  <div className="sb-explained-extra" ref={explanationRef}>
   {error&&<p role="alert" className="sb-explained-notice">{error}</p>}
   {simple?.text&&<article aria-label={'Ulteriore spiegazione pagina '+page.label}>
    <div className="sb-voice-heading151"><strong>In parole semplici · Pagina {page.label}</strong><VoiceButtonV151 playing={voice.playing&&voice.owner===voiceOwner&&voice.mode==='simple'} onClick={()=>void speakPage('simple')}/></div>
    <p style={{whiteSpace:'pre-wrap'}}><RichText value={simple.text} glossary={glossary} onTerm={setTerm156} selected={simpleOffset} onWord={setSimpleOffset}/></p>
   </article>}
  </div>
 {term156&&<GlossaryDialog156 entry={term156} style={readerStyle156} onClose={()=>setTerm156(null)}/>}
  </section>;
}
