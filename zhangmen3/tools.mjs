// 模拟和检查。用法：node tools.mjs sim [局数]｜node tools.mjs check [局数]
import fs from 'node:fs';
import * as E from './engine.js';
import { CAST, IDS, LIKE } from './cast.js';
import { EV } from './events.js';
import * as T from './story.js';

// ── 几种玩家 ──
const rng = (n) => { let r = (n * 7919 + 13) >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// skill 0 乱点；1 普通：看得懂提示，家底快见底会躲；2 会玩：线索都用上；3 老好人：认准一个人对他好，除夕一口气念完
const spot = (S, skill) => ((S.seed * 2654435761) >>> 0) / 4294967296 < (skill === 1 ? .55 : .8); // 头一回盯他，看没看出不对来。没看出来的，当他是好人
function suspects(S, skill) { // 只用玩家看得到的东西推
  let s = E.living(S);
  const p = S.ppl; if (skill >= 2) s = s.filter((k) => !p[k].n.includes('ask'));
  s = s.filter((k) => ['h', 's', 'f'].every((t) => S.kn[t] == null || !p[k].see[t] || E.tv(S, k, t) === S.kn[t]));
  s = s.filter((k) => !p[k].w && !(p[k].k1 && !p[k].k2 && !spot(S, skill))); const got = s.find((k) => p[k].k1 || p[k].n.includes('still')); if (got) return [got];
  return s.length ? s : E.living(S);
}
function value(S, o, skill) { // 看得见的好坏：第一回不知道底细，只看家底缺什么
  let v = 0; const fx = o.fx || {}, w = { l: 1, p: 1.3, m: .7, d: .8, x: 3 };
  for (const [k, n] of Object.entries(fx)) { const now = S.val[k]; v += n * w[k]; if (k !== 'x' && now + n <= 6) v -= 40; else if (k !== 'x' && now < 16 && n > 0) v += n; }
  if (o.item) v += skill >= 2 ? 26 : 12; if (o.p != null) v -= (1 - o.p) * (S.at.k === 'night0' ? 40 : 10); return v;
}
export function choose(S, skill, r) {
  const c = S.card, ok = c.opts.map((_, i) => i).filter((i) => !c.opts[i].dis), k = S.at.k; const any = () => ok[Math.floor(r() * ok.length)];
  if (skill === 4) { const i = c.opts.findIndex((o) => o.die && !o.dis); return i >= 0 && r() < .8 ? i : k === 'hall' ? c.opts.length - 1 : k === 'two' ? ok.at(-1) : any(); } // 一心寻死：灯一盏一盏灭光
  if (skill === 0) return any();
  if (skill === 3) { const pal = S.living3 ||= E.living(S)[Math.floor(r() * E.living(S).length)]; if (k === 'night') { const i = c.opts.findIndex((o) => o.t.startsWith('找一个')); if (i >= 0) return i; } if (k === 'who') { const i = E.living(S).indexOf(pal); if (i >= 0 && !c.opts[i].dis) return i; } if (k === 'hall') return c.opts.length - 1; if (k === 'prep') { const i = c.opts.findIndex((o) => o.t.startsWith('挨家')); if (i >= 0 && !c.opts[i].dis) return i; } skill = 2; }
  if (k === 'hz') { // 要命的那一条，会玩的看得出破绽，听过闲话的又多几分；普通的一半靠蒙
    if (c.know) return r() < ((E.looks(S).length < 3 || !(S.st || S.ppl[S.K].k1)) && c.opts[1].p >= .75 ? .5 : .15) ? 1 : 0;
    const at = (n) => S.at.ord.indexOf(n), t = S.hzt[S.hz[S.at.i]];
    if (t) { const s = suspects(S, skill), v = S.kn[t] ?? (s.every((k) => E.tv(S, k, t) === E.tv(S, s[0], t)) ? E.tv(S, s[0], t) : null); if (v != null && r() < (skill === 1 ? .85 : .97)) return at(v === E.tv(S, S.K, t) ? 1 : 0); return c.opts[at(2)].p >= .5 ? at(2) : at(r() < .5 ? 0 : 1); } // 认人的关：记得那人什么样，或者疑心的人都是那个样，就选得准；不然只能蒙
    const see = (skill === 1 ? .5 : .75) + (S.rum.includes(S.hz[S.at.i]) ? .12 : 0) + (c.opts.some((o) => o.bad) ? .3 : 0); if (r() > see) return at(0); return c.opts[at(2)].p >= .7 ? at(2) : at(1);
  }
  if (k === 'night') { const s = suspects(S, skill), f = (t) => c.opts.findIndex((o) => o.t.startsWith(t)); if (S.val.d < 14) return c.opts.length - 1; if (!S.ppl[S.K].k2 && f('悄悄') === 0 && (skill === 2 ? r() < .85 : r() < .5)) return 0; if (S.lore < 4 && r() < .5) return c.opts.findIndex((o) => o.note === '看看从前出过什么事'); if (r() < .3) return f('找一个'); return r() < .5 ? c.opts.length - 2 : c.opts.length - 1; }
  if (k === 'who') { const z = c.opts.findIndex((o) => o.pay && !o.dis); if (z >= 0 && skill >= 2 && S.val.l >= 40 && r() < .6) return z; const s = suspects(S, skill), i = ok.filter((i) => s.includes(E.living(S)[i])); return i.length ? i[Math.floor(r() * i.length)] : any(); }
  if (k === 'hall') { const s = suspects(S, skill), n = E.living(S), p = S.ppl[S.K], sure = p.k2 || p.n.includes('still') || (p.k1 && spot(S, skill)); if (sure || s.length === 1 || (s.length === 2 && r() < .6) || (skill === 1 && r() < .4)) { const x = sure ? S.K : s[Math.floor(r() * s.length)] || n[0]; return n.indexOf(x); } return c.opts.length - 1; }
  if (k === 'say') { const f = (t) => c.opts.findIndex((o) => o.t.includes(t)), st = f('石头'); return st >= 0 ? st : c.opts.length - 2; } // 末一条是收回去
  if (k === 'prep') { const W = { jian: 48, fu: 40, cun: 36, er: 24, gou: 16, lian: 14, li: 10, shui: 5 }, of = (t) => T.LA.o.find((o) => o.t === t)?.k; let b = ok[0], bv = -1e9; for (const i of ok) { const v = W[of(c.opts[i].t)] - (c.opts[i].low ? 99 : 0) + r() * (skill === 1 ? 40 : 14); if (v > bv) { bv = v; b = i; } } return b; } // 腊月：保命的先办
  if (k === 'caught') return 0;
  if (k === 'nameq') { const w = S.at.w === 'lamp' ? CAST[S.K].lost.l || CAST[S.K].lost.n : CAST[S.gone.at(-1)].name; return r() < (skill === 1 ? .7 : .9) ? c.opts.findIndex((o) => o.t === w) : any(); }
  if (k === 'knock') return any();
  if (k === 'hai') return S.asked.includes('who') ? any() : 0;
  if (k === 'final') return 0; if (k === 'stone') return r() < .5 ? 1 : 0; if (k === 'strike') return 0;
  if (k === 'quiz') { const right = c.opts.findIndex((o) => o.t === CAST[S.gone[S.at.i]].name); return r() < (skill === 1 ? .7 : .92) ? right : any(); }
  if (k === 'two') return 0;
  if (k === 'V' && S.at.id === 'meng') { const right = c.opts.findIndex((o) => o.t === CAST[S.at.x].name); return r() < .75 ? right : any(); }
  const first = k === 'E' && !c.know; // 头一回看不见后果：普通玩家半蒙半猜
  if (first && r() < (skill === 1 ? .7 : .45)) return any();
  let b = ok[0], bv = -1e9; for (const i of ok) { const v = value(S, c.opts[i], skill) + r() * 6; if (v > bv) { bv = v; b = i; } } return b;
}
export function play(seed, skill, meta = {}, max = 900, on, json) { // json：每一步都存了再读
  let S = E.create(seed, meta); const r = rng(seed + skill * 1e6), log = { steps: 0, chars: 0, deaths: [], retry: 0 };
  for (; log.steps < max; log.steps++) {
    if (json) S = JSON.parse(JSON.stringify(S)); const c = S.card; on?.(S); log.chars += (c.tx || '').length + (c.big || '').length;
    if (c.t === 'end') return { S, log, end: c.e };
    if (c.t === 'roll') { E.setName(S, '平安'); continue; }
    if (c.t === 'plan') { for (const row of c.rows) { if (skill === 0) E.setPlan(S, row.id, Math.floor(r() * 3)); else { let b = 0, bv = -1e9; row.opts.forEach((o, i) => { const v = value(S, o, skill) + r() * 8; if (v > bv) { bv = v; b = i; } }); E.setPlan(S, row.id, b); } } E.go(S); continue; }
    if (c.t === 'lamps') { const n = c.lamps.length; let out = Math.floor(r() * n); if (skill > 0) { const o = c.lamps.findIndex((l) => l.o); if (o >= 0 && r() < (skill === 2 ? .5 : .25)) out = o; if (S.life) { const q = suspects(S, skill), i = c.lamps.findIndex((l) => q.includes(l.k)); if (i >= 0 && q.length <= 3 && r() < (skill === 2 ? .8 : .5)) out = i; } } E.save(S, c.lamps.map((_, i) => i).filter((i) => i !== out)); continue; }
    if (c.opts && !S.res) { const at = S.at, i = choose(S, skill, r), m = S.m, life = S.life; E.pick(S, i); if (S.res) { on?.(S, true); log.chars += S.res.tx.length; if (S.res.die) log.deaths.push([life, m, at.k === 'hz' ? 'hz' : at.k]); } continue; }
    if (S.at.k === 'low') log.deaths.push([S.life, S.m, 'low.' + S.at.w]);
    E.go(S);
  }
  return { S, log, end: 'long' };
}
const pct = (a, b) => (100 * a / b).toFixed(0) + '%';
function sim(n) {
  for (const [skill, name] of [[0, '乱点'], [1, '普通'], [2, '会玩']]) {
    const ends = {}, lives = {}, y1 = {}, dc = {}; let st = 0, ch = 0, lf = 0, gone = 0, first = 0, tr = 0;
    for (let i = 0; i < n; i++) { const { S, log, end } = play(i + 1, skill); ends[end] = (ends[end] || 0) + 1; const L = S.life; lives[L] = (lives[L] || 0) + 1; st += log.steps; ch += log.chars; lf += L; gone += S.gone.length; if (S.true) tr++; const d = log.deaths.find((x) => x[0] === 1); y1[d ? (d[1] === 13 ? '除夕' + (d[2] === 'hz' ? '关' : '灯灭') : d[2]) : '过了'] = (y1[d ? (d[1] === 13 ? '除夕' + (d[2] === 'hz' ? '关' : '灯灭') : d[2]) : '过了'] || 0) + 1; for (const x of log.deaths) { const k = x[2].startsWith('low') ? x[2] : x[1] === 13 ? (x[2] === 'hz' ? '关' : '灯灭') : x[2]; dc[k] = (dc[k] || 0) + 1; } }
    const f = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join('  ');
    console.log(`【${name}】平均死 ${(lf / n).toFixed(1)} 回  少 ${(gone / n).toFixed(1)} 人  ${(st / n).toFixed(0)} 屏  ${(ch / n / 1000).toFixed(1)} 千字  听到真相 ${pct(tr, n)}\n  结局 ${f(ends)}\n  第一年 ${f(y1)}\n  死法(每局) ${f(dc)}\n  死几回 ${f(lives)}`);
  }
}
// ── 检查：真走几百局，一屏一屏看有没有写坏的、说漏嘴的 ──
const LEN = { tx: 230, res: 230, t: 18, note: 22, who: 12 }, FREE = new Set(['out', 'roll2', 'patch', 'V', 'mid', 'tellk', 'quiz', 'board', 'strike', 'door', 'call', 'end', 'lostk', 'final', 'two', 'nameq']); // 这几处可以提到少了的人
const ABS = Object.values(T.ABS).flat(); // 夜里想起少了的人，是有意的
function check(n) {
  const bad = new Map(), say = (k, t) => { const q = bad.get(k) || { n: 0, t }; q.n++; bad.set(k, q); };
  const arts = new Set(), ART = new URL('../zhangmen/art/', import.meta.url), seen = {};
  const one = (S, where, text, max) => { if (text == null || text === '') return; const s = String(text); if (/[{}]|undefined|NaN|null|\[object/.test(s)) say(`${where} 有没填上的字`, s.slice(0, 80)); if (/[，。！？]{2}|“”|[，、]。|。，/.test(s.replace(/……/g, ''))) say(`${where} 标点叠了`, s.slice(0, 90)); if ((s.match(/“/g) || []).length !== (s.match(/”/g) || []).length) say(`${where} 引号不成对`, s.slice(0, 90)); if (/(^|[^第十百零一二三四五六七八九])二[个盏块样件张条间只位口碗声步家处句]/.test(s)) say(`${where} 该说“两”，写成了“二”`, s.slice(0, 90)); if (max && s.length > max) say(`${where} 太长 ${s.length}`, s.slice(0, 60)); return s; };
  const look = (S) => {
    const c = S.card, k = S.at.k, w = k + (S.at.id ? '.' + S.at.id : '') + (S.at.c || ''); seen[k + (S.at.e || '')] = 1; if (c.art) arts.add(c.art); if (c.face) arts.add(c.face);
    one(S, w, c.tx, k === 'door' ? 310 : LEN.tx); one(S, w + ' 题', c.who, LEN.who); one(S, w + ' 小题', c.h, 14); one(S, w + ' 记一笔', c.mark, 22); for (const o of c.opts || []) { one(S, w + ' 选项', o.t, LEN.t); one(S, w + ' 小字', o.note, LEN.note); } for (const y of c.yl || []) one(S, w + ' 一行', y.line, 28);
    if (S.res) one(S, w + ' 后果', S.res.tx, LEN.res);
    if (!FREE.has(k) && !S.fin) for (const g of S.gone) { const s = [ABS.reduce((a, x) => a.replace(x, ''), c.tx || ''), ...(c.opts || []).map((o) => o.t), S.res?.tx].join(); if (s.includes(CAST[g].name) && !(S.at.id === g)) say(`${w} 提到了少了的人`, `${CAST[g].name}｜${s.slice(Math.max(0, s.indexOf(CAST[g].name) - 20), s.indexOf(CAST[g].name) + 30)}`); }
    if (c.t === 'lamps' && c.lamps.length < 2) say('只有一盏灯，没得护', `第${S.life}回`);
    if (c.t === 'lamps' && S.at.lamps.some((l) => l.k === S.K) && (!S.life || S.ppl[S.K].n.includes('still'))) say('不该有要杀你的人的灯', `${S.K} 第${S.life}回`); if (S.ppl[S.K].n.includes('ask')) say('要杀你的人问了“谁”', w); if (S.ppl[S.K].n.includes('not') || IDS.some((q) => q !== S.K && S.ppl[q].n.includes('yes'))) say('认没认错记反了', w);
    if (k === 'say' && !S.res) { const o = c.opts.map((x) => x.t + (x.p ?? '') + (x.note || '').replace(/[他她]/g, '')).join(); const own = S.ppl[S.at.id].k2 || (S.knife && S.at.id === S.K); if (!own && S.sayWas?.m === S.life + E.looks(S).join() + S.items.join() && S.sayWas.o !== o) say('停在不同的人名字上，看见的不一样', `${S.sayWas.o}｜${o}`); if (!own) S.sayWas = { m: S.life + E.looks(S).join() + S.items.join(), o }; } if (IDS.some((q) => q !== S.K && S.ppl[q].n.includes('still'))) say('别人的灯吹不灭', w);
    if (S.pair && Object.keys(S.kn).length && k === 'V' && S.pair.every((q) => S.res?.tx.includes(CAST[q].name)) && !S.pair.some((q) => q !== S.K && ['h', 's', 'f'].every((t) => S.kn[t] == null || E.tv(S, q, t) === S.kn[t])) && E.living(S).some((q) => q !== S.K && ['h', 's', 'f'].every((t) => S.kn[t] == null || E.tv(S, q, t) === S.kn[t]))) say('二选一里头，另一个对不上', w);
    for (const t of ['h', 's', 'f']) if (S.kn[t] != null && S.kn[t] !== E.tv(S, S.K, t)) say('记下的样子不对', t);
    if (Object.values(S.val).some((v) => v < 0 || !Number.isInteger(v))) say('家底不是整数', JSON.stringify(S.val));
    if (c.opts && !c.opts.some((o) => !o.dis)) say(w + ' 一个能选的也没有', '');
  };
  for (let i = 0; i < n; i++) for (const skill of [0, 1, 2, 3, 4]) {
    let warn = null; const { S, end, log } = play(i * 17 + 3, skill, i % 3 ? {} : { ev: Object.keys(EV) }, 900, (S, res) => { look(S); if (!res && S.card.opts) warn = S.card.opts.map((o) => o.low); if (res) { const z = ['l', 'p', 'm', 'd'].filter((k) => S.val[k] <= 0 && S.res.moved?.[k] < 0 && (k !== 'l' || S.m < 12)); if (z.length && S.m > 0 && !S.fin && !S.res.risky && !warn[S.res.i]) say(`${S.at.k}.${S.at.id || ''} 见了底，事先没有说`, z.join() + S.res.label); } });
    if (end === 'long') say('走不完', `种子 ${i} 玩家 ${skill}`);
    if (i % 5 === 0) { const r = replay(i * 17 + 3, skill, i % 3 ? {} : { ev: Object.keys(EV) }); if (r !== end + log.steps + JSON.stringify(S.val)) say('存了再读，走得不一样', `种子 ${i} 玩家 ${skill}`); }
  }
  { const j = JSON.stringify(EV); for (const w of new Set(IDS.flatMap((k) => [CAST[k].lost.n, ...CAST[k].lost.like, ...LIKE[k]]))) if (w.length > 1 && j.includes(w)) say('外头的事里撞上了点名要认的名字，会叫人当成线索', w); }
  // 外头的事：头一回至少有一样想得通、不吃亏的，过来人的办法总要更划算
  for (const [k, e] of Object.entries(EV)) { const net = (o) => Object.values(o.fx || {}).reduce((a, x) => a + x, 0), top = Math.max(...e.one.o.map(net)); if ([e.one.o, e.two.o, e.then].some((q) => q.length !== 3)) say('外头的事缺选法', k); if (top < 1) say('头一回怎么选都吃亏', k); if (!e.two.o.some((o) => o.item || net(o) > top)) say('过来人反倒不划算', k); }
  // 除夕的关：每一道该有的话都得有
  for (const [k, h] of Object.entries(T.HZ)) {
    const need = [h.n, h.rum, h.req, h.h, h.art, h.tx, h.two, h.st, T.HZ2.pass.a[k], ...(h.tr ? [h.pair, h.who] : [h.hint]), ...(h.at === 1 ? [h.dog, h.cun] : [h.dao])]; if (need.some((x) => !x)) say('除夕的关缺了话', k); if ([h.rum, h.cun].some((x) => (x || '').length > 28)) say('除夕的关，一行的话太长', k);
    if (h.o.length !== 3 || !h.o[0].die || h.o[1].die || h.o[1].odds || !h.o[2].odds || !h.o[2].n?.die) say('除夕的关，三条的样子不对', k); if (['h', 's', 'f'].some((t) => h.c[t]?.length !== 2 || (h.tr && h.who[t]?.length !== 2))) say('除夕的关，样子没有写全', k);
    if (/弟子/.test([h.tx, h.two, T.HZ2.pass.a[k], ...h.o.map((o) => o.t + o.a + (o.n?.a || ''))].join())) say('除夕外门的弟子都回家了，关里头还有弟子', k); // 山上只剩管事的
  }
  // 脚步每开一局重新派：怎么派都是八种搭配；写到脚步的话，轻的重的都得有；跟上一局比，至少两对不一样
  for (let m = 0; m < 16; m++) { const S = { fw: [0, 1, 2, 3].map((i) => (m >> i) & 1) }; if (new Set(IDS.map((k) => ['h', 's', 'f'].map((t) => E.tv(S, k, t)).join(''))).size !== 8) say('脚步重新派过，有两个人撞了样子', S.fw.join()); }
  for (const k of IDS) { const c = CAST[k]; if (c.say.f.length !== 2 || c.by.f.length !== 2 || c.by.f.some((a) => a.length !== c.by.s.length)) say('脚步的话，轻的重的没有写全', k); }
  for (const [w, x] of Object.entries({ 人: CAST, 事: EV, 剧情: { ...T } })) for (const q of JSON.stringify(x).match(/\{~[^}]*\}?/g) || []) if (!/^\{~(\w+)\|[^|{}]+\|[^|{}]+\}$/.test(q) || !CAST[q.match(/\w+/)[0]]) say(w + '里头脚步的两种说法没有写对', q.slice(0, 60));
  { let fw = null; for (let i = 0; i < 400; i++) { const S = E.create(i * 31 + 7, { fw }); if (fw && S.fw.filter((x, j) => x !== fw[j]).length < 2) say('脚步派得跟上一局差不多', S.fw.join() + '｜' + fw.join()); if (fw && !S.vt) say('玩过一局的，没有认出来', ''); fw = S.fw; } }
  // 除夕的帮手：帮上了、没帮上、抓住以后，各得有一句；八个人认罪，各有各的话
  for (const k of Object.keys(E.Q.atkIt)) { if (!T.ATK.help[k] || !T.ATK.miss[k]) say('帮手动了手，没有写', k); if (!T.CAUGHT.it[k] && !['er', 'ling'].includes(k)) say('抓住以后，帮手没有写', k); }
  for (const f of ['own', 'pap', 'wh']) { const w = IDS.map((k) => CAST[k][f]); if (w.some((x) => !x) || new Set(w).size !== IDS.length) say('认罪的话缺了或者重了', f); }
  for (const a of arts) { const [f, c0] = a.split('@'), c = c0?.replace(/,#[0-9a-f]{6}$/, ''), q = c?.split(',').map(Number); if (!fs.existsSync(new URL(f + '.webp', ART))) say('没有这张图', a); if (c != null && !(q.length === 3 && q[0] >= 0 && q[0] <= 100 && q[1] >= 0 && q[1] <= 100 && q[2] > 1 && q[2] <= 3)) say('放大裁图的数写错了', a); }
  const miss = T.ENDS.filter((e) => !seen['end' + e]); console.log(`走了 ${n * 5} 局，图 ${arts.size} 张，见过 ${Object.keys(seen).length} 种页面${miss.length ? '，没走到的结局 ' + miss.join() : '，结局都走到了'}`);
  for (const [k, q] of [...bad].sort((a, b) => b[1].n - a[1].n)) console.log(`✗ ${k} ×${q.n}  ${q.t}`); console.log(bad.size ? `有 ${bad.size} 处不对` : '都对'); process.exitCode = bad.size ? 1 : 0;
}
// 每一步都存一遍、读一遍，再走一回，结果应当一样
function replay(seed, skill, meta) { const { S, end, log } = play(seed, skill, meta, 900, null, true); return end + log.steps + JSON.stringify(S.val); }
if (process.argv[1]?.endsWith('tools.mjs')) { const [, , w, n] = process.argv; if (w === 'sim') sim(+n || 1000); else if (w === 'check') check(+n || 200); }
