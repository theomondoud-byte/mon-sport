// Test avec Playwright. Réponses externes simulées, données locales réelles.
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(file===root)file+='/index.html';
 if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 res.setHeader('content-type',({js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',svg:'image/svg+xml',json:'application/json'})[file.split('.').pop()]||'application/json');
 res.end(fs.readFileSync(file))
});
server.listen(0,'127.0.0.1',async()=>{
let b,p;
try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 let ctx=await b.newContext({viewport:{width:375,height:750},timezoneId:'Europe/Paris',locale:'fr-FR',isMobile:true,hasTouch:true,permissions:['clipboard-read','clipboard-write']});
 p=await ctx.newPage();
 const errors=[],local='http://127.0.0.1:'+server.address().port+'/';
 p.setDefaultTimeout(8000);
 p.on('pageerror',err=>{errors.push(err.message);console.log('error',err.message)});
 p.on('dialog',d=>d.accept());
 await ctx.route(/^https:/,route=>route.abort());
 await ctx.route('https://fflose.com/fixture.png',route=>route.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(root,'icons/icon-192.png'))}));
 await ctx.addInitScript(()=>{
  const actual=window.fetch;window.calls=[];
  // Simuler le traducteur local, sans téléchargement de modèle.
  Object.defineProperty(globalThis,'Translator',{configurable:true,value:{
   availability:async()=>'available',
   create:async()=>({translate:async text=>text.startsWith('Arsenal')?'Arsenal bat Liverpool en coupe':'Les joueurs ont marqué trois buts en première période.',destroy:()=>{}})
  }});
  window.fetch=async (url,...args)=>{
   if(String(url).includes('data/press.json'))return Response.json([{
    title:'Le PSG remporte la Coupe de France',sport:'Football',source:'Foot Mercato',date:new Date(Date.now()-90000).toISOString(),
    link:'https://www.footmercato.net/test-psg',text:'Retour sur cette finale et ses deux buts décisifs.',excerpt:'Retour sur cette finale face à Lyon et sur les deux buts décisifs.'
   }]);
   if(!String(url).startsWith('https://'))return actual(url,...args);
   window.calls.push(String(url));
   if(window.failure||!navigator.onLine)throw new TypeError('Simulation indisponible');
   if(String(url).includes('/api/tweets'))return Response.json({tweets:{'2134388461100838948':{media:[]}}});
   if(String(url).startsWith('https://api.fxtwitter.com/status/'))return Response.json({tweet:{media:{all:[{
    type:'video',url:'https://fred-x.global.ssl.fastly.net/amplify_video/123/vid/a.mp4?tag=29',thumbnail_url:'https://pbs.twimg.com/thumb.jpg'
   }]}}});
   if(String(url).includes('/api/sports-news'))return Response.json({articles:[
    {title:'Arsenal beats Liverpool in the cup',sport:'Football',source:'ESPN',date:new Date(Date.now()-60000).toISOString(),
     link:'https://espn.com/test-in-english'},
    {title:'Le PSG remporte la Coupe de France',sport:'Football',source:'Franceinfo',date:new Date(Date.now()-60000).toISOString(),
     link:'https://www.franceinfo.fr/test-article',blocks:[{type:'p',text:'Le match a basculé en seconde période.'}]},
    {title:'Le PSG bat Lille sans trembler',sport:'Football',source:'Franceinfo',date:new Date(Date.now()-120000).toISOString(),
     link:'https://www.franceinfo.fr/empty'}
   ]});
   if(String(url).includes('/api/article'))return Response.json({blocks:[
    {type:'p',text:'Partager sur Facebook'},{type:'p',text:'Publicité'},
    ...(String(url).includes('english')?[{type:'p',text:'The players scored three goals in the first half.'}]:[]),
    {type:'p',text:'Abonnez-vous à notre newsletter'}
   ]});
   if(String(url).endsWith('/standings')){
    const names=String(url).includes('/eng.1/')?['Arsenal','Chelsea']:String(url).includes('/fra.1/')?['Paris Saint-Germain','Marseille']:[];
    return Response.json({standings:{entries:names.map((displayName,i)=>({team:{displayName},rank:i+1,stats:[{name:'points',displayValue:String(25-i)}]}))}});
   }
   const events=String(url).includes('soccer/fra.1/scoreboard')?[-1,1].map(n=>({id:'7777'+n,date:new Date(Date.now()+n*3600000).toISOString(),competitions:[{status:{type:{completed:n<0,state:n<0?'post':'pre'}},competitors:[{homeAway:'home',team:{displayName:'Paris Saint-Germain'},score:3},{homeAway:'away',team:{displayName:n<0?'Club Test':'Club Demain'},score:2}]}]})):[];
   if(String(url).includes('soccer/fra.1/scoreboard')){
    for(const n of [150,200]){
     const date=new Date(Date.now()+n*86400000).toISOString();
     if(!String(url).includes('dates='+date.slice(0,7).replace('-','')))continue;
     const event=structuredClone(events[1]);event.date=date;event.id='far-'+n;
     event.competitions[0].competitors[1].team.displayName='Club J+'+n;events.push(event);
    }
   }
   if(String(url).includes('wp-json'))return Response.json([{
    title:{rendered:'Arsenal remporte le derby à Londres'},date_gmt:new Date(Date.now()-120000).toISOString().slice(0,19),
    link:'https://fflose.com/test-arsenal',content:{rendered:'<nav>Menu</nav><p>Le derby a tenu toutes ses promesses.</p><div class="newsletter"><div>Message parasite</div></div><p>Les supporters ont fêté ce succès.</p>'}
   },{
    title:{rendered:'Une actualité de football'},date_gmt:new Date(Date.now()-60000).toISOString().slice(0,19),
    link:'https://fflose.com/test-article',jetpack_featured_media_url:'https://fflose.com/fixture.png',
    excerpt:{rendered:'Contenu de test. Second paragraphe…'},
    content:{rendered:'<p>Contenu de test.</p><p>Second paragraphe complet.</p><blockquote class="twitter-tweet"><p>Le doublé</p><a href="https://x.com/girondins/status/2134388461100838948">Date</a></blockquote>'}
   }]);
   return Response.json({events,articles:[],matches:[]});
  };
 });
 const swipe=async(x,y,x2,y2)=>{
  const touch=await ctx.newCDPSession(p);
  const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await send('touchStart',x,y);
  for(let n=1;n<=10;n++)await send('touchMove',x+(x2-x)*n/10,y+(y2-y)*n/10);
  await send('touchEnd');await touch.detach();
 };
 const check=async label=>{await p.waitForTimeout(300);
  console.log(label,await p.title(),await p.evaluate(()=>document.documentElement.scrollWidth));
  if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,label+'.png')});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width);
 };
 const click=sel=>p.click(sel);
 const done=async (sel='#favDone')=>{await Promise.all([p.waitForEvent('domcontentloaded'),click(sel)]);await p.waitForSelector('nav');await p.waitForSelector('main[aria-busy=false]')};
 const settings=async(id='profileSettings')=>{
  if(!await p.locator('.preferences').count())await click('[data-tab=reglages]');
  if(id&&!await p.locator('#'+id+'[open]').count())await click('#'+id+'>summary');
 };
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lepique-profiles-v1')));
 // Première visite et conservation du brouillon
 await p.goto(local);await p.waitForSelector('main[aria-busy=false]');await check('welcome');
 assert.equal(await p.locator('[aria-current=page]').getAttribute('data-tab'),'actualites');
 assert.equal(await p.locator('[data-news-source],#refresh,#compactAgenda,#checkUpdates').count(),0);
 const share=await p.evaluate(()=>(document.querySelector('.sections').getBoundingClientRect().top-document.querySelector('.stories').getBoundingClientRect().top)/innerHeight);
 console.log('Part du fil',share);assert.ok(share>=.87);
 await p.waitForSelector('.inline-story .news-tweet video');
 assert.equal(await p.locator('[data-read-article],.inline-story .reader-close').count(),0);
 assert.equal(await p.locator('.news-card:not(:has(.sport-badge))').count(),0);
 assert.equal(await p.locator('[data-article-key*="franceinfo.fr/empty"]').count(),0);
 const inline=p.locator('.inline-story').filter({hasText:'Une actualité de football'});
 await inline.locator('h3').click();assert.equal(await p.locator('dialog').count(),0);
 assert.match(await inline.innerText(),/Second paragraphe complet/);await check('expanded');
 const firstText=inline.locator('.reader-original > p').first();
 await firstText.evaluate(el=>el.scrollIntoView({block:'center'}));
 const bodyRect=await firstText.boundingBox();
 await swipe(310,bodyRect.y+10,45,bodyRect.y+13);
 await inline.waitFor({state:'detached'});
 await click('[data-news-view=read]');
 assert.equal(await inline.count(),1);
 await inline.locator('[data-mark-read]').click();await inline.waitFor({state:'detached'});
 await click('[data-news-view=unread]');await inline.waitFor();
 await settings('feedControls');assert.ok(await p.isChecked('#newsExpanded'));
 await p.uncheck('#newsExpanded');await click('[data-tab=actualites]');
 const illustrated=p.locator('.news-link-card:has(img[src*="fixture.png"])');
 const mark=await illustrated.locator('.news-mark').boundingBox();
 const thumb=await illustrated.locator('.article-visual').boundingBox();
 assert.ok(mark.x+mark.width<=thumb.x||mark.y>=thumb.y+thumb.height,'La coche recouvre la photo');
 await illustrated.locator('h3').click();
 await p.waitForSelector('dialog .news-tweet video');
 assert.equal(await p.locator('dialog .news-excerpt').count(),0);
 assert.equal(await p.locator('dialog .article-thumb-image').count(),0);
 assert.ok(await p.evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const cover=rect('dialog .reader-cover');
  return cover.height>0&&rect('#reader-title').bottom<=cover.top&&cover.bottom<=rect('dialog .reader-original p').top;
 }));
 await check('fflReader');
 assert.equal(await p.locator('dialog .news-tweet video').getAttribute('poster'),null,'Une miniature en échec ne recouvre pas la vidéo');
 await click('[data-back]');await p.waitForSelector('dialog',{state:'detached'});
 await click('[data-tab=favori]');await p.selectOption('#agendaFavorite','Félix Lebrun');
 await click('[data-agenda-phase=stats]');await p.waitForSelector('text=Titres');
 await p.locator('.favorite-stats .stat-profile-section').last().scrollIntoViewIfNeeded();await check('pongiste');
 assert.match(await p.locator('.favorite-stats').innerText(),/Eleven/);
 await click('[data-agenda-phase=past]');await p.waitForSelector('.agenda-event .result-facts',{state:'attached'});
 const pong=p.locator('.agenda-event:has(.result-facts)').filter({hasText:'Manches'}).first();
 assert.equal(await pong.locator('.sport-badge').count(),1);
 assert.equal(await pong.locator('.result-facts:visible').count(),0);
 await pong.locator('summary').click();await p.waitForSelector('.ping-sets');await pong.scrollIntoViewIfNeeded();await check('ping');
 await pong.locator('summary').click();
 await settings('appearance');
 await p.selectOption('#agendaSport','Football');await click('[data-tab=semaine]');await check('football');
 assert.ok(await p.locator('[data-next-fixture]').count());
 assert.ok(await p.locator('.match-score').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>20));
 assert.ok(await p.locator('.agenda-event').filter({hasText:'Club Test'}).first().evaluate(el=>el.lastElementChild.matches('.result-replay-row,.result-hero')));
 assert.equal(await p.locator('.event-sport-icon,summary .result-facts').count(),0);
 await settings('appearance');await p.selectOption('#agendaSport','Natation');await click('[data-tab=semaine]');await check('swimming');
 assert.equal(await p.locator('[data-next-fixture]').count(),0);
 await settings('appearance');await p.selectOption('#agendaSport','');
 await click('#startPersonal');await check('start');
 await p.fill('#favSearch','PSG');await click('[data-fav-add=psg]');await check('personal');
 await click('[data-tab=semaine]');await click('.share-banner [data-open-favorites]');
 assert.match(await p.locator('.fav-editor-head').innerText(),/1 \/ 40/);
 await done();await check('psg');assert.equal((await state()).profiles[0].ids.join(','),'psg');
 await settings('appearance');await p.check('#compactAgenda');await click('[data-tab=semaine]');await check('compact');
 assert.equal(await p.locator('.agenda-event summary .result-replay').count(),0);
 await p.locator('.agenda-event summary').first().click();await p.waitForSelector('.agenda-recap .result-replay');await check('compactOpen');
 assert.equal(await p.locator('[data-agenda-phase]').count(),2);
 assert.equal(await p.locator('[data-agenda-phase=today],.result-summary,.event-editorial').count(),0);
 await click('[data-agenda-phase=past]');await click('[data-next-fixture]');await check('calendar');
 const [download]=await Promise.all([p.waitForEvent('download'),click('[data-calendar]')]);
 assert.match(fs.readFileSync(await download.path(),'utf8'),/TRIGGER:-PT15M/);
 await click('[data-agenda-phase=future]');
 await p.locator('.agenda-event').filter({hasText:'Club J+150'}).first().waitFor();
 assert.equal(await p.locator('.agenda-event').filter({hasText:'Club J+200'}).count(),0);
 assert.match(await p.locator('[data-agenda-phase=future]').innerText(),/6 mois/);await check('months');
 await settings();await click('#favShare');const shared=await p.evaluate(()=>navigator.clipboard.readText());
 console.log('Lien',shared);assert.equal(shared,local+'#f=psg');
 // La protection est volontaire et propre au profil. Pas de score ni de titre dans le DOM.
 await settings('appearance');await p.check('#antiSpoiler');await check('antiSettings');
 await click('[data-tab=actualites]');await check('antiFeed');
 assert.equal(await p.locator('.news-card,.news-tweet,.article-visual').count(),0);
 assert.doesNotMatch(await p.locator('.stories').innerHTML(),/remporte|test-psg|deux buts|test-article/);
 await click('.story-more summary');await click('.story-more [data-reveal]');
 assert.equal(await p.locator('.news-card').count(),1);
 assert.match(await p.locator('.story-more').innerText(),/remporte/);
 await click('[data-tab=semaine]');await click('[data-agenda-phase=past]');await check('antiScore');
 assert.equal(await p.locator('.agenda-event,.agenda-verdict,.result-replay,.result-facts').count(),0);
 await click('[data-reveal]');await p.waitForSelector('.agenda-scoreline');await check('revealed');
 await click('[data-agenda-phase=future]');await p.waitForSelector('[data-calendar]',{state:'attached'});
 await click('[data-agenda-phase=past]');assert.equal(await p.locator('.agenda-scoreline').count(),0);
 await click('[data-tab=classements]');assert.equal(await p.locator('.mine-entry').count(),0);
 await click('[data-reveal]');await p.waitForSelector('.mine-entry');
 await click('[data-tab=favori]');await click('[data-agenda-phase=stats]');
 assert.equal(await p.locator('.favorite-stats').count(),0);
 await click('[data-reveal]');await p.waitForSelector('.favorite-stats');
 await settings();
 // Deux profils sur le même navigateur, lectures indépendantes
 await click('#newProfile');await p.fill('#profileName','Léa');
 await click('[data-sport=Football]');await p.fill('#favSearch','Arsenal');await p.locator('[data-fav-add]').first().click();
 await check('new');await done();await check('arsenal');await settings('appearance');assert.equal(await p.isChecked('#compactAgenda'),false);assert.equal(await p.isChecked('#antiSpoiler'),false);
 await settings('feedControls');assert.equal(await p.isChecked('#newsExpanded'),true);await p.uncheck('#newsExpanded');
 assert.equal((await state()).profiles[1].name,'Léa');assert.ok(!((await p.locator('body').innerText()).includes('Club Test')));
 await click('[data-tab=classements]');await p.waitForSelector('.mine-entry');await check('mineArsenal');
 assert.equal(await p.locator('.mine-entry').count(),1);assert.match(await p.locator('.mine-board').innerText(),/Arsenal/);
 await click('.mine-entry');await check('england');
 assert.equal(await p.locator('#rankBoard').inputValue(),'premierleague');
 await p.fill('#rankSearch','absent');assert.match(await p.locator('#rankMatches').innerText(),/Aucun résultat/);
 await p.fill('#rankSearch','chels');assert.equal(await p.locator('.rank-row:visible').count(),1);
 await click('[data-rank-add]');await check('addChelsea');assert.match(await p.locator('.fav-status').innerText(),/Chelsea/);
 assert.equal((await state()).profiles[1].ids.length,1);await click('#favCancel');await click('#favDone');
 await click('[data-rank-select=mine]');await click('.mine-entry');await click('[data-rank-favorite]');await check('profileStats');
 await click('[data-favorite-articles]');await check('arsenalNews');
 assert.match(await p.locator('.news-focus').innerText(),/Arsenal/);
 assert.equal(await p.locator('.news-card').count(),2);
 assert.match(await p.locator('.news-feed').innerText(),/derby/);
 assert.match(await p.locator('.news-feed').innerText(),/Arsenal bat Liverpool/);
 await click('[data-read-article*="fflose.com/test-arsenal"]');await check('cleanReader');
 assert.match(await p.locator('dialog .news-fulltext').innerText(),/Les supporters/);
 assert.doesNotMatch(await p.locator('dialog .news-fulltext').innerText(),/Message parasite|Menu/);
 await swipe(280,320,270,120);
 assert.equal(await p.locator('dialog[open]').count(),1);
 await swipe(305,240,45,245);
 await p.waitForSelector('dialog',{state:'detached'});
 assert.equal(await p.locator('[data-read-article*="test-arsenal"]').count(),0);
 await click('[data-news-view=read]');assert.equal(await p.locator('[data-read-article*="test-arsenal"]').count(),1);
 await click('[data-news-view=unread]');await check('swipeRead');
 await click('[data-read-article*="test-in-english"]');
 await p.waitForSelector('dialog .reader-original p[lang=fr]');
 const reader=p.locator('dialog');
 assert.doesNotMatch(await reader.innerText(),/Publicité|newsletter|Facebook|three goals/);
 assert.match(await reader.innerText(),/trois buts/);
 assert.equal(await reader.locator('.reader-label').count(),0);
 assert.ok(await reader.evaluate(el=>el.clientHeight===innerHeight));
 await check('translated');
 await p.keyboard.press('Escape');await p.waitForSelector('dialog',{state:'detached'});
 await click('[data-all-news]');assert.match(await p.locator('.news-feed').innerText(),/Une actualité de football/);
 await check('feed');await settings('feedControls');await check('filters');
 await p.uncheck('#newsDiscover');
 assert.equal(await p.isChecked('#newsDiscover'),false);
 await click('[data-news-source=FFL]');await click('[data-tab=actualites]');
 assert.doesNotMatch(await p.locator('.news-feed').innerText(),/Liverpool/);
 await settings('feedControls');await click('#newsSourcesAll');await click('[data-tab=actualites]');
 await p.locator('[data-mark-read]').first().click();await p.waitForSelector('.news-swipe-out',{state:'detached'});await click('[data-news-view=read]');assert.ok(await p.locator('.news-card').count());
 await settings();await click('#profileTools summary');await p.fill('#profileName','Léa 2');
 await done();assert.equal((await state()).profiles[1].name,'Léa 2');
 await settings('feedControls');assert.equal(await p.isChecked('#newsDiscover'),false);
 await settings();await check('profiles');await done('[data-profile=first]');await check('switch');
 await settings('feedControls');assert.equal(await p.isChecked('#newsDiscover'),true);assert.equal(await p.isChecked('#newsExpanded'),false);
 await settings('appearance');assert.equal(await p.isChecked('#compactAgenda'),true);
 assert.equal(await p.isChecked('#antiSpoiler'),true);await p.uncheck('#antiSpoiler');
 await click('[data-tab=actualites]');
 assert.equal(await p.locator('[data-language-switch]').count(),0);
 await click('.story-more summary');await check('grouped');
 assert.match(await p.locator('.story-more summary').innerText(),/2 sources/);
 await p.setViewportSize({width:1280,height:840});await check('groupDesktop');
 assert.ok(await p.evaluate(()=>{
  const a=document.querySelector('[data-lead]').getBoundingClientRect();
  const b=document.querySelector('.story-more').getBoundingClientRect();
  return b.top>=a.bottom-1&&a.width===b.width;
 }));
 await p.setViewportSize({width:375,height:750});
 await click('.story-more [data-read-article]');await p.waitForSelector('dialog .reader-original');
 await click('[data-back]');await p.waitForSelector('dialog',{state:'detached'});
 assert.equal(await p.locator('[data-read-article*="franceinfo.fr/empty"]').count(),0);
 await click('[data-news-view=read]');
 assert.equal(await p.locator('.news-card').count(),2);
 const read=await p.locator('.stories').innerText();
 assert.match(read,/Une actualité de football/);assert.match(read,/Foot Mercato/);
 assert.doesNotMatch(read,/Franceinfo|Liverpool/);
 await click('[data-tab=classements]');await p.waitForSelector('.mine-entry');assert.match(await p.locator('.mine-board').innerText(),/PSG/);
 await click('.mine-entry');await p.fill('#rankSearch','psg');assert.equal(await p.locator('.rank-row:visible').count(),1);
 await click('[data-rank-favorite]');await p.waitForSelector('.stat-rank-card');
 await click('[data-view-ranking=ligue1]');await p.selectOption('#rankBoard','atprace');await check('archive');
 // Panne des sources, puis réouverture hors ligne
 await click('[data-tab=semaine]');await p.evaluate(()=>{window.failure=true;window.calls=[]});
 await settings('maintenance');await click('#refresh');await p.waitForSelector('main[aria-busy=false]');await check('retained');
 assert.ok(await p.evaluate(()=>calls.length<40),'Requêtes de secours répétées');
 await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active);await ctx.setOffline(true);await p.waitForFunction(()=>!navigator.onLine);await p.reload();await p.waitForSelector('nav');assert.equal(await p.evaluate(()=>navigator.onLine),false);await click('[data-tab=semaine]');await check('cached');
 assert.equal(await p.locator('[data-next-fixture]').count(),0);
 assert.match(await p.locator('body').innerText(),/Club Test/);
 await click('[data-tab=classements]');await p.waitForSelector('.mine-entry');await check('offlineRank');
 assert.match(await p.locator('.mine-board').innerText(),/Copie enregistrée/);
 await ctx.setOffline(false);await p.waitForSelector('main[aria-busy=false]');
 await p.setViewportSize({width:320,height:680});await settings('appearance');await check('narrow');await click('[data-theme-choice=dark]');await check('dark');
 // Ancien lien et nouveau fragment ouvert dans le même onglet
 await p.goto(local+'?f=xv-de-france');await p.waitForSelector('[data-import-new]');await click('[data-import-new]');await p.fill('#profileName','Luc');await done();assert.equal((await state()).profiles.length,3);
 await settings();await click('#profileTools summary');await done('#deleteProfile');assert.equal((await state()).profiles.length,2);
 await p.setViewportSize({width:1280,height:840});await check('large');
 await p.setViewportSize({width:320,height:680});await check('mini');await click('[data-tab=semaine]');await click('[data-agenda-phase=future]');await check('miniFuture');
 await settings('feedControls');await p.check('#newsExpanded');await click('[data-tab=actualites]');
 await p.waitForSelector('.inline-story');await check('narrowExpanded');
 await p.setViewportSize({width:1280,height:840});await check('largeExpanded');
 await p.goto(local+'#f=victor-wembanyama');await p.waitForSelector('[data-shared-use]');await click('[data-shared-use]');await done();
 assert.ok(await p.evaluate(()=>calls.some(c=>c.includes('basketball/nba/scoreboard'))));

 assert.deepEqual(errors,[]);console.log('Parcours mobile validé');
}catch(e){console.error(e);if(p)console.log((await p.locator('body').innerText()).slice(0,800));process.exitCode=1}finally{await b?.close();server.close()}
})
