import { people, openPeople } from './people.js';
import { scrolls } from './scroll.js';
import { factions } from './factions.js';
import { locales } from './locales.js';
const rivers=[[38,38],[58,49],[23,25],[13,86],[71,24],[50,14],[29,53],[10,44],[79,60],[45,24],[92,84],[35,31],[24,69],[65,80],[51,65]];
const gazetteer=[[53,41],[83,43],[16,21],[12,69],[65,21],[89,20],[29,47],[10,43],[61,95],[42,20],[89,95],[83,70],[12,94],[34,95],[37,69]];
const landscape=[[49,32],[77,35],[9,14],[22,51],[51,11],[86,18],[12,31],[28,18],[63,92],[40,23],[89,80],[66,47],[11,83],[46,76],[32,60]];
const paths=Array.from({length:15},(_,i)=>'art/atlas/'+(i<9?'s'+(i+1):'l'+(i-8))+'.webp');
const badge=i=>'art/atlas/b'+(i+1)+'.webp';
const views=Array.from({length:6},(_,i)=>'art/scenery/l'+(i+1)+'.webp');
const places=[...factions,...locales];
export function openAtlas(meta,run,example=false){
 if(document.querySelector('.qy-atlasbook[open]'))return;
 const d=document.createElement('dialog');
 d.className='qy-atlasbook';
 d.setAttribute('aria-label','江湖山河志');
 d.innerHTML=`<header><h2>江湖山河志</h2><button class="ja-rel">势力关系</button><button class="ja-close" autofocus>收卷</button></header>
 <div class="ja-layout">
 <div class="ja-west">
 <div class="ja-weather"><button>山河</button><button>舆图</button><button>晴昼</button><button>秋暮</button><button>雪夜</button><button class="ja-panorama">赏全图</button></div>
 <div class="ja-port"><div class="ja-chart"></div></div>
 <div class="ja-ties" hidden></div>
 <div class="ja-tools"><button class="ja-minus" aria-label="缩小地图">−</button><button class="ja-plus" aria-label="放大地图">＋</button><button class="ja-home">青崖</button><select aria-label="直达地点"></select></div>
 </div>
 <article><header><img class="ja-badge" alt=""><div><small></small><h3></h3></div></header>
 <button class="ja-art" aria-label="放大此景"><img class="ja-scene" alt=""><span>展画</span></button>
 <button class="ja-other" hidden>看旧景</button><p></p><div class="ja-log"></div></article></div>
 <footer><span class="ja-progress"></span>山川方位为示意　·　${example?'交往为示例，未读取游戏存档':'交往取自本脉门史'}</footer>`;
 const q=s=>d.querySelector(s),port=q('.ja-port'),chart=q('.ja-chart'),ties=q('.ja-ties'),menu=q('select');
 const flags=run?.flags || meta?.flags || {};
 const records=p=>Object.entries(p.flags||{}).filter(([k])=>flags[k]).map(([,v])=>v);
 let collected=[];
 if(!example)try{
   const ids=JSON.parse(localStorage.getItem('qingya.scrolls.v1')||'[]');
   if(Array.isArray(ids))collected=scrolls.filter(s=>ids.includes(s.id));
 }catch{}
 let current=0,scale=1,modern=true;
 let positions=rivers;
 const seen=new Set([0]);
 const trails={
   3:'M345 605 Q300 623 308 659 T250 709 L181 767',
   7:'M235 385 Q178 413 208 446 T158 492',
   10:'M1320 581 Q1430 556 1385 654 T1462 760',
   11:'M543 233 L512 262 Q516 289 578 313 L613 325',
   12:'M483 557 L401 587 Q323 577 347 610 L299 647'
 };
 function explore(){
   const active=positions===rivers;
   q('.ja-progress').textContent=active?'已览 '+seen.size+'/15 · 点地名散雾　':'';
   if(!active)return;
   let ink='';
   rivers.forEach(([x,y],i)=>{
     if(!seen.has(i))ink+='<ellipse cx="'+x+'%" cy="'+y+'%" rx="148" ry="105" fill="url(#fog)"/>';
     else if(trails[i])ink+='<path d="'+trails[i]+'" fill="none" stroke="#a82f1b" stroke-width="5" stroke-dasharray="5 9" stroke-linecap="round"/>';
   });
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024"><defs><radialGradient id="fog"><stop stop-color="#fff9e9" stop-opacity=".94"/><stop offset="1" stop-color="#fff9e9" stop-opacity="0"/></radialGradient></defs>'+ink+'</svg>';
   chart.style.setProperty('--tracks','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
 }
 const maps=['art/scenery/rivers.webp','art/scenery/woodcut.webp','art/atlas/map.webp','art/scenery/autumn.webp','art/scenery/winter.webp'];
 const choices=Array.from(q('.ja-weather').children).slice(0,5);
 function paint(n){
   const next=n===0?rivers:n===1?gazetteer:landscape;
   chart.classList.toggle('ja-print',n<=1);chart.classList.toggle('ja-rivers',n===0);
   if(next!==positions){
     positions=next;
     Array.from(chart.children).forEach((pin,i)=>locate(pin,i));
     center();
   }
   explore();
   chart.style.backgroundImage='url("'+maps[n]+'")';
   choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
   q('.ja-panorama').onclick=()=>enlarge(maps[n],'江湖山河志 · '+choices[n].textContent);
 }
 choices.forEach((b,i)=>b.onclick=()=>paint(i));
 paint(0);
 function scene(){
   q('.ja-other').hidden=current<9;
   q('.ja-other').textContent=modern?'看旧景':'看新景';
   q('.ja-scene').src=modern&&current>=9?views[current-9]:paths[current];
 }
 q('.ja-other').onclick=()=>{modern=!modern;scene()};
 function locate(pin,i){
   pin.style.left=positions[i][0]+'%';
   pin.style.top=positions[i][1]+'%';
 }
 function center(){
   const [x,y]=positions[current];
   port.scrollLeft=chart.offsetWidth*x/100-port.clientWidth/2;
   port.scrollTop=chart.offsetHeight*y/100-port.clientHeight/2;
 }
 function pick(i){
   current=i;seen.add(i);explore();
   const place=places[i],isSect=i<9;
   menu.value=String(i);
   q('h3').textContent=place.name;
   q('small').textContent=isSect?'门派驻地':'山河风物';
   q('.ja-badge').hidden=!isSect;
   if(isSect)q('.ja-badge').src=badge(i);
   scene();q('.ja-scene').alt=place.name;
   q('article p').textContent=place.desc;
   const log=q('.ja-log');log.textContent='';
   if(isSect){
     const lines=records(place);
     const count=people.filter(p=>p.sect===place.name).length;
     if(count){
       const b=document.createElement('button');b.className='rw-sect';b.textContent='门下人物 · '+count;
       b.onclick=()=>openPeople(place.name,null,example);log.append(b);
     }
     const heading=document.createElement('b');heading.textContent=i?'与青崖的往来':'本门旧事';log.append(heading);
     for(const line of lines.length?lines:['尚无可查记录。']){const el=document.createElement('p');el.textContent=line;log.append(el);}
   }
   for(const row of [chart,ties])Array.from(row.children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i?'true':'false'));
   const plates=collected.filter(s=>place.ids.includes(s.id));
   if(plates.length){
     const h=document.createElement('b');h.textContent='画录回看';log.append(h);
     for(const s of plates){
       const b=document.createElement('button');b.textContent=s.title;
       b.onclick=()=>enlarge(s.src,s.title);log.append(b);
     }
   }
   q('article').scrollTop=0;
   if(!port.hidden)center();
 }
 places.forEach((p,i)=>{
   const pin=document.createElement('button');
   pin.className='ja-pin'+(i>=9?' ja-local':'');
   locate(pin,i);
   if(i<9){const im=new Image();im.src=badge(i);im.alt='';pin.append(im);}
   pin.append(p.name);pin.onclick=()=>pick(i);chart.append(pin);
   menu.add(new Option(p.name,String(i)));
   if(i<9){
     const b=document.createElement('button'),im=new Image(),label=document.createElement('span');
     im.src=badge(i);im.alt='';label.textContent=records(p).length+' 则';
     b.append(im,p.name,label);b.onclick=()=>pick(i);ties.append(b);
   }
 });
 function resize(){
   chart.style.width=Math.round(Math.max(port.clientWidth,700)*scale)+'px';
   chart.style.height=Math.round(chart.offsetWidth*2/3)+'px';center();
   q('.ja-minus').disabled=scale<=1;q('.ja-plus').disabled=scale>=2;
 }
 function mode(rel){
   q('.ja-weather').hidden=rel;port.hidden=rel;ties.hidden=!rel;q('.ja-tools').hidden=rel;
   q('.ja-rel').textContent=rel?'返回地图':'势力关系';
   if(!rel)resize();
   pick(rel&&current>=9?0:current);
   if(rel)ties.children[current].scrollIntoView({block:'nearest'});
 }
 q('.ja-rel').onclick=()=>mode(ties.hidden);
 q('.ja-minus').onclick=()=>{scale=Math.max(1,scale-.5);resize()};
 q('.ja-plus').onclick=()=>{scale=Math.min(2,scale+.5);resize()};
 q('.ja-home').onclick=()=>{scale=1;resize();pick(0)};
 menu.onchange=()=>pick(Number(menu.value));
 q('.ja-close').onclick=()=>d.close();
 q('.ja-art').onclick=()=>enlarge(q('.ja-scene').src,places[current].name);
 function enlarge(src,name){
   const full=document.createElement('dialog');full.className='ja-full';
   const im=new Image(),b=document.createElement('button');im.src=src;im.alt=name;b.textContent='收画';
   full.append(im,b);full.onclick=()=>full.close();full.onkeydown=e=>e.stopPropagation();
   full.onclose=()=>full.remove();document.body.append(full);full.showModal();
 };
 d.onkeydown=e=>e.stopPropagation();
 const refit=()=>{if(!port.hidden)resize()};
 d.onclose=()=>{window.removeEventListener('resize',refit);d.remove()};
 document.body.append(d);d.showModal();resize();pick(0);
 window.addEventListener('resize',refit);
}
