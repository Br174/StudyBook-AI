import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
export default function StopWork159({label,onStop,disabled=false,done,total,title}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const ref=useRef(null);
 useEffect(()=>{if(open&&ref.current&&!ref.current.open)ref.current.showModal();},[open]);
 async function choose(mode){setBusy(true);setError('');try{await onStop(mode);setOpen(false);}catch(e){setError(e.message||'Interruzione non riuscita.');}finally{setBusy(false);}}
 return <><button type="button" className="sb-stop159" disabled={disabled} onClick={()=>setOpen(true)}>Interrompi elaborazione</button>
 {open&&createPortal(<dialog ref={ref} className="sb-stop-dialog159" aria-label="Interrompi elaborazione" onCancel={e=>{e.preventDefault();if(!busy)setOpen(false);}}>
 <h2>Interrompere {label}?</h2>{title&&<p><strong>{title}</strong></p>}{Number.isFinite(done)&&total>0&&<p>{done}/{total} pagine elaborate.</p>}<p>Le altre versioni e il libro originale non saranno eliminati.</p>
 <button type="button" disabled={busy} onClick={()=>void choose('keep')}>Interrompi e conserva il lavoro</button>
 <button type="button" disabled={busy} className="sb-stop159" onClick={()=>{if(window.confirm('Eliminare soltanto il lavoro di questa elaborazione? Le altre versioni rimarranno intatte.'))void choose('discard');}}>Interrompi ed elimina il lavoro</button>
 <button type="button" disabled={busy} onClick={()=>setOpen(false)}>Continua elaborazione</button>
 {busy&&<p role="status">Interruzione e salvataggio in corso…</p>}{error&&<p role="alert">{error}</p>}</dialog>,document.body)}</>;
}
