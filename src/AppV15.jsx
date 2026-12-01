import { useEffect, useMemo, useRef, useState } from 'react';
import { detectChaptersFromPages, readSourceFile } from './lib/documentParserV11.js';
import {ensureEpubLogicalPagesV142} from './lib/epubLogicalPagesV142.js';
import {buildEpubStudyShellV142} from './lib/epubStudyShellV142.js';
import {preparePdfStudySourceV143,buildPdfStudyShellV143,samePdfPageMapV143} from './lib/pdfStudyShellV143.js';
import { buildStudyBook, refineParagraphWithAi, summaryLevels } from './lib/studyEngineV10.js';
import { markResumeStatePublished,loadResumeState,saveResumeState,deleteResumeState } from './lib/resumeStore.js';
import {scheduleGlobalWakeV154,globalPauseErrorV154} from './lib/globalAutoResumeV154.js';
import {normalizeGlobalPauseV155} from './lib/globalQuotaV155.js';
import { exportDocx, exportEpub, exportHtml, exportJson, exportMarkdown, exportOdt, exportPdf, exportRtf, exportTxt, printStudyBook } from './lib/exporters.js';
import {
  createLibraryId,
  deleteLibraryBook,
  deleteLibraryVersion,
  ensureDefaultProfile,
  getLibraryBook,
  findBestExplainedCheckpointV138,
  listLibraryBooks,
  listProfiles,
  saveLibraryBook,
  saveExplainedCheckpoint,
  saveProfile,
  updateLibraryMetadata,
  setSharedBookCoverV145,
} from './lib/library.js';
import { loadAccessibility, saveAccessibility } from './lib/accessibility.js';
import { isScannerBook, coverContext, pickLocalTheme, requestAiCoverTheme, renderAICover, imageBlobToThumbnail, extractOriginalCover } from './lib/libraryCoverEngine.js';
import { generateTrueBookImage } from './lib/trueAiCover.js';
import { searchBookCoverOnWeb } from './lib/bookCoverSearch.js';
import {coverAssetIdentity,usedCoverAssets,findDuplicateWebCovers} from './lib/coverUniqueness.js';
import { BottomNav, LibraryScreen, SettingsScreen, StudioScreen } from './components/AppScreens.jsx';
import { HomeDashboardV16 } from './components/HomeDashboardV16.jsx';
import StudyMode from './components/StudyMode.jsx';
import { buildPrecisionEdition, normalizeReduction } from './lib/precisionCore.js';
import { generateGeminiEditionsV36 } from './lib/generativeEditionsV36.js';
import {EXPLAINED_REQUEST_TIMEOUT_V122,explainedProgressMessageV122,generateExplainedBookV122} from './lib/explainedGeneratorV122.js';
import {EXPLAINED_POLICY_V122} from './lib/explainedPolicyV122.js';
import {EXPLAINED_POLICY_V126} from './lib/explainedStagesV126.js';
import {generateExplainedBookV126} from './lib/explainedGeneratorV126.js';
import {buildExplainedEditionViewV122,isExplainedBookV122} from './lib/explainedViewV122.js';
import {editableExplainedBookV130} from './lib/explainedEditableExportV130.js';
import {studyToolBookForExplainedV129} from './lib/explainedStudyToolsV129.js';
import {exportExplainedPdfV122} from './lib/exportExplainedPdfV122.js';
import {applyApprovedReformulationsV132} from './lib/pageReformulationV132.js';
import {readReformulationsV132,storeReworkedPdfV132,readReworkedPdfV132,
 catalogReformulationsV132,deleteReformulationsV132} from './lib/reformulationsStoreV132.js';
import ExplainedReaderV122 from './components/ExplainedReaderV122.jsx';
import useAutoSimpleV158 from './components/useAutoSimpleV158.js';
import StopWork159 from './components/StopWorkV159.jsx';
import {pausedDeep159,setPausedDeep159,deepBaselineKey159} from './lib/manualStopV159.js';
import {restoreDeepEdition159} from './lib/library.js';
import {GlobalReaderV152,GlobalChoiceV152} from './components/GlobalSynthesisV152.jsx';
import {prepareGlobalV152,writeGlobalV152,readGlobalV152,readGlobalDraftV152,deleteGlobalV152,discardGlobalDraft159} from './lib/globalSynthesisV152.js';
import {rebalanceSavedStudyBookV67,canRebalanceBookV67} from './lib/studyRebalanceV67.js';
import {STUDY_PILLAR_VERSION} from './lib/studyPillarV38.js';
import {studyHomeAction,sameStoredDocument} from './lib/studyHomeFlowV38.js';
import {progressDiagnostic} from './lib/geminiRecoveryV39.js';
import { readGeminiPause, quotaDisplayV36 } from './lib/geminiQuotaControllerV36.js';
import { planStudyAutoResumeV45,autoResumeWakeDecisionV54,autoResumeNextWakeMsV54,autoResumeRecheckDelayV137 } from './lib/studyAutoResumeV45.js';
import {requiresRecalibrationV79,hasFinishedLocalAuditV79} from './lib/studyQualityRecoveryV79.js';
import { auditBookSourceCoverage } from './lib/studyQualityGuard.js';
import { reprocessStoredBook } from './lib/libraryReprocess.js';
import { reacquireFromSavedPdf } from './lib/sourceRecoveryV34.js';
import { deliverBlob } from './lib/fileDelivery.js';
import {
  clearScannerSessionStore,
  saveCapturedScannerPage,
  listArchivedScannerPages,
  getArchivedScannerPages,
  deleteArchivedScannerPages,
  updateArchivedScannerText,
  archiveScannerSessionPages,
  renameArchivedCollection,
  renameArchivedPhoto,
  deleteScannerPage as deleteScannerPageRecord,
  loadScannerSession,
  saveScannerMeta,
  saveScannerPage as saveScannerPageRecord,
} from './lib/scannerSessionStore.js';
import { compressScannerImage, estimateScannerStorage, formatStorageBytes, requestScannerPersistence } from './lib/scannerStorage.js';
import { recognizeScannerImage, releaseScannerOcr } from './lib/scannerOcrRuntime.js';
import ScannerArchive from './components/ScannerArchive.jsx';
import { isGenericTitle, sanitizeTitle, suggestDocumentTitle } from './lib/smartTitles.js';
import './v11.css';
import './scanner-storage.css';
import './lab145.css';
import './lab146.css';
import IndependentBookV146 from './components/IndependentBookV146.jsx';
import {readingRouteV146,enqueueBookV146,nextQueuedBookV146,removeQueuedBookV146} from './lib/multitaskV146.js';
import ScannerCropV145 from './components/ScannerCropV145.jsx';
import {visibleSensorRectV145} from './lib/scannerGeometryV145.js';
import {bookCoverV145} from './lib/sharedCoverV145.js';

function countParagraphs(chapters = []) {
  return chapters.reduce((total, chapter) => total + (chapter.paragraphs?.length || 0), 0);
}

function importStatus(update) {
  if (!update) return 'Analisi del documento…';
  if (update.phase === 'turbo-file-read') return 'PDF originale conservato · preparo la lettura e verifico lo spazio…';
  if (update.phase === 'turbo-file-hash') return update.done ? 'Impronta SHA-256 dell’originale verificata' : 'Verifico l’identità del PDF originale…';
  if (update.phase === 'mirror-figure-map') return `Libro Specchio · catalogo immagini e grafici ${update.done}/${update.total} pagine · ${update.restored||0} riprese`;
  if (update.phase === 'mirror-index-verify') return `Libro Specchio · indice ${update.chapters||0} capitoli · ${update.figures||0} riferimenti visivi · ${update.review||0} verifiche`;
  if (update.phase === 'mirror-outline-review') return 'Libro Specchio · confronto con l’indice originale richiesto';
  if (update.phase === 'turbo-inventory') return `Integrity 360 · inventario di ${update.total} pagine · ${update.blocks} blocchi logici`;
  if (update.phase === 'turbo-resume') return `Integrity 360 · ${update.resumed || 0} pagine recuperate dalla memoria`;
  if (update.phase === 'turbo-merge') return 'Integrity 360 · ricomposizione del Libro Maestro…';
  if (update.phase === 'turbo-verify') return `Integrity 360 · ${update.done}/${update.total} pagine verificate · ${update.verifiedChapters || 0} capitoli`;
  if (update.phase === 'turbo-chapter-verified') return `Capitolo verificato · ${update.title || 'Senza titolo'}`;
  if (update.phase === 'turbo-throttle') return 'Integrity 360 · regolo automaticamente la velocità per proteggere la memoria';
  if (update.phase === 'turbo-ocr-unavailable') return 'Integrity 360 · OCR non disponibile, pagine segnalate';
    if (update.phase === 'extract') return `Lettura Turbo · pagina ${update.done}/${update.total}`;
  if (update.phase === 'ocr-loading') return 'Avvio OCR per il testo fotografato/scansionato…';
  if (update.phase === 'ocr-page') return `OCR · ${update.done}/${update.total} pagine · pagina ${update.pageNumber}`;
  if (update.phase === 'ocr-recognize') return `OCR · riconoscimento ${Math.round((update.fraction || 0) * 100)}%`;
  if (update.phase === 'rich-open') return `Apertura ${update.format || 'documento'}…`;
  if (update.phase === 'rich-part') return `${update.format || 'Documento'} · sezione ${update.done}/${update.total}`;
  if (update.phase === 'complete') return 'Ricostruzione della struttura…';
  return 'Analisi del documento…';
}

function scanFileName() {
  return `pagina-${new Date().toISOString().replace(/[.:]/g, '-')}.jpg`;
}

