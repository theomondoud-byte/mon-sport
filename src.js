import {spoilerGuard} from './spoilers.js?v=20.3.0';
import {articleLibrary} from './article-feed.js?v=20.3.0';
import {translatePage} from './translation.js?v=20.3.0';
import {lookupMedia} from './social-media.js?v=20.3.0';
import {downloadEvent} from './calendar.js?v=20.3.0';
import {recentKouameSnapshot,recentSinnerSnapshot,tennisSnapshot2026,loadArchiveTennis,TENNIS_HISTORY_SOURCE,TENNIS_LATEST_SOURCE,SINNER_MATCH_SOURCE} from './tennis-history.js?v=20.3.0';
import {readSnapshot,reconcileResults} from './refresh-state.js?v=20.3.0';
import {createOnceLoader} from './session-loader.js?v=20.3.0';
import {agendaWindow,makeAgenda,mergeSpursAndWembanyama} from './agenda-model.js?v=20.3.0';
import {renderAgendaView} from './agenda-ui.js?v=20.3.0';
import {renderRankingsView,fetchRankings,rankingSearchKey} from './rankings-view.js?v=20.3.0';
import {fetchFFLNews,fetchJeuSetMathsNews,readAvailableJeuSetMathsNews} from './sports-articles.js?v=20.3.0';
import {fetchAgendaFavorite,futureSchedule} from './agenda-fetch.js?v=20.3.0';
import {loadFavoritePhotos,clearPhotoCache,photoInitials,registerLogos} from './photos.js?v=20.3.0';
import {extraProgramFor} from './verified-program.js?v=20.3.0';
import {verifiedExtraFor} from './verified-extra-v11.js?v=20.3.0';
import {coverageFor,registerCoverage} from './coverage-v11.js?v=20.3.0';
import {externalArrow,renderNewsView,pressForFavorites,recentArticles,fetchSportsNews,renderBlocks,articleKey,competitionResultFromNews} from './news-view.js?v=20.3.0';
import {loadEventDetails,renderEventDetails,hasEspnSheet,cyclingQuery,renderClassification} from './event-details.js?v=20.3.0';
import {verified2026For} from './audit-2026.js?v=20.3.0';
import {renderAudit2026} from './audit-ui.js?v=20.3.0';
import {auditEspn2026} from './audit-espn-2026.js?v=20.3.0';
import {APP_LABEL,APP_VERSION} from './version.js?v=20.3.0';
import {tennisExplorerItems} from './tennis-explorer.js?v=20.3.0';
import {espnLeaguesFor,linkedTeamsFor,norm} from './catalog.js?v=20.3.0';
import {openProfiles,readKey,snapshotKey,compactKey,feedKey,countLabel} from './profiles.js?v=20.3.0';
import {profileControls} from './profile-ui.js?v=20.3.0';
import {renderHelp} from './help-view.js?v=20.3.0';
const DEFAULT_WORKER_URL='https://mon-sport-api.theomondoud.workers.dev';
const appStorage=(()=>{try{return window.localStorage;}catch{return null;}})();
const shareToken=new URLSearchParams(location.hash.slice(1)).get('f')||new URLSearchParams(location.search).get('f');
const session=openProfiles(appStorage,shareToken);
if(shareToken&&!session.warning)try{history.replaceState(null,'',location.pathname);}catch{}
const favorites=session.favorites, workerUrl=DEFAULT_WORKER_URL;
const FEED_KEY=feedKey(session.profile.id);
let expandedNews=true,antiSpoiler=false,ping={},press=[],discover=true,pressSelection=null;
let weekSport='',compactAgenda=false;
try{compactAgenda=appStorage?.getItem(compactKey(session.profile.id))==='1';}catch{}
document.title='L’Épique — '+countLabel(favorites.length)+' · '+APP_LABEL;
registerLogos(favorites);registerCoverage(favorites);
let relayStatus=null,active='actualites',loading=false,news=[],matches=[],individualResults=[],individualNotes=[],errors=[],scoreNotes=[],historyResults=tennisSnapshot2026(favorites),historyNotes=[],historyLoading=false,historyFilter=favorites.some(f=>f.name==='Moïse Kouamé')?'Moïse Kouamé':'Tous',historyAll=false,historyYear='2026',historyRequest=0,auditSelected='Moïse Kouamé',yearAudit=null,yearLoading=false,yearMessage='',weekPhase='past',favoritePhase='past',agendaFavorite=favorites[0]?.name||'',agendaExtended=[],agendaExtendedFor='',agendaExtendedPhase='',agendaExtendedLoading=false,agendaExtendedMessage='',agendaRequest=0,agendaCache=new Map(),photoMap={},photoRequest=0,rankingSelected='mine',rankQuery='',rankingsData={},rankingsLoading=false,rankAgeMax='',rankCountry='',newsFocus='',newsSelectedSources=[],newsShowAll=false,eventMedia=new Map(),rawNews=[],newsReadView='unread',newsKeep=new Set(),tweetMedia=new Map();
try{
 const prefs=JSON.parse(appStorage?.getItem(FEED_KEY)||'{}');
 if(Array.isArray(prefs.sources))newsSelectedSources=prefs.sources.filter(v=>typeof v==='string');
 newsShowAll=prefs.showAll===true;
 discover=prefs.discover!==false;
 expandedNews=prefs.expandedNews!==false;
 antiSpoiler=prefs.antiSpoiler===true;
 if(favorites.some(f=>f.sport===prefs.sport))weekSport=prefs.sport;
}catch{}
function saveFeed(){
 try{appStorage.setItem(FEED_KEY,JSON.stringify({antiSpoiler,expandedNews,discover,sources:newsSelectedSources,showAll:newsShowAll,sport:weekSport}));}catch{cacheWarning=true;}
 render();
}
// Articles lus : mémorisés sur l'appareil 21 jours (le fil couvre 7 jours).
const READ_KEY=readKey(session.profile.id),READ_TTL=21*86400000;
let readArticles=(()=>{try{const v=JSON.parse(localStorage.getItem(READ_KEY)||'{}');const now=Date.now();return Object.fromEntries(Object.entries(v).filter(([,t])=>Number.isFinite(t)&&now-t<READ_TTL));}catch{return {}}})();
const saveRead=()=>{try{localStorage.setItem(READ_KEY,JSON.stringify(readArticles));}catch{cacheWarning=true;}};
function setRead(key,read){if(!key)return;if(read)readArticles[key]=Date.now();else delete readArticles[key];saveRead();}
let jeuSetMathsPosts=readAvailableJeuSetMathsNews(),jeuSetMathsPending=null;
// Dernières données affichées, réutilisées à l'ouverture suivante pour un affichage immédiat.
const SNAPSHOT_KEY=snapshotKey(session.profile.id);
const selectionId=JSON.stringify(favorites.map(f=>f.id));
let lastUpdated=0,pendingRender=false,partial=false,cacheWarning=false;
function writeSnapshot(){
 try{
  appStorage.setItem(SNAPSHOT_KEY,JSON.stringify({selection:selectionId,saved:lastUpdated,partial,matches,individualResults,news,scoreNotes,individualNotes}));
  cacheWarning=false;
 }catch{cacheWarning=true;}
}
const snapshot=readSnapshot(appStorage,SNAPSHOT_KEY,selectionId);
if(snapshot){
 ({matches,individualResults,news}=snapshot);
 scoreNotes=Array.isArray(snapshot.scoreNotes)?snapshot.scoreNotes:[];
 individualNotes=Array.isArray(snapshot.individualNotes)?snapshot.individualNotes:[];
 lastUpdated=snapshot.saved;partial=!!snapshot.partial;
}
function ago(time){
 const minutes=Math.round((Date.now()-time)/60000);
 if(minutes<1)return 'à l’instant';
 if(minutes<60)return 'il y a '+minutes+' min';
 const hours=Math.round(minutes/60);
 return hours<24?'il y a '+hours+' h':'il y a '+Math.round(hours/24)+' j';
}
// Rafraîchissement en arrière-plan : jamais pendant une saisie, pour ne pas effacer le champ.
function softRender(){
 if(document.querySelector('dialog[open]')){pendingRender=true;return;}
 if(active==='reglages'){
  app.querySelector('main')?.setAttribute('aria-busy',String(loading));
  const button=document.querySelector('#refresh');
  if(button){button.disabled=loading;button.textContent=loading?'Actualisation…':'Actualiser';}
  const stamp=document.querySelector('.header-updated');
  if(stamp)stamp.textContent=updateLabel();
  const filters=document.querySelector('#feedControls');
  if(filters&&!loading&&!filters.contains(document.activeElement)){
   const open=filters.open;
   filters.outerHTML=newsHtml({settingsOnly:true});bindFeedSettings();
   document.querySelector('#feedControls').open=open;
  }
  return;
 }
 const focused=document.activeElement;
 if(focused&&focused.type!=='checkbox'&&focused.closest?.('#content')&&/^(INPUT|SELECT|TEXTAREA)$/.test(focused.tagName)){pendingRender=true;return;}
 // Article ouvert ou vidéo affichée : l'écran n'est pas recréé sous les yeux du lecteur.
 if([...document.querySelectorAll('.stories video')].some(v=>!v.paused)||document.querySelector('#content .swiping, #content .news-swipe-out, #content .result-video-slot>*, #content [data-event-detail][open], #content .story-more[open]')){pendingRender=true;return;}
 pendingRender=false;
 // De nouveaux textes peuvent arriver au-dessus de celui en cours de lecture.
 const anchor=active==='actualites'&&window.scrollY>50&&[...document.querySelectorAll('.news-swipe')].find(el=>el.getBoundingClientRect().bottom>0);
 const top=anchor&&anchor.getBoundingClientRect().top;
 render();
 if(anchor){
  const next=[...document.querySelectorAll('.news-swipe')].find(el=>el.dataset.articleKey===anchor.dataset.articleKey);
  if(next?.getClientRects().length)window.scrollBy(0,next.getBoundingClientRect().top-top);
 }
}
document.addEventListener('focusout',()=>{if(pendingRender)setTimeout(()=>{if(pendingRender)softRender();},0);});
function softRenderIfPending(){if(pendingRender)setTimeout(()=>{if(pendingRender)softRender();},0);}
const app=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};
const date=s=>{if(!s)return '';const d=new Date(s);return Number.isNaN(d.valueOf())?s:d.toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const tabs=[['actualites','Articles'],['semaine','Résultats'],['favori','Favoris'],['classements','Classements'],['reglages','Paramètres']];
const iconPaths={
 semaine:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15h2m4 0h2',
 favori:'M12 2.8l2.9 6 6.6.9-4.8 4.7 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5-4.8-4.7 6.6-.9Z',
 classements:'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 6 6 6m10-7h4v1q0 6-6 6m-4 2v5m-4 2h8',
 actualites:'M5 3h15v16q0 2-2 2H5q-2 0-2-2V7h3m0 13V3m4 5h6m-6 4h6m-6 4h4',
 aide:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.4',
 reglages:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'
};
const navIcon=id=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+iconPaths[id]+'"/></svg>';
function resultHtml(){
 if(loading&&!matches.length)return '<p class="muted">Récupération des résultats…</p>';
 const notes=scoreNotes.length?`<div class="notice"><strong>Couverture des résultats :</strong><br>${scoreNotes.map(esc).join('<br>')}</div>`:'';
 const cards=matches.length?matches.map(m=>`<div class="card"><div class="row"><span class="tag">${esc(m.favorite)}</span><small>${esc(m.status)}</small></div><h3>${esc(m.home)} — ${esc(m.away)}</h3><div class="row"><span class="score">${m.homeScore!==null&&m.awayScore!==null?esc(m.homeScore)+' – '+esc(m.awayScore):'Match à venir'}</span><small>${esc(date(m.date))}</small></div><small>Source : ${esc(m.source||'TheSportsDB')} · couverture partielle</small></div>`).join(''):'<p class="muted">Aucun événement récupéré actuellement. Vérifie les indications de couverture ci-dessous.</p>';
 return `${errors.length?`<div class="notice">${esc(errors.join(' • '))}</div>`:''}${cards}${notes}`;
}
// ESPN : accès public non officiel, sans clé. Le paramètre dates=YYYYMMDD-YYYYMMDD
// renvoie HTTP 400 depuis septembre 2026 ; on utilise dates=YYYYMM (un mois).
// Pour chaque mois indisponible, repli sur un petit groupe de jours individuels.
// Ligues ESPN interrogées : déduites des clubs et sélections choisis.
const linkedTeams=linkedTeamsFor(favorites);
const ESPN_LEAGUES=espnLeaguesFor([...favorites,...[...linkedTeams.values()].map(x=>x.team)]);
const ESPN_BASE='https://site.api.espn.com/apis/site/v2/sports/';
// Sélections nationales (football) : noms affichés en français.
const NATIONS_FR={'Italy':'Italie','Türkiye':'Turquie','Turkey':'Turquie','Germany':'Allemagne','Spain':'Espagne','England':'Angleterre','Belgium':'Belgique','Netherlands':'Pays-Bas','Croatia':'Croatie','Switzerland':'Suisse','Denmark':'Danemark','Poland':'Pologne','Austria':'Autriche','Scotland':'Écosse','Wales':'Pays de Galles','Ireland':'Irlande','Republic of Ireland':'Irlande','Northern Ireland':'Irlande du Nord','Sweden':'Suède','Norway':'Norvège','Greece':'Grèce','Hungary':'Hongrie','Czechia':'Tchéquie','Czech Republic':'Tchéquie','Serbia':'Serbie','Slovakia':'Slovaquie','Slovenia':'Slovénie','Romania':'Roumanie','Iceland':'Islande','Finland':'Finlande','Israel':'Israël','Morocco':'Maroc','Brazil':'Brésil','Argentina':'Argentine','United States':'États-Unis','USA':'États-Unis','Mexico':'Mexique','Japan':'Japon','South Korea':'Corée du Sud','Senegal':'Sénégal','Algeria':'Algérie','Tunisia':'Tunisie','Cameroon':'Cameroun','Ivory Coast':'Côte d’Ivoire','Egypt':'Égypte','Colombia':'Colombie','Chile':'Chili','Australia':'Australie','Canada':'Canada','Ukraine':'Ukraine','Azerbaijan':'Azerbaïdjan','Luxembourg':'Luxembourg','Gibraltar':'Gibraltar','Albania':'Albanie','Georgia':'Géorgie','Kazakhstan':'Kazakhstan','Bosnia and Herzegovina':'Bosnie-Herzégovine','North Macedonia':'Macédoine du Nord','Montenegro':'Monténégro','Bulgaria':'Bulgarie'};
const nationName=(league,name)=>/^soccer\/(?:fifa\.|uefa\.nations|uefa\.euro)/.test(league.url)?(NATIONS_FR[name]||name):name;
const DAY_MS=86400000;
const monthKey=d=>d.toISOString().slice(0,7).replace('-','');
const dayKey=d=>d.toISOString().slice(0,10).replaceAll('-','');
const espnName=c=>c?.team?.displayName||c?.team?.name||'';
function espnScore(c){
 const v=c?.score;
 const n=typeof v==='object'&&v!==null?(v.displayValue??v.value):v;
 return n===undefined||n===null||n===''?null:String(n);
}
function monthsInRange(start,end){
 const result=[];
 for(let d=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth(),1));d<=end;d.setUTCMonth(d.getUTCMonth()+1))result.push(monthKey(d));
 return result;
}
async function espnFetch(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 const body=await response.json();
 if(!Array.isArray(body.events))throw Error('Réponse inattendue (events absent)');
 return body.events;
}
async function espnMonth(url,month){
 // Certains sports rejettent le paramètre limit. Réessayer sans ce paramètre.
 try{return await espnFetch(url+'?dates='+month+'&limit=500');}
 catch(e){if(String(e.message).includes('HTTP 400'))return espnFetch(url+'?dates='+month);throw e;}
}
async function espnDailyFallback(url,start,end){
 // Repli borné pour éviter des dizaines de requêtes à chaque ouverture.
 // 7 derniers jours + 7 prochains, en plus du jour courant.
 const today=new Date(),days=[];
 for(let offset=-7;offset<=7;offset++){
  const d=new Date(today.getTime()+offset*DAY_MS);
  if(d>=start&&d<=end)days.push(dayKey(d));
 }
 const settled=await Promise.allSettled(days.map(d=>espnFetch(url+'?dates='+d)));
 const events=settled.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 return {events,failed:!events.length&&settled.some(r=>r.status==='rejected')};
}
async function espnResults(){
 const result=[],notes=[],failed=[],now=new Date();
 const start=new Date(now.getTime()-21*DAY_MS),end=new Date(now.getTime()+21*DAY_MS);
 const from=start.getTime(),to=end.getTime();
 const months=monthsInRange(start,end);
 await Promise.all(ESPN_LEAGUES.map(async league=>{
  const url=ESPN_BASE+league.url+'/scoreboard',found=[],issues=[];
  for(const month of months){
   try{found.push(...await espnMonth(url,month));}
   catch(e){
    issues.push(month+' : '+String(e.message||e));
    // Ne pas interroger 15 jours × 3 ligues quand une URL est en panne.
    // Ce repli ne tente qu'une fenêtre courte, dédupliquée ensuite.
    // Les mêmes 15 dates couvrent tous les mois. Aucun nouvel essai
    // quotidien si le réseau est coupé ou si le serveur est indisponible.
    if(issues.length===1&&String(e.message).includes('HTTP 400')){
     const fallback=await espnDailyFallback(url,start,end);
     found.push(...fallback.events);
    }
   }
  }
  if(issues.length)failed.push(league.url);
  const seen=new Set();let count=0;
  for(const event of found){
   if(!event?.id||seen.has(event.id))continue;
   seen.add(event.id);
   const dt=Date.parse(event.date||event.competitions?.[0]?.date||'');
   if(!Number.isFinite(dt)||dt<from||dt>to)continue;
   const c=event.competitions?.[0];if(!c?.competitors?.length)continue;
   const home=c.competitors.find(x=>x.homeAway==='home')||c.competitors[0];
   const away=c.competitors.find(x=>x.homeAway==='away')||c.competitors[1];
   if(!away)continue;
   const names=[espnName(home),espnName(away)];
   for(const [favorite,regexp] of league.teams){
    if(!names.some(n=>regexp.test(n)))continue;
    const status=c.status?.type||event.status?.type||{};
    const completed=status.completed===true||status.state==='post';
    const started=completed||status.state==='in';
    result.push({id:'espn-'+event.id,home:nationName(league,espnName(home)),away:nationName(league,espnName(away)),
     homeScore:started?espnScore(home):null,awayScore:started?espnScore(away):null,
     date:event.date||c.date,timeUnknown:event.timeValid===false||c.timeValid===false,status:completed?'Terminé':(started?'En cours':'À venir'),favorite,
     competition:league.name,leaguePath:league.url,espnEventId:String(event.id),source:'ESPN ('+league.name+')',
     sourceUrl:league.url.startsWith('basketball/')?'https://www.espn.com/nba/scoreboard':'https://www.espn.com/soccer/scoreboard'});
    count++;
   }
  }
  if(!count&&league.optional&&issues.length)notes.push(league.name+' : couverture indisponible.');
  if(!count&&!league.optional){
   notes.push(issues.length
    ?'ESPN '+league.name+' : données indisponibles ('+issues.join(' ; ')+').'
    :'Aucun match de tes favoris en '+league.name+' sur les 21 derniers et 21 prochains jours.');
  }else if(count&&issues.length){notes.push(league.name+' : couverture partielle, certains mois indisponibles.');}
 }));
 return {events:result,notes,failed};
}
// V4 — Tennis ATP/WTA et statistiques individuelles NBA.
// ESPN n'est pas une API officielle garantie : uniquement des données réellement retournées.
const cleanName=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function samePlayer(favorite,actual){
 const a=cleanName(favorite),b=cleanName(actual);
 if(!a||!b)return false;
 if(a===b||b.startsWith(a+' ')||a.startsWith(b+' '))return true;
 const f=a.split(' '),p=b.split(' ');
 // ESPN affiche parfois « J. Sinner » ; ne jamais matcher sur le nom seul.
 return f.length>1&&p.length>1&&f[f.length-1]===p[p.length-1]&&f[0][0]===p[0][0];
}
function tennisSetScore(c){
 const rows=Array.isArray(c?.linescores)?c.linescores:[];
 return rows.map(x=>{
  const s=x?.displayValue??x?.value;
  return s===null||s===undefined||s===''?'':String(s);
 });
}
function tennisSingles(competition,group){
 const label=cleanName(group?.grouping?.displayName||group?.displayName||'');
 return !label||label.includes('single');
}
function tennisCompetitionDate(comp,event){return comp.date||comp.startDate||event.date||null;}
function getTennisMatches(events,league,start,end,tennisFavorites){
 const items=[],seen=new Set();
 for(const tournament of events){
  const groupings=Array.isArray(tournament.groupings)?tournament.groupings:[];
  // Certains événements exposent directement les compétitions.
  const groups=groupings.length?groupings:[{competitions:tournament.competitions||[]}];
  for(const group of groups){
   if(!tennisSingles(null,group))continue;
   for(const c of group.competitions||[]){
    if(!Array.isArray(c.competitors)||c.competitors.length!==2)continue;
    const names=c.competitors.map(x=>x.athlete?.displayName||x.athlete?.fullName||x.displayName||'');
    if(names.some(n=>!n||cleanName(n)==='tbd'))continue;
    const matchDate=tennisCompetitionDate(c,tournament),timestamp=Date.parse(matchDate||'');
    if(!Number.isFinite(timestamp)||timestamp<start||timestamp>end)continue;
    const status=c.status?.type||c.status||{};
    const completed=status.completed===true||status.state==='post';
    const started=completed||status.state==='in';
    const sets=c.competitors.map(tennisSetScore);
    const score=started&&sets.some(s=>s.length)?Array.from({length:Math.max(sets[0].length,sets[1].length)},(_,idx)=>{
     const a=sets[0][idx],b=sets[1][idx];return a&&b?`${a}–${b}`:'';
    }).filter(Boolean).join('  '):'';
    const round=c.round?.displayName||'';
    const statusText=completed?'Terminé':started?'En cours':'À venir';
    for(const favorite of tennisFavorites){
     if(!names.some(n=>samePlayer(favorite.name,n)))continue;
     const row=c.competitors.find((entry,index)=>samePlayer(favorite.name,names[index]));
     const outcome=completed&&typeof row?.winner==='boolean'?(row.winner?'Victoire':'Défaite'):null;
     const key=[league,c.id||c.uid||names.join(':'),favorite.name].join('|');
     if(seen.has(key))continue;seen.add(key);
     items.push({id:key,type:'tennis',favorite:favorite.name,sport:'Tennis',date:matchDate,
      title:`${names[0]} — ${names[1]}`,competition:tournament.name||'Tennis',round,
      score:score||(completed?'Score par set indisponible':started?'Match en cours':'Match à venir'),
      status:statusText,outcome,leaguePath:'tennis/'+league,espnEventId:String(c.id||tournament.id||''),source:`ESPN ${league.toUpperCase()}`,
      espnNote:String(c.notes?.find(n=>n?.type==='event')?.text||c.notes?.[0]?.text||''),venueName:String(c.venue?.fullName||''),timeUnknown:c.timeValid===false&&!started,
      sourceUrl:'https://www.espn.com/tennis/scoreboard'});
    }
   }
  }
 }
 return items;
}
// Challenger, Coupe Davis, ITF : matchs absents d'ESPN, lus par le relais.
const TENNIS_EXPLORER_ACTIVE=false;
async function tennisExplorerResults(){
 // Tennis Explorer a retiré ses tableaux de matchs (passage chez Flashscore,
 // décembre 2026) : plus interrogé. ESPN couvre le circuit principal.
 if(!TENNIS_EXPLORER_ACTIVE)return [];
 const players=favorites.filter(f=>f.sport==='Tennis'&&f.type==='sportif'&&f.level==='complet');
 return (await Promise.all(players.map(f=>request('/api/tennis-matches',{player:f.name}).catch(()=>null)))).filter(Boolean);
}
async function tennisResults(){
 const favored=favorites.filter(f=>f.sport==='Tennis'&&f.type==='sportif'&&f.level!=='articles');
 if(!favored.length)return {events:[],notes:[]};
 const now=new Date(),first=new Date(now.getTime()-21*DAY_MS),last=new Date(now.getTime()+14*DAY_MS);
 const months=monthsInRange(first,last),notes=[],events=[],missing=[];
 await Promise.all([...new Set(favored.map(f=>f.tour||'atp'))].map(async league=>{
  let tournaments=[],failed=0,firstFailure='';
  // Limiter volontairement les appels à 3 mois max par tour, sans scraping des sites ATP/WTA.
  await Promise.all(months.slice(0,3).map(async month=>{
   try{
    const url=ESPN_BASE+'tennis/'+league+'/scoreboard?dates='+month;
    const list=await espnFetch(url);
    tournaments.push(...list);
   }catch(e){
    failed++;firstFailure=String(e.message||e);
   }
  }));
  if(failed)missing.push('tennis/'+league);
  if(!tournaments.length&&failed){
   // Repli : une journée, si le format mois n'est pas accepté.
   try{tournaments=await espnFetch(ESPN_BASE+'tennis/'+league+'/scoreboard?dates='+dayKey(now));}
   catch(e){notes.push(`ESPN tennis ${league.toUpperCase()} indisponible : ${String(e.message||e)}`);return;}
  }else if(failed)notes.push(`Tennis ${league.toUpperCase()} : certaines périodes indisponibles (${firstFailure}).`);
  events.push(...getTennisMatches(tournaments,league,first.getTime(),last.getTime(),favored));
 }));
 const unique=new Map(events.map(x=>[x.id,x]));
 const all=[...unique.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 for(const player of favored){
  if(!all.some(x=>x.favorite===player.name))notes.push(`${player.name} : aucun match ATP/WTA trouvé sur les 21 derniers et 14 prochains jours (Challenger et ITF parfois absents).`);
 }
 return {events:all,notes,failed:missing};
}
function nbaPlayerStats(box,playerName){
 for(const team of box?.boxscore?.players||[]){
  for(const category of team.statistics||[]){
   const labels=category.labels||category.names||[];
   for(const row of category.athletes||[]){
    if(!samePlayer(playerName,row.athlete?.displayName||row.athlete?.fullName||''))continue;
    if(row.didNotPlay)return {didNotPlay:true};
    if(!Array.isArray(row.stats)||!row.stats.length)continue;
    const val=label=>{
     const i=labels.findIndex(x=>String(x).toUpperCase()===label);
     return i>=0&&row.stats[i]!==undefined&&row.stats[i]!==''?String(row.stats[i]):null;
    };
    const pts=val('PTS'),reb=val('REB'),ast=val('AST'),blk=val('BLK');
    if([pts,reb,ast,blk].every(x=>x===null))continue;
    return {pts,reb,ast,blk};
   }
  }
 }
 return null;
}
async function wembanyamaResults(teamEvents){
 const wembyFav=favorites.find(f=>f.type==='sportif'&&f.sport==='Basketball'&&/wemban[yi]ama/i.test(cleanName(f.name)));
 if(!wembyFav)return {events:[],notes:[]};
 const completed=teamEvents.filter(m=>m.favorite==='San Antonio Spurs'&&m.status==='Terminé'&&m.id.startsWith('espn-')).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,3);
 if(!completed.length)return {events:[],notes:['Victor Wembanyama : aucun match NBA terminé des Spurs sur la période recherchée.']};
 const events=[],issues=[];
 // Trois feuilles de match maximum par rafraîchissement pour limiter les requêtes.
 for(const match of completed){
  try{
   const url=ESPN_BASE+'basketball/nba/summary?event='+encodeURIComponent(match.id.slice(5));
   const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();
   const stats=nbaPlayerStats(data,'Victor Wembanyama');
   if(stats?.didNotPlay){issues.push(`${date(match.date)} : Victor Wembanyama n'a pas joué.`);continue;}
   if(!stats)continue;
   events.push({type:'nba',id:'wemby-'+match.id,favorite:wembyFav.name,sport:'Basketball',
    date:match.date,title:`${match.home} — ${match.away}`,competition:'NBA',status:'Terminé',
    stats,leaguePath:'basketball/nba',espnEventId:match.id.slice(5),source:'ESPN NBA'});
  }catch(e){issues.push(`Statistiques NBA indisponibles (${String(e.message||e)}).`);}
 }
 if(!events.length&&!issues.length)issues.push('Victor Wembanyama : statistiques individuelles absentes des feuilles de match disponibles.');
 return {events,notes:issues};
}
function individualCard(m){
 const nba=m.type==='nba';
 const lines=nba?['pts','reb','ast','blk'].map((k,i)=>m.stats[k]===null?'':`<div class="stat-mini"><b>${esc(m.stats[k])}</b><small>${['PTS','REB','PD','CTR'][i]}</small></div>`).filter(Boolean).join(''):'';
 return `<article class="card individual"><div class="row wraprow"><span class="tag">${esc(m.favorite)}</span><small>${esc(date(m.date))}</small></div><h3>${esc(m.title)}</h3>${nba?`<div class="statline">${lines}</div>`:`<div class="tennis-score">${esc(m.score)}</div>`}<small>${esc([m.competition,m.round,m.status,m.source].filter(Boolean).join(' · '))}</small></article>`;
}
function individualHtml(limit=99){
 if(loading&&!individualResults.length)return '<p class="muted">Récupération des résultats individuels…</p>';
 const cards=individualResults.slice(0,limit).map(individualCard).join('');
 const notes=individualNotes.length?`<details class="notice diagnostic"><summary>Couverture des sportifs (${individualNotes.length} indication${individualNotes.length>1?'s':''})</summary><div class="notice-text">${individualNotes.map(esc).join('<br>')}</div></details>`:'';
 return (cards||'<p class="muted">Aucun résultat individuel récupéré actuellement.</p>')+(limit===99?notes:'');
}



