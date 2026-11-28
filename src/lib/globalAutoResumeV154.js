export function globalPauseLabelV154(pause){
 const date=Date.parse(pause?.retryAt||'');
 if(!Number.isFinite(date))return '';
 return new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(date);
}
export function globalPauseErrorV154(pause,stage){
 const stamp=globalPauseLabelV154(pause);
 const names={'daily':'Quota giornaliera Gemini esaurita','requests-minute':'Limite richieste al minuto','tokens-minute':'Limite token al minuto','overload':'Gemini temporaneamente occupato','billing':'Limite amministrativo Gemini','no-free-allocation':'Quota gratuita non disponibile',unknown:'Limite Gemini temporaneo'};
 return Object.assign(Error((names[pause?.kind]||names.unknown)+(stamp?'. Ripresa automatica prevista il '+stamp+' (ora italiana; '+(pause.estimated?'attesa stimata dall’app':'indicazione Gemini')+').':'. Verifica del servizio necessaria.')),{code:'GLOBAL_PROVIDER_PAUSE',stage,pause,status:pause?.httpStatus});
}
export function globalWakeDelayV154(pause,{now=Date.now(),visible=true,busy=false}={}){
 const until=Date.parse(pause?.retryAt||'');
 if(pause?.automatic!==true||!Number.isFinite(until))return null;
 if(until>now)return Math.min(until-now,2147483647);
 return visible&&!busy?0:2500;
}
// One scheduled owner; foreground lifecycle events recheck the same deadline.
export function scheduleGlobalWakeV154(pause,{resume,visible=()=>true,busy=()=>false,now=Date.now,arm=setTimeout,disarm=clearTimeout}={}){
 let timer=null,stopped=false,fired=false;
 function wake(){
  if(stopped||fired)return;
  if(timer!==null){disarm(timer);timer=null;}
  const delay=globalWakeDelayV154(pause,{now:now(),visible:visible(),busy:busy()});
  if(delay===null)return;
  if(delay===0){fired=true;void resume();return;}
  timer=arm(wake,delay);
 }
 return {start:wake,wake,stop(){stopped=true;if(timer!==null)disarm(timer);timer=null;}};
}
