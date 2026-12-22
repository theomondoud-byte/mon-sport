// Les médias d'une publication publique sont résolus uniquement à la lecture.
// Ne jamais injecter de HTML ni transformer une URL arbitraire en lecteur intégré.
export const isVideoUrl=url=>/^https:\/\/(?:video\.twimg\.com|fred-x\.global\.ssl\.fastly\.net)\/[\w/%.~-]+\.mp4(?:\?[^\s"<>]*)?$/i.test(String(url||''));
const photo=url=>/^https:\/\/pbs\.twimg\.com\/[\w/%.~-]+(?:\?[^\s"<>]*)?$/i.test(String(url||''))?url:'';
function mediaItem(item){
 const src=item?.src||item?.url;
 if(['photo','img'].includes(item?.type)&&photo(src))return {type:'img',src};
 if(!['video','gif','animated_gif'].includes(item?.type))return null;
 const choices=(Array.isArray(item.variants)?item.variants:[]).filter(v=>isVideoUrl(v?.url)).sort((a,b)=>a.bitrate-b.bitrate);
 const video=choices.filter(v=>v.bitrate>0&&v.bitrate<=2200000).at(-1)?.url||choices[0]?.url||src;
 return isVideoUrl(video)?{type:'video',src:video,poster:photo(item.poster||item.thumbnail_url)}:null;
}
export function normalizeMedia(data){
 const tweet=data?.tweet;
 const parts=Array.isArray(data)?data:tweet?.media?.all||data?.media_extended||data?.media;
 const media=Array.isArray(parts)?parts.map(mediaItem).filter(Boolean).slice(0,5):[];
 const handle=tweet?.author?.screen_name||data?.user_screen_name;
 return {media,name:tweet?.author?.name||data?.user_name||data?.name||'',handle:handle?'@'+handle:data?.handle||''};
}
export async function lookupMedia(ids,cache,{relay,fetchFn=fetch,available=()=>true}={}){
 const missing=[...new Set(ids)].filter(id=>/^\d{10,20}$/.test(id)&&!cache.get(id)?.media?.length).slice(0,12);
 if(!missing.length)return;
 try{
  const result=await relay(missing);
  for(const id of missing){
   const record=normalizeMedia(result?.[id]);
   if(record.media.length)cache.set(id,record);
  }
 }catch{/* Le relais peut être indisponible ou renvoyer une liste vide. */}
 const queue=missing.filter(id=>!cache.get(id)?.media?.length);
 async function next(){
  while(queue.length&&available()){
   const id=queue.shift();
   for(const base of ['https://api.fxtwitter.com/status/','https://api.vxtwitter.com/Twitter/status/']){
    if(!available())return;
    try{
     const response=await fetchFn(base+id,{signal:AbortSignal.timeout(5500),referrerPolicy:'no-referrer',credentials:'omit'});
     if(!response.ok)continue;
     const record=normalizeMedia(await response.json());
     if(record.media.length){cache.set(id,record);break;}
    }catch{/* Lien vers l'original disponible, nouvelle tentative à la réouverture. */}
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(queue.length,3)},next));
}
