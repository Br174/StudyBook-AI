import {Capacitor,registerPlugin} from '@capacitor/core';
import {speakStudyText,stopStudySpeech,registerBookSpeechStopV151} from './studySpeech.js';
const Native=registerPlugin('StudyBookSpeech');
let state={owner:'',mode:'',label:'',playing:false,error:''},serial=0,background=false;
const subscribers=new Set();
const publish=patch=>{state={...state,...patch};for(const fn of subscribers)fn(state);};
export const voiceStateV151=()=>state;
export function observeVoiceV151(fn){subscribers.add(fn);fn(state);return()=>subscribers.delete(fn);}
const isNative=()=>Capacitor.isNativePlatform()&&Capacitor.getPlatform()==='android';
let listener=null;
async function ensureListener(){
 if(!listener)listener=Native.addListener('speechState',event=>{
  if(event.token!==state.token)return;
  publish({playing:!!event.playing,label:event.label??state.label,error:event.error||''});
 }).catch(error=>{listener=null;throw error;});
 await listener;
}
export async function stopBookVoiceV151(){
 ++serial;publish({playing:false,error:''});
 if(isNative())await Native.stop().catch(()=>{});
 else await stopStudySpeech({skipBook:true});
}
registerBookSpeechStopV151(()=>stopBookVoiceV151());
export function leaveBookVoiceV151(owner){
 if(state.owner===owner&&state.playing&&!background)void stopBookVoiceV151();
}
export function stopWhenLeavingV151(){
 if(state.playing&&!background)void stopBookVoiceV151();
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWhenLeavingV151();});
export async function startBookVoiceV151({owner,mode,queue,background:keep=false,title='StudyBook AI'}){
 if(!queue.length)return;
 await stopStudySpeech();
 const token=String(++serial);
 background=!!keep;
 publish({token,owner,mode,label:queue[0].label,playing:true,error:''});
 try{
  if(isNative()){
   await ensureListener();
   if(String(serial)!==token)return;
   await Native.start({token,mode,queue,background,title});
  }else{
   for(const entry of queue){
    if(String(serial)!==token)break;
    publish({label:entry.label});
    const ok=await speakStudyText(entry.text,{skipBook:true,onError:error=>publish({error})});
    if(!ok)break;
   }
   if(String(serial)===token)publish({playing:false});
  }
 }catch(e){if(String(serial)===token)publish({playing:false,error:e?.message||'Lettura vocale non disponibile.'});}
}
