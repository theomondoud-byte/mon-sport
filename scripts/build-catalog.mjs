// Génère data/catalog-data.js : favoris proposés dans « Choisir mes favoris ».
// - clubs des 5 grands championnats et franchises NBA (ESPN, avec logo) ;
// - joueurs et joueuses du classement ATP / WTA (relevés data/*-live.json).
// Usage : node scripts/build-catalog.mjs  (accès réseau à site.api.espn.com)
import {readFile,writeFile} from 'node:fs/promises';
const ESPN='https://site.api.espn.com/apis/site/v2/sports/';
const LEAGUES=[
 ['soccer/fra.1','fra'],['soccer/esp.1','esp'],['soccer/eng.1','eng'],
 ['soccer/ita.1','ita'],['soccer/ger.1','ger'],['basketball/nba','nba']
];
const slug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
async function teams(path){
 const r=await fetch(ESPN+path+'/teams');
 if(!r.ok)throw Error(path+' HTTP '+r.status);
 const body=await r.json();
 return (body.sports?.[0]?.leagues?.[0]?.teams||[]).map(x=>x.team);
}
const clubs=[];
for(const [path,code] of LEAGUES){
 for(const t of await teams(path)){
  const logo=(t.logos||[])[0]?.href||'';
  const names=[...new Set([t.displayName,t.shortDisplayName].filter(Boolean))];
  // [identifiant, nom affiché, code championnat, noms ESPN, logo]
  clubs.push([slug(t.displayName),t.displayName,code,names.join('|'),logo.replace('https://a.espncdn.com/i/teamlogos/','')]);
 }
 console.log(path,'ok');
}
const players=[];
for(const tour of ['atp','wta']){
 const data=JSON.parse(await readFile(new URL('../data/'+tour+'-live.json',import.meta.url),'utf8'));
 for(const row of data.rows||[])if(row.name)players.push([slug(row.name),row.name,tour,row.country||'',row.rank||0]);
}
const out='// Généré par scripts/build-catalog.mjs le '+new Date().toISOString().slice(0,10)+' — ne pas modifier à la main.\n'
 +'// Clubs : [id, nom, championnat, noms ESPN, logo] · Joueurs : [id, nom, circuit, pays, rang]\n'
 +'export const CLUBS='+JSON.stringify(clubs)+';\n'
 +'export const PLAYERS='+JSON.stringify(players)+';\n';
await writeFile(new URL('../data/catalog-data.js',import.meta.url),out);
console.log('clubs',clubs.length,'joueurs',players.length,'taille',out.length);