function latestKouameHtml(){
 const first=recentKouameSnapshot(favorites).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
 if(!first)return '';
 return '<section class="panel" id="dernierKouame">'
  +'<div class="row wraprow"><h2>🎾 Moïse Kouamé — dernier match connu</h2><span class="tag">11 nov. 2026</span></div>'
  +'<p class="sub">Challenger de Monastir · Huitième de finale</p>'
  +'<article class="card individual"><h3>'+esc(first.title)+'</h3>'
  +'<div class="tennis-score">'+esc(first.score)+'</div><strong>'+esc(first.outcome)+'</strong></article>'
  +'<p class="sub">Relevé manuel vérifié au 12 novembre 2026, pas une mise à jour automatique.</p>'
  +'<div class="actions"><a class="button ghost" href="'+esc(safeUrl(TENNIS_LATEST_SOURCE))+'" target="_blank" rel="noopener noreferrer">Voir les résultats actualisés ↗</a>'
  +'<button type="button" id="goKouameHistory" class="button ghost">Tous les matchs disponibles</button></div></section>';
}

function latestSinnerHtml(){
 const last=recentSinnerSnapshot(favorites)[0];
 if(!last)return '';
 return '<section class="panel" id="dernierSinner">'
  +'<div class="row wraprow"><h2>🎾 Jannik Sinner — dernier match officiel</h2><span class="tag">12 juil. 2026</span></div>'
  +'<p class="sub">Wimbledon · Finale contre Alexander Zverev</p>'
  +'<article class="card individual"><h3>'+esc(last.title)+'</h3>'
  +'<div class="tennis-score">'+esc(last.score)+'</div><strong>Victoire · titre à Wimbledon</strong></article>'
  +'<p class="sub">Dernier match officiel de Sinner en 2026. Il a interrompu sa saison pour soigner son genou.</p>'
  +'<p class="sub">Les 7 matchs de Wimbledon ont été ajoutés au relevé historique (non actualisé automatiquement). '
  +'<a href="https://www.channelnewsasia.com/sport/sinner-miss-rest-2026-recover-knee-injury-6435866" target="_blank" rel="noopener noreferrer">Information sur son absence ↗</a></p>'
  +'<div class="actions"><a class="button ghost" href="'+esc(safeUrl(SINNER_MATCH_SOURCE))+'" target="_blank" rel="noopener noreferrer">Résultats détaillés ↗</a>'
  +'<button type="button" id="goSinnerHistory" class="button ghost">Voir ses matchs dans L’Épique</button></div></section>';
}
function historyHtml(){
 const people=[...new Set(favorites.filter(f=>f.type==='sportif'&&f.sport==='Tennis').map(f=>f.name))];
 const chosen=historyFilter==='Tous'?historyResults:historyResults.filter(r=>r.favorite===historyFilter);
 const list=historyAll?chosen:chosen.slice(0,12);
 const items=list.map(m=>{
   const dt=m.approxDate?'Semaine du '+date(m.date):date(m.date);
   const ref=m.sourceUrl?'<a href="'+esc(safeUrl(m.sourceUrl))+'" rel="noopener noreferrer" target="_blank">Fiche source ↗</a>':'';
   return '<article class="card individual"><div class="row wraprow"><span class="tag">'+esc(m.favorite)+'</span><small>'+esc(dt)+'</small></div>'
     +'<h3>'+esc(m.title)+'</h3><div class="tennis-score">'+esc(m.outcome)+' · '+esc(m.score)+'</div>'
     +'<small>'+esc([m.competition,m.round,m.source].filter(Boolean).join(' · '))+'</small>'
     +(ref?'<div class="sub">'+ref+'</div>':'')+'</article>';
 }).join('');
 const yearSelector='<p class="sub">Année suivie : 2026 uniquement (aucune archive antérieure).</p>';
 const select='<label for="historyFilter">Sportif</label> <select id="historyFilter" class="history-select">'
   +['Tous',...people].map(name=>'<option value="'+esc(name)+'" '+(historyFilter===name?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>';
 const message=historyLoading?'<p class="muted">Chargement des archives tennis…</p>':'';
 const notes='<details class="notice diagnostic"><summary>Sources, limites et dates de couverture</summary><div class="notice-text">'
   +'Les 62 matchs 2026 recensés de Moïse Kouamé sont un relevé MANUEL arrêté au 12 novembre 2026, pas un flux en temps réel. '
   +'Les 7 matchs de Wimbledon 2026 de Jannik Sinner ont été ajoutés séparément avec leurs dates exactes. Sa saison s’est arrêtée après le 12 juillet. '
   +'ATP/WTA : source hebdomadaire (9 nov. 2026 au dernier contrôle) si disponible. Challenger/ITF : archive de juin. Les dates des archives peuvent être des semaines de tournoi.<br>'
   +historyNotes.map(esc).join('<br>')+'<br>'
   +'<a href="'+esc(TENNIS_HISTORY_SOURCE)+'" target="_blank" rel="noopener noreferrer">Archives Jeff Sackmann ↗</a> · '
   +'<a href="'+esc(TENNIS_LATEST_SOURCE)+'" target="_blank" rel="noopener noreferrer">Résultats récents de Moïse ↗</a>'
   +'</div></details>';
 return yearSelector+select+'<p class="sub">'+chosen.length+' match(s) trouvé(s) · saison '+historyYear+' · résultats terminés uniquement.</p>'
   +message+(items||'<p class="muted">Aucun résultat historique disponible.</p>')
   +(chosen.length>12?'<button id="historyToggle" class="button ghost">'+(historyAll?'Réduire la liste':'Afficher tous les '+chosen.length+' matchs')+'</button>':'')
   +notes;
}
async function refreshHistory(){
 const id=++historyRequest;
 const year=Number(historyYear);
 historyLoading=true;
 historyResults=year===2026?tennisSnapshot2026(favorites):[];
 render();
 try{
   const extra=await loadArchiveTennis(favorites,year);
   if(id!==historyRequest)return;
   const snapshot=year===2026?tennisSnapshot2026(favorites):[];
   // Doublons 2026 évités : la date précise du relevé Kouamé prime
   // sur la date de semaine fournie par les fichiers historiques.
   const archive=year===2026?extra.events.filter(m=>!/kouam/i.test(m.favorite)&&!(/sinner/i.test(m.favorite)&&/wimbledon/i.test(m.competition))):extra.events;
   historyResults=[...snapshot,...archive].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
   historyNotes=extra.notes;
 }catch(e){
   if(id!==historyRequest)return;
   historyResults=year===2026?tennisSnapshot2026(favorites):[];
   historyNotes=['Archives indisponibles : '+String(e.message||e)];
 }finally{if(id===historyRequest){historyLoading=false;softRender();}}
}

// Les classements sont récupérés au démarrage, partagés par Classements et les fiches Stats.
const loadRankingsOnce=createOnceLoader(async(force)=>{
 rankingsLoading=true;if(active==='classements')softRender();
 try{
  const retrieved=await fetchRankings({force});
  rankingsData={...rankingsData,...retrieved};
 }catch(e){console.warn('Classements indisponibles',e);}
 finally{
  rankingsLoading=false;
  if(active==='classements'||(active==='favori'&&favoritePhase==='stats'))softRender();
 }
});
function refreshRankings(force=false){return loadRankingsOnce(force);}
async function loadPing(){
 if(!favorites.some(f=>f.sport==='Tennis de table'))return;
 try{
  const response=await fetch('./data/ping.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return;
  const data=await response.json();
  if(!data||typeof data!=='object')return;
  ping=Object.fromEntries(favorites.filter(f=>Array.isArray(data[f.name]?.matches)).map(f=>[f.name,data[f.name]]));
  if(active==='semaine'||active==='favori'||active==='actualites')softRender();
 }catch{/* Les résultats FFTT intégrés restent disponibles. */}
}
async function loadPress(){
 try{
  const response=await fetch('./data/press.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return;
  const items=await response.json();
  if(!Array.isArray(items))return;
  press=items;
  if(active==='actualites'||active==='reglages')softRender();
 }catch{/* Les autres médias restent disponibles. */}
}
const library=articleLibrary({request,online:()=>navigator.onLine,update(){
 if(active==='actualites'||active==='reglages')softRender();
}});
function newsHtml(options={}){
 const now=new Date();
 // Éviter de refaire les rapprochements à chaque mise à jour des autres sources.
 // Les favoris sont fixes pendant la session et leur modification recharge la page.
 const minute=Math.floor(now.getTime()/60000);
 if(pressSelection?.minute!==minute||pressSelection.press!==press||pressSelection.discover!==discover){
  pressSelection={minute,press,discover,items:pressForFavorites(press,favorites,discover,now)};
 }
 const extra=pressSelection.items;
 return renderNewsView({...options,expanded:expandedNews,library,favoriteFilter:newsFocus,news:[...news,...jeuSetMathsPosts,...extra],
  loading,discover,shield:antiSpoiler?shield:null,photos:photoMap,esc,safeUrl,now,selectedSources:newsSelectedSources,showAllRelated:newsShowAll,
  readKeys:new Set(Object.keys(readArticles)),readView:newsReadView,keepVisible:newsKeep,tweets:tweetMedia,
  matches:agendaItems().filter(i=>i.finished||i.live).map(i=>({title:i.title,date:i.date,favorites:i.favorites})),favorites});
}
function loadJeuSetMathsPosts(){
 if(jeuSetMathsPending)return jeuSetMathsPending;
 // Le fil de tennis se charge indépendamment des API scores : l'attente
 // d'un résultat ESPN ne doit plus masquer les publications sur téléphone.
 jeuSetMathsPending=fetchJeuSetMathsNews().then(posts=>{
  if(posts.length){
   jeuSetMathsPosts=posts;
   if(active==='actualites'||active==='accueil')softRender();
  }
  return posts;
 }).catch(()=>[]).finally(()=>{jeuSetMathsPending=null;});
 return jeuSetMathsPending;
}
function linkHtml(f){const q=encodeURIComponent(f.name);return `<div class="fav"><div class="details"><b>${esc(f.name)}</b><br><small>${esc(f.sport)} · ${esc(f.type)}</small></div><a target="_blank" rel="noopener noreferrer" href="https://news.google.com/search?q=${q}&hl=fr&gl=FR&ceid=FR%3Afr">Actualités ↗</a></div>`}

function agendaItems(){
 const verified=extraProgramFor(favorites,new Date());
 const extra=verifiedExtraFor(favorites,new Date());
 const expanded=active==='favori'&&favoritePhase==='past'&&agendaExtendedFor===agendaFavorite&&agendaExtendedPhase==='past'
  ?agendaExtended:[];
 const items=makeAgenda({
  teams:matches.map(m=>{
   const linked=linkedTeams.get(m.favorite);
   return linked?{...m,favorite:linked.player,additionalFavorites:[],uncertainParticipation:!m.stats}:m;
  }),individuals:individualResults,history:historyResults,
  verified:[...Object.values(ping).flatMap(p=>p.matches),...favorites.flatMap(f=>verified2026For(f.name)),...verified.past,...extra.past,...(verified.pending||[]),...(extra.pending||[])],
  expanded:[...expanded,...future.events,...verified.future,...extra.future]
 });
 // Joueur de football suivi : ajouté aux matchs où la feuille ESPN confirme
 // qu'il a joué ; un rattachement non confirmé n'apparaît que sur sa fiche.
 for(const item of items){
  const played=Object.entries(eventMedia.get(item.key)?.appearances||{});
  for(const [name,a] of played){
   if(a.played&&favorites.some(f=>f.name===name)&&!item.favorites.includes(name))item.favorites=[...item.favorites,name];
   if(item.uncertainParticipation&&item.favorite===name){
    if(a.played)item.uncertainParticipation=false;
    else item.favorites=item.favorites.filter(n=>n!==name);
   }
   if(item.uncertainNames?.includes(name)){
    item.uncertainNames=item.uncertainNames.filter(n=>n!==name);
    if(!a.played)item.favorites=item.favorites.filter(n=>n!==name);
   }
  }
  if(item.uncertainNames?.length&&!(active==='favori'&&item.uncertainNames.includes(agendaFavorite)))
   item.favorites=item.favorites.filter(n=>!item.uncertainNames.includes(n)||n===item.favorite);
 }
 // Course annoncée et passée (cyclisme) : résultat lu dans les articles du fil,
 // mémorisé pour rester affiché quand l'article sort du fil.
 const now=Date.now();
 let stored={};try{stored=JSON.parse(localStorage.getItem('monsport-race-results-v1')||'{}');}catch{}
 let changed=false;
 for(const item of items){
  // Courses cyclistes, épreuves de natation, tournois : résultat lu dans les titres.
  const individual=/cycl|swim|competition/i.test(String(item.type||''))||/cyclisme|natation/i.test(String(item.origin?.sport||''));
  if(!individual||!(item.isCompetition||item.pendingResult)||Date.parse(item.date)>now)continue;
  let found=competitionResultFromNews(item,[...rawNews,...news],favorites);
  if(found){if(!stored[item.key]){stored[item.key]=found;changed=true;}}
  else found=stored[item.key];
  if(!found)continue;
  Object.assign(item,{finished:true,live:false,pendingResult:false,isCompetition:false,status:'Terminé',score:found.label,resultRank:found.rank,
   source:found.article.source,sourceUrl:found.article.link,round:''});
 }
 if(changed)try{localStorage.setItem('monsport-race-results-v1',JSON.stringify(stored));}catch{}
 return items.filter(item=>item.favorites.length);
}
// Chargement différé et partagé par les deux onglets. Les calendriers
// lointains n'alourdissent ni l'accueil ni la mise à jour des scores en direct.
const future={events:[],until:0,loading:false,message:''};
async function loadFuture(){
 if(future.loading||future.until>Date.now()||!navigator.onLine)return;
 future.loading=true;future.message='';
 const now=new Date(),end=agendaWindow('semaine','future',now).to;
 try{
  const [scores,...rugby]=await Promise.all([
   futureSchedule(favorites,{leagues:ESPN_LEAGUES,monthsInRange,base:ESPN_BASE,espnFetch,
    getTennisMatches,espnName,espnScore,nationName},now),
   // Le relais World Rugby accepte au plus 90 jours autour d'une date.
   ...[0,90,180].filter(days=>+now+days*DAY_MS<=+end).map(days=>
    rugbyResults(new Date(+now+days*DAY_MS),1,Math.min(90,Math.ceil((end-now)/DAY_MS)-days)))
  ]);
  const incomplete=scores.failures||rugby.some(r=>r.notes.length);
  const events=[...scores.events,...rugby.flatMap(r=>r.events)].filter(e=>e.status==='À venir'&&Date.parse(e.date)>=+now&&Date.parse(e.date)<=+end);
  if(incomplete)future.message='Certains calendriers sont incomplets.';
  if(events.length||!incomplete)future.events=events;
 }catch{future.message='Calendrier étendu indisponible.';}
 finally{
  future.loading=false;future.until=Date.now()+(future.message?5:60)*60000;
  if((active==='semaine'&&weekPhase==='future')||(active==='favori'&&favoritePhase==='future'))softRender();
 }
}
function agendaPage(){
 const upcoming=(active==='favori'?favoritePhase:weekPhase)==='future';
 if(upcoming)loadFuture();
 return renderAgendaView({
  view:active==='favori'?'favori':'semaine',
  phase:active==='favori'?favoritePhase:weekPhase,
  sport:weekSport,compact:compactAgenda,shield:antiSpoiler?shield:null,
  favorite:agendaFavorite,favorites,items:agendaItems(),rankings:rankingsData,ping,
  loading,extendedLoading:upcoming?future.loading:active==='favori'&&favoritePhase==='past'&&agendaExtendedLoading,
  extendedError:upcoming?future.message:active==='favori'&&favoritePhase==='past'?agendaExtendedMessage:'',
  notes:upcoming?[]:[...scoreNotes,...individualNotes,...historyNotes],photos:photoMap,
  esc,safeUrl,now:new Date(),
  mediaFor:item=>{const media=eventMedia.get(item.key)||{};return {...media,facts:[...localFacts(item),...(media.facts||[])]};}
 });
}
// Faits disponibles sans appel réseau (tennis : têtes de série, pays, lieu).
function localFacts(item){
 const origin=item.origin||{},facts=[];
 const m=String(origin.espnNote||'').match(/^(?:\((\d+)\)\s*)?(.+?)\s*\(([A-Z]{3})\)\s+bt\s+(?:\((\d+)\)\s*)?(.+?)\s*\(([A-Z]{3})\)\s+(.+)$/);
 if(m){
  const side=(seed,name,country)=>name+' ('+(seed?'tête de série n°'+seed+', ':'')+country+')';
  facts.push({label:'Résultat',text:side(m[1],m[2],m[3])+' bat '+side(m[4],m[5],m[6])+' '+m[7]});
 }
 if(origin.games)facts.push({label:'Manches',text:origin.games});
 if(origin.venueName)facts.push({label:'Lieu',text:origin.venueName});
 return facts;
}
// Infos de match (essentiel, compte rendu, vidéo) : chargées en arrière-plan,
// affichées au fur et à mesure et mémorisées 10 jours sur l'appareil pour
// réapparaître immédiatement à l'ouverture suivante.
const MEDIA_KEY='monsport-media-v2',MEDIA_TTL=10*86400000;
(()=>{try{
 const saved=JSON.parse(localStorage.getItem(MEDIA_KEY)||'{}'),now=Date.now();
 for(const [key,entry] of Object.entries(saved))if(entry&&now-entry.saved<MEDIA_TTL)eventMedia.set(key,entry);
}catch{}})();
let mediaSaveTimer=null;
function saveEventMedia(){
 clearTimeout(mediaSaveTimer);
 mediaSaveTimer=setTimeout(()=>{try{localStorage.setItem(MEDIA_KEY,JSON.stringify(Object.fromEntries([...eventMedia].slice(-60))));}catch{}},400);
}
// Un match sans vidéo ou sans statistiques est réessayé (toutes les 2 h le
// premier jour, puis toutes les 12 h) : les résumés paraissent souvent plus tard.
function mediaIsStale(item,media){
 if(!media)return true;
 const complete=(media.videos||[]).some(v=>v.src)||media.youtube?.id;
 const hasFacts=!hasEspnSheet(item)||(media.facts||[]).length;
 if(complete&&hasFacts)return false;
 const age=Date.now()-(media.saved||0),sinceMatch=Date.now()-Date.parse(item.date);
 return age>(sinceMatch<36*3600000?2:12)*3600000;
}
const trackedFootballers=()=>favorites.filter(f=>f.type==='sportif'&&f.sport==='Football'&&f.level!=='articles').map(f=>f.name);
let mediaLoading=false;
async function prefetchEventMedia(){
 if(mediaLoading||!navigator.onLine)return;
 const since=Date.now()-8*86400000;
 const todo=agendaItems().filter(item=>item.finished&&!item.pendingResult&&!item.isCompetition&&Date.parse(item.date)>=since
  &&mediaIsStale(item,eventMedia.get(item.key))).slice(0,24);
 if(!todo.length)return;
 mediaLoading=true;
 let lastPaint=0;
 const paint=()=>{if(Date.now()-lastPaint>1500&&(active==='semaine'||active==='favori')){lastPaint=Date.now();softRender();}};
 const one=async item=>{
  const previous=eventMedia.get(item.key);
  const media={saved:Date.now(),videos:previous?.videos||[],youtube:previous?.youtube||null,external:previous?.external||null,facts:previous?.facts||[],appearances:previous?.appearances||{},eventId:String(item.origin?.espnEventId||'')};
  if(hasEspnSheet(item)){
   try{
    const details=await loadEventDetails(item,{athletes:trackedFootballers()});
    if(details.videos?.length)media.videos=details.videos;
    if(details.facts?.length)media.facts=details.facts;
    if(details.appearances)media.appearances=details.appearances;
   }catch{}
   eventMedia.set(item.key,media);paint();
  }
  const sides=String(item.title||'').split(/\s+[—–-]\s+/).map(x=>x.trim()).filter(Boolean);
  if(!media.videos.some(v=>v.src)&&workerUrl&&sides.length===2){
   const tennis=/tennis/i.test(String(item.type||'')+' '+String(item.origin?.leaguePath||''))&&!/table/i.test(String(item.type||''));
   try{const data=await request('/api/highlight',{q:sides.join(' ')+(tennis?' highlights':' résumé'),teams:sides.join('|'),c:String(item.competition||'').split(' · ')[0].slice(0,60)});if(data.video)media.youtube=data.video;media.external=data.video?null:(data.external||null);}catch{}
  }
  eventMedia.set(item.key,media);saveEventMedia();paint();
 };
 try{
  // Les plus récents d'abord, 5 à la fois.
  const queue=todo.sort((x,y)=>Date.parse(y.date)-Date.parse(x.date));
  await Promise.all(Array.from({length:5},async()=>{while(queue.length)await one(queue.shift());}));
 }finally{mediaLoading=false;}
 if(active==='semaine'||active==='favori')softRender();
}
async function loadAgendaExpanded(force=false){
 if(active!=='favori'||favoritePhase!=='past'||!navigator.onLine)return;
 const selected=favorites.find(f=>f.name===agendaFavorite&&f.level!=='articles');
 if(!selected){agendaExtended=[];agendaExtendedFor='';return;}
 const mode='past';
 const day=new Date().toISOString().slice(0,10);
 const cacheKey=selected.name+'|'+mode+'|'+day,local=agendaCache.get(cacheKey);
 if(!force&&local){
  agendaExtended=local.events;agendaExtendedFor=selected.name;agendaExtendedPhase=mode;
  agendaExtendedMessage=local.message;agendaExtendedLoading=false;render();return;
 }
 const token=++agendaRequest;
 agendaExtended=[];agendaExtendedFor=selected.name;agendaExtendedPhase=mode;
 agendaExtendedLoading=true;agendaExtendedMessage='';
 render();
 try{
  const fetches=[
   fetchAgendaFavorite(selected,{
    leagues:ESPN_LEAGUES,monthsInRange,base:ESPN_BASE,espnMonth,espnFetch,
    getTennisMatches,espnName,espnScore,nationName
   },(done,total)=>{
    if(token!==agendaRequest)return;
    const status=active==='favori'&&document.querySelector('.agenda-progress');
    if(status)status.textContent='Recherche des calendriers : '+done+'/'+total+' périodes';
   },new Date(),mode)
  ];
  // Le début des 12 derniers mois se situe actuellement fin 2025 :
  // récupérer également les résultats ATP/Challenger/ITF de cette année.
  // Les scores historiques restent des faits recoupés, pas du direct.
  const getPastTennis=mode==='past'&&selected.sport==='Tennis'&&selected.type==='sportif'
   &&new Date().getFullYear()===2026;
  if(getPastTennis)fetches.push(loadArchiveTennis([selected],2025));
  const results=await Promise.allSettled(fetches);
  if(token!==agendaRequest)return;
  const events=[],warnings=[];
  const main=results[0];
  if(main.status==='fulfilled'){
   events.push(...main.value.events);
   if(main.value.failures.length)warnings.push(main.value.failures.length+' période(s) ESPN indisponible(s) sur '+main.value.total+'.');
   if(main.value.total===0&&!getPastTennis)warnings.push('Pas de calendrier individuel complet connecté pour ce sport. Les résultats vérifiés restent disponibles.');
  }else warnings.push('Calendrier ESPN indisponible : '+String(main.reason?.message||main.reason));
  if(getPastTennis){
   const archive=results[1];
   if(archive?.status==='fulfilled'){
    events.push(...archive.value.events);
    warnings.push('Résultats 2025 issus des archives tennis (dates parfois approximatives).');
    const unavailable=archive.value.coverage?.some(c=>c.mode!=='weekly');
    if(unavailable)warnings.push('Certaines archives 2025 sont incomplètes ou indisponibles.');
   }else warnings.push('L’archive tennis de fin 2025 n’a pas pu être chargée.');
  }
  agendaExtended=events;
  agendaExtendedMessage=warnings.join(' ');
  agendaCache.set(cacheKey,{events,message:agendaExtendedMessage,saved:Date.now()});
 }catch(e){
  if(token!==agendaRequest)return;
  agendaExtendedMessage='Calendrier étendu indisponible : '+String(e.message||e);
 }finally{
  if(token===agendaRequest){agendaExtendedLoading=false;softRender();}
 }
}

let editorReturn='actualites',helpReturn='reglages';
const profiles=profileControls({
 session,storage:appStorage,esc,render,
 open(){
  if(active!=='reglages')editorReturn=active==='aide'?helpReturn:active;
  active='reglages';render();document.querySelector('#profileSettings').open=true;window.scrollTo({top:0});
 },
 close(){active=editorReturn;render();window.scrollTo({top:0});}
});
function updateLabel(){
 if(!navigator.onLine)return lastUpdated?'Dernier relevé '+ago(lastUpdated):'Hors connexion';
 return loading?'Actualisation…':partial?'Données partielles':lastUpdated?'Mis à jour '+ago(lastUpdated):'';
}
const shield=spoilerGuard(esc);
function render(){
 shield.view(JSON.stringify([active,weekPhase,favoritePhase,agendaFavorite,newsReadView,newsFocus]));
 const openStories=new Set([...document.querySelectorAll('.story-more[open]')].map(d=>d.dataset.story));
 const expanded=[...document.querySelectorAll('.preferences > details[open]')].map(el=>el.id);
 const tab=active==='aide'?'reglages':active;
 app.innerHTML='<main class="edition" data-page="'+tab+'" aria-busy="'+loading+'">'
  +'<header class="masthead"><h1>L’Épique<span>.</span></h1>'
  +'<nav class="sections" aria-label="Navigation principale">'+tabs.map(([id,label])=>
    '<button type="button" data-tab="'+id+'" aria-current="'+(id===tab?'page':'false')+'">'+navIcon(id)+'<span>'+label+'</span></button>').join('')+'</nav></header>'
  +(!navigator.onLine?'<div class="connection-notice" role="status">Hors connexion · dernière copie disponible</div>':'')
  +(partial&&!loading&&navigator.onLine&&active==='reglages'?'<div role="status" class="connection-notice">Actualisation partielle. Certaines sources sont indisponibles.</div>':'')
  +(cacheWarning?'<div role="status" class="connection-notice">Stockage indisponible. Certaines données ne seront pas conservées hors ligne.</div>':'')
  +profiles.banner(active)
  +'<div id="content">'+content()+'</div></main>';
 const readTabs=app.querySelector('.news-read-tabs');
 if(readTabs)app.querySelector('.masthead').append(readTabs);
 for(const id of expanded){
  const element=document.getElementById(id);
  if(element)element.open=true;
 }
 document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{
  if(el.dataset.tab==='reglages'&&active!=='reglages'&&active!=='aide')editorReturn=active;
  if(newsFocus)resetNewsScope();
  shield.reset();active=el.dataset.tab;newsKeep.clear();render();window.scrollTo({top:0});
  if(active==='favori'&&favoritePhase==='past')loadAgendaExpanded();
  // Tableau déjà en mémoire : aucun rechargement au changement d'onglet.
 });
 document.querySelectorAll('[data-reveal]').forEach(button=>button.onclick=()=>{
  const id=Number(button.dataset.reveal),top=button.getBoundingClientRect().top;
  shield.reveal(id);render();
  const shown=app.querySelector('[data-visible="'+id+'"]');
  if(shown){
   window.scrollBy(0,shown.getBoundingClientRect().top-top);
   shown.focus({preventScroll:true});
  }
 });
 const refreshButton=document.querySelector('#refresh');
 if(refreshButton)refreshButton.onclick=()=>{future.until=0;loadPress();loadPing();loadJeuSetMathsPosts();refresh();refreshRankings(true);};
 bindFeedSettings();
 document.querySelectorAll('.story-more').forEach(group=>{
  if(openStories.has(group.dataset.story))group.open=true;
  group.ontoggle=()=>{if(group.open)translatePage(group);else softRenderIfPending();};
 });
 bindReadState();
 bindReader();
 translatePage(app);
 bindContent();
 bindPreferences();
}
function bindFeedSettings(){
 const postsRefresh=document.querySelector('#jsmRefresh');
 if(postsRefresh)postsRefresh.onclick=()=>{
  postsRefresh.disabled=true;
  postsRefresh.textContent='Actualisation…';
  loadJeuSetMathsPosts().finally(()=>{
   if(postsRefresh.isConnected){postsRefresh.disabled=false;postsRefresh.textContent='Actualiser Jeu, set et maths';}
  });
 };
 document.querySelectorAll('[data-news-source]').forEach(button=>button.onclick=()=>{
  const name=button.dataset.newsSource;
  newsSelectedSources=newsSelectedSources.includes(name)?newsSelectedSources.filter(x=>x!==name):[...newsSelectedSources,name];saveFeed();
 });
 const allSources=document.querySelector('#newsSourcesAll');if(allSources)allSources.onclick=()=>{newsSelectedSources=[];saveFeed();};
 const unfold=document.querySelector('#newsExpanded');
 if(unfold)unfold.onchange=()=>{expandedNews=unfold.checked;saveFeed();document.querySelector('#newsExpanded')?.focus({preventScroll:true});};
 const more=document.querySelector('#newsDiscover');
 if(more)more.onchange=()=>{discover=more.checked;saveFeed();};
 const showAll=document.querySelector('#newsShowAll');if(showAll)showAll.onchange=()=>{newsShowAll=showAll.checked;saveFeed();};
 bindMarkAll();
}
function bindPreferences(){
 document.querySelectorAll('[data-theme-choice]').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.themeChoice);render();});
 document.querySelectorAll('[data-open-help]').forEach(b=>b.onclick=()=>{if(active!=='aide'){helpReturn=active;}active='aide';render();window.scrollTo({top:0});});
 document.querySelectorAll('[data-help-close]').forEach(b=>b.onclick=()=>{active=helpReturn||'semaine';render();window.scrollTo({top:0});});
 profiles.bind();
}
let mediaObserver;
function bindReader(){
 mediaObserver?.disconnect();
 const load=slot=>hydrateTweets(slot).then(()=>loadVideoPosters(slot));
 if('IntersectionObserver' in window)mediaObserver=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&entry.target.isConnected){
   mediaObserver.unobserve(entry.target);load(entry.target);
  }
 },{rootMargin:'500px 0px'});
 for(const slot of document.querySelectorAll('.inline-copy')){
  if(mediaObserver)mediaObserver.observe(slot);else load(slot);
 }
 for(const video of document.querySelectorAll('.stories video'))video.onended=softRenderIfPending;

 document.querySelectorAll('[data-read-article]').forEach(button=>{
  const card=button.closest('.news-card'),slot=card.querySelector('[data-article-content]');
  card.onclick=event=>{
   if(!event.target.closest('a,button,video')&&!window.getSelection()?.toString())button.click();
  };
  button.onclick=()=>{
   if(document.querySelector('dialog[open]'))return;
   const title=card.querySelector('h3');
   const dialog=document.createElement('dialog');
   dialog.className='reading';dialog.autofocus=true;dialog.setAttribute('aria-labelledby','reader-title');
   dialog.innerHTML='<div class="reader-bar"><button type="button" data-back>← Articles</button>'
    +'<a class="news-tap" href="'+esc(button.dataset.readArticle)+'" target="_blank" rel="noopener noreferrer">Source '+externalArrow+'</a></div>'
    +'<article><div class="byline"></div><h2 id="reader-title"></h2></article>';
   const article=dialog.querySelector('article'),heading=article.querySelector('h2');
   const byline=dialog.querySelector('.byline');
   for(const name of ['.sport-badge','.news-source','.news-date'])byline.append(card.querySelector(name).cloneNode(true));
   heading.textContent=title.textContent;
   if(title.lang==='en'){heading.lang='en';heading.dataset.auto='';}
   const image=card.querySelector('.article-visual:not(.image-failed,.club-crest) img');
   if(image&&!slot.querySelector('.jsm-native-gallery')){
    // La vignette est positionnée en absolu. La couverture appartient au flux du texte.
    const cover=new Image();
    cover.className='reader-cover';cover.alt='';cover.referrerPolicy='no-referrer';
    cover.src=image.currentSrc||image.src;article.append(cover);
   }
   article.append(slot);slot.hidden=false;app.append(dialog);dialog.showModal();
   const wrapper=card.closest('[data-article-key]'),key=wrapper.dataset.articleKey;
   const close=()=>dialog.close();
   let swiped=false;
   bindSwipe(dialog,article,()=>{swiped=true;close();});
   dialog.querySelector('[data-back]').onclick=close;
   dialog.onclose=()=>{
    slot.querySelectorAll('video').forEach(video=>video.pause());
    slot.hidden=true;card.querySelector('.news-text').append(slot);
    dialog.remove();
    if(swiped&&newsReadView!=='read')moveArticle(wrapper,true,true);
    else{button.focus({preventScroll:true});softRenderIfPending();}
   };
   if(newsReadView!=='read'&&!readArticles[key]){newsKeep.add(key);setRead(key,true);}
   const photo=article.querySelector(':scope > img');
   if(photo&&slot.querySelector('.news-body-image')?.src===photo.src)photo.remove();
   const end=slot.querySelector('[data-reader-close]');
   if(end)end.onclick=close;
   translatePage(dialog);load(slot);
  };
 });
}
function settingsPanels(){
 const theme=currentTheme();
 const sports=[...new Set(favorites.map(f=>f.sport).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
 return '<section class="preferences"><h2>Paramètres</h2>'+profiles.settings()+newsHtml({settingsOnly:true})
  +'<details id="appearance"><summary>Affichage et résultats</summary><div class="setting-body"><h3>Thème</h3><div class="theme-choice" role="group" aria-label="Thème">'
  +['light','dark'].map(id=>'<button type="button" class="button '+(theme===id?'':'ghost')+'" data-theme-choice="'+id+'" aria-pressed="'+(theme===id)+'">'+(id==='light'?'Clair':'Sombre')+'</button>').join('')+'</div>'
  +(sports.length>1?'<label>Sport dans Résultats<select id="agendaSport"><option value="">Tous les sports</option>'+sports.map(s=>'<option value="'+esc(s)+'" '+(s===weekSport?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>':'')
  +'<div class="spoiler-setting"><label class="setting-toggle"><input type="checkbox" id="antiSpoiler" aria-describedby="spoilerHint" '+(antiSpoiler?'checked':'')+'>Mode anti-spoiler</label>'
  +'<p id="spoilerHint">Masque les scores, les articles, les statistiques et les classements de ce profil. Révèle chaque élément à la demande. Le programme à venir reste visible.</p></div>'
  +'<label class="setting-toggle"><input type="checkbox" id="compactAgenda" '+(compactAgenda?'checked':'')+'>Vue compacte des résultats</label></div></details>'
  +'<details id="sharing"><summary>Partager L’Épique</summary><div class="setting-body"><button type="button" class="button ghost" data-share-app>Inviter sans mes favoris</button>'
  +'<button type="button" class="button ghost" data-share-selection>Partager mes favoris</button></div></details>'
  +'<details id="maintenance"><summary>Application <small>'+esc(APP_LABEL)+'</small></summary><div class="setting-body">'
  +'<span class="header-updated">'+updateLabel()+'</span><button id="refresh" class="button ghost" '+(loading?'disabled':'')+'>'+(loading?'Actualisation…':'Actualiser')+'</button>'
  +'<button type="button" class="button ghost" id="checkUpdates">Vérifier les mises à jour</button><span id="updateStatus" role="status"></span></div></details>'
  +'<button type="button" class="link-button" data-open-help>Mode d’emploi</button></section>';
}
function content(){if(active==='reglages')return settingsPanels();
if(active==='aide')return renderHelp({esc,version:APP_LABEL});
if(active==='semaine'||active==='favori')return agendaPage();
if(active==='classements'){
 const view=()=>renderRankingsView({selected:rankingSelected,live:rankingsData,favorites,loading:rankingsLoading,ageMax:rankAgeMax,country:rankCountry,esc,safeUrl});
 return antiSpoiler?shield.cover('rankings','Classements','Les positions peuvent révéler un résultat.','Afficher',view):view();
}
if(active==='accueil')return `${latestKouameHtml()}${latestSinnerHtml()}<section class="panel"><div class="row"><h2>🏆 Derniers résultats disponibles</h2><button class="button ghost" data-goto="resultats">Voir tout</button></div>${resultHtml()}</section><section class="panel"><div class="row"><h2>🎾🏀 Résultats individuels</h2><button class="button ghost" data-goto="resultats">Voir tout</button></div>${individualHtml(6)}</section><section class="panel"><div class="row"><h2>📰 Actualités récentes</h2><button class="button ghost" data-goto="actualites">Voir tout</button></div>${newsHtml()}</section><section class="panel"><h2>⭐ Accès rapide aux favoris</h2>${favorites.slice(0,6).map(linkHtml).join('')}</section>`;
if(active==='resultats')return `${latestKouameHtml()}${latestSinnerHtml()}<section class="panel"><h2>🏆 Résultats et prochains matchs</h2><p class="sub">Scores ESPN pour PSG, Real Madrid et Spurs, avec tentative de couverture des coupes, des Bleus en football et du XV de France aux Six Nations. Les statistiques de Wembanyama apparaissent dans le détail des matchs des Spurs. Données non officielles et non exhaustives.</p>${resultHtml()}</section><section class="panel"><h2>🎾 Tennis ATP / WTA et 🏀 détail NBA dans les matchs des Spurs</h2><p class="sub">Matchs des sportifs suivis au tennis (21 derniers et 14 prochains jours) et statistiques de Victor Wembanyama sur les derniers matchs des Spurs. ESPN : source publique non officielle, couverture partielle.</p>${individualHtml()}</section><section class="panel"><h2>🎾 Historique des matchs — ATP, Challenger et ITF</h2><p class="sub">Moïse Kouamé et tes autres joueurs suivis : résultats historiques, scores et tournois. Les données sont partielles et les relevés manuels sont identifiés.</p>${historyHtml()}</section><section class="panel"><h2>🔎 Rechercher un résultat sur le web</h2>${favorites.map(f=>`<div class="fav"><span class="details">${esc(f.name)}</span><a target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=${encodeURIComponent(f.name+' dernier résultat sportif')}">Voir ↗</a></div>`).join('')}</section>`;
if(active==='bilan')return renderAudit2026({favorites,historyResults,yearAudit,yearLoading,yearMessage,auditSelected,esc,safeUrl,date});
if(active==='actualites')return newsHtml();
return agendaPage()}
// Mise à jour ciblée du portrait : évite d'interrompre les chargements
// en remplaçant le DOM de toute l'application à chaque nouvelle photo.
function handlePhotoError(img){
 const name=img.dataset.photoName||'';
 const backup=safeUrl(photoMap[name]?.fallbackSrc);
 if(backup!=='#'&&!img.dataset.backupTried&&img.src!==backup){
  img.dataset.backupTried='1';img.src=backup;return;
 }
 img.closest('[data-photo-owner]')?.classList.add('photo-failed');
 if(name)clearPhotoCache([name]); // image cassée : retester au prochain essai
}
function syncPhoto(name,photo){
 photoMap[name]=photo;
 const src=safeUrl(photo?.src);
 if(src==='#')return;
 document.querySelectorAll('[data-photo-owner]').forEach(node=>{
  if(node.dataset.photoOwner!==name)return;
  const image=document.createElement('img');
  image.className='athlete-photo';image.dataset.photoName=name;
  image.alt='Photo ou logo de '+name;image.loading='lazy';image.decoding='async';
  image.addEventListener('error',()=>handlePhotoError(image));
  const fallback=document.createElement('span');
  fallback.className='portrait-error-initials';fallback.textContent=photoInitials(name);
  node.classList.remove('portrait-placeholder','photo-failed');
  node.removeAttribute('aria-hidden');
  if(!node.classList.contains('fav-thumb'))node.classList.add('portrait-wrap');
  node.replaceChildren(image,fallback);
  image.src=src;
 });
 if(active==='favori'&&name===agendaFavorite&&photo.creditUrl){
  const host=document.querySelector('.favorite-profile-name');
  if(host){
   let credit=host.querySelector('a');
   if(!credit){credit=document.createElement('a');host.append(credit);}
   credit.href=safeUrl(photo.creditUrl);credit.target='_blank';credit.rel='noopener noreferrer';
   credit.textContent='Image · crédit ↗';
  }
 }
 const status=document.querySelector('#photoStatus');
 if(status)status.textContent=Object.keys(photoMap).length+'/'+favorites.length+' images identifiées (chargement selon disponibilité).';
}
async function reloadPhotos(clear=false){
 const token=++photoRequest;
 if(clear){clearPhotoCache(favorites);photoMap={};}
 const result=await loadFavoritePhotos(favorites,(name,photo)=>{
  if(token===photoRequest)syncPhoto(name,photo);
 });
 if(token!==photoRequest)return {};
 photoMap={...photoMap,...result};
 const status=document.querySelector('#photoStatus');
 if(status)status.textContent=Object.keys(photoMap).length+'/'+favorites.length+' images identifiées ; les autres affichent des initiales.';
 return result;
}
// Un poster refusé par X laisse un rectangle noir. Garder la première image
// de la vidéo tant que la miniature n'a pas effectivement chargé.
function loadVideoPosters(slot){
 if(!slot.isConnected||slot.hidden)return;
 for(const video of slot.querySelectorAll('video[data-poster]')){
  const poster=new Image();
  poster.referrerPolicy='no-referrer';
  poster.onload=()=>{if(video.isConnected&&video.paused&&!video.currentTime)video.poster=poster.src;};
  poster.src=video.dataset.poster;
  delete video.dataset.poster;
 }
}
// Photos et vidéos des tweets intégrés à un article, chargées à l'ouverture.
async function hydrateTweets(slot){
 const holders=[...slot.querySelectorAll('.news-tweet-media[data-tweet-id]:empty')];
 if(!holders.length)return;
 const ids=[...new Set(holders.map(h=>h.dataset.tweetId))];
 await lookupMedia(ids,tweetMedia,{
  relay:async ids=>(await request('/api/tweets',{ids:ids.join(',')})).tweets,
  available:()=>slot.isConnected&&!slot.hidden
 });
 for(const holder of holders){
  const known=tweetMedia.get(holder.dataset.tweetId);
  if(!holder.isConnected)continue;
  if(known?.media.length)holder.outerHTML=renderBlocks(known.media,esc);
 }
}
// Image qui ne charge pas (anti-hotlink, réseau) : un second essai passe par
// le relais pour les hôtes connus ; sinon l'emplacement se replie proprement.
const PROXY_HOSTS=['static.fflose.com','fflose.com','pbs.twimg.com','i.ytimg.com'];
document.addEventListener('error',event=>{
 const image=event.target;
 if(!(image instanceof HTMLImageElement)||!image.matches('.article-thumb-image,.reader-cover,.news-body-image,.result-hero-image'))return;
 let host='';try{host=new URL(image.currentSrc||image.src).hostname;}catch{}
 if(!image.dataset.retried&&workerUrl&&PROXY_HOSTS.includes(host)){
  image.dataset.retried='1';
  image.src=workerUrl+'/api/image?url='+encodeURIComponent(image.src);
  return;
 }
 if(image.matches('.article-thumb-image'))image.closest('.article-visual')?.classList.add('image-failed');
 else if(image.matches('.reader-cover'))image.remove();
 else if(image.matches('.news-body-image'))image.closest('figure')?.remove();
 else image.closest('.result-hero')?.classList.add('no-image');
},true);
window.addEventListener('message',event=>{
 if(!/^https:\/\/www\.youtube(?:-nocookie)?\.com$/.test(event.origin))return;
 let data;try{data=typeof event.data==='string'?JSON.parse(event.data):event.data;}catch{return;}
 if(data?.event!=='onError'&&!(data?.event==='infoDelivery'&&data.info?.error))return;
 for(const frame of document.querySelectorAll('iframe.result-youtube'))if(frame.contentWindow===event.source)frame.youtubeFailed?.();
});
// --- Thème clair (par défaut) ou sombre -------------------------------------
const THEME_KEY='monsport-theme-v1';
function currentTheme(){try{return localStorage.getItem(THEME_KEY)==='dark'?'dark':'light';}catch{return 'light';}}
function applyTheme(theme){
 try{localStorage.setItem(THEME_KEY,theme);}catch{}
 document.documentElement.dataset.theme=theme;
 const link=document.getElementById('themeCss');
 if(link)link.href=(theme==='dark'?'./style.css':'./style-light.css')+'?v='+APP_VERSION;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#121719':'#fffefa');
}
// --- Articles lus / à lire ---------------------------------------------------
function moveArticle(wrapper,toRead,immediate=false){
 const key=wrapper?.dataset.articleKey;if(!key)return;
 setRead(key,toRead);newsKeep.delete(key);
 const finish=()=>{
  if(!wrapper.isConnected)return;
  // Une carte dépliée peut faire plusieurs écrans. Le texte suivant doit
  // commencer à sa première ligne, même depuis le bas du texte précédent.
  const rect=wrapper.getBoundingClientRect(),scroll=window.scrollY+Math.min(0,rect.top);
  render();window.scrollTo(0,Math.max(0,scroll));
 };
 if(immediate){finish();return;}
 wrapper.classList.add('news-swipe-out');
 setTimeout(finish,220);
}
function resetNewsScope(name=''){
 newsFocus=name;newsKeep.clear();newsReadView='unread';
}
function bindMarkAll(){
 const all=document.querySelector('#newsMarkAll');
 if(all)all.onclick=()=>{
  const keys=newsHtml({unreadOnly:true});
  if(!keys.length||!confirm('Marquer '+keys.length+' article'+(keys.length>1?'s':'')+' comme lu'+(keys.length>1?'s':'')+' ?'))return;
  keys.forEach(k=>{readArticles[k]=Date.now();newsKeep.delete(k);});saveRead();render();
 };
}
function bindReadState(){
 const openPress=document.querySelector('[data-favorite-articles]');
 if(openPress)openPress.onclick=()=>{
  resetNewsScope(agendaFavorite);active='actualites';render();window.scrollTo({top:0});
 };
 const allNews=document.querySelector('[data-all-news]');
 if(allNews)allNews.onclick=()=>{resetNewsScope();render();window.scrollTo({top:0});};
 document.querySelectorAll('[data-news-view]').forEach(b=>b.onclick=()=>{newsReadView=b.dataset.newsView;newsKeep.clear();render();window.scrollTo({top:0});});
 document.querySelectorAll('[data-mark-read]').forEach(b=>b.onclick=e=>{e.stopPropagation();moveArticle(b.closest('.news-swipe'),newsReadView!=='read');});
 document.querySelectorAll('.news-swipe a.news-tap,.news-swipe .jsm-native-footer a').forEach(a=>a.addEventListener('click',()=>{
  const key=a.closest('.news-swipe')?.dataset.articleKey;
  if(key&&newsReadView!=='read'){newsKeep.add(key);setRead(key,true);}
 }));
 document.querySelectorAll('.news-swipe').forEach(wrapper=>
  bindSwipe(wrapper,wrapper.querySelector('.news-card'),()=>moveArticle(wrapper,newsReadView!=='read')));
}
// Glissement vers la gauche (doigt ou souris) : au-delà de 35 % de la largeur
// ou d'un geste rapide, l'article change de catégorie. Le défilement vertical
// reste libre (touch-action: pan-y).
function bindSwipe(wrapper,card,complete){
 let start=null,horizontal=false,dx=0;
 const cancel=()=>{
  start=null;horizontal=false;dx=0;card.style.transform='';
  wrapper.classList.remove('swiping');wrapper.style.removeProperty('--swipe');
 };
 wrapper.addEventListener('pointerdown',e=>{
  cancel();
  if(!e.isPrimary||e.button!==0||e.target.closest('a,button,video,iframe,input,select,summary,[contenteditable]'))return;
  start={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now()};
 });
 wrapper.addEventListener('pointermove',e=>{
  if(start?.id!==e.pointerId)return;
  const x=e.clientX-start.x,y=e.clientY-start.y;
  if(!horizontal){
   if(Math.max(Math.abs(x),Math.abs(y))<9)return;
   if(x>=0||-x<Math.abs(y)*1.3||window.getSelection()?.toString()){cancel();return;}
   horizontal=true;wrapper.setPointerCapture?.(e.pointerId);wrapper.classList.add('swiping');
  }
  dx=Math.min(0,x);card.style.transform='translateX('+dx+'px)';
  wrapper.style.setProperty('--swipe',Math.min(1,-dx/(wrapper.offsetWidth*.35)).toFixed(2));
 });
 wrapper.addEventListener('pointercancel',cancel);
 wrapper.addEventListener('pointerup',e=>{
  if(start?.id!==e.pointerId)return;
  const fast=-dx/Math.max(1,Date.now()-start.time)>0.6&&dx<-45;
  const distance=Math.min(wrapper.clientWidth,card.clientWidth)*.35;
  const done=horizontal&&-dx>Math.abs(e.clientY-start.y)*1.2&&(-dx>distance||fast);
  const dragged=horizontal;
  cancel();
  if(dragged){
   const suppress=event=>{event.preventDefault();event.stopPropagation();};
   wrapper.addEventListener('click',suppress,{once:true,capture:true});
   setTimeout(()=>wrapper.removeEventListener('click',suppress,true),250);
  }
  if(done){card.style.transform='translateX(-110%)';complete();}
  else softRenderIfPending();
 });
}
function bindContent(){
 document.querySelectorAll('[data-calendar]').forEach(button=>button.onclick=()=>{
  const key=button.closest('[data-event-detail]').dataset.eventDetail;
  const item=agendaItems().find(e=>e.key===key);
  if(item)downloadEvent(item);
 });
 // Chaque carte développe son résumé local ; la feuille ESPN détaillée
 // n'est téléchargée qu'au moment du premier clic.
 document.querySelectorAll('[data-event-detail]').forEach(card=>{
  card.addEventListener('toggle',async()=>{
   if(!card.open){softRenderIfPending();return;}
   if(card.dataset.detailLoaded==='1')return;
   card.dataset.detailLoaded='1';
   const item=agendaItems().find(x=>x.key===card.dataset.eventDetail);
   const slot=card.querySelector('.detail-live-slot');
   if(!item||!slot)return;
   slot.textContent='Chargement…';
   try{
    const details=await loadEventDetails(item);
    if(card.isConnected){
     const cycling=/cycl/i.test(String(item.type||''))||/cyclisme/i.test(String(item.origin?.sport||''));
     slot.innerHTML=cycling?'':renderEventDetails(details,esc);
     if(cycling&&workerUrl){
      const holder=document.createElement('div');holder.className='race-classification-slot';holder.textContent='Classement…';
      slot.prepend(holder);
      const query=cyclingQuery(item);
      const rider=item.favorites.find(n=>favorites.some(f=>f.name===n&&f.sport==='Cyclisme'))||item.favorite;
      request('/api/race-result',{...query,rider}).then(data=>{if(holder.isConnected)holder.innerHTML=renderClassification(data,esc,rider);})
       .catch(e=>{if(holder.isConnected)holder.innerHTML='<p class="agenda-recap-note">Classement indisponible : '+esc(String(e.message||e))+'</p>';});
     }
    }
   }catch(e){
    if(card.isConnected)slot.textContent='Données détaillées indisponibles : '+String(e.message||e);
   }
  });
 });
 document.querySelectorAll('[data-stop]').forEach(el=>el.addEventListener('click',event=>event.stopPropagation()));
 // Résumé vidéo : lancé depuis la grande photo (qui laisse place au lecteur)
 // ou depuis le bouton ; un second appui ou « Fermer » revient à l'état initial.
 const showPlayer=(button,player)=>{
  const hero=button.closest('.result-hero'),slot=button.parentElement.querySelector('.result-video-slot');
  if(!slot)return;
  const close=()=>{slot.replaceChildren();hero?.classList.remove('playing');if(!hero)button.textContent='▶ Résumé vidéo';softRenderIfPending();};
  if(slot.firstChild){close();return;}
  const shut=document.createElement('button');
  shut.type='button';shut.className='result-video-close';shut.textContent='✕ Fermer la vidéo';
  shut.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();close();});
  player.addEventListener('click',e=>e.stopPropagation());
  slot.replaceChildren(player,...(hero?[shut]:[]));
  if(hero)hero.classList.add('playing');else button.textContent='✕ Fermer la vidéo';
 };
 document.querySelectorAll('[data-play-video]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();
  const video=document.createElement('video');
  video.className='result-video';video.controls=true;video.playsInline=true;video.preload='metadata';
  if(button.dataset.poster)video.poster=button.dataset.poster;
  video.src=button.dataset.playVideo;
  video.addEventListener('error',()=>{
   const page=button.dataset.videoPage,slot=button.parentElement.querySelector('.result-video-slot');
   if(slot)slot.innerHTML=page&&page!=='#'?'<a class="result-replay ghost" href="'+esc(page)+'" target="_blank" rel="noopener noreferrer">▶ Ouvrir la vidéo sur ESPN ↗</a>':'<p class="news-reader-note">Vidéo indisponible sur cet appareil.</p>';
  },{once:true});
  showPlayer(button,video);
  video.play?.().catch(()=>{});
 }));
 document.querySelectorAll('[data-youtube-id]').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();
  // Vidéo principale puis vidéos de remplacement : si YouTube signale une
  // erreur de lecture (vidéo retirée, intégration refusée), on passe à la suivante.
  const ids=[button.dataset.youtubeId,...String(button.dataset.youtubeAlt||'').split(',')].filter(id=>/^[\w-]{6,20}$/.test(id));
  if(!ids.length)return;
  const frame=document.createElement('iframe');
  frame.className='result-youtube';
  frame.title='Résumé vidéo';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  // YouTube exige un référent pour les vidéos intégrées (la page est en no-referrer).
  frame.referrerPolicy='strict-origin-when-cross-origin';
  let index=0;
  const load=()=>{frame.dataset.videoId=ids[index];frame.src='https://www.youtube-nocookie.com/embed/'+ids[index]+'?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin='+encodeURIComponent(location.origin);};
  frame.addEventListener('load',()=>{try{frame.contentWindow.postMessage(JSON.stringify({event:'listening',id:1,channel:'widget'}),'https://www.youtube-nocookie.com');}catch{}});
  frame.youtubeFailed=()=>{
   if(++index<ids.length){load();return;}
   const slot=frame.parentElement;
   if(slot)slot.innerHTML='<p class="news-reader-note result-video-error">Cette vidéo ne peut pas être lue ici. <a href="https://www.youtube.com/watch?v='+esc(ids[0])+'" target="_blank" rel="noopener noreferrer">Ouvrir sur YouTube ↗</a></p>';
  };
  load();
  showPlayer(button,frame);
 }));
 // Image d'article indisponible : afficher uniquement le pictogramme sportif.
 // Les photos d'un post s'affichent comme des médias ordinaires, sans iframe X.
 document.querySelectorAll('img.jsm-native-image').forEach(image=>{
  const fail=()=>{
   image.hidden=true;
   const label=image.closest('figure')?.querySelector('.jsm-native-image-error');
   if(label)label.hidden=false;
  };
  image.addEventListener('error',fail,{once:true});
  if(image.complete&&image.naturalWidth===0)fail();
 });
 document.querySelectorAll('video.jsm-native-video').forEach(video=>{
  video.addEventListener('error',()=>{
   video.insertAdjacentHTML('afterend','<p class="jsm-native-note">Vidéo temporairement indisponible depuis X.</p>');
   video.hidden=true;
  },{once:true});
 });
 // Si une URL Wikimedia ne charge pas, montrer immédiatement les initiales
 // plutôt qu'une image cassée.
 document.querySelectorAll('img.athlete-photo').forEach(img=>{
  img.addEventListener('error',()=>handlePhotoError(img));
 });
 function showBoard(id,target=''){
  rankingSelected=id;rankAgeMax='';rankCountry='';rankQuery='';active='classements';
  render();
  const person=target&&Array.from(document.querySelectorAll('.rank-row .rank-person')).find(el=>el.title===target);
  if(person){
   const row=person.closest('.rank-row');
   row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'});
  }else window.scrollTo({top:0});
 }
 const board=document.querySelector('#rankBoard');
 if(board)board.onchange=()=>showBoard(board.value);
 document.querySelectorAll('[data-rank-select]').forEach(el=>el.onclick=()=>showBoard(el.dataset.rankSelect,el.dataset.rankTarget));
 const find=document.querySelector('#rankSearch');
 if(find){
  const entries=Array.from(document.querySelectorAll('.rank-row .rank-person'),el=>
   ({row:el.closest('.rank-row'),key:rankingSearchKey(el.title,find.dataset.sport)}));
  find.value=rankQuery;
  find.oninput=()=>{
   rankQuery=find.value;
   const q=norm(rankQuery);
   let count=0;
   for(const {row,key} of entries){
    row.hidden=!key.includes(q);
    if(!row.hidden)count++;
   }
   document.querySelector('#rankMatches').textContent=!q?'':count?count+' sur '+entries.length:'Aucun résultat';
   const wrap=document.querySelector('.rank-table-scroll');
   if(wrap){wrap.hidden=!count;wrap.scrollTop=0;}
  };
  if(rankQuery)find.oninput();
 }
 const rankAge=document.querySelector('#rankAgeMax');
 if(rankAge)rankAge.onchange=()=>{rankAgeMax=rankAge.value;render();};
 const rankNation=document.querySelector('#rankCountry');
 if(rankNation)rankNation.onchange=()=>{rankCountry=rankNation.value;render();};
 const rankReset=document.querySelector('#rankFilterReset');
 if(rankReset)rankReset.onclick=()=>{rankAgeMax='';rankCountry='';rankQuery='';render();};
 document.querySelectorAll('[data-rank-favorite]').forEach(el=>el.onclick=()=>{
  const name=el.dataset.rankFavorite;
  if(!favorites.some(f=>f.name===name))return;
  agendaFavorite=name;favoritePhase='stats';active='favori';render();window.scrollTo({top:0});
 });
 document.querySelectorAll('[data-view-ranking]').forEach(el=>el.onclick=()=>showBoard(el.dataset.viewRanking));

 const sportPicker=document.querySelector('#agendaSport');
 if(sportPicker)sportPicker.onchange=()=>{weekSport=sportPicker.value;saveFeed();};
 const protection=document.querySelector('#antiSpoiler');
 if(protection)protection.onchange=()=>{
  antiSpoiler=protection.checked;shield.reset();saveFeed();
  document.querySelector('#antiSpoiler')?.focus({preventScroll:true});
 };
 const compact=document.querySelector('#compactAgenda');
 if(compact)compact.onchange=()=>{
  compactAgenda=compact.checked;
  try{appStorage.setItem(compactKey(session.profile.id),compactAgenda?'1':'0');}catch{cacheWarning=true;}

 };
 const preview=document.querySelector('[data-next-fixture]');
 if(preview)preview.onclick=()=>{
  weekPhase='future';render();
  const card=Array.from(document.querySelectorAll('[data-event-detail]')).find(el=>el.dataset.eventDetail===preview.dataset.nextFixture);
  if(card){
   card.open=true;card.querySelector('summary').focus({preventScroll:true});
   card.scrollIntoView({block:'center'});
  }
 };
 document.querySelectorAll('[data-agenda-phase]').forEach(button=>button.onclick=()=>{
  if(active==='favori'){
   favoritePhase=button.dataset.agendaPhase;
   agendaRequest++;agendaExtended=[];agendaExtendedFor='';agendaExtendedPhase='';
   render();if(favoritePhase==='past')loadAgendaExpanded();
  }else{weekPhase=button.dataset.agendaPhase;render();}
 });
 const picker=document.querySelector('#agendaFavorite');
 if(picker)picker.onchange=()=>{
  agendaFavorite=picker.value;agendaRequest++;agendaExtendedFor='';agendaExtendedPhase='';agendaExtended=[];agendaExtendedMessage='';
  render();if(favoritePhase==='past')loadAgendaExpanded();
 };
 const auditChoice=document.querySelector('#auditChoice');if(auditChoice)auditChoice.onchange=()=>{auditSelected=auditChoice.value;render()};const auditButton=document.querySelector('#auditRun');if(auditButton)auditButton.onclick=runYearAudit;const sinnerButton=document.querySelector('#goSinnerHistory');if(sinnerButton)sinnerButton.onclick=()=>{active='resultats';historyFilter=favorites.find(f=>f.sport==='Tennis'&&/sinner/i.test(f.name))?.name||'Tous';historyYear='2026';historyAll=true;refreshHistory();document.querySelector('#historyFilter')?.scrollIntoView({behavior:'smooth'});};const ys=document.querySelector('#historyYear');if(ys)ys.onchange=()=>{historyYear=ys.value;historyAll=false;refreshHistory()};const go=document.querySelector('#goKouameHistory');if(go)go.onclick=()=>{active='resultats';historyFilter=favorites.find(f=>f.sport==='Tennis'&&/kouam/i.test(f.name))?.name||'Tous';historyYear='2026';historyAll=true;refreshHistory();document.querySelector('#historyFilter')?.scrollIntoView({behavior:'smooth'});};const hFilter=document.querySelector('#historyFilter');if(hFilter)hFilter.onchange=()=>{historyFilter=hFilter.value;historyAll=false;render()};const hToggle=document.querySelector('#historyToggle');if(hToggle)hToggle.onclick=()=>{historyAll=!historyAll;render()};const updateButton=document.querySelector('#checkUpdates');if(updateButton)updateButton.onclick=forceUpdate;document.querySelectorAll('[data-goto]').forEach(e=>e.onclick=()=>{active=e.dataset.goto;render()});}
