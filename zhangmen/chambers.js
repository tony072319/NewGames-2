export const halls=[
 ['议事堂','','案头一叠朱签，等掌门批完这一季的事。'],
 ['丹房','dan','弟子看守炉火。每添一层，开炉的花费就少一些。'],
 ['藏经阁','cang','弟子抄经，掌门静修。每添一层，修行就快一些。'],
 ['门房','gate','来客在此通名。山门修得越稳，离开的弟子越少。'],
 ['灵田','field','石渠引山泉入田，每季收成记入账中。'],
 ['祖师堂','','历代掌门的牌位，朝着同一座青山。']
];
export function tour(levels) {
 const d=document.createElement('dialog');
 d.className='qy-viewer qy-hallbook';
 d.setAttribute('aria-label','青崖六景');
 d.innerHTML='<header><h2>青崖六景</h2><button autofocus>出门</button></header><article><img alt=""><p></p><button class="qv-link" hidden></button></article><nav aria-label="选择去处"></nav>';
 const img=d.querySelector('img'),nav=d.querySelector('nav');
 let active=0;
 function visit(i) {
   active=i;
   const entry=d.querySelector('.qv-link');
   entry.hidden=i===0 || i===3;
   entry.className='qv-link '+(i===5?'qy-shrine':'qy-vault');
   entry.dataset.group=i===2?'0':'2';
   entry.textContent=i===5?'查阅历代掌门':i===2?'翻阅经卷':'翻阅药谱';
   const [title,key,desc]=halls[i],lv=Number(levels[key])||0;
   img.src='art/hall/'+(i+1)+'.webp'; img.alt=title;
   d.querySelector('h2').textContent=title+(key ? ' · '+(lv ? ['','一','二','三'][lv]+'层' : '未建图样') : '');
   d.querySelector('p').textContent=desc;
   Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 }
 halls.forEach(([title],i)=>{
   const button=document.createElement('button');
   button.textContent=title;button.onclick=()=>visit(i);nav.append(button);
 });
 d.querySelector('header button').onclick=()=>d.close();
 d.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();visit((active+(e.key==='ArrowLeft'?5:1))%6);nav.children[active].focus();
   }
 };
 d.onclose=()=>d.remove();
 document.body.append(d);visit(0);d.showModal();
}
