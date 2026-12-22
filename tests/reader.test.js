import test from 'node:test';
import assert from 'node:assert/strict';
import {setupTranslation,cleanBlocks,languageOf,articleLanguage,readerLine,stripWidgets} from '../article-reader.js';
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
test('Le choix français précède la limite par match et vaut aussi pour les fiches',()=>{
 const args={news:[english,french],esc,safeUrl:String,now,favorites};
 for(const favoriteFilter of ['','PSG']){
  const html=renderNewsView({...args,favoriteFilter});
  assert.match(html,/Le PSG bat Monaco/);
  assert.doesNotMatch(html,/PSG beats|team won/);
  assert.match(html,/Inclure l’anglais/);
  const bilingual=renderNewsView({...args,favoriteFilter,includeEnglish:true});
  assert.match(bilingual,/En anglais/);assert.match(bilingual,/PSG beats/);
 }
 assert.equal(matchSummaryArticle({title:'Paris Saint-Germain — Monaco',date:now.toISOString(),favorites:['PSG']},args.news,favorites)?.link,french.link);
});
test('Un texte anglais sous un titre français attend une ouverture explicite',()=>{
 const html=renderReader({text:english.excerpt},{title:french.title,esc});
 assert.match(html,/<details class="reader-english"><summary>Afficher le texte anglais/);
 assert.match(html,/lang="en"/);
 const result={key:'psg',date:now.toISOString(),day:'2026-12-10',favorites:['PSG'],finished:true,title:'Paris — Monaco',score:'2 – 0'};
 const page=renderAgendaView({phase:'past',items:[result],favorites,esc,safeUrl:String,now,
  summaryFor:()=>english,mediaFor:()=>({recap:english})});
 assert.doesNotMatch(page,/The team won|PSG beats/);
 assert.match(page,/ESPN \(en anglais\)/);
});

function translationPanel(){
 const button={dataset:{},hidden:true},info={textContent:''};
 const original={closest:()=>null,querySelectorAll:()=>[{textContent:'One'},{textContent:'Two'}],after(el){this.sibling=el;}};
 const elements={'[data-translate]':button,'.reader-original':original,'.reader-progress':info};
 const ownerDocument={createElement:()=>({children:[],append(el){this.children.push(el);}})};
 return {button,info,original,slot:{isConnected:true,ownerDocument,querySelector:selector=>elements[selector]}};
}
test('La traduction locale attend une action puis permet de revenir au texte original',async()=>{
 const {slot,button,original}=translationPanel();
 let created=0,destroyed=0;
 const api={availability:async()=>'downloadable',create:async pair=>{
  assert.deepEqual(pair,{sourceLanguage:'en',targetLanguage:'fr'});
  created++;
  return {translate:async source=>source==='One'?'Un':'Deux',destroy:()=>{destroyed++}};
 }};
 await setupTranslation(slot,api);
 assert.equal(created,0);
 assert.match(button.textContent,/Télécharger/);
 await button.onclick();
 assert.equal(original.hidden,true);
 assert.deepEqual(original.sibling.children.map(c=>c.textContent),['Un','Deux']);
 await button.onclick();
 assert.equal(original.hidden,false);
 assert.equal(original.sibling.hidden,true);
 assert.equal(created,1);assert.equal(destroyed,1);
});
test('En cas d’indisponibilité ou de panne en cours de traduction, aucun texte partiel ne remplace la source',async()=>{
 const panel=translationPanel();
 await setupTranslation(panel.slot,{availability:async()=>'unavailable'});
 assert.equal(panel.button.hidden,true);assert.match(panel.info.textContent,/pas disponible/);
 const {slot,button,info,original}=translationPanel();
 await setupTranslation(slot,{availability:async()=>'available',create:async()=>({translate:async t=>{
  if(t==='Two')throw Error('Échec');return 'Un';
 }})});
 await button.onclick();assert.match(info.textContent,/échoué/);
 assert.equal(original.sibling,undefined);assert.equal(button.disabled,false);
});
