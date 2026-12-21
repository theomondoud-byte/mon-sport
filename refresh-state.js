// Ne retenir une ancienne rencontre que si sa source n'a pas répondu.
// Une réponse vide valide doit pouvoir retirer un match annulé.
export const MAX_AGE=3*86400000;
export const sourceOf=event=>event.id?.startsWith('wr-')?'wr:'+event.favorite:event.leaguePath;
const eventId=event=>JSON.stringify([sourceOf(event),event.favorite,event.id]);
export function reconcileResults(previous,current,failed,lastSuccess,now=Date.now()){
 const fresh=new Map(current.map(row=>[eventId(row),row]));
 for(const old of previous){
  const key=eventId(old),seen=old.observedAt||lastSuccess;
  if(fresh.has(key)||!failed.has(sourceOf(old))||!seen||now-seen>MAX_AGE)continue;
  fresh.set(key,{...old,observedAt:seen,retained:true});
 }
 return [...fresh.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
export function readSnapshot(storage,key,selection,now=Date.now()){
 try{
  const data=JSON.parse(storage.getItem(key));
  if(!data||data.selection!==selection||!Number.isFinite(data.saved)||now-data.saved>MAX_AGE)return null;
  if(![data.matches,data.individualResults,data.news].every(Array.isArray))return null;
  for(const field of ['matches','individualResults']){
   // Avant la première réponse, un score en cache n'est pas un direct confirmé.
   data[field]=data[field].filter(row=>!row.retained||now-row.observedAt<=MAX_AGE)
    .map(row=>({...row,retained:true,observedAt:row.observedAt||data.saved}));
  }
  return data;
 }catch{return null;}
}
