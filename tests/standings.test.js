import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../catalog.js';
import {fetchRankings,parseESPNStandings,renderRankingsView,favoriteStandings,rankingSearchKey} from '../rankings-view.js';
import {renderFavoriteStats} from '../stats-view.js';

const entry=(displayName,rank=1,stats={})=>({team:{displayName},rank,
 stats:Object.entries(stats).map(([name,value])=>({name,displayValue:String(value)}))});
const group=(name,...entries)=>({name,standings:{entries}});
const east=group('Eastern Conference',entry('Boston Celtics',3,{wins:12,losses:5,streak:'W2',winPercent:'.706'}));
const west=group('Western Conference',entry('San Antonio Spurs',1,{wins:14,losses:3}));
const options={esc:String,safeUrl:String};
test('NBA Est et Ouest utilisent une seule réponse et ne mélangent jamais les deux conférences',async()=>{
 const calls=[];
 const live=await fetchRankings({force:true,fetchFn:async url=>{
  calls.push(url);
  return url.includes('/nba/')?Response.json({children:[west,east]}):new Response(null,{status:503});
 }});
 assert.equal(calls.filter(s=>s.includes('/nba/')).length,1);
 assert.deepEqual(live.nbaest.rows.map(x=>x.name),['Boston Celtics']);
 assert.equal(live.nbaest.rows[0].points,'12 V · 5 D');
 assert.deepEqual(live.nbaouest.rows.map(x=>x.name),['San Antonio Spurs']);
 assert.deepEqual(parseESPNStandings({children:[west]},{east:true}),[]);
 const html=renderFavoriteStats({...options,favorite:'Boston Celtics',favoriteData:{name:'Boston Celtics',sport:'Basketball'},rankings:live});
 assert.match(html,/NBA Est/);
 assert.match(html,/70,6/);
 assert.match(html,/V2/);
});
test('Les nouveaux championnats retrouvent les clubs du catalogue et leurs statistiques',async()=>{
 const leagues=[['premierleague','eng.1','Arsenal'],['seriea','ita.1','Juventus'],['bundesliga','ger.1','Bayern Munich']];
 const live=await fetchRankings({force:true,fetchFn:async url=>{
  const league=leagues.find(([,path])=>url.endsWith('soccer/'+path+'/standings'));
  return league?Response.json(group('Ligue',entry(league[2],4,{points:0}))):new Response(null,{status:503});
 }});
 for(const [id,,name] of leagues){
  const favorite=catalog().find(f=>f.name===name);
  assert.ok(favorite,name);
  const html=renderRankingsView({...options,selected:'mine',live,favorites:[favorite]});
  assert.match(html,new RegExp('data-rank-select="'+id+'"'));
  assert.ok(html.includes('0 pts'));
  assert.ok(html.includes('#4'));
  const detail=renderFavoriteStats({...options,favorite:name,favoriteData:favorite,rankings:live});
  assert.ok(detail.includes('data-view-ranking="'+id+'"'));
 }
});
test('Un seul rang collectif, des alias reconnus et aucune archive dans le bilan du profil',()=>{
 const live={
  ligue1:{rows:[{name:'Paris Saint-Germain',rank:1}],stale:true,asOf:'2026-10-19T13:00Z'},
  liga:{rows:[{name:'Real Madrid',rank:4},{name:'Barcelona',rank:1}]},
  atp:{rows:[],archive:{rows:[{name:'Jannik Sinner',rank:1}]}},
  wtt:{rows:[]}
 };
 const selected=['Real Madrid','Kylian Mbappé','PSG','FC Barcelone','Jannik Sinner','Félix Lebrun'];
 const favorites=catalog().filter(f=>selected.includes(f.name));
 const {groups,missing}=favoriteStandings(favorites,live);
 assert.deepEqual(groups.map(g=>g.entries.map(e=>e.name)),[['PSG'],['Real Madrid','FC Barcelone']]);
 assert.deepEqual(groups[1].entries[0].players,['Kylian Mbappé']);
 assert.deepEqual(missing.map(f=>f.name).sort(),['Félix Lebrun','Jannik Sinner']);
 const html=renderRankingsView({...options,selected:'mine',favorites,live});
 assert.match(html,/Copie enregistrée/);
 assert.match(html,/Équipe de Kylian Mbappé/);
 assert.ok(rankingSearchKey('Barcelona','Football').includes('barcelone'));
 assert.ok(rankingSearchKey('Paris Saint-Germain','Football').includes('psg'));
 assert.ok(rankingSearchKey('Rafael Jódar','Tennis').includes('jodar'));
});
