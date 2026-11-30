import {bookCoverV145} from '../lib/sharedCoverV145.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCESSIBILITY_PRESETS, readerCssVariables } from '../lib/accessibility.js';
import { StudyIcon } from './StudyUiIcons.jsx';
import {VoiceButtonV151,VoiceWordsV151,useReadingVoiceV151,toggleVoiceV151} from './ReadingVoiceV151.jsx';
import {originalVoicePagesV151} from '../lib/readingVoicePolicyV151.js';
import {leaveBookVoiceV151} from '../lib/bookSpeechV151.js';
import RenameTitleDialog from './RenameTitleDialog.jsx';
import ScannerArchive from './ScannerArchive.jsx';
import SimplePagesLibraryV50 from './SimplePagesLibraryV50.jsx';
import {GlobalLibraryV152} from './GlobalSynthesisV152.jsx';
import {readGlobalV152} from '../lib/globalSynthesisV152.js';
import {listSimplePagesV50} from '../lib/simplePagesStoreV50.js';
import {progressDiagnostic} from '../lib/geminiRecoveryV39.js';
import {bookAcquisitionProgressV46} from '../lib/bookAcquisitionV46.js';
import StudyPhaseProgressV59 from './StudyPhaseProgressV59.jsx';
import StudyDraftInspectorV63 from './StudyDraftInspectorV63.jsx';
import {STUDY_TARGET_V67} from '../lib/studyRebalancePolicyV67.js';
import {geminiResumeDisplayV55} from '../lib/studyAutoResumeV45.js';
import '../appShellV16.css';

function stripExtension(value = '') {
  return String(value || 'StudyBook').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'StudyBook';
}

function BookCover({ item, view = 'processed', onOpen, onDeleteRequest, onRenameRequest, onBookActions, acquisitionProgress=null }) {
  const [deleteArmed, setDeleteArmed] = useState(false);
  const holdTimer = useRef(null);
  const suppressClick = useRef(false);
  const downAt145=useRef(null);
  useEffect(()=>()=>clearHold(),[]);
  const title = stripExtension(item.fileName);
  const subject = item.subject || 'Altro';
  const pages = item.metadata?.pages || 0;
  const physical=bookAcquisitionProgressV46(item.metadata,acquisitionProgress);
  // LAB18: le copertine reali restano prioritarie quando presenti;
  // in assenza di copertina usiamo un volume disegnato senza modificare il record.
  const coverUrl = bookCoverV145(item);
  const available = view === 'original' ? item.metadata?.hasOriginal !== false : item.metadata?.hasProcessed !== false;

  function clearHold() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }

  function startHold(event) {
    if(event.button!==0)return;
    downAt145.current={x:event.clientX,y:event.clientY};
    clearHold();
    suppressClick.current = false;
    holdTimer.current = window.setTimeout(() => {
      suppressClick.current = true;
      if (onBookActions) onBookActions(item, view);
      else setDeleteArmed(true);
      try { navigator.vibrate?.(35); } catch { /* best effort */ }
    }, 2000);
  }

  function openBook() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (available) onOpen(item, view);
  }

  return (
    <div className={`sb-book-card-wrap ${deleteArmed ? 'delete-armed' : ''}`}>
      <button
        type="button"
        className="sb-book-card"
        onPointerDown={startHold}
        onPointerMove={event=>{const p=downAt145.current;if(p&&Math.hypot(event.clientX-p.x,event.clientY-p.y)>10)clearHold();}}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        onPointerLeave={clearHold}
        onContextMenu={(event) => event.preventDefault()}
        onClick={openBook}
        disabled={!available}
        aria-label={`${title}. Pressione prolungata per azioni sul libro`}
      >
        <div className={coverUrl ? 'sb-cover sb-library-compact-cover has-image' : 'sb-cover sb-library-compact-cover'} data-subject={subject}>
          {coverUrl ? <img className="sb-library-cover-image" src={coverUrl} alt={'Copertina di ' + title} loading="lazy" decoding="async" /> : <>
            <span className="sb-cover-brand">{view === 'original' ? 'ORIGINALE' : 'STUDYBOOK'}</span>
            <strong className="sb-cover-title" title={title}>{title}</strong>
            <small className="sb-cover-subject">{subject}</small>
          </>}
        </div>
        <div className="sb-book-meta">
          <strong>{title}</strong>
          <span>{pages ? `${pages} pagine` : (item.metadata?.chapters ? `${item.metadata.chapters} capitoli` : subject)}</span>
          {physical.total>0 && <div className="sb-library-download" aria-label={`Pagine scaricate ${physical.acquired} di ${physical.total}, ${physical.percent}%`}>
            <small>{physical.acquired} / {physical.total} pagine scaricate · {physical.percent}%</small>
            <div className="sb-book-download-track" role="progressbar" aria-valuenow={physical.percent} aria-valuemin={0} aria-valuemax={100}>
              <span style={{width:physical.percent+'%'}} />
            </div>
          </div>}
        </div>
      </button>
      {view === 'processed' && onRenameRequest && (
        <button type="button" className="sb-library-rename" aria-label={'Rinomina ' + title} onClick={()=>onRenameRequest(item)}>✎ Rinomina</button>
      )}
      {deleteArmed && onDeleteRequest && (
        <button
          type="button"
          className="sb-book-delete"
          aria-label={`Elimina ${title}`}
          onClick={() => onDeleteRequest(item)}
        >×</button>
      )}
    </div>
  );
}

export function BottomNav({ active, onChange }) {
  const items = [
    ['home', 'home', 'Home'],
    ['library', 'library', 'Libreria'],
    ['studio', 'graduate', 'Studio'],
  ];
  return (
    <nav className="sb-bottom-nav" aria-label="Navigazione principale">
      {items.map(([id, icon, label]) => (
        <button type="button" key={id} className={active === id ? 'active' : ''} onClick={() => onChange(id)}>
          <span className="sb-nav-icon"><StudyIcon name={icon} size={20} /></span><small>{label}</small>
        </button>
      ))}
    </nav>
  );
}

export function HomeScreen({
  status, importing, generating, libraryItems, onImport, onScanner, onScannerArchive, onOpenOriginals, onOpenBook, onContinueBook, documentData,
  fileName, onCreateBook, progressPercent, scanContent = null,
}) {
  const recent = libraryItems.filter(item => item.metadata?.hasProcessed).slice(0, 3);
  const latest = recent[0];
  return (
    <section className="sb-screen sb-home-screen">
      <header className="sb-screen-head">
        <div><small>STUDYBOOK AI</small><h1>Studia meglio, senza perdere ciò che conta.</h1></div>
        <div className="sb-status">{status}</div>
      </header>

      <article className="sb-new-book-card">
        <div className="sb-new-book-copy">
          <span className="sb-round-plus">＋</span>
          <div><h2>Nuovo libro</h2><p>Importa una fonte o acquisisci le pagine e crea il tuo libro di studio.</p></div>
        </div>
        <div className="sb-source-grid">
          <button type="button" onClick={onScanner} disabled={importing || generating}><span className="sb-source-icon"><StudyIcon name="scanner" size={25} /></span><strong>Scanner</strong></button>
          <button type="button" onClick={onImport} disabled={importing || generating}><span className="sb-source-icon"><StudyIcon name="book" size={25} /></span><strong>PDF / Word / eBook</strong></button>
          <button type="button" onClick={onScannerArchive} disabled={importing || generating}><span className="sb-source-icon"><StudyIcon name="photo" size={25} /></span><strong>Scannerizzati</strong></button>
          <button type="button" onClick={onOpenOriginals} disabled={importing || generating}><span className="sb-source-icon"><StudyIcon name="document" size={25} /></span><strong>Versione originale</strong></button>
        </div>
      </article>

      {documentData && (
        <article className="sb-process-card">
          <div>
            <small>FONTE PRONTA</small>
            <h3>{stripExtension(fileName)}</h3>
            <p>{documentData.chapters?.length || 0} capitoli · {documentData.structure?.pageCount || documentData.pages?.length || 0} pagine</p>
          </div>
          <button type="button" onClick={onCreateBook} disabled={generating}>
            {generating ? `Elaborazione ${progressPercent}%` : 'Crea Testo di studio'}
          </button>
        </article>
      )}

      {scanContent}

      {latest && (
        <button type="button" className="sb-continue-card" onClick={() => onContinueBook(latest)}>
          <span>Continua</span>
          <strong>{stripExtension(latest.fileName)}</strong>
          <small>{latest.subject || 'Libro di studio'} · aggiornato di recente</small>
          <b>›</b>
        </button>
      )}

      <div className="sb-section-row"><h2>Recenti</h2><span>{recent.length ? 'Tocca una copertina per aprire' : 'La tua libreria comparirà qui'}</span></div>
      {recent.length > 0 && (
        <div className="sb-recent-grid">
          {recent.map((item) => <BookCover key={item.id} item={item} onOpen={onOpenBook} />)}
        </div>
      )}
    </section>
  );
}

