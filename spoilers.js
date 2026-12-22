// Les cartes masquées ne contiennent ni le texte sensible ni son URL.
// Seule la préférence est persistante. Les révélations sont propres à la vue courante.
export function spoilerGuard(esc){
 const revealed=new Set(),ids=new Map();
 let current='';
 return {
  reset(){revealed.clear();ids.clear();},
  view(scope){if(current!==scope){this.reset();current=scope;}},
  reveal(id){if(Number.isInteger(id)&&id>=0&&id<ids.size)revealed.add(id);},
  id(key){if(!ids.has(key))ids.set(key,ids.size);return ids.get(key);},
  cover(key,title,meta,action,render){
   const id=this.id(key);
   if(revealed.has(id))return '<div class="revealed" tabindex="-1" data-visible="'+id+'">'+render()+'</div>';
   return '<button type="button" class="spoiler" data-reveal="'+id+'">'
    +'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M9 5.4A10 10 0 0 1 12 5c6 0 10 7 10 7a19 19 0 0 1-3.1 3.9M6 6.9A21 21 0 0 0 2 12s4 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
    +'<span><strong>'+esc(title)+'</strong><small>'+esc(meta)+'</small></span>'
    +'<b>'+esc(action)+'</b></button>';
  }
 };
}