function scanId() {
  return globalThis.crypto?.randomUUID?.() || `scan-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function paragraphKey(chapterIndex, paragraphIndex) {
  return `${chapterIndex}:${paragraphIndex}`;
}

function pageRange(start, end) {
  if (!Number.isFinite(start)) return '';
  if (!Number.isFinite(end) || end === start) return `p. ${start}`;
  return `pp. ${start}–${end}`;
}

function formatLibraryDate(value) {
  try {
    return new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return '';
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, keywords = [] }) {
  const terms = [...new Set((keywords || []).map((item) => String(item || '').trim()).filter((item) => item.length >= 3))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 18);
  if (!terms.length) return <>{text}</>;

  const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const lower = new Set(terms.map((item) => item.toLocaleLowerCase('it-IT')));
  return <>{String(text || '').split(regex).map((part, index) => lower.has(part.toLocaleLowerCase('it-IT'))
    ? <strong className="semantic-bold" key={`${part}-${index}`}>{part}</strong>
    : <span key={`${index}-${part.slice(0, 12)}`}>{part}</span>)}</>;
}

function speakText(text) {
  const value = String(text || '').trim();
  if (!value || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = 'it-IT';
  window.speechSynthesis.speak(utterance);
}

export default function AppV14() {
  const [documentData, setDocumentData] = useState(null);
  const [studyBook, setStudyBook] = useState(null);
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('Pronto');
  const [error, setError] = useState('');
  const [selectedChapter, setSelectedChapter] = useState(0);
  const [level, setLevel] = useState('studio');
  const [reduction, setReduction] = useState('summary');
  const [dsaMode, setDsaMode] = useState(true);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  // LAB46: separate physical pages from Gemini chunk/edition counters.
  const [importAcquisition,setImportAcquisition]=useState({id:null,done:0,total:0});
  const [generating, setGenerating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sourceEditor, setSourceEditor] = useState(null);
  const [summaryEditor, setSummaryEditor] = useState(null);
  const [refiningKey, setRefiningKey] = useState('');
  const [studyModeOpen, setStudyModeOpen] = useState(false);
  const [libraryId, setLibraryId] = useState('');
  const precisionBook = useMemo(() => isExplainedBookV122(studyBook)
    ?buildExplainedEditionViewV122(studyBook):buildPrecisionEdition(studyBook,reduction),
    [studyBook,reduction]);
  const studyToolBook = useMemo(()=>isExplainedBookV122(studyBook)
    ?studyToolBookForExplainedV129(precisionBook,studyBook):precisionBook,
    [precisionBook,studyBook]);
  function changeReduction(nextValue) {
    const next = normalizeReduction(nextValue);
    setReduction(next);
    if (libraryId) {
      try { localStorage.setItem(`studybook:precision:${libraryId}`, String(next)); } catch { /* optional preference */ }
    }
  }
  useEffect(() => {
    if (!libraryId) return;
    try { setReduction(normalizeReduction(localStorage.getItem(`studybook:precision:${libraryId}`) ?? 'summary')); }
    catch { setReduction('summary'); }
  }, [libraryId]);
  const [studyEntryMode, setStudyEntryMode] = useState('reader');
  const [activeScreen, setActiveScreen] = useState('home');
  const [sourceFile, setSourceFile] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState('default');
  const [accessibility, setAccessibility] = useState(() => loadAccessibility('default'));

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cropFile145,setCropFile145]=useState(null);
  const [lens145,setLens145]=useState({min:1,max:1,value:1});
  const [wide145,setWide145]=useState(null);
  const normalCamera145=useRef(null);
  const openBookLock145=useRef(false);
  const [openingBook145,setOpeningBook145]=useState('');
  const [independent146,setIndependent146]=useState(null);
  const [queue146,setQueue146]=useState(()=>{try{const q=JSON.parse(localStorage.getItem('studybook:queue146')||'[]');return Array.isArray(q)?q.filter(x=>x?.id&&x?.profileId):[]}catch{return []}});
  const queueDispatch146=useRef(false);
  const [queueNotice146,setQueueNotice146]=useState('');
  const [queuedPause146,setQueuedPause146]=useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraCapturing, setCameraCapturing] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [cameraFeedback, setCameraFeedback] = useState('');
  const cameraFlashTimerRef = useRef(null);
  const cameraFeedbackTimerRef = useRef(null);
  const [scanPages, setScanPages] = useState([]);
  const [scanProcessing, setScanProcessing] = useState(false);
  const [scanSessionName, setScanSessionName] = useState('Appunti fotografati');
  const scanSessionNameRef = useRef('Appunti fotografati');
  const scanTitleManualRef = useRef(false);
  const scanAutoTitleConfidenceRef = useRef(0);
  const [scannerResultReady, setScannerResultReady] = useState(false);
  const [scannerStoreReady, setScannerStoreReady] = useState(false);
  const [scannerStorageInfo, setScannerStorageInfo] = useState(null);
  const [scannerOptimizing, setScannerOptimizing] = useState(false);
  const [archivedScans, setArchivedScans] = useState([]);
  const [archiveBusy, setArchiveBusy] = useState(false);

  const [libraryItems, setLibraryItems] = useState([]);
  const [globalJob152,setGlobalJob152]=useState(null),[globalReading152,setGlobalReading152]=useState(null),[globalReady152,setGlobalReady152]=useState(null);
  const globalLock152=useRef(false);
  const globalRun159=useRef(null),globalStop159=useRef(null),deepRun159=useRef(null),deepStop159=useRef(null);
  const [stopRevision159,setStopRevision159]=useState(0);
  const globalPendingRef154=useRef(null);
  const globalRestoreRef154=useRef(null);
  const [reworkCatalog,setReworkCatalog]=useState({states:{},pdfs:[]});
  const [libraryBusy, setLibraryBusy] = useState(false);
  const [libraryInitialView, setLibraryInitialView] = useState('all');
  // LAB37: one abortable Gemini runner, one restart request, never two writers.
  const geminiAbortRef = useRef(null);
  const geminiLastActivityRef = useRef(Date.now());
  const restartRequestedRef = useRef(false);
  const resumeExecutionRef = useRef(false);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [workPhase,setWorkPhase] = useState('idle');
  const [geminiStalled,setGeminiStalled] = useState(false);
  const coverQueueRef = useRef(new Set());
  const coverWorkerRef = useRef(false);
  // LAB20: one optional online concept request at a time; local covers never wait.
  const coverRemoteTailRef = useRef(Promise.resolve());
  const coverAiUnavailableRef = useRef(false);
  const [originalRecord, setOriginalRecord] = useState(null);
  const [originalReading, setOriginalReading] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraFileInputRef = useRef(null);
  const documentFileInputRef = useRef(null);
  const scanPagesRef = useRef([]);
  const scanPersistTimersRef = useRef(new Map());
  const scanOcrQueueRef = useRef([]);
  const scanOcrRunningRef = useRef(false);
  const scanOcrCancelledRef = useRef(new Set());
  const scannerRestoreStartedRef = useRef(false);
  const screenHistoryRef = useRef([]);
  const qualityAutoResumeRef = useRef({fingerprint:'',verified:-1,stalledAttempts:0});

  const paragraphCount = useMemo(() => countParagraphs(documentData?.chapters), [documentData]);
  const scanReadyCount = useMemo(
    () => scanPages.filter((page) => page.status === 'ready' && page.text.trim()).length,
    [scanPages],
  );
  const scanHasErrors = useMemo(
    () => scanPages.some((page) => page.status === 'error' || (page.status === 'ready' && !page.text.trim())),
    [scanPages],
  );
  const progressPercent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const currentIncomplete=Boolean(studyBook?.editionsV36&&studyBook.editionsV36.complete!==true&&documentData);
  const pausedCurrent159=pausedDeep159(libraryId);
  const simple158=useAutoSimpleV158({profileId:activeProfileId,items:libraryItems,blocked:generating||importing||resumeBusy||libraryBusy||Boolean(currentIncomplete&&!pausedCurrent159)||Boolean(globalJob152)||Boolean(globalPendingRef154.current)||globalLock152.current||queueDispatch146.current||resumeExecutionRef.current,onError:setError});
  const simpleRunning158=Boolean(simple158.status?.running);
  const processingBusy146=generating||importing||resumeBusy||Boolean(currentIncomplete&&!pausedCurrent159)||Boolean(globalJob152)||simpleRunning158;
  const scanLocked146=generating&&documentData?.sourceFormat==='scan';
  const queueCount146=queue146.filter(x=>x.profileId===activeProfileId).length;
  const homeAction=studyHomeAction({
    generating,
    hasSource:Boolean(documentData),
    hasCurrentIncomplete:currentIncomplete||sameStoredDocument(resumeCandidate,libraryId,fileName),
    hasCurrentBook:Boolean(studyBook&&documentData),
    hasSavedIncomplete:Boolean(resumeCandidate),
  });

  // LAB46: the SAME LAB45 recovery planner owns manual and automatic resume.
  // Operates on Home, Studio and Library while the app is foreground-visible.
  // Cold-start candidate is loaded from IndexedDB, not reconstructed from UI text.
  useEffect(() => {
    const activeEdition=studyBook?.editionsV36?.complete===false?studyBook.editionsV36:null;
    if(studyBook?.editionsV36?.complete===true&&libraryId===resumeCandidate?.id)return;
    const editions=activeEdition||resumeCandidate?.edition;
    if(simple158.active.current||globalJob152||globalLock152.current||globalPendingRef154.current||generating||importing||libraryBusy||openBookLock145.current||resumeExecutionRef.current||resumeBusy||queueDispatch146.current||(!activeEdition&&queueCount146>0&&!queuedPause146&&queue146.some(q=>q.id===resumeCandidate?.id&&q.profileId===activeProfileId))||!editions||editions.complete)return;
    const currentKey=activeEdition?libraryId:resumeCandidate?.id;
    if(pausedDeep159(currentKey))return;
    // LAB73: saving full-page drafts is actual progress even before final certification.
    const verified=(Number(editions.verifiedChunkVariants)||0)+
      (Number(editions.draftUnitsSaved)||0)+
      (Number(editions.comprehensionV126?.verifiedPages)||0);
    const fingerprint=String(currentKey||'')+':'+String(editions.sourceFingerprint||'');
    const state=qualityAutoResumeRef.current;
    if(state.fingerprint!==fingerprint||verified>state.verified){
      state.fingerprint=fingerprint;state.verified=verified;state.stalledAttempts=0;
    }
    const plan=planStudyAutoResumeV45(editions,Date.now(),state.stalledAttempts);
    if(!plan)return;
    // LAB54: keep the original single LAB45 recovery owner. A timer that fires
    // 1ms early must re-arm instead of consuming the only retry. Android sleep,
    // screen-off and activity re-entry all recompute the SAME saved cooldown.
    let fired=false,cancelled=false,timer=null;
    const schedule=(delayOverride=null)=>{
      if(cancelled||fired)return;
      if(timer!==null)clearTimeout(timer);
      const delay=Number.isFinite(delayOverride)&&delayOverride>=0?
        delayOverride:autoResumeNextWakeMsV54(plan,Date.now());
      if(delay!==null)timer=setTimeout(tryResume,delay);
    };
    const tryResume=()=>{
      if(cancelled||fired||pausedDeep159(currentKey))return;
      const visible=typeof document==='undefined'||document.visibilityState!=='hidden';
      const decision=autoResumeWakeDecisionV54(plan,{
        now:Date.now(),visible,inFlight:resumeExecutionRef.current
      });
      // Android can freeze timers or omit a visibility/focus event. Re-arm
      // THIS SAME timer with a slow fallback while hidden or another writer
      // is active. Never send Gemini work until the page is foreground-visible.
      if(simple158.active.current||globalJob152||globalLock152.current||globalPendingRef154.current||resumeBusy||generating||importing||libraryBusy||queueDispatch146.current||openBookLock145.current){
        schedule(2500);return;
      }
      const recheck=autoResumeRecheckDelayV137(decision,plan,Date.now());
      if(recheck!==null){schedule(recheck);return;}
      if(decision!=='ready')return;
      const hasStoredSource=Boolean(libraryId||resumeCandidate?.id);
      if(!hasStoredSource){setStatus('Ripresa sospesa: identifica prima il libro originale nella Libreria.');return;}
      fired=true; // Existing single writer, no duplicate concurrent wake.
      if(plan.reason!=='provider-cooldown')state.stalledAttempts++;
      setStatus('Pausa Gemini terminata · ripresa automatica dalle pagine salvate.');
      // Prefer loaded source when available. Otherwise rehydrate the last
      // authoritative IndexedDB checkpoint before attempting the provider.
      const job=activeEdition&&documentData&&libraryId?
        resumeGeminiEditions(null,{auto:true}):resumeFromHome({auto:true});
      void Promise.resolve(job).catch(error=>{
        setError(error?.message||'Ripresa automatica da verificare. Il checkpoint è conservato.');
      });
    };
    schedule();
    if(typeof document!=='undefined'){
      document.addEventListener('visibilitychange',tryResume);
      document.addEventListener('resume',tryResume); // supported WebView lifecycle, when fired
    }
    if(typeof window!=='undefined'){
      window.addEventListener('focus',tryResume);
      window.addEventListener('pageshow',tryResume);
      window.addEventListener('online',tryResume);
    }
    return ()=>{
      cancelled=true;
      if(timer!==null)clearTimeout(timer);
      if(typeof document!=='undefined'){
        document.removeEventListener('visibilitychange',tryResume);
        document.removeEventListener('resume',tryResume);
      }
      if(typeof window!=='undefined'){
        window.removeEventListener('focus',tryResume);
        window.removeEventListener('pageshow',tryResume);
        window.removeEventListener('online',tryResume);
      }
    };
  },[generating,importing,libraryBusy,resumeBusy,libraryId,documentData,studyBook?.editionsV36?.updatedAt,
    queueCount146,queuedPause146,studyBook?.editionsV36?.status,studyBook?.editionsV36?.verifiedChunkVariants,
    studyBook?.editionsV36?.comprehensionV126?.verifiedPages,
    studyBook?.editionsV36?.quota?.retryAt,resumeCandidate?.id,
    resumeCandidate?.edition?.updatedAt,resumeCandidate?.edition?.status,
    resumeCandidate?.edition?.verifiedChunkVariants,globalJob152?.id,stopRevision159]);

  useEffect(()=>{try{localStorage.setItem('studybook:queue146',JSON.stringify(queue146))}catch{setQueueNotice146('Coda disponibile solo in questa sessione: memoria locale non disponibile.')}},[queue146]);
  function queueBook146(record){
    if(!record?.id||!record.sourceData?.chapters?.length){setQueueNotice146('Il documento deve essere acquisito prima della messa in coda.');return;}
    if(record.id===libraryId&&processingBusy146){setQueueNotice146('Questo libro è già in elaborazione.');return;}
    if(record.studyBook?.editionsV36?.complete===true){setQueueNotice146('Libro già elaborato: nessuna nuova richiesta necessaria.');return;}
    if(!record.studyBook?.editionsV36&&!['pdf','epub'].includes(record.sourceData.sourceFormat)){setQueueNotice146('Per questo formato avvia la creazione quando il lavoro corrente è concluso.');return;}
    setQueuedPause146(false);
    setQueue146(q=>enqueueBookV146(q,{id:record.id,profileId:record.profileId||activeProfileId}));
    setQueueNotice146('Libro aggiunto alla coda. Il lavoro attuale continua.');
  }
  useEffect(()=>{
    const candidate=nextQueuedBookV146(queue146.filter(q=>!pausedDeep159(q.id)),{busy:Boolean(simple158.active.current)||simpleRunning158||Boolean(globalJob152)||globalLock152.current||Boolean(globalPendingRef154.current)||generating||importing||libraryBusy||resumeBusy||resumeExecutionRef.current||queueDispatch146.current||openBookLock145.current||queuedPause146,
      activeIncomplete:currentIncomplete&&!pausedCurrent159||Boolean(resumeCandidate&&!pausedDeep159(resumeCandidate.id)&&!queue146.some(q=>q.id===resumeCandidate.id&&q.profileId===activeProfileId)),profileId:activeProfileId});
    if(!candidate)return;
    // Single existing Gemini runner; no second concurrent generator.
    // The queue is event-driven; the LAB137 foreground recovery owner
    // remains the only scheduled Gemini wake. Acquire ownership before I/O.
    const dispatch=async()=>{
      if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;
      if(simple158.active.current||globalLock152.current||globalPendingRef154.current||queueDispatch146.current||resumeExecutionRef.current||openBookLock145.current)return;
      queueDispatch146.current=true;
      try{
        const record=await getLibraryBook(candidate.id);
        if(pausedDeep159(candidate.id))return;
        if(!record||record.profileId!==candidate.profileId||!record.sourceData?.chapters?.length){
          setQueue146(q=>removeQueuedBookV146(q,candidate));return;
        }
        if(record.studyBook?.editionsV36?.complete!==true){
          setLibraryId(record.id);setFileName(record.fileName);setSourceFile(record.originalFile||null);
          setDocumentData(record.sourceData);setStudyBook(record.studyBook||null);
          setOriginalRecord(null);setOriginalReading(false);setSelectedChapter(0);
          if(record.studyBook?.editionsV36){if(pausedDeep159(record.id))return;await resumeGeminiEditions(record,{auto:true});}
          else await createStudyBook(record.sourceData,record.fileName,{existingLibraryId:record.id,sourceFileForPdf:record.originalFile,sourceFileForEpub:record.originalFile});
          const stored=await getLibraryBook(record.id);
          if(!stored?.studyBook?.editionsV36){setQueuedPause146(true);setQueueNotice146('Elaborazione in coda non avviata: originale conservato.');return;}
        }
        setQueue146(q=>removeQueuedBookV146(q,candidate));
        setQueueNotice146('');
      }catch(e){setQueuedPause146(true);setQueueNotice146(e.message||'Coda sospesa: libro conservato.');}
      finally{queueDispatch146.current=false;}
    };
    // No retry timer or polling: a queue item starts on state change or
    // foreground entry. Provider cooldown is exclusively owned by LAB137.
    const onVisible=()=>{void dispatch();};
    if(typeof document!=='undefined')document.addEventListener('visibilitychange',onVisible);
    void dispatch();
    return()=>{if(typeof document!=='undefined')document.removeEventListener('visibilitychange',onVisible);};
  },[queue146,queuedPause146,generating,importing,libraryBusy,resumeBusy,currentIncomplete,activeProfileId,resumeCandidate?.id,globalJob152?.id,simpleRunning158]);
  function navigateTo(nextScreen, { replace = false } = {}) {
    if (!nextScreen || nextScreen === activeScreen) return;
    if (!replace) screenHistoryRef.current.push(activeScreen);
    setActiveScreen(nextScreen);
  }

  function goBack() {
    if(independent146){setIndependent146(null);return;}
    if (studyModeOpen) {
      setStudyModeOpen(false);
      return;
    }
    if (activeScreen === 'studio' && originalReading) {
      setOriginalReading(false);
      return;
    }
    const previous = screenHistoryRef.current.pop() || 'home';
    setActiveScreen(previous);
  }

  function goHome() {
    setIndependent146(null);
    screenHistoryRef.current = [];
    setActiveScreen('home');
  }

  function setScanPagesNow(updater) {
    const current = scanPagesRef.current;
    const next = typeof updater === 'function' ? updater(current) : updater;
    scanPagesRef.current = next;
    setScanPages(next);
    return next;
  }

  async function refreshScannerStorage(extraBytes = 0) {
    const info = await estimateScannerStorage(extraBytes);
    setScannerStorageInfo(info);
    return info;
  }

  function scheduleScannerPageSave(page, delay = 0) {
    if (!page?.id || !page?.file) return;
    const timers = scanPersistTimersRef.current;
    const previous = timers.get(page.id);
    if (previous) clearTimeout(previous);

    const persist = async () => {
      timers.delete(page.id);
      await saveScannerPageRecord(page);
      if (page.status === 'ready' || page.status === 'error') void updateArchivedScannerText(page, scanSessionName);
      void refreshScannerStorage();
    };

    if (delay > 0) timers.set(page.id, setTimeout(persist, delay));
    else persist();
  }

  useEffect(() => { scanPagesRef.current = scanPages; }, [scanPages]);
  useEffect(() => {
    (async () => {
      try {
        await ensureDefaultProfile();
        setProfiles(await listProfiles());
      } catch { setProfiles([{ id: 'default', name: 'Bruno' }]); }
      await refreshLibrary('default');
      refreshScannerStorage();
    })();
  }, []);
  // LAB16: aggiorna Recenti sulla Home e quando le fotografie cambiano.
  useEffect(() => {
    if (activeScreen !== 'home') return undefined;
    let cancelled = false;
    void listArchivedScannerPages().then(pages => {
      if (!cancelled) setArchivedScans(pages);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [activeScreen, scanPages.length]);

  useEffect(() => {
    setAccessibility(loadAccessibility(activeProfileId));
    refreshLibrary(activeProfileId);
  }, [activeProfileId]);
  useEffect(() => {
    if (scannerRestoreStartedRef.current) return undefined;
    scannerRestoreStartedRef.current = true;
    let cancelled = false;

    (async () => {
      const restored = await loadScannerSession();
      if (cancelled) return;
      if (restored?.pages?.length) {
        // LAB11: migra anche le fotografie ancora presenti nella raccolta LAB10.
        const migrated = await archiveScannerSessionPages(restored.pages, restored.name);
        const restoredPages = restored.pages.map((page) => ({
          ...page,
          archiveId: page.archiveId || (migrated ? page.id : null),
          previewUrl: URL.createObjectURL(page.file),
        }));
        // Segna anche nell'archivio della sessione le fotografie già migrate:
        // una successiva eliminazione da Scannerizzati non dovrà farle ricomparire.
        if (migrated) await Promise.all(restoredPages.filter(p=>p.archiveId && !restored.pages.find(r=>r.id===p.id)?.archiveId).map(page=>saveScannerPageRecord(page)));
        scanPagesRef.current = restoredPages;
        setScanPages(restoredPages);
        setScanSessionName(restored.name || 'Appunti fotografati');
        scanSessionNameRef.current = restored.name || 'Appunti fotografati';
        scanTitleManualRef.current = !isGenericTitle(restored.name);
        const interrupted = restoredPages.filter((page) => page.status === 'error').length;
        setStatus(`Raccolta scanner ripristinata · ${restoredPages.length} pagine${interrupted ? ` · ${interrupted} da riprendere` : ''}`);
      }
      setScannerStoreReady(true);
    })();

    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!scannerStoreReady) return undefined;
    const timer = setTimeout(() => {
      if (scanPages.length) saveScannerMeta(scanSessionName, scanPages);
      else clearScannerSessionStore();
    }, 250);
    return () => clearTimeout(timer);
  }, [scannerStoreReady, scanSessionName, scanPages]);
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);
  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    scanPersistTimersRef.current.forEach((timer) => clearTimeout(timer));
    scanPagesRef.current.forEach((page) => page.previewUrl && URL.revokeObjectURL(page.previewUrl));
    clearTimeout(cameraFlashTimerRef.current);
    clearTimeout(cameraFeedbackTimerRef.current);
    void releaseScannerOcr();
  }, []);

  async function refreshLibrary(profileId = activeProfileId) {
    try {
      const records=await listLibraryBooks({profileId});
      setLibraryItems(records);
      setReworkCatalog(await catalogReformulationsV132(records.map(r=>r.id)));
    } catch(e) {
      console.warn('LAB132 library catalog unavailable:',e?.message);
      setLibraryItems(await listLibraryBooks({profileId}).catch(()=>[]));
      setReworkCatalog({states:{},pdfs:[]});
    }
  }
  async function refreshReworkCatalog(){
    const ids=libraryItems.map(x=>x.id);
    if(libraryId&&!ids.includes(libraryId))ids.push(libraryId);
    setReworkCatalog(await catalogReformulationsV132(ids));
  }
  async function createReworkedPdf(id) {
    if(libraryBusy)return false;
    setLibraryBusy(true);
    try{
      const record=await getLibraryBook(id);
      if(!record?.studyBook||!isExplainedBookV122(record.studyBook))
        throw Error('Libro spiegato non disponibile.');
      if(record.studyBook.editionsV36?.complete!==true)
        throw Error('Completi prima il Libro spiegato: nessun PDF parziale sarà dichiarato definitivo.');
      const state=await readReformulationsV132(id);
      if(!state||!Object.keys(state.accepted||{}).length||
        state.revision<=state.exportedRevision)
        throw Error('Non ci sono nuove riformulazioni approvate da esportare.');
      const revised=applyApprovedReformulationsV132(record.studyBook,state);
      const stem=String(record.fileName||'StudyBook').replace(/\.[^.]+$/u,'');
      const filename=stem+'_Rielaborato_'+state.revision;
      const doc=await exportExplainedPdfV122(revised,filename,{download:false,accessibility});
      await storeReworkedPdfV132(id,state.sourceFingerprint,state.revision,{
        blob:doc.blob,fileName:doc.fileName,sourcePages:doc.sourcePages
      });
      await refreshLibrary();
      setStatus('PDF rielaborato conservato separatamente in Libreria');
      return true;
    }catch(e){
      setError(e.message||'PDF rielaborato non creato. Il libro precedente è intatto.');
      throw e;
    }finally{setLibraryBusy(false);}
  }
  async function accessReworkedPdf(id,preferOpen){
    const saved=await readReworkedPdfV132(id);
    if(!saved?.blob?.size)throw Error('PDF non trovato nell’archivio locale.');
    return deliverBlob(saved.blob,saved.fileName,
      preferOpen?'Apri PDF rielaborato':'Esporta PDF rielaborato',{preferOpen});
  }

  // Recover LAB36 records too: older metadata did not contain the partial flag.
  useEffect(()=>{
    let active=true;
    (async()=>{
      const candidates=libraryItems.filter(item=>item.metadata?.hasProcessed &&
        item.metadata?.geminiEditionIncomplete!==false).sort((a,b)=>
          Number(b.id===libraryId)-Number(a.id===libraryId)
          || String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
      for(const item of candidates){
        const saved=await getLibraryBook(item.id).catch(()=>null);
        if(!active)return;
        const edition=saved?.studyBook?.editionsV36;
        if(edition && edition.complete!==true){
          setResumeCandidate({id:item.id,fileName:saved.fileName,
            done:edition.verifiedChunkVariants||0,total:edition.totalChunkVariants||0,
            edition,diagnostic:progressDiagnostic(edition)});
          return;
        }
      }
      if(active)setResumeCandidate(null);
    })();
    return ()=>{active=false;};
  },[libraryItems,activeProfileId]);

  useEffect(()=>{
    if(!generating)return;
    const timer=setInterval(()=>{
      const timeout=isExplainedBookV122(studyBook)?EXPLAINED_REQUEST_TIMEOUT_V122:90000;
      if(geminiAbortRef.current && Date.now()-geminiLastActivityRef.current>timeout){
        setGeminiStalled(true);
        setStatus('Gemini senza nuovi segnali · puoi interrompere e riprendere dal checkpoint');
      }
    },15000);
    return ()=>clearInterval(timer);
  },[generating,studyBook?.editionsV36?.version]);

  /* LAB19 — asynchronous cover pipeline. No scanner images sent to AI, no mutation
     of original PDF/eBook bytes, and never wait for artwork before showing the book.
     Only one worker per session; completed/failed covers are cached in IndexedDB. */
  async function generateLibraryCover(id, { forceAI=false, automatic=false } = {}) {
    if(!id) return false;
    let record=await getLibraryBook(id);
    if(!record || (automatic && (record.coverCustom || record.coverOriginal || record.coverAI)))return false;
    if(isScannerBook(record)) {
      if(forceAI)throw new Error('Le scansioni mantengono sempre la fotografia originale.');
      if(record.coverOriginal)return true;
      const ids=record.sourceData?.scanArchivePhotoIds||[];
      if(!ids.length)return false;
      const archived=await getArchivedScannerPages(ids.slice(0,1));
      if(!archived[0]?.blob)return false;
      const image=await imageBlobToThumbnail(archived[0].blob);
      const fresh=await getLibraryBook(id);
      if(!fresh||fresh.coverCustom)return false;
      await updateLibraryMetadata(id,{coverOriginal:image,coverStatus:'ready',coverOrigin:'scan'});
      await refreshLibrary();
      return true;
    }
    if(!forceAI && !record.coverOriginal && !record.coverCustom && record.originalFile) {
      try {
        const image=await extractOriginalCover(record.originalFile);
        if(image) {
          const fresh=await getLibraryBook(id);
          if(!fresh||fresh.coverCustom||fresh.coverOriginal)return false;
          await updateLibraryMetadata(id,{coverOriginal:image,coverStatus:'ready',coverOrigin:'original'});
          await refreshLibrary();
          return true;
        }
      }catch(error) { console.warn('LAB19 original-cover extraction skipped:',error.message); }
    }
    record=await getLibraryBook(id);
    if(!record || (automatic && (record.coverCustom || record.coverOriginal || record.coverAI)))return false;
    // LAB21: no automatically fabricated SVG covers. True image generation is explicit,
    // because each provider call may be billable. Only original extraction stays automatic.
    if(automatic)return false;

    // LAB20: cover generation is guaranteed locally, even without internet.
    // The online AI's job is refining THEME; it does not gate the UI or block the user.
    const variant=(Number(record.coverVariant)||0)+(forceAI?1:0);
    const localTheme=pickLocalTheme(coverContext(record));
    const localCover=renderAICover({title:record.fileName,theme:localTheme,variant});
    const fresh=await getLibraryBook(id);
    if(!fresh || (automatic && (fresh.coverCustom || fresh.coverOriginal || fresh.coverAI)))return false;
    await updateLibraryMetadata(id,{
      coverAI:localCover,
      coverCustom:forceAI?localCover:(fresh.coverCustom||null),
      coverStatus:'ready',
      coverOrigin:forceAI?'local-manual':'local',
      coverVariant:variant,
    });
    await refreshLibrary();

    // One optional, bounded online request can upgrade the cover without
    // replacing any later user-selected photo, cover edit, or original scan.
    if(!coverAiUnavailableRef.current || forceAI) {
      const originalRecord=fresh;
      const improve=async()=>{
        const controller=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),6500);
        try {
          const theme=await requestAiCoverTheme(originalRecord,{signal:controller.signal});
          const latest=await getLibraryBook(id);
          if(!latest || latest.coverVariant!==variant || latest.coverAI!==localCover ||
             (forceAI && latest.coverCustom!==localCover) ||
             (!forceAI && (latest.coverCustom || latest.coverOriginal)))return;
          const updated=renderAICover({title:latest.fileName,theme,variant});
          await updateLibraryMetadata(id,{
            coverAI:updated,
            ...(forceAI?{coverCustom:updated}:{}),
            coverOrigin:forceAI?'ai-manual':'ai',
            coverStatus:'ready',
          });
          await refreshLibrary();
        } catch(error) {
          // No false failure state: the cover is already visible and saved.
          coverAiUnavailableRef.current=true;
          console.warn('LAB20 online cover concept unavailable; local design retained:',error.message);
        } finally {clearTimeout(timeout);}
      };
      coverRemoteTailRef.current=coverRemoteTailRef.current.catch(()=>{}).then(improve);
    }
    if(forceAI) setStatus('Copertina illustrata pronta · il tema AI si aggiorna se il servizio è disponibile');
    return true;
  }
  /* LAB21: REAL image generation. A manual click starts one Gemini image request.
     This produces a preview; it saves NOTHING until the user accepts it.
     Never claim that a generated SVG is an AI-created image. */
  async function generateRealCoverPreview(id,{variant=1,onStage=()=>{}}={}){
    if(!id)throw new Error('Libro non trovato.');
    const record=await getLibraryBook(id);
    if(!record)throw new Error('Questo libro non è più in Libreria.');
    if(isScannerBook(record))throw new Error('Le fotografie scannerizzate conservano la loro immagine originale.');
    return generateTrueBookImage(record,{variant,onStage});
  }
  async function applyRealAICover(id,preview){
    if(!id||!preview?.src?.startsWith('data:image/jpeg;base64,'))
      throw new Error('La copertina generata non è una vera immagine JPEG.');
    const current=await getLibraryBook(id);
    if(!current || isScannerBook(current))throw new Error('Libro non disponibile.');
    await setSharedBookCoverV145(id,preview.src);
    await updateLibraryMetadata(id,{
      coverAI:preview.src,coverCustom:preview.src,
      coverStatus:'ready',coverOrigin:'ai-image',
      coverImageProvider:preview.provider||'Gemini Image',
      coverAiPrompt:preview.prompt||'',coverAiGeneratedAt:preview.generatedAt||new Date().toISOString(),
      coverVariant:(Number(current.coverVariant)||0)+1,
    });
    await refreshLibrary();
    setStatus('Vera copertina AI salvata in Libreria · il file originale è invariato');
    return true;
  }
  /* LAB22 · Original first; royalty-free thematic art otherwise.
     Manual one-tap action, no provider secrets, original book/scanned photos unchanged. */
  async function findAndApplyLibraryCover(id,{onStage=()=>{}}={}){
    if(!id)throw new Error('Libro non trovato.');
    const original=await getLibraryBook(id);
    if(!original||isScannerBook(original))throw new Error('Questa fotografia scannerizzata non può essere modificata.');
    const otherBooks=await listLibraryBooks({profileId:original.profileId||activeProfileId});
    const excluded=usedCoverAssets(otherBooks,id);
    const currentAsset=coverAssetIdentity(original);
    if(currentAsset)excluded.push(currentAsset);
    const result=await searchBookCoverOnWeb(original,{onStage,excludeAssets:excluded});
    // LAB23: if an older stored record used the same Commons photo under a
    // legacy URL identity, do not write a duplicate, even if the server
    // accidentally returned one.
    const refreshedBooks=await listLibraryBooks({profileId:original.profileId||activeProfileId});
    const used=usedCoverAssets(refreshedBooks,id);
    if(used.includes(result.assetId)||used.includes(result.sourceUrl))
      throw new Error('Questa foto è già presente su un altro libro. Riprova per cercarne una diversa.');
    if(!result?.src?.startsWith('data:image/jpeg;base64,'))
      throw new Error('La ricerca non ha restituito una copertina utilizzabile.');
    onStage('saving');
    const current=await getLibraryBook(id);
    if(!current||isScannerBook(current))throw new Error('Libro non più disponibile.');
    await setSharedBookCoverV145(id,result.src);
    await updateLibraryMetadata(id,{
      coverCustom:result.src,coverStatus:'ready',
      coverOrigin:result.kind==='original'?'online-catalog':'online-thematic',
      coverImageSource:result.source,
      coverImageSourceUrl:result.sourceUrl,
      coverImageAssetId:result.assetId||'',
      coverImageLicense:result.license,
      coverImageAttribution:result.attribution,
      coverCatalogMatchedTitle:result.matchedTitle,
      coverVariant:(Number(current.coverVariant)||0)+1
    });
    await refreshLibrary();
    setStatus(result.kind==='original'
      ? 'Copertina del catalogo trovata e salvata · PDF originale invariato'
      : 'Fotografia tematica trovata e salvata · PDF originale invariato');
    return result;
  }
  async function chooseLibraryCover(id,file) {
    if(!id||!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Scegli una foto JPG, PNG o WebP.');
    const image=await imageBlobToThumbnail(file);
    const record=await getLibraryBook(id);
    if(!record || isScannerBook(record))throw new Error('Questa copertina non può essere cambiata.');
    await setSharedBookCoverV145(id,image);
    await updateLibraryMetadata(id,{coverCustom:image,coverOrigin:'custom',coverStatus:'ready'});
    await refreshLibrary();
    setStatus('Copertina personale salvata · PDF originale invariato');
    return true;
  }
  async function resetLibraryCover(id) {
    const record=await getLibraryBook(id);
    if(!record?.coverOriginal)return false;
    await setSharedBookCoverV145(id,record.coverOriginal);
    await updateLibraryMetadata(id,{coverCustom:null,coverOrigin:'original',coverStatus:'ready'});
    await refreshLibrary();
    return true;
  }
  /* LAB23: heal duplicate thematic covers from LAB22 one time per library view.
     Only web-sourced copies are touched. Real scanned photos, imported covers,
     book bytes and individually chosen pictures are never rewritten.
     On successful search, replacement is persisted to the correct book ID. */
  const repairingCoversRef=useRef(false);
  useEffect(()=>{
    if(repairingCoversRef.current||activeScreen!=='library'||!libraryItems.length)return;
    const duplicates=findDuplicateWebCovers(libraryItems).filter(item=>!item.explicitSharedCoverV145);
    if(!duplicates.length)return;
    repairingCoversRef.current=true;
    (async()=>{
      for(const item of duplicates.slice(0,8)){
        try{
          const record=await getLibraryBook(item.id);
          if(!record || record.coverOrigin!=='online-thematic'
             ||record.coverImageSourceUrl!==item.coverImageSourceUrl)continue;
          // Remove only a provably duplicated online thematic custom cover.
          await updateLibraryMetadata(item.id,{
            coverCustom:null,
            coverAI:record.coverAI===record.coverCustom?null:record.coverAI,
            coverOrigin:'online-duplicate-repair',
            coverStatus:'needs-new-cover',
            coverImageSourceUrl:'',
            coverImageAssetId:'',
          });
          await refreshLibrary();
          try{await findAndApplyLibraryCover(item.id);}catch(error){
            console.warn('LAB23 replacement not available for',item.id,error?.message);
          }
        }catch(error){console.warn('LAB23 safe duplicate reconciliation skipped',error?.message);}
      }
      repairingCoversRef.current=false;
    })();
  },[libraryItems,activeScreen,activeProfileId]);
  useEffect(()=>{
    if(importing||generating||coverWorkerRef.current||!libraryItems.length)return;
    // Process only incomplete books; each attempt is stored to avoid retry storms.
    const waiting=libraryItems.filter(item=>!coverQueueRef.current.has(item.id)
      && !item.coverCustom&&!item.coverOriginal&&!item.coverAI
).slice(0,20);
    if(!waiting.length)return;
    let cancelled=false;
    const timer=setTimeout(async()=>{
      if(coverWorkerRef.current||cancelled)return;
      coverWorkerRef.current=true;
      try {
        for(const book of waiting) {
          // Continue the bounded queue even when refreshLibrary re-renders after each completed cover.
          coverQueueRef.current.add(book.id);
          try {await generateLibraryCover(book.id,{automatic:true});}
          catch(error){console.warn('LAB19 background cover skipped:',error.message);}
        }
      } finally {coverWorkerRef.current=false;}
    },500);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[libraryItems,importing,generating,activeProfileId]);

  /* LAB12: il nome del libro è un metadato. Non modifica immagini, struttura o testi. */
  async function renameLibraryBook(id, title) {
    const clean = sanitizeTitle(title);
    if (!id || !clean || libraryBusy) return false;
    if(processingBusy146&&id===libraryId){setError('Rinomina il libro in elaborazione dopo il completamento.');return false;}
    setLibraryBusy(true);
    try {
      const record = await updateLibraryMetadata(id,{fileName:clean});
      if (libraryId === id) setFileName(record.fileName);
      await refreshLibrary();
      setStatus(`Libro rinominato: ${clean}`);
      return true;
    } catch (err) { setError(err.message || 'Rinomina libro non riuscita.'); return false; }
    finally { setLibraryBusy(false); }
  }

  async function renameCurrentBook(title) {
    if (!libraryId) { setError('Salva prima il libro nella Libreria.'); return false; }
    return renameLibraryBook(libraryId,title);
  }

  async function renameScannerArchiveCollection(ids, title) {
    const clean = sanitizeTitle(title);
    if (!clean || archiveBusy) return false;
    setArchiveBusy(true);
    try {
      const ok = await renameArchivedCollection(ids,clean,{manual:true});
      if (!ok) throw new Error('Rinomina raccolta non riuscita.');
      setArchivedScans(await listArchivedScannerPages());
      if(scanPagesRef.current.some(page=>ids.includes(page.archiveId || page.id))) {
        scanTitleManualRef.current=true;
        scanSessionNameRef.current=clean;
        setScanSessionName(clean);
      }
      setStatus(`Raccolta rinominata: ${clean}`);
      return true;
    } catch (err) { setError(err.message); return false; }
    finally { setArchiveBusy(false); }
  }

  async function renameScannerArchivePhoto(id, title) {
    const clean = sanitizeTitle(title);
    if (!clean || archiveBusy) return false;
    setArchiveBusy(true);
    try {
      const ok = await renameArchivedPhoto(id,clean);
      if (!ok) throw new Error('Rinomina fotografia non riuscita.');
      setArchivedScans(await listArchivedScannerPages());
      setStatus(`Fotografia rinominata: ${clean}`);
      return true;
    } catch (err) { setError(err.message); return false; }
    finally { setArchiveBusy(false); }
  }

  async function saveCurrentScannerName(name,{manual=true}={}) {
    const clean=sanitizeTitle(name) || 'Appunti fotografati';
    const ids=scanPagesRef.current.map(p=>p.archiveId || p.id).filter(Boolean);
    const success=ids.length?await renameArchivedCollection(ids,clean,{manual}):true;
    if(!success) { setError('Nome raccolta non salvato nell’archivio.'); return false; }
    scanSessionNameRef.current=clean;
    if(manual) scanTitleManualRef.current=true;
    setScanSessionName(clean);
    return true;
  }

  function updateAccessibility(next) {
    setAccessibility(saveAccessibility(activeProfileId, next));
  }

  async function addProfile(name) {
    try {
      const profile = await saveProfile({ name });
      setProfiles(await listProfiles());
      setActiveProfileId(profile.id);
      setStatus(`Profilo ${profile.name} creato`);
    } catch (err) {
      setError(err.message || 'Non riesco a creare il profilo.');
    }
  }

  async function persistBook(nextBook, nextSource = documentData, nextName = fileName, forcedId = libraryId, originalFileOverride = undefined) {
    if (!nextBook || !nextSource) return null;
    try {
      const record = await saveLibraryBook({
        id: forcedId || createLibraryId(),
        fileName: nextName,
        sourceData: nextSource,
        studyBook: nextBook,
        dsaMode,
        profileId: activeProfileId,
        originalFile: originalFileOverride===undefined?sourceFile:originalFileOverride,
      });
      setLibraryId(record.id);
      await refreshLibrary();
      return record;
    } catch (err) {
      setError(err.message || 'Non riesco a salvare questo libro nella Libreria locale.');
      return null;
    }
  }

  async function openLibraryItem(id, { original = false, openReader = false } = {}) {
    if(openBookLock145.current)return;
    const route=readingRouteV146({busy:processingBusy146||queueDispatch146.current,activeId:libraryId,id,original,hasBook:Boolean(studyBook)});
    if(route==='processing'){setIndependent146(null);navigateTo('studio');return;}
    if(libraryBusy&&route!=='independent'){setError('Archivio in aggiornamento: riprova tra poco.');return;}
    openBookLock145.current=true;
    setOpeningBook145(libraryItems.find(b=>b.id===id)?.fileName||'Libro');
    setLibraryBusy(true);
    setError('');
    try {
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      const record = await getLibraryBook(id);
      if (!record) throw new Error('Libro non disponibile.');
      if(route==='independent'){
        if(original&&!record.originalFile)throw Error('File originale non disponibile.');
        if(!original&&!record.studyBook)throw Error('Libro elaborato non disponibile.');
        setIndependent146({record,original,openReader});
        return;
      }
      setIndependent146(null);
      if (original) {
        // LAB15: la copia originale apre direttamente la scheda Libro aperto.
        // Non si avvia alcuna elaborazione e non si crea un altro record.
        if (!record.originalFile) throw new Error('Il file originale non è disponibile su questo dispositivo.');
        setOriginalRecord(record);
        setOriginalReading(false);
        setLibraryId(record.id);
        setFileName(record.fileName);
        setDocumentData(record.sourceData || null);
        setSourceFile(record.originalFile);
        // LAB132: the Originali folder always opens the preserved original
        // even when a separate processed studyBook exists in this same record.
        setStudyBook(null);
        setLevel(record.studyBook?.level || 'studio');
        setDsaMode(record.dsaMode !== false);
        setSelectedChapter(0);
        setSourceEditor(null);
        setSummaryEditor(null);
        setStudyModeOpen(false);
        setStatus(record.studyBook ? 'Libro pronto · scegli come utilizzarlo' : 'Originale pronto · scegli come utilizzarlo');
        navigateTo('studio');
        return;
      }
      if (!record.studyBook || !record.sourceData) throw new Error('Libro elaborato non disponibile.');
      setOriginalRecord(null);
      setOriginalReading(false);
      setLibraryId(record.id);
      setFileName(record.fileName);
      setDocumentData(record.sourceData);
      setSourceFile(record.originalFile || null);
      setStudyBook(record.studyBook);
      setLevel(record.studyBook?.level || 'studio');
      setDsaMode(record.dsaMode !== false);
      setSelectedChapter(0);
      setSourceEditor(null);
      setSummaryEditor(null);
      setScannerResultReady(Boolean(record.sourceData.scanCount));
      setStatus('Libro riaperto dalla Libreria');
      navigateTo('studio');
      if (openReader) {
        setStudyEntryMode('reader');
        setStudyModeOpen(true);
      } else {
        // LAB07 • Aprendo un libro dalla Home si deve vedere l'intera pagina Libro aperto.
        setStudyModeOpen(false);
      }
    } catch (err) {
      setError(err.message || 'Impossibile aprire il libro.');
    } finally {
      openBookLock145.current=false;
      setOpeningBook145('');
      setLibraryBusy(false);
    }
  }

  async function removeLibraryItem(id, view = 'all') {
    if(simple158.active.current?.id===id||processingBusy146&&id===libraryId){setError('Il libro in elaborazione non può essere eliminato.');return false;}
    if (libraryBusy) return false;
    setLibraryBusy(true);
    try {
      if (view === 'original' || view === 'processed') await deleteLibraryVersion(id, view);
      else await deleteLibraryBook(id);
      if(view!=='original')simple158.remove(id);
      if (libraryId === id && view !== 'original') {
        setLibraryId('');
        setStudyBook(null);
        setDocumentData(null);
        setSourceFile(null);
        setFileName('');
        setStudyModeOpen(false);
      }
      if(!(await getLibraryBook(id))){await deleteReformulationsV132(id);await deleteGlobalV152(id);setGlobalReady152(old=>old?.id===id?null:old);}
      await refreshLibrary(activeProfileId);
      if (originalRecord?.id === id && view !== 'processed') { setOriginalRecord(null); setOriginalReading(false); }
      setStatus(view === 'all' ? 'Libro eliminato definitivamente dalla Libreria' : 'Versione eliminata · altre versioni conservate');
      return true;
    } catch (err) {
      setError(err.message || 'Impossibile eliminare il libro.');
      return false;
    } finally {
      setLibraryBusy(false);
    }
  }


  async function recoverSourceFromLibrary(id) {
    if (libraryBusy || processingBusy146 || queueDispatch146.current || scanProcessing) return false;
    setLibraryBusy(true); setImporting(true); setError('');
    setProgress({done:0,total:1});
    setStatus('Fonte Blindata · verifico la copia PDF originale conservata…');
    try {
      const {record,reviewPages}=await reacquireFromSavedPdf(id,{
        allowPartialPdfV143:true,
        onProgress(update) {
          if (String(update?.phase||'').startsWith('study-')) {
            const m=update.meta||{};
            setProgress({done:m.chunksDone ?? update.done ?? 0,
              total:m.chunksTotal || update.total || 1});
            setStatus('Studio da fonte verificata · '+(m.chunksDone ?? update.done ?? 0)+'/'+(m.chunksTotal || update.total || 1)+' blocchi');
          } else {
            if (Number.isFinite(update?.done) && Number.isFinite(update?.total) && update.total > 0)
              setProgress({done:update.done,total:update.total});
            setStatus(update?.phase==='source-recovery-start'
              ? 'Riesame del PDF conservato · cerco le sole pagine problematiche…'
              : importStatus(update));
          }
        },
      });
      setLibraryId(record.id); setFileName(record.fileName);
      setDocumentData(record.sourceData); setSourceFile(record.originalFile);
      setStudyBook(record.studyBook||null);
      setOriginalRecord(record.studyBook?null:record);
      setSelectedChapter(0);
      await refreshLibrary();
      setStatus(reviewPages.length
        ? 'Riesame completato · '+reviewPages.length+' pagine richiedono confronto con l’originale'
        : 'Riesame completato · PDF conservato · testo ricostruito');
      navigateTo('studio');
      return true;
    } catch (err) {
      setError(err?.message || 'Recupero interrotto: versione precedente conservata.');
      setStatus('Recupero non completato · vecchio libro e PDF originale conservati');
      return false;
    } finally { setImporting(false); setLibraryBusy(false); }
  }

  async function reprocessLibraryItem(id) {
    if(processingBusy146){const record=await getLibraryBook(id);if(record)queueBook146(record);return Boolean(record);}
    if (libraryBusy || scanProcessing) return false;
    // LAB142: Library "Rielabora" must NEVER dispatch an EPUB to the old
    // six-edition reprocessStoredBook() owner. Reuse the identical single-50
    // path as Studio and Home, with the original file and saved checkpoint.
    const currentRecord=await getLibraryBook(id).catch(()=>null);
    if(currentRecord?.sourceData?.sourceFormat==='pdf'){
      setLibraryId(id);setFileName(currentRecord.fileName);
      setDocumentData(currentRecord.sourceData);setSourceFile(currentRecord.originalFile||null);
      return Boolean(await createStudyBook(currentRecord.sourceData,currentRecord.fileName,
        {existingLibraryId:id,sourceFileForPdf:currentRecord.originalFile||null}));
    }
    if(currentRecord?.sourceData?.sourceFormat==='epub'){
      setLibraryId(id);setFileName(currentRecord.fileName);
      setDocumentData(currentRecord.sourceData);
      setSourceFile(currentRecord.originalFile||null);
      const prior=currentRecord.studyBook?.editionsV36;
      const migrated=await createStudyBook(currentRecord.sourceData,
        currentRecord.fileName,{existingLibraryId:id,
        sourceFileForEpub:currentRecord.originalFile||null,
        legacyEditionBackup:prior?.version===EXPLAINED_POLICY_V126?null:prior});
      return Boolean(migrated);
    }
    setLibraryBusy(true);
    setGenerating(true);
    setError('');
    setStatus('Rielaborazione dal testo originale · preparo il libro…');
    setProgress({done:0,total:0});
    try {
      const priorRecord = await getLibraryBook(id);
      setProgress({done:0,total:countParagraphs(priorRecord?.sourceData?.chapters || [])});
      setStatus('Riprendo la rielaborazione: verifico i checkpoint salvati…');
      const record = await reprocessStoredBook(id, {
        onProgress(done, total, phase, meta) {
          if (phase === 'fidelity') {
            setProgress({done:meta?.chaptersDone||0,total:meta?.chaptersTotal||1});
            setStatus('Verifica fedeltà · capitolo '+(meta?.chaptersDone||0)+'/'+(meta?.chaptersTotal||1));
          } else {
            setProgress({done:meta?.chunksDone ?? done,total:meta?.chunksTotal || total});
            if (phase === 'resume') setStatus('Progressi recuperati · '+done+'/'+total+' paragrafi · riprendo dai checkpoint');
            else if (phase === 'preparazione') setStatus('Preparazione completata · primo blocco in elaborazione…');
            else if (phase === 'ai' || phase === 'misto' || phase === 'locale')
              setStatus('Rielaborazione · blocchi '+(meta?.chunksDone ?? done)+'/'+(meta?.chunksTotal || total)+' · salvataggio continuo');
          }
        },
      });
      // All context is installed only after the atomic book save succeeded.
      setOriginalRecord(null);
      setOriginalReading(false);
      setLibraryId(record.id);
      setFileName(record.fileName);
      setDocumentData(record.sourceData);
      setSourceFile(record.originalFile || null);
      setStudyBook(record.studyBook);
      setDsaMode(record.dsaMode !== false);
      setLevel(record.studyBook?.level || 'studio');
      setSelectedChapter(0);
      setSourceEditor(null);
      setSummaryEditor(null);
      setStudyModeOpen(false);
      setStatus('Rielaborazione completata · originale e copertina conservati');
      await refreshLibrary(record.profileId || activeProfileId);
      navigateTo('studio');
      return true;
    } catch (err) {
      const message = err?.message || 'Rielaborazione non riuscita: libro precedente conservato.';
      setError(message);
      setStatus('Rielaborazione non completata · libro precedente conservato');
      return false;
    } finally {
      setGenerating(false);
      setLibraryBusy(false);
    }
  }

  async function processFile(file, { resumeRecord = null } = {}) {
    if (!file) return;
    // LAB47: PDF/eBook importer only. Images belong to the separate Scanner flow.
    if (/^image\//i.test(file.type||'') || /\.(?:png|jpe?g|webp|gif|bmp|tiff?)$/i.test(file.name||'')) {
      setError('Immagini escluse dall’importazione libri. Per acquisire una foto usa Scanner.');
      setStatus('Importazione solo testo · nessuna immagine caricata');
      return;
    }
    setError('');
    setStatus('Analisi del documento…');
    setFileName(file.name);
    setSourceFile(file);
    setLibraryId(resumeRecord?.id || '');
    setStudyBook(null);
    setDocumentData(null);
    setScannerResultReady(false);
    setSourceEditor(null);
    setSummaryEditor(null);
    setProgress({ done: 0, total: 0 });
    setImportAcquisition({id:resumeRecord?.id||null,done:0,total:0});
    setImporting(true);

    try {
      // LAB13: conservazione anticipata del file esatto prima di OCR/rielaborazione.
      // Un errore del parser non deve far perdere il documento originale importato.
      const originalSaved = resumeRecord || await saveLibraryBook({
        id: createLibraryId(), fileName: file.name, profileId: activeProfileId, originalFile: file,
      });
      setLibraryId(originalSaved.id);
      setImportAcquisition({id:originalSaved.id,done:0,total:0});
      setOriginalRecord(originalSaved);
      setOriginalReading(false);
      await refreshLibrary(activeProfileId);
      // LAB46: persist true page acquisition every ~5% (at most 20 writes for
      // large books) without rewriting the original or the Gemini checkpoints.
      // All updates use the existing library owner with one serialized writer.
      let acquisitionSaveTail=Promise.resolve();
      let acquisitionCheckpointDone=-1;
      let acquisitionCheckpointTotal=0;
      const parsed = await readSourceFile(file, {
        autoOcr: false, textOnly: true,
        onProgress(update) {
          setStatus(importStatus(update));
          if (Number.isFinite(update?.done) && Number.isFinite(update?.total) && update.total > 0) {
            setProgress({ done: update.done, total: update.total });
          }
          // Only physical source-page events update the source acquisition meter.
          // OCR progress and Gemini chunks must never masquerade as downloaded pages.
          const phase=String(update?.phase||'');
          if(['turbo-inventory','turbo-resume','extract','turbo-verify'].includes(phase)
              && Number.isFinite(update?.total)&&update.total>0){
            const total=Math.max(0,Math.trunc(update.total));
            const count=phase==='turbo-resume'?(update.resumed||0):(update.done||0);
            const done=Math.max(0,Math.min(total,Math.trunc(Number(count)||0)));
            setImportAcquisition(old=>({id:old.id,total,done:Math.max(
              old.total===total?old.done:0,done)}));
            const threshold=Math.max(10,Math.ceil(total/20));
            if(total!==acquisitionCheckpointTotal ||
               done>=acquisitionCheckpointDone+threshold || done===total){
              acquisitionCheckpointTotal=total;
              acquisitionCheckpointDone=done;
              acquisitionSaveTail=acquisitionSaveTail.then(async()=>{
                const saved=await getLibraryBook(originalSaved.id);
                if(!saved)return;
                const current=saved.metadata||{};
                const metadata={...current,pages:Math.max(total,Number(current.pages)||0),
                  pagesAcquired:Math.min(total,Math.max(done,Number(current.pagesAcquired)||0))};
                await updateLibraryMetadata(originalSaved.id,{metadata});
              }).catch(()=>null);
            }
          }
        },
      });
      setDocumentData(parsed);
      await acquisitionSaveTail;
      const parsedOriginal = await saveLibraryBook({
        id: originalSaved.id, fileName: file.name, profileId: activeProfileId,
        originalFile: file, sourceData: parsed,
      });
      setOriginalRecord(parsedOriginal);
      const totalPages=Number(parsed?.structure?.pageCount||parsed?.pages?.length)||0;
      setImportAcquisition({id:parsedOriginal.id,total:totalPages,done:totalPages});
      await refreshLibrary(activeProfileId);
      setSelectedChapter(0);
      const recovered = parsed.ocrApplied?.length || 0;
      const unresolved = parsed.needsOcr?.length || 0;
      const suspected = parsed.sourceShield?.reviewPages?.length || 0;
      const structuralWarnings = parsed.precisionAudit?.warningCount || 0;
      if (unresolved) setStatus(`Importazione solo testo · ${unresolved} pagine prive di testo selezionabile da verificare · nessuna immagine elaborata`);
      else if (suspected) setStatus(`Originale conservato · ${suspected} pagine da confrontare con il PDF · nessun testo cancellato`);
      else if (structuralWarnings) setStatus(`Documento analizzato · ${structuralWarnings} possibili anomalie da verificare`);
      else if (recovered) setStatus(`Documento analizzato · OCR completato su ${recovered} pagine`);
      else setStatus('Documento analizzato · struttura testuale pronta');
    } catch (err) {
      setError(err.message || 'Errore durante la lettura del documento.');
      setStatus('Errore');
    } finally {
      setImporting(false);
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if(processingBusy146||queueDispatch146.current){setError('Importazione di un nuovo file disponibile al termine del lavoro attivo.');event.target.value='';return;}
    await processFile(file);
    event.target.value = '';
  }

  function requestActiveGeminiRecovery(){
    // LAB124: the prior "Verifica richiesta Gemini" button was inert during
    // a live LAB122-123 run: this runner never registered its AbortController.
    // Cancel only this one active request and restart serially at its checkpoint.
    if(isExplainedBookV122(studyBook)){
      if(restartRequestedRef.current){
        setStatus('Ripresa già richiesta · nessuna richiesta Gemini duplicata');
        return;
      }
      const controller=geminiAbortRef.current;
      if(!controller){
        setStatus('Verifico il checkpoint locale: nessuna richiesta Gemini interrompibile in questo istante');
        return;
      }
      restartRequestedRef.current=true;
      setStatus('Interrompo la richiesta Gemini corrente · riparto dalle pagine già salvate');
      controller.abort();
      return;
    }
    if(!geminiStalled){
      setStatus('Elaborazione già attiva · attendi o apri lo stato del libro; nessun riavvio necessario');
      navigateTo('studio');
      return;
    }
    if(restartRequestedRef.current)return;
    const controller=geminiAbortRef.current;
    if(!controller){
      setStatus('Preparazione ancora in corso · la ripresa diventa disponibile appena parte Gemini');
      return;
    }
    restartRequestedRef.current=true;
    setResumeBusy(true);
    setStatus('Ripresa richiesta · interrompo la singola richiesta e recupero i checkpoint…');
    controller.abort();
  }

  // The same runner owns fresh generation and resumed generation, serially.
  // Aborted requests cannot execute a second concurrent checkpoint writer.
  async function runGeminiWithSafeRestart(book,onProgress){
    // Existing LAB36/LAB37 checkpoints remain available for re-verification;
    // the new pedagogical pillar is mandatory for every new or resumed run.
    const progressiveBook={...book,studyPillarV38:STUDY_PILLAR_VERSION};
    for(;;){
      restartRequestedRef.current=false;
      const controller=new AbortController();
      geminiAbortRef.current=controller;
      geminiLastActivityRef.current=Date.now();
      setGeminiStalled(false);
      setWorkPhase('gemini');
      let snapshot;
      try{
        snapshot=await generateGeminiEditionsV36(progressiveBook,{
          maxConcurrency:1,signal:controller.signal,onProgress,
          onActivity:()=>{
            geminiLastActivityRef.current=Date.now();
            setGeminiStalled(false);
          },
        });
      }finally{
        if(geminiAbortRef.current===controller)geminiAbortRef.current=null;
      }
      const restart=restartRequestedRef.current && snapshot?.status==='interrupted';
      setResumeBusy(false);
      setGeminiStalled(false);
      if(!restart){
        restartRequestedRef.current=false;
        return snapshot;
      }
      setStatus('Checkpoint recuperati · riprendo soltanto le parti ancora mancanti…');
    }
  }

  // LAB124: one serial owner, one AbortController for both NEW and RESUMED
  // explained books. The manual recovery control cancels an in-flight request
  // and the same runner retries from the last persisted verified pages.
  async function runExplainedWithSafeRestart(book,{
    retryReviewed=false,onProgress=async()=>{},onActivity=()=>{}
  }={}){
    let working=book,restarts=0;
    for(;;){
      restartRequestedRef.current=false;
      const controller=new AbortController();
      geminiAbortRef.current=controller;if(deepStop159.current)controller.abort();
      geminiLastActivityRef.current=Date.now();
      setGeminiStalled(false);
      let snapshot;
      try{
        snapshot=await (working?.editionsV36?.version===EXPLAINED_POLICY_V126
          ?generateExplainedBookV126:generateExplainedBookV122)(working,{
          retryReviewed,signal:controller.signal,onProgress,
          fastLengthV139:working?.editionsV36?.version===EXPLAINED_POLICY_V126,
          glossaryPrecisionV140:true,
          tailReliableV141:true,
          adaptiveV144:true,
          onActivity:info=>{
            geminiLastActivityRef.current=Date.now();
            setGeminiStalled(false);
            const start=info?.pageStart||'?';
            const end=info?.pageEnd||start;
            setStatus(info?.phase==='explained-page-repair'
              ?'Gemini · correzione automatica ciclo '+info.correctionCycle+
                '/'+info.correctionMax+' · pagin'+(start===end?'a ':'e ')+
                start+(start===end?'':'–'+end)
              :info?.stage==='comprehend'
              ?'Gemini · comprensione del libro, pagine '+start+
                (start===end?'':'–'+end)
              :'Gemini · riscrittura pagin'+(start===end?'a ':'e ')+
                start+(start===end?'':'–'+end)+' · salvataggio progressivo');
            onActivity(info);
          }
        });
      }finally{
        if(geminiAbortRef.current===controller)geminiAbortRef.current=null;
      }
      working={...working,editionsV36:snapshot};
      if(!deepStop159.current&&restartRequestedRef.current&&snapshot?.status==='interrupted'&&restarts<2){
        restarts++;
        setStatus('Richiesta interrotta · riparto dal checkpoint senza duplicare il libro');
        continue;
      }
      restartRequestedRef.current=false;
      return snapshot;
    }
  }

  async function finishDeepStop159(){
    const stop=deepStop159.current;if(!stop)return;
    try{
      const id=deepRun159.current?.id||stop.id;
      if(id){setPausedDeep159(id,true);if(stop.mode==='discard'&&(!deepRun159.current||deepRun159.current.wrote)){
        const baseline=await loadResumeState(deepBaselineKey159(id));
        await restoreDeepEdition159(id,baseline?.book||null);
        await deleteResumeState(deepBaselineKey159(id));
        simple158.suppress(id);
        if(libraryId===id||deepRun159.current?.id===id){setStudyBook(baseline?.book||null);setProgress({done:0,total:0});}
        setResumeCandidate(old=>old?.id===id?null:old);
      }}
      setStatus(stop.mode==='discard'?'Elaborazione al 50% eliminata · altre versioni conservate':'Elaborazione al 50% sospesa · checkpoint conservati');
      setStopRevision159(n=>n+1);await refreshLibrary();stop.resolve?.();
    }catch(e){stop.reject?.(e);setError(e.message);}
    finally{deepStop159.current=null;}
  }
  async function stopDeep159(mode){
    if(deepStop159.current)throw Error('Interruzione già in corso.');
    const id=deepRun159.current?.id||(currentIncomplete?libraryId:resumeCandidate?.id);
    if(!id)throw Error('Identità del libro non disponibile.');
    setPausedDeep159(id,true);setQueue146(q=>q.filter(x=>x.id!==id));setStopRevision159(n=>n+1);restartRequestedRef.current=false;
    const promise=new Promise((resolve,reject)=>{deepStop159.current={id,mode,resolve,reject};});
    geminiAbortRef.current?.abort();
    if(!deepRun159.current)await finishDeepStop159();
    return promise;
  }
  async function createStudyBook(sourceData, sourceName, { fromScanner = false,
    existingLibraryId=null,sourceFileForEpub=null,sourceFileForPdf=null,legacyEditionBackup=null,forceNewDeep152=false } = {}) {
    if (!sourceData || generating || simple158.active.current) return null;
    let generatedDraft = null;
    const startId=existingLibraryId||libraryId;
    deepRun159.current={id:startId,wrote:false};
    if(startId)setPausedDeep159(startId,false);
    setGenerating(true);
    setWorkPhase('preparing');
    setGeminiStalled(false);
    setDsaMode(true);
    setError('');
    setProgress({ done: 0, total: countParagraphs(sourceData.chapters) });
    setStatus(fromScanner ? 'MotorLab Runtime · scansione completa · preparo il libro…' : 'MotorLab Runtime · preparo il libro di studio…');

    try {
      if(startId){const prior=await getLibraryBook(startId);if(prior?.studyBook?.editionsV36?.complete&&!await saveResumeState(deepBaselineKey159(startId),{book:prior.studyBook}))throw Error('Backup precedente non salvato.');}
      if(deepStop159.current)return null;
      if(sourceData.sourceFormat==='epub'){
        // LAB142: EPUB is reflowable: create source-verified LOGICAL pages
        // locally before starting study. Reuse old imported EPUB chapters
        // without asking Gemini to parse, and never silently enter six editions.
        const originalEpub=sourceFileForEpub||sourceFile;
        try{
          sourceData=await ensureEpubLogicalPagesV142(sourceData,{
            originalFile:originalEpub});
        }catch(error){
          // Some pre-LAB142 EPUBs were restructured by the obsolete chapter
          // detector. If the ORIGINAL EPUB is preserved, parse it locally
          // once instead of guessing chapter/page offsets or losing work.
          if(!originalEpub?.arrayBuffer)throw error;
          setStatus('Recupero l’indice EPUB dal file originale conservato · niente Gemini');
          sourceData=await readSourceFile(originalEpub,{autoOcr:false,textOnly:true});
        }
        const canonical=sourceData.canonicalBookMap;
        if(!canonical?.exactTextCoverage||
           !canonical.pages?.length||
           canonical.pages.length!==canonical.pageCount)
          throw Error('EPUB non paginato: nessuna delle sei versioni precedenti verrà avviata.');
        setDocumentData(sourceData);
        setProgress({done:canonical.pageCount,total:canonical.pageCount});
        setStatus('EPUB acquisito · '+canonical.pageCount+
          ' pagine LOGICHE verificate · un unico testo di studio al 50%');
      }
      if(sourceData.sourceFormat==='pdf'){
        sourceData=preparePdfStudySourceV143(sourceData);
        setDocumentData(sourceData);
        const availability=sourceData.sourceAvailabilityV143;
        setStatus('PDF acquisito · '+availability.readablePages+' pagine leggibili · '+
          availability.reservedSourcePages.length+' da riesaminare · unica versione al 50%');
      }
      // LAB36: prepare the source map locally; the SIX editions below are the only
      // Gemini requests. Avoid paying a second quota/time cost for throwaway summaries.
      // EPUB pages already have trusted text and chapter anchors. Do not
      // re-run the old six-edition paragraph preparation before the new
      // single-pass 50% Gemini engine. Other source formats remain untouched.
      const generated = sourceData.sourceFormat==='epub'?
        buildEpubStudyShellV142(sourceData):sourceData.sourceFormat==='pdf'?
        buildPdfStudyShellV143(sourceData):await buildStudyBook(sourceData, {
        level,
        preferAi: false,
        onProgress(done, total, phase, meta) {
          if (phase === 'fidelity') {
            setProgress({done:meta?.chaptersDone||0,total:meta?.chaptersTotal||1});
            setStatus(`Controllo fedeltà · capitolo ${meta?.chaptersDone||0}/${meta?.chaptersTotal||1}`);
          } else {
            setProgress({done:meta?.chunksDone ?? done,total:meta?.chunksTotal || total});
            if (phase === 'resume') setStatus(`Ripresa dal checkpoint · ${meta?.chunksDone ?? done}/${meta?.chunksTotal || total} blocchi`);
            else if (phase === 'preparazione') setStatus('Preparazione completata · attendo il primo blocco di studio…');
            else if (phase === 'ai' || phase === 'misto' || phase === 'locale')
              setStatus(`Studio · ${meta?.chunksDone ?? done}/${meta?.chunksTotal || total} blocchi · salvataggio continuo`);
          }
        },
      });
      const sourceIntegrity = auditBookSourceCoverage(sourceData, generated);
      const oldEpubRecord=sourceData.sourceFormat==='epub'&&
        (existingLibraryId||libraryId)?
        await getLibraryBook(existingLibraryId||libraryId).catch(()=>null):null;
      // Never archive a six-level edition from a DIFFERENT book. A stale
      // React libraryId after importing another EPUB is not enough proof.
      const historicalSix=legacyEditionBackup||(
        oldEpubRecord?.sourceData?.sourceFormat==='epub'&&
        oldEpubRecord.sourceData.fullText===sourceData.fullText?
          oldEpubRecord?.studyBook?.editionsV36:null);
      let result = { ...generated,
        ...(historicalSix&&historicalSix.version!==EXPLAINED_POLICY_V126?
          {legacySixBackupV142:historicalSix}:{}),
        studyPillarV38:STUDY_PILLAR_VERSION,
        canonicalBookMap: sourceData?.canonicalBookMap || generated.canonicalBookMap || null,
        quality: { ...(generated.quality || {}), sourceIntegrity } };
      // LAB142: no legacy fallback is permitted for EPUB books. A failed
      // canonical map stops safely; never fabricate 0/0 or six editions.
      if(sourceData.sourceFormat==='epub'&&
         (!result.canonicalBookMap?.pages?.length||
          result.canonicalBookMap.paginationOwner!==
            'lab142-epub-immutable-logical-pages-v1'))
        throw Error('Pagine logiche EPUB mancanti: originale e checkpoint conservati.');
      // LAB122 NEW BOOKS: exactly one explained edition per original page.
      if(result.canonicalBookMap?.pages?.length){
        // LAB138: an exact duplicate PDF may already have a 9/44, 24/44, or
        // richer unfinished checkpoint. Reuse it BEFORE the new-book 0/N
        // snapshot can overwrite progress. Never match by title alone.
        const pageCount=result.canonicalBookMap.pageCount;
        const priorMatch=forceNewDeep152?null:await findBestExplainedCheckpointV138({
          sourceFingerprint:result.canonicalBookMap.originalFingerprint,
          // Include the CURRENT Library ID too. Opening the ORIGINAL tab
          // of an already processed book sets studyBook=null in the UI, but
          // the verified edition still exists under this exact record ID.
          pageCount,fileName:sourceName,profileId:activeProfileId,
          sourceMapMatch:sourceData.sourceFormat==='pdf'?(map=>samePdfPageMapV143(map,result.canonicalBookMap)):null
        }).catch(()=>null);
        const priorEdition=priorMatch?.edition||null;
        const initialSnapshot=priorEdition||{
          version:EXPLAINED_POLICY_V126,
          sourceFingerprint:result.canonicalBookMap.originalFingerprint,
          pages:[],originalPages:result.canonicalBookMap.pageCount,
          complete:false,status:'partial',phase:'draft',
          onePassV135:true,
          localReadV135:{pages:sourceData.sourceAvailabilityV143?.readablePages??result.canonicalBookMap.pageCount,
            total:result.canonicalBookMap.pageCount,method:sourceData.sourceAvailabilityV143?.reservedSourcePages.length?'partial-local-source':'verified-local-source',
            semanticCertified:false},
          verifiedChunkVariants:0,totalChunkVariants:result.canonicalBookMap.pageCount,
          verifiedChunks:0,draftUnitsSaved:0,checkpointPersistent:true,
          semanticCertified:false,diagnostics:{requestsSent:0,mode:'lab135-one-gemini-pass'}
        };
        let explained={...result,editionsV36:initialSnapshot,engine:'misto'};
        generatedDraft=explained;
        setStudyBook(explained);setWorkPhase('gemini');
        setProgress({done:0,total:initialSnapshot.totalChunkVariants});
        setStatus(priorEdition
          ?'Libro identico già elaborato · recuperate '+(priorMatch.verifiedPages||0)+
           ' pagine conformi e '+(priorMatch.draftedPages||0)+' bozze; nessuna ricompressione da zero'
          :'Lettura originale completata localmente · avvio riscrittura al 50% con una sola chiamata Gemini per blocco');
        navigateTo('studio');
        if(deepStop159.current)return null;
        deepRun159.current.wrote=true;
        const firstSaved=await persistBook(explained,sourceData,sourceName,existingLibraryId||libraryId,
          sourceData.sourceFormat==='pdf'?sourceFileForPdf||undefined:sourceData.sourceFormat==='epub'?sourceFileForEpub||sourceFile:undefined);
        if(!firstSaved){
          setStatus('Originale conservato · impossibile salvare il checkpoint iniziale');
          return explained;
        }
        const savedId=firstSaved.id;deepRun159.current.id=savedId;
        if(deepStop159.current)return explained;
        simple158.register(savedId,activeProfileId);
        // A user who reimports a book during an active provider cooldown must
        // not cause an immediate new Gemini request. Keep the checkpoint and
        // let LAB45/LAB137 single foreground scheduler resume at retryAt.
        const nextAllowedAt=Date.parse(String(initialSnapshot.quota?.retryAt||''));
        if(initialSnapshot.complete===true||
           (Number.isFinite(nextAllowedAt)&&nextAllowedAt>Date.now())){
          setStatus(initialSnapshot.complete
           ?'Libro precedente identico già completo · nessuna nuova richiesta Gemini'
           :'Progressi precedenti conservati · attesa Gemini fino alle '+
             new Date(nextAllowedAt).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})+
             ' · ripresa automatica nel rispetto del servizio');
          return explained;
        }
        const finalSnapshot=await runExplainedWithSafeRestart(explained,{
          onProgress:async (snapshot,meta)=>{
            if(meta?.persist===false)return; // Avoid cloning/rendering 2,000 pages on each network tick.
            explained={...result,editionsV36:snapshot,
              engine:snapshot.complete?'ai':'misto'};
            generatedDraft=explained;
            setStudyBook(explained);
            setProgress({done:snapshot.phase==='comprehension'
              ?snapshot.comprehensionV126?.verifiedPages||0:snapshot.verifiedChunkVariants||0,
              total:snapshot.totalChunkVariants||1});
            setStatus(snapshot.phase==='comprehension'
              ?'Comprensione di tutto il libro · '+
                (snapshot.comprehensionV126?.verifiedPages||0)+'/'+
                (snapshot.comprehensionV126?.totalPages||0)+' pagine comprese · nessuna compressione avviata'
              :'Libro spiegato · '+(snapshot.verifiedChunkVariants||0)+'/'+
                (snapshot.totalChunkVariants||0)+' pagine conformi per lunghezza · significato non certificato');
            await saveExplainedCheckpoint(savedId,explained);
          }
        });
        explained={...result,editionsV36:finalSnapshot,
          engine:finalSnapshot.complete?'ai':'misto'};
        generatedDraft=explained;
        setStudyBook(explained);
        setProgress({done:finalSnapshot.verifiedChunkVariants||0,
          total:finalSnapshot.totalChunkVariants||1});
        await persistBook(explained,sourceData,sourceName,savedId,
          sourceData.sourceFormat==='pdf'?sourceFileForPdf||undefined:sourceData.sourceFormat==='epub'?sourceFileForEpub||sourceFile:undefined);
        if(finalSnapshot.complete&&!deepStop159.current)await deleteResumeState(deepBaselineKey159(savedId));
        setStatus(finalSnapshot.complete
          ?finalSnapshot.completeWithReservations?
            'Libro spiegato esportabile con '+finalSnapshot.reservedPagesV127.length+
              ' pagine accettate con riserva · rapporto nel PDF':
            finalSnapshot.lengthOnlyV139?
              'Libro al 50% completato · lunghezza verificata, significato non certificato':
              'Libro spiegato completo · pagine e glossario pronti per il PDF'
          :explainedProgressMessageV122(finalSnapshot));
        navigateTo('studio');
        return explained;
      }

      // LAB38 hotfix: local preprocessing is NOT Gemini progress. Only here
      // does the Gemini counter begin, and the book becomes openable.
      if(deepStop159.current)return generatedDraft;
      setWorkPhase('gemini');
      setProgress({done:0,total:0});
      // LAB36: show only verified generated pages as a progressive preview.
      // Persist individual chunks in the existing MotorLab runtime IndexedDB store.
      const initialDraft={...result,editionsV36:{status:'partial',complete:false,rows:[]}};
      generatedDraft=initialDraft;
      setStudyBook(initialDraft);
      navigateTo('studio');
      // Persist a single Library identity before the first Gemini request.
      const firstSave=await persistBook(initialDraft,sourceData,sourceName,libraryId);
      if(!firstSave){
        setStatus('Preparazione completa ma salvataggio locale non riuscito · libro originale conservato');
        return initialDraft;
      }
      const lab36BookId=firstSave.id;
      let savedVerified = 0,savedDrafts = 0;
      // LAB61: a successful but not-yet-verified correction is real progress.
      // Persist its attempt map and updated drafts, not only approved counts.
      let savedRepairMarker='{}';
      let checkpointTail = Promise.resolve();
      const editions = await runGeminiWithSafeRestart(result,(snapshot)=>{
          generatedDraft={...result,editionsV36:snapshot,
            engine:snapshot.complete?'ai':(snapshot.verifiedChunks>0?'misto':result.engine)};
          setStudyBook(generatedDraft);
          setProgress({done:snapshot.verifiedChunkVariants||0,total:snapshot.totalChunkVariants||1});
          setStatus(snapshot.phase==='draft'
            ?'Compressione delle sei versioni · bozze salvate man mano, controllo qualità successivo'
            :snapshot.phase==='quality'
              ?'Controllo qualità locale · nessuna correzione automatica'
              :'Controllo qualità delle sei versioni');
          // Save progress occasionally, never let concurrent IndexedDB writers race.
          const repairMarker=JSON.stringify(snapshot.repairAttemptsV57||{});
          if(lab36BookId && (
              (snapshot.draftUnitsSaved||0)>savedDrafts ||
              (snapshot.verifiedChunkVariants||0)>savedVerified ||
              repairMarker!==savedRepairMarker
            )){
            savedVerified=snapshot.verifiedChunkVariants||0;
            savedDrafts=snapshot.draftUnitsSaved||0;
            savedRepairMarker=repairMarker;
            const copy=generatedDraft;
            checkpointTail=checkpointTail.then(()=>saveLibraryBook({
              id:lab36BookId,fileName:sourceName,sourceData,studyBook:copy,
              dsaMode:true,profileId:activeProfileId,originalFile:sourceFile,
            })).catch(()=>null);
          }
      });
      await checkpointTail;
      result={...result,editionsV36:editions,
        engine:editions.complete?'ai':(editions.verifiedChunks>0?'misto':result.engine)};
      generatedDraft=result;
      setStudyBook(result);
      // LAB12: il titolo finale considera l'intero documento elaborato; non sostituisce mai il nome manuale.
      const suggestedFinal = fromScanner && !scanTitleManualRef.current
        ? suggestDocumentTitle(sourceData.pages || [], result.chapters || []) : null;
      const nameToSave = suggestedFinal?.title
        ? `${sanitizeTitle(suggestedFinal.title)}.pdf` : sourceName;
      setFileName(nameToSave);
      const saved = await persistBook(result, sourceData, nameToSave, lab36BookId);
      if (saved && result.editionsV36?.complete && (generated.resumeSignature || generated.quality?.resumeSignature))
        await markResumeStatePublished(generated.resumeSignature || generated.quality?.resumeSignature);
      setScannerResultReady(fromScanner);
      if (fromScanner && saved) {
        scanPersistTimersRef.current.forEach((timer) => clearTimeout(timer));
        scanPersistTimersRef.current.clear();
        // Foto salvate indipendentemente dal libro: non svuotare la raccolta se l'archivio fallisce.
        const archived = await archiveScannerSessionPages(scanPagesRef.current, scanSessionName);
        if (archived) {
          scanPersistTimersRef.current.forEach((timer) => clearTimeout(timer));
          scanPersistTimersRef.current.clear();
          scanPagesRef.current.forEach((page) => page.previewUrl && URL.revokeObjectURL(page.previewUrl));
          setScanPagesNow([]);
          await clearScannerSessionStore();
          // Nuovo libro = nuova raccolta. Il titolo automatico non eredita il nome precedente.
          scanSessionNameRef.current='Appunti fotografati';
          scanTitleManualRef.current=false;
          scanAutoTitleConfidenceRef.current=0;
          setScanSessionName('Appunti fotografati');
        } else setError('Libro creato, ma il salvataggio delle foto non è confermato: raccolta scanner conservata.');
        setArchivedScans(await listArchivedScannerPages());
        await refreshScannerStorage();
      }
      const engineLabel = result.engine === 'ai' ? 'AI' : result.engine === 'misto' ? 'AI + sicurezza locale' : 'modalità locale';
      const runtime = result.quality?.motorLabRuntime;
      const speedLabel = runtime ? ` · MotorLab Runtime · ${runtime.maxConcurrencyUsed || 1} corridori${runtime.cachedChunks ? ` · ${runtime.cachedChunks} blocchi riusati` : ''}` : '';
      const completionInfo=progressDiagnostic(result.editionsV36);
      setStatus(!result.editionsV36?.complete
        ? completionInfo.description+' · '+completionInfo.base+' · originale conservato'
        : sourceIntegrity.passed
        ? `Sei edizioni generate · controllo qualità locale completato${speedLabel}${saved ? ' · salvate in Libreria' : ''}`
        : `Libro da verificare · ${sourceIntegrity.issueCount} possibili anomalie di completezza · originale conservato`);
      navigateTo('studio');
      return result;
    } catch (err) {
      setError(err.message || 'Errore durante la creazione del libro di studio.');
      if(generatedDraft){
        setStudyBook(generatedDraft);
        await persistBook(generatedDraft,sourceData,sourceName,libraryId);
        setStatus('Anteprima parziale salvata · le edizioni non verificate rimangono bloccate');
        navigateTo('studio');
        return generatedDraft;
      }
      setStatus('Errore');
      return null;
    } finally {
      await finishDeepStop159();deepRun159.current=null;
      setGenerating(false);
      setWorkPhase('idle');
      setGeminiStalled(false);
    }
  }

  const pendingGlobalKey154='studybook-global-auto-v154:'+activeProfileId;
  async function clearGlobalPending154(){
    globalPendingRef154.current=null;
    await deleteResumeState(pendingGlobalKey154);
  }
  async function saveGlobalPending154(job,pause,count,deep){
    const pending={id:job.id,profileId:activeProfileId,repeat:job.repeat,count,deep,pause};
    globalPendingRef154.current=pending;
    return saveResumeState(pendingGlobalKey154,pending);
  }
  async function finishGlobalStop159(job,count,deep){
    const stop=globalStop159.current;if(!stop)return false;
    try{
      if(stop.mode==='discard'){const run=globalRun159.current;await discardGlobalDraft159(job.id,run?.hasPrior159?run.prior159:undefined);await clearGlobalPending154();setGlobalJob152(null);setStatus('Elaborazione sintesi eliminata · altre versioni conservate');}
      else{const pending={id:job.id,profileId:activeProfileId,repeat:job.repeat,count,deep,pause:null,manual159:true};if(!await saveResumeState(pendingGlobalKey154,pending))throw Error('Checkpoint di sospensione non salvato.');globalPendingRef154.current=pending;setGlobalJob152({...job,busy:false,error:'Elaborazione sospesa volontariamente. Riprendi quando desideri.',pause:null,stage154:count===null?'analysis':'write',count154:count,deep153:deep,state:await readGlobalDraftV152(job.id)||job.state});}
      stop.resolve?.();
    }catch(e){stop.reject?.(e);setError(e.message);}finally{globalStop159.current=null;}
    return true;
  }
  async function stopGlobal159(mode){
    if(!globalJob152||globalStop159.current)throw Error('Sintesi non disponibile per l’interruzione.');
    setPausedDeep159('global162:'+globalJob152.id,true);
    const p=new Promise((resolve,reject)=>{globalStop159.current={mode,resolve,reject};});
    if(globalRun159.current)globalRun159.current.abort();
    else await finishGlobalStop159(globalJob152,globalJob152.stage154==='analysis'?null:globalJob152.count154??null,globalJob152.deep153??!globalJob152.repeat);
    return p;
  }
  async function globalFailure154(job,e,count=null,deep=!job.repeat){
    if(await finishGlobalStop159(job,count,deep))return;
    const pause=e?.pause||null;
    let error=e?.message||'Elaborazione interrotta.';
    if(pause?.automatic&&pause.retryAt){
      if(!await saveGlobalPending154(job,pause,count,deep))error+=' Ripresa dopo chiusura non disponibile: memoria locale non accessibile.';
    }else await clearGlobalPending154();
    setGlobalJob152({...job,busy:false,error,pause,stage154:count===null?'analysis':'write',count154:count,deep153:deep,state:await readGlobalDraftV152(job.id)||job.state});
  }
  async function prepareSequence152(source=documentData,title=fileName,id=libraryId,original=sourceFile,repeat=false){
    if(simple158.active.current||globalLock152.current||generating||importing||resumeBusy||resumeExecutionRef.current||queueDispatch146.current||!source||!id)return;
    setPausedDeep159('global162:'+id,false);
    globalLock152.current=true;
    const job={source,title,id,original,repeat,busy:true,progress:'Analisi dell’intero libro…',stage154:'analysis'};
    setGlobalJob152(job);
    const controller=new AbortController();globalRun159.current=controller;
    try{
      controller.prior159=await readGlobalV152(id);controller.hasPrior159=true;
      if(controller.signal.aborted)throw Error('Elaborazione sospesa.');
      const state=await prepareGlobalV152(id,source,title,{signal:controller.signal,onProgress:progress=>setGlobalJob152(old=>({...old,progress}))});
      if(await finishGlobalStop159(job,null,!repeat))return;
      await clearGlobalPending154();
      setGlobalJob152({...job,state,busy:false});
    }catch(e){await globalFailure154(job,e);}
    finally{globalRun159.current=null;globalLock152.current=false;}
  }
  async function confirmSequence152(count,deep=true){
    let job=globalJob152;
    if(!job||globalStop159.current||simple158.active.current||globalLock152.current||generating||importing||resumeBusy||resumeExecutionRef.current||queueDispatch146.current)return;
    setPausedDeep159('global162:'+job.id,false);
    if(count===0){
      globalLock152.current=true;
      try{await clearGlobalPending154();setGlobalJob152(null);await createStudyBook(job.source,job.title,{existingLibraryId:job.id,sourceFileForPdf:job.original,sourceFileForEpub:job.original});}
      finally{globalLock152.current=false;}return;
    }
    if(count===null){
      // The saved stage distinguishes analysis from an explicitly selected writing job.
      if(job.stage154==='analysis'){await prepareSequence152(job.source,job.title,job.id,job.original,job.repeat);return;}
      const draft=await readGlobalDraftV152(job.id);
      if(globalLock152.current)return;
      if(draft?.plan&&draft.selected&&!draft.complete){count=job.count154??draft.selected;job={...job,state:draft};deep=job.deep153??deep;}
      else if(job.count154&&job.state?.plan){count=job.count154;deep=job.deep153??deep;}
      else{await prepareSequence152(job.source,job.title,job.id,job.original,job.repeat);return;}
    }
    if(globalLock152.current)return;
    globalLock152.current=true;job={...job,deep153:deep,count154:count,stage154:'write',pause:null};setGlobalJob152({...job,busy:true,error:'',progress:'Creazione sintesi…'});
    const controller=new AbortController();globalRun159.current=controller;
    try{
      controller.prior159=await readGlobalV152(job.id);controller.hasPrior159=true;
      if(controller.signal.aborted)throw Error('Elaborazione sospesa.');
      const state=await writeGlobalV152(job.id,job.state,count,{signal:controller.signal,repeat:job.repeat,onProgress:progress=>setGlobalJob152(old=>({...old,progress}))});
      if(await finishGlobalStop159(job,count,deep))return;
      globalRun159.current=null;
      await clearGlobalPending154();
      setGlobalReady152({id:job.id,state});setGlobalReading152({id:job.id,state});setGlobalJob152(null);
      if(deep)await createStudyBook(job.source,job.title,{existingLibraryId:job.id,sourceFileForPdf:job.original,sourceFileForEpub:job.original});
      else{setLibraryInitialView('global');navigateTo('library');}
    }catch(e){await globalFailure154(job,e,count,deep);}
    finally{globalRun159.current=null;globalLock152.current=false;}
  }
  async function cancelGlobal154(){
    if(globalLock152.current)return;
    globalLock152.current=true;
    try{await clearGlobalPending154();setGlobalJob152(null);}
    finally{globalLock152.current=false;}
  }
  // Persist only the intent and deadline, never duplicate the original book.
  // Restore when the application is opened again; Android may suspend JS in background.
  useEffect(()=>{
    if(globalRestoreRef154.current===activeProfileId||globalJob152||generating||importing||resumeBusy||libraryBusy||globalLock152.current||resumeExecutionRef.current||queueDispatch146.current)return;
    globalRestoreRef154.current=activeProfileId;
    let live=true;globalLock152.current=true;
    (async()=>{
      const pending=await loadResumeState(pendingGlobalKey154);
      if(!live||!pending||pending.profileId!==activeProfileId)return;
      const record=await getLibraryBook(pending.id);
      if(!live)return;
      if(!record?.sourceData||record.profileId!==activeProfileId){await clearGlobalPending154();return;}
      const state=await readGlobalDraftV152(pending.id);
      if(!live)return;
      globalPendingRef154.current=pending;
      const manual162=pending.manual159||pausedDeep159('global162:'+pending.id);
       const pause=manual162?null:await readGeminiPause({globalSynthesis:true})||normalizeGlobalPauseV155(pending.pause);
      if(!live)return;
      setGlobalJob152({id:pending.id,source:record.sourceData,title:record.fileName,original:record.originalFile,repeat:pending.repeat,busy:false,state,pause,error:manual162?'Elaborazione sospesa volontariamente. Riprendi quando desideri.':globalPauseErrorV154(pause).message,stage154:pending.count===null?'analysis':'write',count154:pending.count,deep153:pending.deep});
    })().catch(()=>{}).finally(()=>{globalLock152.current=false;});
    return()=>{live=false;};
  },[activeProfileId,generating,importing,resumeBusy,libraryBusy,globalJob152?.id]);
  useEffect(()=>{
    const job=globalJob152;
    if(!job||job.busy||!job.pause?.automatic||!job.pause.retryAt)return;
    const wake=scheduleGlobalWakeV154(job.pause,{
      visible:()=>typeof document==='undefined'||document.visibilityState!=='hidden',
      busy:()=>globalLock152.current||generating||importing||libraryBusy||resumeBusy||resumeExecutionRef.current||queueDispatch146.current||openBookLock145.current,
      resume:()=>{if(!globalStop159.current&&!pausedDeep159('global162:'+job.id)&&!globalPendingRef154.current?.manual159)void confirmSequence152(null,job.deep153??!job.repeat);}
    });
    wake.start();
    document.addEventListener('visibilitychange',wake.wake);
    document.addEventListener('resume',wake.wake);
    window.addEventListener('focus',wake.wake);
    window.addEventListener('online',wake.wake);
    window.addEventListener('pageshow',wake.wake);
    return()=>{wake.stop();document.removeEventListener('visibilitychange',wake.wake);document.removeEventListener('resume',wake.wake);window.removeEventListener('focus',wake.wake);window.removeEventListener('online',wake.wake);window.removeEventListener('pageshow',wake.wake);};
  },[globalJob152?.id,globalJob152?.busy,globalJob152?.pause?.retryAt,globalJob152?.error,generating,importing,libraryBusy,resumeBusy]);

  async function chooseSavedVersion152(id,mode){
    if(globalLock152.current||processingBusy146||libraryBusy||queueDispatch146.current){setError('Termina o riprendi il lavoro attivo prima di rigenerare.');return;}
    const record=await getLibraryBook(id);
    if(!record?.sourceData){setError('Testo originale non disponibile.');return;}
    if(mode==='global'){await prepareSequence152(record.sourceData,record.fileName,id,record.originalFile,true);return;}
    if(mode==='deep'){
      if(!window.confirm('Rigenerare soltanto il riassunto al 50%? La sintesi generale non verrà modificata.'))return;
      setLibraryId(id);setFileName(record.fileName);setDocumentData(record.sourceData);setSourceFile(record.originalFile||null);
      await createStudyBook(record.sourceData,record.fileName,{existingLibraryId:id,sourceFileForPdf:record.originalFile,sourceFileForEpub:record.originalFile,forceNewDeep152:true});
    }
  }

  async function generateBook() {
    if(queueDispatch146.current&&!generating)return;
    // Never preprocess the same incomplete book again on a second Home tap.
    if(generating){
      if(studyBook)navigateTo('studio');
      else setStatus('La preparazione del documento è ancora in corso');
      return;
    }
    if(homeAction==='resume'){
      await resumeFromHome();
      return;
    }
    if(homeAction==='open'){
      navigateTo('studio');
      return;
    }
    await prepareSequence152(documentData,fileName);
  }

  // Direct resume, also after Android process death: always reload the stored
  // original and the sparse verified-unit checkpoints, never reimport the PDF.
  // LAB67: explicit improvement of deficient completed editions. This is
  // PHASE TWO, never a correction cycle in the nonblocking quality phase.
  async function improveReductionV67(){
    if(generating||resumeExecutionRef.current||!canRebalanceBookV67(studyBook)){
      setStatus('Miglioramento non disponibile: verificare il libro salvato.');
      return;
    }
    resumeExecutionRef.current=true;
    setGenerating(true);setWorkPhase('gemini');setGeminiStalled(false);setError('');
    const book=studyBook;
    const abort=new AbortController();
    geminiAbortRef.current=abort;
    try{
      setStatus('Gemini riformula con parole più semplici, proteggendo formule e leggi. Le versioni attuali restano salvate.');
      const result=await rebalanceSavedStudyBookV67(book,{
        signal:abort.signal,
        onActivity:info=>{
          geminiLastActivityRef.current=Date.now();
          if(info.phase==='recalibrate')
            setStatus('Ricalibrazione '+(info.level==='summary'?'Riassunto':info.level+'%')+
              ' · pagine '+info.pageStart+'-'+info.pageEnd+
              ' · testo più comprensibile e riduzione misurata');
        },
        onProgress:async checkpoint=>{
          const saved={...book,editionsV36:checkpoint};
          // Never advance the local checkpoint without durable persistence.
          if(libraryId){
            const stored=await persistBook(saved,documentData,fileName,libraryId);
            if(!stored)throw new Error('Checkpoint non salvato: conservate le versioni precedenti.');
          }
          setStudyBook(saved);
        }
      });
      const improved={...book,editionsV36:result};
      if(libraryId){
        const stored=await persistBook(improved,documentData,fileName,libraryId);
        if(!stored)throw new Error('Ultimo checkpoint non salvato.');
      }
      setStudyBook(improved);
      const done=result.rebalanceV67;
      const left=done?.remaining?.length||0;
      setStatus(done?.status==='waiting-provider'
        ?'Gemini temporaneamente non disponibile. Progressi conservati; riprendi la ricalibrazione.'
        :left===0
          ?'Riduzioni migliorate · testo più chiaro · controllo qualità aggiornato'
          :'Ricalibrazione conclusa: '+(done?.accepted||0)+
             ' versioni migliorate; '+left+' obiettivi ancora fuori tolleranza. I testi precedenti restano salvati.');
    }catch(error){
      setError(error?.message||'Ricalibrazione interrotta.');
      setStatus('Ricalibrazione interrotta. Libro originale e versioni precedenti conservati.');
    }finally{
      if(geminiAbortRef.current===abort)geminiAbortRef.current=null;
      resumeExecutionRef.current=false;
      setGenerating(false);setWorkPhase('idle');setGeminiStalled(false);
    }
  }

  async function resumeGeminiEditions(record=null,{auto=false}={}){
    if(simple158.active.current){setStatus('In parole semplici è già in elaborazione.');return;}
    if(generating){
      // LAB127: the existing single runner can be interrupted explicitly,
      // even before the stall timer marks it stuck. Resume is serialized.
      if(isExplainedBookV122(studyBook)||geminiStalled)requestActiveGeminiRecovery();
      else {setStatus('Gemini sta già lavorando · nessuna nuova richiesta avviata');navigateTo('studio');}
      return;
    }
    if(resumeExecutionRef.current){setStatus('Recupero già avviato · nessuna richiesta duplicata');return;}
    const current={...(record?.studyBook||studyBook),studyPillarV38:STUDY_PILLAR_VERSION};
    const targetSource=record?.sourceData||documentData;
    const targetName=record?.fileName||fileName;
    const targetId=record?.id||libraryId;
    if(auto&&pausedDeep159(targetId))return;
    if(targetId)setPausedDeep159(targetId,false);setStopRevision159(n=>n+1);
    // LAB142 migration: the old EPUB six-version runner can NEVER resume
    // and publish more outdated levels. Preserve the old checkpoint as a
    // read-only backup while preparing one 50% edition from saved original.
    if(targetSource?.sourceFormat==='epub'&&!isExplainedBookV122(current)){
      setLibraryId(targetId);
      setFileName(targetName);setSourceFile(record?.originalFile||sourceFile);
      setDocumentData(targetSource);
      setStatus('Aggiorno il vecchio EPUB: un’unica versione al 50%, senza sei riduzioni');
      await createStudyBook(targetSource,targetName,{
        existingLibraryId:targetId,
        sourceFileForEpub:record?.originalFile||sourceFile,
        legacyEditionBackup:current.editionsV36});
      return;
    }
    if(isExplainedBookV122(current)){
      if(!targetSource||!targetId){setError('Fonte originale non presente.');return;}
      const retryAt=Date.parse(String(current.editionsV36?.quota?.retryAt||''));
      if(Number.isFinite(retryAt)&&Date.now()<retryAt){
        setStatus('Pausa Gemini ancora in corso fino alle '+
          new Date(retryAt).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})+
          ' · il libro e i checkpoint sono conservati');
        return;
      }
      simple158.register(targetId,record?.profileId||activeProfileId);
      deepRun159.current={id:targetId,wrote:true};
      resumeExecutionRef.current=true;
      setGenerating(true);setWorkPhase('gemini');setError('');
      let latest=current;
      try{
        const snapshot=await runExplainedWithSafeRestart(current,{
          retryReviewed:true,
          onProgress:async (update,meta)=>{
            if(meta?.persist===false)return;
            latest={...current,editionsV36:update,
              engine:update.complete?'ai':'misto'};
            setStudyBook(latest);
            setProgress({done:update.phase==='comprehension'
              ?update.comprehensionV126?.verifiedPages||0:update.verifiedChunkVariants||0,
              total:update.totalChunkVariants||1});
            setStatus(update.phase==='comprehension'
              ?'Comprensione dell’intero libro · '+
                (update.comprehensionV126?.verifiedPages||0)+'/'+
                (update.comprehensionV126?.totalPages||0)+' pagine'
              :'Libro spiegato · '+(update.verifiedChunkVariants||0)+'/'+
                (update.totalChunkVariants||0)+' pagine conformi per lunghezza');
            await saveExplainedCheckpoint(targetId,latest);
          }
        });
        latest={...current,editionsV36:snapshot,engine:snapshot.complete?'ai':'misto'};
        setStudyBook(latest);
        await persistBook(latest,targetSource,targetName,targetId,record?.originalFile||sourceFile);
        if(snapshot.complete&&!deepStop159.current)await deleteResumeState(deepBaselineKey159(targetId));
        setStatus(snapshot.complete?
          snapshot.completeWithReservations?
            'Libro spiegato esportabile con '+snapshot.reservedPagesV127.length+
              ' pagine accettate con riserva':
            snapshot.lengthOnlyV139?
              'Libro al 50% completato · controllo lunghezza superato, significato non certificato':
              'Libro spiegato completo · PDF pronto':
          explainedProgressMessageV122(snapshot));
      }catch(error){setError(error?.message||'Ripresa Libro spiegato non riuscita.');
        await persistBook(latest,targetSource,targetName,targetId,record?.originalFile||sourceFile);
      }finally{
        await finishDeepStop159();deepRun159.current=null;
        resumeExecutionRef.current=false;setGenerating(false);setWorkPhase('idle');
        setGeminiStalled(false);setResumeBusy(false);
      }
      return;
    }
    if(!current?.editionsV36||current.editionsV36.complete||!targetSource){
      setStatus('Nessuna elaborazione parziale recuperabile per questo libro');
      return;
    }
    if(requiresRecalibrationV79(current.editionsV36)){
      // LAB79: "resume" must not repeat an already complete local audit
      // or imply a Gemini request ran. Show the existing targeted correction
      // control instead; only explicit user action may call the provider.
      setStatus('Tutte le bozze sono salvate. Il controllo ha rilevato '+
        'riduzioni fuori margine. Apri Studio e premi «Migliora percentuali e chiarezza».');
      navigateTo('studio');
      return;
    }
    resumeExecutionRef.current=true;
    let draft=current;
    setGenerating(true);setWorkPhase('gemini');setGeminiStalled(false);setError('');
    setProgress({done:current.editionsV36.verifiedChunkVariants||0,
      total:current.editionsV36.totalChunkVariants||1});
    try{
      // LAB79: execute a free local audit ONLY if the six saved drafts
      // have never been audited. A finished but nonconforming audit must
      // never be mistaken for more pending generation.
      const localAudit=Boolean(current.editionsV36?.draftComplete&&
        current.editionsV36?.draftRowsV57&&
        !hasFinishedLocalAuditV79(current.editionsV36));
      const pause=localAudit?null:await readGeminiPause();
      if(pause){
        const paused={...current.editionsV36,quota:pause,status:pause.automatic?'quota-paused':'quota-review'};
        draft={...current,editionsV36:paused};
        setStudyBook(draft);
        await persistBook(draft,targetSource,targetName,targetId,record?.originalFile||sourceFile);
        setStatus(quotaDisplayV36(pause)+
          ' · Nessuna richiesta inviata. Ripresa automatica quando il telefono torna in primo piano e termina la pausa. Checkpoint conservati.');
        return;
      }
      let checkpointTail=Promise.resolve(),savedVerified=current.editionsV36.verifiedChunkVariants||0,
        savedDrafts=current.editionsV36.draftUnitsSaved||0,
        savedRepairMarker=JSON.stringify(current.editionsV36.repairAttemptsV57||{});
      const snapshot=await runGeminiWithSafeRestart(current,(update)=>{
        draft={...current,editionsV36:update,
          engine:update.complete?'ai':(update.verifiedChunks>0?'misto':current.engine)};
        setStudyBook(draft);
        setProgress({done:update.verifiedChunkVariants||0,total:update.totalChunkVariants||1});
        setStatus(update.phase==='draft'
          ?'Compressione delle sei versioni · bozze conservate'
          :update.phase==='quality'
            ?'Controllo qualità locale · pagine disponibili con eventuali avvisi'
            :'Controllo qualità delle sei versioni');
        const count=update.verifiedChunkVariants||0;
        const repairMarker=JSON.stringify(update.repairAttemptsV57||{});
        if(targetId&&(count>savedVerified||(update.draftUnitsSaved||0)>savedDrafts||
          repairMarker!==savedRepairMarker)){
          savedVerified=count;
          savedDrafts=update.draftUnitsSaved||0;
          savedRepairMarker=repairMarker;
          const copy=draft;
          checkpointTail=checkpointTail.then(()=>saveLibraryBook({
            id:targetId,fileName:targetName,sourceData:targetSource,studyBook:copy,
            dsaMode:true,profileId:activeProfileId,originalFile:record?.originalFile||sourceFile,
          })).catch(()=>null);
        }
      });
      await checkpointTail;
      draft={...current,editionsV36:snapshot,
        engine:snapshot.complete?'ai':(snapshot.verifiedChunks>0?'misto':current.engine)};
      setStudyBook(draft);
      await persistBook(draft,targetSource,targetName,targetId,record?.originalFile||sourceFile);
      const outcome=progressDiagnostic(snapshot);
      setStatus(snapshot.complete?'Sei edizioni disponibili · controllo qualità terminato · avvisi consultabili':
        outcome.description+' · originale conservato');
    }catch(error){
      setStudyBook(draft);
      await persistBook(draft,targetSource,targetName,targetId,record?.originalFile||sourceFile);
      setError(error?.message||'Impossibile riprendere Gemini');
    }finally{
      resumeExecutionRef.current=false;
      setGenerating(false);
      setWorkPhase('idle');
      setGeminiStalled(false);
      setResumeBusy(false);
    }
  }

  async function resumeFromHome({auto=false}={}){
    if(queueDispatch146.current&&!generating)return;
    if(generating){
      // Opening the processing page is safe; aborting an active request is not.
      if(studyBook)navigateTo('studio');
      else setStatus('Preparazione in corso · attendo il libro prima di aprirlo');
      return;
    }
    if(resumeExecutionRef.current||resumeBusy)return;
    setResumeBusy(true);
    try{
      const currentSaved=studyBook?.editionsV36?.complete===false && libraryId
        ? await getLibraryBook(libraryId).catch(()=>null):null;
      const saved=currentSaved||(resumeCandidate?.id
        ? await getLibraryBook(resumeCandidate.id).catch(()=>null):null);
      const record=saved || (studyBook?.editionsV36?.complete===false
        ? {id:libraryId,fileName,sourceData:documentData,studyBook}:null);
      if(auto&&pausedDeep159(record?.id))return;
      if(!record?.studyBook?.editionsV36||record.studyBook.editionsV36.complete){
        setStatus('Nessun libro incompleto trovato nei checkpoint');
        return;
      }
      if(record.sourceData?.sourceFormat==='epub'&&
          !isExplainedBookV122(record.studyBook)){
        await resumeGeminiEditions(record);
        return;
      }
      if(requiresRecalibrationV79(record.studyBook.editionsV36)){
        setLibraryId(record.id);
        setFileName(record.fileName);
        setDocumentData(record.sourceData);
        setSourceFile(record.originalFile||null);
        setStudyBook(record.studyBook);
        setStatus('44/44 pagine esaminate per livello. Bozze conservate: '+
          'aprire Studio e usare «Migliora percentuali e chiarezza».');
        if(!auto)navigateTo('studio');
        return;
      }
      setLibraryId(record.id);
      setFileName(record.fileName);
      setDocumentData(record.sourceData);
      setSourceFile(record.originalFile||null);
      setStudyBook(record.studyBook);
      setProgress({done:record.studyBook.editionsV36.verifiedChunkVariants||0,
        total:record.studyBook.editionsV36.totalChunkVariants||1});
      if(!auto)navigateTo('studio');
      // Recupero in corso must describe ONLY the IndexedDB read. The long
      // Gemini run owns generating/workPhase independently, so the button
      // cannot cycle between two labels while a request is pending.
      setResumeBusy(false);
      void resumeGeminiEditions(record,{auto}).catch(error=>{
        setError(error?.message||'Ripresa Gemini non riuscita. I checkpoint restano conservati.');
      });
    }finally{setResumeBusy(false);}
  }

  function beginSourceEdit(chapterIndex, paragraphIndex, value) {
    setSourceEditor({ key: paragraphKey(chapterIndex, paragraphIndex), chapterIndex, paragraphIndex, value });
  }

  function saveSourceEdit() {
    if (!sourceEditor?.value.trim()) return;
    const cleaned = sourceEditor.value.trim();
    const { chapterIndex, paragraphIndex } = sourceEditor;
    const chapters = documentData.chapters.map((chapter, cIndex) => cIndex !== chapterIndex ? chapter : ({
      ...chapter,
      paragraphs: chapter.paragraphs.map((paragraph, pIndex) => pIndex === paragraphIndex ? cleaned : paragraph),
    }));
    setDocumentData({ ...documentData, chapters, fullText: chapters.flatMap((chapter) => chapter.paragraphs).join('\n\n') });
    setStudyBook(null);
    setSourceEditor(null);
    setScannerResultReady(false);
    setStatus('Testo originale aggiornato · rigenera il libro per applicare la modifica');
  }

  function beginSummaryEdit(chapterIndex, paragraphIndex, paragraph) {
    const field = dsaMode ? 'dsaSummary' : 'summary';
    setSummaryEditor({
      key: paragraphKey(chapterIndex, paragraphIndex),
      chapterIndex,
      paragraphIndex,
      field,
      value: paragraph[field] || paragraph.summary || '',
    });
  }

  async function saveSummaryEdit() {
    if (!summaryEditor?.value.trim() || !studyBook) return;
    const { chapterIndex, paragraphIndex, field } = summaryEditor;
    const value = summaryEditor.value.trim();
    const next = {
      ...studyBook,
      editedAt: new Date().toISOString(),
      chapters: studyBook.chapters.map((chapter, cIndex) => cIndex !== chapterIndex ? chapter : ({
        ...chapter,
        paragraphs: chapter.paragraphs.map((paragraph, pIndex) => pIndex === paragraphIndex
          ? { ...paragraph, [field]: value, manuallyEdited: true }
          : paragraph),
      })),
    };
    setStudyBook(next);
    setSummaryEditor(null);
    await persistBook(next);
    setStatus('Paragrafo modificato · Libreria aggiornata');
  }

  async function refineParagraph(chapterIndex, paragraphIndex, paragraph) {
    const key = paragraphKey(chapterIndex, paragraphIndex);
    if (refiningKey || generating) return;
    setRefiningKey(key);
    setError('');
    setStatus(`Correzione AI approfondita · paragrafo ${paragraphIndex + 1}…`);
    try {
      const refined = await refineParagraphWithAi({
        original: paragraph.original,
        summary: paragraph.summary,
        dsaSummary: paragraph.dsaSummary,
        level,
      });
      const next = {
        ...studyBook,
        engine: studyBook.engine === 'locale' ? 'misto' : studyBook.engine,
        editedAt: new Date().toISOString(),
        chapters: studyBook.chapters.map((chapter, cIndex) => cIndex !== chapterIndex ? chapter : ({
          ...chapter,
          paragraphs: chapter.paragraphs.map((item, pIndex) => pIndex === paragraphIndex
            ? { ...item, ...refined, original: item.original, refinedAt: new Date().toISOString() }
            : item),
        })),
      };
      setStudyBook(next);
      setSummaryEditor(null);
      await persistBook(next);
      setStatus('Paragrafo ricontrollato con AI · Libreria aggiornata');
    } catch (err) {
      setError(err.message || 'Correzione AI non disponibile.');
      setStatus('Correzione AI non completata');
    } finally {
      setRefiningKey('');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setCameraCapturing(false);
    setCameraOpen(false);
    setCropFile145(null);
  }
  async function readLens145(stream){
    const track=stream.getVideoTracks()[0],caps=track?.getCapabilities?.()||{},settings=track?.getSettings?.()||{};
    const min=Number(caps.zoom?.min)||1,max=Number(caps.zoom?.max)||1;
    setLens145({min,max,value:Number(settings.zoom)||1});
    if(!normalCamera145.current)normalCamera145.current=settings.deviceId||null;
    try{
      const devices=await navigator.mediaDevices.enumerateDevices();
      const wide=devices.find(d=>d.kind==='videoinput'&&/ultra.?wide|ultra.?grandangol|ultrawide/i.test(d.label)&&!/front|anteriore/i.test(d.label));
      setWide145(wide?.deviceId||null);
    }catch{setWide145(null);}
  }
  async function zoomCamera145(value){
    const track=streamRef.current?.getVideoTracks()[0];
    try{
      if(value<1&&lens145.min>=1&&wide145){await switchCamera145(wide145);return;}
      if(value===1&&wide145&&track?.getSettings?.().deviceId===wide145&&normalCamera145.current&&normalCamera145.current!==wide145){await switchCamera145(normalCamera145.current);return;}
      if(!track||value<lens145.min||value>lens145.max)return;
      await track.applyConstraints({advanced:[{zoom:value}]});
      const actual=Number(track.getSettings().zoom);
      setLens145(old=>({...old,value:Number.isFinite(actual)?actual:old.value}));
    }catch(e){setError('Zoom non disponibile: '+e.message);}
  }
  async function switchCamera145(deviceId){
    setCameraReady(false);
    streamRef.current?.getTracks().forEach(t=>t.stop());
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:deviceId},width:{ideal:1920},height:{ideal:1440}}});
      if(!videoRef.current){stream.getTracks().forEach(t=>t.stop());return;}
      streamRef.current=stream;videoRef.current.srcObject=stream;await videoRef.current.play();
      await readLens145(stream);
    }catch(e){stopCamera();setError('Obiettivo non accessibile. Riapri lo scanner per usare la fotocamera normale.');}
  }

  async function openScanner() {
    if (importing || scanLocked146 || scannerOptimizing) return;
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraFileInputRef.current?.click();
      return;
    }
    try {
      setStatus('Apertura scanner…');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      });
      streamRef.current = stream;
      normalCamera145.current=null;
      setCameraOpen(true);
      void readLens145(stream);
      setStatus(`Scanner pronto · prossima pagina ${scanPages.length + 1}`);
    } catch {
      setStatus('Apro la fotocamera del dispositivo…');
      cameraFileInputRef.current?.click();
    }
  }

  function patchScanPage(id, patch, { persistDelay = 0 } = {}) {
    const nextPages = setScanPagesNow((pages) => pages.map((page) => page.id === id ? { ...page, ...patch } : page));
    const nextPage = nextPages.find((page) => page.id === id);
    if (nextPage) scheduleScannerPageSave(nextPage, persistDelay);
  }

  /* LAB11: OCR in una coda seriale con motore ita+eng persistente.
     L'acquisizione delle altre fotografie non attende questa coda. */
  function recognizeScanPage(id, file, pageNumber) {
    if (!id || !file || scanOcrQueueRef.current.some(job => job.id === id)) return;
    scanOcrCancelledRef.current.delete(id);
    scanOcrQueueRef.current.push({ id, file, pageNumber });
    patchScanPage(id, { status: 'processing', error: '' });
    void drainScanOcrQueue();
  }

  async function drainScanOcrQueue() {
    if (scanOcrRunningRef.current) return;
    scanOcrRunningRef.current = true;
    setScanProcessing(true);
    try {
      while (scanOcrQueueRef.current.length) {
        const job = scanOcrQueueRef.current.shift();
        if (!job || scanOcrCancelledRef.current.has(job.id)) continue;
        if (!scanPagesRef.current.some(page => page.id === job.id)) continue;
        const start = performance.now();
        let lastPercent = -10;
        try {
          const text = await recognizeScannerImage(job.file, fraction => {
            const percent = Math.round(fraction*100);
            if (percent < 100 && percent - lastPercent < 10) return; // Evita re-render inutili
            lastPercent = percent;
            setStatus(`Pagina ${job.pageNumber} · OCR ${percent}% · ${scanOcrQueueRef.current.length} in coda`);
          });
          if (scanOcrCancelledRef.current.has(job.id) || !scanPagesRef.current.some(p=>p.id===job.id)) continue;
          patchScanPage(job.id, { status: 'ready', text, error: '', ocrMs: Math.round(performance.now()-start) });
          const updated = scanPagesRef.current.find(page=>page.id===job.id);
          if (updated) void updateArchivedScannerText(updated, scanSessionNameRef.current);
          // LAB12: suggerimento incrementale dopo l'OCR, mai al posto di un nome manuale.
          if (!scanTitleManualRef.current) {
            const suggested = suggestDocumentTitle(scanPagesRef.current.filter(p=>p.status==='ready').map(p=>({text:p.text})));
            if (suggested && suggested.confidence > scanAutoTitleConfidenceRef.current + .015) {
              const ids=scanPagesRef.current.map(p=>p.archiveId||p.id).filter(Boolean);
              const saved=await renameArchivedCollection(ids,suggested.title,{manual:false});
              if (saved) {
                scanAutoTitleConfidenceRef.current=suggested.confidence;
                scanSessionNameRef.current=suggested.title;
                setScanSessionName(suggested.title);
              }
            }
          }
          setStatus(`Pagina ${job.pageNumber} pronta · OCR ${((performance.now()-start)/1000).toFixed(1)} s · ${scanOcrQueueRef.current.length} in coda`);
        } catch(err) {
          if (scanOcrCancelledRef.current.has(job.id) || !scanPagesRef.current.some(p=>p.id===job.id)) continue;
          patchScanPage(job.id, { status: 'error', error: err.message || 'OCR non riuscito. Riprova la foto.' });
          const updated = scanPagesRef.current.find(page=>page.id===job.id);
          if (updated) void updateArchivedScannerText(updated, scanSessionName);
          setStatus(`Pagina ${job.pageNumber} da rifare · ${scanOcrQueueRef.current.length} in coda`);
        }
      }
    } finally {
      scanOcrRunningRef.current = false;
      setScanProcessing(false);
      if (scanOcrQueueRef.current.length) void drainScanOcrQueue();
    }
  }

  async function addScanPage(file, { precompressed = false } = {}) {
    if (!file || scannerOptimizing) return;
    setScannerOptimizing(true);
    setError('');
    try {
      setStatus('Ottimizzo la foto per OCR e spazio locale…');
      if (!scanPagesRef.current.length) requestScannerPersistence();
      const acquisitionStart = performance.now();
      const optimizedFile = precompressed ? file : await compressScannerImage(file);
      const storage = await refreshScannerStorage(optimizedFile.size * 2);
      if (storage?.risk === 'blocked') {
        throw new Error('Spazio locale insufficiente per aggiungere un’altra pagina in sicurezza. Completa o svuota la raccolta prima di continuare.');
      }

      const id = scanId();
      const pageNumber = scanPagesRef.current.length + 1;
      const previewUrl = URL.createObjectURL(optimizedFile);
      const page = {
        id,
        archiveId: id, // LAB11: marca la foto gia' salvata permanentemente, evita riesumazioni dopo eliminazione
        file: optimizedFile,
        previewUrl,
        status: 'processing',
        text: '',
        error: '',
        originalBytes: Number(file.size || optimizedFile.size || 0),
        storedBytes: Number(optimizedFile.size || 0),
        optimized: Number(optimizedFile.size || 0) < Number(file.size || 0) * 0.98,
        captureMs: Math.round(performance.now() - acquisitionStart),
      };
      // Salvataggio atomico PRIMA dell'OCR: foto disponibile in Scannerizzati.
      const stored = await saveCapturedScannerPage(page, scanSessionName);
      if (!stored) { URL.revokeObjectURL(previewUrl); throw new Error('Impossibile salvare la fotografia sul telefono.'); }
      setScannerResultReady(false);
      setScanPagesNow((pages) => [...pages, page]);
      recognizeScanPage(id, optimizedFile, pageNumber);
      // LAB16: conferma visiva soltanto dopo la scrittura verificata.
      setCameraFeedback('✓ Foto acquisita · OCR avviato');
      clearTimeout(cameraFeedbackTimerRef.current);
      cameraFeedbackTimerRef.current = setTimeout(() => setCameraFeedback(''), 1500);
      setStatus(`Pagina ${pageNumber} acquisita in ${((performance.now()-acquisitionStart)/1000).toFixed(1)} s · OCR in background`);
      void refreshScannerStorage();
      return true;
    } catch (err) {
      setCameraFeedback('');
      setError(err.message || 'Non riesco ad aggiungere questa pagina.');
      setStatus('Pagina non aggiunta');
      return false;
    } finally {
      setScannerOptimizing(false);
    }
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth || cameraCapturing) return;
    setCameraCapturing(true);
    try {
      const canvas = document.createElement('canvas');
      const bounds=video.getBoundingClientRect();
      const rect=visibleSensorRectV145(video.videoWidth,video.videoHeight,bounds.width,bounds.height);
      canvas.width=Math.round(rect.w);canvas.height=Math.round(rect.h);
      canvas.getContext('2d',{alpha:false}).drawImage(video,rect.x,rect.y,rect.w,rect.h,0,0,canvas.width,canvas.height);
      // Feedback fotografico immediato: fotogramma acquisito prima dell'OCR.
      setCameraFlash(true);
      clearTimeout(cameraFlashTimerRef.current);
      cameraFlashTimerRef.current = setTimeout(() => setCameraFlash(false), 180);
      const blob = await new Promise((resolve, reject) => canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error('Impossibile acquisire la foto.')),
        'image/jpeg',
        0.92,
      ));
      const file = new File([blob], scanFileName(), { type: 'image/jpeg' });
      canvas.width = 1;
      canvas.height = 1;
      setCropFile145(file);
      // OCR starts only after the user confirms the selected quadrilateral.
    } catch (err) {
      setError(err.message || 'Errore durante lo scatto.');
    } finally {
      setCameraCapturing(false);
    }
  }

  async function handleCameraFallback(event) {
    const file = event.target.files?.[0];
    if (file) setCropFile145(file);
    event.target.value = '';
  }

  function moveScanPage(index, direction) {
    if (scanLocked146) return;
    setScanPagesNow((pages) => {
      const target = index + direction;
      if (target < 0 || target >= pages.length) return pages;
      const next = [...pages];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeScanPage(id) {
    if (scanLocked146) return;
    scanOcrCancelledRef.current.add(id);
    scanOcrQueueRef.current = scanOcrQueueRef.current.filter(job => job.id !== id);
    const page = scanPagesRef.current.find((item) => item.id === id);
    if (page?.previewUrl) URL.revokeObjectURL(page.previewUrl);
    const timer = scanPersistTimersRef.current.get(id);
    if (timer) clearTimeout(timer);
    scanPersistTimersRef.current.delete(id);
    setScanPagesNow((pages) => pages.filter((item) => item.id !== id));
    deleteScannerPageRecord(id).finally(() => refreshScannerStorage());
  }

  async function finishScanSession() {
    if (!scanPages.length || scanProcessing || processingBusy146 || queueDispatch146.current || scanHasErrors) return;
    const pages = scanPages.map((page, index) => ({ pageNumber: index + 1, text: page.text.trim(), source: 'camera-ocr' }));
    const chapters = detectChaptersFromPages(pages);
    const sourceData = {
      fullText: pages.map((page) => page.text).join('\n\n'),
      pages,
      chapters,
      needsOcr: [],
      ocrApplied: pages.map((page) => page.pageNumber),
      scanCount: pages.length,
      scanArchivePhotoIds: scanPages.map(page => page.archiveId || page.id),
      sourceFormat: 'scan',
      structure: {
        pageCount: pages.length,
        chapterCount: chapters.length,
        sectionCount: chapters.reduce((total, chapter) => total + (chapter.sections?.length || 0), 0),
        paragraphCount: countParagraphs(chapters),
        textFirst: true,
      },
    };
    const fullSuggestion=suggestDocumentTitle(pages,chapters);
    const chosen = scanTitleManualRef.current ? scanSessionNameRef.current
      : (fullSuggestion?.title || scanSessionNameRef.current || 'Scansione libro');
    const sourceName = `${sanitizeTitle(chosen) || 'Scansione libro'}.pdf`;
    setLibraryId('');
    setFileName(sourceName);
    setDocumentData(sourceData);
    setStudyBook(null);
    setSelectedChapter(0);
    await createStudyBook(sourceData, sourceName, { fromScanner: true });
  }

  function clearScanSession() {
    if (scanProcessing || scanLocked146) return;
    scanPersistTimersRef.current.forEach((timer) => clearTimeout(timer));
    scanPersistTimersRef.current.clear();
    scanOcrQueueRef.current = [];
    scanPagesRef.current.forEach((page) => { scanOcrCancelledRef.current.add(page.id); if (page.previewUrl) URL.revokeObjectURL(page.previewUrl); });
    setScanPagesNow([]);
    clearScannerSessionStore().finally(() => refreshScannerStorage());
    setScannerResultReady(false);
    setStatus('Raccolta scansioni svuotata');
  }

  /* LAB11: archivio Scannerizzati separato dai file temporanei della sessione. */
  async function openScannerArchive() {
    setArchiveBusy(true);
    setError('');
    try {
      const entries = await listArchivedScannerPages();
      setArchivedScans(entries);
      navigateTo('scans');
    } catch (err) { setError(err.message || 'Impossibile aprire Scannerizzati.'); }
    finally { setArchiveBusy(false); }
  }

  async function deleteScannerArchiveSelection(ids) {
    if (!ids.length || archiveBusy) return false;
    setArchiveBusy(true);
    try {
      const ok = await deleteArchivedScannerPages(ids);
      if (!ok) throw new Error('Archivio non modificato: eliminazione non riuscita.');
      setArchivedScans(await listArchivedScannerPages());
      setStatus(`${ids.length} fotografie eliminate definitivamente dall’archivio`);
      return true;
    } catch(err) { setError(err.message); return false; }
    finally { setArchiveBusy(false); }
  }

  async function restoreScannerArchiveSelection(ids) {
    if (!ids.length || archiveBusy || scanLocked146 || importing || scannerOptimizing) return false;
    setArchiveBusy(true);
    setError('');
    const prepared = [];
    const writtenIds = [];
    try {
      const entries = await getArchivedScannerPages(ids);
      if (entries.length !== ids.length) throw new Error('Alcune fotografie non sono più presenti nell’archivio.');
      if (!scanPagesRef.current.length) {
        void requestScannerPersistence();
        const restoredCollection=entries[0]?.collection;
        if(restoredCollection && entries.every(p=>p.collection===restoredCollection)) {
          scanSessionNameRef.current=restoredCollection;
          setScanSessionName(restoredCollection);
          scanTitleManualRef.current=entries.some(p=>p.collectionManual)||!isGenericTitle(restoredCollection);
          scanAutoTitleConfidenceRef.current=0;
        }
      }
      for (const entry of entries) {
        const file = new File([entry.blob], entry.fileName || scanFileName(), {
          type: entry.fileType || entry.blob.type || 'image/jpeg',
          lastModified: Number(entry.lastModified || Date.now()),
        });
        prepared.push({
          id: scanId(), archiveId: entry.id, file,
          previewUrl: URL.createObjectURL(file),
          status: entry.text?.trim() ? 'ready' : 'processing',
          text: String(entry.text || ''), error: '',
          originalBytes: Number(entry.originalBytes || file.size),
          storedBytes: Number(file.size), optimized: Boolean(entry.optimized),
        });
      }
      // Nessuna immagine viene tolta dall'archivio. Il testo OCR pronto si riutilizza.
      for (const page of prepared) {
        const ok = await saveCapturedScannerPage(page, scanSessionName, { archive: false });
        if (!ok) throw new Error('Salvataggio delle fotografie recuperate non riuscito.');
        writtenIds.push(page.id);
      }
      setScanPagesNow(pages => [...pages, ...prepared]);
      if(!processingBusy146)setDocumentData(null);
      setScannerResultReady(false);
      for (const page of prepared) if (!page.text.trim()) {
        recognizeScanPage(page.id, page.file, scanPagesRef.current.findIndex(p => p.id === page.id) + 1);
      }
      setStatus(`${prepared.length} fotografie recuperate · ${prepared.filter(p=>p.text.trim()).length} OCR riutilizzati`);
      goHome();
      return true;
    } catch(err) {
      for (const id of writtenIds) await deleteScannerPageRecord(id);
      for (const page of prepared) URL.revokeObjectURL(page.previewUrl);
      setError(err.message || 'Ripresa delle fotografie non riuscita.');
      return false;
    } finally { setArchiveBusy(false); }
  }

  const originalChapter = documentData?.chapters?.[selectedChapter];
  const generatedChapter = studyBook?.chapters?.[selectedChapter];
  const visibleChapter = generatedChapter || originalChapter;

  function metaForParagraph(paragraph, index) {
    if (studyBook) {
      return { pageStart: paragraph.sourcePageStart, pageEnd: paragraph.sourcePageEnd, section: paragraph.sourceSection };
    }
    const meta = originalChapter?.paragraphMeta?.[index];
    return { pageStart: meta?.pageStart, pageEnd: meta?.pageEnd, section: meta?.sectionTitle };
  }

  function speakChapter() {
    if (!visibleChapter) return;
    const text = generatedChapter
      ? generatedChapter.paragraphs.map((item) => dsaMode ? (item.dsaSummary || item.summary) : item.summary).join(' ')
      : originalChapter.paragraphs.join(' ');
    speakText(text);
  }

  function exportCurrentBook(format, variant = 'study') {
    if (!precisionBook) return;
    const explained=isExplainedBookV122(studyBook);
    if(explained&&['pdf','pdf-open','print'].includes(format)){
      return exportExplainedPdfV122(precisionBook,fileName,{
        provisional:studyBook?.editionsV36?.complete!==true,
        accessibility,
        preferOpen:format==='pdf-open'
      }).catch(error=>setError(error?.message||'PDF Libro spiegato non disponibile'));
    }
    if(!explained&&reduction!==0&&precisionBook.editionReadiness?.partial){
      setError('Anteprima parziale: esportazione disponibile dopo la verifica delle edizioni.');
      return;
    }
    // LAB130: never certify incomplete source as a completed explained book.
    // Create a separate, non-persisted editable draft with every unfinished
    // page labelled as original text; the stored checkpoint is unchanged.
    const editable=explained&&precisionBook.editionReadiness?.partial?
      editableExplainedBookV130(studyBook,precisionBook):
      {book:precisionBook,provisional:false};
    const outputBook=editable.book;
    const outputName=editable.provisional?
      String(fileName||'StudyBook').replace(/\.[^.]+$/u,'')+'_BOZZA_INCOMPLETA':
      fileName;
    const options = { dsaMode, variant, accessibility, originalFile: sourceFile,
      preferOpen:format==='pdf-open' };
    if(format==='pdf'||format==='pdf-open')return exportPdf(outputBook,outputName,options);
    if(format==='docx')return exportDocx(outputBook,outputName,options);
    if(format==='html')return exportHtml(outputBook,outputName,options);
    if(format==='epub')return exportEpub(outputBook,outputName,options);
    if(format==='odt')return exportOdt(outputBook,outputName,options);
    if(format==='rtf')return exportRtf(outputBook,outputName,options);
    if(format==='md')return exportMarkdown(outputBook,outputName,options);
    if(format==='print')return printStudyBook(outputBook,outputName,options);
    if(format==='json')return exportJson(outputBook,outputName);
    if(format==='txt')return exportTxt(outputBook,outputName,dsaMode);
    return undefined;
  }

  const activeProfile = profiles.find((profile) => profile.id === activeProfileId) || { id: 'default', name: 'Bruno' };

  function openOriginalHome() {
    // LAB15: ultimo originale usato, altrimenti il più recente del profilo.
    const originals = libraryItems.filter(item => item.metadata?.hasOriginal);
    const selected = originals.find(item => item.id === originalRecord?.id) || originals[0];
    if (selected) {
      void openLibraryItem(selected.id, { original: true, openReader: false });
      return;
    }
    // Nessun libro: mostra scelta/importazione nella stessa schermata Libro aperto.
    setOriginalRecord(null);
    setOriginalReading(false);
    setLibraryId('');
    setSourceFile(null);
    setDocumentData(null);
    setStudyBook(null);
    setStudyModeOpen(false);
    setFileName('');
    navigateTo('studio');
  }

  async function refreshArchiveForLibrary() {
    setArchiveBusy(true);
    try { setArchivedScans(await listArchivedScannerPages()); }
    catch (err) { setError(err.message || 'Archivio scansioni non disponibile.'); }
    finally { setArchiveBusy(false); }
  }

  function readOriginalFromBook() {
    if (!originalRecord?.originalFile) { setError('File originale non disponibile.'); return; }
    // LAB15: lettura integrata; non ripresentare la vecchia schermata intermedia.
    setOriginalReading(true);
  }

  async function openOriginalPdfFromBook() {
    if (!originalRecord?.originalFile) { setError('File originale non disponibile.'); return; }
    const name = originalRecord.original?.name || originalRecord.originalFile?.name || originalRecord.fileName;
    try {
      if (/\\.pdf$/i.test(name) || originalRecord.originalFile.type === 'application/pdf') {
        await deliverBlob(originalRecord.originalFile, name, 'Leggi il PDF originale', { preferOpen: true });
      } else {
        await exportOriginal('pdf');
      }
    } catch (err) { setError(err.message || 'Impossibile aprire il PDF originale.'); }
  }

  async function prepareOriginalForStudy() {
    if (generating || importing || libraryBusy || queueDispatch146.current) return;
    if (!documentData?.chapters?.some(chapter => chapter.paragraphs?.length)) {
      if (originalRecord?.originalFile) {
        setStatus('Recupero l’acquisizione interrotta dal PDF conservato, senza creare duplicati…');
        await processFile(originalRecord.originalFile,{resumeRecord:originalRecord});
      } else setError('PDF originale non presente: importare nuovamente il documento.');
      return;
    }
    // LAB138: opening Originali intentionally hides the processed view, NOT
    // the persisted edition. Reopen it in O(1) without rebuilding, deleting
    // its checkpoint or calling Gemini for already verified pages.
    if(libraryId){
      const prior=await getLibraryBook(libraryId).catch(()=>null);
      const priorEdition=prior?.studyBook?.editionsV36;
      const sourceFingerprint=String(documentData?.canonicalBookMap?.originalFingerprint||'');
      if(sourceFingerprint.length>=16&&
         prior?.studyBook?.canonicalBookMap?.originalFingerprint===sourceFingerprint&&
         priorEdition?.sourceFingerprint===sourceFingerprint&&
         (documentData.sourceFormat!=='pdf'||samePdfPageMapV143(documentData.canonicalBookMap,prior.studyBook.canonicalBookMap))&&
         priorEdition.version===EXPLAINED_POLICY_V126){
        setStudyBook(prior.studyBook);
        setFileName(prior.fileName);
        setDocumentData(prior.sourceData||documentData);
        setSourceFile(prior.originalFile||sourceFile);
        setProgress({done:priorEdition.verifiedChunkVariants||0,
          total:priorEdition.totalChunkVariants||1});
        setStatus('Edizione già presente: recuperate '+(priorEdition.verifiedChunkVariants||0)+
          ' pagine conformi; originale e checkpoint non rigenerati.');
        if(priorEdition.complete!==true)
          void resumeGeminiEditions(prior).catch(error=>
            setError(error?.message||'Ripresa dal checkpoint non riuscita.'));
        return;
      }
    }
    // L'elaborazione è consentita solo dopo il secondo clic esplicito di conferma.
    await prepareSequence152(documentData,fileName);
  }

  async function openOriginalNative() {
    if (!originalRecord?.originalFile) { setError('File originale non disponibile.'); return; }
    try {
      await deliverBlob(originalRecord.originalFile, originalRecord.original?.name || originalRecord.fileName, 'Apri il file originale', { preferOpen: true });
    } catch (err) { setError(err.message || 'Non riesco ad aprire il file.'); }
  }

  async function exportOriginal(format) {
    const record = originalRecord;
    if (!record?.originalFile) { setError('File originale non disponibile.'); return; }
    try {
      const name = record.original?.name || record.originalFile?.name || record.fileName;
      if (format === 'original') {
        await deliverBlob(record.originalFile, name, 'Esporta versione originale');
        return;
      }
      if (!record.sourceData?.chapters?.length) throw new Error('Conversione indisponibile: non è stato possibile leggere il testo originale.');
      // Adatta esclusivamente una copia in memoria, mai il blob o il record originale.
      const sourceBook = {
        chapters: record.sourceData.chapters.map(chapter => ({
          title: chapter.title,
          paragraphs: (chapter.paragraphs || []).map(paragraph => {
            const value = typeof paragraph === 'string' ? paragraph : String(paragraph?.original || paragraph?.text || '');
            return { original: value, summary: value, dsaSummary: value, simpleSummary: value, glossary: [] };
          }),
        })),
      };
      const outputName = name.replace(/\.[^.]+$/, '') + '_originale';
      if (format === 'pdf') await exportPdf(sourceBook, outputName, false);
      else if (format === 'docx') await exportDocx(sourceBook, outputName, false);
      else if (format === 'epub') await exportEpub(sourceBook, outputName, false);
      else if (format === 'html') await exportHtml(sourceBook, outputName, false);
      else if (format === 'txt') {
        const text = sourceBook.chapters.map(chapter => [chapter.title, ...chapter.paragraphs.map(p => p.original)].join('\n\n')).join('\n\n');
        await deliverBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), outputName + '.txt', 'Esporta testo originale');
      }
      setStatus('Copia convertita dal testo originale · file originale invariato');
    } catch (err) { setError(err.message || 'Esportazione originale non riuscita.'); }
  }

  function openFromLibrary(item, view = 'processed') {
    return openLibraryItem(item.id, { original: view === 'original', openReader: view !== 'original' });
  }

  function openFromLibraryCover(item, view = 'processed') {
    // LAB08: nella Libreria gli Elaborati aprono la pagina completa «Libro aperto».
    // LAB15: anche gli Originali aprono direttamente la scheda Libro aperto.
    return openLibraryItem(item.id, { original: view === 'original', openReader: false });
  }

  function openContinueBook(item) {
    // LAB07 • Il riquadro "Continua" carica il libro e apre l'intera StudioScreen.
    // Le copertine di Recenti e Libreria conservano la loro navigazione precedente.
    return openLibraryItem(item.id, { original: false, openReader: false });
  }

  const scannerPanel = scanPages.length > 0 ? (
    <section className="panel scan-basket sb-inline-scanner">
      <div className="scan-basket-head">
        <div><span className="eyebrow dark">SCANSIONI</span><h2>{scanPages.length} {scanPages.length === 1 ? 'pagina' : 'pagine'} · {scanReadyCount} pronte</h2><p>Le foto servono soltanto per l’OCR e non entreranno nel libro elaborato.</p></div>
        <label className="scan-name-field">Nome raccolta
          <input value={scanSessionName} onChange={(event)=>{ scanTitleManualRef.current=true; scanSessionNameRef.current=event.target.value; setScanSessionName(event.target.value); }} onBlur={()=>{ if(scanTitleManualRef.current) void saveCurrentScannerName(scanSessionName); }} maxLength={90} />
          {scanPages.length>0 && suggestDocumentTitle(scanPages.filter(p=>p.text).map(p=>({text:p.text}))) && (
            <button className="sb-smart-title-choice" type="button" onClick={()=>void saveCurrentScannerName(suggestDocumentTitle(scanPages.filter(p=>p.text).map(p=>({text:p.text}))).title,{manual:true})}>✦ Usa titolo suggerito</button>
          )}
        </label>
      </div>
      {scannerStorageInfo && (
        <div className={`scanner-storage-meter ${scannerStorageInfo.risk || 'unknown'}`}>
          <div className="scanner-storage-head"><strong>Protezione spazio scanner</strong><span>{scannerStorageInfo.supported && scannerStorageInfo.quota ? `${formatStorageBytes(scannerStorageInfo.usage)} / ${formatStorageBytes(scannerStorageInfo.quota)}` : 'Stima spazio non disponibile'}</span></div>
          {scannerStorageInfo.ratio != null && <div className="scanner-storage-track"><span style={{ width: `${Math.min(100, Math.max(1, Math.round(scannerStorageInfo.ratio * 100)))}%` }} /></div>}
        </div>
      )}
      <div className="scan-page-grid">
        {scanPages.map((page, index) => (
          <article className={`scan-page-card ${page.status}`} key={page.id}>
            <div className="scan-thumb-wrap"><img className="scan-thumb" src={page.previewUrl} alt={`Pagina ${index + 1}`} loading="lazy" decoding="async" /><span className="scan-page-number">{index + 1}</span></div>
            <div className="scan-page-body">
              <div className="scan-page-title"><strong>Pagina {index + 1}</strong><span className={`scan-status ${page.status}`}>{page.status === 'ready' ? 'Pronta' : page.status === 'error' ? 'Da rifare' : 'OCR…'}</span></div>
              {page.status === 'ready' && <details className="scan-text-preview"><summary>Controlla testo OCR</summary><textarea value={page.text} onChange={(event) => patchScanPage(page.id, { text: event.target.value }, { persistDelay: 600 })} /></details>}
              {page.status === 'error' && <div className="scan-page-error">{page.error}</div>}
              <div className="scan-page-actions">
                <button type="button" onClick={() => moveScanPage(index, -1)} disabled={index === 0 || scanLocked146}>↑</button>
                <button type="button" onClick={() => moveScanPage(index, 1)} disabled={index === scanPages.length - 1 || scanLocked146}>↓</button>
                {page.status === 'error' && <button type="button" onClick={() => recognizeScanPage(page.id, page.file, index + 1)} disabled={scanProcessing}>Riprova OCR</button>}
                <button type="button" className="danger-link" onClick={() => removeScanPage(page.id)} disabled={scanProcessing}>Elimina</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="scan-basket-actions">
        <button type="button" className="secondary-button" onClick={clearScanSession} disabled={scanProcessing || scanLocked146}>Svuota</button>
        <button type="button" className="scanner-button" onClick={openScanner} disabled={scanLocked146 || scannerOptimizing}>📷 Aggiungi pagina</button>
        <button type="button" className="primary-button finish-scan-button" onClick={finishScanSession} disabled={scanProcessing || processingBusy146 || scanHasErrors || scanReadyCount !== scanPages.length}>{generating ? `Elaborazione ${progressPercent}%` : 'Fine scansione · Crea libro'}</button>
      </div>
    </section>
  ) : null;

  return (
    <main className="sb-app-frame">
      <header className="sb-topbar">
        <div className="sb-topbar-left">
          {activeScreen !== 'home' && <button type="button" className="sb-back-button" onClick={goBack} aria-label="Torna indietro">←</button>}
          <button type="button" className="sb-brand" onClick={goHome}>StudyBook <b>AI</b></button>
        </div>
        <div className="sb-top-actions">
          <button type="button" onClick={() => navigateTo('settings')}>{activeProfile.name}</button>
          <button type="button" aria-label="Impostazioni" onClick={() => navigateTo('settings')}>⚙</button>
        </div>
      </header>

      <input ref={documentFileInputRef} type="file" hidden accept=".pdf,.docx,.epub,.txt,.html,.htm,.rtf,.odt,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/epub+zip,application/rtf,application/vnd.oasis.opendocument.text,text/plain,text/html,text/markdown" onChange={handleFile} />
      {error && <div className="error-box sb-global-error">{error}</div>}
      {((processingBusy146&&!simpleRunning158)||queueCount146>0||(!globalJob152&&!simpleRunning158&&(currentIncomplete||resumeCandidate)))&&<div className="sb-job146" style={{display:'block',whiteSpace:'normal'}}><strong>{deepRun159.current?.id?libraryItems.find(x=>x.id===deepRun159.current.id)?.fileName||fileName:currentIncomplete?fileName:resumeCandidate?.fileName||fileName||'Elaborazione in corso'}</strong><span style={{display:'block'}}>{progressPercent}% · {queueCount146?queueCount146+' in coda':'Avanzamento'}</span><button type="button" onClick={()=>{setIndependent146(null);navigateTo('studio')}}>Apri Studio</button>{!globalJob152&&!simpleRunning158&&(generating||currentIncomplete&&!pausedCurrent159||resumeCandidate&&!pausedDeep159(resumeCandidate.id))&&<div style={{marginTop:8}}><StopWork159 label="Riassunto al 50%" onStop={stopDeep159}/></div>}{!generating&&!globalJob152&&!simpleRunning158&&((currentIncomplete&&pausedCurrent159)||(!currentIncomplete&&resumeCandidate&&pausedDeep159(resumeCandidate.id)))&&<button type="button" onClick={()=>void resumeFromHome()}>Riprendi elaborazione</button>}</div>}
      {simple158.status&&<div className="sb-job146" role="status" style={{display:'block',whiteSpace:'normal'}}><strong>{simple158.status.title} · In parole semplici</strong><span style={{display:'block'}}>{simple158.status.done??0}/{simple158.status.total??0} pagine · {simple158.status.running?'Elaborazione automatica':simple158.status.complete?'Completato':simple158.status.discarded162?'Elaborazione eliminata':simple158.status.suspended?'Sospeso volontariamente':'In attesa'}</span><progress max={Math.max(1,simple158.status.total||0)} value={simple158.status.done||0} style={{width:'100%'}}/>{Number.isFinite(simple158.status.plannedRequests)&&<small>Blocchi · {simple158.status.requests||0}/{simple158.status.plannedRequests} stimati nella ripresa</small>}{!simple158.status.complete&&!simple158.status.suspended&&<div style={{marginTop:8}}><StopWork159 key={simple158.status.bookId} label="In parole semplici" title={simple158.status.title} done={simple158.status.done} total={simple158.status.total} onStop={mode=>simple158.stop(simple158.status.bookId,mode)}/></div>} {simple158.status.error&&<><small>{simple158.status.error}</small>{simple158.status.stopError162?<button type="button" onClick={()=>simple158.stop(simple158.status.bookId,simple158.status.stopError162).catch(e=>setError(e.message))}>Riprova interruzione</button>:<button type="button" onClick={()=>simple158.retry(simple158.status.bookId)}>{simple158.status.discarded162?'Ricomincia elaborazione':'Riprendi elaborazione'}</button>}</>}{simple158.status.complete&&simple158.status.unreadable?.length>0&&<small> Pagine senza testo disponibile: {simple158.status.unreadable.join(', ')}</small>}</div>}
      {queueNotice146&&<div role="status" className="sb-job146">{queueNotice146}<button onClick={()=>setQueueNotice146('')}>×</button></div>}
      {queuedPause146&&<button className="sb-job146" onClick={()=>setQueuedPause146(false)}>Riprova coda salvata</button>}

      {activeScreen === 'home' && (
        <HomeDashboardV16
          status={status} importing={importing} generating={generating} importLocked={processingBusy146} scannerLocked={scanLocked146} libraryItems={libraryItems} archivedScans={archivedScans}
          onImport={() => documentFileInputRef.current?.click()} onScanner={openScanner} onScannerArchive={openScannerArchive} onOpenOriginals={openOriginalHome} onOpenBook={openFromLibrary} onContinueBook={openContinueBook}
          onCategory={view => { setLibraryInitialView(view); navigateTo('library'); }}
          onViewAll={() => { setLibraryInitialView('all'); navigateTo('library'); }}
          onRecentScan={restoreScannerArchiveSelection}
          onOpenOriginal={item => openLibraryItem(item.id, { original:true, openReader:false })}
          documentData={documentData} sourceFormat={documentData?.sourceFormat} fileName={fileName} onCreateBook={generateBook} progressPercent={progressPercent}
          scanContent={scannerPanel} workPhase={workPhase} homeAction={homeAction}
          currentBookId={libraryId} acquisitionProgress={importAcquisition}
          resumeCandidate={resumeCandidate} resumeBusy={resumeBusy} geminiStalled={geminiStalled}
          resumeEdition={studyBook?.editionsV36?.complete===false
            ?studyBook.editionsV36:resumeCandidate?.edition||null}
          progressStudyBook={studyBook}
          onResumeProcessing={()=>generating ? navigateTo('studio') : void resumeFromHome()}
          onManualRecovery={()=>generating
            ? (geminiStalled ? requestActiveGeminiRecovery() : setStatus('Gemini sta già lavorando · nessuna richiesta duplicata'))
            : void resumeFromHome()}
        />
      )}

      {activeScreen === 'scans' && <ScannerArchive entries={archivedScans} busy={archiveBusy} onBack={goBack} onRestore={restoreScannerArchiveSelection} onDelete={deleteScannerArchiveSelection} onRenameCollection={renameScannerArchiveCollection} onRenamePhoto={renameScannerArchivePhoto} />}

      {activeScreen === 'library' && <LibraryScreen items={libraryItems} initialView={libraryInitialView} accessibility={accessibility} onOpenGlobal={(id,state)=>setGlobalReading152({id,state})} onRepeatVersion={chooseSavedVersion152}
        reworkCatalog={reworkCatalog} onBuildReworkedPdf={createReworkedPdf}
        onAccessReworkedPdf={accessReworkedPdf} onOpenBook={openFromLibraryCover} onDeleteBook={removeLibraryItem} onRenameBook={renameLibraryBook} onReprocessBook={reprocessLibraryItem} onRecoverOriginal={recoverSourceFromLibrary} processingStatus={status} processingProgress={progress} acquisitionProgress={importAcquisition} onSetCoverFile={chooseLibraryCover} onGenerateCover={findAndApplyLibraryCover} onResetCover={resetLibraryCover} onRefreshScans={refreshArchiveForLibrary}
        scannerProps={{ entries: archivedScans, busy: archiveBusy, onRestore: restoreScannerArchiveSelection, onDelete: deleteScannerArchiveSelection, onRenameCollection: renameScannerArchiveCollection, onRenamePhoto: renameScannerArchivePhoto }} />}
      {activeScreen === 'studio' && (
        <StudioScreen
          studyBook={precisionBook} fileName={fileName} onRenameBook={renameCurrentBook}
          sharedCover={bookCoverV145(libraryItems.find(item=>item.id===libraryId))}
          reduction={reduction} onReductionChange={changeReduction} reductionMeta={precisionBook?.precisionEdition}
          isOriginalOnly={!studyBook && Boolean(originalRecord?.id === libraryId && sourceFile)}
          sourceData={documentData} generating={generating} onPrepareOriginal={prepareOriginalForStudy}
          status={status} workPhase={workPhase} geminiStalled={geminiStalled}
          onResumeGemini={()=>void resumeGeminiEditions()}
          onRebalance={()=>void improveReductionV67()}
          originalRecord={originalRecord?.id === libraryId ? originalRecord : null}
          originalReading={originalReading} onCloseOriginalReader={() => setOriginalReading(false)}
          onOpenOriginalNative={openOriginalNative} accessibility={accessibility}
          scannedPhoto={documentData?.sourceFormat === 'scan' ? (archivedScans.find(page => documentData.scanArchivePhotoIds?.includes(page.id))?.blob || archivedScans.find(page => page.collection && fileName.startsWith(page.collection))?.blob || null) : null}
          availableOriginals={libraryItems.filter(item => item.metadata?.hasOriginal)}
          onChooseOriginal={item => openLibraryItem(item.id, { original: true, openReader: false })}
          onImportOriginal={() => documentFileInputRef.current?.click()}
          onRead={() => {
            if (!studyBook && originalRecord?.id === libraryId) { readOriginalFromBook(); return; }
            setStudyEntryMode('reader'); setStudyModeOpen(true);
          }}
          onStudy={() => { setStudyEntryMode('study'); setStudyModeOpen(true); }}
          onExport={(format, variant) => {
            if (!studyBook && originalRecord?.id === libraryId) {
              if (format === 'pdf-open' && variant === 'original') return openOriginalPdfFromBook();
              return exportOriginal(format);
            }
            return exportCurrentBook(format, variant);
          }}
        />
      )}

      {activeScreen === 'settings' && (
        <SettingsScreen
          settings={accessibility} onSettingsChange={updateAccessibility}
          profiles={profiles.length ? profiles : [activeProfile]} activeProfileId={activeProfileId}
          onProfileChange={id=>{if(processingBusy146){setError('Cambio profilo disponibile al termine del lavoro attivo.');return;}setActiveProfileId(id)}} onAddProfile={()=>processingBusy146?setError('Attendi il termine del lavoro per aggiungere un profilo.'):addProfile()}
        />
      )}

      <BottomNav active={activeScreen === 'settings' || activeScreen === 'scans' ? 'home' : activeScreen} onChange={screen => { if (screen === 'library') setLibraryInitialView('all'); navigateTo(screen); }} />
      <input ref={cameraFileInputRef} className="camera-fallback-input" type="file" accept="image/*" capture="environment" onChange={handleCameraFallback} />

      {openingBook145&&<div className="sb-opening145" role="status">Apertura di {openingBook145}…</div>}
      {cameraOpen && (
        <div className="camera-overlay sb-camera145" role="dialog" aria-modal="true" aria-label="Scanner pagina">
          <div className="camera-sheet">
            <div className="camera-header"><div><span className="eyebrow">SCANNER · PAGINA {scanPages.length + 1}</span><h2>Fotografa la pagina</h2></div><button type="button" className="camera-close" onClick={stopCamera}>×</button></div>
            <div className="camera-stage"><video ref={videoRef} playsInline muted onLoadedMetadata={() => setCameraReady(true)} /><div className={cameraFlash ? 'sb-camera-shutter active' : 'sb-camera-shutter'} aria-hidden="true"/></div>
            {cameraFeedback && <div role="status" className="sb-camera-captured">{cameraFeedback}</div>}
            <div className="sb-lenses145">
              {!(lens145.min<1||wide145)&&<small>Grandangolo non accessibile</small>}
              {(lens145.min<1||wide145)&&<button type="button" onClick={()=>void zoomCamera145(lens145.min<1?lens145.min:0.5)}>Grandangolo</button>}
              <button type="button" onClick={()=>void zoomCamera145(1)} aria-pressed={lens145.value===1}>1×</button>
              {lens145.max>1&&<input type="range" aria-label="Zoom fotocamera" min={Math.max(1,lens145.min)} max={lens145.max} step="0.1" value={Math.max(1,lens145.value)} onChange={e=>void zoomCamera145(Number(e.target.value))}/>}
            </div>
            <div className="camera-actions"><button type="button" className="secondary-button" onClick={stopCamera}>Fine foto</button><button type="button" className="capture-button" onClick={capturePhoto} disabled={!cameraReady || cameraCapturing}>{cameraCapturing ? 'Acquisizione…' : 'Scatta pagina'}</button></div>
          </div>
        </div>
      )}

      {globalReady152&&!globalReading152&&<button className="sb-job146" onClick={()=>setGlobalReading152(globalReady152)}>Sintesi generale pronta · Leggi e studia</button>}
      {globalJob152&&<GlobalChoiceV152 job={globalJob152} onConfirm={confirmSequence152} onCancel={()=>void cancelGlobal154()} onStop={stopGlobal159}/>}
      {globalReading152&&<GlobalReaderV152 key={globalReading152.id} id={globalReading152.id} state={globalReading152.state} accessibility={accessibility} onClose={()=>setGlobalReading152(null)}/>}
      {cropFile145&&<ScannerCropV145 file={cropFile145} onCancel={()=>setCropFile145(null)} onConfirm={async file=>{if(!await addScanPage(file,{precompressed:true}))throw Error('Foto non salvata. Riprova senza perdere il ritaglio.');setCropFile145(null);}}/>}

      {independent146&&<IndependentBookV146 key={independent146.record.id+':'+independent146.original} record={independent146.record} original={independent146.original} initialReader={independent146.openReader} cover={bookCoverV145(libraryItems.find(item=>item.id===independent146.record.id))} scannedPhoto={independent146.record.sourceData?.sourceFormat==='scan'?(archivedScans.find(p=>independent146.record.sourceData.scanArchivePhotoIds?.includes(p.id))?.blob||null):null} accessibility={accessibility} processingLabel={fileName||'Elaborazione'} processingPercent={progressPercent} queueCount={queueCount146} queueNotice={queueNotice146} onQueue={queueBook146} onRename={renameLibraryBook} onReformulated={()=>void refreshReworkCatalog()} onClose={()=>setIndependent146(null)} onHome={goHome} onLibrary={()=>{setIndependent146(null);setLibraryInitialView('all');navigateTo('library')}} onProcessing={()=>{setIndependent146(null);navigateTo('studio')}}/>}
      {!independent146&&studyModeOpen && precisionBook && (
        isExplainedBookV122(studyBook) && studyEntryMode==='reader'
          ? <ExplainedReaderV122 accessibility={accessibility} book={precisionBook} bookId={libraryId}
              bookTitle={fileName} chapterIndex={selectedChapter}
              onStudy={()=>setStudyEntryMode('study')}
              onReformulated={()=>void refreshReworkCatalog()}
              onClose={()=>setStudyModeOpen(false)}/>
          : <StudyMode
              book={studyToolBook} sourceBook={studyBook} originalFile={sourceFile}
              bookTitle={fileName} bookId={libraryId} initialMode={studyEntryMode}
              chapterIndex={Math.min(selectedChapter,
                Math.max(0,(studyToolBook?.chapters?.length||1)-1))}
              onChapterChange={setSelectedChapter}
              onRead={isExplainedBookV122(studyBook)?
                ()=>setStudyEntryMode('reader'):undefined}
              dsaMode={dsaMode} accessibility={accessibility}
              onClose={()=>setStudyModeOpen(false)}
            />
      )}
    </main>
  );
}
