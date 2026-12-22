// 《掌门》新版引擎：规则都在这里，不碰界面。状态 S 是纯 JSON，随时能存、能读。
// 流程：create → view(S) 告诉界面现在该画什么 → 玩家动作（pick / tear / sense / swap / own / go / setName / choose / setLine）→ 再 view。
import { C } from './content.js';
import * as T from './story.js';

export const VK = ['l', 'p', 'm', 'd', 'x'];
export const VN = { l: '灵石', p: '弟子', m: '名声', d: '道心', x: '修为' };
export const REALM = ['炼气', '筑基', '金丹', '金丹圆满'];
const N1 = '零一二三四五六七八九十';
export const cn = (n) => (n <= 10 ? N1[n] : n < 20 ? '十' + N1[n - 10] : n < 100 ? N1[Math.floor(n / 10)] + '十' + (n % 10 ? N1[n % 10] : '') : String(n));
export const lg = (n) => (n === 2 ? '两' : cn(n)); // 量东西说“两步”“两年”
export const odds = (p) => { const n = Math.round(p * 20); const a = Math.floor(n / 2), h = n % 2; return a ? N1[a] + '成' + (h ? '半' : '') : '半成'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── 平衡用的旋钮，只在这里改 ──
export const K = {
  start: { l: 30, p: 28, m: 32, d: 46, x: 20 },
  far: 5, sense: 3, own: 2, tear: 4, xYear: [2.5, 4.5, 4.5, 3.5], xStep: 4, upYear: .1, up: 5, evYear: 10, riskX: 2, much: 10, oddsMid: 40, oddsDiv: 250, senseUp: .1, realmUp: .03, prepUp: .07, evHard: [.15, .19, .22, .25], bite: [1.4, 1.65, 1.72, 1.88], biteFail: 1.17, pay: [1, 1.5, 2], gain: { m: .6, d: .7 }, faceGap: 1, cast: 4,
  hold: { 2: .2, 1: .35 }, lowMax: 1, base: 30, reign: 16, stay: 3,
};

// ── 随机 ──
export function rnd(S) { S.r = (S.r + 0x6d2b79f5) >>> 0; let t = S.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pickOf = (S, a) => a[Math.floor(rnd(S) * a.length)];
const shuffle = (S, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ── 稿子的版次 ──
const ED = 2; // 批语换过先后、多了少了，就加一：旧存档里只记着“第几句”，对不上了
// 旧稿存下来的局，接着玩以前过一下：恰好停在“办砸了，换不换”的，退回去重批这一张
export function renew(S) {
  if (S.ed === ED) return S;
  if (S.step === 'fail' && S.pre) { const { r, off } = S, pre = JSON.parse(S.pre); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, pre, { r, off, pre: null }); }
  S.ed = ED; return S;
}

// ── 开局、换代 ──
const PLAN = [[1, 'mir1'], [1, 'wall'], [1, 'dis'], [2, 'start'], [2, 'dis'], [2, 'A'], [3, 'dis'], [3, 'A'], [4, 'mir2'], [4, 'dis'], [5, 'p1'], [5, 'dis'], [5, 'B'],
  [6, 'quote'], [6, 'dis'], [7, 'dis'], [7, 'B'], [8, 'p2'], [8, 'dis'], [9, 'dis'], [9, 'mir3'], [10, 'r1'], [10, 'r2'], [10, 'r3'], [10, 'res'],
  [11, 'end'], [11, 'B'], [12, 'end'], [13, 'mir4'], [14, 'end'], [15, 'back'], [16, 'last']];

export function create(seed, opt = {}) {
  const S = { v: 1, ed: ED, r: seed >>> 0, seed: seed >>> 0, saga: opt.saga || 1, abs: 0, wall: T.WALL.map((w) => ({ ...w })), reigns: [], debts: [], debtUsed: (opt.debtUsed || []).slice(), foes: [], evUsed: (opt.evUsed || []).slice(), flags: {}, R: null, q: [], cur: null, step: '', res: null, pre: null };
  reign(S, null);
  return S;
}
export const prevOf = (S, k = 1) => S.reigns[S.reigns.length - k] || null;
const trioOf = (S, g) => { const ks = Object.keys(C.trios); if (!ks.length) return null; const t = S.saga > 1 ? S.trioOrder : null; return String(t ? t[g - 1] : g) in C.trios ? String(t ? t[g - 1] : g) : ks[(g - 1) % ks.length]; };

function reign(S, heir) {
  const g = S.reigns.length + 1, P = prevOf(S);
  if (S.saga > 1 && !S.trioOrder) S.trioOrder = shuffle(S, ['1', '2', '3', '4']);
  const v = { ...K.start };
  if (P) {
    const base = P.end === 'san' ? 0 : 1;
    for (const k of ['l', 'p', 'm', 'd']) v[k] = Math.round(base ? K.base + (P.val[k] - K.base) * .35 : k === 'd' ? 44 : 24);
    v.x = K.start.x + K.xStep * (g - 1) + (P.end === 'rise' ? 4 : 0); // 底子一代比一代厚
    for (const [k, n] of Object.entries(T.PERK[heir?.key] || {})) v[k] += n;
  }
  const tr = trioOf(S, g), ppl = tr ? C.trios[tr].people : [];
  const heroes = {}; for (const p of ppl) heroes[p.key] = { t: 0, st: 'in', at: 0 };
  const evs = Object.keys(C.events); let ev = null;
  if (evs.length) { const u0 = evs.filter((e) => !S.evUsed.includes(e)), u1 = u0.filter((e) => !clash(S, evFaces(e), ST[g])), un = u1.length ? u1 : u0; ev = !S.evUsed.length && C.events.xuehe ? 'xuehe' : pickOf(S, un.length ? un : evs.filter((e) => e !== S.evUsed.at(-1))); S.evUsed.push(ev); }
  const far = K.far + (P ? (P.swaps === 0 ? 1 : P.swaps >= 3 ? -1 : 0) : 0);
  S.R = {
    g, n: 8 + g, name: heir?.name || '', heirKey: heir?.key || '', she: !!heir?.she, near: heir?.near || 0, yr: 0, far, far0: far, sense: K.sense, val: v, realm: 0, trio: tr,
    order: shuffle(S, Object.keys(heroes)), heroes, minors: shuffle(S, T.MINORS[(g - 1) % T.MINORS.length].map((m) => ({ ...m, seen: 0, alive: true }))),
    ev: ev ? { id: ev, due: C.events[ev].due, names: C.events[ev].pillars.map((p) => p.name), prep: [0, 0, 0], won: 0, played: [], free: [], res: '', leads: [] } : null,
    log: [], ledger: [], dead: [], own: 0, swaps: 0, fails: 0, lows: 0, plan: PLAN.filter(([, k]) => !(g > 1 && k === 'wall') && !(g === 1 && k === 'quote') && !(k === 'back' && g > 1)).map((x) => x.slice()),
    cover: 0, stayed: false, end: '', line: '', flags: {},
  };
  if (g >= 4) for (const y of [3, 7, 11]) S.R.plan.push([y, 'leak']);
  S.R.plan.sort((a, b) => a[0] - b[0]);
  S.q = []; S.cur = null; S.res = null; S.pre = null; S.yl = null;
  S.page = { t: 'intro', ...T.intro(S, ctx(S)) }; S.step = 'page';
}

// ── 人 ──
export const heroData = (S, key, set = S.R.trio) => C.trios[set]?.people.find((p) => p.key === key) || Object.values(C.trios).flatMap((t) => t.people).find((p) => p.key === key);
export const heroesIn = (S) => S.R.order.filter((k) => S.R.heroes[k].st === 'in');
const living = (S) => S.R.minors.filter((m) => m.alive);
const minor = (S, n) => S.R.minors.find((m) => m.n === n) || { n: n || '一个小弟子', do: '满头是汗', age: 0, relic: '' };

// ── 填字 ──
export function ctx(S) {
  const R = S.R, P = prevOf(S), c = S.cur || {}, late = R.g >= 3;
  const a = minor(S, c.a), b = minor(S, c.b);
  let h = null; if (c.h) { const d = heroData(S, c.h); h = d ? { n: d.name, T: d.she ? '她' : '他', go: d.go, back: d.back } : { n: c.h, T: minor(S, c.h).she ? '她' : '他', go: T.MINOR_GO[c.h.length % T.MINOR_GO.length], back: T.MINOR_BACK[c.h.length % T.MINOR_BACK.length] }; }
  return {
    a: a.n, b: b.n, aT: a.she ? '她' : '他', bT: b.she ? '她' : '他', 'a.do': a.do, 'b.do': b.do,
    h: h?.n || '', hT: h?.T || '他', 'h.go': h?.go || '', 'h.back': h?.back || '',
    qian: late ? '钱禄' : '钱伯', ge: late ? '青禾' : '葛老', liu: '刘婶', n: cn(Math.max(1, 10 - R.yr)),
    D: c.D || '你', me: R.name, prev: P ? P.name : '老掌门', line: P ? P.line : '别答应他',
  };
}
export const fill = (s, m) => String(s || '').replace(/\{([^}]*)\}/g, (_, k) => (k in m ? m[k] : ''));

// ── 帖子从哪儿来 ──
export function cardOf(S, ref = null) {
  if (!ref) { if (S.cur?.card) return S.cur.card; ref = S.cur?.ref; } // 主线的帖子打开时就定稿，办完了文字不变
  if (!ref) return null;
  if (ref.k === 'hero') return heroData(S, ref.key, ref.set)?.cards?.[ref.c];
  if (ref.k === 'ev') return C.events[ref.id].cards[ref.c];
  if (ref.k === 'debt') { const d = C.debts.find((x) => x.id === ref.id); return ref.c === 'a' ? d.a : d[ref.c][ref.i]; }
  if (ref.k === 'low') return T.lowCard(S, C.low[ref.v][ref.i % C.low[ref.v].length], ref.v);
  if (ref.k === 'st') return T.CARDS[ref.id](S, ctx(S));
}
const refId = (r) => (r.k === 'hero' ? `${r.key}.${r.c}` : r.k === 'ev' ? `${r.id}.${r.c}` : r.k === 'debt' ? `${r.id}.${r.c}${r.i ?? ''}` : r.k === 'low' ? `low.${r.v}` : r.id);

function openDebt(S) { // 能回来的旧账：第三段（换了代的）先，再按年头
  const ok = S.debts.filter((d) => { const D = C.debts.find((x) => x.id === d.id); if (!D) return false; if (d.c === 'c') return d.g < S.R.g || S.abs - d.abs >= 6; return S.abs - d.abs >= (D.after?.[0] || 2); });
  ok.sort((x, y) => (y.g < S.R.g) - (x.g < S.R.g) || x.abs - y.abs);
  return ok[0] || null;
}
// 一张脸只归一个人：挑旧账、挑大事的时候，先避开别人已经用了的脸
const nameOf = (w) => String(w || '').split(/[ ·]/)[0].replace(/^镜子里的/, '');
const facesOf = (cards) => cards.filter((c) => c?.face && !/^(prev|ask)/.test(c.face)).map((c) => [c.face, nameOf(c.who)]);
const evFaces = (id) => facesOf(Object.values(C.events[id]?.cards || {})), ST = { 4: [['cast/pangshouyi', '祖师']] };
const clash = (S, mine, also = []) => mine.some(([f, w]) => (S.faces?.[f] && S.faces[f][0] !== w) || also.some(([g, u]) => g === f && u !== w));
function newDebt(S) { // no：这几位当掌门的时候不出（家书里有老母亲，孤儿接了位就对不上）
  const can = (d) => !S.debtUsed.includes(d.id) && !(d.no || []).includes(S.R.heirKey); let pool = C.debts.filter(can); if (!pool.length) { S.debtUsed = S.debts.map((d) => d.id); pool = C.debts.filter(can); } if (!pool.length) return null; const also = [...(S.R.ev ? evFaces(S.R.ev.id) : []), ...(ST[S.R.g] || [])], ok = pool.filter((d) => !clash(S, facesOf([d.a, ...(d.b || []), ...(d.c || [])]), also)), d = pickOf(S, ok.length ? ok : pool); S.debtUsed.push(d.id); return { k: 'debt', id: d.id, c: 'a' }; }
function foeRef(S) { const f = S.foes.find((x) => S.abs - x.abs >= 3); if (!f) return null; S.foes = S.foes.filter((x) => x !== f); return { k: 'hero', key: f.key, set: f.set, c: 'foe' }; }
function debtRef(S) {
  const f = foeRef(S); if (f) return f;
  const d = openDebt(S); if (!d) return null;
  S.debts = S.debts.filter((x) => x !== d);
  const D = C.debts.find((x) => x.id === d.id), list = D[d.c] || [], i = list.findIndex((b) => (b.when || []).includes(d.pick));
  if (i < 0) return null;
  return { k: 'debt', id: d.id, c: d.c, i, D: d.g === S.R.g ? '你' : S.R.g - d.g === 1 ? '上一任掌门' : '从前的掌门', from: d };
}
function resolve(S, kind) {
  const R = S.R;
  const bad = R.order.find((k) => R.heroes[k].st === 'in' && R.heroes[k].t <= -2 && !R.heroes[k].left);
  if ((kind === 'dis' || kind === 'end') && bad) { R.heroes[bad].left = true; if (kind === 'end') S.q.unshift({ slot: 'end' }); return { k: 'hero', key: bad, set: R.trio, c: 'leave' }; }
  if (kind === 'dis') { const h = heroesIn(S).filter((k) => R.heroes[k].at < 3).sort((a, b) => R.heroes[a].at - R.heroes[b].at || R.order.indexOf(a) - R.order.indexOf(b))[0]; if (!h) return debtRef(S) || (R.yr <= 9 ? newDebt(S) : null); return { k: 'hero', key: h, set: R.trio, c: 'b' + ++R.heroes[h].at }; }
  if (kind === 'end') { const h = heroesIn(S).find((k) => !R.heroes[k].end); if (!h) return debtRef(S); return { k: 'hero', key: h, set: R.trio, c: R.heroes[h].t >= 1 ? 'endA' : 'endB' }; }
  if (kind === 'A') return newDebt(S);
  if (kind === 'B') return debtRef(S) || (R.yr <= 12 ? newDebt(S) : null);
  if (['start', 'p1', 'p2', 'r1', 'r2', 'r3'].includes(kind)) return R.ev ? { k: 'ev', id: R.ev.id, c: kind } : null;
  if (kind === 'res') return R.ev ? { k: 'ev', id: R.ev.id, c: (R.ev.res = R.ev.won >= 2 ? 'win' : R.ev.won === 1 ? 'mid' : 'lose') } : null;
  if (kind === 'last' && R.g >= 4) return { k: 'st', id: 'finale' };
  const id = T.slot(S, kind); return id ? { k: 'st', id } : null;
}

// ── 往下走 ──
function advance(S) {
  const R = S.R;
  for (let guard = 0; guard < 80; guard++) {
    let ref = S.q.shift();
    if (!ref) {
      if (!R.plan.length) return finish(S, 'pass');
      const [y, kind] = R.plan.shift(); while (R.yr < y) newYear(S);
      ref = resolve(S, kind);
    } else if (ref.slot) ref = resolve(S, ref.slot);
    const card = ref && cardOf(S, ref); if (card) return open(S, ref, card);
  }
}
function newYear(S) {
  const R = S.R; R.yr++; S.abs++;
  if (R.yr === 1) { S.yl = null; return; }
  const v = R.val, mv = {}, xy = K.xYear[Math.min(R.g, 4) - 1], x = R.yr % 2 ? Math.floor(xy) : Math.ceil(xy), ks = ['l', 'p', 'm', 'd'];
  const used = (S.yrUsed ||= []), low = ks.find((q) => v[q] <= 8); let dir = R.yr % 3 ? 'day' : 'night', k = '', n = 0; // 平常年头只说日子怎么过的，不扣东西
  if (R.yr === K.reign) { dir = 'last'; k = Math.min(R.g, 4); } // 最后一年，那句话是说你的
  else if (low && !used.includes('low' + R.g)) { dir = 'low'; k = low; used.push('low' + R.g); }
  else if (R.yr === K.evYear && R.ev) dir = 'big';
  else if (rnd(S) < K.upYear) { dir = 'up'; k = ks.slice().sort((a, b) => v[a] - v[b])[Math.floor(rnd(S) * 2)]; n = K.up; }
  const list = k ? T.YEAR[dir][k] : T.YEAR[dir], idx = list.map((_, i) => i).filter((i) => !used.includes(dir + k + i)), i = pickOf(S, idx.length ? idx : list.map((_, j) => j)); used.push(dir + k + i);
  if (n) mv[k] = add(S, k, n); if (x) mv.x = add(S, 'x', x);
  S.yl = { y: R.yr, line: list[i], moved: mv };
}
function add(S, k, n) { const v = S.R.val, o = v[k]; v[k] = clamp(o + n, 0, 100); return v[k] - o; }

function open(S, ref, card) {
  const R = S.R, txt = JSON.stringify(card);
  S.cur = { ref, sense: false, held: -1, D: ref.D || '你' };
  if (ref.k === 'st' || ref.k === 'low') S.cur.card = card;
  const lv = living(S).slice(0, K.cast).sort((x, y) => y.seen - x.seen); // 常露面的就这几个，没了一个才补一个
  const take = (not) => { const l = lv.filter((m) => m.n !== not); if (!l.length) return ''; return (rnd(S) < .6 ? l[0] : pickOf(S, l)).n; };
  if (/\{a[.}T]/.test(txt)) S.cur.a = ref.from?.a && living(S).some((m) => m.n === ref.from.a) ? ref.from.a : take(); // 旧账里那个小弟子还在，就还是他
  if (/\{b[.}T]/.test(txt)) S.cur.b = take(S.cur.a);
  if (ref.k === 'ev' && /^r/.test(ref.c)) { const hs = heroesIn(S), un = hs.filter((k) => !R.ev.leads.includes(k)); S.cur.h = (un[0] || hs[0]) || take(S.cur.a) || '守山的弟子'; R.ev.leads.push(S.cur.h); }
  S.cur.fresh = []; for (const n of [S.cur.a, S.cur.b, S.cur.h]) { const m = n && R.minors.find((x) => x.n === n); if (m && !m.seen++) S.cur.fresh.push(n); }
  if (R.far <= 2 && !R.cover && ['hero', 'debt'].includes(ref.k) && !/leave|grave|foe|end/.test(ref.c) && rnd(S) < (K.hold[R.far] || 0)) {
    let bi = -1, bv = 99; card.opts.forEach((o, i) => { const s = (o.fx?.d || 0) + (o.t || 0) * 2 - (o.fx?.l || 0) * .2; if (s < bv) { bv = s; bi = i; } });
    S.cur.held = bi;
  }
  // 一张脸只归一个人：这一代里别人用过，就不画脸，只写字
  const f = card.face, who = nameOf(card.who); S.faces ||= {};
  const had = S.faces[f];
  if (!f || f === 'prev' || /^ask:/.test(f)) S.cur.face = f || ''; else if (had && had[0] !== who && R.g - had[1] < K.faceGap) S.cur.face = ''; else { S.faces[f] = [who, R.g]; S.cur.face = f; }
  S.step = 'pick'; S.res = null; S.pre = null;
}

// ── 把握 ──
const hard = (S) => K.evHard[Math.min(S.R.g, 4) - 1]; // 大事一代比一代难
export function chance(S, o) {
  const R = S.R, c = S.cur, e = c.ref.k === 'ev' && /^r/.test(c.ref.c) ? R.ev.prep[+c.ref.c[1] - 1] : null;
  if (o.fixed) return o.odds;
  const p = o.odds + (R.val[o.by] - K.oddsMid) / K.oddsDiv + (c.sense ? K.senseUp : 0) + R.realm * K.realmUp + (e == null ? 0 : e * K.prepUp - hard(S));
  return Math.round(clamp(p, .05, .95) * 20) / 20;
}
export function pillars(S) { // 大事三样各有几成把握（按稳的那句算）
  const R = S.R; if (!R.ev) return null; const E = C.events[R.ev.id];
  return E.pillars.map((p, i) => { const o = E.cards['r' + (i + 1)].opts.find((q) => q.odds) || { odds: .6, by: p.by }; const v = o.odds + (R.val[o.by] - K.oddsMid) / K.oddsDiv + R.realm * K.realmUp + R.ev.prep[i] * K.prepUp - hard(S); return { name: p.name, by: p.by, tip: p.tip, p: Math.round(clamp(v, .05, .95) * 20) / 20, free: !!R.ev.free[i] }; });
}

// ── 玩家动作 ──
export function sense(S) { if (S.step !== 'pick' || S.cur.sense || S.R.sense <= 0 || !cardOf(S).heart) return false; S.R.sense--; S.cur.sense = true; return true; }
export function tear(S) { if (S.cur?.held < 0) return false; add(S, 'x', -K.tear); S.R.flags.tore = (S.R.flags.tore || 0) + 1; S.cur.held = -2; return true; }

// 一句批语到底涨多少跌多少：名声、道心，涨的打个折（gain），亏的放大（bite），一代比一代疼（灵石、弟子字里写着数，不动），办砸了更疼；险事办成了，修为涨一点（镜子、见底、雷劫不算）
const isSure = (S, o) => S.cur.ref.k === 'ev' && /^r/.test(S.cur.ref.c) && o.odds == null && !!o.win; // 大事里不看把握、包赢的那几句
const payOf = (S, o) => (isSure(S, o) ? K.pay[Math.min(S.R.ev.sure || 0, 2)] : 1); // 稳赢的路越走越贵：头一回照价，第二回加半，第三回翻倍
function fxOf(S, o, out, ok = true) {
  const st = ['st', 'low'].includes(S.cur.ref.k), fx = { ...(out?.fx || {}) }, b = K.bite[Math.min(S.R.g, 4) - 1] * (ok ? 1 : K.biteFail), pay = payOf(S, o);
  if (!st) for (const k of ['m', 'd']) if (fx[k] > 0) fx[k] = Math.max(1, Math.round(fx[k] * K.gain[k]));
  if (!st) for (const k of ['l', 'm', 'd', 'x']) if (fx[k] < 0) fx[k] = -Math.round(-fx[k] * pay * (k === 'm' || k === 'd' ? b : 1));
  if (ok && out && o.odds != null && !o.fixed && !st) fx.x = (fx.x || 0) + K.riskX;
  return fx;
}
const inJie = (S) => /^jie/.test(S.cur?.ref?.id || '');
const swappable = (S, card, o) => S.R.far > 0 && !S.R.cover && !o.noswap && !card.noswap && !(inJie(S) && S.R.flags.jm); // 雷底下，镜子只肯帮一回
export function pick(S, i) {
  if (S.step !== 'pick') return; const card = cardOf(S), o = card.opts[i]; if (!o || o.no) return;
  if (S.cur.held >= 0 && i !== S.cur.held) return;
  let ok = true, p = null; const pre = JSON.stringify({ ...S, pre: null });
  const free = S.cur.ref.k === 'ev' && /^r/.test(S.cur.ref.c) && S.R.ev.free[+S.cur.ref.c[1] - 1];
  if (o.odds != null) { p = chance(S, o); ok = free ? true : rnd(S) < p; }
  S.res = { i, ok, p, held: S.cur.held === i };
  apply(S, card, o, ok ? o : o.fail, ok);
  if (!ok && swappable(S, card, o)) { S.res.off = T.offLine(S, S.res); S.pre = pre; S.step = 'fail'; } else { if (!ok) { S.R.fails++; } S.step = 'done'; record(S, card, o, ok); }
}
function apply(S, card, o, out, ok) {
  const R = S.R, c = S.cur, m = ctx(S), r = S.res, ref = c.ref;
  r.moved = {}; for (const [k, n] of Object.entries(fxOf(S, o, out, ok))) { let q = n; if (ref.k === 'low' && k !== ref.v && n < 0) q = Math.max(n, 1 - R.val[k]); const d = add(S, k, q); if (d || q) r.moved[k] = q; } // 救急割的是别处的肉，割不到见底
  r.after = fill(out.after, m); r.more = []; r.dead = [];
  if (out.after2) r.more.push(fill(out.after2, m));
  const self = ref.k === 'hero' ? ref.key : null, H = self && ref.set === R.trio ? R.heroes[self] : null, t = ok ? o.t : out.t;
  if (H && t) { H.t += t; r.t = t; }
  if (out.die) {
    const w = out.die === 'self' ? self : out.die === 'h' ? c.h : c[out.die], hd = heroData(S, w);
    if (hd && R.heroes[w]) { R.heroes[w].st = 'dead'; if (out.die === 'h') r.more.push(fill(hd.fall, m)); R.dead.push({ n: hd.name, key: w, yr: R.yr, how: card.brief, title: hd.title }); r.dead.push({ n: hd.name, sub: hd.title, line: '想' + hd.want.replace(/^想/, ''), hero: true }); S.q.push({ k: 'hero', key: w, set: R.trio, c: 'grave' }); }
    else { const q = minor(S, w); q.alive = false; R.dead.push({ n: q.n, yr: R.yr, how: card.brief, age: q.age }); r.dead.push({ n: q.n, sub: q.age ? cn(q.age) + '岁' : '', line: q.relic || '' }); }
  }
  if (H && out.gone) { H.st = out.foe ? 'foe' : 'gone'; if (ref.c !== 'leave') r.more.push(fill(heroData(S, self).gone, m)); else H.left = !out.foe; if (out.foe) S.foes.push({ key: self, set: R.trio, abs: S.abs }); }
  if (H && ref.c === 'leave' && out.t >= 2) H.t = Math.max(H.t, 1);
  if (out.back && self) { r.back = true; if (H) { H.st = 'in'; H.t = 1; } else S.flags['back.' + self] = R.g; }
  if (H && out.end) { H.end = out.end; H.now = out.now; } // now：下一代照镜子，镜子里的人问起这个弟子，拿它答
  if (out.prep && R.ev) for (const [k, n] of Object.entries(out.prep)) R.ev.prep[+k] += n;
  if (ref.k === 'ev' && /^r/.test(ref.c)) { const i = +ref.c[1] - 1, won = !!(ok && o.win); R.ev.played[i] = won; if (won) R.ev.won++; if (isSure(S, o)) R.ev.sure = (R.ev.sure || 0) + 1; r.round = won ? '守住了' : '丢了'; }
  if (ref.k === 'debt') { const D = C.debts.find((x) => x.id === ref.id), nx = ref.c === 'a' ? 'b' : ref.c === 'b' ? 'c' : null; if (nx && (D[nx] || []).some((b) => (b.when || []).includes(r.i))) S.debts.push({ id: ref.id, c: nx, pick: r.i, a: c.a || '', abs: S.abs, g: R.g, label: fill(o.label, m), brief: fill(card.brief, m) }); }
  if (out.sense) { R.sense += out.sense; r.sense = out.sense; }
  if (out.far) { const o0 = R.far; R.far = clamp(R.far + out.far, 0, 7); r.far = R.far - o0; if (out.count) { R.swaps += out.count; if (out.there) R.ledger.push({ brief: fill(card.brief, m), fmem: out.there, mem: fill(o.mem, m), yr: R.yr, n: R.n, g: R.g, dead: '' }); } }
  if (out.fall) r.fall = true;
  if (out.do) T.DO[out.do](S, r, out, E_API);
}
const E_API = { add, rnd: (S) => rnd(S), pickOf, ctx, fill };
function record(S, card, o, ok) {
  const R = S.R, m = ctx(S), ref = S.cur.ref, r = S.res;
  R.log.push({ id: refId(ref), k: ref.k, yr: R.yr, who: fill(card.who, m), brief: fill(card.brief, m), label: fill(o.label, m), mem: fill(o.mem, m), fmem: ok ? '' : fill(o.fail?.mem, m), ok, ask: ok ? fill(o.ask, m) : '', sw: !!r.swapped, d: o.fx?.d || 0, m: r.moved?.m || 0 });
}
// 换别的走一步，换人命走两步（底下的人、老掌门、雷底下的自己，都算）
export const swapCost = (S) => { const r = S.res, o = r && cardOf(S).opts[r.i]; return r?.dead?.length || /jieDie|masterDead/.test(o?.fail?.do || '') ? 2 : 1; };
export function swap(S) {
  if (S.step !== 'fail') return; const keep = S.r, off = S.off, cost = Math.min(swapCost(S), S.R.far), pre = JSON.parse(S.pre), i = S.res.i, dead = S.res.dead, p = S.res.p;
  for (const k of Object.keys(S)) delete S[k]; Object.assign(S, pre); S.r = keep; S.off = off; S.pre = null;
  const card = cardOf(S), o = card.opts[i], m = ctx(S), R = S.R;
  S.res = { i, ok: true, p, swapped: true };
  const out = o.swap ? { ...o, ...o.swap } : o;
  apply(S, card, o, out, true);
  R.far -= cost; R.swaps++; S.res.far = -cost; if (inJie(S)) R.flags.jm = true;
  R.ledger.push({ brief: fill(card.brief, m), fmem: fill(o.fail.mem, m), mem: fill(o.mem, m), yr: R.yr, n: R.n, g: R.g, dead: dead?.[0]?.n || '', hero: dead?.[0]?.hero || false });
  S.res.mirror = T.swapped(S, fill(o.fail.mem, m), cost);
  S.step = 'done'; record(S, card, o, true);
}
export function own(S) { if (S.step !== 'fail') return; const card = cardOf(S), o = card.opts[S.res.i]; S.pre = null; S.R.own++; S.R.fails++; add(S, 'd', K.own); S.res.owned = K.own; S.step = 'done'; record(S, card, o, false); }

// 一张办完了，看看有没有要插队的：换出去、散了、见底、心关
export function next(S) {
  if (S.step !== 'done') return; const R = S.R, r = S.res, ref = S.cur.ref; S.yl = null;
  if (R.cover && R.yr >= R.cover) R.cover = 0;
  if (r.end) return finish(S, r.end);
  if (R.far <= 0) return finish(S, 'out');
  if (r.fall) { R.fell = ref.v || ''; return finish(S, 'san'); }
  const low = !/^jie/.test(ref.id || '') && !R.end && ['l', 'p', 'm', 'd'].find((k) => R.val[k] <= 0); // 雷底下不来催债的
  if (low) { R.lows++; if (R.lows > K.lowMax || !C.low[low]?.length) { R.why = low; return finish(S, 'san', T.noHelp(S, low)); } R.lowOf = low; const ls = (S.lowSeen ||= {}), i = ls[low] || 0; ls[low] = i + 1; S.q.unshift({ k: 'low', v: low, i }); return advance(S); }
  const inFight = ref.k === 'ev' && /^r[12]$/.test(ref.c);
  if (!inFight && R.realm < 2 && R.val.x >= (R.realm ? 70 : 40) && R.flags.heartYr !== R.yr && R.yr < K.reign) { R.flags.heartYr = R.yr; S.q.unshift({ k: 'st', id: 'heart' }); }
  advance(S);
}

// ── 一代完了 ──
function finish(S, kind, extra) {
  const R = S.R; R.end = kind; S.step = 'page'; S.cur = null; S.res = null; S.pre = null;
  if (kind === 'fin') { S.page = { t: 'fin', ...T.finale(S, S.flags.fin, ctx(S)) }; archive(S); return; }
  if (kind === 'pass' || kind === 'rise') { const list = candidates(S); S.page = { t: 'heir', list, rise: kind === 'rise' }; if (!list.length) choose(S, null); return; }
  const h = candidates(S)[0] || { key: '', name: T.STRAY[R.g % T.STRAY.length], near: 0 };
  S.heir = h; S.page = { t: 'end', kind, ...T.ending(S, kind, extra, ctx(S), heroesIn(S).map((k) => ({ ...heroData(S, k), san: fill(heroData(S, k).san, ctx(S)) }))) };
}
export function candidates(S) {
  const R = S.R; const hs = heroesIn(S).map((k) => { const d = heroData(S, k), h = R.heroes[k]; return { key: k, name: d.name, title: d.title, she: d.she, face: d.face, want: d.want, end: h.end || '', near: h.t >= 1 ? 1 : 0, mem: R.log.filter((x) => x.id.startsWith(k + '.')).slice(-3).map((x) => x.fmem || x.mem) }; });
  if (hs.length) return hs;
  return living(S).sort((a, b) => b.seen - a.seen).slice(0, 2).map((m) => ({ key: '', name: m.n, title: '外门弟子', she: m.she, face: '', want: '', end: '', near: 0, mem: [] }));
}
export function choose(S, key) { const list = candidates(S), h = list.find((x) => (x.key || x.name) === key) || list[0] || { key: '', name: T.STRAY[0], near: 0 }; S.heir = h; const d = heroData(S, h.key); S.page = { t: 'take', name: h.name, face: h.face, text: d ? fill(d.take[h.near ? 'near' : 'far'], ctx(S)) : T.minorTake(h.name), pass: list.filter((x) => x !== h && x.key).map((x) => ({ name: x.name, text: fill(heroData(S, x.key).pass[x.near ? 'near' : 'far'], ctx(S)) })) }; }
// 书里已经有的名字，掌门不能再叫（撞了会分不清谁是谁）
export const taken = (s) => { const n = clean(s, 4), all = [...Object.values(C.trios).flatMap((t) => t.people.map((p) => p.name)), ...T.MINORS.flat().map((m) => m.n), '老掌门', '钱伯', '钱禄', '葛老', '青禾', '刘婶', ...C.debts.flatMap((d) => [d.a, ...(d.b || []), ...(d.c || [])]).map((c) => c?.who), ...Object.values(C.events).flatMap((e) => Object.values(e.cards)).map((c) => c?.who)]; return n && all.includes(n) ? n : ''; };
export function setName(S, s) { S.R.name = clean(s, 4) || T.NAMES[S.seed % T.NAMES.length]; go(S, true); }
const clean = (s, n) => [...String(s || '').replace(/[\s"'<>{}\\]/g, '')].slice(0, n).join('');
export function setLine(S, s) { S.R.line = clean(s, 16); hang(S); }
function hang(S) { const R = S.R; S.wall.push({ n: '第' + cn(R.n) + '任', who: R.name, s: R.line }); S.page = { t: 'wall', wall: S.wall, say: T.hung(S) }; }
function archive(S) {
  const R = S.R;
  S.reigns.push({ g: R.g, n: R.n, name: R.name, heirKey: R.heirKey, she: R.she, line: R.line, end: R.end, yrs: R.yr, val: { ...R.val }, swaps: R.swaps, own: R.own, fails: R.fails, ledger: R.ledger, dead: R.dead, ev: R.ev && { id: R.ev.id, name: C.events[R.ev.id].name, res: R.ev.res }, heroes: Object.fromEntries(Object.entries(R.heroes).map(([k, h]) => [k, { ...h, name: heroData(S, k).name }])), trio: R.trio, best: R.log.filter((x) => x.ask).slice(-6).map((x) => ({ who: x.who, ask: x.ask, mem: x.mem })), log: R.log.slice(-40).map((x) => ({ id: x.id, brief: x.brief, mem: x.fmem || x.mem, ok: x.ok, sw: x.sw, yr: x.yr })), flags: R.flags });
}
// 没有批语可点的那些页：点一下往下走
export function go(S, named) {
  if (S.step !== 'page') return; const p = S.page;
  if (p.t === 'intro') { if (S.R.g === 1 && !S.R.name && !named) { S.page = { t: 'name', sug: T.names(S) }; return; } S.page = null; return advance(S); }
  if (p.t === 'name') { if (!S.R.name) return; S.page = null; return advance(S); }
  if (p.t === 'take') { S.page = { t: 'line', sug: T.lineSug(S), rise: S.R.end === 'rise' }; return; }
  if (p.t === 'end') { const R = S.R; R.line = T.lastWords(S); hang(S); return; }
  if (p.t === 'wall') { const m = ctx(S), ep = T.epilogue(S, m); for (const h of ep.heroes) if (h.st === 'gone' && S.R.heroes[h.key].left) h.after = fill(heroData(S, h.key).gone, m); S.page = { t: 'epi', ...ep }; return; }
  if (p.t === 'epi') { archive(S); if (S.reigns.length >= 4) { S.page = { t: 'fin', ...T.finale(S, 'fall', ctx(S)) }; return; } return reign(S, S.heir); }
}

// ── 给界面看的 ──
export function hud(S) {
  const R = S.R;
  return { n: '第' + cn(R.n) + '任', name: R.name, yr: R.yr, val: { ...R.val }, realm: REALM[R.realm], far: R.far, far0: Math.max(R.far0, 5), cover: R.cover > 0, sense: R.sense, ev: R.ev && R.yr >= 2 && R.yr <= 10 && !R.ev.res ? { name: C.events[R.ev.id].name, due: C.events[R.ev.id].due, left: 10 - R.yr, p: pillars(S), played: R.ev.played, started: R.log.some((x) => x.id === R.ev.id + '.start') } : null };
}
export const TAG = { hero: '弟子', ev: '大事', debt: '旧账', low: '见底', st: '镜中' };
export function view(S) {
  if (S.step === 'page') return { ...S.page, hud: hud(S) };
  const card = cardOf(S), m = ctx(S), ref = S.cur.ref, R = S.R, r = S.res;
  const tag = ref.k === 'debt' ? (ref.c === 'a' ? '小事' : '旧账') : card.tag || TAG[ref.k];
  return {
    fresh: news(S, card, m),
    t: 'card', step: S.step, id: refId(ref), k: ref.k, c: ref.c || '', tag, yl: S.yl, year: R.yr, who: fill(card.who, m), role: fill(card.role, m), face: S.cur.face ?? card.face ?? '', hero: ref.k === 'hero' ? heroData(S, ref.key).name : '', art: card.art, brief: fill(card.brief, m), text: fill(card.text, m), big: ref.k === 'ev' && /^r|win|mid|lose|start/.test(ref.c) || ref.k === 'low',
    heart: S.cur.sense ? fill(card.heart, m) : '', lift: S.cur.sense && card.opts.some((o) => o.odds != null && !o.fixed), floor: floor(S), canSense: !!card.heart && !S.cur.sense && R.sense > 0 && S.step === 'pick', sensed: S.cur.sense, held: S.cur.held,
    past: ref.k === 'low' || (ref.k === 'debt' && ref.c !== 'a' && ref.from) ? T.past(S, ref) : '',
    opts: card.opts.map((o, i) => ({ i, label: fill(o.label, m), p: o.odds != null ? chance(S, o) : null, by: o.fixed ? '' : o.by, no: o.no || '', touch: touch(S, o), far: o.far || 0, note: o.note || '', free: ref.k === 'ev' && /^r/.test(ref.c) && !!R.ev.free[+ref.c[1] - 1] && o.odds != null, prep: preps(S, o), round: ref.k === 'ev' && /^r/.test(ref.c) && o.odds == null ? (o.win ? payOf(S, o) : -1) : 0, doom: ref.k === 'low' || /^jie/.test(ref.id || '') ? null : doom(S, o) })),
    res: r && { ...r, prep: r.ok || !card.opts[r.i].odds ? preps(S, card.opts[r.i]) : preps(S, card.opts[r.i].fail), label: fill(card.opts[r.i].label, m) }, strip: S.step === 'fail' ? { ...T.offer(S, r, swapCost(S)), vain: vain(S, card.opts[r.i]) } : null, hud: hud(S),
  };
}
// 头一回露面的小弟子，在他名字出来的那一屏底下注一句
const news = (S, card, m) => { const at = S.step === 'pick' ? 0 : 1, pick = fill(card.text, m), r = S.res, res = r ? (r.after || '') + (r.more || []).join('') : ''; return (S.cur.fresh || []).filter((n) => (at ? !pick.includes(n) && res.includes(n) : pick.includes(n))).map((n) => minor(S, n)).filter((q) => q.age).map((q) => `${q.n}，外门弟子，${cn(q.age)}岁`); };
const preps = (S, o) => (o?.prep && S.R.ev ? Object.entries(o.prep).map(([k, n]) => ({ n: S.R.ev.names[+k], up: n > 0 })) : []);
// 这一句批下去，哪样会见底：办成了也见底的（both：砸了也一样）、砸了才见底的
const doom = (S, o) => { const hit = (fx) => ['l', 'p', 'm', 'd'].find((k) => (fx?.[k] || 0) < 0 && S.R.val[k] + fx[k] <= 0) || ''; const a = hit(fxOf(S, o, o)), b = o.odds != null ? hit(fxOf(S, o, o.fail, false)) : ''; return a || b ? { sure: a, fail: a ? '' : b, bet: o.odds != null, both: !!(a && (o.odds == null || b)), last: S.R.lows >= K.lowMax } : null; };
// 办完了（或者砸了、还没定换不换）哪样已经见底：跟 next() 里那句一个算法。砸了认下来道心会加一点，先算进去
const floor = (S) => { const r = S.res, R = S.R; if (!r || r.end || r.fall || R.far <= 0 || R.end || inJie(S)) return null; const k = ['l', 'p', 'm', 'd'].find((q) => R.val[q] + (S.step === 'fail' && q === 'd' ? K.own : 0) <= 0); return k ? { k, last: R.lows >= K.lowMax } : null; };
// 砸了想换：换成办成的，是不是也照样见底
const vain = (S, o) => { if (S.step !== 'fail' || !S.pre || inJie(S)) return null; const p = JSON.parse(S.pre), d = doom({ ...p, cur: S.cur }, o); return d?.sure ? { k: d.sure, last: d.last } : null; };
const touch = (S, o) => { const s = {}; for (const [k, n] of Object.entries(fxOf(S, o, o))) if (n) s[k] = Math.sign(n) * (Math.abs(n) >= K.much * 2 ? 3 : Math.abs(n) >= K.much ? 2 : 1); return s; }; // 2 是大涨大跌，3 是伤筋动骨
