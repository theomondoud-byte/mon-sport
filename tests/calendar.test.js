import test from 'node:test';
import assert from 'node:assert/strict';
import {eventCalendar} from '../calendar.js';
import {makeAgenda,agendaMatches} from '../agenda-model.js';
import {renderAgendaView} from '../agenda-ui.js';
const now=new Date(2026,11,21,12);
const fixture={status:'À venir',datePrecision:'heure',title:'Paris — Marseille',competition:'Ligue 1',key:'test',date:new Date(2026,11,21,21).toISOString()};
test('Aujourd’hui respecte la date locale, les directs, le programme et les résultats',()=>{
 const at=h=>new Date(2026,11,21,h).toISOString();
 const groups=agendaMatches([
  {...fixture,date:at(24)},
  {...fixture,date:at(10),finished:true},
  {...fixture,date:at(-1),finished:true},
  fixture,
  {...fixture,date:at(11),live:true},
  {...fixture,date:at(13),approximate:true}
 ],{phase:'today',now});
 assert.deepEqual(groups.map(e=>e.date),[at(11),at(21),at(10)]);
});
test('Deux rencontres distinctes des mêmes équipes le même jour restent visibles',()=>{
 const team={home:'Paris',away:'Marseille',date:fixture.date,favorite:'PSG',status:'À venir'};
 const list=makeAgenda({teams:['1','2','2'].map(id=>({...team,id:'espn-'+id,espnEventId:id}))});
 assert.equal(list.length,2);
});
test('Agenda iCalendar en UTC, rappel et échappement sans couper les accents',()=>{
 const ics=eventCalendar({...fixture,date:'2026-12-21T23:00:00+01:00',title:'A, B; C\n'+('é'.repeat(90))},now);
 assert.match(ics,/DTSTART:20261221T220000Z/);
 assert.match(ics,/TRIGGER:-PT15M/);
 assert.ok(ics.replaceAll('\r\n ','').includes('SUMMARY:A\\, B\\; C\\n'+'é'.repeat(90)));
 assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
 for(const state of [{datePrecision:'jour'},{isCompetition:true},{origin:{retained:true}},{live:true},{finished:true},{date:now.toISOString()}]){
  assert.equal(eventCalendar({...fixture,...state},now),null);
 }
});
test('Le filtre sportif conserve les bons matchs et les bons absents dans les trois périodes',()=>{
 const favorites=[{name:'PSG',sport:'Football'},{name:'Arthur Fils',sport:'Tennis'}];
 const items=makeAgenda({teams:[
  {home:'Paris',away:'Marseille',date:fixture.date,favorite:'PSG',status:'À venir',id:'espn-1'},
  {home:'Fils',away:'Sinner',date:fixture.date,favorite:'Arthur Fils',status:'À venir',id:'tennis-1'}
 ]});
 const render=(phase,sport,pool=items)=>renderAgendaView({phase,sport,items:pool,favorites,esc:String,safeUrl:String,now});
 for(const phase of ['past','today','future']){
  const html=render(phase,'Football');
  assert.match(html,/Marseille/);
  assert.doesNotMatch(html,/Fils|Sinner/);
 }
 assert.match(render('past','Football'),/data-next-fixture/);
 assert.doesNotMatch(render('past','Football',items.map(e=>({...e,origin:{retained:true}}))),/data-next-fixture/);
 assert.doesNotMatch(render('past','Football',items.map(e=>({...e,datePrecision:'jour'}))),/data-next-fixture/);
 assert.match(render('future','Sport retiré'),/Fils/);
});
test('Les statistiques sont repliées et précèdent la vidéo dans les deux modes',()=>{
 const items=makeAgenda({teams:[{home:'Paris',away:'Lille',date:new Date(now-3600000).toISOString(),
  favorite:'PSG',status:'Terminé',homeScore:'3',awayScore:'2',id:'espn-22'}]});
 const render=compact=>renderAgendaView({phase:'past',compact,items,favorites:[{name:'PSG',sport:'Football'}],
  now,esc:String,safeUrl:String,mediaFor:()=>({facts:[{label:'Buteur',text:'Test de détail'}]})});
 for(const compact of [false,true]){
  const html=render(compact);
  const position=html.indexOf('Test de détail');
  assert.ok(position>0);
  assert.ok(position>html.indexOf('</summary>'));
  assert.ok(position<html.indexOf('result-replay-row'));
  assert.ok(position<html.indexOf('</details>'));
 }
});
