import StopWork159 from './StopWorkV159.jsx';
import React,{useEffect,useMemo,useState} from 'react';
import {readGlobalV152,deleteGlobalV152} from '../lib/globalSynthesisV152.js';
import {VoiceButtonV151,VoiceWordsV151,useReadingVoiceV151,toggleVoiceV151} from './ReadingVoiceV151.jsx';
import {leaveBookVoiceV151} from '../lib/bookSpeechV151.js';
import StudyMode from './StudyMode.jsx';
import {globalPauseLabelV154} from '../lib/globalAutoResumeV154.js';
import './GlobalSynthesisV154.css';
import {readerCssVariables} from '../lib/accessibility.js';
import {RichText,GlossaryDialog156} from './ExplainedReaderV122.jsx';
import {globalGlossary157,readGlobalSimple157,makeGlobalSimple157,globalSimpleVoice157} from '../lib/globalReaderV157.js';
import {studyBlocks159} from '../lib/studyPresentationV159.js';
import {visibleReadingTextV148} from '../lib/readingTypographyV148.js';
import {exportGlobalPdf157} from '../lib/exportGlobalPdfV157.js';
export const exportGlobalV152=(state,accessibility,id,options)=>exportGlobalPdf157(id,state,accessibility,options);
export function GlobalReaderV152({id,state,accessibility,onClose}){
 const [index,setIndex]=useState(0),[offset,setOffset]=useState(-1),[simpleOffset,setSimpleOffset]=useState(-1),[error,setError]=useState(''),[study,setStudy]=useState(false),[chapter,setChapter]=useState(0);
 const [glossary,setGlossary]=useState([]),[term,setTerm]=useState(null),[glossaryError,setGlossaryError]=useState(''),[glossaryBusy,setGlossaryBusy]=useState(false),[retry,setRetry]=useState(0);
 const [simple,setSimple]=useState(null),[simpleBusy,setSimpleBusy]=useState(false),[simpleError,setSimpleError]=useState(''),[pdfStatus,setPdfStatus]=useState('');
 const owner='global:'+id,voice=useReadingVoiceV151(owner),p=state.pages[index],style=readerCssVariables(accessibility);
 const items=useMemo(()=>state.pages.map(x=>({label:String(x.label),text:[x.title,...studyBlocks159(x.text).map(b=>b.text)].filter(Boolean).map(visibleReadingTextV148).join('\n')})),[state]);
 const requestRef=React.useRef(null),pdfRef=React.useRef(null),pageRef=React.useRef(''),simpleRef=React.useRef(null);
 const pageKey=String(p.label);pageRef.current=pageKey;
 useEffect(()=>()=>{requestRef.current?.abort();pdfRef.current?.abort();},[]);
 useEffect(()=>{if(voice.playing&&voice.owner===owner&&['global','simple'].includes(voice.mode)){const n=state.pages.findIndex(x=>String(x.label)===String(voice.label));if(n>=0)setIndex(n);}},[voice.label,voice.playing,voice.owner,voice.mode]);
 useEffect(()=>{
  setOffset(-1);setSimpleOffset(-1);setTerm(null);setSimple(null);setSimpleError('');setSimpleBusy(false);
  let live=true;void readGlobalSimple157(id,p).then(x=>{if(live)setSimple(x);}).catch(e=>{if(live)setSimpleError(e.message);});
  return()=>{live=false;};
 },[id,p]);
 useEffect(()=>{
  let live=true;setGlossary([]);setGlossaryError('');setGlossaryBusy(true);
  void globalGlossary157(id,state,p).then(x=>{if(live)setGlossary(x);}).catch(e=>{if(live)setGlossaryError(e.message);}).finally(()=>{if(live)setGlossaryBusy(false);});
  return()=>{live=false;};
 },[id,state,p,retry]);
 function move(n){leaveBookVoiceV151(owner);requestRef.current?.abort();setIndex(n);}
 async function explain(){
  if(requestRef.current)return;
  const c=new AbortController();requestRef.current=c;const label=pageKey;
  setSimpleBusy(true);setSimpleError('');
  try{const result=await makeGlobalSimple157(id,state,p,{signal:c.signal});if(!c.signal.aborted&&pageRef.current===label){setSimple(result);setTimeout(()=>simpleRef.current?.scrollIntoView({behavior:'smooth',block:'start'}),0);}}
  catch(e){if(!c.signal.aborted&&pageRef.current===label)setSimpleError(e.message);}
  finally{if(requestRef.current===c)requestRef.current=null;if(pageRef.current===label)setSimpleBusy(false);}
 }
 async function speakSimple(){
  try{const list=await globalSimpleVoice157(id,state);
   toggleVoiceV151({state:voice,owner,mode:'simple',items:list,label:p.label,offset:simpleOffset,settings:accessibility,title:state.title});
  }catch(e){setSimpleError(e.message);}
 }
 async function pdf(){
  if(pdfRef.current)return;const c=new AbortController();pdfRef.current=c;setError('');setPdfStatus('Preparo il PDF…');
  try{await exportGlobalV152(state,accessibility,id,{signal:c.signal,onProgress:setPdfStatus});}
  catch(e){if(!c.signal.aborted)setError(e.message);}
  finally{pdfRef.current=null;setPdfStatus('');}
 }
 const studyBook=useMemo(()=>({chapters:state.pages.map((x,i)=>({title:x.title||'Pagina '+x.label,pageStart:i+1,paragraphs:[{original:x.text,summary:x.text,dsaSummary:x.text,sourcePageStart:i+1,sourcePageEnd:i+1,glossary:[]}]}))}),[state]);
 if(study)return <StudyMode book={studyBook} sourceBook={studyBook} bookTitle={state.title} bookId={owner} initialMode="study" chapterIndex={chapter} onChapterChange={setChapter} accessibility={accessibility} dsaMode={true} onClose={()=>setStudy(false)}/>;
 let blockOffset=p.title?visibleReadingTextV148(p.title).length+1:0;
 return <section className="sb-explained-reader sb-mobile-reader156 sb-global-reader157" style={style} aria-label="Sintesi generale">
  <header className="sb-explained-toolbar">
   <div className="sb-global157-top"><button type="button" onClick={onClose}>← Indietro</button><strong>Sintesi generale</strong><button type="button" disabled={!!pdfStatus} onClick={()=>void pdf()}>PDF</button></div>
   <button type="button" className="sb-explained-simple sb-global157-simple" disabled={simpleBusy} onClick={()=>void explain()}>{simpleBusy?'Gemini sta spiegando…':'In parole semplici'}</button>
   <nav className="sb-explained-page-controls" aria-label="Navigazione sintesi"><button type="button" aria-label="Pagina precedente" disabled={index===0} onClick={()=>move(index-1)}>‹</button><label className="sb-explained-page-select">Pagina<select aria-label="Pagina sintesi" value={index} onChange={e=>move(Number(e.target.value))}>{state.pages.map((x,i)=><option key={i} value={i}>{x.label}</option>)}</select><span className="sb-explained-page-total">di {state.pages.length}</span></label><button type="button" aria-label="Pagina successiva" disabled={index===state.pages.length-1} onClick={()=>move(index+1)}>›</button></nav>
   <button type="button" className="sb-explained-study-link" onClick={()=>{leaveBookVoiceV151(owner);setChapter(index);setStudy(true);}}>Studia: carte, quiz e interrogazione</button>
  </header>
  <article className="sb-explained-sheet sb-global157-sheet">
   <header className="sb-explained-pagehead sb-voice-heading151"><strong>{state.title} · Pagina {p.label}</strong><VoiceButtonV151 playing={voice.playing&&voice.owner===owner&&voice.mode==='global'} onClick={()=>toggleVoiceV151({state:voice,owner,mode:'global',items,label:p.label,offset,settings:accessibility,title:state.title})}/></header>
   {state.missing?.length>0&&<p role="status">Sintesi del testo disponibile: {state.missing.length} pagine originali prive di testo.</p>}
   <div className="sb-explained-body"><div className="sb-explained-paragraph"><h2><VoiceWordsV151 text={visibleReadingTextV148(p.title)} selected={offset} onSelect={setOffset}/></h2>{studyBlocks159(p.text).map((b,i)=>{const at=blockOffset;blockOffset+=visibleReadingTextV148(b.text).length+1;return b.kind==='chapter-title'?<h2 key={i}><VoiceWordsV151 text={visibleReadingTextV148(b.text)} base={at} selected={offset} onSelect={setOffset}/></h2>:b.kind==='section-title'?<h3 key={i}><VoiceWordsV151 text={visibleReadingTextV148(b.text)} base={at} selected={offset} onSelect={setOffset}/></h3>:<p key={i} style={{whiteSpace:'pre-wrap'}}><RichText value={b.text} glossary={glossary} onTerm={setTerm} base={at} selected={offset} onWord={setOffset}/></p>;})}</div></div>
   {glossaryBusy&&<small role="status">Preparo le definizioni…</small>}
   {glossaryError&&<div className="sb-explained-glossary-request"><p role="alert">{glossaryError}</p><button type="button" onClick={()=>setRetry(n=>n+1)}>Riprova definizioni</button></div>}
   {pdfStatus&&<p role="status">{pdfStatus}</p>}
   {(error||voice.owner===owner&&voice.error)&&<p role="alert">{error||voice.error}</p>}
  </article>
  <div className="sb-explained-extra" ref={simpleRef}>
   {simpleError&&<p role="alert" className="sb-explained-notice">{simpleError}</p>}
   {simple?.text&&<article aria-label={'In parole semplici · Pagina '+p.label}><div className="sb-voice-heading151"><strong>In parole semplici · Pagina {p.label}</strong><VoiceButtonV151 playing={voice.playing&&voice.owner===owner&&voice.mode==='simple'} onClick={()=>void speakSimple()}/></div><p><RichText value={simple.text} glossary={glossary} onTerm={setTerm} selected={simpleOffset} onWord={setSimpleOffset}/></p></article>}
  </div>
  {term&&<GlossaryDialog156 entry={term} onClose={()=>setTerm(null)} style={style}/>}
 </section>;
}
export function GlobalLibraryV152({items,accessibility,onOpen,onRefresh,onRepeat}){
 const [records,setRecords]=useState([]),[pdfBusy,setPdfBusy]=useState(''),[pdfError,setPdfError]=useState(''),[pdfProgress,setPdfProgress]=useState('');
 async function download(id,state){if(pdfBusy)return;setPdfBusy(id);setPdfError('');try{await exportGlobalV152(state,accessibility,id,{onProgress:setPdfProgress});}catch(e){setPdfError(e.message);}finally{setPdfBusy('');setPdfProgress('');}}
 useEffect(()=>{let live=true;void Promise.all(items.map(async item=>({item,state:await readGlobalV152(item.id)}))).then(x=>{if(live)setRecords(x.filter(y=>y.state?.complete));});return()=>{live=false};},[items]);
 return <div>{pdfProgress&&<p role="status">{pdfProgress}</p>}{pdfError&&<p role="alert">{pdfError}</p>}{records.length?records.map(({item,state})=><article key={item.id} className="sb-rework-book-card"><strong>{item.fileName}</strong><p>{state.pages.length} pagine · Sintesi generale</p><button onClick={()=>onOpen(item.id,state)}>Leggi / Studia</button><button disabled={!!pdfBusy} onClick={()=>void download(item.id,state)}>Scarica PDF</button><button onClick={()=>onRepeat?.(item.id,'global')}>Ripeti sintesi generale</button><button onClick={async()=>{if(window.confirm('Eliminare soltanto la sintesi generale?')){await deleteGlobalV152(item.id);setRecords(old=>old.filter(x=>x.item.id!==item.id));onRefresh?.();}}}>Elimina sintesi</button></article>):<p>Nessuna sintesi generale completata.</p>}</div>;
}
export function GlobalChoiceV152({job,onConfirm,onCancel,onStop}){
 const [choice,setChoice]=useState(null),[deep,setDeep]=useState(job.deep153??!job.repeat);
 useEffect(()=>setChoice(job.repeat?job.state?.plan?.recommended:job.state?.selected||job.state?.plan?.recommended||null),[job.state?.plan,job.repeat]);
 const pauseTime=globalPauseLabelV154(job.pause);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{if(!pauseTime)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[pauseTime]);
 const seconds=Math.max(0,Math.ceil((Date.parse(job.pause?.retryAt||'')-now)/1000));
 return <section className="sb-independent146 sb-global154" aria-label="Prepara sintesi generale">
  <header className="sb-independent146-header"><strong>Sintesi generale</strong><button type="button" disabled={job.busy} onClick={onCancel}>Chiudi</button></header>
  <article className="sb-settings-card sb-global154-card"><h2>{job.title}</h2>{(job.busy||job.error)&&<StopWork159 label="Sintesi generale" title={job.title} done={job.state?.pages?.length} total={job.count154} onStop={onStop}/>}
   {job.busy?<div className="sb-global154-notice" role="status"><strong>Elaborazione in corso</strong><p>{job.progress||'Analisi in corso…'}</p><div className="sb-global154-progress" aria-hidden="true"><span/></div></div>:
    job.error?<><div className="sb-global154-notice" role="status"><strong>{pauseTime?'Ripresa automatica programmata':'Elaborazione sospesa'}</strong><p>{job.error}</p>{pauseTime&&<><p className="sb-global154-time">{seconds>0?Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s':'Ripresa in corso…'}</p><p>{job.pause?.estimated?'Pausa precauzionale stimata da StudyBook.':'Orario determinato dal servizio Gemini.'}</p><p>Non occorre premere alcun pulsante. La sintesi ripartirà automaticamente dal checkpoint con l’app attiva; se Android la sospende, riprenderà alla riapertura.</p></>}{job.count154&&<p>Sintesi di {job.count154} pagine · {job.state?.pages?.length||0} salvate.</p>}</div><button className="primary-button sb-global154-action" type="button" onClick={()=>onConfirm(null,deep)}>Riprendi dal checkpoint</button></>:
    job.state?.plan?<><p className="sb-global154-reason">{job.state.plan.reason}</p><div className="sb-global154-options">{job.state.plan.options.map(x=><button type="button" key={x.pages} aria-pressed={choice===x.pages} className="sb-global154-option" onClick={()=>setChoice(x.pages)}><strong>{x.pages} pagine</strong><span>{x.label}</span>{x.pages===job.state.plan.recommended&&<small>Consigliata dall’AI</small>}</button>)}</div><label className="sb-global154-toggle"><span>Avvia poi automaticamente il riassunto al 50%</span><input type="checkbox" checked={deep} onChange={e=>setDeep(e.target.checked)}/><span className="sb-global154-switch" aria-hidden="true"/></label><button className="primary-button sb-global154-action" type="button" disabled={!choice} onClick={()=>onConfirm(choice,deep)}>Avvia sintesi</button></>:null}
   {!job.busy&&!job.repeat&&<button className="secondary-button sb-global154-action" type="button" onClick={()=>onConfirm(0,true)}>Solo riassunto al 50%</button>}
  </article>
 </section>;
}
