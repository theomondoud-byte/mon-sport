// Les rencontres ne sont créées que si ESPN retourne date, adversaires et état.
import {agendaWindow} from './agenda-model.js?v=20.3.0';
const humanSource=s=>s.startsWith('soccer/')?'https://www.espn.com/soccer/scoreboard'
  :s.startsWith('basketball/')?'https://www.espn.com/nba/scoreboard'
  :'https://www.espn.com/scores';
export async function fetchAgendaFavorite(selected,deps,progress=()=>{},now=new Date(),phase='future'){
 const {from,to}=agendaWindow('favori',phase,now);
 const months=deps.monthsInRange(from,to);
 // Un joueur ne doit jamais être présenté comme titulaire sur la seule
 // foi du calendrier de son club. Ces rencontres sont marquées incertaines.
 const proxyMap={'Victor Wembanyama':['San Antonio Spurs'],'Kylian Mbappé':['Real Madrid','Équipe de France de football']};
 const linkedTeams=selected.type==='équipe'?[selected.name]:proxyMap[selected.name]||[];
 const proxy=selected.type!=='équipe'&&linkedTeams.length>0;
 // Wembanyama : ses matchs passés viennent des feuilles NBA nominatives.
 // Mbappé : matchs passés de son club et de sa sélection, présence à confirmer.
 const pastFromTeam=selected.name==='Kylian Mbappé';
 const leagues=linkedTeams.length&&!(proxy&&phase==='past'&&!pastFromTeam)?deps.leagues.filter(l=>l.teams.some(([n])=>linkedTeams.includes(n))):[];
 // Tennis : programme ET historique sur 12 mois (scoreboard ESPN mensuel).
 const tennisLeague=selected.type==='sportif'&&selected.sport==='Tennis'
  ?(selected.tour||(/andreeva|sabalenka|swiatek|gauff|rybakina|paolini/i.test(selected.name)?'wta':'atp')):null;
 const jobs=[
  ...leagues.flatMap(league=>months.map(month=>({kind:'team',league,month}))),
  ...(tennisLeague?months.map(month=>({kind:'tennis',code:tennisLeague,month})):[])
 ];
 const collected=[],failures=[];
 const ms0=from.getTime(),ms1=to.getTime();
 async function fetchJob(job){
  if(job.kind==='tennis'){
   const url=deps.base+'tennis/'+job.code+'/scoreboard?dates='+job.month;
   let tournaments;
   try{tournaments=await deps.espnFetch(url+'&limit=500');}
   catch(e){if(String(e.message||e).includes('HTTP 400'))tournaments=await deps.espnFetch(url);else throw e;}
   return deps.getTennisMatches(tournaments,job.code,ms0,ms1,[selected]);
  }
  const events=await deps.espnMonth(deps.base+job.league.url+'/scoreboard',job.month);
  const pairing=job.league.teams.find(([name])=>linkedTeams.includes(name));
  if(!pairing)return [];
  const [teamName,pattern]=pairing,result=[];
  for(const event of events){
   const c=event?.competitions?.[0],people=c?.competitors;
   if(!Array.isArray(people)||people.length<2)continue;
   const when=event.date||c.date,time=Date.parse(when||'');
   if(!Number.isFinite(time)||time<ms0||time>ms1)continue;
   const home=people.find(x=>x.homeAway==='home')||people[0];
   const away=people.find(x=>x.homeAway==='away')||people[1];
   const rawHome=deps.espnName(home),rawAway=deps.espnName(away);
   if(!rawHome||!rawAway||![rawHome,rawAway].some(n=>pattern.test(n)))continue;
   // Sélections nationales : mêmes noms français que dans la vue de la semaine.
   const translate=deps.nationName||((league,name)=>name);
   const h=translate(job.league,rawHome),a=translate(job.league,rawAway);
   const state=c.status?.type||event.status?.type||{};
   if(/cancel|postpon|suspend|abandon/i.test([state.name,state.description].join(' ')))continue;
   const completed=state.completed===true||state.state==='post';
   const playing=state.state==='in'&&!completed;
   if(proxy&&(completed||playing)&&!pastFromTeam)continue; // aucune feuille de match nominative
   result.push({
    id:'agenda-espn-'+(event.id||job.league.url+'-'+when+'-'+h+'-'+a),
    home:h,away:a,
    homeScore:completed||playing?deps.espnScore(home):null,
    awayScore:completed||playing?deps.espnScore(away):null,
    date:when,timeUnknown:event.timeValid===false||c.timeValid===false,favorite:proxy?selected.name:teamName,
    status:completed?'Terminé':playing?'En cours':'À venir',
    competition:job.league.name,
    source:proxy?'ESPN · match du club, présence du joueur non confirmée':'ESPN · '+job.league.name,
    sourceUrl:humanSource(job.league.url),
    leaguePath:job.league.url,espnEventId:String(event.id||''),
    uncertainParticipation:proxy,type:proxy?'team-proxy':'team'
   });
  }
  return result;
 }
 for(let i=0;i<jobs.length;i+=4){
  const responses=await Promise.allSettled(jobs.slice(i,i+4).map(fetchJob));
  for(let j=0;j<responses.length;j++){
   const job=jobs[i+j];
   if(responses[j].status==='fulfilled')collected.push(...responses[j].value);
   else failures.push((job.league?.name||job.code)+' '+job.month);
  }
  progress(Math.min(i+4,jobs.length),jobs.length);
 }
 return {events:collected,failures,total:jobs.length};
}

// Les favoris d'un même championnat partagent une seule réponse par mois.
// Le plafond s'applique à l'ensemble des ligues et des circuits de tennis.
export async function futureSchedule(favorites,deps,now=new Date()){
 const requests=new Map(),waiting=[];
 let active=0,failures=0;
 const shared=url=>{
  if(requests.has(url))return requests.get(url);
  const task=(async()=>{
   if(active>=4)await new Promise(resolve=>waiting.push(resolve));
   else active++;
   try{return await deps.espnFetch(url);}
   catch(error){if(!String(error.message).includes('HTTP 400')||!url.endsWith('&limit=500'))failures++;throw error;}
   finally{if(waiting.length)waiting.shift()();else active--;}
  })();
  requests.set(url,task);
  return task;
 };
 const month=async(url,value)=>{
  const base=url+'?dates='+value;
  try{return await shared(base+'&limit=500');}
  catch(error){if(String(error.message).includes('HTTP 400'))return shared(base);throw error;}
 };
 const list=favorites.filter(f=>f.level!=='articles').sort((a,b)=>Number(b.type==='équipe')-Number(a.type==='équipe'));
 const groups=await Promise.all(list.map(f=>fetchAgendaFavorite(f,{...deps,espnFetch:shared,espnMonth:month},undefined,now)));
 const events=groups.flatMap(g=>g.events).filter(e=>e.status==='À venir');
 return {events,failures};
}