async function forceUpdate(){
 const button=document.querySelector('#checkUpdates'),status=document.querySelector('#updateStatus');
 if(button)button.disabled=true;
 if(status)status.textContent='Recherche des mises à jour…';
 try{
  if('serviceWorker' in navigator){
   const registration=await navigator.serviceWorker.getRegistration('./');
   if(registration)await registration.update();
  }
  const url=new URL('./',location.href);
  url.searchParams.set('maj',String(Date.now()));
  location.replace(url.href);
 }catch(error){
  if(status)status.textContent='Impossible de vérifier la mise à jour : '+String(error.message||error);
  if(button)button.disabled=false;
 }
}
async function runYearAudit(){
 if(yearLoading)return;
 yearLoading=true;yearMessage='Recherche annuelle en préparation…';render();
 try{
  yearAudit=await auditEspn2026(favorites,ESPN_LEAGUES,(done,total)=>{
   yearMessage='Périodes interrogées : '+done+'/'+total;
   const p=document.querySelector('#yearProgress');if(p)p.textContent=yearMessage;
  });
  yearMessage='Terminé : '+yearAudit.successfulQueries+'/'+yearAudit.totalQueries+' périodes ESPN récupérées.';
 }catch(e){yearMessage='Bilan annuel ESPN non disponible : '+String(e.message||e);}
 finally{yearLoading=false;render();}
}
async function request(path,params){const u=new URL(workerUrl+path);Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,v));const response=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('HTTP '+response.status);return response.json()}

