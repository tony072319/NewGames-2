// 看旧版的帖子：node zhangmen2/tools/old.mjs 帖子id 或 前缀* （fx：l 灵石 p 弟子 m 名声 d 道心 x 修为；✗ 是办砸）
const B = new URL('../../zhangmen/', import.meta.url).href;
const T=await import(B+'content.js'),C=await import(B+'cards.js'),E=await import(B+'engine.js');
export const D=E.withAfter([...C.CARDS,...T.EXTRA],T.AFTER); export const BY=Object.fromEntries(D.map(c=>[c.id,c])); export {E};
const fx=(o)=>o?Object.entries(o).map(([k,v])=>k+(v>0?'+':'')+v).join(' '):'';
export const show=(c)=>{ if(!c) return '（没有）'; const L=[`# ${c.id} 【${c.who}】${c.brief||''}  ${c.hook?'钩：'+c.hook:''} req:${JSON.stringify(c.req)}${c.next?' next':''}`];
 for(const p of c.pages||[])L.push('  页：'+p); L.push('  '+(c.pages?.length&&c.pages[c.pages.length-1]===c.text?'':'文：'+c.text)); if(c.heart)L.push('  心：'+c.heart);
 for(const k of E.optKeys(c)){const o=E.optOf(c,k); if(!o)continue; L.push(`  [${k}] ${o.label}  (${fx(o.fx)})${o.wish?' wish'+o.wish:''}${o.kind?' '+o.kind:''}${o.set?' set:'+JSON.stringify(o.set):''}${o.arcEnd?' 结局:'+o.arcEnd:''}${o.dao?' '+o.dao:''}`); L.push('     → '+[].concat(o.after||[]).join('｜')); if(o.fail)L.push(`     ✗${o.fail.odds??''} (${fx(o.fail.fx)}) `+[].concat(o.fail.after||[]).join('｜'));}
 return L.join('\n');};
if(process.argv[1]&&process.argv[1].endsWith('old.mjs')){for(const id of process.argv.slice(2)){const m=id.endsWith('*')?D.filter(c=>c.id.startsWith(id.slice(0,-1))):[BY[id]];for(const c of m)console.log(show(c)+'\n');}}
