import {isVideoUrl} from './social-media.js?v=20.3.0';
import {cleanBlocks,stripWidgets,readerLine,languageOf,articleLanguage} from './article-reader.js?v=20.3.0';
import {sportInfo,sportFor,sportBadge,sourceImage} from './sports-media.js?v=20.3.0';
import {filterSportsNews} from './sports-articles.js?v=20.3.0';
import {sourceIcon} from './source-icons.js?v=20.3.0';
// L'Épique — fil chronologique, sélection de sources et lecture intégrée.
export const externalArrow='<svg aria-hidden="true" width=".9em" height=".9em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 14 14 2M3 2h11v11"/></svg>';
const HOUR=3600000;
const DAY=24*HOUR;
const normalized=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const STOPWORDS=new Set(['avec','dans','pour','contre','chez','face','apres','avant','plus','moins','mais','sur','ses','son','sa','les','des','une','un','du','de','la','le','et','est','aux','par','qui','que','en','au','a','d']);
function titleTokens(article){
 return new Set(normalized(article.title).split(/\s+/).filter(word=>word.length>=3&&!STOPWORDS.has(word)));
}
function canonicalNewsLink(value){
 try{
  const url=new URL(String(value||''));
  url.hash='';
  for(const key of [...url.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$|^ref$/i.test(key))url.searchParams.delete(key);
  return (url.hostname.replace(/^www\./,'')+url.pathname.replace(/\/$/,'')+url.search).toLowerCase();
 }catch{return String(value||'').split('#')[0].toLowerCase();}
}
const noHashtags=value=>String(value||'').replace(/(^|\s)#[\p{L}\p{N}_]+/gu,' ').replace(/\s+/g,' ').trim();
export function cleanTitle(value){return noHashtags(decodeEntities(value))||decodeEntities(value);}
export function articleKey(article){return canonicalNewsLink(article?.link);}
// Deux titres très proches ou deux comptes rendus de la même affiche.
// Une date et un favori communs ne suffisent pas pour regrouper deux sujets.
function describeStory(n,favorites,matches){
 const title=normalized(n.title),time=Date.parse(n.date||n.published);
 const favorite=findFavorite(n,favorites);
 const sport=n.sport||favorite?.sport||sportInfo(n.title).name;
 const names=favorite?favoriteAliases(favorite).flatMap(name=>name.split(' ')):[];
 const words=titleTokens(n),result=articleRelevance(n);
 let fixture=null;
 if(favorite&&result&&!isRoundup(n.title)){
  for(const match of matches){
   const elapsed=time-Date.parse(match.date);
   if(!match.favorites?.includes(favorite.name)||elapsed< -HOUR||elapsed>36*HOUR)continue;
   const opponents=normalized(match.title).split(' ').filter(w=>w.length>=4&&!names.includes(w)&&!GENERIC_WORDS.has(w));
   if(opponents.length&&mentionsOpponent(n.title,opponents)){fixture=match;break;}
  }
 }
 const score=n.title.match(/\b(\d{1,3})\s*[-–]\s*(\d{1,3})\b/);
 const markers=title.match(/\b(?:felix|alexis|quart|demi|double|simple|feminin|feminine|u19|u21)\b/g);
 const entities=new Set((n.title.match(/\b[A-Z][\p{L}-]{2,}/gu)||[]).map(normalized)
  .filter(w=>!names.includes(w)&&!STOPWORDS.has(w)&&!GENERIC_WORDS.has(w)&&!RESULT_WORDS.test(w)&&!['nba','wtt','atp','wta','liga','champions','league','finale','bleus'].includes(w)));
 return {source:newsSourceName(n),time,title,sport,words,fixture,result,entities,
  favorite:favorite?.name||n.favorite,markers:(markers||[]).sort().join(' '),
  score:score?score.slice(1).sort().join('-'):''};
}
function sameNewsStory(a,b){
 if(a.source===b.source||a.source==='Jeu, set et maths'||b.source==='Jeu, set et maths')return false;
 if(Math.abs(a.time-b.time)>36*HOUR)return false;
 if(a.sport!=='Sport'&&b.sport!=='Sport'&&a.sport!==b.sport)return false;
 if((a.score&&b.score&&a.score!==b.score)||a.markers!==b.markers)return false;
 if(a.title===b.title)return true;
 if(a.fixture&&b.fixture)return a.fixture===b.fixture;
 const sameFavorite=a.favorite&&a.favorite===b.favorite&&!['FFL','Jeu, set et maths'].includes(a.favorite);
 if(sameFavorite&&a.result&&b.result&&a.entities.size&&b.entities.size){
  if([...a.entities].some(name=>b.entities.has(name)))return true;
  // Deux adversaires explicitement différents, même si les titres se ressemblent.
  if(a.entities.size===1&&b.entities.size===1)return false;
 }
 if(Math.min(a.words.size,b.words.size)<4)return false;
 let common=0;
 for(const word of a.words)if(b.words.has(word))common++;
 const overlap=common/Math.min(a.words.size,b.words.size);
 const jaccard=common/(a.words.size+b.words.size-common);
 return sameFavorite?common>=4&&overlap>=.66&&jaccard>=.5:overlap>=.82&&jaccard>=.62;
}
function storyGroups(items,favorites,matches){
 const groups=[];
 for(const n of items){
  const info=describeStory(n,favorites,matches);
  // Chaque paire doit correspondre. Évite une chaîne de rapprochements éloignés.
  let group=groups.find(g=>g.descriptions.every(d=>sameNewsStory(info,d)));
  if(!group){group={stories:[],descriptions:[]};groups.push(group);}
  group.stories.push(n);group.descriptions.push(info);
 }
 return groups.map(g=>g.stories.sort((a,b)=>Number(!!a.bulletin)-Number(!!b.bulletin)||newsRichness(b)-newsRichness(a)));
}
function newsRichness(article){
 return (article.blocks?.length||0)+String(article.text||'').length+String(article.excerpt||article.description||'').length+String(article.title||'').length;
}
export function recentArticles(items,now=new Date(),limit=100){
 const end=now.getTime(),start=end-7*DAY;
 const candidates=(Array.isArray(items)?items:[]).flatMap(n=>[n,...(n.related||[])]).filter(n=>{
  const t=Date.parse(n.date||n.published||'');
  return Number.isFinite(t)&&t>=start&&t<=end+10*60*1000&&n.title&&n.link;
 }).sort((a,b)=>Date.parse(b.date||b.published)-Date.parse(a.date||a.published));
 // Les URL sont dédupliquées avant les filtres. Garder chaque éditeur
 // pour que les filtres et les lectures puissent changer le titre principal.
 const byLink=new Map();
 for(const article of candidates){
  const key=articleKey(article),previous=byLink.get(key);
  if(!previous||newsRichness(article)>newsRichness(previous))byLink.set(key,article);
 }
 const ordered=[...byLink.values()];
 // Les publications Jeu, set et maths (25 max) sont toujours conservées,
 // même si le fil des favoris dépasse la limite de 100 cartes.
 const isMaths=n=>n.source==='Jeu, set et maths';
 const maths=ordered.filter(isMaths).slice(0,25);
 const remaining=ordered.filter(n=>!isMaths(n));
 const others=remaining.slice(0,limit-maths.length);
 return [...maths,...others].sort((a,b)=>Date.parse(b.date||b.published)-Date.parse(a.date||a.published));
}
export function newsLastWeek(items,now=new Date(),favorites=[],matches=[]){
 return storyGroups(recentArticles(items,now),favorites,matches)
  .map(([lead,...related])=>({...lead,related}));
}
function newsSourceName(article){
 const value=String(article.source||article.publisher||article.provider||'').trim();
 if(value&&value!=='Éditeur')return value;
 try{
  const host=new URL(article.link).hostname.replace(/^www\./,'');
  if(host.includes('fflose.com'))return 'FFL';
  if(host.includes('espn.com'))return 'ESPN';
  if(host.includes('tennisactu.net'))return 'Tennis Actu';
  if(host.includes('trashtalk.co'))return 'TrashTalk';
  if(host.includes('basketusa.com'))return 'Basket USA';
  if(host.includes('franceinfo.fr'))return 'Franceinfo';
  return host;
 }catch{return 'Autre';}
}
function newsSportName(article){
 return String(article.sport||sportInfo(article.favorite,article.title,article.excerpt,article.text).name||'Autre');
}
const KNOWN_ALIASES={
 'PSG':['psg','paris saint-germain','paris saint germain','paris sg'],
 'Real Madrid':['real madrid'],
 'FC Barcelone':['fc barcelona','barcelona','barcelone','barça','barca'],
 'San Antonio Spurs':['san antonio spurs','spurs'],
 'Victor Wembanyama':['victor wembanyama','wembanyama','wemby'],
 'Kylian Mbappé':['kylian mbappe','mbappe'],
 'Équipe de France de football':['equipe de france','les bleus','bleus'],
 'XV de France':['xv de france','equipe de france rugby','france rugby','les bleus du rugby'],
 'Arthur Fils':['arthur fils'],
 'Jannik Sinner':['jannik sinner','sinner'],
 'Carlos Alcaraz':['carlos alcaraz','alcaraz'],
 'Rafael Jódar':['rafael jodar','jodar'],
 'Moïse Kouamé':['moise kouame','kouame'],
 'Mirra Andreeva':['mirra andreeva','andreeva'],
 'Léon Marchand':['leon marchand','marchand'],
 'Sauveur Cristofini':['sauveur cristofini','cristofini'],
 'Félix Lebrun':['felix lebrun','freres lebrun','lebrun brothers','felix et alexis lebrun'],
 'Alexis Lebrun':['alexis lebrun','freres lebrun','lebrun brothers','alexis et felix lebrun'],
 'Flavien Coton':['flavien coton'],
 'Paul Seixas':['paul seixas','seixas']
};
export function favoriteAliases(favorite){
 const club=favorite.id?.startsWith('club-');
 const base=[favorite.name,favorite.apiName,...(Object.hasOwn(KNOWN_ALIASES,favorite.name)?KNOWN_ALIASES[favorite.name]:[]),...(club?favorite.espn?.names||[]:[])];
 return [...new Set(base.map(normalized).filter(alias=>alias.length>=3))];
}
// Un favori de football ne peut pas être associé à un article de tennis :
// « équipe de France » en Coupe Davis n'est pas l'équipe de France de football.
export function sportCompatible(article,favorite){
 const sport=String(article.sport||'').trim();
 if(!sport||!favorite.sport||['Sport','Autre'].includes(sport))return true;
 return sport===favorite.sport;
}
export function titleMentions(article,favorite){
 const title=' '+normalized(noHashtags(article.title))+' ';
 return favoriteAliases(favorite).some(alias=>{
  // Une expression complète est fiable ; un mot seul doit être assez long
  // et entier (jamais une sous-chaîne d'un autre nom).
  if(alias.includes(' '))return title.includes(' '+alias+' ');
  if(alias==='france'&&favorite.sport==='Football'){
   return /\bfrance\b/.test(title.replace(/\b(?:coupe|championnat|tour|stade|sud|nord) de france\b/g,''));
  }
  if(alias==='psg')return title.includes(' psg ');
  // Lens, Lyon et Nice ont quatre lettres, on exige le sport et un mot entier.
  if(alias.length===4&&favorite.id?.startsWith('club-')&&article.sport===favorite.sport)
   return title.includes(' '+alias+' ');
  return alias.length>=5&&title.includes(' '+alias+' ');
 });
}
// Un article parle d'un favori si son nom figure dans le titre (et que le sport concorde).
// « équipe de France féminine », « Bleues », Espoirs… ne sont pas l'équipe
// suivie quand le favori est l'équipe masculine (et inversement pour un club).
const OTHER_SQUAD=/\b(feminine|feminines|feminin|bleues|espoirs|u ?2[01]|u ?1[6-9]|futsal|beach|handisport|militaire)\b/;
export function matchesFavorite(article,favorite){
 if(OTHER_SQUAD.test(normalized(noHashtags(article.title)))&&!OTHER_SQUAD.test(normalized(favorite.name)))return false;
 if(!sportCompatible(article,favorite))return false;
 if(titleMentions(article,favorite))return true;
 // Les comptes rendus de compétition précisent souvent les joueurs dans le chapeau.
 return article.sport==='Tennis de table'&&favorite.sport==='Tennis de table'
  &&titleMentions({title:article.excerpt,sport:article.sport},favorite);
}
export function findFavorite(article,favorites=[]){
 const preferred=favorites.find(f=>f.name===article.favorite);
 if(preferred&&matchesFavorite(article,preferred))return preferred;
 return favorites.find(f=>matchesFavorite(article,f))||null;
}
function videoCandidates(value){
 const url=String(value||'');
 if(!/^https:\/\/video\.twimg\.com\/[\w/.-]+\.mp4(?:\?[^\s]*)?$/.test(url))return [];
 const candidates=[url];
 try{
  const fallback=new URL(url);fallback.searchParams.delete('tag');
  if(fallback.href!==url)candidates.push(fallback.href);
 }catch{}
 return [...new Set(candidates)];
}
const HTML_ENTITIES={"AElig":"Æ","Aacute":"Á","Acirc":"Â","Agrave":"À","Alpha":"Α","Aring":"Å","Atilde":"Ã","Auml":"Ä","Beta":"Β","Ccedil":"Ç","Chi":"Χ","Dagger":"‡","Delta":"Δ","ETH":"Ð","Eacute":"É","Ecirc":"Ê","Egrave":"È","Epsilon":"Ε","Eta":"Η","Euml":"Ë","Gamma":"Γ","Iacute":"Í","Icirc":"Î","Igrave":"Ì","Iota":"Ι","Iuml":"Ï","Kappa":"Κ","Lambda":"Λ","Mu":"Μ","Ntilde":"Ñ","Nu":"Ν","OElig":"Œ","Oacute":"Ó","Ocirc":"Ô","Ograve":"Ò","Omega":"Ω","Omicron":"Ο","Oslash":"Ø","Otilde":"Õ","Ouml":"Ö","Phi":"Φ","Pi":"Π","Prime":"″","Psi":"Ψ","Rho":"Ρ","Scaron":"Š","Sigma":"Σ","THORN":"Þ","Tau":"Τ","Theta":"Θ","Uacute":"Ú","Ucirc":"Û","Ugrave":"Ù","Upsilon":"Υ","Uuml":"Ü","Xi":"Ξ","Yacute":"Ý","Yuml":"Ÿ","Zeta":"Ζ","aacute":"á","acirc":"â","acute":"´","aelig":"æ","agrave":"à","alefsym":"ℵ","alpha":"α","amp":"&","and":"∧","ang":"∠","aring":"å","asymp":"≈","atilde":"ã","auml":"ä","bdquo":"„","beta":"β","brvbar":"¦","bull":"•","cap":"∩","ccedil":"ç","cedil":"¸","cent":"¢","chi":"χ","circ":"ˆ","clubs":"♣","cong":"≅","copy":"©","crarr":"↵","cup":"∪","curren":"¤","dArr":"⇓","dagger":"†","darr":"↓","deg":"°","delta":"δ","diams":"♦","divide":"÷","eacute":"é","ecirc":"ê","egrave":"è","empty":"∅","emsp":" ","ensp":" ","epsilon":"ε","equiv":"≡","eta":"η","eth":"ð","euml":"ë","euro":"€","exist":"∃","fnof":"ƒ","forall":"∀","frac12":"½","frac14":"¼","frac34":"¾","frasl":"⁄","gamma":"γ","ge":"≥","gt":">","hArr":"⇔","harr":"↔","hearts":"♥","hellip":"…","iacute":"í","icirc":"î","iexcl":"¡","igrave":"ì","image":"ℑ","infin":"∞","int":"∫","iota":"ι","iquest":"¿","isin":"∈","iuml":"ï","kappa":"κ","lArr":"⇐","lambda":"λ","lang":"〈","laquo":"«","larr":"←","lceil":"⌈","ldquo":"“","le":"≤","lfloor":"⌊","lowast":"∗","loz":"◊","lrm":"‎","lsaquo":"‹","lsquo":"‘","lt":"<","macr":"¯","mdash":"—","micro":"µ","middot":"·","minus":"−","mu":"μ","nabla":"∇","nbsp":" ","ndash":"–","ne":"≠","ni":"∋","not":"¬","notin":"∉","nsub":"⊄","ntilde":"ñ","nu":"ν","oacute":"ó","ocirc":"ô","oelig":"œ","ograve":"ò","oline":"‾","omega":"ω","omicron":"ο","oplus":"⊕","or":"∨","ordf":"ª","ordm":"º","oslash":"ø","otilde":"õ","otimes":"⊗","ouml":"ö","para":"¶","part":"∂","permil":"‰","perp":"⊥","phi":"φ","pi":"π","piv":"ϖ","plusmn":"±","pound":"£","prime":"′","prod":"∏","prop":"∝","psi":"ψ","quot":"\"","rArr":"⇒","radic":"√","rang":"〉","raquo":"»","rarr":"→","rceil":"⌉","rdquo":"”","real":"ℜ","reg":"®","rfloor":"⌋","rho":"ρ","rlm":"‏","rsaquo":"›","rsquo":"’","sbquo":"‚","scaron":"š","sdot":"⋅","sect":"§","shy":"­","sigma":"σ","sigmaf":"ς","sim":"∼","spades":"♠","sub":"⊂","sube":"⊆","sum":"∑","sup":"⊃","sup1":"¹","sup2":"²","sup3":"³","supe":"⊇","szlig":"ß","tau":"τ","there4":"∴","theta":"θ","thetasym":"ϑ","thinsp":" ","thorn":"þ","tilde":"˜","times":"×","trade":"™","uArr":"⇑","uacute":"ú","uarr":"↑","ucirc":"û","ugrave":"ù","uml":"¨","upsih":"ϒ","upsilon":"υ","uuml":"ü","weierp":"℘","xi":"ξ","yacute":"ý","yen":"¥","yuml":"ÿ","zeta":"ζ","zwj":"‍","zwnj":"‌","apos":"'"};
// Certains flux (Tennis Actu « social ») suppriment le « & » des entités :
// « apporteacute; » doit redevenir « apporté », « agrave; » « à ».
const BARE_ENTITY=/(?<!&)([aeiouycnAEIOUYCN])(acute|grave|circ|uml|cedil|tilde);|(?<!&)(oe|OE|ae|AE)lig;|(?<!&)(nbsp|rsquo|lsquo|rdquo|ldquo|laquo|raquo|hellip|ndash|mdash|deg|euro|quot|apos);|(?<!&)#(\d{2,5});/g;
function repairBareEntities(text){
 return text.replace(BARE_ENTITY,(all,letter,accent,lig,named,code)=>{
  if(letter)return HTML_ENTITIES[letter+accent]??all;
  if(lig)return HTML_ENTITIES[lig+'lig']??all;
  if(named)return HTML_ENTITIES[named]??all;
  return String.fromCodePoint(+code);
 });
}
// Décodage répété : certains flux encodent deux fois (&amp;eacute; → &eacute; → é).
const unicodeChar=(value,original)=>Number.isInteger(value)&&value>0&&value<=0x10ffff&&!(value>=0xd800&&value<=0xdfff)?String.fromCodePoint(value):original;
export function decodeEntities(value){
 let text=String(value||'');
 for(let pass=0;pass<3;pass++){
  const next=text.replace(/&#(\d+);/g,(all,n)=>unicodeChar(+n,all))
   .replace(/&#x([0-9a-f]+);/gi,(all,n)=>unicodeChar(parseInt(n,16),all))
   .replace(/&([a-zA-Z][a-zA-Z0-9]{1,8});/g,(all,name)=>HTML_ENTITIES[name]??all);
  if(next===text)break;
  text=next;
 }
 return repairBareEntities(text);
}
// HTML d'article (WordPress…) → blocs : paragraphes, citations intégrées
// (tweets, Instagram) et images. Rien n'est jeté sauf scripts et décor.
const NOISE_LINE=/^(?:partager|share|tweet|tweeter|imprimer|print|publicit[ée]|advertisement|lire aussi|à lire aussi|a lire aussi|voir aussi|crédit photo.*|©.*|pic\.twitter\.com\/\w+)$/i;
const NOISE_IMAGE=/gravatar\.com|s\.w\.org\/images\/core\/emoji|\/emoji\/|[\/_-]pixel|spacer|blank\.gif|[\/_-]logo|[\/_-]avatar|[\/_-]icons?[\/_.-]|favicon/i;
export function htmlToBlocks(html,base=''){
 const resolve=src=>{try{const u=new URL(decodeEntities(src),base||undefined);return u.protocol==='https:'?u.href:''}catch{return ''}};
 const marked=stripWidgets(html)
  .replace(/<(script|style|noscript|svg|form|button|nav|aside)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<blockquote[^>]*class=["'][^"']*twitter-tweet[^"']*["'][^>]*>([\s\S]*?)<\/blockquote>/gi,(all,inner)=>{
   const id=(inner.match(/(?:twitter|x)\.com\/\w+\/status(?:es)?\/(\d{10,20})/i)||[])[1];
   return '\n[[TWEETSTART]]\n'+inner+'\n[[TWEETEND '+(id||'0')+']]\n';
  })
  .replace(/<img\b[^>]*>/gi,tag=>{
   if(/wp-smiley|emoji|s\.w\.org\/images\/core\/emoji/i.test(tag))return (tag.match(/\balt=["']([^"']*)["']/i)||[])[1]||'';
   const src=(tag.match(/\b(?:data-lazy-src|data-src|data-orig-file|src)=["']([^"']+)["']/i)||[])[1]||'';
   const url=resolve(src);
   const width=+((tag.match(/\bwidth=["']?(\d+)/i)||[])[1]||0);
   return url&&!NOISE_IMAGE.test(url)&&!(width&&width<80)?'\n[[IMG '+url+']]\n':' ';
  })
  .replace(/<\/?(?:a|span|strong|em|b|i|u|mark|small|sup|sub|abbr|time|cite)\b[^>]*>/gi,'')
  .replace(/<(?:br|\/p|\/h[1-6]|\/li|\/blockquote|\/div|\/figure|\/figcaption|\/section|\/tr)\b[^>]*>/gi,'\n')
  .replace(/<[^>]+>/g,' ');
 const blocks=[],seen=new Set();let inTweet=false,tweetLines=[];
 for(const raw of decodeEntities(marked).replace(/\r/g,'').split(/\n+/)){
  const line=raw.replace(/\s+/g,' ').replace(/ +([,.)])/g,'$1').replace(/([(“"]) +/g,'$1').trim();
  if(!line)continue;
  if(line==='[[TWEETSTART]]'){inTweet=true;tweetLines=[];continue;}
  const tweetEnd=line.match(/^\[\[TWEETEND (\d+)\]\]$/);
  if(tweetEnd){
   inTweet=false;
   const id=tweetEnd[1]==='0'?'':tweetEnd[1];
   if(id&&seen.has('t'+id))continue;
   if(id)seen.add('t'+id);
   const sign=(tweetLines[tweetLines.length-1]||'').match(/^[—–-]\s*(.+?)\s*\((@\w{1,20})\)\s*(.*)$/);
   if(sign)tweetLines.pop();
   if(tweetLines.length||id)blocks.push({type:'tweet',id,lines:tweetLines.slice(0,12),author:sign?sign[1]:'',handle:sign?sign[2]:'',date:sign?sign[3]:''});
   continue;
  }
  if(inTweet){
   const text=line.replace(/https?:\/\/t\.co\/\w+/g,'').replace(/pic\.twitter\.com\/\w+/g,'').replace(/\s+/g,' ').trim();
   if(text.length>1)tweetLines.push(text.slice(0,1500));
   continue;
  }
  const img=line.match(/^\[\[IMG (\S+)\]\]$/);
  if(img){if(!seen.has(img[1])&&blocks.filter(b=>b.type==='img').length<12){seen.add(img[1]);blocks.push({type:'img',src:img[1]});}continue;}
  if(/^(?:[àa] lire aussi|lire aussi|voir aussi|sur le même sujet)\s*[:：]\s*\S/i.test(line))continue;
  if(/^(?:[àa] lire aussi|lire aussi|sur le même sujet)\s*(?:\.\.\.|…|:)?\s*$/i.test(line))break;
  if(line.length<2||NOISE_LINE.test(line))continue;
  blocks.push({type:'p',text:line.slice(0,3000)});
 }
 return cleanBlocks(blocks.slice(0,200));
}
export function htmlToText(html){
 return htmlToBlocks(html).flatMap(b=>b.type==='p'?[b.text]:b.type==='tweet'?(b.lines||[]):[]).join('\n').slice(0,20000);
}
function mediaBlock(b,esc){
 return b.type==='img'&&/^https:\/\//.test(String(b.src||''))
  ?'<figure class="news-body-figure"><img class="news-body-image" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(b.src)+'" alt="" /></figure>'
  :b.type==='video'&&isVideoUrl(b.src)
  ?'<figure class="news-body-figure"><video class="news-body-video" controls playsinline preload="metadata" referrerpolicy="no-referrer"'+(/^https:\/\//.test(String(b.poster||''))?' data-poster="'+esc(b.poster)+'"':'')+' src="'+esc(b.src)+'"></video></figure>'
  :'';
}
// Tweet intégré : carte avec auteur, texte et médias. Les médias viennent du
// relais à l'ouverture de l'article (repère data-tweet-id en attendant).
function tweetCard(b,esc,tweets){
 const id=/^\d{10,20}$/.test(String(b.id||''))?String(b.id):'';
 const known=id&&tweets?.has?.(id)?tweets.get(id):null;
 const lines=(Array.isArray(b.lines)?b.lines:[]).filter(Boolean);
 const media=(known?.media||[]).map(m=>mediaBlock(m,esc)).join('')||
  (id?'<div class="news-tweet-media" data-tweet-id="'+esc(id)+'"></div>':'');
 const author=b.author||known?.name||'';
 const handle=b.handle||known?.handle||'';
 if(!lines.length&&!media)return '';
 return '<figure class="news-tweet">'
  +'<figcaption class="news-tweet-head"><span class="news-tweet-x" aria-hidden="true">𝕏</span>'
  +(author?'<b>'+esc(author)+'</b>':'<b>Publication X</b>')+(handle?'<span>'+esc(handle)+'</span>':'')+'</figcaption>'
  +lines.map(l=>'<p>'+esc(l)+'</p>').join('')+media
  +(id?'<a class="news-tweet-link" href="https://x.com/i/status/'+esc(id)+'" target="_blank" rel="noopener noreferrer">Voir sur X '+externalArrow+'</a>':'')
  +'</figure>';
}
export function renderBlocks(blocks,esc,tweets=null){
 return (Array.isArray(blocks)?blocks:[]).map(b=>b.type==='tweet'?tweetCard(b,esc,tweets)
  :b.type==='p'?'<p'+(b.tweet?' class="news-body-tweet"':'')+'>'+esc(b.text)+'</p>':mediaBlock(b,esc)).join('');
}
const TRAILING_NOISE=/\s*(?:…|\.\.\.|\[…\]|\[\.\.\.\])?\s*(?:lire la suite|read more|voir plus)\.?\s*$/i;
export function safeExcerpt(value){
 const raw=decodeEntities(value);
 const content=raw.includes('<')?stripWidgets(raw).replace(/<\/(?:p|div|li)>/gi,'\n').replace(/<[^>]*>/g,' '):raw;
 const text=content.split(/\r?\n/).map(readerLine).filter(Boolean).join(' ').trim();
 const cut=text.replace(TRAILING_NOISE,'').trim();
 // Extrait tronqué par l'éditeur (« … lire la suite ») : on garde les points de suspension.
 return (cut!==text&&cut&&!/[.!?…»"]$/.test(cut)?cut+'…':cut).slice(0,600);
}
export function readingBlocks(data,title){
 const source=Array.isArray(data.blocks)&&data.blocks.length?data.blocks:
  typeof data.text==='string'?[{type:'p',text:data.text}]:[];
 return cleanBlocks(source,{title,decode:decodeEntities});
}
export function articleParagraphs(text){
 return readingBlocks({text},'').map(b=>b.text);
}
export function renderArticleBody(text,esc){
 return renderBlocks(readingBlocks({text},''),esc);
}
export function renderReader(data,{title='',english=false,esc,tweets,inline=false}){
 const blocks=readingBlocks(data,title);
 const paragraphs=blocks.filter(b=>b.type==='p').map(b=>b.text);
 if(!paragraphs.length&&!blocks.some(b=>b.type==='tweet'))return '';
 const body=renderBlocks(blocks,esc,tweets);
 if(!body)return '';
 const words=paragraphs.join(' ').split(/\s+/).filter(Boolean);
 const lang=languageOf(paragraphs.join(' '))||(english?'en':'fr');
 const time=!inline&&words.length>=100?'<div class="reader-label">'+Math.ceil(words.length/220)+' min de lecture</div>':'';
 return time
  +'<div class="reader-original" lang="'+lang+'">'+body+'</div>'
  +(data.truncated?'<p class="news-reader-note">La suite est disponible chez l’éditeur.</p>':'')
  +(inline?'':'<button type="button" class="link-button reader-close" data-reader-close>Fermer l’article ↑</button>');
}
// Pertinence (hors FFL et Jeu, set et maths) : on garde les comptes rendus
// de matchs joués et les records, on écarte avant-matchs, interviews,
// programmes TV, pronostics et rumeurs de transfert.
const RESULT_WORDS=/\b(s impose|assomme|assommer|topple|topples|toppled|crucifie|salvage|salvages|rescue|rescues|decroche|decrochent|bronze|titre mondial|record du monde|victorieux|victorieuse|victorieuses|sacres|sacrees|recompense|recompenses|recompensee|elu|elue|velo d or|ballon d or|trophee|halt|halts|halted|stun|stuns|stunned|upset|upsets|breeze|breezes|breeze past|cruise|cruises|thrash|thrashes|hammer|hammers|sink|sinks|hat trick|brace|sent off|comeback|rally|rallies|survive|survives|hold off|holds off|overpower|overpowers|dominate|dominates|crush|crushes|tenu en echec|tenue en echec|tenus en echec|accroche|accrochee|accroches|neutralise|neutralisee|partagent les points|concede le nul|freine|stoppe|enchaine|l emporte|bat|battu|battue|bats|victoire|vainqueur|gagne|remporte|remportee?|elimine|eliminee?|elimination|qualifie|qualifiee?|sacre|sacree?|titre|champion|championne|medaille|podium|defaite|s incline|renverse|domine|ecrase|corrige|triomphe|match nul|score|buteur|marque|doublé|double|triple double|double double|points|rebonds|passes decisives|chrono|s offre|prend sa revanche|revanche|dompte|fait tomber|surclasse|vient a bout|terrasse|balaie|balaye|arrache|sombre|chute|tombe|craque|cede|revivez|heroique|exploit|ne font qu une bouchee|deroule|file en|se hisse|couronne|beat|beats|beaten|defeat|defeats|defeated|win|wins|won|victory|rout|routs|edge|edges|tops|outlast|scores|scored|rebounds|assists|advance|advances|eliminated|loses|lost|falls|title|clinch|clinches)\b/;
const RECORD_WORDS=/\b(record|records|historique|histoire|inedit|premier joueur|premiere joueuse|plus jeune|career high|franchise record|first player|youngest|all time|milestone)\b/;
const SCORE_PATTERN=/\b\d{1,3}\s?[-–]\s?\d{1,3}\b/;
const OFF_TOPIC=/\b(affrontera|affronter|affronte ce|se frottera|defiera|avant le match|avant de jouer|programme|horaire|a quelle heure|chaine|diffusion|en direct|pronostic|pronostics|cote|cotes|compo|composition probable|mercato|transfert|rumeur|contrat|prolongation|interview|confie|estime|selon lui|reagit|conference de presse|blessure|blesse|forfait|preview|how to watch|odds|picks|prediction|betting|injury|injured|trade|rumor|contract|what to watch|ce qu il faut savoir|visit|visits|host|hosts|take on|takes on|to face|faces|square off|matchup|slate|fantasy|best player|ranking the|power rankings|grades)\b/;
export function articleRelevance(article){
 const title=normalized(noHashtags(article.title)),body=normalized([article.excerpt,article.description].join(' '));
 const record=RECORD_WORDS.test(title);
 const result=RESULT_WORDS.test(title)||SCORE_PATTERN.test(String(article.title||''));
 // Un sport en tête du titre (« Football: Arsenal l’emporte ») n'est pas une interview.
 const headline=String(article.title||'').replace(/^(?:football|rugby|tennis|handball|basketball|natation|cyclisme|athlétisme)\s*:\s*/i,'');
 const quoted=/^[«"“]|:\s*[«"“]|^\p{Lu}[\p{L}'’.-]+(?: \p{Lu}[\p{L}'’.-]+)?: /u.test(headline.trim());
 const offTopic=OFF_TOPIC.test(title)||quoted||/\?\s*$/.test(String(article.title||'').trim());
 if(record)return 'record';
 if(offTopic)return '';
 return result?'résultat':'';
}
export function relevantFavoriteNews(article,favorites){
 const favorite=findFavorite(article,favorites);
 return favorite&&articleRelevance(article)?favorite:null;
}
// Article de presse correspondant à un résultat : publié entre 6 h avant et
// 3 jours après le match, citant le favori ou l'adversaire dans le titre.
const GENERIC_WORDS=new Set(['match','matchs','coupe','championnat','tennis','france','course','tournoi','finals','final','finale','open','masters','ligue','league','cup','round','groupe','phase','journee','saison','club','team','united','city','real','sporting','olympique','athletic']);
// Mots d'un nom propre comparés par leurs 4 premières lettres (Italy/Italie, Fiji/Fidji…).
const stem=w=>w.slice(0,4);
function mentions(text,words){
 const tokens=new Set(normalized(text).split(/\s+/).filter(w=>w.length>=4).map(stem));
 return words.filter(w=>tokens.has(stem(w))).length;
}
export function matchSummaryArticle(item,news=[],favorites=[]){
 const day=Date.parse(item.date||'');
 if(!Number.isFinite(day))return null;
 const favNames=item.favorites||[item.favorite];
 const favs=favorites.filter(f=>favNames.includes(f.name));
 const favWords=new Set(favs.flatMap(f=>favoriteAliases(f)).flatMap(a=>a.split(' ')).map(stem));
 const opponents=[...new Set(normalized(item.title).split(/\s+/).filter(w=>w.length>=4&&!favWords.has(stem(w))&&!GENERIC_WORDS.has(w)))];
 if(!opponents.length)return null;
 let best=null,bestScore=0;
 for(const n of news){
  const source=newsSourceName(n);
  if(source==='FFL'||source==='Jeu, set et maths')continue;
  const published=Date.parse(n.date||n.published||'');
  if(!Number.isFinite(published)||published<day-6*3600000||published>day+2*86400000)continue;
  if(!favs.some(f=>sportCompatible(n,f)))continue;
  const headline=noHashtags(n.title);
  const favHit=favs.some(f=>titleMentions(n,f)||mentions(headline,favoriteAliases(f).flatMap(a=>a.split(' ')).filter(w=>w.length>=5)));
  const oppTitle=mentions(headline,opponents)||(mentionsOpponent(n.title,opponents)?1:0);
  // Le favori ET l'adversaire doivent figurer dans le TITRE (un extrait peut
  // citer le prochain adversaire) ; un avant-match est écarté.
  if(!favHit||!oppTitle)continue;
  const relevance=articleRelevance(n);
  if(!relevance&&OFF_TOPIC.test(normalized(n.title)))continue;
  const score=oppTitle*3+(relevance?2:0)+(safeExcerpt(n.excerpt||n.description)?1:0)-(isRoundup(n.title)?4:0)-(published-day)/86400000;
  if(score>bestScore){best=n;bestScore=score;}
 }
 if(!best)return null;
 return {title:cleanTitle(best.title),excerpt:safeExcerpt(best.excerpt||best.description),link:best.link,source:newsSourceName(best),image:best.image||''};
}
// Deux articles au plus par rencontre d'un favori. Une « rencontre » est le
// match le plus récent du favori avant la publication (à défaut : le jour).
// Adversaire cité sous son nom français (« AS Rome » pour « AS Roma »).
const OPPONENT_FR={roma:'rome',munchen:'munich',milano:'milan',napoli:'naples',torino:'turin',firenze:'florence',sevilla:'seville',lisboa:'lisbonne',bruxelles:'brussels',london:'londres',wien:'vienne',praha:'prague',koln:'cologne',argentina:'argentine',africa:'afrique',ireland:'irlande',scotland:'ecosse',wales:'galles',england:'angleterre',italy:'italie',spain:'espagne',germany:'allemagne'};
function mentionsOpponent(title,opponents){
 const words=new Set(normalized(noHashtags(title)).split(/\s+/));
 return opponents.some(w=>words.has(w)||words.has(OPPONENT_FR[w])||[...words].some(t=>t.length===w.length&&t.length>=4&&t.slice(0,-1)===w.slice(0,-1)));
}
// Récapitulatif de plusieurs matchs (« Lille s'offre…, le PSG accroché… ») :
// moins pertinent qu'un compte rendu consacré à la rencontre du favori.
function isRoundup(title){
 const t=String(title||'');
 return /(\.\.\.|…)\s*\S/.test(t)||/\b(multiplex|ce qu.il faut retenir|le point sur|tous les r[ée]sultats|la soir[ée]e de)\b/i.test(t);
}
export function limitPerMatch(articles,favorites=[],matches=[],max=2){
 const groups=new Map();
 for(const article of articles){
  const favorite=findFavorite(article,favorites);
  if(!favorite)continue;
  const published=Date.parse(article.date||article.published||'');
  const match=matches.filter(m=>(m.favorites||[]).includes(favorite.name)).map(m=>({m,start:Date.parse(m.date||'')}))
   .filter(x=>Number.isFinite(x.start)&&published>=x.start-6*3600000&&published<=x.start+60*3600000)
   .sort((a,b)=>b.start-a.start)[0];
  // Même rencontre pour deux favoris (Spurs et Wembanyama) : un seul groupe.
  const key=match?'match:'+match.m.date+':'+match.m.title:favorite.name+'|jour:'+new Date(published).toISOString().slice(0,10);
  const opponents=match?normalized(match.m.title).split(/\s+/).filter(w=>w.length>=4&&!favoriteAliases(favorite).some(a=>a.split(' ').includes(w))&&!GENERIC_WORDS.has(w)):[];
  // Le meilleur d'abord : compte rendu citant l'adversaire, record, extrait fourni.
  const relevance=articleRelevance(article);
  const score=(opponents.length&&mentionsOpponent(article.title,opponents)?4:0)+(isRoundup(article.title)?-3:0)+(relevance==='record'?3:relevance?2:0)+(safeExcerpt(article.excerpt||article.description)?1:0)+(article.image?0.5:0);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({article,score,published});
 }
 const kept=new Set();
 for(const list of groups.values())
  list.sort((a,b)=>b.score-a.score||b.published-a.published).slice(0,max).forEach(x=>kept.add(x.article));
 return kept;
}
// Résultat d'une course annoncée (cyclisme, sans source de résultats en
// direct) lu dans le titre d'un article : le coureur suivi, le nom de la
// course et sa place doivent y figurer.
const ORDINALS={premier:1,premiere:1,deuxieme:2,second:2,seconde:2,troisieme:3,quatrieme:4,cinquieme:5,sixieme:6,septieme:7,huitieme:8,neuvieme:9,dixieme:10};
const RACE_GENERIC=new Set(['criterium','tour','course','grand','prix','classic','classique','etape','general','classement','exhibition','asso','aso','france','japon','edition']);
export function rankFromTitle(title,favorite){
 const text=' '+normalized(noHashtags(title))+' ';
 const alias=favoriteAliases(favorite).find(a=>text.includes(' '+a+' '));
 if(!alias)return null;
 const after=text.slice(text.indexOf(' '+alias+' ')+alias.length+1);
 // « Paul Seixas s'impose / remporte / gagne… » : le coureur est le sujet.
 // Médaille d'abord : « remporte l'argent » est une 2e place, pas une victoire.
 const medal=(after.match(/^\s*(?:\S+\s+){0,9}?(?:medaille d |medaille de |decroche l |decroche le |decrochent le |remporte l |remporte le |en |l |le )?(or|argent|bronze)\b/)||[])[1];
 if(medal)return {or:1,argent:2,bronze:3}[medal];
 if(/^\s*(?:\S+\s+){0,5}?(s impose|remporte|remportant|gagne|gagnant|triomphe|s adjuge|est sacre|vainqueur|s envole vers la victoire|signe la victoire|s offre|decroche la victoire)\b/.test(after))return 1;
 if(/\b(victoire|succes|sacre) de (?:\w+ )?$/.test(text.slice(0,text.indexOf(' '+alias+' ')+1)))return 1;
 if(/^\s*(?:\S+\s+){0,4}?(champion|championne) du monde\b/.test(after))return 1;
 const m=after.match(/^\s*(?:\S+\s+){0,4}?(?:termine|prend|se classe|finit|decroche)?\s*(?:la\s+|a la\s+)?(\d{1,2})\s*(?:e|eme|er|ere)\b/)
  ||after.match(/^\s*(?:\S+\s+){0,4}?(?:termine|prend|se classe|finit|decroche)\s+(?:la\s+|a la\s+)?(premier|premiere|deuxieme|second|seconde|troisieme|quatrieme|cinquieme|sixieme|septieme|huitieme|neuvieme|dixieme)\b/);
 if(m)return /^\d+$/.test(m[1])?+m[1]:ORDINALS[m[1]];
 if(/^\s*(?:\S+\s+){0,3}?(deuxieme|second|troisieme)\b/.test(after))return ORDINALS[after.match(/(deuxieme|second|troisieme)/)[1]];
 return null;
}
// Tennis : « Kouamé éliminé au 2e tour à Metz », « battu en quarts »…
const ROUNDS=[[/\b(premier|1er) tour\b/,'1er tour'],[/\b(deuxieme|second|2e) tour\b/,'2e tour'],[/\b(troisieme|3e) tour\b/,'3e tour'],[/\bhuitiemes?\b/,'8es de finale'],[/\bquarts?\b/,'quarts de finale'],[/\bdemi(?: finales?|s)?\b/,'demi-finale'],[/\bfinale\b/,'finale']];
export function tennisExitFromTitle(title,favorite){
 const text=' '+normalized(noHashtags(title))+' ';
 const alias=favoriteAliases(favorite).find(a=>text.includes(' '+a+' '));
 if(!alias)return '';
 const after=text.slice(text.indexOf(' '+alias+' ')+alias.length+1);
 const before=text.slice(0,text.indexOf(' '+alias+' ')+1);
 const lost=/^\s*(?:\S+\s+){0,4}?(s incline|est battu|battu|elimine|est elimine|chute|tombe|sort|est sorti|sorti|perd|prend la porte|quitte)\b/.test(after)
  ||/\b(elimine|bat|domine|sort|ecarte|surprend|renverse|dompte|corrige|s impose face a|s impose contre|l emporte face a|l emporte contre|remporte la coupe davis face a|conserve son titre face a)\s+(?:l |la |le |les )?$/.test(before);
 if(!lost)return '';
 const round=ROUNDS.find(([re])=>re.test(text));
 if(round?.[1]==='finale')return 'Finaliste';
 return 'Éliminé'+(round?(round[1]==='demi-finale'||/finale/.test(round[1])?' en ':' au ')+round[1]:'');
}
export function competitionResultFromNews(item,news=[],favorites=[]){
 const base=favorites.find(f=>f.name===item.favorite)||{name:item.favorite,apiName:item.favorite};
 // Compétition par équipes (Coupe Davis…) : le titre cite le pays, pas le joueur.
 const team=item.origin?.teamName||item.teamName||'';
 const favorite=team?{name:team,apiName:team}:base;
 const start=Date.parse(item.date),end=Date.parse(item.endDate||item.date);
 if(!Number.isFinite(start))return null;
 const tennis=/tennis/i.test(String(item.origin?.type||item.type||''))&&!/table/i.test(String(item.origin?.sport||''));
 const raceName=String(item.title||'').split(/\s+[—–-]\s+/).slice(1).join(' ')||String(item.competition||'');
 const raceWords=[...new Set(normalized(raceName).split(/\s+/).filter(w=>w.length>=4&&!RACE_GENERIC.has(w)&&!favoriteAliases(favorite).some(a=>a.split(' ').includes(w))))];
 if(!raceWords.length)return null;
 const distance=(raceName.match(/\b(\d{2,4})\s?m\b/)||[])[1]||'';
 let best=null;
 for(const article of news){
  const published=Date.parse(article.date||article.published||'');
  if(!Number.isFinite(published)||published<start-12*3600000||published>(Number.isFinite(end)?end:start)+3*86400000)continue;
  if(!mentions(noHashtags(article.title),raceWords))continue;
  // Épreuve de natation / athlétisme : la distance doit aussi correspondre
  // (« 200 m 4 nages » n'est pas « 400 m 4 nages »).
  if(distance&&!new RegExp('(?<!\\d)'+distance+'\\s?m\\b').test(noHashtags(article.title)))continue;
  // En tennis, « s'incline au deuxième tour » n'est pas une 2e place.
  const exit=tennis?tennisExitFromTitle(article.title,favorite):'';
  const rankRaw=exit?null:rankFromTitle(article.title,favorite);
  const rank=tennis&&rankRaw&&rankRaw!==1?null:rankRaw;
  if(!rank&&!exit)continue;
  if(!best||published<best.published)best={rank:rank||null,exit,published,article};
 }
 if(!best)return null;
 const a=best.article;
 const swimming=/swim|natation/i.test(String(item.origin?.type||item.type||'')+' '+String(item.origin?.sport||''));
 const label=best.exit||(tennis&&best.rank===1?'Titre':swimming&&best.rank<=3?['🥇 Or','🥈 Argent','🥉 Bronze'][best.rank-1]:best.rank===1?'1er':best.rank+'e');
 return {rank:best.rank,label,article:{title:cleanTitle(a.title),excerpt:safeExcerpt(a.excerpt||a.description),link:a.link,source:newsSourceName(a),image:a.image||''}};
}
// Sélection locale, avant la limite des 100 cartes. Aucun profil n'est transmis.
export function pressForFavorites(press,favorites,discover=true,now=new Date()){
 const sports=new Set(favorites.map(f=>f.sport));
 const linked=[],extra=new Map(),covered=new Set();
 const week=press.filter(n=>{
  const age=now-Date.parse(n?.date);
  return age>=-600000&&age<=7*DAY&&n.title&&n.source&&/^https:\/\//.test(n.link);
 }).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 for(const item of week){
  const sport=item.sport||(item.language==='fr'?sportInfo(item.title,item.excerpt).name:'');
  const n={...item,sport,bulletin:item.source!=='Rugbyrama'};
  const favorite=findFavorite(n,favorites);
  const result=articleRelevance(n);
  if(favorite){
   linked.push(n);
   if(result||favorite.level==='articles')covered.add(n.source);
  }
  if(!discover||covered.has(n.source)||!n.excerpt)continue;
  // D'abord le favori, à défaut une rencontre ou un record du sport suivi.
  const ping=n.sport==='Tennis de table'&&/\b(wtt|ittf|ettu|champions league|pro a|championnat|lebrun|coton|montpellier)\b/i.test(n.title);
  const club=n.sport==='Tennis de table'&&favorites.some(f=>
   (['Félix Lebrun','Alexis Lebrun'].includes(f.name)&&/\bnimes montpellier\b/.test(normalized(n.title)))||
   (f.name==='Flavien Coton'&&/\bbruille\b/.test(normalized(n.title))));
  const score=favorite?4:club?3:sports.has(n.sport)?(result?2:ping?1:0):0;
  if(score>(extra.get(n.source)?.score||0))extra.set(n.source,{n,score});
 }
 for(const [source,{n,score}] of extra){
  if(covered.has(source))continue;
  n.discovery=true;
  if(score<4)linked.push(n);
 }
 return linked;
}

export function renderNewsView({news=[],expanded=true,library=null,shield=null,discover=true,loading=false,hasWorker=false,photos={},esc,safeUrl,now=new Date(),sourceFilter='Tous',selectedSources=[],sportFilter='Tous',favoriteFilter='',settingsOnly=false,unreadOnly=false,favorites=[],showAllRelated=false,readKeys=new Set(),readView='unread',keepVisible=new Set(),tweets=null,matches=[]}={}){
 const focus=favorites.find(f=>f.name===favoriteFilter);
 // Cibler les mentions avant le tri et la limite de 100 articles.
 if(focus)favorites=[focus];
 const recentAll=recentArticles(news,now,Infinity).filter(n=>!focus||matchesFavorite(n,focus)).map(({related,...n})=>n);
 const always=n=>['FFL','Jeu, set et maths'].includes(newsSourceName(n));
 const linked=focus?[]:recentAll.filter(n=>!always(n)&&findFavorite(n,favorites));
 const subjects=storyGroups(linked.filter(n=>relevantFavoriteNews(n,favorites)),favorites,matches);
 const selected=limitPerMatch(subjects.map(group=>group[0]),favorites,matches,2);
 const relevant=new Set(subjects.filter(group=>selected.has(group[0])).flat());
 const free=linked.filter(n=>favorites.some(f=>f.level==='articles'&&matchesFavorite(n,f)));
 const hidden=focus?0:linked.filter(n=>!relevant.has(n)&&!free.includes(n)&&!n.discovery).length;
 const eligible=focus?recentAll:recentAll.filter(n=>always(n)||n.discovery||relevant.has(n)||free.includes(n)||(showAllRelated&&linked.includes(n)));
 // Valider chaque source avant les compteurs, le regroupement et le masquage.
 const visible=recentArticles(eligible,now).flatMap(n=>{
  if(n.source==='Jeu, set et maths'&&/^https:\/\/x\.com\/JeuSetMaths\/status\/\d{16,20}$/.test(n.link||''))return String(n.text||'').trim()?[n]:[];
  const blocks=readingBlocks(n,cleanTitle(n.title));
  if(blocks.some(b=>b.type==='p'||b.type==='tweet'&&b.lines?.length))return [{...n,blocks}];
  const body=library?.get(n);
  return body?[{...n,...body}]:[];
 });
 // Un article ouvert reste visible dans « À lire » jusqu'au prochain passage
 // dans l'onglet, pour ne pas disparaître pendant la lecture.
 const isRead=n=>readKeys.has(articleKey(n))&&!keepVisible.has(articleKey(n));
 const unreadList=visible.filter(n=>!isRead(n)),readList=visible.filter(isRead);
 const chosen=selectedSources;
 const accepts=n=>!chosen.length||chosen.includes(newsSourceName(n));
 const unread=unreadList.filter(accepts),read=readList.filter(accepts);
 if(unreadOnly)return unread.map(articleKey);
 if(settingsOnly){
  const counts=new Map();
  for(const n of visible)counts.set(newsSourceName(n),(counts.get(newsSourceName(n))||0)+1);
  const names=[...new Set([...counts.keys(),...chosen])].sort((a,b)=>a.localeCompare(b,'fr'));
  const sourceButton=name=>'<button type="button" class="news-source-chip '+(chosen.includes(name)?'active':'')+'" data-news-source="'+esc(name)+'" aria-pressed="'+chosen.includes(name)+'">'+sourceIcon(name,esc,'small')+esc(name)+' <span>'+(counts.get(name)||0)+'</span></button>';
  return '<details class="feed-controls" id="feedControls"><summary>Articles et sources</summary><div class="setting-body">'
   +'<p>Tri chronologique sur sept jours. Les articles en anglais sont traduits automatiquement sur cet appareil. Au premier usage, le téléchargement du modèle peut prendre quelques minutes.</p>'
   +'<label class="setting-toggle"><input type="checkbox" id="newsExpanded" '+(expanded?'checked':'')+'>Déplier les articles dans le fil</label>'
   +'<p>Décoche cette option pour ouvrir les articles en plein écran. Glisse vers la gauche pour marquer un article comme lu et retrouver le fil.</p>'
   +'<h3>Médias suivis</h3><div class="news-source-filters" role="group" aria-label="Sélectionner les sources"><button type="button" class="news-source-chip" aria-pressed="'+!chosen.length+'" id="newsSourcesAll">Toutes les sources</button>'+names.map(sourceButton).join('')+'</div>'
   +'<p>Le fil inclut FFL, Jeu, set et maths et les résultats ou records de tes favoris, avec deux sujets par rencontre au maximum pour les autres médias. Déplie les sources d’un sujet pour lire les autres points de vue.</p>'
   +(hidden?'<p>'+hidden+' article'+(hidden>1?'s':'')+' sur tes favoris '+(showAllRelated?'affiché':'écarté')+(hidden>1?'s':'')+' en plus de cette sélection.</p>':'')
   +'<label class="setting-toggle"><input type="checkbox" id="newsDiscover" '+(discover?'checked':'')+'>Découvrir un titre par nouveau média dans mes sports</label>'
   +'<label class="setting-toggle"><input type="checkbox" id="newsShowAll" '+(showAllRelated?'checked':'')+'>Inclure tous les articles sur mes favoris</label>'
   +'<button type="button" class="button ghost" id="newsMarkAll" '+(unread.length?'':'disabled')+'>Tout marquer comme lu ('+unread.length+')</button>'
   +'<button id="jsmRefresh" class="button ghost" type="button">Actualiser Jeu, set et maths</button>'
   +'</div></details>';
 }
 const ordered=newsLastWeek(readView==='read'?read:unread,now,favorites,matches);
 const head='<section class="news-feed" aria-label="Articles des sept derniers jours">'
   +'<div class="news-read-tabs" role="group" aria-label="Historique de lecture">'
   +'<button type="button" data-news-view="unread" aria-pressed="'+(readView!=='read')+'">À lire <span>'+unread.length+'</span></button>'
   +'<button type="button" data-news-view="read" aria-pressed="'+(readView==='read')+'">Lus <span>'+read.length+'</span></button></div>'
   +(focus?'<div class="news-focus"><strong>'+esc(focus.name)+'</strong><button class="link-button" type="button" data-all-news>Tout le fil</button></div>':'')
   +'<div class="stories'+(expanded?' expanded-stories':'')+'">';
 const cardHtml=(n,key,read)=>{
  const link=safeUrl(n.link);
  if(link==='#')return '';
  const action=read?'Remettre dans À lire':'Marquer comme lu';
  const mark='<button type="button" class="news-mark" data-mark-read="'+esc(key)+'" aria-label="'+action+'" title="'+action+'">'+(read?'↩':'✓')+'</button>';
  const published=new Date(n.date||n.published).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const linkedFavorite=findFavorite(n,favorites);
  const sport=sportFor(n.sport,linkedFavorite?.sport,n.favorite,n.title?.split('|')[0],n.title,n.excerpt);
  const badge=sportBadge(sport.name);
  const post=n.source==='Jeu, set et maths'&&/^https:\/\/x\.com\/JeuSetMaths\/status\/\d{16,20}$/.test(n.link||'');
  let postMedia='';
  const firstBodyImage=(Array.isArray(n.blocks)?n.blocks:[]).find(b=>b.type==='img')?.src;
  const editorial=sourceImage(n.image)||sourceImage(firstBodyImage);
  const image=editorial||sourceImage(photos?.[linkedFavorite?.name||n.favorite]?.src);
  const logo=image&&!editorial&&linkedFavorite?.type==='équipe';
  const sportClass='sport-'+normalized(sport.name).replace(/\s+/g,'-');
  const picture='<span class="article-visual '+sportClass+(logo?' club-crest':'')+(image?'':' article-visual-empty')+'">'
   +(image?'<img class="article-thumb-image" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(image)+'" alt="" />':'')
   +'</span>';
  if(post){
   const fullText=String(n.text||'').trim();
   const images=(Array.isArray(n.images)&&n.images.length?n.images:n.image?[n.image]:[])
    .filter(x=>/^https:\/\/pbs\.twimg\.com\/media\//.test(String(x||''))).slice(0,4);
   const videoUrls=videoCandidates(n.video);
   const gallery=images.length?'<div class="jsm-native-gallery '+(images.length>1?'multi':'single')+'">'
    +images.map((url,i)=>'<figure class="jsm-native-figure">'
      +'<img class="jsm-native-image" loading="lazy" decoding="async" src="'+esc(sourceImage(url))+'" alt="Visuel '+(i+1)+' du post de Jeu, set et maths" />'
      +'<figcaption class="jsm-native-image-error" hidden>Image indisponible.</figcaption>'
      +'</figure>').join('')+'</div>':'';
   const media=videoUrls.length?'<video class="jsm-native-video" controls playsinline webkit-playsinline preload="metadata" referrerpolicy="no-referrer" aria-label="Vidéo du post de Jeu, set et maths">'
    +videoUrls.map(url=>'<source src="'+esc(url)+'" type="video/mp4" />').join('')
    +'<p>Ton navigateur ne peut pas lire cette vidéo. <a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Ouvrir la publication originale ↗</a></p></video>'
    +'<p class="jsm-video-hint">Si le lecteur reste bloqué, <a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">ouvrir la publication originale ↗</a>.</p>':'';
   postMedia=gallery+media;
   if(expanded)return '<article class="news-card jsm-native-card">'
    +'<div class="news-card-top">'+badge+'<time class="news-date">'+esc(published)+'</time></div>'
    +'<header class="jsm-native-header"><div>'+sourceIcon('Jeu, set et maths',esc,'large')
    +'<span class="jsm-native-author"><b>Jeu, set et maths</b><small>@JeuSetMaths</small></span></div>'
    +'</header>'
    +'<p class="jsm-native-text"'+(languageOf(fullText)==='en'?' lang="en" data-auto':'')+'>'+esc(fullText)+'</p>'
    +gallery+media
    +'<footer class="jsm-native-footer"><span>Jeu, set et maths</span>'
    +'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer" aria-label="Source originale sur X">Source originale ↗</a></footer>'
    +mark+'</article>';
  }
  const favorite=always(n)?null:linkedFavorite;
  const title=cleanTitle(n.title),english=articleLanguage(n)==='en';
  const [prefix,...rest]=title.split('|');
  const headline=rest.length&&normalized(prefix)===normalized(sport.name)?rest.join('|').trim()||title:title;
  const rawExcerpt=safeExcerpt(n.excerpt||n.description);
  const excerpt=normalized(rawExcerpt)===normalized(title)?'':rawExcerpt;
  const translateExcerpt=excerpt&&(languageOf(excerpt)||(english?'en':'fr'))==='en';
  const heading='<div class="news-card-top">'+badge+'<time class="news-date">'+esc(published)+'</time></div>'
   +'<h3'+(english?' lang="en" data-auto':'')+'>'+esc(headline)+'</h3>';
  const byline='<span class="news-source">'+sourceIcon(newsSourceName(n),esc)+esc(newsSourceName(n))+'</span>'
   +(favorite?'<span class="news-favorite">'+esc(favorite.name)+'</span>':'');
  if(expanded){
   const cover=editorial&&!n.blocks.some(b=>b.type==='img'&&b.src===editorial)
    ?'<img class="reader-cover" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(editorial)+'" alt="">':'';
   return '<article class="news-card inline-story reading"><div class="news-text">'+heading
    +'<div class="news-meta">'+byline+'</div></div>'+cover
    +'<div class="inline-copy">'+renderReader(n,{title,english,esc,tweets,inline:true})+'</div>'
    +'<footer><a class="news-tap" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Source '+externalArrow+'</a>'+mark+'</footer></article>';
  }
  const local=post?'<p class="jsm-native-text"'+(languageOf(n.text)==='en'?' lang="en" data-auto':'')+'>'+esc(n.text)+'</p>'+postMedia
    +'<button type="button" class="link-button reader-close" data-reader-close>Fermer l’article ↑</button>'
   :renderReader(n,{title,english,esc,tweets});
  return '<article class="news-card news-link-card'+(favorite?' has-favorite':'')+'">'
    +picture+'<div class="news-text">'+heading
    +(excerpt?'<p class="news-excerpt"'+(translateExcerpt?' lang="en" data-auto':'')+'>'+esc(excerpt)+'</p>':'')
    +'<div class="news-meta">'+byline
    +'<button type="button" class="news-read-inline" aria-label="Lire dans L’Épique" aria-haspopup="dialog" data-read-article="'+esc(link)+'">Lire <span aria-hidden="true">→</span></button>'+mark+'</div>'
    +'<div class="news-fulltext" data-article-content="'+esc(link)+'" hidden>'+local+'</div></div></article>';
 };
 const renderStory=(n,lead)=>{
  const key=articleKey(n),read=readView==='read';
  const card=cardHtml(n,key,read);
  if(!card)return '';
  return '<div class="news-swipe" data-article-key="'+esc(key)+'"'+(lead?' data-lead':'')+'>'
   +'<div class="news-swipe-action" aria-hidden="true">'+(read?'↩ À lire':'✓ Lu')+'</div>'
   +card
   +'</div>';
 };
 const storyCard=(n,lead=false)=>{
  if(!shield)return renderStory(n,lead);
  const favorite=findFavorite(n,favorites);
  const sport=sportFor(n.sport,favorite?.sport,n.title).name;
  const time=new Date(n.date||n.published).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  return shield.cover('article:'+articleKey(n),favorite?.name||sport,newsSourceName(n)+' · '+time,'Révéler',()=>renderStory(n,lead));
 };
 const cards=ordered.map((n,index)=>{
  const lead=storyCard(n,index===0);
  if(!n.related.length)return lead;
  const names=n.related.map(newsSourceName);
  const id=shield?shield.id('article:'+articleKey(n)):articleKey(n);
  return '<div class="story-group">'+lead+'<details class="story-more" data-story="'+esc(id)+'"><summary><strong>'+ (names.length+1)+' sources</strong>'
   +'<span>Aussi dans '+esc(names.join(', '))+'</span></summary>'
   +n.related.map(item=>storyCard(item)).join('')+'</details></div>';
 }).join('');
 return head+(cards||(loading||library?.pending?'<div class="feed-loading" role="status">Chargement des articles…</div>'
   :readView==='read'?'<div class="agenda-empty"><h3>Aucun article lu</h3><p>Tu retrouveras ici tes lectures des sept derniers jours.</p></div>'
   :read.length?'<div class="agenda-empty"><h3>Tout est lu</h3><p>Retrouve tes articles dans « Lus ».</p></div>'
   :'<div class="agenda-empty"><h3>'+(focus?'Aucun titre trouvé pour ce favori':'Aucun article cette semaine')+'</h3><p>'+(chosen.length?'Tu peux changer les sources dans Paramètres.':'Les articles des sept derniers jours apparaîtront ici.')+'</p></div>'))
  +'</div></section>';
}
// Sources complémentaires directes : annonces ESPN avec description officielle.
// Ce repli fonctionne même si le Cloudflare Worker n'a pas encore reçu
// le champ 'description'. Il n'affiche que les articles citant des favoris.
const SPORTS_NEWS=[
 'soccer/esp.1','soccer/fra.1','soccer/uefa.champions',
 'basketball/nba','tennis/atp','tennis/wta'
];
export async function fetchSportsNews(favorites,now=new Date(),workerUrl='',failures=new Set()){
 const leagueSport=path=>path.startsWith('soccer/')?'Football':path.startsWith('basketball/')?'Basketball':path.startsWith('tennis/')?'Tennis':'';
 const paths=new Set(SPORTS_NEWS.filter(path=>favorites.some(f=>f.sport===leagueSport(path))));
 for(const f of favorites)for(const league of f.espn?.leagues||[]){
  if(/^soccer\/(eng|ger|ita)\.1$/.test(league))paths.add(league);
 }
 const fromRelay=workerUrl? (async()=>{
  try{
   const response=await fetch(new URL('/api/sports-news',workerUrl),{signal:AbortSignal.timeout(25000),cache:'no-store'});
   if(!response.ok)throw Error('Flux RSS '+response.status);
   const body=await response.json();
   return (body.articles||[]).map(article=>{
    const cleaned={...article,title:decodeEntities(article.title),excerpt:safeExcerpt(article.excerpt),source:article.source||'Média sportif'};
    if(cleaned.source==='FFL')return {...cleaned,favorite:'FFL'};
    const favorite=favorites.find(f=>matchesFavorite(cleaned,f));
    return {...cleaned,...(favorite?{favorite:favorite.name}:{})};
   });
  }catch{failures.add('RSS');return [];}
 })():[];
 const settled=await Promise.allSettled([...paths].map(async path=>{
  const url='https://site.api.espn.com/apis/site/v2/sports/'+path+'/news?limit=30';
  const r=await fetch(url,{signal:AbortSignal.timeout(9000),cache:'no-store'});
  if(!r.ok)throw Error('ESPN news '+r.status);
  const body=await r.json();
  return (body.articles||[]).map(a=>{
   const link=a.links?.web?.href||a.links?.mobile?.href||'';
   const title=a.headline||a.title||'';
   const description=safeExcerpt(a.description||a.story||'');
   const date=a.published||a.lastModified||'';
   const sport=leagueSport(path);
   const fav=findFavorite({title,sport},favorites);
   if(!fav||!/^https?:\/\//.test(link))return null;
   const image=(a.images||a.image||[]);
   const editorial=Array.isArray(image)?image.find(v=>v?.url||v?.href):image;
   return {title,link,date,source:'ESPN',language:'en',favorite:fav.name,sport:sport||fav.sport,excerpt:description,image:sourceImage(editorial?.url||editorial?.href||editorial)};
  }).filter(Boolean);
 }));

 if(settled.some(r=>r.status==='rejected'))failures.add('ESPN');
 const curated=await fromRelay;
 return recentArticles([...settled.flatMap(x=>x.status==='fulfilled'?x.value:[]),...curated],now);
}
