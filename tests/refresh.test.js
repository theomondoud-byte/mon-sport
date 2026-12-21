import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_AGE,readSnapshot,reconcileResults} from '../refresh-state.js';
import {fetchRankings,renderRankingsView} from '../rankings-view.js';

const now=Date.now();
const first={favorite:'PSG',id:'espn-1',leaguePath:'soccer/fra.1',date:new Date(now).toISOString()};
const second={...first,id:'wr-1',favorite:'XV de France'};
test('Un échec conserve uniquement les sources touchées, sans prolonger leur âge',()=>{
 const failed=new Set([first.leaguePath]);
 const old=reconcileResults([first,second],[],failed,now,now+500);
 assert.deepEqual(old,[{...first,retained:true,observedAt:now}]);
 assert.deepEqual(reconcileResults(old,[],failed,now+500,now+MAX_AGE+1),[]);
 assert.deepEqual(reconcileResults(old,[],new Set(),now),[]);
 assert.deepEqual(reconcileResults(old,[first],failed,now),[first]);
 assert.deepEqual(reconcileResults([second],[],new Set(['wr:XV de France']),now)[0].id,'wr-1');
});
test('Copie hors ligne liée à la sélection, périmée après trois jours',()=>{
 const storage={getItem:()=>JSON.stringify({selection:'A',saved:now,matches:[first],individualResults:[],news:[]})};
 const cached=readSnapshot(storage,'key','A',now);
 assert.deepEqual(cached.matches,[{...first,retained:true,observedAt:now}]);
 assert.deepEqual(reconcileResults(cached.matches,[first],new Set(),now),[first]);
 assert.equal(readSnapshot(storage,'key','B',now),null);
 assert.equal(readSnapshot(storage,'key','A',now+MAX_AGE+1),null);
});
test('Le top 150 périmé reste consultable en archive et ne nourrit jamais les fiches live',async()=>{
 const payload={fetchedAt:new Date(now-48*3600000).toISOString(),
  rows:Array.from({length:150},(_,i)=>({rank:i+1,name:'Joueur '+i,livePoints:5000-i}))};
 const fetchFn=async url=>({ok:url.endsWith('atprace-live.json'),json:async()=>payload});
 const live=await fetchRankings({force:true,fetchFn});
 assert.equal(live.atprace.live,false);
 assert.equal(live.atprace.rows.length,0);
 const html=renderRankingsView({live,selected:'atprace',esc:String,safeUrl:String});
 assert.match(html,/Consulter l’archive/);
 assert.match(html,/Joueur 149/);
 assert.doesNotMatch(html,/0 joueurs sur 0|id="rankAgeMax"|Source non accessible/);
});
