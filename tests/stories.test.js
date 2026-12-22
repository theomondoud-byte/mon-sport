import test from 'node:test';
import assert from 'node:assert/strict';
import {articleKey,newsLastWeek,renderNewsView,pressForFavorites,matchesFavorite} from '../news-view.js';
import {spoilerGuard} from '../spoilers.js';
import {renderAgendaView} from '../agenda-ui.js';
import {makeAgenda} from '../agenda-model.js';
import {matchVerdict} from '../match-details.js';

const now=new Date('2026-12-22T18:00:00Z'),date='2026-12-22T14:00:00Z';
const favorites=[{name:'PSG',sport:'Football'}];
const match={date,title:'PSG — Lyon',favorites:['PSG']};
const article=(source,title)=>({source,text:'Le point sur la rencontre.',link:'https://example.org/'+source,title,sport:'Football',date});
const news=[article('Foot','Le PSG bat Lyon 3-1'),article('Sport','Lyon tombe face au PSG'),article('Balle','Victoire du PSG contre Lyon')];
const args={expanded:false,now,favorites,esc:String,safeUrl:String,news,matches:[match]};

test('Un sujet pour les trois comptes rendus, avec accès à chaque source, même derrière la limite de deux',()=>{
 const topics=newsLastWeek([...news,{...news[0],link:news[0].link+'?utm_source=abc'}],now,favorites,[match]);
 assert.equal(topics.length,1);
 assert.equal(topics[0].related.length,2);
 const html=renderNewsView(args);
 assert.match(html,/3 sources/);
 for(const n of news)assert.ok(html.includes('data-read-article="'+n.link+'"'));
 assert.equal(renderNewsView({...args,unreadOnly:true}).length,3);
 const filtered=renderNewsView({...args,selectedSources:['Sport']});
 assert.match(filtered,/Lyon tombe/);assert.doesNotMatch(filtered,/story-more|PSG bat/);
 const readKeys=new Set([articleKey(news[1])]);
 assert.match(renderNewsView({...args,readKeys}),/2 sources/);
 const read=renderNewsView({...args,readKeys,readView:'read'});
 assert.match(read,/Lyon tombe/);assert.doesNotMatch(read,/story-more|PSG bat/);
});

test('Deux adversaires, sports, scores incompatibles ou jours éloignés restent distincts',()=>{
 for(const b of [article('B','Le PSG bat Lille 3-1'),article('B','Le PSG bat Lyon 2-1'),
  {...news[1],sport:'Handball'},{...news[1],date:'2026-12-18T18:00:00Z'}]){
  assert.equal(newsLastWeek([news[0],b],now,favorites,[match]).length,2,b.title);
 }
});

test('Masquer le contenu et son URL avant rendu, y compris les sources secondaires et les posts X',()=>{
 const shield=spoilerGuard(String);shield.view('fil');
 const articles=[...news,{source:'Jeu, set et maths',title:'Un doublé surprise',text:'Le tournoi a livré son verdict.',sport:'Tennis',date:'2026-12-22T13:00:00Z',link:'https://x.com/JeuSetMaths/status/2120668453770305629'}];
 const html=()=>renderNewsView({...args,news:articles,shield});
 assert.doesNotMatch(html(),/bat Lyon|tombe face|Victoire|surprise|example.org|2120668453770305629|data-read-article/);
 shield.reveal(0);
 assert.equal((html().match(/data-read-article/g)||[]).length,1);
 shield.view('fil');assert.match(html(),/data-read-article/);
 shield.view('autre');assert.doesNotMatch(html(),/data-read-article/);
});

test('Un score masqué ne laisse passer ni verdict, ni détail, ni média, en direct ou après le match',()=>{
 for(const status of ['Terminé','En cours']){
  const shield=spoilerGuard(String);
  const items=makeAgenda({teams:[{date,favorite:'PSG',home:'PSG',away:'Lyon',homeScore:3,awayScore:1,
   status,notes:'buteur du doublé'}]});
  const html=()=>renderAgendaView({...args,phase:'past',items,shield,mediaFor:()=>({facts:[{label:'Buts',text:'but décisif'}]})});
  assert.match(html(),/data-reveal/);assert.doesNotMatch(html(),/3 – 1|verdict|doublé|décisif|result-hero|agenda-scoreline/);
  shield.reveal(0);assert.match(html(),/3 – 1/);
 }
});

test('Les deux Lebrun en double partagent le verdict. Face à Coton, il est inversé.',()=>{
 const a='Félix Lebrun',b='Alexis Lebrun',c='Flavien Coton';
 const event={type:'ping',status:'Terminé',favorite:a,date,sport:'Tennis de table',outcome:'Victoire',competition:'WTT'};
 const [pair]=makeAgenda({verified:[{...event,title:a+' / '+b+' — A / B',partner:b,additionalFavorites:[b]}]});
 assert.equal(matchVerdict(pair,b),'V');
 const list=makeAgenda({verified:[{...event,title:a+' — '+c},{...event,title:c+' — '+a,favorite:c,outcome:'Défaite'}]});
 assert.equal(list.length,1);assert.equal(matchVerdict(list[0],c),'D');
 const players=[a,b,c].map(name=>({name,sport:'Tennis de table'}));
 const item={...article('ETTU','Les frères Lebrun sur le circuit WTT'),sport:'Tennis de table',excerpt:'Retour sur la compétition.'};
 assert.deepEqual(players.filter(f=>matchesFavorite(item,f)),players.slice(0,2));
 assert.ok(!matchesFavorite({...item,title:'Alexis Lebrun en finale'},players[0]));
 assert.ok(matchesFavorite({...item,excerpt:'Flavien Coton participe aussi.'},players[2]));
 assert.equal(pressForFavorites([item],players,true,now).length,1);
});

test('Le nom d’une compétition nationale ne suffit pas pour l’associer à la sélection',()=>{
 const bleus={name:'Équipe de France de football',sport:'Football',apiName:'France'};
 assert.ok(!matchesFavorite(article('Presse','Le PSG remporte la Coupe de France'),bleus));
 assert.ok(matchesFavorite(article('Presse','La France bat la Belgique'),bleus));
});

test('Les flux de ping privilégient le club du joueur sans lui attribuer la rencontre',()=>{
 const player={name:'Alexis Lebrun',sport:'Tennis de table'};
 const press=['A German club wins the game','Alliance Nîmes/Montpellier survives a golden match'].map((title,i)=>({
  ...article('ETTU',title),link:'https://ettu.org/'+i,language:'en',sport:player.sport,excerpt:'Four teams qualified.'
 }));
 const selected=pressForFavorites(press,[player],true,now);
 assert.equal(selected.length,1);assert.equal(selected[0].title,press[1].title);
 assert.ok(!matchesFavorite(selected[0],player));
 assert.deepEqual(pressForFavorites(press,[player],false,now),[]);
});
