import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../catalog.js';
import {renderNewsView,articleKey,matchesFavorite} from '../news-view.js';

const favorites=catalog().filter(f=>['PSG','Arsenal','Lyon','Bayern Munich'].includes(f.name));
const article=(title,id,source='FFL')=>({title,source,sport:'Football',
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
