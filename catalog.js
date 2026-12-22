// L'Épique — catalogue des favoris et sélection propre à chaque appareil.
// Sans réglage, l'appli affiche la sélection d'origine (20 favoris « suivi
// complet »). Chacun peut la modifier ; elle reste sur son appareil et se
// partage par un lien (?f=…) qui ne contient que des identifiants.
import {CLUBS,PLAYERS} from './data/catalog-data.js?v=20.3.0';

export const LEAGUE_NAMES={
 'soccer/fra.1':'Ligue 1','soccer/esp.1':'LaLiga','soccer/eng.1':'Premier League','soccer/ita.1':'Serie A','soccer/ger.1':'Bundesliga',
 'soccer/uefa.champions':'Ligue des champions','soccer/uefa.europa':'Ligue Europa','soccer/uefa.europa.conf':'Ligue Europa Conférence',
 'soccer/fra.coupe_de_france':'Coupe de France','soccer/esp.copa_del_rey':'Coupe du Roi','soccer/eng.fa':'FA Cup','soccer/eng.league_cup':'Coupe de la Ligue anglaise',
 'soccer/ita.coppa_italia':'Coupe d’Italie','soccer/ger.dfb_pokal':'Coupe d’Allemagne','basketball/nba':'NBA',
 'soccer/fifa.friendly':'Amicaux internationaux','soccer/fifa.world':'Coupe du monde','soccer/uefa.nations':'Ligue des nations','soccer/uefa.euro':'Euro',
 'soccer/conmebol.america':'Copa América','soccer/caf.nations':'Coupe d’Afrique des nations','rugby/180659':'Tournoi des Six Nations'
};
// Championnat principal (interrogé en priorité) puis coupes, facultatives.
const PRIMARY=new Set(['soccer/fra.1','soccer/esp.1','soccer/eng.1','soccer/ita.1','soccer/ger.1','basketball/nba']);
const EUROPE=['soccer/uefa.champions','soccer/uefa.europa','soccer/uefa.europa.conf'];
const CLUB_LEAGUES={
 fra:['soccer/fra.1','soccer/fra.coupe_de_france',...EUROPE],esp:['soccer/esp.1','soccer/esp.copa_del_rey',...EUROPE],
 eng:['soccer/eng.1','soccer/eng.fa','soccer/eng.league_cup',...EUROPE],ita:['soccer/ita.1','soccer/ita.coppa_italia',...EUROPE],
 ger:['soccer/ger.1','soccer/ger.dfb_pokal',...EUROPE],nba:['basketball/nba']
};
const CLUB_LABEL={fra:'Ligue 1',esp:'LaLiga',eng:'Premier League',ita:'Serie A',ger:'Bundesliga',nba:'NBA'};
export const LEVELS={
 complet:{label:'Suivi complet',hint:'Résultats, programme vérifié, articles et vidéos'},
 auto:{label:'Suivi automatique',hint:'Résultats et calendrier automatiques, articles'},
 articles:{label:'Articles seulement',hint:'Aucune source de résultats automatique pour ce favori'}
};
const fav=(id,name,sport,type,extra={})=>({id,name,sport,type,apiName:extra.apiName||name,level:extra.level||'complet',...extra});
// --- Sélection d'origine : 20 favoris au suivi complet (programme vérifié).
export const DEFAULT_FAVORITES=[
 fav('real-madrid','Real Madrid','Football','équipe',{espn:{names:['Real Madrid'],leagues:['soccer/esp.1','soccer/uefa.champions','soccer/esp.copa_del_rey']},logo:'soccer/500/86.png'}),
 fav('fc-barcelone','FC Barcelone','Football','équipe',{apiName:'FC Barcelona',espn:{names:['Barcelona','FC Barcelona'],leagues:['soccer/esp.1','soccer/uefa.champions','soccer/esp.copa_del_rey']},logo:'soccer/500/83.png'}),
 fav('psg','PSG','Football','équipe',{apiName:'Paris Saint Germain',espn:{names:['Paris Saint-Germain','Paris SG','PSG'],leagues:['soccer/fra.1','soccer/uefa.champions','soccer/fra.coupe_de_france']},logo:'soccer/500/160.png'}),
 fav('san-antonio-spurs','San Antonio Spurs','Basketball','équipe',{espn:{names:['San Antonio Spurs'],leagues:['basketball/nba']},logo:'nba/500/sas.png'}),
 fav('victor-wembanyama','Victor Wembanyama','Basketball','sportif'),
 fav('leon-marchand','Léon Marchand','Natation','sportif'),
 fav('sauveur-cristofini','Sauveur Cristofini','Natation','sportif'),
 fav('felix-lebrun','Félix Lebrun','Tennis de table','sportif'),
 fav('alexis-lebrun','Alexis Lebrun','Tennis de table','sportif'),
 fav('flavien-coton','Flavien Coton','Tennis de table','sportif'),
 fav('paul-seixas','Paul Seixas','Cyclisme','sportif'),
 fav('kylian-mbappe','Kylian Mbappé','Football','sportif'),
 fav('equipe-de-france-de-football','Équipe de France de football','Football','équipe',{apiName:'France',espn:{names:['France'],leagues:['soccer/fifa.friendly','soccer/fifa.world','soccer/uefa.nations']}}),
 fav('xv-de-france','XV de France','Rugby','équipe',{apiName:'France Rugby',wr:'France',espn:{names:['France'],leagues:['rugby/180659']}}),
 fav('arthur-fils','Arthur Fils','Tennis','sportif',{tour:'atp'}),
 fav('jannik-sinner','Jannik Sinner','Tennis','sportif',{tour:'atp'}),
 fav('carlos-alcaraz','Carlos Alcaraz','Tennis','sportif',{tour:'atp'}),
 fav('rafael-jodar','Rafael Jódar','Tennis','sportif',{tour:'atp'}),
 fav('moise-kouame','Moïse Kouamé','Tennis','sportif',{tour:'atp'}),
 fav('mirra-andreeva','Mirra Andreeva','Tennis','sportif',{tour:'wta'})
];
export const DEFAULT_IDS=DEFAULT_FAVORITES.map(f=>f.id);
// --- Sélections nationales (calendrier automatique ESPN / World Rugby).
const NATIONS=[
 ['espagne','Espagne','Spain','euro'],['angleterre','Angleterre','England','euro'],['allemagne','Allemagne','Germany','euro'],
 ['italie','Italie','Italy','euro'],['portugal','Portugal','Portugal','euro'],['pays-bas','Pays-Bas','Netherlands','euro'],
 ['belgique','Belgique','Belgium','euro'],['croatie','Croatie','Croatia','euro'],['suisse','Suisse','Switzerland','euro'],
 ['bresil','Brésil','Brazil','america'],['argentine','Argentine','Argentina','america'],['maroc','Maroc','Morocco','afrique'],
 ['senegal','Sénégal','Senegal','afrique'],['cote-d-ivoire','Côte d’Ivoire','Ivory Coast','afrique'],['etats-unis','États-Unis','United States','monde']
];
const NATION_LEAGUES={euro:['soccer/uefa.nations','soccer/uefa.euro'],america:['soccer/conmebol.america'],afrique:['soccer/caf.nations'],monde:[]};
const RUGBY=[
 ['angleterre','XV d’Angleterre','England',['Angleterre','XV de la Rose']],['irlande','XV d’Irlande','Ireland',['Irlande']],
 ['ecosse','XV d’Écosse','Scotland',['Écosse']],['galles','XV du pays de Galles','Wales',['pays de Galles','Gallois']],
 ['italie','XV d’Italie','Italy',['Italie']],['afrique-du-sud','Springboks (Afrique du Sud)','South Africa',['Afrique du Sud','Springboks']],
 ['nouvelle-zelande','All Blacks (Nouvelle-Zélande)','New Zealand',['Nouvelle-Zélande','All Blacks']],['australie','Wallabies (Australie)','Australia',['Australie','Wallabies']],
 ['argentine','Pumas (Argentine)','Argentina',['Argentine','Pumas']],['fidji','XV des Fidji','Fiji',['Fidji']],
 ['japon','XV du Japon','Japan',['Japon']],['georgie','XV de Géorgie','Georgia',['Géorgie']]
];
let catalogCache=null;
export function catalog(){
 if(catalogCache)return catalogCache;
 const list=[...DEFAULT_FAVORITES];
 const seen=new Set(list.map(f=>norm(f.name)));
 // Un club déjà présent sous un autre nom (« Barcelona » = « FC Barcelone »).
 const espnSeen=new Set(list.flatMap(f=>(f.espn?.names||[]).filter(()=>f.sport!=='Rugby').map(norm)));
 const add=f=>{const k=norm(f.name);if(seen.has(k)||list.some(x=>x.id===f.id)||(f.espn?.names||[]).some(n=>espnSeen.has(norm(n))))return;seen.add(k);list.push(f);};
 for(const [id,name,code,names,logo] of CLUBS){
  add(fav('club-'+id,name,code==='nba'?'Basketball':'Football','équipe',{level:'auto',espn:{names:names.split('|'),leagues:CLUB_LEAGUES[code]||[]},logo,detail:CLUB_LABEL[code]||''}));
 }
 for(const [id,fr,en,zone] of NATIONS)
  add(fav('nation-'+id,'Équipe '+(/^[AEIOUÉÈ]/.test(fr)?'d’':'de ')+fr+' de football','Football','équipe',{level:'auto',apiName:fr,aliases:[fr],detail:'Sélection nationale',
   espn:{names:[en],leagues:['soccer/fifa.friendly','soccer/fifa.world',...NATION_LEAGUES[zone]]}}));
 for(const [id,name,en,aliases] of RUGBY)
  add(fav('rugby-'+id,name,'Rugby','équipe',{level:'auto',apiName:aliases[0],aliases,wr:en,detail:'Rugby · sélection nationale'}));
 for(const [id,name,tour,country,rank] of PLAYERS)
  add(fav('tennis-'+id,name,'Tennis','sportif',{level:'auto',tour,country,detail:(tour==='wta'?'WTA':'ATP')+(rank?' · '+rank+'e':'')+(country?' · '+country:'')}));
 return catalogCache=list;
}
export function norm(value){return String(value||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function searchCatalog(query,limit=30){
 const q=norm(query);
 if(q.length<2)return [];
 const scored=[];
 for(const f of catalog()){
  const hay=[f.name,f.apiName,...(f.aliases||[]),f.detail||''].map(norm);
  const words=hay.join(' ').split(' ');
  let score=0;
  if(hay[0]===q)score=100;else if(hay.some(h=>h.startsWith(q)))score=60;else if(words.some(w=>w.startsWith(q)))score=40;else if(hay.some(h=>h.includes(q)))score=20;
  if(!score)continue;
  scored.push({f,score:score+(f.level==='complet'?5:0)});
 }
 return scored.sort((a,b)=>b.score-a.score||a.f.name.localeCompare(b.f.name,'fr')).slice(0,limit).map(x=>x.f);
}
// --- Favori libre (hors catalogue) : articles seulement.
export const FREE_SPORTS=['Football','Tennis','Rugby','Basketball','Cyclisme','Natation','Tennis de table','Athlétisme','Handball','Judo','Formule 1','Golf','Autre'];
export function customFavorite(name,sport,type='sportif'){
 const clean=String(name||'').replace(/[~,]/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
 if(clean.length<2)return null;
 const s=FREE_SPORTS.includes(sport)?sport:'Autre';
 return fav('x~'+clean+'~'+s+'~'+(type==='équipe'?'équipe':'sportif'),clean,s,type==='équipe'?'équipe':'sportif',{level:'articles'});
}
export function favoriteFromToken(token){
 const t=String(token||'').trim();
 if(!t)return null;
 if(t.startsWith('x~')){const [,name,sport,type]=t.split('~');return customFavorite(name,sport,type);}
 return catalog().find(f=>f.id===t)||null;
}
export const MAX_FAVORITES=40;
export function favoritesFromTokens(tokens){
 const out=[],seen=new Set();
 for(const token of tokens||[]){
  const f=favoriteFromToken(token);
  if(f&&!seen.has(f.id)){seen.add(f.id);out.push(f);}
  if(out.length>=MAX_FAVORITES)break;
 }
 return out;
}
export const isDefaultSelection=list=>list.length===DEFAULT_IDS.length&&list.every((f,i)=>(f.id||f)===DEFAULT_IDS[i]);
// Lien court : « d » = les 20 favoris d'origine, « -id » = l'un d'eux retiré,
// puis les ajouts. Liste complète si l'ordre ne s'y prête pas.
export function shareParam(list){
 const ids=list.map(f=>f.id),kept=DEFAULT_IDS.filter(id=>ids.includes(id));
 const extras=ids.filter(id=>!DEFAULT_IDS.includes(id));
 const compact=kept.length>=10&&ids.join(',')===[...kept,...extras].join(',');
 return compact?['d',...DEFAULT_IDS.filter(id=>!ids.includes(id)).map(id=>'-'+id),...extras].join(','):ids.join(',');
}
export function parseShareParam(value){
 const tokens=String(value||'').split(',');
 if(tokens[0]!=='d')return favoritesFromTokens(tokens);
 const removed=new Set(tokens.filter(t=>t.startsWith('-')).map(t=>t.slice(1)));
 return favoritesFromTokens([...DEFAULT_IDS.filter(id=>!removed.has(id)),...tokens.slice(1).filter(t=>!t.startsWith('-'))]);
}
export function shareUrl(list,base){
 const url=new URL(base);url.search='';url.hash='';
 if(!isDefaultSelection(list))url.searchParams.set('f',shareParam(list));
 return url.href;
}
// --- Stockage sur l'appareil
export const SELECTION_KEY='lepique-favorites-v1';
export function readSelection(storage){
 try{const raw=JSON.parse(storage.getItem(SELECTION_KEY)||'null');return Array.isArray(raw)?favoritesFromTokens(raw):null;}catch{return null;}
}
export function writeSelection(storage,list){
 try{if(isDefaultSelection(list))storage.removeItem(SELECTION_KEY);else storage.setItem(SELECTION_KEY,JSON.stringify(list.map(f=>f.id)));return true;}catch{return false;}
}
// Sélection au démarrage : lien partagé, sinon choix de l'appareil, sinon origine.
export function startupSelection({search='',storage=null}={}){
 const shared=new URLSearchParams(search).get('f');
 const own=storage?readSelection(storage):null;
 const sharedList=shared?parseShareParam(shared):null;
 if(sharedList?.length){
  const same=own&&own.map(f=>f.id).join(',')===sharedList.map(f=>f.id).join(',');
  // Pas de sélection personnelle : le lien s'applique directement.
  if(!own||same)return {favorites:sharedList,adoptShared:!same,pendingShared:null};
  return {favorites:own,adoptShared:false,pendingShared:sharedList};
 }
 return {favorites:own?.length?own:DEFAULT_FAVORITES,adoptShared:false,pendingShared:null};
}
// Ligues ESPN à interroger pour la sélection : chaque club ou sélection
// nationale est reconnu par ses noms exacts chez ESPN.
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Les calendriers de ces joueurs dépendent de leur club et de leur sélection.
// Ne jamais ajouter ces équipes au profil ni aux liens de partage.
export function linkedTeamsFor(list){
 const teams=new Map();
 for(const f of list){
  const ids=f.id==='victor-wembanyama'?['san-antonio-spurs']:
    f.id==='kylian-mbappe'?['real-madrid','equipe-de-france-de-football']:[];
  for(const id of ids){
   if(list.some(x=>x.id===id))continue;
   const team=DEFAULT_FAVORITES.find(x=>x.id===id);
   teams.set(team.name,{team,player:f.name});
  }
 }
 return teams;
}
export function espnLeaguesFor(list){
 const map=new Map();
 for(const f of list){
  if(!f.espn?.names?.length)continue;
  const pattern=new RegExp('^(?:'+f.espn.names.map(escape).join('|')+')$','i');
  for(const url of f.espn.leagues||[]){
   if(!map.has(url))map.set(url,{url,name:LEAGUE_NAMES[url]||url,optional:!PRIMARY.has(url),teams:[]});
   map.get(url).teams.push([f.name,pattern]);
  }
 }
 return [...map.values()];
}
