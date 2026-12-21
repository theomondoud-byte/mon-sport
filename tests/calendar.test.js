import test from 'node:test';
import assert from 'node:assert/strict';
import {eventCalendar} from '../calendar.js';
import {makeAgenda,agendaMatches} from '../agenda-model.js';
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
