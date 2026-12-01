import {listSimplePagesV50,restoreSimpleEdition159} from './simplePagesStoreV50.js';
import {loadResumeState} from './resumeStore.js';
import {simpleBaselineKey159} from './manualStopV159.js';

// Persist intention, abort and wait for the last writer before touching the archive.
export async function settleSimpleStop162({id,mode,active,update,describe}){
 if(!id||!['keep','discard'].includes(mode))throw Error('Interruzione non valida.');
 update(rows=>rows.map(x=>x.id===id?{...x,manual:true,userPaused159:true,done:false,retryAt:0,stopPending162:mode}:x));
 const lock=active.current;
 if(lock?.id===id){lock.controller.abort();await lock.finished;}
 if(mode==='discard'){
  const baseline=await loadResumeState(simpleBaselineKey159(id));
  const current=(await listSimplePagesV50(id)).filter(x=>!String(x.label).includes(' · Sintesi generale'));
  if(!baseline&&current.length)throw Error('Backup precedente non disponibile: pagine conservate per sicurezza.');
  if(baseline)await restoreSimpleEdition159(id,baseline.rows||[]);
 }
 const info=await describe(id);
 const status={...info,bookId:id,running:false,complete:false,suspended:true,discarded162:mode==='discard',error:mode==='discard'?'Elaborazione corrente eliminata. Le altre versioni sono conservate.':'Elaborazione sospesa. Pagine salvate conservate.'};
 // Keep rollback boundary until a successful completion; cancellation is idempotent.
 update(rows=>rows.map(x=>x.id===id?{...x,manual:true,userPaused159:true,done:false,retryAt:0,stopPending162:null,pausedStatus162:status}:x));
 return status;
}