function ScanPhotoPreview({ blob, title }) {
  const [url,setUrl]=useState('');
  useEffect(()=>{
    if(!(blob instanceof Blob))return;
    const next=URL.createObjectURL(blob);setUrl(next);
    return ()=>URL.revokeObjectURL(next);
  },[blob]);
  return url ? <img src={url} alt={title} loading="lazy" decoding="async" /> : <StudyIcon name="photo" size={21}/>;
}

export function LibraryScreen({ items, accessibility,onOpenGlobal,onRepeatVersion,onOpenBook, onDeleteBook, onRenameBook, onReprocessBook, onRecoverOriginal,
  reworkCatalog={states:{},pdfs:[]},onBuildReworkedPdf,onAccessReworkedPdf,processingStatus = '', processingProgress = {done:0,total:0}, acquisitionProgress=null, onSetCoverFile, onGenerateCover, onResetCover, initialView = 'all', scannerProps = {}, onRefreshScans }) {
  const [area, setArea] = useState('subjects');
  const [view, setView] = useState(initialView);
  const [simpleBooks,setSimpleBooks]=useState(0);
  const [globalBooks,setGlobalBooks]=useState(0);
  useEffect(()=>{let live=true;void Promise.all(items.map(i=>readGlobalV152(i.id))).then(x=>{if(live)setGlobalBooks(x.filter(s=>s?.complete).length);});return()=>{live=false};},[items,view]);
  const [reworkBusy,setReworkBusy]=useState('');
  const [reworkMessage,setReworkMessage]=useState('');
  useEffect(()=>setView(initialView),[initialView]);
  useEffect(()=>{
   let live=true;
   void Promise.all(items.map(item=>listSimplePagesV50(item.id).then(p=>p.length).catch(()=>0)))
    .then(counts=>{if(live)setSimpleBooks(counts.filter(n=>n>0).length);});
   return ()=>{live=false;};
  },[items]);
  const [subject, setSubject] = useState('Tutte');
  const [sort, setSort] = useState('recent');
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [renameCandidate, setRenameCandidate] = useState(null);
  const [actionCandidate, setActionCandidate] = useState(null);
  const [reprocessCandidate, setReprocessCandidate] = useState(null);
  const [reprocessMode, setReprocessMode] = useState('text');
  const [reprocessingBook, setReprocessingBook] = useState(false);
  const [reprocessError, setReprocessError] = useState('');
  const [coverProcessing, setCoverProcessing] = useState('');
  const [coverMessage, setCoverMessage] = useState('');
  const [coverNotice, setCoverNotice] = useState('');
  const [coverPhase, setCoverPhase] = useState('idle');
  const coverFileInputRef = useRef(null);
  const coverFileTargetRef = useRef('');
  const [visibleScanCount, setVisibleScanCount] = useState(20);
  useEffect(() => { void onRefreshScans?.(); }, []);
  const subjects = useMemo(() => ['Tutte', ...new Set(items.map((item) => item.subject || 'Altro'))].slice(0, 8), [items]);
  const collections = useMemo(() => [...new Set(items.flatMap((item) => item.collections || []))], [items]);

  const filtered = useMemo(() => {
    let output = items.filter(item => view === 'all' || (view === 'processed' ? item.metadata?.hasProcessed : item.metadata?.hasOriginal));
    if (area === 'favorites') output = output.filter((item) => item.favorite);
    if (area === 'subjects' && subject !== 'Tutte') output = output.filter((item) => (item.subject || 'Altro') === subject);
    if (sort === 'az') output.sort((a, b) => stripExtension(a.fileName).localeCompare(stripExtension(b.fileName), 'it'));
    else output.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return output;
  }, [items, area, subject, sort, view]);

  const pendingBooks=items.filter(item=>{
   const state=reworkCatalog.states?.[item.id];
   return item.metadata?.hasProcessed&&state?.acceptedCount>0&&
    state.revision>state.exportedRevision;
  });
  const createdPdfs=reworkCatalog.pdfs||[];
  const categories=[
   {id:'original',title:'Originali',subtitle:'Libri importati dal telefono',
    count:items.filter(x=>x.metadata?.hasOriginal).length,icon:'▤'},
   {id:'scans',title:'Scannerizzati',subtitle:'Pagine acquisite con lo scanner',
    count:new Set((scannerProps.entries||[]).map(p=>p.collection||p.id)).size,icon:'▦'},
   {id:'processed',title:'Riassunto al 50%',subtitle:'Libri elaborati',
    count:items.filter(x=>x.metadata?.hasProcessed).length,icon:'▣'},
   {id:'simple',title:'In parole semplici',subtitle:'Pagine semplificate salvate',
    count:simpleBooks,icon:'✧'},
   {id:'pending',title:'Da rielaborare',subtitle:'Nuovi PDF da creare',
    count:pendingBooks.length,icon:'↻'},
   {id:'rewritten',title:'Rielaborati',subtitle:'PDF già creati',
    count:createdPdfs.length,icon:'✓'},
   {id:'global',title:'Sintesi generale',subtitle:'Visione completa e compatta',count:globalBooks,icon:'≡'}
  ];
  return (
    <section className="sb-screen sb-library-screen">
      <header className="sb-library-head">
        <div><small>LA TUA RACCOLTA</small><h1>Libreria</h1></div>
        <div className="sb-library-tools"><button type="button" aria-label="Cerca">⌕</button></div>
      </header>

      {view==='all'?<div className="sb-library-folder-grid" aria-label="Cartelle della Libreria">
        {categories.map(category=><button type="button" key={category.id}
         className={'sb-library-folder sb-folder-'+category.id}
         onClick={()=>{setView(category.id);setReworkMessage('');
          if(category.id==='scans')void onRefreshScans?.();}}>
         <span className="sb-library-folder-icon" aria-hidden="true">{category.icon}</span>
         <strong>{category.title}</strong>
         <small>{category.subtitle}</small>
         <span className="sb-library-folder-count">{category.count} {category.count===1?'libro':'libri'}</span>
        </button>)}
      </div>:<>
      <button type="button" className="sb-library-folder-back" onClick={()=>setView('all')}>← Torna alle categorie</button>
      <h2 className="sb-library-folder-heading">{categories.find(x=>x.id===view)?.title||'Libri'}</h2>
      {reworkMessage&&<p role="status" className="sb-library-folder-status">{reworkMessage}</p>}
      {view === 'global' ? <GlobalLibraryV152 items={items} accessibility={accessibility} onOpen={onOpenGlobal} onRepeat={onRepeatVersion} onRefresh={()=>setGlobalBooks(n=>Math.max(0,n-1))}/> : view === 'simple' ? <SimplePagesLibraryV50 items={items} accessibility={accessibility}/> :
       view === 'scans' ? <ScannerArchive {...scannerProps} onBack={() => setView('all')} backLabel="← Torna alla Libreria" /> :
       view === 'pending'?<div className="sb-rework-book-list">
        {pendingBooks.length?pendingBooks.map(item=>{
         const state=reworkCatalog.states[item.id];
         return <article key={item.id} className="sb-rework-book-card">
          {bookCoverV145(item)&&<img className="sb-shared-cover145" src={bookCoverV145(item)} alt=""/>}
          <strong>{stripExtension(item.fileName)}</strong>
          <p>{state.acceptedCount} pagine riformulate e approvate · {item.metadata?.pages||0} pagine del libro</p>
          <button type="button" disabled={!!reworkBusy} onClick={async()=>{
           setReworkBusy(item.id);setReworkMessage('');
           try{const result=await onBuildReworkedPdf?.(item.id);
            setReworkMessage(result?'Nuovo PDF creato e salvato in Rielaborati.':'PDF non creato.');
           }catch(e){setReworkMessage(e.message||'PDF non creato.');}
           finally{setReworkBusy('');}
          }}>{reworkBusy===item.id?'Creo il PDF…':'Crea nuovo libro PDF'}</button>
         </article>;
        }):<p>Nessuna riformulazione approvata in attesa di un nuovo PDF.</p>}
       </div>:
       view === 'rewritten'?<div className="sb-rework-book-list">
        {createdPdfs.length?createdPdfs.map(pdf=><article key={pdf.id} className="sb-rework-book-card">
         {bookCoverV145(items.find(item=>item.id===pdf.bookId))&&<img className="sb-shared-cover145" src={bookCoverV145(items.find(item=>item.id===pdf.bookId))} alt=""/>}
         <strong>{stripExtension(pdf.fileName)}</strong>
         <p>{pdf.pages||0} pagine · {pdf.acceptedCount} riformulazioni applicate</p>
         <small>Creato il {new Date(pdf.createdAt).toLocaleString('it-IT')}</small>
         <div className="sb-rework-pdf-actions">
          <button type="button" disabled={!!reworkBusy} onClick={async()=>{
           setReworkBusy(pdf.id);setReworkMessage('');
           try{await onAccessReworkedPdf?.(pdf.id,true);}
           catch(e){setReworkMessage(e.message||'Impossibile aprire il PDF.');}
           finally{setReworkBusy('');}
          }}>Leggi PDF</button>
          <button type="button" disabled={!!reworkBusy} onClick={async()=>{
           setReworkBusy(pdf.id);setReworkMessage('');
           try{await onAccessReworkedPdf?.(pdf.id,false);}
           catch(e){setReworkMessage(e.message||'Impossibile scaricare il PDF.');}
           finally{setReworkBusy('');}
          }}>Scarica PDF</button>
         </div>
        </article>):<p>Nessun libro rielaborato creato.</p>}
       </div> : <>
      <div className="sb-library-modes">
        {[
          ['all','Tutti'],['subjects','Materie'],['collections','Raccolte'],['favorites','Preferiti'],['recent','Recenti'],
        ].map(([id,label]) => <button key={id} className={area === id ? 'active' : ''} onClick={() => setArea(id)}>{label}</button>)}
      </div>

      {area === 'subjects' && (
        <div className="sb-filter-strip">
          {subjects.map((item) => <button key={item} className={subject === item ? 'active' : ''} onClick={() => setSubject(item)}>{item}</button>)}
        </div>
      )}

      {area === 'collections' && (
        <div className="sb-collection-strip">
          {(collections.length ? collections : ['Esame gennaio','Da ripassare','Preferiti']).map((item) => <span key={item}>{item}</span>)}
        </div>
      )}

      <div className="sb-library-subhead">
        <span>Organizza per materia o raccolta</span>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Ultima apertura</option>
          <option value="az">A–Z</option>
        </select>
      </div>

      {filtered.length ? (
        <div className="sb-library-grid">
          {filtered.map((item) => <BookCover key={item.id} item={item} view={view === 'all' ? (item.metadata?.hasProcessed ? 'processed' : 'original') : view} onOpen={onOpenBook} onDeleteRequest={item => setDeleteCandidate({ ...item, deleteView: view })} onRenameRequest={setRenameCandidate} acquisitionProgress={acquisitionProgress?.id===item.id?acquisitionProgress:null} onBookActions={item => { setActionCandidate(item); setCoverMessage('');  setCoverPhase('idle');  }} />)}
        </div>
      ) : <div className="sb-empty-library">Nessun libro in questa sezione.</div>}
      {view === 'all' && scannerProps.entries?.length > 0 && (
        <section className="sb-library-scans-compact" aria-label="Scansioni nella vista Tutti">
          <h2>Scannerizzati <small>{scannerProps.entries.length} fotografie</small></h2>
          {scannerProps.entries.slice(0, visibleScanCount).map(page => (
            <button key={page.id} type="button" disabled={scannerProps.busy}
              onClick={() => scannerProps.onRestore?.([page.id])}>
              <ScanPhotoPreview blob={page.blob} title={page.pageTitle || 'Scansione originale'} />
              <strong>{page.pageTitle || page.collection || 'Pagina scannerizzata'}</strong>
              <small>Rielabora →</small>
            </button>
          ))}
          {visibleScanCount < scannerProps.entries.length && (
            <button type="button" onClick={() => setVisibleScanCount(value => value + 20)}>Mostra altre scansioni</button>
          )}
          <button type="button" onClick={() => { setView('scans'); void onRefreshScans?.(); }}>Apri archivio Scannerizzati</button>
        </section>
      )}
      </>}
      </>}

      {coverNotice && <div className="sb-library-cover-notice" role="status">{coverNotice}<button type="button" aria-label="Chiudi avviso copertina" onClick={()=>setCoverNotice('')}>×</button></div>}
      <input ref={coverFileInputRef} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden
        onChange={async event => {
          const file=event.target.files?.[0], id=coverFileTargetRef.current;
          event.target.value='';
          if(!file||!id||coverProcessing)return;
          setCoverProcessing(id);setCoverMessage('');
          try { const ok=await onSetCoverFile?.(id,file);setCoverMessage(ok?'Copertina scelta dal telefono e salvata.':'Impossibile salvare la copertina.');if(ok)setActionCandidate(null); }
          catch(error){setCoverMessage(error.message||'Impossibile leggere la fotografia.');}
          finally{setCoverProcessing('');}
        }} />
      {actionCandidate && (
        <div className="sb-confirm-overlay" role="presentation" onClick={event=>{if(event.target===event.currentTarget&&!coverProcessing)setActionCandidate(null);}}>
          <div className="sb-confirm-dialog sb-library-action-dialog" role="dialog" aria-modal="true" aria-label={'Azioni per '+stripExtension(actionCandidate.fileName)}>
            <h2>{stripExtension(actionCandidate.fileName)}</h2>
            <p>Cerca prima la copertina del libro; altrimenti sceglie una fotografia libera e pertinente. Nessun servizio AI a pagamento. Il libro originale resta invariato.</p>
            {coverProcessing && <div className="sb-true-cover-progress" role="status" aria-live="polite">
              <span className="sb-true-cover-spinner" aria-hidden="true"/>
              <div><strong>{coverPhase === 'analysing' ? 'Leggo titolo e contesto…' :
                coverPhase === 'preparing' ? 'Preparo la copertina…' : coverPhase === 'saving' ? 'Salvataggio nel libro…' :
                'Cerco copertina originale e foto pertinente…'}</strong>
                <small>{coverPhase === 'searching' ? 'Open Library, Google Books e foto libere Wikimedia Commons.' :
                'L’operazione è in corso.'}</small>
              </div>
            </div>}
            <div className="sb-library-action-list">
              <button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{setRenameCandidate(actionCandidate);setActionCandidate(null);}}>✎ Rinomina libro</button>
              <button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{coverFileTargetRef.current=actionCandidate.id;coverFileInputRef.current?.click();}}>▧ Scegli copertina dal telefono</button>
              <button type="button" disabled={Boolean(coverProcessing)||!onGenerateCover} onClick={async()=>{
                const id=actionCandidate.id;
                setCoverProcessing(id);setCoverPhase('analysing');setCoverMessage('');
                try {
                  const found=await onGenerateCover(id,{onStage:setCoverPhase});
                  if(!found||!['original','thematic'].includes(found.kind))throw new Error('Nessuna copertina disponibile.');
                  const message=found.kind==='original'?'Copertina del catalogo salvata automaticamente.':
                    'Fotografia tematica salvata come copertina.';
                  setCoverNotice(message);setActionCandidate(null);
                }catch(error){setCoverMessage(error.message||'Ricerca copertina non riuscita.');setCoverPhase('error');}
                finally{setCoverProcessing('');}
              }}>▧ {coverProcessing?'Ricerca in corso…':'Aggiungi copertina'}</button>
              {(actionCandidate.coverOriginal||actionCandidate.coverCustom||actionCandidate.coverAI) && (
                <button type="button" disabled={Boolean(coverProcessing)} onClick={async()=>{
                  setCoverProcessing(actionCandidate.id);
                  try {const ok=await onResetCover?.(actionCandidate.id);setCoverMessage(ok?'Copertina originale ripristinata.':'Copertina originale non presente.');if(ok)setActionCandidate(null);}
                  finally{setCoverProcessing('');}
                }}>↺ Ripristina copertina originale</button>
              )}
              {onRepeatVersion&&<><button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{const id=actionCandidate.id;setActionCandidate(null);void onRepeatVersion(id,'global');}}>Sintesi generale · Crea o ripeti</button><button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{const id=actionCandidate.id;setActionCandidate(null);void onRepeatVersion(id,'deep');}}>Solo riassunto al 50% · Rigenera</button></>}
              {actionCandidate.metadata?.hasProcessed && onReprocessBook && (
                <button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{
                  setReprocessCandidate(actionCandidate); setReprocessMode('text'); setActionCandidate(null); setReprocessError('');
                }}>↻ Rielabora libro</button>
              )}
              {actionCandidate.metadata?.hasOriginal && onRecoverOriginal && (
                <button type="button" disabled={Boolean(coverProcessing)} onClick={()=>{
                  setReprocessCandidate(actionCandidate); setReprocessMode('pdf');
                  setActionCandidate(null); setReprocessError('');
                }}>↻ Riesamina dal PDF originale</button>
              )}
              <button type="button" className="sb-library-action-danger" disabled={Boolean(coverProcessing)} onClick={()=>{setDeleteCandidate({...actionCandidate,deleteView:view});setActionCandidate(null);}}>× Elimina libro</button>
              <button type="button" className="sb-library-action-cancel" disabled={Boolean(coverProcessing)} onClick={()=>setActionCandidate(null)}>Chiudi</button>
            </div>
            {coverMessage&&<p className="sb-true-cover-error" role="alert">{coverMessage}</p>}
          </div>
        </div>
      )}
      {renameCandidate && <RenameTitleDialog key={renameCandidate.id} label="Rinomina libro di studio" current={stripExtension(renameCandidate.fileName)} onClose={()=>setRenameCandidate(null)} onSave={name=>onRenameBook(renameCandidate.id,name)} />}
      {reprocessCandidate && (
        <div className="sb-confirm-overlay" role="dialog" aria-modal="true" aria-label="Conferma rielaborazione">
          <div className="sb-confirm-dialog">
            <h2>{reprocessMode === 'pdf' ? 'Riesaminare il PDF originale?' : 'Rielaborare il libro?'}</h2>
            <p><strong>{stripExtension(reprocessCandidate.fileName)}</strong> {reprocessMode==='pdf'
              ? 'sarà controllato dal PDF originale conservato. Le pagine affidabili verranno riutilizzate e le pagine problematiche rilette.'
              : 'sarà rielaborato dal testo originale già acquisito, senza una nuova importazione.'}</p>
            <p>Se l’operazione si interrompe, i progressi già salvati restano recuperabili. Il PDF originale, la copertina e la versione precedente non vengono cancellati.</p>
            {reprocessingBook && (
              <div role="status" className="sb-lab34-progress" aria-live="polite">
                <strong>{processingStatus || 'Preparo il documento e verifico i checkpoint salvati…'}</strong>
                {processingProgress?.total > 0 && (
                  <div>
                    <progress max={processingProgress.total}
                      value={Math.min(processingProgress.total,processingProgress.done||0)}
                      style={{width:'100%',height:10,marginTop:8}} />
                    <span>{processingProgress.done || 0} / {processingProgress.total} blocchi o pagine della fase corrente</span>
                  </div>
                )}
                <small>Progressi conservati dopo ogni blocco completato. Le fasi di controllo possono richiedere tempo senza cambiare il contatore.</small>
              </div>
            )}
            {reprocessError && <p className="sb-true-cover-error" role="alert">{reprocessError}</p>}
            <div className="sb-confirm-actions">
              <button type="button" disabled={reprocessingBook} onClick={() => setReprocessCandidate(null)}>Annulla</button>
              <button type="button" disabled={reprocessingBook} onClick={async () => {
                setReprocessingBook(true); setReprocessError('');
                try {
                  const success = reprocessMode==='pdf'
                    ? await onRecoverOriginal?.(reprocessCandidate.id)
                    : await onReprocessBook?.(reprocessCandidate.id);
                  if (success) setReprocessCandidate(null);
                  else setReprocessError('Rielaborazione non completata. Il libro precedente resta salvato.');
                } catch(error) {
                  setReprocessError(error.message || 'Rielaborazione non riuscita. Il libro precedente resta salvato.');
                } finally { setReprocessingBook(false); }
              }}>{reprocessingBook ? 'Elaborazione…' : (reprocessMode==='pdf' ? 'Sì, riesamina PDF' : 'Sì, rielabora')}</button>
            </div>
          </div>
        </div>
      )}
      {deleteCandidate && (
        <div className="sb-confirm-overlay" role="dialog" aria-modal="true" aria-label="Conferma eliminazione">
          <div className="sb-confirm-dialog">
            <div className="sb-confirm-icon">!</div>
            <h2>Eliminare definitivamente?</h2>
            <p><strong>{stripExtension(deleteCandidate.fileName)}</strong> {deleteCandidate.deleteView === 'all' ? 'e tutte le sue versioni verranno eliminate' : deleteCandidate.deleteView === 'processed' ? 'verrà rimossa solo la versione modificata' : 'verrà rimosso solo il file originale'}. L’operazione non può essere annullata.</p>
            <div className="sb-confirm-actions">
              <button type="button" onClick={() => setDeleteCandidate(null)}>Annulla</button>
              <button type="button" className="danger" onClick={async () => { await onDeleteBook(deleteCandidate.id, deleteCandidate.deleteView); setDeleteCandidate(null); }}>Sì, elimina</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* LAB16: anteprima fotografica temporanea, originale archiviato non modificato. */
function ScannedBookPhoto({ blob }) {
  const [url,setUrl] = useState('');
  useEffect(() => {
    if (!(blob instanceof Blob)) { setUrl(''); return undefined; }
    const next=URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  },[blob]);
  return url ? <img className="sb-scanned-book-cover-photo" src={url} alt="Fotografia reale della pagina scannerizzata" /> : null;
}

export function StudioScreen({ studyBook, fileName, onRead, onStudy, onExport, onRenameBook, isOriginalOnly = false, sourceData = null, onPrepareOriginal, onResumeGemini, onRebalance, generating = false, status='', workPhase='idle', geminiStalled=false, originalRecord = null, originalReading = false, onCloseOriginalReader, onOpenOriginalNative, availableOriginals = [], onChooseOriginal, onImportOriginal, accessibility, scannedPhoto = null, sharedCover=null, reduction = 10, onReductionChange, reductionMeta = null }) {
  const [exportVariant, setExportVariant] = useState('study');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy,setExportBusy]=useState('');
  const [exportMessage,setExportMessage]=useState('');
  async function performExport(format,variant){
    if(exportBusy)return;
    setExportBusy(format);setExportMessage('');
    // Paint immediate feedback before jsPDF/docx performs CPU-bound work.
    await new Promise(resolve=>{
     if(typeof requestAnimationFrame==='function')requestAnimationFrame(resolve);
     else setTimeout(resolve,0);
    });
    try{await onExport?.(format,variant);}
    catch(error){setExportMessage(error?.message||'Impossibile aprire o esportare il documento.');}
    finally{setExportBusy('');}
  }
  const [renameOpen, setRenameOpen] = useState(false);
  const [draftInspectorOpen,setDraftInspectorOpen] = useState(false);
  const [prepareOpen, setPrepareOpen] = useState(false);
  if (!studyBook && generating) {
    return <section className="sb-screen sb-studio-screen" aria-label="Preparazione libro">
      <header className="sb-screen-head compact"><div><small>LIBRO IN PREPARAZIONE</small>
        <h1>Il tuo libro di studio</h1></div></header>
      <article className="sb-open-book-workspace sb-original-picker" role="status">
        <h2>Sto preparando la struttura del libro</h2>
        <p>{status||'Preparazione dei capitoli in corso'}</p>
        <p>La preparazione dei blocchi non equivale al completamento delle edizioni Gemini.
          Il documento originale è conservato e non viene importato nuovamente.</p>
      </article>
    </section>;
  }
  if (!studyBook && !isOriginalOnly) {
    // LAB15 • Percorso diretto: se non esiste un originale selezionato,
    // la scelta rimane nella stessa schermata «Il tuo libro di studio».
    return (
      <section className="sb-screen sb-studio-screen">
        <header className="sb-screen-head compact"><div><small>LIBRO APERTO</small><h1>Il tuo libro di studio</h1></div></header>
        <article className="sb-open-book-workspace sb-original-picker">
          <h2>Scegli un libro originale</h2>
          <p>{availableOriginals.length ? 'Apri un libro già conservato, oppure importane uno nuovo.' : 'Non ci sono ancora libri originali nella Libreria. Importa un documento per cominciare.'}</p>
          {availableOriginals.slice(0, 12).map(item => (
            <button key={item.id} type="button" className="sb-original-picker-item" onClick={() => onChooseOriginal?.(item)}>
              <StudyIcon name="book" size={22} /><span>{stripExtension(item.original?.name || item.fileName)}</span><strong>Apri →</strong>
            </button>
          ))}
          <button type="button" className="sb-original-picker-import" onClick={onImportOriginal}>Importa PDF / Word / eBook</button>
        </article>
      </section>
    );
  }
  const fidelity = studyBook?.quality?.sourceFidelityGate || studyBook?.quality?.fidelityGate;
  const geminiCause = studyBook?.editionsV36?progressDiagnostic(studyBook.editionsV36):null;
  const resumeWait=geminiResumeDisplayV55(studyBook?.editionsV36);

  const v36Partial = Boolean(studyBook?.editionReadiness?.partial);
  const editionState=studyBook?.editionsV36;
  const explainedV122=Boolean(studyBook?.explainedV122);
  const legacyEpub=sourceData?.sourceFormat==='epub'&&!explainedV122;
  const readyExplainedV125=Number.isInteger(studyBook?.editionReadiness?.readyPages)
    ?studyBook.editionReadiness.readyPages:(editionState?.verifiedChunkVariants||0);
  // LAB79: LAB78 numeric failure means "complete:false", yet all raw
  // drafts are saved. That is exactly when the correction control is needed.
  const auditedNeedsRepair=Boolean(editionState?.draftComplete&&
    editionState?.qualityV66?.levels&&
    editionState?.publicationModeV66==='lab78-numeric-gate-semantic-unverified'&&
    editionState?.complete!==true);
  const canImprove=Boolean(onRebalance&&!isOriginalOnly&&
    editionState?.draftComplete&&editionState?.checkpointPersistent!==false&&
    (editionState?.publicationModeV66==='generated-text-quality-not-certified'||
     editionState?.publicationModeV66==='lab78-numeric-gate-semantic-unverified'));
  const qualityLevels=editionState?.qualityV66?.levels||{};
  const outsideTarget=Object.entries(STUDY_TARGET_V67).filter(([id,range])=>{
    const v=qualityLevels[id]?.actualReduction;
    return qualityLevels[id]?.quantitativeAndGeometryCompliantV78===false||
      !Number.isFinite(v)||v<range.min||v>range.max;
  }).map(([id])=>id);
  const rebalanceCurrent=editionState?.rebalanceV67;
  const improvementLeft=outsideTarget.length>0;
  const sourceChapters = sourceData?.chapters || [];
  const canPrepare = sourceChapters.some(chapter => chapter.paragraphs?.length);
  // LAB131: read-only display counts from the canonical source and current edition.
  const totalBookPages = Math.max(0,Number(
    sourceData?.structure?.pageCount || studyBook?.canonicalBookMap?.pageCount ||
    editionState?.totalChunkVariants || sourceData?.pages?.length || 0
  ) || 0);
  const completedBookPages = Math.min(totalBookPages,Math.max(0,Number(
    studyBook?.editionReadiness?.readyPages ?? editionState?.verifiedChunkVariants ?? 0
  ) || 0));
  return (
    <section className="sb-screen sb-studio-screen">
      <header className="sb-screen-head compact">
        <div>
          <small>LIBRO APERTO</small>
          <h1>Il tuo libro di studio</h1>
        </div>
      </header>

      {renameOpen && <RenameTitleDialog key={fileName} label="Rinomina libro di studio" current={stripExtension(fileName)} onClose={()=>setRenameOpen(false)} onSave={name=>onRenameBook(name)} />}
      <section className="sb-open-book-workspace" aria-label="Libro aperto">
        <div className="sb-open-book-overview">
          <div className={scannedPhoto ? 'sb-open-book-cover sb-scanned-book-cover' : 'sb-open-book-cover'}>
            {scannedPhoto ? <ScannedBookPhoto blob={scannedPhoto} /> : sharedCover ? <img className="sb-shared-cover145" src={sharedCover} alt="Copertina del libro"/> : <>
              <span>{isOriginalOnly ? 'ORIGINALE' : 'STUDYBOOK'}</span>
              <strong>{isOriginalOnly ? 'Libro originale' : 'Libro di studio'}</strong>
            </>}
          </div>
          <div className="sb-open-book-copy">
            <small>STAI LAVORANDO SU</small>
            <h2>{stripExtension(fileName)}</h2>
            <button type="button" className="sb-studio-rename" onClick={()=>setRenameOpen(true)}>✎ Rinomina libro</button>
            <p>{isOriginalOnly ? 'Scegli come utilizzare il libro. Il file originale resta invariato; potrai decidere se creare un testo di studio.' : 'Leggi, studia o porta con te il contenuto elaborato di questo libro.'}</p>
          </div>
        </div>
        {!isOriginalOnly && studyBook && legacyEpub && <div className="sb-studio-inline-progress" role="status">
          <strong>EPUB · un’unica versione di studio al 50%</strong>
          <p>Questo libro contiene un checkpoint delle vecchie sei versioni. La LAB142 conserva il lavoro precedente e lo sostituisce, per lo studio, con una sola riduzione basata su pagine logiche.</p>
          <button type="button" className="sb-resume-manual" disabled={generating} onClick={onResumeGemini}>
            {generating?'Preparazione EPUB in corso…':'Riprendi EPUB · unica versione al 50%'}
          </button>
        </div>}
        {!isOriginalOnly && studyBook && !legacyEpub && (v36Partial || !editionState?.complete) && (
          <div className="sb-studio-inline-progress sb-studio-inline-progress-v68"
            aria-label="Avanzamento del libro in preparazione">
            <StudyPhaseProgressV59 book={studyBook} generating={generating} activeStatus={status}
              acquisition={{done:sourceData?.structure?.pageCount||studyBook?.canonicalBookMap?.pageCount||0,
                total:sourceData?.structure?.pageCount||studyBook?.canonicalBookMap?.pageCount||0}}/>
            {v36Partial&&resumeWait.label&&
              <small className="sb-gemini-wait-note" role="status">{resumeWait.label}</small>}
            {v36Partial&&!auditedNeedsRepair&&<button type="button" className="sb-resume-manual"
              onClick={onResumeGemini}>
              {geminiStalled?'↻ Recupera richiesta bloccata':
                generating?(explainedV122?'↻ Interrompi e riprendi Gemini dal checkpoint':'↻ Verifica richiesta Gemini'):
                resumeWait.label?resumeWait.button:
                explainedV122?'↻ Correggi e riprova con Gemini':
                '↻ Riprendi elaborazione dal checkpoint'}
            </button>}
          </div>
        )}
        <div className="sb-book-quick-actions">
          <button type="button" onClick={onRead}><span className="sb-action-icon"><StudyIcon name="book" size={25} /></span><strong>{explainedV122&&v36Partial?'Leggi pagine pronte':'Leggi sul telefono'}</strong></button>
          <button type="button" onClick={() => void performExport('pdf-open',isOriginalOnly?'original':'study')}
           disabled={Boolean(exportBusy)||v36Partial&&!isOriginalOnly&&!explainedV122}><span className="sb-action-icon"><StudyIcon name="pdf" size={25} /></span><strong>{exportBusy==='pdf-open'?'Apro PDF…':explainedV122&&v36Partial?'Apri PDF provvisorio':'Leggi in PDF'}</strong></button>
          {isOriginalOnly
            ? <button type="button" onClick={() => setPrepareOpen(true)}><span className="sb-action-icon"><StudyIcon name="graduate" size={25} /></span><strong>Studia sul telefono</strong></button>
            : <button type="button" onClick={onStudy}><span className="sb-action-icon"><StudyIcon name="graduate" size={25} /></span><strong>Studia sul telefono</strong></button>}
          <button type="button" disabled={v36Partial&&!isOriginalOnly&&!explainedV122} className={exportOpen ? 'active' : ''} aria-expanded={exportOpen} onClick={() => setExportOpen((value) => !value)}><span className="sb-action-icon"><StudyIcon name="download" size={25} /></span><strong>{explainedV122&&v36Partial?'Scarica bozza PDF':'Scarica libro'}</strong></button>
        </div>
        {!explainedV122&&!legacyEpub&&canImprove&&improvementLeft&&
          <div style={{marginTop:12,padding:'12px 14px',
            border:'1px solid #dce6f1',borderRadius:12}}>
            <button type="button" className="sb-resume-manual"
              style={{width:'100%'}} disabled={generating}
              onClick={onRebalance}>
              {generating?'↻ Gemini sta migliorando la compressione':
               rebalanceCurrent?.status==='waiting-provider'
                 ?'↻ Riprendi miglioramento delle compressioni'
                 :'✦ Migliora percentuali e chiarezza'}
            </button>
            <p style={{margin:'8px 0 0',fontSize:12,color:'#526476'}}>
              {outsideTarget.length} versioni richiedono ricalibrazione di lettere
              e/o righe. Tutte le bozze precedenti restano salvate.
              Nessuna nuova generazione parte automaticamente: avvii la
              correzione soltanto quando desidera usare Gemini.
            </p>
          </div>}
        {!explainedV122 && !legacyEpub && !isOriginalOnly && studyBook?.editionsV36 && <>
          <button type="button" className="sb-resume-manual"
            style={{width:'100%',marginTop:12}}
            aria-expanded={draftInspectorOpen}
            onClick={()=>setDraftInspectorOpen(v=>!v)}>
            {draftInspectorOpen?'Chiudi controllo pagine':'Controlla pagine elaborate'}
          </button>
          {draftInspectorOpen && <StudyDraftInspectorV63
            book={studyBook} onClose={()=>setDraftInspectorOpen(false)}/>}
        </>}
      </section>

      {v36Partial && !legacyEpub && <div className="sb-mirror-warning" role="status">
        {!explainedV122&&geminiCause && <p><strong>Diagnosi elaborazione:</strong> {geminiCause.description}
          {geminiCause.halted ? ' Codice: '+geminiCause.halted+'.' : ''}
        </p>}
        {generating && <p>Verifica Gemini attiva. Le pagine approvate restano
          consultabili senza interrompere il lavoro. I progressi reali
          sono nel grafico della fase in corso.</p>}
        <p>ANTEPRIMA PARZIALE · le pagine già verificate restano consultabili; nessuna bozza non verificata è pubblicata.</p>
        {explainedV122&&<p>Libro spiegato · {readyExplainedV125}/
          {editionState?.totalChunkVariants||0} pagine. Testo e glossario vengono generati insieme.
          Controllo automatico superato non significa certificazione semantica infallibile.</p>}
        <p>Puoi già scaricare una BOZZA PDF con le pagine spiegate e le pagine
          originali non ancora rielaborate, segnalate. Il PDF definitivo resta
          disponibile soltanto dopo il completamento: le pagine non verificate
          non sono certificate come corrette.</p>
        {studyBook.editionsV36?.diagnostics?.sourceBlocked>0 && <p>
          {studyBook.editionsV36.diagnostics.sourceBlocked} parti del documento
          richiedono verifica della pagina originale. Le altre parti sicure vengono elaborate.
        </p>}
        {studyBook.editionsV36?.status==='provider-blocked' && <p>
          Gemini ha restituito un errore non legato all'attesa della quota
          ({studyBook.editionsV36.diagnostics?.lastCode||'servizio non disponibile'}).
          Elaborazione sospesa per evitare richieste inutili. I progressi sono conservati.
        </p>}
        {studyBook.editionsV36?.status==='source-review-needed' && <p>
          Elaborazione sospesa: nessuna parte dispone ancora di una mappa delle pagine verificata.
          È necessario controllare l'acquisizione originale, non aspettare Gemini.
        </p>}
        {studyBook.editionsV36?.quota && <p>{studyBook.editionsV36.quota.automatic
          ? ('Attesa Gemini · '+(studyBook.editionsV36.quota.estimated?'orario stimato: ':'ripresa prevista: ')+
            new Date(studyBook.editionsV36.quota.retryAt).toLocaleString('it-IT'))
          : 'Quota o configurazione da verificare: nessun pagamento automatico.'}</p>}
        {!explainedV122&&<button type="button" onClick={()=>onReductionChange?.(0)}>
          Apri il testo originale mentre Gemini elabora
        </button>}

      </div>}

      {isOriginalOnly && originalReading && originalRecord && (
        <OriginalInlineReader key={originalRecord.id} record={originalRecord} accessibility={accessibility}
          onClose={onCloseOriginalReader} onOpenNative={onOpenOriginalNative} />
      )}
      {isOriginalOnly && prepareOpen && (
        <article className="sb-export-card sb-original-study-consent" aria-label="Scelta di elaborazione">
          <div className="sb-export-head"><div><small>SCELTA LIBERA</small><h2>Preparare il testo di studio?</h2></div></div>
          <p>Puoi continuare a leggere o esportare il file originale senza modificarlo. Se scegli di preparare il testo di studio, StudyBook creerà una versione separata nella categoria Modificati.</p>
          {!canPrepare && <p>Il testo di questo originale non è stato acquisito completamente. Puoi riprendere dal PDF già conservato, senza importarlo nuovamente.</p>}
          <div className="sb-original-study-decision">
            <button type="button" className="sb-original-secondary" onClick={() => setPrepareOpen(false)}>Non adesso</button>
            <button type="button" disabled={generating || (!canPrepare && !originalRecord?.originalFile)} onClick={() => { setPrepareOpen(false); onPrepareOriginal?.(); }}>
              {generating ? 'Elaborazione…' : (canPrepare ? 'Prepara testo di studio' : 'Riprendi acquisizione PDF')}
            </button>
          </div>
        </article>
      )}
      {exportOpen && (!v36Partial||explainedV122) && (
        <article className="sb-export-card">
          {explainedV122&&v36Partial&&<p role="status">
            Il Libro spiegato è incompleto: puoi esportare una BOZZA in PDF,
            Word, EPUB e altri formati. Le pagine ancora in attesa di Gemini
            riportano il testo originale e l'avviso NON RIELABORATO;
            la copia definitiva sarà disponibile a libro completato.
          </p>}
          {exportBusy&&<p role="status">Preparo {exportBusy==='pdf-open'?'il lettore PDF':exportBusy.toUpperCase()}…</p>}
          {exportMessage&&<p role="alert">{exportMessage}</p>}
          <div className="sb-export-head">
            <div><small>ESPORTA</small><h2>Scarica libro</h2><p className="sb-export-description">{isOriginalOnly ? 'Scegli il formato: il file importato rimane invariato.' :
              explainedV122 ? 'Scarica o stampa il Libro spiegato con il glossario laterale.' :
                'Scegli la versione del libro e il formato da scaricare o stampare.'}</p></div>
          </div>
          {explainedV122&&v36Partial&&
            <p role="status"><strong>BOZZA INCOMPLETA:</strong> il PDF conterrà le pagine
              già spiegate e, nelle altre, il testo originale chiaramente segnalato
              come non rielaborato. Il libro resta in elaborazione: non perdere i checkpoint.</p>}
          <div className="sb-export-formats">
            {isOriginalOnly && <button type="button" onClick={() => onExport('original', 'original')}>Formato originale</button>}
            <button type="button" disabled={Boolean(exportBusy)}
             onClick={() => void performExport('pdf',isOriginalOnly?'original':exportVariant)}>Scarica / condividi PDF</button>
            <button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('docx',isOriginalOnly?'original':exportVariant)}>Word (DOCX)</button>
            <button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('epub',isOriginalOnly?'original':exportVariant)}>eBook (EPUB)</button>
            <button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('html',isOriginalOnly?'original':exportVariant)}>HTML</button>
            {!isOriginalOnly&&<button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('odt',exportVariant)}>ODT</button>}
            {!isOriginalOnly&&<button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('rtf',exportVariant)}>RTF</button>}
            {!isOriginalOnly&&<button type="button" disabled={Boolean(exportBusy)}
              onClick={()=>void performExport('md',exportVariant)}>Markdown</button>}
            {!isOriginalOnly && <button type="button" onClick={() => onExport('print', exportVariant)}>Stampa</button>}
            <button type="button" onClick={() => void performExport('txt',isOriginalOnly?'original':exportVariant)}
              disabled={Boolean(exportBusy)||!isOriginalOnly&&exportVariant==='both'}>TXT</button>
            {!explainedV122 && !isOriginalOnly && <button type="button" onClick={() => onExport('json', exportVariant)}>JSON dati</button>}
          </div>
          {!isOriginalOnly && <p>Le spiegazioni «In parole semplici» si esportano dalla nuova sezione della Libreria.</p>}
        </article>
      )}

      {isOriginalOnly ? (
        <article className="sb-quality-card sb-original-preparation-info">
          <h2>Libro originale</h2>
          <div><span>Capitoli riconosciuti</span><strong>{sourceChapters.length}</strong><StudyIcon name="book" size={19} /></div>
          <div><span>Stato</span><strong>Non modificato</strong><StudyIcon name="document" size={19} /></div>
        </article>
      ) : <article className="sb-quality-card">
        <h2>Controllo del libro</h2>
        <div><span>Capitoli</span><strong>{studyBook.chapters?.length || 0}</strong><StudyIcon name="book" size={19} /></div>
        <div><span>{sourceData?.sourceFormat==='epub'?'Pagine logiche EPUB':'Pagine del libro'}</span><strong>{totalBookPages || '—'}</strong><StudyIcon name="document" size={19} /></div>
        <div><span>Pagine elaborate</span><strong>{totalBookPages ? `${completedBookPages}/${totalBookPages}` : '—'}</strong><StudyIcon name="document" size={19} /></div>
        <div><span>Concetti individuati</span><strong>{fidelity?.conceptUnits || '—'}</strong><StudyIcon name="units" size={19} /></div>
        <div><span>Riduzione effettiva del libro</span><strong>{Number.isFinite(reductionMeta?.achievedLettersPercent) ? reductionMeta.achievedLettersPercent + '%' : '—'}</strong><StudyIcon name="compression" size={19} /></div>
        <div><span>Copertura media (testo base)</span><strong>{Number.isFinite(fidelity?.averageCoveragePercent) ? `${fidelity.averageCoveragePercent}%` : '—'}</strong><StudyIcon name="coverage" size={19} /></div>
      </article>}
      {!isOriginalOnly && studyBook && !explainedV122 && !legacyEpub && (
          <div className="sb-edition-switcher-v68" role="group"
            aria-label="Scegli la riduzione del libro">
            <div className="sb-edition-switcher-heading-v68">
              <strong>Versione di studio</strong>
              <span>{reduction==='summary'?'Riassunto':
                reduction===0?'Originale':reduction+'%'}</span>
            </div>
            <div className="sb-edition-switcher-options-v68">
              {[
                {value:'summary',label:'Riassunto'},
                {value:50,label:'50%'},{value:40,label:'40%'},
                {value:30,label:'30%'},{value:20,label:'20%'},
                {value:10,label:'10%'},{value:0,label:'Originale'}
              ].map(option=>
                <button key={String(option.value)} type="button"
                  className={reduction===option.value?'selected':''}
                  aria-pressed={reduction===option.value}
                  onClick={()=>onReductionChange?.(option.value)}>
                  {option.label}
                </button>)}
            </div>
            <div className="sb-edition-switcher-result-v68" aria-live="polite">
              {reduction===0 ? <span>Testo originale senza riduzione.</span> :
                <><span>Riduzione realmente ottenuta:</span>
                  <strong>{Number.isFinite(reductionMeta?.achievedLettersPercent)
                    ?reductionMeta.achievedLettersPercent.toLocaleString('it-IT',{
                      minimumFractionDigits:1,maximumFractionDigits:1})+'%'
                    :Number.isFinite(qualityLevels[String(reduction)]?.actualReduction)
                      ?qualityLevels[String(reduction)].actualReduction.toLocaleString('it-IT',{
                       minimumFractionDigits:1,maximumFractionDigits:1})+'% · da correggere'
                      :'In elaborazione'}</strong>
                  <small>{reduction==='summary'?'Obiettivo del Riassunto: circa 60%':
                    'Obiettivo: '+reduction+'%'}</small>
                  {(Number.isFinite(reductionMeta?.achievedLettersPercent)||
                     Number.isFinite(qualityLevels[String(reduction)]?.actualReduction))&&
                    reductionMeta?.targetBand&&
                    <small role="status" className={
                      reductionMeta?.reductionCompliant?
                      'sb-reduction-within-v69':'sb-reduction-outside-v69'}>
                      {reductionMeta?.reductionCompliant
                        ?'✓ Riduzione nel margine previsto'
                        :'⚠ Fuori obiettivo: testo da ricalibrare'}
                      {' · Margine '+reductionMeta.targetBand.min+
                        '–'+reductionMeta.targetBand.max+'%'}
                    </small>}
                </>}
            </div>
          </div>
        )}
      {!isOriginalOnly && explainedV122 && (
        <div className="sb-edition-switcher-v68 sb-study-description-bottom" role="note" aria-label="Versione di studio">
          <div className="sb-edition-switcher-heading-v68">
            <strong>Versione di studio</strong><span>Libro spiegato</span>
          </div>
          <p>Unica spiegazione completa in parole semplici, con termini tecnici e glossario laterale.
            Pagine originali conservate e fogli bis, ter dove necessari.</p>
        </div>
      )}
    </section>
  );
}

