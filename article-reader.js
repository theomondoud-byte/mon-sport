// Nettoyage commun aux flux, aux réponses du relais et aux copies hors ligne.
// On ne monte jamais de HTML d'éditeur dans le document de l'application.
const plain=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'')
 .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const widget=/\b(?:ad|ads|adslot|adsense|advert|advertising|advertisement|publicite|pub|outbrain|taboola|sponsorlinks|newsletter|newsletterform|sociallinks|sharing|sharedaddy|share|sharebuttons|social share|partage|partager|comments?|commentaires?|disqus|cookie|cookies|consent|breadcrumb|breadcrumbs|related|relatedposts|similar posts|read also|lire aussi|recommendations?|recommandations?|most read|sidebar|menu|navigation|footer|pagination|post navigation|wp block latest posts|author box|byline|login|subscribe|abonnement|paywall|promobox)\b/;

export function stripWidgets(value){
 const html=String(value||'').slice(0,1800000)
  .replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|noscript|svg|template|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
 // Un encart imbriqué peut contenir plusieurs div. Attendre la fermeture du
 // conteneur entier, sans supprimer les paragraphes qui le suivent.
 const tags=/<(\/?)(div|section|figure|aside|nav|header|footer|form|button|ul|ol|table|p|span|a|dialog|address)\b[^>]*>/gi;
 let skip='',depth=0,cursor=0,out='';
 for(const m of html.matchAll(tags)){
  const [tag,end,raw]=m,name=raw.toLowerCase();
  if(skip){
   if(name===skip){
    depth+=end?-1:1;
    if(!depth){cursor=m.index+tag.length;skip='';}
   }
   continue;
  }
  if(end||/\/>$/.test(tag))continue;
  const labels=[...tag.matchAll(/\s(?:class|id|role|aria-label|data-testid)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)]
   .map(a=>a[1]||a[2]||a[3]||'').join(' ');
  if(!/^(?:aside|nav|header|footer|form|button|dialog|address)$/.test(name)&&!widget.test(plain(labels)))continue;
  out+=html.slice(cursor,m.index)+' ';
  skip=name;depth=1;
 }
 return out+(skip?'':html.slice(cursor));
}

