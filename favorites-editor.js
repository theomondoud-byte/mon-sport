// L'Épique — écran « Mes favoris » : ajout depuis le catalogue, favori libre,
// retrait, retour à la sélection d'origine et partage par lien.
import {MAX_PROFILES,countLabel} from './profiles.js?v=20.1.1';
import {catalog,searchCatalog,LEVELS,FREE_SPORTS,MAX_FAVORITES,norm} from './catalog.js?v=20.1.1';
export const SPORT_ICONS={Football:'⚽',Tennis:'🎾',Rugby:'🏉',Basketball:'🏀',Cyclisme:'🚴',Natation:'🏊','Tennis de table':'🏓',
 Athlétisme:'🏃',Handball:'🤾',Judo:'🥋','Formule 1':'🏎️',Golf:'⛳',Autre:'⭐'};
const icon=sport=>SPORT_ICONS[sport]||'⭐';
const badge=(level,esc)=>'<span class="fav-level fav-level-'+esc(level)+'" title="'+esc(LEVELS[level]?.hint||'')+'">'+esc(LEVELS[level]?.label||'')+'</span>';
function row(f,esc,action){
 return '<div class="fav-row"><span class="fav-icon" aria-hidden="true">'+icon(f.sport)+'</span>'
  +'<span class="fav-text"><b>'+esc(f.name)+'</b><small>'+esc(f.detail||f.sport)+' · '+badge(f.level||'complet',esc)+'</small></span>'+action+'</div>';
}
export function renderResults({query='',draft=[],sport='',limit=12,esc}){
 const q=String(query||'').trim();
 if(!sport&&norm(q).length<2)return '<p class="sub fav-hint">Tape au moins deux lettres : club, joueur ou joueuse, sélection nationale…</p>';
 const chosen=new Set(draft.map(f=>f.id));
 const full=draft.length>=MAX_FAVORITES;
 const results=(norm(q).length>=2?searchCatalog(q,catalog().length):catalog()).filter(f=>!sport||f.sport===sport);
 const found=results.slice(0,limit);
 const list=found.map(f=>row(f,esc,chosen.has(f.id)
  ?'<button type="button" class="button ghost fav-btn" disabled>✓ Ajouté</button>'
  :'<button type="button" class="button fav-btn" data-fav-add="'+esc(f.id)+'"'+(full?' disabled':'')+'>Ajouter</button>')).join('');
 const exact=results.some(f=>norm(f.name)===norm(q));
 const free=exact||norm(q).length<2?'':'<div class="fav-free"><span>Pas dans la liste ? Ajouter « <b>'+esc(q)+'</b> » (articles seulement) :</span>'
  +'<select id="favFreeSport" aria-label="Sport">'+FREE_SPORTS.map(s=>'<option'+(sport===s?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select>'
  +'<button type="button" class="button ghost fav-btn" data-fav-custom'+(full?' disabled':'')+'>Ajouter</button></div>';
 return (list||'<p class="sub fav-hint">Aucun favori du catalogue ne correspond.</p>')+(results.length>limit?'<button type="button" class="button ghost" id="favMore">Voir plus ('+(results.length-limit)+')</button>':'')+free;
}
export function renderProfiles({session,creating,name,editingName,onboarding,esc}){
 const {state,profile}=session;
 const full=state.profiles.length>=MAX_PROFILES;
 const identity='<label class="profile-name">Nom du profil<input id="profileName" type="text" autocomplete="off" maxlength="24" placeholder="Ton prénom ou pseudo" value="'+esc(name)+'"></label>';
 if(onboarding)return '<section class="panel profiles"><h2>Ma première sélection</h2>'+identity+'<p class="sub">Sur ce navigateur, tu peux créer jusqu’à 10 profils locaux dans les réglages.</p></section>';
 if(creating)return '<section class="panel profiles"><h2>Nouveau profil</h2>'+identity+'<p class="sub">Ajoute tes favoris puis enregistre pour créer le profil sur cet appareil.</p></section>';
 return '<section class="panel profiles"><div class="profile-line"><h2>Profils <small>'+state.profiles.length+' / '+MAX_PROFILES+'</small></h2>'
  +(!full?'<button class="button ghost" id="newProfile">+ Nouveau profil</button>':'')+'</div>'
  +'<div class="profile-list" role="group" aria-label="Changer de profil">'+state.profiles.map(p=>
   '<button class="button '+(p.id===profile.id?'':'ghost')+'" data-profile="'+esc(p.id)+'" aria-pressed="'+(p.id===profile.id)+'">'
   +esc(p.name)+'<small>'+countLabel(p.ids.length)+'</small></button>').join('')+'</div>'
  +'<details id="profileTools"'+(editingName?' open':'')+'><summary>Gérer mon profil</summary>'+identity
  +(state.profiles.length>1?'<button type="button" class="button ghost danger" id="deleteProfile">Supprimer ce profil</button>':'')
  +'</details><p class="sub">Profils locaux, accessibles à tous sur ce navigateur. Aucun mot de passe ni synchronisation.</p></section>';
}
export function renderFavoritesEditor({draft=[],query='',dirty=false,isDefault=false,status='',sport='',limit=12,esc}){
 const groups=new Map();
 for(const f of draft){if(!groups.has(f.sport))groups.set(f.sport,[]);groups.get(f.sport).push(f);}
 const mine=[...groups.entries()].map(([sport,list])=>'<h4 class="fav-group">'+icon(sport)+' '+esc(sport)+' <small>('+list.length+')</small></h4>'
  +list.map(f=>row(f,esc,'<button type="button" class="button ghost danger fav-btn" data-fav-remove="'+esc(f.id)+'" aria-label="Retirer '+esc(f.name)+'">✕</button>')).join('')).join('')
  ||'<p class="sub">Aucun favori : ajoute-en au moins un.</p>';
 return '<section class="panel fav-editor">'
  +'<div class="fav-editor-head"><h2>⭐ Mes favoris <small>'+draft.length+' / '+MAX_FAVORITES+'</small></h2>'
  +'<div class="fav-editor-actions"><button type="button" class="button ghost" id="favCancel"'+(dirty?'':' hidden')+'>Annuler</button>'
  +'<button type="button" class="button" id="favDone"'+(draft.length?'':' disabled')+'>'+(dirty?'Enregistrer':'Terminé')+'</button></div></div>'
  +(dirty?'<p class="pending-edits">Modifications en attente</p>':'')
  +(draft.length===MAX_FAVORITES?'<p class="sub">Limite atteinte. Retire un favori pour en ajouter un autre.</p>':'')
  +(status?'<p class="fav-status" role="status">'+esc(status)+'</p>':'<p class="fav-status" role="status" hidden></p>')
  +'<input id="favSearch" class="search fav-search" type="search" autocomplete="off" aria-label="Rechercher un favori" placeholder="Club, joueur, sélection…" value="'+esc(query)+'"/>'
  +'<div class="sport-options" role="group" aria-label="Parcourir par sport">'+[...new Set(catalog().map(f=>f.sport))].map(s=>'<button type="button" data-sport="'+esc(s)+'" aria-pressed="'+(sport===s)+'">'+icon(s)+' '+esc(s)+'</button>').join('')+'</div>'
  +'<div id="favResults" class="fav-results">'+renderResults({query,draft,sport,limit,esc})+'</div>'
  +'<div class="profile-line"><h3 class="fav-mine-title">Ma sélection</h3>'+(draft.length?'<button class="link-button" id="favClear">Tout retirer</button>':'')+'</div>'+mine
  +(draft.length?'<button type="button" class="button ghost fav-reset" id="favShare">Partager ma sélection</button><p class="sub">Le lien contient uniquement ces favoris. Ouvre-le sur un autre appareil pour les copier.</p>':'')
  +'<details class="agenda-missing fav-levels"><summary>Niveaux de suivi</summary><ul>'
  +Object.values(LEVELS).map(l=>'<li><b>'+esc(l.label)+'</b> — '+esc(l.hint)+'</li>').join('')+'</ul></details>'
  +(isDefault?'':'<button type="button" class="button ghost danger fav-reset" id="favReset">Utiliser les 20 favoris d’origine</button>')
  +'</section>';
}
