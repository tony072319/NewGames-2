import {peopleA} from './peopleA.js';
import {peopleB} from './peopleB.js';
import {peopleC} from './peopleC.js';
import {peopleD} from './peopleD.js';
import {portrait} from './life.js';
import {scrolls} from './scroll.js';
import {faceOf} from './art.js';

export const people=[...peopleB,...peopleA,...peopleC,...peopleD];
// 同一个人只用一张脸：有旧立绘的七人，人物志、案头都用立绘
for(const p of people){const f=faceOf(p.name);if(f)p.src=f;}
const key='qingya.people.v1';
const read=k=>{try{const a=JSON.parse(localStorage.getItem(k));if(Array.isArray(a))return a;}catch{}return [];};
const seen=new Set(read(key));
export function actors(c){
  if(!c || (c.old && c.again?.text))return [];
  return people.filter(p=>p.ids.includes(c.id));
}
export function encounter(c){
  if(!actors(c).length||seen.has(c.id))return;
  seen.add(c.id);
  try{localStorage.setItem(key,JSON.stringify([...seen]));}catch{}
}
export function faceFor(c){
  const a=actors(c);
  return a.length ? (portrait(c.id) || (a.length===1 ? a[0].src : '')) : '';
}
export function openPeople(sect='',card=null,preview=false){
  const d=document.createElement('dialog');
  d.className='rw-book';d.setAttribute('aria-label','江湖人物志');
  d.innerHTML=`<header><h2>江湖人物志</h2><span></span><button autofocus>合卷</button></header>
    <nav><input type="search" placeholder="搜姓名、身份" aria-label="搜姓名、身份"><select aria-label="按门派筛选"><option value="">全部门派</option></select><button type="button">已遇</button></nav>
    <div class="rw-body"><article><button class="rw-zoom" aria-label="放大肖像"><img class="rw-face" alt=""></button>
    <div><small></small><h3></h3><b></b><p></p><div class="rw-more"></div></div></article>
    <div class="rw-list"></div></div>`;
  const q=s=>d.querySelector(s),list=q('.rw-list'),filter=q('select'),search=q('input'),met=q('nav button');
  const pages=new Set(preview?[]:read('qingya.scrolls.v1'));
  const known=id=>!preview&&(seen.has(id)||pages.has(id));
  // 没遇到的人：黑影、无名，读到相关的事以后才亮
  const lit=p=>preview||p.ids.some(known);
  let chosen=actors(card).find(p=>peopleD.includes(p))||actors(card)[0],only=false;
  for(const name of new Set(people.map(p=>p.sect)))filter.add(new Option(name,name));
  filter.value=sect;
  function large(src,caption){
    const f=document.createElement('dialog');f.className='rw-full';
    const im=new Image(),close=document.createElement('button');
    im.src=src;im.alt=caption;close.textContent=caption+' · 收画';
    f.append(im,close);f.onclick=()=>f.close();f.onkeydown=e=>e.stopPropagation();f.onclose=()=>f.remove();document.body.append(f);f.showModal();
  }
  function select(p){
    chosen=p;
    q('article').hidden=!p;
    if(!p)return;
    [...list.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.src===p.src)));
    const ids=p.ids.filter(known);
    const src=card&&peopleD.includes(p)&&p.ids.includes(card.id)&&portrait(card.id)||p.src;
    const face=q('.rw-face'),on=lit(p);
    face.src=src;face.alt=on?p.name:'未遇之人';face.classList.toggle('rw-dark',!on);
    q('.rw-zoom').disabled=!on;
    q('.rw-zoom').onclick=()=>on&&large(face.src,p.name);
    q('small').textContent=p.sect+(preview?'':' · '+(ids.length?'已遇 '+ids.length+' 则':'未遇'));
    q('h3').textContent=on?p.name:'？？？';q('article b').textContent=on?p.role:'';
    q('article p').textContent=on?p.bio:'还未相遇。读到相关的事以后，这里会亮起来。';
    const links=q('.rw-more');links.textContent='';
    if(!on){q('article').scrollTop=0;return;}
    const extra=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;links.append(b)};
    const stages=[...new Set((!peopleD.includes(p)?[]:preview?p.ids:ids).map(portrait).filter(s=>s&&s.includes('art/life/')))].sort();
    if(stages.length)for(const path of stages)extra(['','初见','经年','暮年'][Number(path.slice(-6,-5))],()=>{face.src=path});
    for(const s of scrolls.filter(s=>pages.has(s.id)&&p.ids.includes(s.id)))extra('画 · '+s.title,()=>large(s.src,s.title));
    q('article').scrollTop=0;
  }
  function draw(){
    const term=search.value.trim();
    const choices=people.filter(p=>(!filter.value||filter.value===p.sect)&&(!only||p.ids.some(known))&&(lit(p)?p.name+p.role+p.sect:p.sect).includes(term));
    q('header span').textContent=preview?choices.length+' / '+people.length:'已见 '+people.filter(lit).length+' / 共 '+people.length;
    list.textContent='';
    for(const p of choices){
      const b=document.createElement('button'),im=new Image();im.src=p.src;im.alt='';b.dataset.src=p.src;
      if(!lit(p)){b.className='rw-dark';b.setAttribute('aria-label','未遇之人 · '+p.sect);}
      b.append(im,lit(p)?p.name:'？？？');b.onclick=()=>select(p);list.append(b);
    }
    if(!choices.length)list.textContent=only?'还未相遇。读过相关剧情后，再来翻阅。':'没有找到，试试别的名字或门派。';
    select(choices.includes(chosen)?chosen:choices[0]);list.scrollTop=0;
  }
  q('header button').onclick=()=>d.close();search.oninput=filter.onchange=draw;
  met.hidden=preview;met.setAttribute('aria-pressed','false');
  met.onclick=()=>{only=!only;met.setAttribute('aria-pressed',String(only));draw()};
  d.onkeydown=e=>e.stopPropagation();d.onclose=()=>d.remove();
  document.body.append(d);draw();d.showModal();
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
