// Iconographie des sports, partagée par les articles et les résultats.
const categories=[
 ['Tennis de table','🏓',/tennis de table|table tennis|\bping\b|pongiste|ping[ -]?pong|\bwtt\b|\bittf\b|lebrun|coton|schwaerzler/i],
 ['Basketball','🏀',/basket|\bnba\b|spurs|wembanyama/i],
 ['Rugby','🏉',/rugby|six nations|\bxv de france\b|top 14/i],
 ['Cyclisme','🚴',/cyclis|cyclo[ -]?cross|cycling|cycliste|vélo|\buci\b|tour de france|seixas/i],
 ['Natation','🏊',/natation|nageur|nageuse|swim|marchand|cristofini/i],
 ['Tennis','🎾',/tennis|\batp\b|\bwta\b|roland.garros|wimbledon|sinner|alcaraz|andreeva|kouamé|kouame|jódar|jodar/i],
 ['Football','⚽',/foot|soccer|girondins|arsenal|liverpool|ligue 1|liga|champions league|ligue des champions|ligue europa|premier league|serie a|bundesliga|fa cup|psg|barcelon|real madrid|mbappé|mbappe/i],
 ['Athlétisme','🏃',/athlét|marathon|sprint|cross-country/i],
 ['Formule 1','🏎️',/formule 1|grand prix f1|\bf1\b/i],
 ['Handball','🤾',/handball/i],
 ['Judo','🥋',/judo/i],
 ['Golf','⛳',/golf/i],
 ['Biathlon','🎯',/biathlon|biathlète/i],
 ['Ski','⛷️',/\bski\b|skieur|skieuse|slalom/i],
 ['Fléchettes','🎯',/fl[ée]chettes|\bdarts\b/i],
 ['Boxe','🥊',/\bboxe|boxing|\bmma\b|\bufc\b/i],
 ['Hockey','🏒',/hockey|\bnhl\b/i],
 ['Volley-ball','🏐',/volley/i],
 ['Baseball','⚾',/baseball|\bmlb\b/i],
 ['Sport automobile','🏁',/rallye|nascar|automobile|24 h(eures)? du mans/i]
];
export function sportInfo(...values){
 const text=values.filter(Boolean).join(' ');
 const found=categories.find(([, ,test])=>test.test(text));
 return found?{name:found[0],icon:found[1]}:{name:'Sport',icon:'🏅'};
}
export function sourceImage(src){
 try{const url=new URL(String(src||''));return url.protocol==='https:'?url.href:'';}catch{return '';}
}

