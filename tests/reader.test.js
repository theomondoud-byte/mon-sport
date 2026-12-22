import test from 'node:test';
import assert from 'node:assert/strict';
import {createTranslator,segments} from '../translation.js';
import {cleanBlocks,languageOf,articleLanguage,readerLine,stripWidgets} from '../article-reader.js';
import {renderNewsView,renderReader,htmlToBlocks,safeExcerpt,decodeEntities,articleParagraphs,matchSummaryArticle} from '../news-view.js';
import {renderAgendaView} from '../agenda-ui.js';

const p=text=>({type:'p',text});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const now=new Date('2026-12-10T12:00:00Z');
const favorites=[{name:'PSG',sport:'Football'}];
const french={date:now.toISOString(),link:'https://franceinfo.fr/test',source:'Franceinfo',sport:'Football',title:'Le PSG bat Monaco à Paris'};
const english={...french,link:'https://espn.com/test',source:'ESPN',title:'PSG beats Monaco to win the French cup',excerpt:'The team won the title at home.'};

test('Un article WordPress conserve ses paragraphes et photos entre des modules imbriqués',()=>{
 const html='<header>Journal</header><p>Le PSG s’impose.</p><div class="ad-slot"><div>Jouer</div>Bonus</div>'
  +'<section data-testid="related-posts"><a>Un autre titre</a><img src="/autre.jpg"/></section>'
  +'<p>La coupe reste <strong>à Paris</strong>.</p><figure><img src="/coupe.jpg"><figcaption>La remise du trophée</figcaption></figure>'
  +'<aside>Publicité</aside><footer>Le site</footer>';
 assert.deepEqual(htmlToBlocks(html,'https://fflose.com/'),[p('Le PSG s’impose.'),p('La coupe reste à Paris.'),
  {type:'img',src:'https://fflose.com/coupe.jpg'},p('La remise du trophée')]);
 assert.equal(stripWidgets('<p>Un but</p><div class=comments>Réactions<div>La suite</div></div><p>Deux buts</p>').trim(),'<p>Un but</p> <p>Deux buts</p>');
});
test('Les menus, abonnements et doublons déjà en cache sont retirés sans masquer la suite du récit',()=>{
 const blocks=[p('Menu'),p('Autres sports'),p(french.title),p('Le PSG passe en tête.'),p('Publicité'),
  p('Partager sur X'),p('Le PSG passe en tête.'),p('À lire aussi : Mercato'),p('Tout accepter'),
  {type:'img',src:'https://example.org/icons/menu.png'},p('Paris a inscrit trois buts.'),p('Sur le même sujet'),p('Autre titre')];
 assert.deepEqual(cleanBlocks(blocks,{title:french.title}),[p('Le PSG passe en tête.'),p('Paris a inscrit trois buts.')]);
 assert.deepEqual(articleParagraphs('Vainqueur à Nice.\nAbonnez-vous à notre newsletter\nPartager sur Facebook\nLe club a battu son record.'),['Vainqueur à Nice.','Le club a battu son record.']);
 assert.equal(safeExcerpt('<p>Le titre reste à Paris.</p><div class="newsletter">Recevez notre lettre</div>'),'Le titre reste à Paris.');
 assert.equal(readerLine('Le nageur partage son programme pour la saison.'),'Le nageur partage son programme pour la saison.');
});
test('Les blocs inutilisables donnent accès au lien source sans valider une lecture vide',()=>{
 assert.equal(renderReader({blocks:[p('Menu'),p('Inscrivez-vous à la newsletter'),{type:'img',src:'https://example.org/menu.png'}]},{esc}),'');
 const html=renderReader({blocks:[null,p('Information <script>factice</script>'),{type:'img',src:'javascript:void(0)'}]},{esc});
 assert.doesNotMatch(html,/<script>|javascript:/);
 assert.ok(html.includes('Information &lt;script&gt;'));
 assert.doesNotThrow(()=>decodeEntities('Match &#99999999999; et &#xFFFFFFF;'));
});
test('La langue des titres reste distincte de celle du média ou de la compétition',()=>{
 assert.equal(languageOf('NBA Playoffs : les Spurs remportent le premier match'),'fr');
 assert.equal(languageOf("Spurs win after a late comeback against the Lakers"),'en');
 assert.equal(articleLanguage({...french,source:'ESPN'}),'fr');
 assert.equal(articleLanguage({source:'ESPN',title:'PSG 2-0 Monaco'}),'en');
 assert.equal(articleLanguage({title:'PSG 2-0 Monaco',lang:'en-US'}),'en');
 assert.equal(articleLanguage({...english,source:'FFL'}),'en');
});
test('Les deux langues figurent dans le fil et sur la fiche du favori, sans réglage de langue',()=>{
 const args={expanded:false,news:[{...english,text:'It was a close game.'},{...french,text:'La finale a été disputée.'}],esc,safeUrl:String,now,favorites};
 for(const favoriteFilter of ['','PSG']){
  const html=renderNewsView({...args,favoriteFilter});
  assert.match(html,/Le PSG bat Monaco/);
  assert.match(html,/<h3 lang="en" data-auto>PSG beats/);
  assert.match(html,/data-auto>The team won/);
  assert.doesNotMatch(html,/data-language-switch|feedControls|newsMarkAll/);
 }
 assert.equal(matchSummaryArticle({title:'Paris Saint-Germain — Monaco',date:now.toISOString(),favorites:['PSG']},args.news,favorites)?.link,english.link);
 assert.deepEqual(renderNewsView({...args,unreadOnly:true,selectedSources:['ESPN']}),['espn.com/test']);
});
test('Le lecteur traduit le texte et les résultats restent sans article',()=>{
 const html=renderReader({text:english.excerpt},{title:french.title,esc});
 assert.doesNotMatch(html,/<details|Afficher le texte anglais/);
 assert.match(html,/lang="en"><p>The team won/);
 const result={key:'psg',date:now.toISOString(),day:'2026-12-10',favorites:['PSG'],finished:true,title:'Paris — Monaco',score:'2 – 0'};
 const page=renderAgendaView({phase:'past',items:[result],favorites,esc,safeUrl:String,now,
  summaryFor:()=>english,mediaFor:()=>({recap:english,facts:[{label:"Buteur",text:"Doublé de Paris"}]})});
 assert.doesNotMatch(page,/The team won|PSG beats|data-agenda-phase="today"|data-toggle-recap|result-summary/);
 assert.match(page,/Doublé de Paris/);
 assert.equal(page.match(/data-agenda-phase=/g).length,2);
 assert.doesNotMatch(page,/id="compactAgenda"|data-open-favorites/);
});
test('Traduction intégrée automatique, requêtes identiques partagées et cache local',async()=>{
 let created=0,translated=0;
 const native={availability:async()=>'available',create:async pair=>{
  assert.deepEqual(pair,{sourceLanguage:'en',targetLanguage:'fr'});
  created++;
  return {translate:async source=>{translated++;return source==='One'?'Un':'Deux';}};
 }};
 const api=createTranslator({native,fallback:()=>assert.fail()});
 assert.deepEqual(await Promise.all(['One','Two','One'].map(t=>api.get(t))),['Un','Deux','Un']);
 assert.equal(await api.get('One'),'Un');
 assert.equal(created,1);assert.equal(translated,2);
});
test('Repli automatique si le modèle intégré manque ou refuse la traduction',async()=>{
 for(const availability of ['unavailable','downloadable','available']){
  const native={availability:async()=>availability,create:async()=>({translate:async()=>{throw Error();}})};
  const api=createTranslator({native,fallback:()=>({translate:async()=> 'Le match est terminé.'})});
  assert.equal(await api.get('The match is over.'),'Le match est terminé.');
 }
});
test('Une erreur n’est pas mémorisée comme une traduction et la nouvelle tentative fonctionne',async()=>{
 let attempts=0;
 const api=createTranslator({native:null,fallback:()=>({translate:async()=>++attempts>1?'Un':' '})});
 await assert.rejects(api.get('One'));
 await assert.rejects(api.get('One'));
 assert.equal(attempts,1);
 api.retry();
 assert.equal(await api.get('One'),'Un');
});
test('Les longs textes sont découpés sans perte et rassemblés dans le même ordre',async()=>{
 const text='The players scored three goals. '.repeat(60).trim();
 assert.equal(segments(text).join(' '),text);
 assert.ok(segments(text).every(part=>part.endsWith('.')&&part.length<=460));
 const api=createTranslator({native:null,fallback:()=>({translate:async part=>part.replaceAll('three','trois')})});
 assert.equal(await api.get(text),text.replaceAll('three','trois'));
});
