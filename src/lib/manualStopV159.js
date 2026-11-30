const KEY='studybook:manual-deep-pause159';
export function pausedDeep159(id,storage=globalThis.localStorage){if(!id)return false;try{return JSON.parse(storage.getItem(KEY)||'{}')[id]===true;}catch{return false;}}
export function setPausedDeep159(id,value,storage=globalThis.localStorage){if(!id)return;const map=JSON.parse(storage.getItem(KEY)||'{}');if(value)map[id]=true;else delete map[id];storage.setItem(KEY,JSON.stringify(map));}
export const deepBaselineKey159=id=>'studybook:deep-baseline159:'+id;
export const simpleBaselineKey159=id=>'studybook:simple-baseline159:'+id;