const related=/^(?:(?:a )?(?:lire|voir|decouvrir) aussi|sur le meme sujet|a lire egalement|lisez aussi|read also|also read|related stories|more from|editor s picks|vous aimerez aussi|a decouvrir egalement|dans la meme rubrique|les plus lus|les plus populaires|derniers articles|plus d actualites|articles (?:lies|similaires|recommandes)|a ne pas manquer|laisser un commentaire|laisser une reponse|laisser un message|ajouter un commentaire|leave a reply|commentaires|commentaires des lecteurs|reagir a cet article|publications similaires|autres articles)$/;
const boilerplate=/^(?:publicite|pub|annonce|annonces|sponsorise|sponsored content|contenus? partenaires?|contenu recommande|offre speciale|lire les commentaires|voir les commentaires|afficher les commentaires|commenter cet article|s abonner a la newsletter|plus de sports|retour a l accueil|retour en haut|haut de page|aller au contenu|gerer mes cookies|reglages des cookies|cookies|informations legales|plan du site|nous contacter|nous suivre|toute l actualite|tous les sports|toutes les actualites|share this article|copy link|next article|previous article|more stories|listen|watch|en direct|audio|ecouter cet article|ecouter|lire plus|favoris|mise a jour|reduire|agrandir|lire les conditions)$/;
const controls=/^(?:partager|partagez|share|retour|menu|accueil|connexion|se connecter|s abonner|abonnez vous|inscrivez vous|creer un compte|mon compte|mon profil|mot de passe oublie|imprimer|print|copier le lien|lien copie|envoyer par (?:e )?mail|enregistrer|suivre|favoris|tweet|tweeter|facebook|x|instagram|twitter|pinterest|linkedin|whatsapp|messenger|reddit|telegram|email|e mail|publicite|advertisement|annonce|sponsorise|sponsored|publicite fermee|lire la suite|read more|voir plus|en savoir plus|charger plus|afficher la suite|fermer|rechercher|recherche|s identifier|passer la publicite|skip ad|accepter|tout accepter|tout refuser|parametrer|accepter et continuer|refuser et continuer|sign in|log in|subscribe|newsletter|suivant|precedent|repondre|a la une|live scores|scoreboard|play|pause|mute|unmute|fullscreen|(?:[0-9]+ )?(?:commentaires?|partages?|min de lecture))$/;
const promo=/^(?:(?:a )?(?:lire|voir|decouvrir) aussi|lire egalement|sur le meme sujet|a lire egalement|also read|read also|read more|credits? (?:photo|image)|photo (?:par|d illustration)|partage[rz] (?:cet|la|sur|via|ce)|share (?:on|this|via)|suivez nous|retrouvez nous|rejoignez nous|abonnez vous|s abonner|inscrivez vous a|recevez (?:notre|toute|chaque|gratuitement)|decouvrez notre (?:newsletter|offre)|notre newsletter|telechargez (?:notre|l application)|cet article est reserve|pour (?:lire|acceder a) (?:la suite|cet article)|deja abonne|vous devez etre connecte|votre adresse (?:mail|e mail)|les champs obligatoires|gerer (?:mes|vos|les) (?:preferences|cookies)|politique de (?:confidentialite|cookies)|mentions legales|conditions generales d utilisation|nous utilisons des cookies|ce site utilise|en cliquant sur accepter|respect de votre vie privee|nous respectons votre vie privee|we (?:use cookies|value your privacy)|accept all cookies|allow notifications|enable javascript|please enable|sign up for|follow us|subscribe to|copyright|tous droits reserves|all rights reserved|contenu sponsorise|article (?:precedent|suivant)|la suite apres (?:la )?publicite|la suite de cet article apres|passer au contenu|skip to (?:the )?content)\b/;
const mediaNoise=/(?:gravatar\.com|\/(?:tracking|pixel|logos?|avatars?|icons?|emoji|banners?|spacer|advertising)(?:[._/-]|$)|doubleclick\.net|favicon|wp-smiley)/i;
export function readerLine(value){
 const line=String(value??'').replace(/[\u200B\u00ad\ufeff]/g,'').replace(/\s+/g,' ')
  .replace(/ +([,.)])/g,'$1').replace(/([(“"]) +/g,'$1').trim();
 const key=plain(line);
 if(!line||boilerplate.test(key)||controls.test(key)||promo.test(key)||related.test(key))return '';
 if(/^(?:©|https?:\/\/\S+$|pic\.twitter\.com\/|(?:window|document|googletag|adsbygoogle|dataLayer)\s*[\[.(]|function\s*\(|@media\s|[.#][\w-]+\s*\{|[\[{]\s*"[\w@.-]+":)/i.test(line))return '';
 if(/^(?:facebook|twitter|partager|accueil|menu|scores|football|sport)(?:\s+(?:facebook|twitter|instagram|linkedin|whatsapp|partager|menu|actualites?|accueil|direct|resultats|classements?|scores|football|foot|tennis|rugby|basket|nba|cyclisme|sport|ligue 1|x)){2,}$/.test(key))return '';
 if(/^(?:football|tennis|nba|basket|rugby|cyclisme|sports?|ligue 1|resultats|classements?|actualites?|accueil)$/.test(key))return '';
 if(/^(?:google\.cmd|googletag|adsbygoogle|window\.|var\s+\w+\s*=|!function\(|\[\s*ad|\{\s*["']@context)/i.test(line))return '';
 if(/^(?:l article .+ est apparu en premier sur|the post .+ appeared first on)\b/.test(key))return '';
 return line.replace(/\s+(?:L[’']article .+ est apparu en premier sur|The post .+ appeared first on)\b.*$/i,'')
  .replace(/\s+(?:[ÀA] lire aussi|Lire aussi|Sur le même sujet|Voir aussi|Read more)\s*[:：].*$/i,'').trim();
}

// Certaines réponses du relais sont déjà des blocs sans balisage. Refaire le
// tri à la lecture permet aussi de corriger les anciennes copies du navigateur.
export function cleanBlocks(input,{title='',decode=String}={}){
 const blocks=Array.isArray(input)?input:[];
 const head=plain(title);
 const firstTitle=head.length>=12?blocks.findIndex((b,i)=>i<40&&b?.type==='p'&&plain(b.text)===head):-1;
 const start=firstTitle>0&&!blocks.slice(0,firstTitle).some(b=>b?.type==='p'&&readerLine(b.text).length>100)?firstTitle:-1;
 const result=[],seen=new Set();
 for(const block of blocks.slice(start>=0?start+1:0,240)){
  if(!block||typeof block!=='object')continue;
  if(block.type==='p'&&typeof block.text==='string'){
   for(const raw of decode(block.text).split(/[\r\n]+/)){
    const key=plain(raw);
    if(related.test(key)&&result.some(b=>b.type==='p'))return result;
    const text=readerLine(raw),id=plain(text);
    if(!text||id&&id===head||id.length>=12&&seen.has(id))continue;
    if(id)seen.add(id);
    result.push({...block,text});
   }
  }else if(block.type==='tweet'){
   const lines=Array.isArray(block.lines)?block.lines.filter(l=>typeof l==='string'&&l.trim()):[];
   if(lines.length||/^\d{10,20}$/.test(block.id))result.push({...block,lines});
  }else if(['img','video'].includes(block.type)&&/^https:\/\//i.test(block.src)&&!mediaNoise.test(block.src)&&!seen.has(block.src)){
   result.push(block);seen.add(block.src);
  }
 }
 return result;
}

const en=/\b(?:the|his|her|their|and|to|of|from|with|for|against|after|behind|as|into|by|on|at|that|was|were|has|have|had|he|she|they|who|will|over|before|while|first|season|game|games|night|series|team|finals|playoffs|lead|leads|recorded|rebounds|assists|highlights|victory|title|won|winning|winners|headlines|return|returns|this|what|how|why|gamewinner|last|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/g;
const verbs=/\b(?:beat|beats|defeat|defeats|defeated|win|wins|loses|losing|lost|tops|stuns|falls|secures|clinches|rallies|scores|scored|edges|outlasts|advances|draws|sinks|cruises|ousts|powers|claims|blows|shines|thrashes)\b/;
const fr=/\b(?:le|la|les|un|une|du|des|pour|de|ce|cette|dans|qui|avec|son|sa|ses|ils|elles|il|elle|et|est|sur|par|aux|face|contre|apres|victoire|defaite|bat|battu|battue|gagne|remporte|domine|elimine|marque|inscrit|s impose|renverse|tombe|s incline|signe|reussit|s offre|titre|termine|premier|deuxieme|saison|rencontre|rebonds|passes|finale|championnat|equipe|joueur|joueuse|hier|demain)\b/g;
export function languageOf(value){
 const s=plain(String(value||'').slice(0,1400));
 const english=(s.match(en)||[]).length+(verbs.test(s)?2:0);
 const french=(s.match(fr)||[]).length;
 if(french>english)return 'fr';
 if(english>=2&&english>french)return 'en';
 return '';
}
export function articleLanguage(article){
 const declared=String(article.language||article.lang||'').toLowerCase().split(/[-_]/)[0];
 if(['fr','en'].includes(declared))return declared;
 const title=languageOf(article.title);
 if(title)return title;
 const content=languageOf(article.excerpt||article.description||article.text);
 if(content)return content;
 return article.source==='ESPN'||/^https?:\/\/(?:www\.)?espn\.com\//i.test(article.link)?'en':'fr';
}

// API native du navigateur. Les paragraphes restent sur l'appareil.
// Un éventuel téléchargement de modèle nécessite une action explicite.
export async function setupTranslation(slot,api=globalThis.Translator){
 const button=slot.querySelector('[data-translate]');
 const original=slot.querySelector('.reader-original');
 const info=slot.querySelector('.reader-progress');
 if(!button||!original||!info||button.dataset.ready)return;
 button.dataset.ready='1';
 const unsupported='La traduction locale n’est pas disponible sur ce navigateur.';
 const pair={sourceLanguage:'en',targetLanguage:'fr'};
 let availability;
 try{availability=await api?.availability(pair);}catch{}
 if(!['available','downloadable','downloading'].includes(availability)){info.textContent=unsupported;return;}
 button.hidden=false;
 if(availability!=='available'){
  info.textContent='Le navigateur doit télécharger le modèle anglais-français. Une connexion Wi-Fi est conseillée.';
  button.textContent='Télécharger le modèle et traduire';
 }
 let translated=null;
 const source=original.closest('.reader-english')||original;
 const show=active=>{
  source.hidden=active;translated.hidden=!active;
  button.textContent=active?'Voir l’original':'Voir la traduction';
  info.textContent=active?'Traduction automatique sur cet appareil. Vérifie les noms et les scores dans l’original.':'';
 };
 button.onclick=async()=>{
  if(translated){show(translated.hidden);return;}
  button.disabled=true;
  info.textContent='Préparation de la traduction…';
  let translator;
  try{
   translator=await api.create(pair);
   const blocks=original.querySelectorAll(':scope > p');
   const result=slot.ownerDocument.createElement('div');
   result.lang='fr';result.className='reader-translation';
   if(!blocks.length)throw Error();
   for(const [i,p] of blocks.entries()){
    if(!slot.isConnected)return;
    info.textContent='Traduction du paragraphe '+(i+1)+' sur '+blocks.length+'…';
    const text=await translator.translate(p.textContent);
    if(!text?.trim())throw Error();
    const paragraph=slot.ownerDocument.createElement('p');
    paragraph.textContent=text;
    result.append(paragraph);
   }
   translated=result;
   source.after(translated);
   show(true);
  }catch{
   translated=null;
   info.textContent='La traduction a échoué. L’original reste disponible.';
   button.textContent='Réessayer la traduction';
  }finally{button.disabled=false;translator?.destroy?.();}
 };
}
