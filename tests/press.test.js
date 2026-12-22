import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../catalog.js';
import {renderNewsView,articleKey,matchesFavorite,pressForFavorites} from '../news-view.js';

const favorites=catalog().filter(f=>['PSG','Arsenal','Lyon','Bayern Munich'].includes(f.name));
const article=(title,id,source='FFL')=>({title,source,text:'Les joueurs ont pris la parole.',sport:'Football',
 date:new Date(Date.now()-60000*id).toISOString(),link:'https://example.org/post-'+id});
test('La fiche du favori retrouve ses titres parmi les médias, y compris les interviews et les matchs partagés',()=>{
 const news=[article('Arsenal gagne contre le PSG',1),article('Interview du capitaine du PSG',2,'ESPN'),
  article('Arsenal gagne son derby',3),{...article('Le PSG joue en Ligue 1',4),sport:'Tennis'}];
 const options={news,favorites,esc:String,safeUrl:String,favoriteFilter:'PSG'};
 const all=renderNewsView(options);
 assert.match(all,/gagne contre le PSG/);
 assert.match(all,/Interview du capitaine/);
 assert.doesNotMatch(all,/gagne son derby|joue en Ligue 1/);
 const readKeys=new Set([articleKey(news[1])]);
 assert.doesNotMatch(renderNewsView({...options,readKeys}),/Interview du capitaine/);
 const read=renderNewsView({...options,readKeys,readView:'read'});
 assert.match(read,/Interview du capitaine/);
 assert.doesNotMatch(read,/gagne contre le PSG/);
 assert.doesNotMatch(renderNewsView({...options,selectedSources:['FFL']}),/Interview du capitaine/);
 assert.match(renderNewsView({...options,favoriteFilter:''}),/gagne son derby/);
});
test('Les alias ESPN des clubs et les noms courts utilisent les mots entiers du bon sport',()=>{
 const lyon=favorites.find(f=>f.name==='Lyon');
 const bayern=favorites.find(f=>f.name==='Bayern Munich');
 assert.equal(matchesFavorite(article('Lyon remporte la coupe',1),lyon),true);
 assert.equal(matchesFavorite(article('Les Lyonnais remportent la coupe',2),lyon),false);
 assert.equal(matchesFavorite({...article('Lyon remporte la coupe',3),sport:'Rugby'},lyon),false);
 assert.equal(matchesFavorite(article('Le Bayern gagne 2-1',4),bayern),true);
});

test('Un seul titre de découverte par média pour les sports suivis, désactivable par profil',()=>{
 const first={...article('Liverpool wins the cup',1,'BBC Sport'),language:'en',text:'The match ended with two goals.',excerpt:'They won the final after a difficult match.'};
 const press=[first,{...first,...article('Chelsea gagne le derby',2,'BBC Sport')},
  {...first,...article('Le Racing gagne son premier match',3,'Rugbyrama'),sport:'Rugby'},
  {...first,...article('Le PSG gagne la finale',12000,'RFI Sports')}];
 const news=pressForFavorites(press,favorites);
 assert.equal(news.length,1);
 assert.equal(news[0].link,first.link);
 assert.deepEqual(pressForFavorites(press,favorites,false),[]);
 const options={news,favorites,esc:String,safeUrl:String};
 const html=renderNewsView(options);
 assert.match(html,/<h3 lang="en" data-auto>/);
 assert.match(html,/reader-original" lang="en"/);
 assert.match(html,/The match ended with two goals/);
 assert.doesNotMatch(html,/Extrait|Lire la suite sur BBC Sport/);
 assert.doesNotMatch(renderNewsView({...options,selectedSources:['FFL']}),/Liverpool/);
 assert.doesNotMatch(renderNewsView({...options,favoriteFilter:'PSG'}),/Liverpool/);
 assert.match(renderNewsView({...options,settingsOnly:true}),/id="newsDiscover" checked/);
});

test('Le titre sur un favori passe avant un autre match du même média',()=>{
 const press=[article('Liverpool gagne le derby',1,'RFI Sports'),article('Arsenal gagne son match',2,'RFI Sports')]
  .map(a=>({...a,excerpt:'Une victoire décisive pour la suite du championnat.'}));
 for(const discover of [true,false]){
  const news=pressForFavorites(press,favorites,discover);
  assert.deepEqual(news.map(n=>n.title),['Arsenal gagne son match']);
 }
});

test('Une rubrique de RFI Sports en tête de titre permet de reconnaître le sport et le résultat',()=>{
 const press=[{...article('Football: Liverpool remporte le derby',1,'RFI Sports'),language:'fr',sport:'',excerpt:'Les joueurs ont fêté ce succès en tribune.'}];
 const news=pressForFavorites(press,favorites);
 assert.equal(news[0].sport,'Football');
 assert.equal(news[0].discovery,true);
});
