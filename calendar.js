// Exporte une copie ponctuelle. L'agenda du téléphone gère le rappel, même
// lorsque la PWA est fermée. Ne jamais programmer une heure approximative.
export function canSchedule(item,now=new Date()){
 return item.status==='À venir'&&item.datePrecision==='heure'&&!item.origin?.retained&&
  !item.isCompetition&&!item.approximate&&!item.live&&!item.pendingResult&&!item.finished&&
  Date.parse(item.date)>now.getTime();
}
const utc=date=>new Date(date).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
const text=value=>String(value).replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/([,;])/g,'\\$1');
// RFC 5545 : pliage à 75 octets, sans couper les caractères UTF-8.
function fold(line){
 let bytes=0,out='';
 const encoder=new TextEncoder();
 for(const char of line){
  const n=encoder.encode(char).length;
  if(bytes+n>75){out+='\r\n ';bytes=1;}
  out+=char;bytes+=n;
 }
 return out;
}
export function eventCalendar(item,now=new Date()){
 if(!canSchedule(item,now))return null;
 const title=text(item.title);
 const note=[item.competition,item.round,'Horaire à vérifier dans L’Épique.'].filter(Boolean).join(' · ');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//L Epique//Agenda//FR','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:'+encodeURIComponent(item.key)+'@lepique.local','DTSTAMP:'+utc(now),
  'DTSTART:'+utc(item.date),'SUMMARY:'+title,'DESCRIPTION:'+text(note),
  'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM',
  'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
}
export function downloadEvent(item){
 const data=eventCalendar(item);
 if(!data)return;
 const url=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));
 const a=document.createElement('a');
 a.href=url;a.download='lepique-'+item.day+'.ics';
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
