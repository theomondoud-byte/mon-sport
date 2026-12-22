import test from 'node:test';
import assert from 'node:assert/strict';
import {articleLibrary,bodyRequest} from '../article-feed.js';
import {renderNewsView} from '../news-view.js';
import {sportBadge,sportFor} from '../sports-media.js';
import {agendaWindow,makeAgenda,agendaMatches} from '../agenda-model.js';
import {futureSchedule} from '../agenda-fetch.js';
import {renderAgendaView} from '../agenda-ui.js';
import {spoilerGuard} from '../spoilers.js';

const now=new Date('2026-08-31T12:00:00Z'),date=now.toISOString(),esc=String,safeUrl=String;
const article={source:'FFL',date,title:'Biathlon | Un dernier tir inattendu',link:'https://fflose.com/test',
 excerpt:'Extrait tronqué…',image:'https://fflose.com/piste.jpg',blocks:[
  {type:'p',text:'Partager sur Facebook'},{type:'p',text:'Le stade a retenu son souffle.'},
  {type:'img',src:'https://fflose.com/piste.jpg'},{type:'tweet',id:'2134388461100838948',lines:['La dernière cible.']}]};
const args={now,esc,safeUrl,news:[article]};
test('Fil déplié par défaut, sans double ouverture ni reprise de la couverture ou de l’accroche',()=>{
 const html=renderNewsView(args);
 assert.match(html,/inline-story/);
 assert.equal((html.match(/piste\.jpg/g)||[]).length,1);
 assert.equal((html.match(/Le stade a retenu/g)||[]).length,1);
 assert.match(html,/news-tweet-media/);assert.match(html,/sport-badge/);assert.match(html,/Biathlon/);
 assert.doesNotMatch(html,/data-read-article|data-reader-close|news-fulltext|Extrait tronqué|Partager sur Facebook|Biathlon \|/);
 assert.match(renderNewsView({...args,settingsOnly:true}),/id="newsExpanded" checked/);
 const collapsed=renderNewsView({...args,expanded:false});
 assert.match(collapsed,/data-read-article/);assert.match(collapsed,/data-article-content="[^"]+" hidden/);
 assert.doesNotMatch(collapsed,/inline-story/);
 const shield=spoilerGuard(esc);
 assert.doesNotMatch(renderNewsView({...args,shield}),/stade|piste\.jpg|cible|fflose\.com|213438/);
});
test('Les liens sans article et le contenu parasite ne gonflent aucun compteur',()=>{
 const empty={...article,link:'https://fflose.com/vide',blocks:[{type:'p',text:'Publicité'},{type:'p',text:'Menu'}]};
 const feed={...args,news:[empty,{...empty,link:'https://fflose.com/extrait',blocks:[],bulletin:true},article]};
 assert.deepEqual(renderNewsView({...feed,unreadOnly:true}),['fflose.com/test']);
 for(const expanded of [true,false]){
  const html=renderNewsView({...feed,expanded});
  assert.doesNotMatch(html,/fflose\.com\/(vide|extrait)/);
  assert.equal((html.match(/data-article-key=/g)||[]).length,1);
 }
});
test('Extraction partagée, plafonnée et nettoyée avant affichage, y compris si le relais échoue',async()=>{
 let peak=0,calls=0,active=0;
 const ready=Promise.withResolvers();
 const library=articleLibrary({request:async(path,{url})=>{
  assert.equal(path,'/api/article');calls++;peak=Math.max(++active,peak);
  await new Promise(resolve=>setTimeout(resolve,2));active--;
  if(url.endsWith('/0'))throw Error('HTTP 503');
  if(url.endsWith('/1'))return {text:'Newsletter'};
  return {text:'Publicité\nVoici les résultats du jour.'};
 },update(){if(!library.pending)ready.resolve();}});
 const news=Array.from({length:6},(_,i)=>({...article,blocks:[],link:'https://fflose.com/'+i}));
 assert.deepEqual(renderNewsView({...args,library,news,unreadOnly:true}),[]);
 renderNewsView({...args,library,news});
 await ready.promise;
 assert.equal(peak,3);assert.equal(calls,6);
 const html=renderNewsView({...args,library,news});
 assert.equal((html.match(/Voici les résultats/g)||[]).length,4);
 assert.doesNotMatch(html,/Publicité|Newsletter|fflose\.com\/[01]/);
 assert.equal(calls,6);
});
test('Extraction WordPress sur le site identifié, vérification du lien et du contenu protégé',async()=>{
 const link='https://tennis2table.com/actualite/wtt.html';
 assert.equal(bodyRequest(link).wp,'https://tennis2table.com/wp-json/wp/v2/posts?slug=wtt&_fields=content,link');
 for(const host of ['foo-espn.com','tennis2table.com.example.org','espn.com@domain.org','fflose.com:8080'])assert.equal(bodyRequest('https://'+host+'/post'),null);
 const ready=Promise.withResolvers();
 const library=articleLibrary({fetchFn:async()=>Response.json([
  {link:'https://tennis2table.com/autre',content:{rendered:'<p>Faux sujet.</p>'}},
  {link,content:{rendered:'<nav>Menu</nav><p>Le tableau des doubles est connu.</p>'}},
  {link:link.replace('wtt.html','wtt2'),content:{rendered:'<p>Abonnés.</p>',protected:true}}
 ]),update:()=>ready.resolve()});
 const post={...article,blocks:[],link};
 const protectedPost={...post,link:link.replace('wtt.html','wtt2')};
 library.get(post);library.get(protectedPost);await ready.promise;
 assert.deepEqual(library.get(post).blocks,[{type:'p',text:'Le tableau des doubles est connu.'}]);
 assert.equal(library.get(protectedPost),null);
});
test('Un seul sport par résultat même avec deux favoris. Détails et résumé en dernier',()=>{
 const favorites=['A','B'].map(name=>({name,sport:'Tennis de table'}));
 const item={date,favorite:'A',additionalFavorites:['B'],home:'A',away:'B',homeScore:3,awayScore:2,
  sport:'Tennis de table',competition:'Tennis de table · WTT',round:'Tennis de table',status:'Terminé'};
 for(const compact of [false,true]){
  const html=renderAgendaView({phase:'past',now,esc,safeUrl,compact,favorites,items:makeAgenda({teams:[item]}),
   mediaFor:()=>({facts:[{label:'Manches',text:'11–8'}],youtube:{id:'CpkujKwL7d4'}})});
  const summary=html.match(/<summary class="agenda-event-clickable">([\s\S]*?)<\/summary>/)[1];
  assert.equal((summary.match(/sport-badge/g)||[]).length,1);
  assert.equal((summary.match(/Tennis de table/g)||[]).length,1);
  assert.equal((summary.match(/agenda-person-tag/g)||[]).length,2);
  assert.match(summary,/class="match-score">3 – 2/);assert.match(summary,/Statistiques/);
  assert.doesNotMatch(summary,/11–8|result-hero|result-facts|event-sport-icon/);
  assert.ok(html.indexOf('11–8')>html.indexOf('</summary>'));
  assert.ok(html.indexOf('result-hero-play')>html.indexOf('detail-live-slot'));
 }
});
test('Les disciplines reconnues gardent la priorité sur les indices du titre',()=>{
 assert.equal(sportFor('Tennis de table','PSG').name,'Tennis de table');
 for(const label of ['Ski','Fléchettes','Boxe','Hockey','Biathlon','Cyclisme','Tennis de table']){
  assert.ok(sportBadge(label).includes('</svg>'+label+'</span>'));
 }
 assert.doesNotMatch(sportBadge('<a onclick="test">'),/onclick/);
});
test('Six mois calendaires en fin de mois, y compris une année bissextile',()=>{
 for(const view of ['semaine','favori']){
  const start=new Date(2027,7,31,15),last=new Date(2028,1,29,15);
  assert.equal(+agendaWindow(view,'future',start).to,+last);
  const items=[+last,+last+1].map(ms=>({status:'À venir',date:new Date(ms).toISOString()}));
  assert.deepEqual(agendaMatches(items,{view,phase:'future',now:start}),items.slice(0,1));
 }
 assert.equal(agendaWindow('semaine','past',now).days,7);
});
test('Une requête par mois pour deux clubs, même lors d’une panne partielle',async()=>{
 const list=['Paris','Lyon'].map(name=>({name,type:'équipe',sport:'Football'}));
 const calls=new Set();
 const {events,failures}=await futureSchedule(list,{
  leagues:[{url:'soccer/fra.1',name:'Ligue 1',teams:list.map(f=>[f.name,new RegExp(f.name)])}],
  monthsInRange:(start,end)=>{assert.equal(end.getMonth(),1);return ['202610','202611','202612','202701','202702'];},
  base:'https://example.test/',espnFetch:async url=>{
   assert.ok(!calls.has(url));calls.add(url);
   if(url.includes('202611'))throw Error('HTTP 503');
   if(!url.includes('202701'))return [];
   return [{id:'test',date:'2027-01-30T12:00:00Z',competitions:[{
    competitors:[{name:'Paris'},{name:'Lyon'}],status:{type:{state:'pre'}}}]}];
  },espnName:row=>row.name
 },now);
 assert.equal(failures,1);assert.equal(calls.size,5);
 const cards=agendaMatches(makeAgenda({expanded:events}),{phase:'future',now});
 assert.equal(cards.length,1);assert.deepEqual(cards[0].favorites,['Paris','Lyon']);
});