// Tracés sur une grille de 24 px, indépendants des polices emoji de l'appareil.
const marks={
 'Football':['#08795e','<circle cx="12" cy="12" r="9.5"/><path d="m12 7 5 3.6-2 5.7H9l-2-5.7z" fill="currentColor"/><path d="M12 7V3M7 11 3 9m6 7-2.5 3.5M15 16l2.5 3.5M17 11l4-2"/>'],
 'Tennis de table':['#c12f4c','<path d="M7 15C3 10 5 4 11 2.8c4.8-1 10.7 4.9 9.7 9.7C19.5 18.5 13.5 20.5 9 17l-4.2 4.2-2-2zM5.5 12l6 6"/><circle cx="19.8" cy="19.9" r="2" fill="currentColor"/>'],
 'Tennis':['#507314','<circle cx="12" cy="12" r="9.5"/><path d="M8 3.5A10 10 0 0 1 3.5 16M16 20.5A10 10 0 0 1 20.5 8"/>'],
 'Basketball':['#b7470a','<circle cx="12" cy="12" r="9.5"/><path d="m5.4 5.4 13.2 13.2m0-13.2L5.4 18.6M11 2.6A8 8 0 0 0 21.4 13M2.6 11A8 8 0 0 1 13 21.4"/>'],
 'Rugby':['#7850aa','<g transform="rotate(45 12 12)"><ellipse cx="12" cy="12" rx="6.8" ry="10.8"/><path d="M7 5h10M7 19h10M12 8v8m-2-6h4m-4 4h4"/></g>'],
 'Cyclisme':['#946200','<circle cx="6" cy="16.5" r="4"/><circle cx="18" cy="16.5" r="4"/><path d="M6 16.5 10 9h5m-8-2h4m-1 2 3 7.5h-7M18 16.5 14 5h4"/>'],
 'Natation':['#0769ab','<circle cx="17.5" cy="9" r="2.4"/><path d="m4 14 7-6-4-3 6-2m-2 5 4.5 6M2 15q2.5 3 5 0 2.5 3 5 0 2.5 3 5 0 2.5 3 5 0M2 19q2.5 3 5 0 2.5 3 5 0 2.5 3 5 0 2.5 3 5 0"/>'],
 'Athlétisme':['#874194','<circle cx="16" cy="4" r="2"/><path d="m5 10 3-4 6 2 3 5 4-2M14 8l-4 6 5 2-1 6m-4-8-4 4-4-2"/>'],
 'Formule 1':['#c12f4c','<path d="M4 21V3h16v12H4"/><path fill="currentColor" stroke="none" d="M4 3h4v4H4zm8 0h4v4h-4zM8 7h4v4H8zm8 0h4v4h-4zM4 11h4v4H4zm8 0h4v4h-4z"/>'],
 'Handball':['#12649a','<circle cx="14" cy="5" r="2"/><circle cx="4" cy="4" r="2.5"/><path d="m4 8 2 3 6-2 5 4 4-2M12 9l-2 6 6 1 2 5m-8-6-4 5-4-1"/>'],
 'Golf':['#297445','<path d="M9 19V2l11 4-11 5M5 16a9 3 0 1 0 8-1"/><circle cx="18" cy="13" r="1"/>'],
 'Judo':['#464b98','<path d="m9 3-6 7 3 3 2-2-2 10h12l-2-10 2 2 3-3-6-7zm0 0 5 8m1-8-6 11m-2 0h10m-5 0-2 4m2-4 2 4"/>'],
 'Ski':['#276fa1','<path d="M4 3l14 17q2 2 4-1M20 3 6 20q-2 2-4-1M7 6l-3 2m13-2 3 2"/>'],
 'Biathlon':['#26539a','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>'],
 'Fléchettes':['#bc4229','<path d="M19 11a8.5 8.5 0 1 1-6-6M15 13a4.5 4.5 0 1 1-4-4M10 14 21 3m-6 6V5l4-3v3h3l-3 4z"/>'],
 'Boxe':['#be3544','<path d="M7 17c-4-3-5-9-3-12 2-4 12-4 13 0v5l1-2q3-1 3 2c0 3-2 5-4 7v4H7zm0 0h10m-3-7q-1 3 3 3"/>'],
 'Hockey':['#156597','<path d="m19 2-6 13H4q-3 0-2 4l1 1h9q2 0 3-2l7-15zM7 15v5"/><rect x="17" y="19" width="5" height="2" rx="1"/>'],
 'Volley-ball':['#4c57aa','<circle cx="12" cy="12" r="9.5"/><path d="M12 12 3 9m9 3 7-6m-7 6 2 9M6 4q6 0 9 5m6 3q-2 5-8 5m-6 2q-3-5 0-9"/>'],
 'Baseball':['#ba4029','<circle cx="12" cy="12" r="9.5"/><path d="M5 5q7 7 0 14M19 5q-7 7 0 14M6 10l4-1m-4 5 4 1m4-6 4 1m-4 5 4-1"/>'],
 'Sport':['#8b6422','<path d="M7 3h10v5q0 7-5 7T7 8zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v5m-4 1h8"/>']
};
export function sportFor(...values){
 for(const value of values){
  const found=sportInfo(value);
  if(found.name!=='Sport')return found;
 }
 return sportInfo();
}
export function sportBadge(value){
 const {name}=sportInfo(value);
 const [tint,paths]=marks[name]||marks['Formule 1'];
 return '<span class="sport-badge" style="--sport-tint:'+tint+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>'+name+'</span>';
}
