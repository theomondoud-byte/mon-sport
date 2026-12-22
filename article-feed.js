import {articleKey,htmlToBlocks,readingBlocks} from './news-view.js?v=20.3.0';

// Seuls les domaines publics identifiés sont interrogés. Le relevé RSS sert
// à trouver les sujets, jamais à remplacer le corps absent d'un article.
const wordpress=new Set(['tennis2table.com','www.ettu.org','swimswam.com']);
const relay=/^(?:[a-z0-9-]+\.)*(?:tennisactu\.net|franceinfo\.fr|basketusa\.com|trashtalk\.co|cyclismactu\.net|fflose\.com|espn\.com|lequipe\.fr|eurosport\.fr|rugbyrama\.fr|rmcsport\.bfmtv\.com)$/i;
export function bodyRequest(link){
 let url;
 try{url=new URL(link);}catch{return null;}
 if(url.protocol!=='https:'||url.port||url.username||url.password)return null;
 if(relay.test(url.hostname))return {url:url.href};
 if(!wordpress.has(url.hostname))return null;
 const slug=url.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.html?$/i,'');
 if(!slug||!/^[\w%-]+$/.test(slug))return null;
 return {wp:url.origin+'/wp-json/wp/v2/posts?slug='+slug+'&_fields=content,link'};
}
export function articleLibrary({request,fetchFn=fetch,update,online=()=>true}){
 const bodies=new Map(),queue=[],pending=new Set(),retry=new Map();
 let active=0,refresh;
 async function drain(){
  if(!queue.length||active>=3)return;
  const {article,key,job}=queue.shift();
  active++;
  try{
   let data;
   if(job.wp){
    const res=await fetchFn(job.wp,{credentials:'omit',signal:AbortSignal.timeout(9000)});
    if(!res.ok)throw Error();
    const rows=await res.json();
    const post=rows.find(p=>p.link&&articleKey(p)===key);
    if(!post?.content?.rendered||post.content.protected)throw Error();
    data={blocks:htmlToBlocks(post.content.rendered,article.link)};
   }else data=await request('/api/article',job);
   const blocks=readingBlocks(data,article.title);
   if(!blocks.some(b=>b.type==='p'||b.type==='tweet'&&b.lines?.length))throw Error();
   bodies.set(key,{blocks,truncated:!!data.truncated});
   if(bodies.size>150)bodies.delete(bodies.keys().next().value);
  }catch{retry.set(key,Date.now()+10*60000);}
  finally{
   pending.delete(key);active--;drain();
   // Regrouper les réponses rapprochées pour ne pas déplacer le fil à chaque requête.
   if(!refresh)refresh=setTimeout(()=>{refresh=null;update();},250);
  }
 }
 return {
  get(article){
   const key=articleKey(article);
   if(bodies.has(key))return bodies.get(key);
   if(!online()||pending.has(key)||retry.get(key)>Date.now())return null;
   const job=bodyRequest(article.link);
   if(job){pending.add(key);queue.push({article,key,job});drain();}
   return null;
  },
  get pending(){return pending.size;}
 };
}
