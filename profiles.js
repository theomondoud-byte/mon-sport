// Un registre local, sans identifiant public. Une écriture unique valide à la fois
// le nom, les favoris et le profil actif. Aucun profil n'est transmis au relais.
import {DEFAULT_FAVORITES,MAX_FAVORITES,SELECTION_KEY,readSelection,favoritesFromTokens,parseShareParam} from './catalog.js?v=20.1.1';
export const PROFILE_KEY='lepique-profiles-v1';
export const MAX_PROFILES=10;
const tokens=list=>list.map(f=>f.id);
const initial=(list=DEFAULT_FAVORITES)=>({active:'first',profiles:[{id:'first',name:'Mon profil',ids:tokens(list)}]});
const cleanName=name=>String(name||'').trim().replace(/\s+/g,' ').slice(0,24);
export const profileKey=(id,key)=>id==='first'?key:key+':'+id;
export const readKey=id=>profileKey(id,'monsport-read-v1');
export const feedKey=id=>profileKey(id,'lepique-feed-v1');
const languageKey=id=>profileKey(id,'lepique-english-v1');
export const compactKey=id=>profileKey(id,'lepique-compact-v1');
export const snapshotKey=id=>profileKey(id,'monsport-snapshot-v1');
export const countLabel=n=>n+' favori'+(n===1?'':'s');

export function openProfiles(storage,shared=''){
 let raw=null,state,warning='';
 const legacy=readSelection(storage);
 try{
  raw=storage.getItem(PROFILE_KEY);
  if(raw!==null){
   const data=JSON.parse(raw);
   if(!Array.isArray(data?.profiles)||data.profiles.length>MAX_PROFILES||
    !data.profiles.some(p=>p.id===data.active)||data.profiles.some(p=>!p.name||!p.id||
     !Array.isArray(p.ids)||!favoritesFromTokens(p.ids).length))throw Error();
   state=data;
  }
 }catch{
  warning=raw===null?'Stockage indisponible. Tes choix ne pourront pas être enregistrés.':
   'Les profils enregistrés sont illisibles. Ils ont été conservés sans modification.';
 }
 const firstVisit=!state&&!legacy?.length;
 state??=initial(legacy?.length?legacy:DEFAULT_FAVORITES);
 const current=state.profiles.find(p=>p.id===state.active);
 const imported=parseShareParam(shared);
 let pending=null,adopted=false;
 if(imported.length&&firstVisit&&!warning){
  const next=initial(imported);
  try{
   const json=JSON.stringify(next);
   storage.setItem(PROFILE_KEY,json);raw=json;
   state=next;adopted=true;
  }catch{warning='Enregistrement impossible. La sélection du lien reste disponible dans cette page.';}
 }
 if(!adopted&&imported.length&&JSON.stringify(tokens(imported))!==JSON.stringify(current.ids))pending=imported;
 const profile=state.profiles.find(p=>p.id===state.active);
 return {state,profile,raw,warning,pending,adopted,welcome:firstVisit&&!adopted&&!pending,
  favorites:favoritesFromTokens(profile.ids)};
}

// Refuser une écriture obsolète si un autre onglet a modifié la liste.
export function saveProfileChange(storage,session,{action,id,name,list}){
 const {state,profile}=session;
 const profiles=state.profiles.map(p=>({...p}));
 let active=state.active;
 if(action==='switch'){
  if(!profiles.some(p=>p.id===id))throw Error('Profil introuvable.');
  active=id;
 }else if(action==='delete'){
  if(profiles.length===1)throw Error('Conserve au moins un profil.');
  profiles.splice(profiles.findIndex(p=>p.id===active),1);
  active=profiles[0].id;
 }else if(['create','edit'].includes(action)){
  const create=action==='create';
  if(create&&profiles.length>=MAX_PROFILES)throw Error('Les 10 profils sont déjà utilisés.');
  const label=cleanName(name);
  if(!label)throw Error('Donne un nom au profil.');
  if(profiles.some(p=>(create||p.id!==active)&&p.name.localeCompare(label,'fr',{sensitivity:'base'})===0))
   throw Error('Ce nom est déjà pris. Choisis un autre nom.');
  if(!list?.length||list.length>MAX_FAVORITES||favoritesFromTokens(tokens(list)).length!==list.length)
   throw Error('Choisis entre 1 et 40 favoris distincts.');
  if(create){
   active=crypto.randomUUID();
   profiles.push({id:active,name:label,ids:tokens(list)});
  }else Object.assign(profiles.find(p=>p.id===active),{name:label,ids:tokens(list)});
 }else throw Error('Modification inconnue.');
 if(session.warning&&session.raw!==null)throw Error(session.warning);
 const unavailable='Enregistrement impossible. Vérifie le stockage du navigateur ou partage ta sélection par lien.';
 let stored;
 try{stored=storage.getItem(PROFILE_KEY);}catch{throw Error(unavailable);}
 if(stored!==session.raw)throw Error('Profils modifiés dans un autre onglet. Recharge la page avant de continuer.');
 try{storage.setItem(PROFILE_KEY,JSON.stringify({active,profiles}));}catch{throw Error(unavailable);}
 // Nettoyage seulement après la réussite de la sauvegarde.
 try{
  storage.removeItem(SELECTION_KEY);
  if(action==='delete'){
   storage.removeItem(readKey(profile.id));storage.removeItem(snapshotKey(profile.id));
   storage.removeItem(feedKey(profile.id));storage.removeItem(compactKey(profile.id));storage.removeItem(languageKey(profile.id));
  }
 }catch{}
}
