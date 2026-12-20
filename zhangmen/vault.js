import { books } from './books.js';
import { arms } from './arms.js';
import { meds } from './meds.js';
import { tokens } from './tokens.js';

const groups=[books,arms,meds,tokens];
const headings=['经卷','兵器法宝','丹药','信物'];
const all=groups.flat();
const pill=meds.find(o=>o.name==='破境丹');
const key='qingya.objects.v1';
function records(k) {
  try {const ids=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(ids)?ids:[];}catch{return [];}
}
const seen=new Set([...records(key),...records('qingya.scrolls.v1')]);
const matches=(o,id)=>o.ids?.includes(id);
export function noteItem(id){
  if(!id || seen.has(id) || !all.some(o=>matches(o,id)))return;
  seen.add(id);
  try{localStorage.setItem(key,JSON.stringify([...seen]));}catch{}
}
export function objectPic(k){
  const o=k==='pill' ? pill : all.find(x=>x.relic===k);
  return o ? '<img class="qv-pic" src="'+o.src+'" alt="">' : '';
}
export function openVault(meta,run,initial=0){
  const d=document.createElement('dialog');
  d.className='qy-viewer qy-vaultbook';
  d.setAttribute('aria-label','青崖百物志');
  d.innerHTML='<header><h2>青崖百物志</h2><span class="qv-count"></span><button autofocus>合册</button></header><nav></nav><section><article><img alt=""><div><small></small><h3></h3><p></p></div></article><div class="qv-grid"></div></section>';
  const get=s=>d.querySelector(s),nav=get('nav'),grid=get('.qv-grid');
  const held=new Set(run?.relics||meta?.relics||[]);
  // 见过、传承过、背包里有，才算得见；没见过的黑影、无名
  const lit=o=>(o.relic && held.has(o.relic)) || (o===pill && run?.pills>0) || o.ids?.some(id=>seen.has(id));
  function state(o){
    if(o.relic && held.has(o.relic))return '传家之物 · 已传承';
    if(o===pill && run?.pills>0)return '背包 · '+run.pills+' 颗';
    return lit(o) ? '剧情中见过' : headings[group]+' · 未得';
  }
  get('.qv-count').textContent='已见 '+all.filter(lit).length+' / 共 '+all.length;
  let group,index;
  function select(i){
    index=i;
    const item=groups[group][i];
    const on=lit(item);
    get('article img').src=item.src;get('article img').alt=on?item.name:'尚未得见';
    get('article img').classList.toggle('qv-dark',!on);
    get('h3').textContent=on?item.name:'？？？';
    get('p').textContent=on?item.desc:'尚未得见。剧情里遇到以后，这里会亮起来。';
    get('small').textContent=state(item);
    [...grid.children].forEach((el,k)=>el.setAttribute('aria-pressed',i===k));
    get('section').scrollTop=0;
  }
  function change(g){
    group=g;
    [...nav.children].forEach((el,k)=>el.setAttribute('aria-pressed',k===g));
    grid.textContent='';
    groups[g].forEach((o,i)=>{
      const b=document.createElement('button'),im=new Image();
      im.src=o.src;im.alt='';b.append(im,lit(o)?o.name:'？？？');b.onclick=()=>select(i);grid.append(b);
      if(!lit(o)){b.className='qv-dark';b.setAttribute('aria-label','尚未得见');}
    });
    select(0);
  }
  headings.forEach((h,i)=>{const b=document.createElement('button');b.textContent=h;b.onclick=()=>change(i);nav.append(b);});
  d.onkeydown=e=>{
    e.stopPropagation();
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const n=groups[group].length;
      select((index+(e.key==='ArrowRight'?1:n-1))%n);
      grid.children[index].focus({preventScroll:true});
    }
  };
  get('header button').onclick=()=>d.close();
  d.onclose=()=>d.remove();
  document.body.append(d);change(initial);d.showModal();
}
