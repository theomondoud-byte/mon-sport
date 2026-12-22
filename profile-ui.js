import {DEFAULT_FAVORITES,isDefaultSelection,parseShareParam,shareParam,favoriteFromToken,customFavorite,MAX_FAVORITES} from './catalog.js?v=20.1.1';
import {MAX_PROFILES,countLabel,saveProfileChange} from './profiles.js?v=20.1.1';
import {renderFavoritesEditor,renderResults,renderProfiles} from './favorites-editor.js?v=20.1.1';

export function profileControls({session,storage,esc,render,open,close}){
 const {profile,favorites}=session;
 let onboarding=false;
 let draft=[...favorites],name=profile.name,creating=false,editingName=false;
 let query='',sport='',limit=12,status='',error='',shared=session.pending,notice=session.adopted;
 const dirty=()=>creating||name!==profile.name||JSON.stringify(draft.map(f=>f.id))!==JSON.stringify(profile.ids);
 const allowDiscard=()=>!dirty()||confirm('Abandonner les modifications en attente ?');
 const reset=()=>{
  onboarding=false;draft=[...favorites];name=profile.name;creating=false;editingName=false;
  query='';sport='';limit=12;status='';error='';
 };
 const start=(list,newProfile=false,first=false)=>{
  if(!allowDiscard())return;
  reset();draft=[...list];creating=newProfile;onboarding=first;
  if(creating)name='';
  open();
  if(creating)document.querySelector('#profileName')?.focus();
 };
 window.addEventListener('hashchange',()=>{
  const token=new URLSearchParams(location.hash.slice(1)).get('f');
  if(!token)return;
  const list=parseShareParam(token);
  if(!list.length)return;
  shared=list;notice=false;
  history.replaceState(null,'',location.pathname);
  render();window.scrollTo({top:0});
 });
 let leaving=false;
 window.addEventListener('beforeunload',event=>{
  if(!dirty()||leaving)return;
  event.preventDefault();event.returnValue=true;
 });
 function commit(change){
  try{
   saveProfileChange(storage,session,change);
   leaving=true;
   location.replace(location.pathname);
  }catch(e){
   error=e.message;render();window.scrollTo({top:0});
  }
 }
 function banner(page){
  let html='';
  if(session.warning||error)html+='<p class="connection-notice" role="alert">'+esc(error||session.warning)+'</p>';
  if(shared){
   const names=shared.slice(0,4).map(f=>f.name).join(', ')+(shared.length>4?'…':'');
   html+='<div class="share-banner" role="status"><b>'+countLabel(shared.length)+' · '+esc(names)+'</b>'
    +'<div class="share-banner-actions">'+(session.state.profiles.length<MAX_PROFILES?'<button class="button" data-import-new>Nouveau profil</button>':'')
    +'<button class="button ghost" data-shared-use>Modifier ma sélection</button>'
    +'<button class="button ghost" data-shared-keep>Ignorer</button></div></div>';
  }else if(notice)html+='<div class="share-banner" role="status">Sélection copiée sur cet appareil. Tu peux modifier tes favoris.<button class="button ghost" data-shared-ok>OK</button></div>';
  if(page!=='reglages'&&dirty())return html+'<div class="share-banner" role="status">Modifications en attente<button class="button" data-open-favorites>Reprendre</button></div>';
  if(page==='reglages'&&session.welcome&&!shared&&!onboarding&&!dirty()){
   html+='<section class="welcome"><div><h2>Qui veux-tu suivre ?</h2><p>Compose ta sélection ou explore les 20 favoris proposés.</p></div>'
    +'<div class="welcome-actions"><button class="button" id="startPersonal">Choisir mes favoris</button>'
    +'<button class="link-button" id="keepDemo">Garder les 20</button></div></section>';
  }
  return html;
 }
 function settings(){
  return '<details id="profileSettings"'+(dirty()||creating||onboarding?' open':'')+'><summary>Profils et favoris <small>'+esc(profile.name)+'</small></summary>'+renderProfiles({session,creating,name,editingName,onboarding,esc})
   +renderFavoritesEditor({draft,query,sport,limit,dirty:dirty(),isDefault:isDefaultSelection(draft),status,esc})+'</details>';
 }
 async function share(list,button){
  const url=new URL(location.pathname,location.origin);
  // Un fragment n'est pas envoyé au serveur ni stocké dans le cache HTTP.
  if(list)url.hash=new URLSearchParams({f:shareParam(list)}).toString();
  try{
   if(navigator.share){await navigator.share({title:'L’Épique',url:url.href});return;}
   await navigator.clipboard.writeText(url.href);
   button.textContent='Lien copié';
  }catch(e){if(e.name!=='AbortError')window.prompt('Copie ce lien pour le partager',url.href);}
 }
 function stage(f){
  if(draft.some(x=>x.id===f.id))status='Déjà dans ta sélection.';
  else if(draft.length>=MAX_FAVORITES)status='Retire un favori pour pouvoir ajouter '+f.name+'.';
  else{draft.push(f);status=f.name+' · ajout en attente';}
 }
 function bind(){
  const click=(sel,fn)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
  click('[data-open-favorites],[data-open-settings]',open);
  click('[data-rank-add]',b=>{
   const f=favoriteFromToken(b.dataset.rankAdd);
   if(!f)return;
   stage(f);
   open();
   document.querySelector('.fav-editor-head')?.scrollIntoView({block:'center'});
  });
  click('[data-share-app]',b=>share(null,b));
  click('[data-share-selection]',b=>share(favorites,b));
  click('#startPersonal',()=>{
   start([],false,true);
   document.querySelector('#favSearch')?.focus();
  });
  click('#keepDemo',()=>commit({action:'edit',name:profile.name,list:favorites}));
  click('[data-shared-ok]',()=>{notice=false;render();});
  click('[data-shared-keep]',()=>{shared=null;render();});
  click('[data-shared-use],[data-import-new]',b=>{
   if(!allowDiscard())return;
   const list=shared;shared=null;reset();start(list,b.hasAttribute('data-import-new'));
  });
  const done=document.querySelector('#favDone');
  if(!done)return;
  const tools=document.querySelector('#profileTools');
  if(tools)tools.ontoggle=()=>{if(tools.isConnected)editingName=tools.open;};
  document.querySelector('#profileName').oninput=e=>{
   e.target.setCustomValidity('');name=e.target.value;
   done.textContent=dirty()?'Enregistrer':'Terminé';
   document.querySelector('#favCancel').hidden=!dirty();
  };
  click('#newProfile',()=>start([],true));
  click('[data-profile]',button=>{
   const id=button.dataset.profile;
   if(id!==profile.id&&allowDiscard())commit({action:'switch',id});
  });
  click('#deleteProfile',()=>{
   if(confirm('Supprimer le profil « '+profile.name+' », ses favoris et son historique de lecture sur ce navigateur ?'))commit({action:'delete'});
  });
  click('#favCancel',()=>{reset();render();window.scrollTo({top:0});});
  click('#favShare',b=>share(draft,b));
  done.onclick=()=>{
   if(!dirty()){reset();close();return;}
   if(!name.trim()){
    if(tools)tools.open=true;
    const field=document.querySelector('#profileName');
    field.setCustomValidity('Donne un nom au profil.');
    field.reportValidity();return;
   }
   commit({action:creating?'create':'edit',name,list:draft});
  };
  const search=document.querySelector('#favSearch');
  const results=document.querySelector('#favResults');
  const refreshResults=()=>{results.innerHTML=renderResults({query,draft,sport,limit,esc});bindResults();};
  function add(f){if(f){stage(f);render();}}
  function bindResults(){
   click('[data-fav-add]',b=>add(favoriteFromToken(b.dataset.favAdd)));
   click('[data-fav-custom]',()=>add(customFavorite(query,document.querySelector('#favFreeSport')?.value)));
   click('#favMore',()=>{limit+=24;refreshResults();});
  }
  bindResults();
  search.oninput=()=>{limit=12;query=search.value;refreshResults();};
  click('[data-sport]',b=>{
   sport=sport===b.dataset.sport?'':b.dataset.sport;
   limit=12;query='';render();
  });
  click('[data-fav-remove]',b=>{draft=draft.filter(f=>f.id!==b.dataset.favRemove);status='';render();});
  click('#favClear',()=>{draft=[];sport='';query='';status='';render();document.querySelector('#favSearch').focus();});
  click('#favReset',()=>{draft=[...DEFAULT_FAVORITES];status='Sélection d’origine';query='';sport='';render();window.scrollTo({top:0});});
 }
 return {settings,banner,bind};
}
