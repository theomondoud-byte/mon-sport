import {languageOf} from './article-reader.js?v=20.0.0';

const pair={sourceLanguage:'en',targetLanguage:'fr'};
// Couper de préférence entre deux phrases pour respecter la taille d'entrée du modèle.
export function segments(text,limit=460){
 let rest=text.trim();
 const parts=[];
 while(rest.length>limit){
  const prefix=rest.slice(0,limit);
  const end=Math.max(...['. ','? ','! '].map(mark=>prefix.lastIndexOf(mark)));
  const cut=end>=0?end+1:prefix.lastIndexOf(' ')>0?prefix.lastIndexOf(' '):limit;
  parts.push(rest.slice(0,cut));rest=rest.slice(cut).trimStart();
 }
 if(rest)parts.push(rest);
 return parts;
}

// Les deux moteurs partagent une file. Une seule inférence à la fois sur mobile.
function localWorker(){
 const worker=new Worker(new URL('./translation-worker.js?v=20.0.0',import.meta.url),{type:'module'});
 let first=true;
 return {
  translate(text){
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Délai de traduction dépassé')),first?180000:45000);
    worker.onerror=()=>{clearTimeout(timer);reject(Error('Modèle indisponible'));};
    worker.onmessage=({data})=>{
     clearTimeout(timer);first=false;
     if(data.text)resolve(data.text);else reject(Error('Traduction indisponible'));
    };
    worker.postMessage(text);
   });
  },
  destroy(){worker.terminate();}
 };
}
export function createTranslator({native=globalThis.Translator,fallback=localWorker}={}){
 let engine,triedNative=false,usingNative=false,retryAt=0,running=false;
 const cache=new Map(),pending=new Map(),queue=[];
 async function translate(text){
  if(!triedNative){
   triedNative=true;
   try{
    if(await native?.availability(pair)==='available'){
     engine=await native.create(pair);usingNative=true;
    }
   }catch{/* Le navigateur peut refuser l'accès au modèle. */}
  }
  if(usingNative){
   try{
    const result=await engine.translate(text);
    if(result?.trim())return result.trim();
   }catch{/* Le moteur local prend le relais. */}
   engine?.destroy?.();engine=null;usingNative=false;
  }
  if(Date.now()<retryAt)throw Error('Modèle indisponible');
  try{
   engine??=fallback();
   const result=await engine.translate(text);
   if(!result?.trim())throw Error('Traduction vide');
   return result.trim();
  }catch(e){
   engine?.destroy?.();engine=null;retryAt=Date.now()+60000;throw e;
  }
 }
 async function drain(){
  if(running)return;
  running=true;
  while(queue.length){
   const job=queue.shift();
   try{
    const result=[];
    for(const sentence of segments(job.text))result.push(await translate(sentence));
    const value=result.join(' ');
    cache.set(job.text,value);
    if(cache.size>500)cache.delete(cache.keys().next().value);
    job.resolve(value);
   }catch(error){job.reject(error);}
   pending.delete(job.text);
  }
  running=false;
 }
 return {
  retry(){retryAt=0;},
  get(text,priority=false){
   if(cache.has(text))return Promise.resolve(cache.get(text));
   let job=pending.get(text);
   if(!job){
    job={text,priority};
    job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject;});
    pending.set(text,job);queue.push(job);
   }
   if(priority){
    // Le début de l’article ouvert passe avant les titres en attente, dans l’ordre du récit.
    job.priority=true;
    queue.sort((a,b)=>Number(b.priority)-Number(a.priority));
   }
   drain();
   return job.promise;
  }
 };
}
const translator=createTranslator();
export function translatePage(root,service=translator){
 const tasks=[];
 for(const node of root.querySelectorAll('[data-auto],.reader-original p,.result-recap-full p,.result-recap-full h5')){
  if(node.closest('[hidden]')||node.dataset.translating||node.lang==='fr')continue;
  const source=node.textContent.trim();
  if(!source)continue;
  if(!node.hasAttribute('data-auto')&&(languageOf(source)||node.closest('[lang]')?.lang)!=='en')continue;
  node.lang='en';
  node.dataset.translating='1';
  const holder=node.closest('.reader-original,.news-text,.result-summary,.event-editorial,.jsm-native-card')||node.parentElement;
  let info=holder.querySelector(':scope > .translation-state');
  if(!info){
   info=document.createElement('span');info.className='translation-state';info.lang='fr';
   info.setAttribute('role','status');info.textContent='Traduction en cours…';holder.prepend(info);
  }
  info.dataset.pending=String(Number(info.dataset.pending||0)+1);
  tasks.push(service.get(source,!!node.closest('dialog,.result-recap-full')).then(value=>{
   if(!node.isConnected)return;
   node.dataset.original=source;node.textContent=value;node.lang='fr';
  }).catch(()=>{
   if(!node.isConnected||info.querySelector('button'))return;
   const retry=document.createElement('button');retry.type='button';
   retry.className='link-button';retry.textContent='Traduction indisponible · Réessayer';
   retry.onclick=e=>{e.preventDefault();e.stopPropagation();service.retry();info.remove();translatePage(holder,service);};
   info.replaceChildren(retry);
  }).finally(()=>{
   delete node.dataset.translating;
   info.dataset.pending=String(Number(info.dataset.pending)-1);
   if(info.dataset.pending==='0'&&!info.querySelector('button')){
    if(holder.matches('.reader-original,.result-recap'))info.textContent='Traduit de l’anglais';
    else info.remove();
   }
  }));
 }
 return Promise.all(tasks);
}
