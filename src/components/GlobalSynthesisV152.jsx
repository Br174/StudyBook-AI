import React,{useEffect,useMemo,useState} from 'react';
import {jsPDF} from 'jspdf';
import {deliverBlob} from '../lib/fileDelivery.js';
import {readGlobalV152,deleteGlobalV152} from '../lib/globalSynthesisV152.js';
import {VoiceButtonV151,VoiceWordsV151,useReadingVoiceV151,toggleVoiceV151} from './ReadingVoiceV151.jsx';
import {leaveBookVoiceV151} from '../lib/bookSpeechV151.js';
import StudyMode from './StudyMode.jsx';
import {globalPauseLabelV154} from '../lib/globalAutoResumeV154.js';
import './GlobalSynthesisV154.css';
import {readerCssVariables,explainedPrintMetricsV156} from '../lib/accessibility.js';
export async function exportGlobalV152(state,accessibility){
 const metrics=explainedPrintMetricsV156(accessibility);
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
 const margin=17*metrics.marginScale,width=210-2*margin;let y=18;
 const paint=()=>{doc.setFillColor(...metrics.background);doc.rect(0,0,210,297,'F');};paint();
 for(let i=0;i<state.pages.length;i++){
  if(i){doc.addPage();paint();y=18;}
  const page=state.pages[i];
  doc.setFont('helvetica','bold');doc.setTextColor(23,103,171);doc.setFontSize(metrics.heading);
  for(const line of doc.splitTextToSize(String(page.title||'Sintesi generale'),width)){if(y>278){doc.addPage();paint();y=18;}doc.text(line,margin,y);y+=metrics.headingLine;}
  doc.setFont('helvetica','normal');doc.setTextColor(32,33,36);doc.setFontSize(metrics.body);
  for(const line of doc.splitTextToSize(String(page.text),width)){if(y>278){doc.addPage();paint();y=18;}doc.text(line,margin,y);y+=metrics.bodyLine;}
 }
 for(let n=1;n<=doc.getNumberOfPages();n++){doc.setPage(n);doc.setFontSize(9);doc.text(String(n),105,289,{align:'center'});}
 return deliverBlob(doc.output('blob'),state.title.replace(/\.[^.]+$/,'')+'_sintesi_generale.pdf');
}
export function GlobalReaderV152({id,state,accessibility,onClose}){
 const [index,setIndex]=useState(0),[offset,setOffset]=useState(-1),[error,setError]=useState(''),[study,setStudy]=useState(false),[chapter,setChapter]=useState(0);
 const owner='global:'+id,voice=useReadingVoiceV151(owner),p=state.pages[index];
 const items=useMemo(()=>state.pages.map(x=>({label:x.label,text:[x.title,x.text].filter(Boolean).join('\n')})),[state]);
 useEffect(()=>{if(voice.playing&&voice.owner===owner&&voice.mode==='global'){const n=state.pages.findIndex(x=>x.label===voice.label);if(n>=0)setIndex(n);}},[voice.label,voice.playing,voice.owner]);
 useEffect(()=>setOffset(-1),[index]);
 function move(n){leaveBookVoiceV151(owner);setIndex(n);}
 const studyBook=useMemo(()=>({chapters:state.pages.map((x,i)=>({title:x.title||'Pagina '+x.label,pageStart:i+1,paragraphs:[{original:x.text,summary:x.text,dsaSummary:x.text,sourcePageStart:i+1,sourcePageEnd:i+1,glossary:[]}]}))}),[state]);
 if(study)return <StudyMode book={studyBook} sourceBook={studyBook} bookTitle={state.title} bookId={owner} initialMode="study" chapterIndex={chapter} onChapterChange={setChapter} accessibility={accessibility} dsaMode={true} onClose={()=>setStudy(false)}/>;
 return <section className="sb-independent146 sb-global154 sb-global-reader156" style={readerCssVariables(accessibility)} aria-label="Sintesi generale">
  <header className="sb-independent146-header"><button onClick={onClose}>← Indietro</button><strong>Sintesi generale</strong><button onClick={()=>void exportGlobalV152(state,accessibility).catch(e=>setError(e.message))}>PDF</button></header>
  <article className="sb-explained-sheet">
   <header className="sb-voice-heading151"><strong>{state.title} · Pagina {p.label}</strong><VoiceButtonV151 playing={voice.playing&&voice.owner===owner} onClick={()=>toggleVoiceV151({state:voice,owner,mode:'global',items,label:p.label,offset,settings:accessibility,title:state.title})}/></header>
   <nav className="sb-explained-page-controls"><button disabled={index===0} onClick={()=>move(index-1)}>‹</button><select aria-label="Pagina sintesi" value={index} onChange={e=>move(Number(e.target.value))}>{state.pages.map((x,i)=><option key={i} value={i}>Pagina {x.label}</option>)}</select><button disabled={index===state.pages.length-1} onClick={()=>move(index+1)}>›</button></nav>
   <button type="button" onClick={()=>{leaveBookVoiceV151(owner);setChapter(index);setStudy(true);}}>Studia · Carte, quiz e interrogazione</button>
   {state.missing?.length>0&&<p role="status">Sintesi del testo disponibile: {state.missing.length} pagine originali prive di testo.</p>}
   <h2 style={{color:'#1767ab'}}><VoiceWordsV151 text={p.title} selected={offset} onSelect={setOffset}/></h2>
   <p style={{whiteSpace:'pre-wrap'}}><VoiceWordsV151 text={p.text} base={p.title?p.title.length+1:0} selected={offset} onSelect={setOffset}/></p>
   {(error||voice.owner===owner&&voice.error)&&<p role="alert">{error||voice.error}</p>}
  </article>
 </section>;
}
export function GlobalLibraryV152({items,accessibility,onOpen,onRefresh,onRepeat}){
 const [records,setRecords]=useState([]);
 useEffect(()=>{let live=true;void Promise.all(items.map(async item=>({item,state:await readGlobalV152(item.id)}))).then(x=>{if(live)setRecords(x.filter(y=>y.state?.complete));});return()=>{live=false};},[items]);
 return <div>{records.length?records.map(({item,state})=><article key={item.id} className="sb-rework-book-card"><strong>{item.fileName}</strong><p>{state.pages.length} pagine · Sintesi generale</p><button onClick={()=>onOpen(item.id,state)}>Leggi / Studia</button><button onClick={()=>void exportGlobalV152(state,accessibility)}>Scarica PDF</button><button onClick={()=>onRepeat?.(item.id,'global')}>Ripeti sintesi generale</button><button onClick={async()=>{if(window.confirm('Eliminare soltanto la sintesi generale?')){await deleteGlobalV152(item.id);setRecords(old=>old.filter(x=>x.item.id!==item.id));onRefresh?.();}}}>Elimina sintesi</button></article>):<p>Nessuna sintesi generale completata.</p>}</div>;
}
export function GlobalChoiceV152({job,onConfirm,onCancel}){
 const [choice,setChoice]=useState(null),[deep,setDeep]=useState(job.deep153??!job.repeat);
 useEffect(()=>setChoice(job.repeat?job.state?.plan?.recommended:job.state?.selected||job.state?.plan?.recommended||null),[job.state?.plan,job.repeat]);
 const pauseTime=globalPauseLabelV154(job.pause);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{if(!pauseTime)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[pauseTime]);
 const seconds=Math.max(0,Math.ceil((Date.parse(job.pause?.retryAt||'')-now)/1000));
 return <section className="sb-independent146 sb-global154" aria-label="Prepara sintesi generale">
  <header className="sb-independent146-header"><strong>Sintesi generale</strong><button type="button" disabled={job.busy} onClick={onCancel}>Chiudi</button></header>
  <article className="sb-settings-card sb-global154-card"><h2>{job.title}</h2>
   {job.busy?<div className="sb-global154-notice" role="status"><strong>Elaborazione in corso</strong><p>{job.progress||'Analisi in corso…'}</p><div className="sb-global154-progress" aria-hidden="true"><span/></div></div>:
    job.error?<><div className="sb-global154-notice" role="status"><strong>{pauseTime?'Ripresa automatica programmata':'Elaborazione sospesa'}</strong><p>{job.error}</p>{pauseTime&&<><p className="sb-global154-time">{seconds>0?Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s':'Ripresa in corso…'}</p><p>{job.pause?.estimated?'Pausa precauzionale stimata da StudyBook.':'Orario determinato dal servizio Gemini.'}</p><p>Non occorre premere alcun pulsante. La sintesi ripartirà automaticamente dal checkpoint con l’app attiva; se Android la sospende, riprenderà alla riapertura.</p></>}{job.count154&&<p>Sintesi di {job.count154} pagine · {job.state?.pages?.length||0} salvate.</p>}</div><button className="primary-button sb-global154-action" type="button" onClick={()=>onConfirm(null,deep)}>Riprendi dal checkpoint</button></>:
    job.state?.plan?<><p className="sb-global154-reason">{job.state.plan.reason}</p><div className="sb-global154-options">{job.state.plan.options.map(x=><button type="button" key={x.pages} aria-pressed={choice===x.pages} className="sb-global154-option" onClick={()=>setChoice(x.pages)}><strong>{x.pages} pagine</strong><span>{x.label}</span>{x.pages===job.state.plan.recommended&&<small>Consigliata dall’AI</small>}</button>)}</div><label className="sb-global154-toggle"><span>Avvia poi automaticamente il riassunto al 50%</span><input type="checkbox" checked={deep} onChange={e=>setDeep(e.target.checked)}/><span className="sb-global154-switch" aria-hidden="true"/></label><button className="primary-button sb-global154-action" type="button" disabled={!choice} onClick={()=>onConfirm(choice,deep)}>Avvia sintesi</button></>:null}
   {!job.busy&&!job.repeat&&<button className="secondary-button sb-global154-action" type="button" onClick={()=>onConfirm(0,true)}>Solo riassunto al 50%</button>}
  </article>
 </section>;
}
