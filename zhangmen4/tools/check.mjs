// 快版内容检查：node zhangmen4/tools/check.mjs [rv1|rv2|rv3|cards|nian|bout|jing]（不写就全查）。有 ERROR 就要改到 0。
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const T = new URL('../', import.meta.url), Z = new URL('../../zhangmen/', import.meta.url);
const get = (f) => import(new URL(f, T));
const only = process.argv[2] || '';
const { DECK, CHORES } = await get('deck.js'); // 牌堆读得进来：FIX 里要换的旧句子都还在
const { SECTS, BOUT_WHO, GUESTS } = await get('sects.js');
const { JING } = await get('yishi.js');
const { NIAN } = await get('nian.js');
const { BAO } = await get('bao.js');
const { WORKS } = await get('works.js');
const { MORE } = await get('cards.js');
const { FORTES } = await get('seat.js');
const { FIRST_HEIR, optKeys, optOf } = await get('engine.js');
const { SEASONAL } = await import(new URL('art.js', Z));
const RV = {}; for (const n of [1, 2, 3]) RV['rv' + n] = (await get(`rv${n}.js`))['RV' + n];
let bad = 0, warns = 0;
const err = (w, m) => { bad++; console.log(`ERROR ${w}: ${m}`); }, warn = (w, m) => { warns++; console.log(`warn  ${w}: ${m}`); };
const len = (t) => [...String(t || '')].length;
const DAOS = ['ren', 'ying', 'jing', 'yin'], KINDS = ['fight', 'talk', 'money', 'people', 'mind'];
const HEIR = ['沈砚', '阿蘅', '陆青', '小满', '谢孤', '松月', '阮迟', '甘有余', '骆檀', '殷穗', '龚亮', '邬念', '晏铮', '俞小鹊', '裴若水'];
const BAN = /仿佛|似乎|不禁|心中一凛|嘴角|宛如|犹如|恍若|不由得|一丝|不是[^，。]{1,14}，(?:而)?是|！|——|…{1,2}[^”]|淡淡|缓缓|微微一笑|意味深长|空气|瞬间|时间仿佛|命运/;
const MODERN = /分钟|小时|公里|米远|效率|计划|系统|状态|压力|情绪|能量|模式|概率|几率|数据|OK|资源|机会成本|流程/;
const CN = { 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const cn = (t) => (t.length === 1 ? CN[t] : t[0] === '十' ? 10 + (CN[t[1]] || 0) : t.endsWith('十') ? CN[t[0]] * 10 : NaN);
const FX = { l: 30, p: 10, m: 10, d: 8, x: 12 };
const words = (w, t) => { const a = String(t || '').match(BAN); if (a) err(w, `有套话或不许用的写法“${a[0]}”`); const b = String(t || '').match(MODERN); if (b) err(w, `有现代词“${b[0]}”`); };
const range = (w, t, a, b, hard = false) => { const n = len(t); if (n < a || n > b) (hard ? err : warn)(w, `${n} 字，要 ${a}–${b} 字`); };
const fxOk = (w, fx) => { for (const [k, v] of Object.entries(fx || {})) { if (!(k in FX)) err(w, `fx 键 ${k} 不认识`); else if (!Number.isInteger(v) || Math.abs(v) > FX[k]) err(w, `fx.${k}=${v} 不在 ±${FX[k]} 里`); } };
const doOk = (w, D) => { for (const [k, v] of Object.entries(D || {})) { if (k === 'foe' || k === 'buff') { if (!Number.isInteger(v) || !v || Math.abs(v) > 9) err(w, `do.${k}=${v}，写 ±3 到 ±9`); } else if (k === 'guest') { if (v !== 1) err(w, 'do.guest 只写 1'); } else err(w, `do.${k} 不认识（对头帖只用 foe、buff、guest）`); } };
// 人数写在字里的，跟 fx.p 对得上
const people = (w, t, p) => { const m = [...String(t || '').matchAll(/([一两二三四五六七八九十]{1,3})个(?:弟子|人)(?:[^，。]{0,8})(下了山|走了|跑了|留下来|留了下来|拜师|入门|没回来|散了)/g)]; for (const x of m) { const n = cn(x[1]); if (n && Math.abs(p || 0) !== n) warn(w, `字里写着“${x[0]}”，fx.p 是 ${p || 0}`); } };
function side(w, o, c) {
  if (!o) return err(w, '没写');
  range(w + '.label', o.label, 2, 13, true); words(w, o.label + o.after + (o.fail?.after || ''));
  if (!DAOS.includes(o.dao)) err(w, `dao=${o.dao}`); if (!KINDS.includes(o.kind)) err(w, `kind=${o.kind}`);
  if (o.v2 !== true) err(w, '要写 v2: true');
  range(w + '.after', o.after, 26, 110); fxOk(w, o.fx); doOk(w, o.do); people(w, o.after, o.fx?.p);
  if (!Object.keys(o.fx || {}).length && !o.do) err(w, '批了什么动静也没有');
  const good = Object.values(o.fx || {}).some((v) => v > 0) || (o.do?.foe || 0) < 0 || (o.do?.buff || 0) > 0 || o.do?.guest, cost = Object.values(o.fx || {}).some((v) => v < 0) || (o.do?.foe || 0) > 0 || (o.do?.buff || 0) < 0;
  if (!good) warn(w, '只有坏处，没人会选'); if (!cost && !o.fail) warn(w, '只有好处，又不会办砸');
  if (o.fail) { range(w + '.fail.after', o.fail.after, 22, 110); fxOk(w + '.fail', o.fail.fx); doOk(w + '.fail', o.fail.do); people(w + '.fail', o.fail.after, o.fail.fx?.p); if (o.fail.odds !== undefined && (o.fail.odds < 0.45 || o.fail.odds > 0.8)) err(w, `fail.odds=${o.fail.odds}，写 0.5–0.75`); if (!Object.keys(o.fail.fx || {}).length && !o.fail.do) err(w, '办砸了也没有动静'); }
  for (const k of Object.keys(o)) if (!['label', 'dao', 'kind', 'v2', 'fx', 'do', 'after', 'fail', 'aff'].includes(k)) err(w, `不认识的字段 ${k}`);
}
const ids = new Set();
function card(c, rival) {
  const w = c.id || '（没有 id）';
  if (ids.has(c.id)) err(w, 'id 重复'); ids.add(c.id);
  for (const k of ['id', 'who', 'hook', 'brief', 'heart', 'text', 'pic', 'left', 'right']) if (!c[k]) err(w, `缺 ${k}`);
  range(w + '.hook', c.hook, 4, 16, true); range(w + '.brief', c.brief, 4, 15, true); range(w + '.heart', c.heart, 15, 62); range(w + '.text', c.text, 45, 135);
  words(w, [c.who, c.hook, c.brief, c.heart, c.text].join('\n'));
  if (c.pic && !fs.existsSync(new URL(`art/${c.pic}.webp`, Z))) err(w, `没有图 art/${c.pic}.webp`);
  const os = optKeys(c).map((k) => [k, optOf(c, k)]); if (os.length < 3 || os.length > 4) err(w, `批语 ${os.length} 句，要 3 句（最多 4 句）`);
  if (new Set(os.map(([, o]) => o?.dao)).size < os.length) warn(w, '有两句批语 dao 一样'); if (!os.some(([, o]) => o?.fail)) warn(w, '没有一句会办砸');
  for (const [k, o] of os) side(`${w}.${k}`, o, c);
  if (!rival) return;
  const sn = SEASONAL[c.pic]; if (sn && !sn.includes(1) && !sn.includes(2)) err(w, `图 ${c.pic} 是春天或冬天的景，对头帖只在夏、秋出`);
  const all = JSON.stringify(c); for (const n of HEIR) if (all.includes(n) && !(c.also || []).length) err(w, `写了弟子“${n}”：掌门可能就是这个人，别写名册上的人`);
  if (!['pre', 'won', 'lost'].includes(c.rs)) err(w, `rs=${c.rs}`); if (c.rv && !SECTS[c.rv]) err(w, `rv=${c.rv} 不是十二家里的`);
  if (!c.rv && !all.includes('{rival}')) warn(w, '没写 rv，正文里也没有 {rival}'); if (c.rv && c.once !== true) err(w, '写了 rv 的要 once: true');
  if (c.rs !== 'pre' && os.some(([, o]) => o?.do) === false) { /* 赛后帖可以不动下一回 */ } if (c.rs === 'pre' && os.filter(([, o]) => o?.do || o?.fail?.do).length < 2) err(w, '赛前帖至少两句批语要动下回论剑会（do）');
  if (/雪|桃花|梅花|年夜|过年|开春/.test(c.text)) warn(w, '只在夏、秋出场，别写雪和春天的花');
}
const want = (k) => !only || only === k;
if (want('cards')) for (const c of MORE) card(c, false);
for (const [k, l] of Object.entries(RV)) if (want(k)) { for (const c of l) card(c, true); if (only) console.log(`${k}：${l.length} 张`); }
if (!only) for (const id of Object.keys(SECTS)) for (const rs of ['pre', 'won']) if (!Object.values(RV).flat().some((c) => c.rv === id && c.rs === rs)) warn('对头帖', `${SECTS[id].name} 还没有 ${rs}`);
if (want('bout')) { for (const [id, b] of Object.entries(BOUT_WHO)) { if (!FORTES[id]) err('BOUT_WHO.' + id, '没有这个弟子'); for (const k of ['win', 'lose']) { if ((b[k] || []).length < 2) warn(`BOUT_WHO.${id}.${k}`, '不到两句'); for (const t of b[k] || []) { range(`BOUT_WHO.${id}.${k}`, t, 10, 46); words(`BOUT_WHO.${id}.${k}`, t); } } } for (const id of Object.keys(FORTES)) if (!BOUT_WHO[id]) warn('BOUT_WHO', `${id} 还没写`); }
if (want('jing')) for (const [k, J] of Object.entries(JING)) for (const t of [].concat(J.line)) { range('JING.' + k, t, 8, 26); words('JING.' + k, t); }
if (want('nian')) { NIAN.forEach((n, i) => { const w = `NIAN[${i}] ${String(n.t).slice(0, 10)}`; range(w, n.t, 14, 52); words(w, n.t); if (n.bao && !BAO[n.bao]) err(w, `没有宝贝 ${n.bao}`); if (n.work && !WORKS[n.work]) err(w, `没有大工程 ${n.work}`); if (n.jing && !JING[n.jing]) err(w, `没有年景 ${n.jing}`); for (const k of Object.keys(n)) if (!['who', 't', 'req', 'bao', 'work', 'jing', 'shop', 'seat', 'bi', 'first', 'also'].includes(k)) err(w, `不认识的字段 ${k}`);
  for (const [nm, id] of Object.entries({ 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song', 阮迟: 'g2ruan', 甘有余: 'g2gan', 骆檀: 'g2luo', 殷穗: 'g3sui', 龚亮: 'g3liang', 邬念: 'g3nian', 晏铮: 'g4zheng', 俞小鹊: 'g4que', 裴若水: 'g4ruo' })) if (n.t.includes(nm) && !n.req?.dis?.[id]) err(w, `写了${nm}，要加 req.dis.${id}（人在门里才出）`); }); if (only) console.log(`nian：${NIAN.length} 句`); }
// 每个脚本的语法：main.js 只在浏览器里跑，重名、漏括号这种错别处查不出来
if (!only) for (const f of fs.readdirSync(T).filter((x) => x.endsWith('.js'))) {
  const r = spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: fs.readFileSync(new URL(f, T)), encoding: 'utf8' });
  if (r.status !== 0) err(f, (r.stderr || '').split('\n').find((x) => /Error/.test(x)) || '语法不对');
}
// 排出来的字：一段引文不从当中拆成两行，也没有以标点开头的行
if (!only) {
  const { typeset } = await get('typeset.js');
  const rows = (h) => h.replace(/<\/p>|<\/span>(?=<span class="ts-ln">|<\/p>)/g, '\n').replace(/<[^>]+>/g, '').split('\n').map((x) => x.trim()).filter(Boolean);
  const see = (o, k, id) => {
    if (typeof o === 'string') { if (['text', 'after', 'pages', 'again'].includes(k)) for (const r of rows(typeset(o, k === 'after' ? 'after' : 'card'))) { const n = (c) => r.split(c).length - 1; if (n('“') !== n('”')) err(id, `引文拆成了两行：${r.slice(0, 30)}`); else if (/^[，、；。：]/.test(r)) err(id, `有一行以标点开头：${r.slice(0, 30)}`); } }
    else if (Array.isArray(o)) o.forEach((x) => see(x, k, id));
    else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) see(v, kk, o.id || id);
  };
  see(DECK, '', ''); see(CHORES, '', '');
}
// 减字的稿子（short.js）：对着没减的那份看。灵石的数目、占位不能少，不能多出人名，不许用的写法一样不许用
{
  const { SHORT } = await get('short.js'), { WHOLE } = await get('deck.js'), { SAYS_L } = await get('engine.js');
  const W = new Map(WHOLE.map((c) => [c.id, c])), fl = (x) => (Array.isArray(x) ? x.join('') : x || ''), GOLD = new RegExp(SAYS_L.source, 'g');
  for (const [id, v] of Object.entries(SHORT)) {
    const c = W.get(id); if (!c) { err(`short.js ${id}`, '没有这张帖子'); continue; }
    for (const [p, t] of Object.entries(v)) {
      const w = `short.js ${id}.${p}`, [k, z] = p.split('.'), o = p === 'text' ? null : optOf(c, k), a = fl(p === 'text' ? c.text : z ? o?.fail?.after : o?.after), b = fl(t);
      if (!a) { err(w, '没有这一段'); continue; }
      if (len(b) >= len(a)) warn(w, `${len(a)} 字改成 ${len(b)} 字，没减`); if (p !== 'text' && !Array.isArray(t) && len(b) > 106) warn(w, `${len(b)} 字，过一百的分两页`);
      if (!BAN.test(a)) words(w, b); for (const m of [...(a.match(GOLD) || []), ...(a.match(/\{[^}]+\}/g) || [])]) if (!b.includes(m)) err(w, `少了“${m}”`);
      if (SAYS_L.test(a) !== SAYS_L.test(b)) err(w, '写没写灵石数目，跟原来不一样'); for (const n of HEIR) if (b.includes(n) && !JSON.stringify(c).includes(n)) err(w, `多出了${n}`);
      if ((b.match(/“/g) || []).length !== (b.match(/”/g) || []).length) err(w, '引号不成对');
    }
  }
}
if (!only) { const pics = [...DECK].filter((c) => c.pic && !fs.existsSync(new URL(`art/${c.pic}.webp`, Z))); for (const c of pics) err(c.id, '没有图 ' + c.pic); const seen = new Set(); for (const c of DECK) { if (seen.has(c.id)) err(c.id, '牌堆里 id 重复'); seen.add(c.id); } console.log(`牌堆 ${DECK.length} 张，庶务 ${CHORES.length} 件，对头帖 ${Object.values(RV).flat().length} 张，小景 ${NIAN.length} 句，客卿 ${GUESTS.length} 位，开山掌门 ${FIRST_HEIR.age} 岁`); }
// 正文写明的灵石数，跟实扣实收的对得上（一份是十灵石）。“一百多”“十来块”不查；数目说的是别的钱、拆开写的，把 id 记进 OTHER
const OTHER = new Set(['man_ask', 'f1_man_poach', 'n6_bounty', 'p2_man_known', 'p2_lu_harbor', 's1_open_m100', 's1_heir_man', 'xa_pre_pill', 'xb_shen2', 'hunt', 'n1_pawnslip']);
// 庶务的正文里写着不到十块的，实扣却至少十块：是单价、月钱、别人手里的货才行，把 id 记进 UNIT
const UNIT = new Set(['mo_seed', 'mo_mooncake', 'mo_tea', 'mo_stipend', 'n3_yearbonus', 'n5_mengraise', 'n5_windfall', 'n5_stallfee', 'n13_seal', 'n13_alchemist', 'n14_branch_toll', 'n14_pill_scalp']);
if (!only) {
  const { choreAlt } = await get('engine.js');
  const num = (t) => { let a = 0, n = 0; for (const c of t) { const d = '零一二三四五六七八九'.indexOf(c); if (c === '两') n = 2; else if (d >= 0) n = d; else { a += (n || 1) * { 十: 10, 百: 100, 千: 1000 }[c]; n = 0; } } return a + (/[百千][一二三四五六七八九]$/.test(t) ? n * (/百.$/.test(t) ? 10 : 100) : n); };
  const flat = (x) => [x].flat(9).filter(Boolean).join('\n'), said = (t) => [...t.matchAll(/([零一两二三四五六七八九十百千]+)(?:块|颗|枚)?碎?灵石/g)].map((m) => num(m[1]));
  const see = (id, w, t, l) => { const N = said(t).filter((x) => x >= 10); if (N.length && !N.includes(Math.abs(l || 0) * 10) && !OTHER.has(id)) err(id, `${w}：正文写着 ${N.join('、')} 灵石，实际${l < 0 ? '扣' : '得'} ${Math.abs(l || 0) * 10}`); };
  for (const c of DECK) for (const k of optKeys(c)) { const o = optOf(c, k); if (!o) continue; see(c.id, `${k}.after`, `${o.label}\n${flat(o.after)}`, o.fx?.l); if (o.fail) see(c.id, `${k}.fail`, flat(o.fail.after), o.fail.fx?.l); }
  for (const t of CHORES) for (const u of [t, ...(t.alt || []).map((a, i) => choreAlt(t, i + 1)), t.esc].filter(Boolean)) {
    (u.opts || []).forEach((o, i) => see(t.id, `o${i}`, `${o.label}\n${flat(o.res)}`, o.fx?.l));
    const low = said(`${flat(u.text)}\n${flat(u.scene)}`).filter((x) => x < 10); if (low.length && (u.opts || []).some((o) => o.fx?.l) && !UNIT.has(t.id)) err(t.id, `正文写着 ${low.join('、')} 灵石，实扣都是十的倍数`);
  }
}
// 前任可能是自己传位下山的：PASS_TX 里要换的原文都还在；别的帖子没把他写成死了
if (!only) {
  const { PASS_TX } = await get('words.js');
  for (const id of Object.keys(PASS_TX)) if (!DECK.some((c) => c.id === id)) err('PASS_TX.' + id, '牌堆里没有这张');
  for (const c of DECK) {
    if (PASS_TX[c.id] === null || c.req?.fresh || c.req?.prev || c.req?.gensMax === 0) continue;
    let J = JSON.stringify(c);
    for (const [a, b] of PASS_TX[c.id] || []) { if (!J.includes(a)) err('PASS_TX.' + c.id, `找不到“${a}”`); J = J.replaceAll(a, b); }
    const m = J.match(/前任(掌门)?的?灵位|前任(故去|临终|新丧|尸骨)|\{prev\}的?(生前|在世|灵前|灵位|忌日|坟)|先师的?(灵位|忌日)/);
    if (m) warn(c.id, `“${m[0]}”：前任自己传位的时候人还在，要在 words.js 的 PASS_TX 里换一句`);
  }
}
// 开场动画：画在、声音叫得出名字、一行不超过十八个字、全篇不超过一百八十个字；样式里登记（@property）的变量名不能跟原版的重，重了全游戏的字都变色
if (!only) {
  const { SHOTS, TAKE } = await get('opening.js'), snd = fs.readFileSync(new URL('audio.js', Z), 'utf8'), names = (k) => JSON.parse(snd.match(new RegExp(`const ${k} = (\\[[^\\]]*\\])`))[1].replaceAll("'", '"'));
  const MU = names('MUSIC'), SF = names('SFX'), all = SHOTS.flatMap((s) => (s.lines || []).map((l) => (Array.isArray(l) ? l[0] : l)));
  SHOTS.forEach((s, i) => {
    const w = `开场第${i + 1}幕`;
    if (!fs.existsSync(new URL(`art/${s.art}.webp`, Z))) err(w, `没有这张画 ${s.art}`);
    if (s.music && !MU.includes(s.music)) err(w, `没有这首曲子 ${s.music}`);
    if (s.sfx && !SF.includes(s.sfx)) err(w, `没有这一声 ${s.sfx}`);
    if ((s.lines || []).length > 2) err(w, '最多两行字');
  });
  for (const t of all) if ([...t].length > 18) err('开场', `一行超过十八个字：${t}`);
  if ([...all.join('')].length > 180) err('开场', `一共 ${[...all.join('')].length} 个字，超过一百八十`);
  if (!TAKE) err('开场', '末一幕没有按钮');
  const css = ['opening.css', 'fast.css'].map((f) => fs.readFileSync(new URL(f, T), 'utf8')).join('\n'), old = fs.readdirSync(Z).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(new URL(f, Z), 'utf8')).join('\n');
  for (const [, v] of css.matchAll(/@property\s+(--[\w-]+)/g)) if (new RegExp(`${v}(?![\\w-])`).test(old)) err('样式', `变量 ${v} 原版已经在用，换个名字`);
}
console.log(bad ? `有 ${bad} 处错，${warns} 处要看看` : `没有错，${warns} 处要看看`); process.exit(bad ? 1 : 0);
