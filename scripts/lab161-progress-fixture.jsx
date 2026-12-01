import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useCompletionNoticeV161} from '../src/components/useCompletionNoticeV161.js';
function Fixture(){
 const [status,setStatus]=useState(null);
 useCompletionNoticeV161(status,setStatus);
 useEffect(()=>{window.setNotice161=setStatus;window.fixtureReady161=true;return()=>{delete window.setNotice161;};},[]);
 return <main><h1>Libreria</h1>{status&&<div role="status">{status.title} · {status.done}/{status.total} · {status.complete?'Completato':status.running?'Elaborazione automatica':'In attesa'}{status.error&&<button>Riprendi</button>}</div>}<div data-testid="saved-book">55 pagine salvate</div></main>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Fixture/></React.StrictMode>);
