// L'Épique — écran « Mes favoris » : ajout depuis le catalogue, favori libre,
// retrait, retour à la sélection d'origine et partage par lien.
import {searchCatalog,LEVELS,FREE_SPORTS,MAX_FAVORITES,norm} from './catalog.js?v=18.3.0';
export const SPORT_ICONS={Football:'⚽',Tennis:'🎾',Rugby:'🏉',Basketball:'🏀',Cyclisme:'🚴',Natation:'🏊','Tennis de table':'🏓',
 Athlétisme:'🏃',Handball:'🤾',Judo:'🥋','Formule 1':'🏎️',Golf:'⛳',Autre:'⭐'};
const icon=sport=>SPORT_ICONS[sport]||'⭐';
const badge=(level,esc)=>'<span class="fav-level fav-level-'+esc(level)+'" title="'+esc(LEVELS[level]?.hint||'')+'">'+esc(LEVELS[level]?.label||'')+'</span>';
function row(f,esc,action){
 return '<div class="fav-row"><span class="fav-icon" aria-hidden="true">'+icon(f.sport)+'</span>'
  +'<span class="fav-text"><b>'+esc(f.name)+'</b><small>'+esc(f.detail||f.sport)+' · '+badge(f.level||'complet',esc)+'</small></span>'+action+'</div>';
}
export function renderResults({query='',draft=[],esc}){
 const q=String(query||'').trim();
 if(norm(q).length<2)return '<p class="sub fav-hint">Tape au moins deux lettres : club, joueur ou joueuse, sélection nationale…</p>';
 const chosen=new Set(draft.map(f=>f.id));
 const full=draft.length>=MAX_FAVORITES;
 const found=searchCatalog(q);
 const list=found.map(f=>row(f,esc,chosen.has(f.id)
  ?'<button type="button" class="button ghost fav-btn" disabled>✓ Ajouté</button>'
  :'<button type="button" class="button fav-btn" data-fav-add="'+esc(f.id)+'"'+(full?' disabled':'')+'>Ajouter</button>')).join('');
 const exact=found.some(f=>norm(f.name)===norm(q));
 const free=exact?'':'<div class="fav-free"><span>Pas dans la liste ? Ajouter « <b>'+esc(q)+'</b> » (articles seulement) :</span>'
  +'<select id="favFreeSport" aria-label="Sport">'+FREE_SPORTS.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select>'
  +'<button type="button" class="button ghost fav-btn" data-fav-custom'+(full?' disabled':'')+'>Ajouter</button></div>';
 return (list||'<p class="sub fav-hint">Aucun favori du catalogue ne correspond.</p>')+free;
}
export function renderFavoritesEditor({draft=[],query='',dirty=false,isDefault=false,status='',esc}){
 const groups=new Map();
 for(const f of draft){if(!groups.has(f.sport))groups.set(f.sport,[]);groups.get(f.sport).push(f);}
 const mine=[...groups.entries()].map(([sport,list])=>'<h4 class="fav-group">'+icon(sport)+' '+esc(sport)+' <small>('+list.length+')</small></h4>'
  +list.map(f=>row(f,esc,'<button type="button" class="button ghost danger fav-btn" data-fav-remove="'+esc(f.id)+'" aria-label="Retirer '+esc(f.name)+'">✕</button>')).join('')).join('')
  ||'<p class="sub">Aucun favori : ajoute-en au moins un.</p>';
 return '<section class="panel fav-editor">'
  +'<div class="fav-editor-head"><h2>⭐ Mes favoris <small>'+draft.length+' / '+MAX_FAVORITES+'</small></h2>'
  +'<div class="fav-editor-actions"><button type="button" class="button ghost" id="favShare">Partager</button>'
  +'<button type="button" class="button" id="favDone"'+(draft.length?'':' disabled')+'>'+(dirty?'Enregistrer':'Terminé')+'</button></div></div>'
  +'<p class="sub">Ta sélection reste sur cet appareil. « Partager » envoie un lien : la personne qui l’ouvre retrouve ces favoris et peut les modifier à son tour.</p>'
  +(status?'<p class="fav-status" role="status">'+esc(status)+'</p>':'<p class="fav-status" role="status" hidden></p>')
  +'<input id="favSearch" class="search fav-search" type="search" autocomplete="off" placeholder="Ajouter : club, joueur, sélection…" value="'+esc(query)+'"/>'
  +'<div id="favResults" class="fav-results">'+renderResults({query,draft,esc})+'</div>'
  +'<h3 class="fav-mine-title">Ma sélection</h3>'+mine
  +'<details class="agenda-missing fav-levels"><summary>Niveaux de suivi</summary><ul>'
  +Object.values(LEVELS).map(l=>'<li><b>'+esc(l.label)+'</b> — '+esc(l.hint)+'</li>').join('')+'</ul></details>'
  +(isDefault?'':'<button type="button" class="button ghost danger fav-reset" id="favReset">Revenir à la sélection d’origine (20 favoris)</button>')
  +'</section>';
}
