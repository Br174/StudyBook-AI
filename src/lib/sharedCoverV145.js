// LAB145 shared cover identity: never match unrelated books by title.
export function coverKeyV145(item){
 if(!item||item.sourceData?.sourceFormat==='scan'||item.metadata?.sourceFormat==='scan')return null;
 const fp=item.sourceData?.originalFingerprint||item.sourceData?.canonicalBookMap?.originalFingerprint||item.studyBook?.canonicalBookMap?.originalFingerprint||item.metadata?.sourceFingerprint;
 return JSON.stringify([item.profileId||'default',/^[a-f0-9]{64}$/i.test(fp||'')?'sha256:'+fp.toLowerCase():'id:'+item.id]);
}
export function bookCoverV145(item){return item?.sharedCoverV145||item?.coverCustom||item?.coverOriginal||item?.coverAI||item?.coverUrl||item?.metadata?.coverUrl||null;}
export function resolveSharedCoversV145(items,choices=[]){
 const registry=new Map(choices.map(c=>[c.id,c.src]));
 const inherited=new Map();
 for(const item of items){
  const key=coverKeyV145(item);if(!key)continue;
  const src=bookCoverV145(item);if(!src)continue;
  const rank=item.coverCustom?3:item.coverOriginal?2:1;
  const before=inherited.get(key);
  if(!before||rank>before.rank||(rank===before.rank&&String(item.updatedAt)>before.date))
   inherited.set(key,{src,rank,date:String(item.updatedAt)});
 }
 return items.map(item=>{const key=coverKeyV145(item);return key?{...item,sharedCoverV145:registry.get(key)||inherited.get(key)?.src||null,explicitSharedCoverV145:registry.has(key)}:item;});
}
