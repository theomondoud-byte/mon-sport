// L'Épique V12 — modèle indépendant de la navigation et des sources.
// Les fenêtres sont glissantes : 7 jours, 2 mois futurs et 12 mois passés par favori.
// Seules les rencontres réellement renvoyées par les sources sont affichées.
export const agendaNow=()=>new Date();
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/[^a-z0-9]+/g,' ').trim();
export function shiftedMonths(date,delta){
 const d=new Date(date),day=d.getDate();
 d.setDate(1);d.setMonth(d.getMonth()+delta);
 const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
 d.setDate(Math.min(day,last));return d;
}
const dayOf=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function agendaWindow(view,phase,now=new Date()){
 const t=now instanceof Date?new Date(now):new Date(now);
 if(phase==='today'){
  const from=new Date(t),to=new Date(t);
  from.setHours(0,0,0,0);to.setHours(24,0,0,0);
  return {from,to,days:1};
 }
 const past=phase==='past';
 const interval=view==='favori'
  ?shiftedMonths(t,past?-12:2)
  :new Date(t.getTime()+(past?-7:7)*86400000);
 return past?{from:interval,to:t,days:view==='favori'?null:7}
  :{from:t,to:interval,days:view==='favori'?null:7};
}
const precise=x=>!x.approxDate&&!x.snapshot&&!x.timeUnknown&&!String(x.id||'').startsWith('verified26-')&&x.type!=='manual2026'&&x.type!=='tennis-history'&&x.type!=='verified2026';
const selected=x=>Array.isArray(x)?x:[];
export function makeAgenda({teams=[],individuals=[],history=[],verified=[],expanded=[]}={}){
 const all=[];
 for(const item of [...selected(teams),...selected(individuals),...selected(history),...selected(verified),...selected(expanded)]){
  const ms=Date.parse(item.date||'');
  if(!Number.isFinite(ms)||!item.favorite)continue;
  const status=item.status||((item.type==='tennis-history'||item.type==='verified2026'||item.type==='manual2026')?'Terminé':'');
  const finished=status==='Terminé'||item.type==='tennis-history'||item.type==='verified2026'||item.type==='manual2026';
  const live=status==='En cours';
  const pendingResult=!!item.pendingResult&&status==='Résultat à vérifier';
  if(!finished&&!live&&!pendingResult&&status!=='À venir')continue;
  const title=String(item.title||(item.home&&item.away?item.home+' — '+item.away:item.opponent?item.favorite+' — '+item.opponent:'Événement sportif'));
  const score=item.score||(item.homeScore!==undefined&&item.homeScore!==null&&item.awayScore!==undefined&&item.awayScore!==null?item.homeScore+' – '+item.awayScore:'');
  const source=String(item.source||'Source sportive');
  const competition=String(item.competition||source.replace(/^ESPN \(/,'').replace(/\)$/,''));
  const originalDate=item.date;
  const day=item.pendingResult&&item.endDate?String(item.endDate).slice(0,10):precise(item)&&originalDate.includes('T')?dayOf(new Date(ms)):originalDate.slice(0,10);
  const type=item.type==='nba'?'nba':item.type==='tennis'||item.type==='tennis-history'?'tennis':item.type==='verified2026'||item.type==='manual2026'?'verified':item.home?'team':item.type||'other';
  const noExactHour=!precise(item);
  // L'heure fictive de midi des relevés manuels n'est JAMAIS montrée.
  const personKey=name=>{
   const tokens=norm(name).split(' ').filter(Boolean);
   if(tokens.length<2)return tokens[0]||'';
   return tokens.at(-1).length===1?tokens[0]+'-'+tokens.at(-1):tokens.at(-1)+'-'+tokens[0][0];
  };
  const names=title.split(' — ').map(type==='tennis'?personKey:norm).sort().join('|');
  const eventKey=item.id?.startsWith('agenda-espn-')?'event:'+item.id.replace(/^agenda-espn-/,'')
    :item.id?.startsWith('espn-')?'event:'+item.id.replace(/^espn-/,''):null;
  // Les statistiques de Wembanyama et les scores des Spurs proviennent de
  // la même rencontre ESPN : une seule fiche, quel que soit le favori consulté.
  const nbaId=String(item.espnEventId||item.id?.match(/^(?:wemby-)?espn-([A-Za-z0-9_-]+)$/)?.[1]||'');
  const sameNbaMatch=nbaId&&(/basketball\/nba/.test(String(item.leaguePath||''))||item.type==='nba');
  // En simple, une même rencontre ATP peut être livrée à la fois par ESPN,
  // les archives et le relevé manuel avec des noms abrégés.
  const alias=str=>norm(str).replace(/\bsouth africa\b/g,'afrique du sud').replace(/\bargentina\b/g,'argentine')
   .replace(/\bparis saint germain\b/g,'psg').replace(/\bfrance rugby\b/g,'france')
   .replace(/\bfc barcelona\b/g,'barca').replace(/\bfc barcelone\b/g,'barca')
   .replace(/\bbarcelona\b/g,'barca').replace(/\batletico de madrid\b/g,'atletico madrid');
  const teams=item.home&&item.away?[alias(item.home),alias(item.away)].sort().join('|'):null;
  let key=sameNbaMatch?'nba-espn:'+nbaId
   :teams&&!item.scheduledCompetition?'fixture:'+day+':'+teams
   :eventKey&&type!=='tennis'?eventKey
   :type==='tennis'?'tennis:'+day+':'+names
   :type==='ping'?'ping:'+day+':'+names+':'+norm(competition).replace(/^wtt champions montpellier 2026$/,'wtt montpellier')
   :type+':'+day+':'+names+':'+norm(competition);
  // Deux confrontations de la même paire le même jour peuvent être distinctes.
  if(teams&&eventKey&&all.some(row=>row.key===key&&row.origin.espnEventId&&item.espnEventId&&
    String(row.origin.espnEventId)!==String(item.espnEventId)))key+=':'+eventKey;
  all.push({
   key,id:item.id||key,date:originalDate,day,favorite:item.favorite,title,score,
   competition,round:item.round||'',status:finished?'Terminé':status,finished,live,
   datePrecision:noExactHour?'jour':'heure',approximate:!!item.approxDate,
   uncertainParticipation:!!item.uncertainParticipation,
   wembanyamaUnconfirmed:!!item.wembanyamaUnconfirmed,
   pendingResult,isCompetition:!!item.scheduledCompetition,
   resultRank:item.resultRank??(/^cycling/.test(String(item.type||''))&&/^1er\b/.test(score)?1:null),
   endDate:item.endDate||null,participationLevel:item.participationLevel||null,
   notes:item.notes||'',cycleUnit:item.cycleUnit||null,
   source,sourceUrl:item.sourceUrl||'',type,stats:item.stats||null,
   favorites:[item.favorite,...(item.additionalFavorites||[])],origin:item
  });
 }
 // Préférence pour un résultat exact ou une source directe, mais jamais
 // pour une date approximative de tournoi lorsque la rencontre précise existe.
 all.sort((a,b)=>Number(a.approximate)-Number(b.approximate)||Number(b.datePrecision==='heure')-Number(a.datePrecision==='heure'));
 const seen=new Map;
 for(const row of all){
  if(seen.has(row.key)){
   const existing=seen.get(row.key);
   existing.favorites=[...new Set([...existing.favorites,...row.favorites])];
   // Ne jamais perdre le score d'équipe ; déplacer seulement les statistiques
   // individuelles confirmées vers la même fiche de rencontre.
   if(row.stats&&!existing.stats)existing.stats=row.stats;
   // Le calendrier vérifié précise le tour (« Finale ») ou le lieu quand la
   // source automatique ne les donne pas.
   if(row.round&&!existing.round)existing.round=row.round;
   if(row.notes&&!existing.notes)existing.notes=row.notes;
   // Joueur rattaché par le calendrier de son équipe : présence à confirmer.
   if(row.uncertainParticipation&&!existing.uncertainParticipation)existing.uncertainNames=[...new Set([...(existing.uncertainNames||[]),...row.favorites])];
   if(existing.type==='nba'&&row.type==='team'){
    existing.title=row.title;existing.score=row.score;existing.type='team';
    existing.origin={...row.origin,stats:existing.stats};
    existing.sourceUrl=row.sourceUrl||existing.sourceUrl;
   }else if(row.stats&&existing.origin&&!existing.origin.stats){
    existing.origin={...existing.origin,stats:row.stats};
   }
   continue;
  }
  seen.set(row.key,row);
 }
 // Une affiche annoncée « à vérifier » est retirée dès qu'un match réel du même
 // favori existe à moins de 30 h : le programme a changé (forfait, remplaçant).
 // Un match saisi à la main (calendrier du club) disparaît quand ESPN livre la
 // même rencontre du même favori à moins de 6 h, même sous un autre nom
 // (« Deportivo de La Coruña » / « Deportivo »).
 const fromEspn=r=>/^(?:agenda-)?espn-/.test(String(r.origin?.id||''));
 const manualTeam=r=>r.origin?.home&&r.origin?.away&&!fromEspn(r)&&!r.isCompetition&&!r.pendingResult;
 const rows=[...seen.values()].filter(r=>{
  if(!manualTeam(r))return true;
  const twin=[...seen.values()].find(o=>o!==r&&fromEspn(o)&&o.origin?.home&&o.favorites.some(f=>r.favorites.includes(f))
   &&Math.abs(Date.parse(o.date)-Date.parse(r.date))<=(r.origin?.exactTime===false||r.origin?.snapshot?48:6)*3600000);
  if(twin)twin.favorites=[...new Set([...twin.favorites,...r.favorites])];
  return !twin;
 });
 // Une compétition terminée (Mondiaux, Coupe Davis…) n'est plus « à vérifier »
 // quand ses épreuves ou rencontres ont un résultat entre son début et sa fin.
 const within=(o,r)=>{const t=Date.parse(o.date),a=Date.parse(r.date),b=Date.parse(r.endDate||r.date)+86400000;return t>=a-3600000&&t<=b;};
 return rows.filter(r=>!r.pendingResult||!rows.some(o=>o!==r&&!o.pendingResult&&!o.isCompetition&&(o.finished||o.live)
  &&o.favorites.some(f=>r.favorites.includes(f))&&(Math.abs(Date.parse(o.date)-Date.parse(r.date))<30*3600000||(r.isCompetition&&r.endDate&&within(o,r)))));
}
// Associer les statistiques individuelles confirmées au match ESPN des Spurs.
// Pas de deuxième carte NBA pour Wembanyama ni de présence présumée lorsqu'il n'a pas joué.
export function mergeSpursAndWembanyama(matches=[],playerEvents=[],playerName='Victor Wembanyama'){
 const byId=new Map((playerEvents||[]).filter(e=>e?.type==='nba'&&e.espnEventId)
  .map(e=>[String(e.espnEventId),e]));
 return (matches||[]).map(match=>{
  if(match.leaguePath!=='basketball/nba'||!(/spurs/i.test(match.favorite||'')||
   /san antonio spurs/i.test([match.home,match.away].join(' '))))return match;
  const player=byId.get(String(match.espnEventId||match.id?.replace(/^espn-/,'')||''));
  return {...match,
   additionalFavorites:[...new Set([...(match.additionalFavorites||[]),playerName])],
   ...(player?.stats?{stats:player.stats,wembanyamaName:playerName}:{}),
   wembanyamaUnconfirmed:!player?.stats};
 });
}
export function agendaMatches(events,{view='semaine',phase='future',favorite=null,now=new Date()}={}){
 const w=agendaWindow(view,phase,now),lo=w.from.getTime(),hi=w.to.getTime();
 const nowMs=(now instanceof Date?now:new Date(now)).getTime();
 const wanted=events.filter(e=>{
  if(favorite&&!e.favorites.includes(favorite))return false;
  const dt=Date.parse(e.date);
  if(!Number.isFinite(dt))return false;
  // Match en direct ou compétition commencée et pas encore finie : rangés
  // avec les résultats (« En cours et passés »), plus dans « À venir ».
  const end=e.endDate?Date.parse(e.endDate)+(/T/.test(e.endDate)?0:86400000):NaN;
  const ongoing=!e.finished&&!e.pendingResult&&(e.live||(e.isCompetition&&dt<=nowMs&&end>nowMs));
  // Pour une archive datée seulement à la semaine, présenter sa semaine
  // plutôt que laisser croire au jour exact de la rencontre.
  const uncertain=!!e.approximate;
  if(phase==='today'){
   if(ongoing)return true;
   if(uncertain)return false;
   if(e.pendingResult||e.datePrecision==='jour')return e.day===dayOf(w.from);
   return dt>=lo&&dt<hi&&(e.finished||dt>=nowMs);
  }
  if(phase==='past'){
   if(ongoing)return dt<=hi+3600000&&(e.isCompetition||dt>=lo);
   if(!e.finished&&!e.pendingResult)return false;
   const relevantDate=e.pendingResult&&e.endDate?Date.parse(e.endDate):dt;
   return uncertain?(relevantDate+6*86400000>=lo&&relevantDate<=hi):(relevantDate>=lo&&relevantDate<=hi);
  }
  if(ongoing||e.status!=='À venir')return false;
  // Une compétition multi-jours continue de s'afficher jusqu'à la fin
  // de son tournoi même si la première journée est passée.
  if(e.isCompetition&&e.endDate){
   const last=Date.parse(e.endDate);
   if(Number.isFinite(last)&&last>=lo&&dt<=hi)return true;
  }
  return dt>=lo&&dt<hi;
 });
 if(phase==='today'){
  const order=e=>e.live?0:e.finished||e.pendingResult?2:1;
  return wanted.sort((a,b)=>order(a)-order(b)||(order(a)===2?-1:1)*(Date.parse(a.date)-Date.parse(b.date)));
 }
 // Prochains matchs chronologiques ; résultats passés du plus récent au plus ancien.
 const relevantTime=e=>Date.parse(phase==='past'&&e.pendingResult&&e.endDate?e.endDate:e.date);
 return wanted.sort((a,b)=>phase==='past'
  ?relevantTime(b)-relevantTime(a)
  :relevantTime(a)-relevantTime(b));
}
export function groupAgenda(events){
 const map=new Map;
 for(const e of events){
  const k=e.day;
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(e);
 }
 return [...map.entries()].map(([day,items])=>({day,items}));
}
export function agendaCoverage(favorites,events){
 const present=new Set(events.flatMap(e=>e.favorites));
 return {
  present:[...present],
  missing:favorites.filter(f=>!present.has(f.name))
 };
}
