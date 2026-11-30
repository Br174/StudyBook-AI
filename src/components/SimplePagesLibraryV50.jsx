import {bookCoverV145} from '../lib/sharedCoverV145.js';
import {useEffect,useState} from 'react';
import {listSimplePagesV50} from '../lib/simplePagesStoreV50.js';
import {simpleBookPages159,exportSimpleBook159} from '../lib/simpleBookV159.js';
import SimpleBookReader159 from './SimpleBookReaderV159.jsx';
export default function SimplePagesLibraryV50({items=[],accessibility}){
  const [reader,setReader]=useState(null),[pdfProgress,setPdfProgress]=useState('');
  const [books,setBooks]=useState([]),[selected,setSelected]=useState('');
  const [pages,setPages]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0);
  useEffect(()=>{let timer;const saved=()=>{clearTimeout(timer);timer=setTimeout(()=>setRevision(n=>n+1),300);};window.addEventListener('studybook-simple-saved',saved);return()=>{clearTimeout(timer);window.removeEventListener('studybook-simple-saved',saved);};},[]);
  useEffect(()=>{
    let active=true;
    void Promise.all(items.map(async b=>({id:b.id,title:b.fileName||'StudyBook',count:(await listSimplePagesV50(b.id)).length})))
      .then(list=>{if(active)setBooks(list.filter(x=>x.count));})
      .catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[items,revision]);
  useEffect(()=>{
    let active=true;setError('');if(!selected)setPages([]);
    if(selected)void listSimplePagesV50(selected).then(rows=>simpleBookPages159(selected,rows)).then(rows=>{if(active)setPages(rows);})
      .catch(e=>{if(active)setError(e.message);});
    return ()=>{active=false;};
  },[selected,revision]);
  const selectedBook=books.find(b=>b.id===selected);
  async function pdf(selectedPages){
    setBusy(true);setError('');
    try{await exportSimpleBook159(selected,selectedBook?.title||'StudyBook',selectedPages,accessibility,{onProgress:setPdfProgress});}
    catch(e){setError(e.message||'Esportazione non riuscita.');}
    finally{setBusy(false);setPdfProgress('');}
  }
  const deepPages=pages.filter(p=>!String(p.label).includes(' · Sintesi generale')),globalPages=pages.filter(p=>String(p.label).includes(' · Sintesi generale'));
  if(reader)return <><SimpleBookReader159 id={selected+(reader.global?':global':':deep')} title={selectedBook?.title||'Libro'} records={reader.global?globalPages:deepPages} accessibility={accessibility} initialStudy={reader.study} onClose={()=>setReader(null)} onPdf={()=>void pdf(reader.global?globalPages:deepPages)}/>{pdfProgress&&<p role="status">{pdfProgress}</p>}{error&&<p role="alert">{error}</p>}</>;
  return <section className="sb-simple-library" aria-label="Archivio In parole semplici">
    {!selected?<><h2>In parole semplici</h2>
      <p>Una sola spiegazione conservata per pagina, sempre l'ultima completata.</p>
      {books.length?books.map(b=><button type="button" className="sb-simple-library-item" key={b.id}
        onClick={()=>setSelected(b.id)}>{bookCoverV145(items.find(item=>item.id===b.id))&&<img className="sb-shared-cover145" src={bookCoverV145(items.find(item=>item.id===b.id))} alt=""/>}<strong>{b.title}</strong><span>{b.count} pagine salvate ›</span></button>)
        :<p>Nessuna pagina salvata. Apri un libro e premi «In parole semplici».</p>}
    </>:<>
      <button type="button" className="sb-simple-library-back" onClick={()=>setSelected('')}>← Torna ai libri</button>
      <h2>{selectedBook?.title||'Libro'} · In parole semplici</h2>
      {deepPages.length>0&&<article className="sb-rework-book-card"><strong>Il tuo libro di studio · In parole semplici</strong><p>{deepPages.length} pagine salvate dal riassunto al 50%</p><button onClick={()=>setReader({study:false})}>Leggi dal telefono</button><button onClick={()=>setReader({study:true})}>Studia dal telefono</button><button disabled={busy} onClick={()=>void pdf(deepPages)}>Scarica PDF</button></article>}
      {globalPages.length>0&&<article className="sb-rework-book-card"><strong>In parole semplici · Sintesi generale</strong><p>{globalPages.length} pagine salvate</p><button onClick={()=>setReader({global:true,study:false})}>Leggi dal telefono</button><button onClick={()=>setReader({global:true,study:true})}>Studia dal telefono</button><button disabled={busy} onClick={()=>void pdf(globalPages)}>Scarica PDF</button></article>}
      {pdfProgress&&<p role="status">{pdfProgress}</p>}
      {pages.length>0&&<button type="button" className="sb-simple-library-export" disabled={busy}
        onClick={()=>void pdf(pages)}>Esporta tutte le pagine in PDF</button>}
      {pages.some(p=>String(p.label).includes(' · Sintesi generale'))&&pages.some(p=>!String(p.label).includes(' · Sintesi generale'))&&<button type="button" className="sb-simple-library-export" disabled={busy} onClick={()=>void pdf(pages.filter(p=>!String(p.label).includes(' · Sintesi generale')))}>PDF completo dal riassunto al 50%</button>}
      {pages.map(p=><details className="sb-simple-library-page" key={p.key}>
        <summary>Pagina {p.label} · {new Date(p.savedAt).toLocaleDateString('it-IT')}</summary>
        <article style={{whiteSpace:'pre-wrap'}}>{p.text}</article>
        <button type="button" disabled={busy} onClick={()=>void pdf([p])}>PDF di questa pagina</button>
      </details>)}
    </>}
    {error&&<p role="alert" className="sb-simple-live-error">{error}</p>}
  </section>;
}