// Rugby international (Championnat des Nations, tests…) : World Rugby via le
// relais, score en direct. ESPN ne couvre pas ces compétitions.
const RUGBY_FR={'South Africa':'Afrique du Sud','New Zealand':'Nouvelle-Zélande','Australia':'Australie','Argentina':'Argentine','Ireland':'Irlande','England':'Angleterre','Scotland':'Écosse','Wales':'Pays de Galles','Italy':'Italie','Fiji':'Fidji','Japan':'Japon','Georgia':'Géorgie','USA':'États-Unis','Spain':'Espagne','Portugal':'Portugal','Uruguay':'Uruguay','Chile':'Chili','Romania':'Roumanie','Canada':'Canada','Samoa':'Samoa','Tonga':'Tonga'};
async function rugbyResults(date=new Date(),past=8,horizon=60){
 // Toute sélection nationale de rugby choisie (World Rugby, nom anglais).
 const teams=favorites.filter(f=>f.sport==='Rugby'&&f.wr);
 if(!teams.length||!workerUrl)return {events:[],notes:[]};
 const today=date.toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
 const events=[],notes=[],failed=[];
 await Promise.all(teams.map(async fav=>{
  try{
   const data=await request('/api/rugby-live',{date:today,past,future:horizon,team:fav.wr});
   if(!Array.isArray(data.matches))throw Error('Réponse incomplète');
   for(const m of data.matches.filter(m=>m.teams.some(t=>t.name===fav.wr)&&!/women|féminin|u20|sevens|7s/i.test(m.competition))){
    const [home,away]=m.teams.map(t=>RUGBY_FR[t.name]||t.name);
    const status=/^C/.test(m.status)?'Terminé':/^(L|HT)/.test(m.status)?'En cours':'À venir';
    const started=status!=='À venir';
    // Verdict du point de vue de la sélection suivie (« XV d’Irlande » ≠ « Irlande »).
    const side=m.teams.findIndex(t=>t.name===fav.wr),[a,b]=[+m.scores[side],+m.scores[1-side]];
    const outcome=status==='Terminé'&&Number.isFinite(a)&&Number.isFinite(b)?(a>b?'Victoire':a<b?'Défaite':'Nul'):null;
    events.push({id:'wr-'+m.id,home,away,homeScore:started?String(m.scores[0]??''):null,awayScore:started?String(m.scores[1]??''):null,outcome,
     date:m.start,status,favorite:fav.name,competition:String(m.competition).replace(/Nations Championship/,'Championnat des Nations'),
     round:status==='En cours'&&m.clock&&m.clock!=='00:00'?String(m.clock):'',source:'World Rugby (direct)',sourceUrl:'https://www.world.rugby/fixtures'});
   }
  }catch(e){failed.push('wr:'+fav.name);notes.push('Rugby ('+fav.name+') indisponible : '+String(e.message||e));}
 }));
 return {events,notes,failed};
}
async function refresh(){
 if(loading)return;
 if(!navigator.onLine){softRender();return;}
 loading=true;errors=[];softRender();
 try{
  // Google Actualités refuse les requêtes du relais Cloudflare (HTTP 503) :
  // les médias passent par /api/sports-news, FFL directement ou par le relais.
  const mediaFailures=new Set();
  // Première ouverture : publier les médias reçus sans attendre tous les scores.
  const firstBatch=items=>{
   if(loading&&items.length&&!news.length&&active==='actualites'){
    news=items;softRender();
   }
   return items;
  };
  const [espn,tennis,extraNews,fflNews,rugby,explorer]=await Promise.all([
   espnResults(),
   tennisResults(),
   fetchSportsNews(favorites,new Date(),workerUrl,mediaFailures).then(firstBatch).catch(()=>{mediaFailures.add('all');return [];}),
   fetchFFLNews().then(firstBatch).catch(()=>{mediaFailures.add('FFL');return [];}),
   rugbyResults(),
   tennisExplorerResults().catch(()=>[]),
  ]);
  scoreNotes=[...espn.notes,...rugby.notes];individualNotes=[];
  const failed=new Set([...(espn.failed||[]),...(rugby.failed||[]),...(tennis.failed||[])]);
  const teamResults=reconcileResults(matches,[...espn.events,...rugby.events],failed,lastUpdated);
  // Un échec d'une feuille de match NBA ne doit jamais bloquer les scores des clubs.
  const nba=await wembanyamaResults(teamResults.filter(m=>!m.retained));
  const trackedWemby=favorites.find(f=>f.type==='sportif'&&f.sport==='Basketball'&&/wemban[yi]ama/i.test(cleanName(f.name)));
  matches=trackedWemby?mergeSpursAndWembanyama(teamResults,nba.events,trackedWemby.name):teamResults;
  // Les stats NBA sont attachées à la rencontre Spurs : pas de seconde carte individuelle.
  const archived=[...tennis.events,...historyResults,...favorites.flatMap(f=>verified2026For(f.name))];
  individualResults=reconcileResults(individualResults,[...tennis.events,...tennisExplorerItems(explorer,favorites,archived)],failed,lastUpdated);
  individualNotes.push(...tennis.notes,...nba.notes);
  const relayHasFfl=extraNews.some(a=>a.source==='FFL');
  relayStatus={articles:extraNews.filter(a=>a.source!=='ESPN').length,ffl:relayHasFfl?extraNews.filter(a=>a.source==='FFL').length:fflNews.length,fflSource:relayHasFfl?'relais':fflNews.length?'direct':'aucun'};
  if(relayHasFfl)mediaFailures.delete('FFL');
  const retained=news.filter(n=>mediaFailures.has('all')||mediaFailures.has(
   n.source==='FFL'?'FFL':n.source==='ESPN'?'ESPN':'RSS'));
  rawNews=[...extraNews,...fflNews];
  news=recentArticles([...extraNews,...fflNews,...retained],new Date());
  const primaryFailure=[...failed].some(path=>!ESPN_LEAGUES.find(l=>l.url===path)?.optional);
  partial=primaryFailure||mediaFailures.size>0||matches.some(m=>m.retained);
  if(mediaFailures.size)scoreNotes.push('Certains médias sont indisponibles. Les articles de la semaine restent consultables.');
  if(!workerUrl&&!news.length&&!jeuSetMathsPosts.length)errors.push('Aucun article reçu de FFL, ESPN ou Jeu, set et maths. Le relais Cloudflare est facultatif.');
  else if(!news.length&&!jeuSetMathsPosts.length)errors.push('Aucune actualité reçue du relais.');
  if((!failed.size&&!mediaFailures.size)||matches.some(m=>!m.retained)||individualResults.some(m=>!m.retained)||extraNews.length||fflNews.length){
   lastUpdated=Date.now();writeSnapshot();
  }
  prefetchEventMedia().catch(()=>{});
 }catch(e){partial=true;errors.push('Actualisation impossible : '+String(e.message||e));}
 finally{loading=false;softRender();scheduleLiveRefresh();}
}
// Match d'un favori en cours : nouvelle actualisation dans 60 s, tant que
// l'appli est visible. Aucun rechargement en dehors des matchs en direct.
let liveTimer=null;
function scheduleLiveRefresh(){
 clearTimeout(liveTimer);
 if(!agendaItems().some(item=>item.live))return;
 liveTimer=setTimeout(()=>{if(!document.hidden&&navigator.onLine)refresh();else scheduleLiveRefresh();},60000);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||!navigator.onLine)return;
 if(agendaItems().some(item=>item.live)||Date.now()-lastUpdated>15*60000)refresh();
 if(active==='classements')refreshRankings(true);
});
// L'écran est utilisable tout de suite. Les douze mois d'historique ESPN
// sont chargés à l'ouverture de la fiche du favori, jamais au démarrage.
async function startApp(){
 render();
 await Promise.allSettled([refresh(),loadPress(),loadJeuSetMathsPosts(),refreshHistory(),refreshRankings(),reloadPhotos(),loadPing()]);
 prefetchEventMedia().catch(()=>{});
}
startApp().catch(error=>{
 console.warn('Initialisation partielle',error);
 render();
});
if('serviceWorker' in navigator){
 // Une mise à jour de la PWA ne doit JAMAIS recharger l'écran d'un favori.
 // Le seul rechargement volontaire reste le bouton « Vérifier et recharger ».
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
  registration.update().catch(()=>{});
  document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)registration.update().catch(()=>{});
  });
 }).catch(()=>{});
}

// Mise à jour du bandeau réseau sans rechargement : les données locales restent consultables.
window.addEventListener('online',()=>{softRender();refresh();refreshRankings(true);loadPress();loadPing();loadJeuSetMathsPosts();});
window.addEventListener('offline',softRender);
