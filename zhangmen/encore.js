import { dramaA } from './dramaA.js';
import { dramaB } from './dramaB.js';
import { dramaC } from './dramaC.js';
import { playDrama } from './theatre.js';
import { tour } from './chambers.js';
export const plays=new Map([...dramaA,...dramaB,...dramaC].map(p=>[p.id,p]));
export function setupExtras(dialog) {
 const footer=dialog.querySelector('footer');
 const make=(cls,label)=>{
   const b=document.createElement('button');b.type='button';b.className=cls;b.hidden=true;
   b.textContent=label;b.setAttribute('aria-haspopup','dialog');
   footer.insertBefore(b,footer.querySelector('.qy-zoom'));return b;
 };
 const drama=make('qy-drama','演出'),halls=make('qy-halls','入山');
 return (id,gate)=>{
   const play=plays.get(id);
   drama.hidden=!play;drama.onclick=play ? ()=>playDrama(play) : null;
   halls.hidden=!gate;halls.onclick=gate ? ()=>tour(gate.dataset) : null;
 };
}
