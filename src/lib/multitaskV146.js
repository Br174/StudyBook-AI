// Independent view identity. Processing callbacks never receive these records.
export function readingRouteV146({busy,activeId,id,original=false,hasBook=true}){
 if(!id)return 'missing';
 if(!busy)return 'normal';
 return id===activeId&&!original&&hasBook?'processing':'independent';
}
export function enqueueBookV146(queue,item){
 if(!item?.id||!item.profileId)return queue;
 if(queue.some(x=>x.id===item.id&&x.profileId===item.profileId))return queue;
 return [...queue,{id:item.id,profileId:item.profileId}];
}
export function nextQueuedBookV146(queue,{busy,activeIncomplete,profileId}){
 return busy||activeIncomplete?null:queue.find(x=>x.profileId===profileId)||null;
}
export function removeQueuedBookV146(queue,item){
 return queue.filter(x=>x.id!==item.id||x.profileId!==item.profileId);
}
