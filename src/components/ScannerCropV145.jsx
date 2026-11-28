import {useEffect,useRef,useState} from 'react';
import {fullQuadV145,validQuadV145,rectifyScanV145,canvasBlobV145} from '../lib/scannerGeometryV145.js';
export default function ScannerCropV145({file,onCancel,onConfirm}){
 const [url,setUrl]=useState(''),[size,setSize]=useState(null),[quad,setQuad]=useState(fullQuadV145),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [rotated,setRotated]=useState(null),img=useRef(null),frame=useRef(null),drag=useRef(null);
 useEffect(()=>{const u=URL.createObjectURL(rotated||file);setUrl(u);setSize(null);setQuad(fullQuadV145());return()=>URL.revokeObjectURL(u)},[file,rotated]);
 function move(e){
  if(drag.current===null||!frame.current)return;
  const r=frame.current.getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n));
  const p={x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)};
  const i=drag.current;setQuad(old=>{const next=old.map((a,j)=>i===j?p:a);return validQuadV145(next)?next:old;});
 }
 async function rotate(){
  if(!img.current||!size||busy)return;setBusy(true);
  try{const c=document.createElement('canvas');c.width=size.h;c.height=size.w;const ctx=c.getContext('2d');ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(img.current,0,0);setRotated(await canvasBlobV145(c));}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 async function confirm(){
  if(!size||busy)return;setBusy(true);setError('');
  try{const blob=await rectifyScanV145(img.current,quad);await onConfirm(new File([blob],file.name||'scan.jpg',{type:'image/jpeg'}));}
  catch(e){setError(e.message||'Ritaglio non riuscito')}finally{setBusy(false)}
 }
 return <div className="sb-crop145" role="dialog" aria-modal="true" aria-label="Ritaglia fotografia">
  <header><strong>Regola i quattro angoli</strong><button type="button" disabled={busy} onClick={onCancel}>×</button></header>
  <div className="sb-crop145-stage">
   <div ref={frame} className="sb-crop145-frame" style={size?{width:'min(100%, '+(size.w/size.h*60)+'dvh)',aspectRatio:size.w+'/'+size.h}:{visibility:'hidden'}} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
    <img ref={img} src={url} draggable={false} alt="Fotografia da ritagliare" onLoad={e=>setSize({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})}/>
    {size&&<><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={'M0 0H100V100H0Z M'+quad.map(p=>p.x*100+' '+p.y*100).join(' L')+' Z'} fill="rgba(0,0,0,.5)" fillRule="evenodd"/><polygon points={quad.map(p=>p.x*100+','+p.y*100).join(' ')} fill="none" stroke="#43b6ff" strokeWidth=".7"/></svg>
    {quad.map((p,i)=><button key={i} type="button" aria-label={'Angolo '+(i+1)} className="sb-crop145-handle" style={{left:p.x*100+'%',top:p.y*100+'%'}} disabled={busy} onPointerDown={e=>{e.preventDefault();drag.current=i;e.currentTarget.setPointerCapture(e.pointerId)}}/>)}</>}
   </div>
  </div>
  <p>Seleziona soltanto la zona da leggere. L'OCR partirà dopo la conferma.</p>{error&&<p role="alert">{error}</p>}
  <footer><button disabled={busy} onClick={onCancel}>Rifai foto</button><button disabled={busy||!size} onClick={rotate}>Ruota</button><button disabled={busy||!size} onClick={()=>setQuad(fullQuadV145())}>Intera foto</button><button disabled={busy||!size} onClick={confirm}>{busy?'Ritaglio…':'Conferma'}</button></footer>
 </div>
}