function SettingRange({ label, value, min, max, step, suffix = '', onChange }) {
  return <label className="sb-setting-range"><span>{label}<b>{value}{suffix}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}

export function SettingsScreen({ settings, onSettingsChange, profiles, activeProfileId, onProfileChange, onAddProfile }) {
  const [profileName, setProfileName] = useState('');
  const setRoot = (patch) => onSettingsChange({ ...settings, ...patch });
  const setPhone = (patch) => setRoot({ phone: { ...settings.phone, ...patch } });
  const setPrint = (patch) => setRoot({ print: { ...settings.print, ...patch } });

  return (
    <section className="sb-screen sb-settings-screen">
      <header className="sb-screen-head compact"><div><small>PREFERENZE</small><h1>Impostazioni</h1></div></header>

      <article className="sb-settings-card">
        <div className="sb-settings-card-title"><div><h2>Accessibilità e dislessia</h2><p>Preset immediato oppure regolazioni personali indipendenti.</p></div>
          <label className="sb-switch"><input type="checkbox" checked={settings.enabled} onChange={(e) => setRoot({ enabled: e.target.checked })}/><span /></label>
        </div>

        <div className="sb-preset-row">
          {Object.entries(ACCESSIBILITY_PRESETS).map(([id,preset]) => (
            <button type="button" key={id} className={settings.quickPreset === id ? 'active' : ''} onClick={() => onSettingsChange({ ...settings, enabled: true, quickPreset: id, phone: { ...preset.phone }, print: { ...preset.print } })}>{preset.label}</button>
          ))}
        </div>

        <label className="sb-advanced-toggle"><input type="checkbox" checked={settings.advancedEnabled} onChange={(e) => setRoot({ advancedEnabled: e.target.checked })}/> Personalizzazione avanzata</label>

        {settings.advancedEnabled && (
          <div className="sb-settings-columns">
            <div><h3>📱 Studio sul telefono</h3>
              <SettingRange label="Dimensione testo" value={Math.round(settings.phone.fontScale * 100)} min={85} max={160} step={5} suffix="%" onChange={(v) => setPhone({fontScale:v/100})}/>
              <SettingRange label="Interlinea" value={settings.phone.lineHeight} min={1.4} max={2.3} step={0.05} onChange={(v) => setPhone({lineHeight:v})}/>
              <SettingRange label="Spaziatura lettere" value={settings.phone.letterSpacing} min={0} max={0.08} step={0.005} onChange={(v) => setPhone({letterSpacing:v})}/>
              <SettingRange label="Spaziatura parole" value={settings.phone.wordSpacing} min={0} max={0.2} step={0.01} onChange={(v) => setPhone({wordSpacing:v})}/>
              <label>Sfondo<select value={settings.phone.background} onChange={(e)=>setPhone({background:e.target.value})}><option value="white">Bianco</option><option value="cream">Crema</option><option value="blue">Azzurro tenue</option><option value="gray">Grigio tenue</option></select></label>
              <label className="sb-check"><input type="checkbox" checked={settings.phone.readingGuide} onChange={(e)=>setPhone({readingGuide:e.target.checked})}/> Guida di lettura</label>
            </div>
            <div><h3>🖨️ Stampa ed esportazione</h3>
              <SettingRange label="Dimensione testo" value={Math.round(settings.print.fontScale * 100)} min={85} max={150} step={5} suffix="%" onChange={(v)=>setPrint({fontScale:v/100})}/>
              <SettingRange label="Interlinea" value={settings.print.lineHeight} min={1.3} max={2.2} step={0.05} onChange={(v)=>setPrint({lineHeight:v})}/>
              <SettingRange label="Margini" value={Math.round(settings.print.marginScale * 100)} min={85} max={140} step={5} suffix="%" onChange={(v)=>setPrint({marginScale:v/100})}/>
              <label>Sfondo<select value={settings.print.background} onChange={(e)=>setPrint({background:e.target.value})}><option value="white">Bianco</option><option value="cream">Crema</option><option value="blue">Azzurro tenue</option></select></label>
            </div>
          </div>
        )}
      </article>

      <article className="sb-settings-card">
        <h2>Lettura vocale</h2>
        <div className="sb-settings-card-title"><div><strong>Audio in background</strong><p>Continua anche fuori dall’app e a schermo spento.</p></div><label className="sb-switch"><input aria-label="Audio in background" type="checkbox" checked={settings.voiceBackground===true} onChange={e=>setRoot({voiceBackground:e.target.checked})}/><span/></label></div>
        <div className="sb-settings-card-title"><div><strong>Lettura continuativa</strong><p>Continua sulle pagine successive della stessa versione.</p></div><label className="sb-switch"><input aria-label="Lettura continuativa" type="checkbox" checked={settings.voiceContinuous===true} onChange={e=>setRoot({voiceContinuous:e.target.checked})}/><span/></label></div>
      </article>
      <article className="sb-settings-card">
        <h2>Profili</h2>
        <div className="sb-profile-row">
          {profiles.map((profile) => <button key={profile.id} className={profile.id === activeProfileId ? 'active' : ''} onClick={() => onProfileChange(profile.id)}>{profile.name}</button>)}
        </div>
        <div className="sb-add-profile"><input value={profileName} onChange={(e)=>setProfileName(e.target.value)} placeholder="Nuovo profilo"/><button onClick={() => { if(profileName.trim()){onAddProfile(profileName.trim());setProfileName('');} }}>＋ Aggiungi</button></div>
      </article>

      <article className="sb-settings-card">
        <h2>Cloud e backup</h2>
        <div className="sb-cloud-row"><div><strong>Google Drive</strong><span>Originali ed elaborati, con accesso Google</span></div><button type="button" disabled>Accedi con Google</button></div>
        <p className="sb-note">Il collegamento reale verrà attivato nel guscio Android; nessuna password Google verrà mai salvata dentro StudyBook.</p>
      </article>
    </section>
  );
}


