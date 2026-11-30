import React,{useEffect,useMemo,useState} from 'react';
import {readerCssVariables} from '../lib/accessibility.js';
import {simpleGlossary159,simpleState159,simpleStudyBook159} from '../lib/simpleBookV159.js';
import {RichText,GlossaryDialog156} from './ExplainedReaderV122.jsx';
import {VoiceButtonV151,VoiceWordsV151,useReadingVoiceV151,toggleVoiceV151} from './ReadingVoiceV151.jsx';
import {leaveBookVoiceV151} from '../lib/bookSpeechV151.js';
import {visibleReadingTextV148} from '../lib/readingTypographyV148.js';
import StudyMode from './StudyMode.jsx';
export default function SimpleBookReader159({id,title,records,accessibility,onClose,onPdf,initialStudy=false}){
 const state=useMemo(()=>simpleState159(title,records),[title,records]);
 const [index,setIndex]=useState(0),[study,setStudy]=useState(initialStudy),[chapter,setChapter]=useState(0),[offset,setOffset]=useState(-1),[term,setTerm]=useState(null),[notes,setNotes]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const owner='simple-reader:'+id,voice=useReadingVoiceV151(owner),p=state.pages[Math.min(index,state.pages.length-1)],style=readerCssVariables(accessibility);
 const items=useMemo(()=>state.pages.map(x=>({label:x.label,text:x.blocks159.map(b=>visibleReadingTextV148(b.text)).join('\n\n')})),[state]);
 const studyBook=useMemo(()=>simpleStudyBook159(state),[state]);
 useEffect(()=>{if(voice.owner===owner&&voice.playing){const n=state.pages.findIndex(x=>String(x.label)===String(voice.label));if(n>=0)setIndex(n);}},[voice.label,voice.owner,voice.playing,state]);
 useEffect(()=>{setTerm(null);setOffset(-1);setNotes([]);setError('');if(!p)return;let live=true;const c=new AbortController();setBusy(true);void simpleGlossary159(id,state,p,{signal:c.signal}).then(x=>{if(live)setNotes(x);}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setBusy(false);});return()=>{live=false;c.abort();};},[id,state,p,retry]);
 function move(n){leaveBookVoiceV151(owner);setIndex(n);}
 if(!p)return <button onClick={onClose}>Nessuna pagina disponibile · Indietro</button>;
 if(study)return <StudyMode book={studyBook} sourceBook={studyBook} bookId={owner} bookTitle={title} initialMode="study" chapterIndex={chapter} onChapterChange={setChapter} dsaMode={true} accessibility={accessibility} onClose={()=>setStudy(false)} onRead={()=>setStudy(false)}/>;
 let base=0;
 return <section className="sb-explained-reader sb-mobile-reader156 sb-global-reader157" style={style} aria-label="Libro In parole semplici">
 <header className="sb-explained-toolbar"><div className="sb-global157-top"><button onClick={onClose}>← Indietro</button><strong>In parole semplici</strong><button onClick={onPdf}>PDF</button></div>
 <nav className="sb-explained-page-controls"><button disabled={index===0} onClick={()=>move(index-1)}>‹</button><label className="sb-explained-page-select">Pagina<select aria-label="Pagina semplificata" value={index} onChange={e=>move(Number(e.target.value))}>{state.pages.map((x,i)=><option key={x.label} value={i}>{x.label}</option>)}</select><span>di {state.pages.length}</span></label><button disabled={index>=state.pages.length-1} onClick={()=>move(index+1)}>›</button></nav>
 <button className="sb-explained-study-link" onClick={()=>{leaveBookVoiceV151(owner);setChapter(index);setStudy(true);}}>Studia: carte, quiz e interrogazione</button></header>
 <article className="sb-explained-sheet"><header className="sb-explained-pagehead sb-voice-heading151"><strong>{title} · Pagina {p.label}</strong><VoiceButtonV151 playing={voice.playing&&voice.owner===owner} onClick={()=>toggleVoiceV151({state:voice,owner,mode:'simple',items,label:p.label,offset,settings:accessibility,title})}/></header>
 <div className="sb-explained-body">{p.blocks159.map((b,i)=>{const at=base;base+=visibleReadingTextV148(b.text).length+2;return <div key={i} className="sb-explained-paragraph">{b.kind==='chapter-title'?<h2><VoiceWordsV151 text={visibleReadingTextV148(b.text)} base={at} selected={offset} onSelect={setOffset}/></h2>:b.kind==='section-title'?<h3><VoiceWordsV151 text={visibleReadingTextV148(b.text)} base={at} selected={offset} onSelect={setOffset}/></h3>:<p><RichText value={b.text} glossary={notes} onTerm={setTerm} base={at} selected={offset} onWord={setOffset}/></p>}</div>;})}</div>
 {busy&&<small role="status">Preparo le definizioni…</small>}{error&&<div role="alert">{error}<button onClick={()=>setRetry(n=>n+1)}>Riprova definizioni</button></div>}
 {voice.owner===owner&&voice.error&&<p role="alert">{voice.error}</p>}</article>
 {term&&<GlossaryDialog156 entry={term} style={style} onClose={()=>setTerm(null)}/>}</section>;
}
