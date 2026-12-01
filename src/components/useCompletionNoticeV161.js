import {useEffect} from 'react';

// Only the transient notification is dismissed; persisted jobs and pages are untouched.
export const SIMPLE_COMPLETION_NOTICE_MS=3000;
export function useCompletionNoticeV161(status,setStatus){
 useEffect(()=>{
  if(!status?.complete||status.running||status.error||status.suspended)return;
  const timer=setTimeout(()=>{
   // An older timer must never clear a newer book's progress, pause or error.
   setStatus(current=>current===status?null:current);
  },SIMPLE_COMPLETION_NOTICE_MS);
  return ()=>clearTimeout(timer);
 },[status,setStatus]);
}