/* LAB13 — I byte originali restano nell'archivio; qui si legge soltanto il testo
   importato, senza riassunti o interventi del motore di studio. */

/* LAB15 • Lettore originale integrato nella pagina Libro aperto.
   Nessuna vecchia schermata Versione originale: il blob in Libreria resta immutato. */
function OriginalInlineReader({ record, accessibility, onClose, onOpenNative }) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const chapters = record?.sourceData?.chapters || [];
  const currentIndex = Math.min(chapterIndex, Math.max(0, chapters.length - 1));
  const chapter = chapters[currentIndex];
  const originalPages=useMemo(()=>originalVoicePagesV151(record),[record]);
  const [pageIndex,setPageIndex]=useState(0),[offset,setOffset]=useState(-1);
  const owner='original:'+record?.id,voice=useReadingVoiceV151(owner);
  const originalPage=originalPages[Math.min(pageIndex,Math.max(0,originalPages.length-1))];
  useEffect(()=>{if(voice.playing&&voice.owner===owner&&voice.mode==='original'){const next=originalPages.findIndex(p=>p.label===voice.label);if(next>=0){setPageIndex(next);setOffset(-1);}}},[voice.label,voice.playing,voice.owner,owner,originalPages]);
  function movePage(next){leaveBookVoiceV151(owner);setPageIndex(next);setOffset(-1);}
  return (
    <article className="sb-original-reading" style={readerCssVariables(accessibility)} aria-label="Lettura del libro originale">
      <h2>Leggi il libro originale</h2>
      {originalPages.length ? <>
        <div className="sb-voice-heading151"><h2>Pagina {originalPage.label}</h2><VoiceButtonV151 playing={voice.playing&&voice.owner===owner} disabled={!originalPage.text.trim()} onClick={()=>toggleVoiceV151({state:voice,owner,mode:'original',items:originalPages,label:originalPage.label,offset,settings:accessibility,title:record?.fileName})}/></div>
        <div className="sb-original-chapter-nav"><button type="button" disabled={pageIndex===0} onClick={()=>movePage(pageIndex-1)}>← Precedente</button><select aria-label="Pagina originale" value={pageIndex} onChange={e=>movePage(Number(e.target.value))}>{originalPages.map((p,i)=><option key={i} value={i}>Pagina {p.label}</option>)}</select><button type="button" disabled={pageIndex>=originalPages.length-1} onClick={()=>movePage(pageIndex+1)}>Successivo →</button></div>
        {originalPage.text.trim()?<p style={{whiteSpace:'pre-wrap'}}><VoiceWordsV151 text={originalPage.text} selected={offset} onSelect={setOffset}/></p>:<p>Testo originale non disponibile per questa pagina.</p>}
        {voice.owner===owner&&voice.error&&<p role="alert">{voice.error}</p>}
      </>:chapters.length ? <>
        <div className="sb-original-chapter-control">
          <label htmlFor="sb-original-chapter-inline">Capitolo originale</label>
          <select id="sb-original-chapter-inline" value={currentIndex} onChange={event => setChapterIndex(Number(event.target.value))}>
            {chapters.map((item, index) => <option key={index} value={index}>{item.title || 'Capitolo ' + (index + 1)}</option>)}
          </select>
        </div>
        <h2>{chapter?.title || 'Testo originale'}</h2>
        {(chapter?.paragraphs || []).map((paragraph, index) => (
          <p key={index}>{typeof paragraph === 'string' ? paragraph : String(paragraph?.original || paragraph?.text || '')}</p>
        ))}
        <div className="sb-original-chapter-nav">
          <button type="button" disabled={currentIndex === 0} onClick={() => setChapterIndex(index => Math.max(0, index - 1))}>← Precedente</button>
          <button type="button" disabled={currentIndex === chapters.length - 1} onClick={() => setChapterIndex(index => Math.min(chapters.length - 1, index + 1))}>Successivo →</button>
        </div>
        <p className="sb-original-notice">Testo estratto senza rielaborazioni. Per vedere l'impaginazione esatta, apri il file originale nel lettore del telefono.</p>
      </> : <p>Il testo di questo documento non è disponibile. Puoi aprire il file originale nel lettore del telefono.</p>}
      <button type="button" className="sb-original-secondary" onClick={onOpenNative}>Apri file originale nel lettore</button>
      <button type="button" className="sb-original-secondary" onClick={onClose}>Chiudi lettura</button>
    </article>
  );
}
