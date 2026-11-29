import {useMemo,useState} from 'react';
import {StudioScreen} from './AppScreens.jsx';
import StudyMode from './StudyMode.jsx';
import ExplainedReaderV122 from './ExplainedReaderV122.jsx';
import {buildExplainedEditionViewV122,isExplainedBookV122} from '../lib/explainedViewV122.js';
import {buildPrecisionEdition,normalizeReduction} from '../lib/precisionCore.js';
import {studyToolBookForExplainedV129} from '../lib/explainedStudyToolsV129.js';
import {editableExplainedBookV130} from '../lib/explainedEditableExportV130.js';
import {exportExplainedPdfV122} from '../lib/exportExplainedPdfV122.js';
import {exportPdf,exportDocx,exportHtml,exportEpub,exportOdt,exportRtf,exportMarkdown,printStudyBook,exportJson,exportTxt} from '../lib/exporters.js';
import {deliverBlob} from '../lib/fileDelivery.js';
export default function IndependentBookV146({record,original,initialReader,cover,scannedPhoto,accessibility,onClose,onHome,onLibrary,onProcessing,onQueue,onRename,onReformulated,processingLabel,processingPercent,queueCount,queueNotice}){
 const [mode,setMode]=useState(initialReader&&!original?'reader':null);
 const [originalReading,setOriginalReading]=useState(false);
 const [chapter,setChapter]=useState(0),[title,setTitle]=useState(record.fileName);
 const [reduction,setReduction]=useState(()=>{try{return normalizeReduction(localStorage.getItem('studybook:precision:'+record.id)??'summary')}catch{return 'summary'}});
 const raw=original?null:record.studyBook;
 const explained=isExplainedBookV122(raw);
 const book=useMemo(()=>explained?buildExplainedEditionViewV122(raw):buildPrecisionEdition(raw,reduction),[raw,reduction,explained]);
 const tools=useMemo(()=>explained?studyToolBookForExplainedV129(book,raw):book,[book,raw,explained]);
 const changeReduction=v=>{setReduction(normalizeReduction(v));try{localStorage.setItem('studybook:precision:'+record.id,String(v))}catch{}};
 const native=()=>deliverBlob(record.originalFile,record.original?.name||record.fileName,'Apri originale',{preferOpen:true});
 async function exportBook(format,variant){
  if(original&&(format==='original'||format==='pdf-open'&&(record.originalFile?.type==='application/pdf'||/\.pdf$/i.test(record.fileName))))return deliverBlob(record.originalFile,record.original?.name||record.fileName,'File originale',{preferOpen:format==='pdf-open'});
  if(explained&&['pdf','pdf-open','print'].includes(format))return exportExplainedPdfV122(book,title,{provisional:raw.editionsV36?.complete!==true,accessibility,preferOpen:format==='pdf-open'});
  if(!original&&!explained&&book?.editionReadiness?.partial&&reduction!==0)throw Error('Edizione non ancora verificata.');
  const output=original?{chapters:(record.sourceData?.chapters||[]).map(c=>({...c,paragraphs:(c.paragraphs||[]).map(p=>{const t=typeof p==='string'?p:String(p?.original||p?.text||'');return {original:t,summary:t,dsaSummary:t,simpleSummary:t,glossary:[]}})}))}:explained&&book?.editionReadiness?.partial?editableExplainedBookV130(raw,book).book:book;
  if(!output?.chapters?.length)throw Error('Testo non disponibile per la conversione.');
  const opts={dsaMode:record.dsaMode!==false,variant,accessibility,originalFile:record.originalFile,preferOpen:format==='pdf-open'};
  const name=original?title.replace(/\.[^.]+$/,'')+'_originale':explained&&raw.editionsV36?.complete!==true?title.replace(/\.[^.]+$/,'')+'_BOZZA_INCOMPLETA':title;
  const exporters={pdf:exportPdf,'pdf-open':exportPdf,docx:exportDocx,html:exportHtml,epub:exportEpub,odt:exportOdt,rtf:exportRtf,md:exportMarkdown,print:printStudyBook,json:exportJson,txt:exportTxt};
  return exporters[format]?.(output,name,format==='txt'?opts.dsaMode:opts);
 }
 return <section className="sb-independent146" aria-label="Libro indipendente">
  <header className="sb-independent146-header"><button onClick={onClose}>← Indietro</button><strong>StudyBook AI</strong><button onClick={onLibrary}>Libreria</button></header>
  <button className="sb-job146" onClick={onProcessing}><strong>{processingLabel}</strong><span>{processingPercent}% · {queueCount?queueCount+' in coda':'Vai al lavoro'}</span></button>
  {queueNotice&&<p role="status" className="sb-job146">{queueNotice}</p>}
  <StudioScreen studyBook={book} fileName={title} sharedCover={cover} scannedPhoto={scannedPhoto} reduction={reduction} reductionMeta={book?.precisionEdition} onReductionChange={changeReduction}
   onRenameBook={async name=>{if(await onRename(record.id,name))setTitle(name)}} isOriginalOnly={original}
   sourceData={record.sourceData} generating={false} status="Libro salvato · lettura indipendente" originalRecord={original?record:null}
   originalReading={originalReading} onCloseOriginalReader={()=>setOriginalReading(false)} onOpenOriginalNative={native}
   onPrepareOriginal={()=>onQueue(record)} onResumeGemini={()=>onQueue(record)}
   accessibility={accessibility} onRead={()=>original?setOriginalReading(true):setMode('reader')} onStudy={()=>setMode('study')} onExport={exportBook}/>
  <footer className="sb-independent146-footer"><button onClick={onHome}>Home</button><button onClick={onLibrary}>Libreria</button><button onClick={onProcessing}>Elaborazione</button></footer>
  {mode&&book&&(explained&&mode==='reader'?<ExplainedReaderV122 accessibility={accessibility} book={book} bookId={record.id} bookTitle={title} chapterIndex={chapter} onClose={()=>setMode(null)} onStudy={()=>setMode('study')} onReformulated={onReformulated}/>:<StudyMode book={tools} sourceBook={raw} originalFile={record.originalFile} bookTitle={title} bookId={record.id} initialMode={mode} chapterIndex={Math.min(chapter,Math.max(0,(tools?.chapters?.length||1)-1))} onChapterChange={setChapter} onRead={explained?()=>setMode('reader'):undefined} dsaMode={record.dsaMode!==false} accessibility={accessibility} onClose={()=>setMode(null)}/>)}
 </section>
}
