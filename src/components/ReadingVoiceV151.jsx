import React,{useEffect,useState} from 'react';
import {StudySoundIcon} from './StudyUiIcons.jsx';
import {observeVoiceV151,voiceStateV151,leaveBookVoiceV151,stopBookVoiceV151,startBookVoiceV151} from '../lib/bookSpeechV151.js';
import {wordsV151,readingQueueV151} from '../lib/readingVoicePolicyV151.js';
export function useReadingVoiceV151(owner){
 const [state,setState]=useState(voiceStateV151);
 useEffect(()=>{const off=observeVoiceV151(setState);return()=>{off();leaveBookVoiceV151(owner);};},[owner]);
 return state;
}
export function VoiceButtonV151({playing,onClick,disabled=false}){
 return <button type="button" className="sb-voice151" disabled={disabled} aria-label={playing?'Interrompi lettura vocale':'Avvia lettura vocale'} title={playing?'Interrompi lettura':'Leggi ad alta voce'} onClick={onClick}>{playing?<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>:<StudySoundIcon size={23}/>}</button>;
}
// Use the actual displayed word, not a substring search (repeated terms are safe).
export function VoiceWordsV151({text,base=0,selected=-1,onSelect}){
 const value=String(text??'');let cursor=0;const nodes=[];
 for(const w of wordsV151(value)){
  if(w.offset>cursor)nodes.push(value.slice(cursor,w.offset));
  const offset=base+w.offset;
  nodes.push(<span key={w.offset} className={selected===offset?'sb-voice-word151 sb-voice-selected151':'sb-voice-word151'} onClick={()=>onSelect?.(offset)}>{w.text}</span>);
  cursor=w.offset+w.text.length;
 }
 if(cursor<value.length)nodes.push(value.slice(cursor));
 return <>{nodes}</>;
}
export function toggleVoiceV151({state,owner,mode,items,label,offset,settings,title}){
 if(state.playing&&state.owner===owner&&state.mode===mode){void stopBookVoiceV151();return;}
 const queue=readingQueueV151(mode,items,label,offset,settings?.voiceContinuous===true);
 if(queue.length)void startBookVoiceV151({owner,mode,queue,background:settings?.voiceBackground===true,title});
}
