// 《掌门 点名》引擎：规则都在这里，不碰界面。S 是纯 JSON，随时能存、能读。
// 流程：create → S.card 是眼下该画的一张 → pick(选一句) / save(护灯) / setName → S.res 是结果 → go 往下走。
// 每一张从 N[k] 现搭出来：开的时候搭一回画给人看，点的时候再搭一回拿选项。两回之间不许变，要用随机就先存进 S.at。
import { CAST, IDS, TR, LIKE } from './cast.js';
import { EV, ITEM } from './events.js';
import * as T from './story.js';

export const VK = ['l', 'p', 'm', 'd', 'x'];
export const VN = { l: '灵石', p: '弟子', m: '名声', d: '道心', x: '功力' };
export const MON = ['除夕', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月', '除夕'];
const N1 = '零一二三四五六七八九十';
export const cn = T.cn;
export const lg = (n) => (n === 2 ? '两' : cn(n));
export const odds = (p) => { const n = Math.round(p * 20), a = Math.floor(n / 2), h = n % 2; return a ? N1[a] + '成' + (h ? '半' : '') : '半成'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ED = 8; // 选项换过先后就加一：旧存档会把眼下这一张重搭一遍

// ── 平衡用的旋钮，只在这里改 ──
export const Q = {
  start: { l: 40, p: 28, m: 28, d: 42, x: 4 }, cap: { l: 200, p: 80, m: 100, d: 100, x: 40 }, eat: 6, crop: 16, back: 3, snack: 8, stone: [.15, .35], wary: .15, blind: 0, watch: .42, soft: .1, keep: .5, ask: 1, kl: [0, .15, .4, .5], midn: 3, nap: .5, rum: .4, swap: .5, evn: 5, obj: { xia: ['l', 14], bian: ['m', 12], dan: ['d', 12] },
  byX: .03, byV: .004, midX: 4, mid: { m: 30, d: 48 },
  atk: -.05, atkX: .025, atkFr: .05, atkIt: { jian: .35, cun: .2, tong: .25, lv: .2, ling: .15, shi: .1, zei: .1, er: .12 }, atkSaid: .1, leave: 4,
};

// ── 随机 ──
export function rnd(S) { S.r = (S.r + 0x6d2b79f5) >>> 0; let t = S.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pickOf = (S, a) => a[Math.floor(rnd(S) * a.length)];
const shuffle = (S, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ── 开局 ──
const EMON = [1, 3, 5, 6, 9, 10];
function drawEvents(S, old = []) { // 六个月份里抽五个，一个月一件，互相冲突的不同时出。从前哪一局见过的，一定回来三件，别的尽量是没见过的：知道了底细，得有地方用
  for (let g = 0; g < 200; g++) {
    const all = shuffle(S, Object.keys(EV)), was = all.filter((e) => old.includes(e)), pool = [...was.slice(0, Q.back), ...all.filter((e) => !was.includes(e)), ...was.slice(Q.back)], got = [], ms = shuffle(S, EMON).slice(0, Q.evn);
    for (const m of ms) { const id = pool.find((e) => !got.some((x) => x.id === e || EV[e].no?.includes(x.id) || EV[x.id].no?.includes(e)) && EV[e].m.includes(m)); if (!id) break; got.push({ id, m }); }
    if (got.length === ms.length && (g > 150 || got.filter((x) => was.includes(x.id)).length >= Math.min(Q.back, was.length))) return got.sort((a, b) => a.m - b.m);
  }
}
const newer = (a, old) => { const b = a.filter((k) => !(old || []).includes(k)); return b.length ? b : a; }; // 从前没见过的先来
const newer0 = (a, was = []) => [...a.filter((i) => !was.includes(i)), ...a.filter((i) => was.includes(i))];
// 脚步每开一局重新派：个头和手都一样的两个人算一对，一对里头总是一个轻一个重，这一局谁轻谁重不一定。玩过的人就背不出答案来
const pr = (k) => CAST[k].h * 2 + CAST[k].s;
export const tv = (S, k, t) => (t === 'f' && S.fw?.[pr(k)] ? 1 - CAST[k].f : CAST[k][t]); // 这一局，这个人的个头、手、脚步是哪一样。要用 CAST 里的 f，都得从这里过
function flips(S, was) { for (;;) { const a = [0, 1, 2, 3].map(() => (rnd(S) < .5 ? 1 : 0)); if (!was || a.filter((x, i) => x !== was[i]).length > 1) return a; } } // 跟上一局比，至少有两对对调了
export function create(seed, meta = {}) { // meta：上一局是谁 lastK、脚步怎么派的 fw，从前见过的外事 ev、除夕的关 hz、人的事 pp
  const S = { v: 1, ed: ED, r: seed >>> 0, seed: seed >>> 0, me: '', K: '', life: 0, kills: 0, m: 0, val: { ...Q.start }, gone: [], objs: [], kn: {}, ppl: {}, evs: {}, hzk: {}, hzt: {}, lore: 0, asked: [], items: [], flags: {}, cross: {}, yl: [], q: [], plan: [], at: null, card: null, res: null, ck: '', stone: '', back: [], miss: 0, struck: 0, nm: 0, swap: 0, rum: [], sawL: 0, st: 0, knife: 0, kq: '', abs: [], log: [], fin: false };
  S.K = pickOf(S, IDS.filter((k) => k !== meta.lastK)); S.vt = meta.fw || meta.lastK ? 1 : 0; S.fw = flips(S, meta.fw || (meta.lastK && [0, 0, 0, 0])); // vt：从前开过一局。早先的册子里没有 fw，那时候的脚步照 CAST 里的
  S.tro = shuffle(S, ['h', 's', 'f']);
  for (const k of IDS) S.ppl[k] = { tr: 0, see: { h: 1 }, n: [] };
  const ord = (c) => { const q = shuffle(S, IDS), z = (k) => (meta.pp?.includes(c + k) ? 1 : 0); return q.sort((x, y) => z(x) - z(y)); }, a = ord('S'), b = ord('D'); S.pq = [];
  for (let i = 0; i < 8; i++) { S.pq.push(['S', a[i]]); S.pq.push(['D', b[i]]); }
  S.pq.splice(0, 3, ['S', a[0]], ['S', a[1]], ['D', b[0]]); S.pq.splice(3, 1); // 头两张都是可疑的事
  S.pq = [...new Set(S.pq.map((x) => x.join()))].map((x) => x.split(',')); for (const k of IDS) for (const c of ['S', 'D']) if (!S.pq.some((x) => x[0] === c && x[1] === k)) S.pq.push([c, k]);
  S.ev = drawEvents(S, meta.ev);
  for (const e of S.ev) if (meta.ev?.includes(e.id)) S.evs[e.id] = { n: 1, pick: 0, old: 1 }; // 从前哪一局见过，这回一上来就认得
  S.ho = meta.hz || []; const tr = pickOf(S, newer(hzAt(S, 0, (h) => h.tr), S.ho)); S.hz = [1, 2, 3].map((n) => (T.HZ[tr].at === n ? tr : pickOf(S, newer(hzAt(S, n, (h) => !h.tr), S.ho)))); // 三关里头，总有一关是认人的
  S.vars = shuffle(S, Object.keys(T.VAR)); S.mo = newer0(shuffle(S, T.MISS.map((_, i) => i)), meta.ms); // 跟丢了的几种说法，上一局用过的往后放
  S.q = ['knock']; // 先死一回，再倒回去看这一晚上
  next(S);
  return S;
}

// ── 人 ──
export const gone = (S, k) => S.gone.includes(k);
export const living = (S) => IDS.filter((k) => !gone(S, k));
const inno = (S) => living(S).filter((k) => k !== S.K);
const nm = (S, k) => (gone(S, k) ? CAST[k].sub : CAST[k].short || CAST[k].name);
const ta = (k) => (CAST[k].she ? '她' : '他');
const note = (S, k, n) => { if (S.ppl[k].n.includes(n)) return; S.ppl[k].n.push(n); if (k === S.K) keepLog(S, { n }); };
const keepLog = (S, x) => (S.log ||= []).push({ l: S.life, m: S.m, ...x }); // 要杀你的人哪一回露过什么，收场的时候回头看
const news = (S, k, ts) => { const s = S.ppl[k].see, t = [...(ts || '')].filter((t) => !s[t]); for (const q of t) { s[q] = 1; if (k === S.K) keepLog(S, { see: q }); } return t.length ? `${CAST[k].name}，${t.map((q) => TR[q][tv(S, k, q)]).join('，')}` : ''; }; // 头一回留意到的样子，记在名册上
const ALONE = ['guan', 'zei', 'tun']; // 半夜的事，没有人来叫你
// 认人的关：拿哪一样来认，头一回碰上的时候定下来。得有一个好人，那一样跟要杀你的人正好相反
const opp = (S, t) => inno(S).filter((k) => tv(S, k, t) !== tv(S, S.K, t));
const fitHz = (S, id) => { const h = T.HZ[id], t = S.hzt[id]; return living(S).length >= (h.min || 0) && (!h.tr || (t ? [t] : ['h', 's', 'f']).some((q) => opp(S, q).length)); }; // 人太少了，有的关就摆不开
const hzAt = (S, n, f = () => 1) => Object.keys(T.HZ).filter((k) => (!n || T.HZ[k].at === n) && f(T.HZ[k], k) && fitHz(S, k));
function pickTr(S) { const a = ['h', 's', 'f'].filter((t) => opp(S, t).length), b = a.filter((t) => S.kn[t] == null); return pickOf(S, b.length && rnd(S) < Q.blind ? b : a) || 'h'; }
const fresh = (S) => S.hz.filter((h) => !S.hzk[h] && S.letter !== h && !S.rum.includes(h));
function rumor(S, id) { // 山下来的人捎来一句闲话：除夕要用的东西，是山上哪个人去镇上置办的。没有说是谁
  const h = ALONE.includes(id) || rnd(S) >= Q.rum ? '' : fresh(S)[0]; if (!h) return ''; S.rum.push(h); return T.HZ[h].rum;
}
function caller(S, id) { // 外头来了人，挑一个手脚你还没留意过的来叫你
  if (ALONE.includes(id)) return ''; const c = living(S).flatMap((k) => ['s', 'f'].filter((t) => !S.ppl[k].see[t]).map((t) => ({ k, t }))); if (!c.length) return ''; const a = pickOf(S, c); return { ...a, v: Math.floor(rnd(S) * 2), mk: news(S, a.k, a.t) };
}
const KNOW = { h: ['那人个子不高。', '那人个子很高。'], s: ['那人的手是软的，没有茧子。', '那人的手上全是茧子。'], f: ['那人走路没有声音。', '那人走路一步一个响。'] };
const learn = (S, t, q) => { if (S.kn[t] == null) keepLog(S, { t, q }); S.kn[t] = tv(S, S.K, t); }; // q：看见的那一句原话，名册上照着记，不替人下结论
const nextTrait = (S) => S.tro.find((t) => S.kn[t] == null) || S.tro[0];
export const TK = { h: '个头', s: '手', f: '脚步' }; const noted = (S, ts) => `那人的${[...new Set(ts)].map((t) => TK[t]).join('和')}${S.life ? '，写进了名册' : ''}`; // 头一夜还没有见过名册
const said = (S) => { const a = (S.log || []).filter((x) => x.t && S.kn[x.t] != null); return [...a, ...Object.keys(TR).filter((t) => S.kn[t] != null && !a.some((x) => x.t === t)).map((t) => ({ t }))].map((x) => [x, x.q || TR[x.t][S.kn[x.t]]]); }; // 记下来的原话，先来的在前；老存档没有原话，写那一样
export const looks = (S) => S.tro.filter((t) => S.kn[t] != null).map((t) => TR[t][S.kn[t]]);

// ── 填字 ──
const base = (S) => { const c = { K: CAST[S.K].short || CAST[S.K].name, KT: ta(S.K), L: CAST[S.K].lost.n, me: S.me }; for (const k of IDS) c[k] = nm(S, k); return c; };
const step = (S, q) => { const [k, a, b] = q.split('|'); return tv(S, k, 'f') ? b : a; }; // {~shen|轻的|重的}：这一局沈砚走路是哪一样，就说哪一句
export const fill = (S, s, x = {}) => { const m = { ...base(S), ...x }; return String(s || '').replace(/\{([^}]*)\}/g, (_, k) => (k in m ? m[k] : k[0] === '~' ? step(S, k.slice(1)) : '')); };
const byOf = (S, b) => (b.t === 'f' ? CAST[b.k].by.f[tv(S, b.k, 'f')] : CAST[b.k].by[b.t])[b.v || 0], sayOf = (S, k, t) => (t === 'f' ? CAST[k].say.f[tv(S, k, 'f')] : CAST[k].say[t]); // 来叫你的那个人、别人说起的那个人

// ── 每一张 ──
const tell = (o) => ({ t: 'tell', ...o });
const per = (S, k) => ({ id: k, who: CAST[k].name, sub: CAST[k].role, face: CAST[k].face });
const askLines = (S, ks) => ks.map((k) => CAST[k].ask).join('');
const FACE1 = { heng: 'heng-0', man: 'man-0', shen: 'shen-0', lu: 'lu-2', qian: 'qian-0' };
export const faceOf = (k, mood = '') => { const f = CAST[k].face; return f.includes('*') ? (mood ? f.replace('*', mood) : FACE1[k]) : f; };
const named = (S, id, n = 4) => shuffle(S, [CAST[id].name, ...LIKE[id], pickOf(S, IDS.filter((k) => k !== id).flatMap((k) => LIKE[k]))].slice(0, n));

const askd = (ks) => (ks.length ? `${ks.map((k) => CAST[k].name).join('、')}问过“谁？”` : '');
const ones = (S, f) => { const c = CAST[S.K], one = S.gone.length === 1 && c[f + 1]; return one ? one.replaceAll('{XT}', ta(S.gone[0])).replaceAll('{XN}', CAST[S.gone[0]].name) : c[f]; }; // 只少了一个人，就别说“一个一个”
const lampOf = (S) => CAST[S.K].lost.l || CAST[S.K].lost.n;
const N = {
  proA: () => tell({ tag: '除夕', ...pro('a') }),
  proB: () => tell({ tag: '除夕', ...pro('b'), tx: T.ORDER.map((k) => CAST[k].din).join('') + T.PRO.b.last }),
  proD: () => tell({ tag: '除夕', face: 'people/a3', who: '师父', h: T.PRO.d.h, art: T.PRO.d.art, tx: T.PRO.d.tx }),
  roll: (S) => ({ t: 'roll', tag: '子时', who: '点名', art: 'hall-4', tx: T.PRO.roll, rows: IDS.map((k) => ({ id: k, n: CAST[k].name, job: CAST[k].role, line: CAST[k].roll })), ask: T.PRO.name }),
  named: () => tell({ tag: '子时', who: '点名', art: 'legacy-5', tx: T.PRO.named, end: 1 }),
  knock: (S) => ({ t: 'card', tag: '三更', who: T.KNOCK.h, art: T.KNOCK.art, tx: T.KNOCK.tx, opts: T.KNOCK.o.map((o) => ({ t: o.t, run: () => { const c = o.c[tv(S, S.K, o.w)]; learn(S, o.w, c); return { tx: o.a, x: { c }, know: [o.w], cl: [c], die: 'K' }; } })) }),
  dead: (S) => ({ t: 'black', big: S.life === 0 ? T.DEAD0 : fill(S, T.DEAD[0], { n: cn(S.life + 1), m: MON[S.m] }), go: S.me ? '往前走' : '从头说起' }),
  low: (S) => ({ t: 'tell', tag: MON[S.m], who: T.LOW[S.at.w].h, art: T.LOW[S.at.w].art, tx: T.LOW[S.at.w].tx, end: 1 }),
  lamps: (S) => { S.at.lamps ||= drawLamps(S); return { t: 'lamps', tx: T.LAMP.tx[Math.min(S.life, T.LAMP.tx.length - 1)] + (kinP(S) && S.asked.includes('who') && !still(S) ? T.LAMP.hint : ''), lamps: S.at.lamps, hands: S.at.lamps.length - 1 }; },
  out: (S) => ({ t: 'black', tx: S.at.tx, go: '接着' }),
  seal: () => ({ t: 'black', tx: T.SEAL, go: '睁开眼' }),
  hai: (S) => {
    const L = S.life, left = T.ASK.filter((a) => !S.asked.includes(a.k)).slice(0, 3), x = S.gone.at(-1), dn = S.lost === 'p' ? CAST[x].dinNo : '';
    const opts = left.map((a) => ({ t: a.t, fx: a.fx, a: a.a, run: () => { S.asked.push(a.k); return {}; } })); if (!opts.length) opts.push({ ...T.ASKED });
    return { t: 'card', tag: '除夕', who: '师父', h: `第${cn(L + 1)}回`, face: 'people/a3', art: 'story-1', tx: fill(S, T.HAI[Math.min(L - 1, T.HAI.length - 1)], { din: dn }), opts, free: 1 };
  },
  roll2: (S) => {
    if (S.lost !== 'p') return tell({ tag: '子时', who: '点名', art: 'legacy-5', tx: S.lost === 'k' ? fill(S, T.ROLLK) : T.ROLLOK });
    const x = S.gone.at(-1), b = S.gone.length; if (!S.at.ask) { S.at.ask = shuffle(S, inno(S)).slice(0, Q.ask); for (const k of S.at.ask) note(S, k, 'ask'); }
    return tell({ tag: '子时', who: '点名', art: 'legacy-5', tx: fill(S, b === 1 && x === IDS[0] ? T.ROLL2A : T.ROLL2[Math.min(b - 1, T.ROLL2.length - 1)], { X: CAST[x].name, i: cn(IDS.indexOf(x) + 1), b: lg(b), ask: askLines(S, S.at.ask) }), mark: askd(S.at.ask) });
  },
  night0: (S) => ({ t: 'card', tag: '三更', who: T.NIGHT0.h, art: T.NIGHT0.art, tx: fill(S, T.NIGHT0.tx, { know: said(S).map(([, q]) => `你还记得，${q.replace(/^你|。$/g, '')}。`).join('') }), opts: T.NIGHT0.o.map((o) => ({ ...o, ...(Array.isArray(o.n?.a) ? { n: { ...o.n, a: o.n.a[S.seed % o.n.a.length] } } : {}), clue: o.c ? 1 : 0, die: undefined })) }),
  dawn: (S) => { const n = nth(S, 'dawn'); return tell({ tag: '正月初一', who: '天亮了', art: 'seasons-4', tx: (n === 1 && S.life > 1 ? T.DAWNB : '') + (n === 1 && S.vt ? T.DAWNV : T.DAWN[Math.min(n - 1, T.DAWN.length - 1)]) }); },
  patch: (S) => { const x = S.gone.at(-1), c = CAST[x]; return tell({ tag: '正月', who: T.GONE.h, art: c.patchArt, tx: c.patch, moved: c.cost, movedT: c.costT }); },

  E: (S) => {
    const { id } = S.at, e = EV[id], st = S.evs[id] || { n: 0 }, two = st.n > 0, dream = st.old && st.n === 1, c = two ? e.two : e.one, by = (S.at.by ??= c.solo ? '' : caller(S, id));
    const ord = two ? [0, 1, 2] : (S.at.ord ??= shuffle(S, [0, 1, 2])), kw = !two && c.know && S.asked.includes(c.know.k) ? c.know : null; // 头一回，选法的先后每局打乱；问过师父那一句的，头一回就说得出第二回的话
    return { t: 'card', tag: dream ? '似曾相识' : two ? '前世' : MON[S.m], who: c.who || e.who, h: c.h, face: c.face || e.face, art: c.art || e.art, tx: (by ? `${byOf(S, by)}“${e.ann}”` : '') + (dream ? T.DREAM : '') + c.tx, mark: by ? by.mk : '', know: two, show: two ? 'num' : 'new', opts: ord.map((i) => ({ ...(kw?.i === i ? { ...e.two.o[kw.of], note: kw.note } : c.o[i]), sure: two, run: () => { S.evs[id] = { n: st.n + 1, pick: i, seen: two ? [...new Set([...(st.seen || []), i])] : [] }; return { rum: rumor(S, id) }; } })) };
  },
  plan: (S) => ({ t: 'plan', tag: '前世', who: T.PLAN.h, art: 'books/2', tx: T.PLAN.tx, big: inno(S).length ? T.PLAN.big : '', rows: S.ev.filter((e) => S.evs[e.id]?.n >= 2).map((e) => ({ id: e.id, m: MON[e.m], who: EV[e.id].two.who || EV[e.id].who, h: EV[e.id].two.h, pick: S.evs[e.id].pick, opts: EV[e.id].two.o.map((o, i) => ({ t: fill(S, o.t), fx: o.fx, item: o.item, seen: !!S.evs[e.id].seen?.includes(i), risky: o.odds != null })) })), rest: S.ev.filter((e) => !(S.evs[e.id]?.n >= 2)).map((e) => MON[e.m]) }),
  P: (S) => { const { id, c } = S.at, d = CAST[id][c], mk = (S.at.mk ??= news(S, id, d.see)); return { t: 'card', tag: MON[S.m], ...per(S, id), face: faceOf(id, c === 'S' ? '1' : ''), h: d.brief, art: d.art, tx: d.text, mark: mk, id, show: 'arr', opts: d.opts.map((o) => ({ ...o, run: () => { if (c === 'S') note(S, id, 's'); return { mark: news(S, id, o.see) }; } })) }; },
  night: (S) => {
    if (S.at.ab == null) { S.at.ab = absent(S); if (S.at.ab) (S.abs ||= []).push(S.at.ab); }
    const n = T.NIGHT[S.at.i], O = T.NOPT, i = (S.life * 4 + S.at.i) % 4, w = living(S).filter((k) => canWatch(S, k)), opts = [];
    if (w.length) opts.push({ ...O.watch, run: () => ({ next: [{ k: 'who', w: 'watch' }] }) });
    opts.push({ ...O.talk, run: () => ({ next: [{ k: 'who', w: 'talk' }] }) });
    if (S.lore < 4) opts.push({ t: O.lore[S.lore], note: '看看从前出过什么事', run: () => ({ next: [{ k: 'lore' }] }) });
    opts.push({ t: O.train.t, fx: O.train.fx, a: O.train.a[i], sure: 1 }, { t: O.sleep.t, fx: O.sleep.fx, a: O.sleep.a[i], sure: 1 });
    return { t: 'card', tag: '夜里', who: n.h, art: n.art, tx: (nth(S, 'n' + S.at.i) % 2 ? n.tx : T.NIGHT2[S.at.i]) + absLine(S.at.ab), show: 'num', opts };
  },
  who: (S) => {
    const w = S.at.w === 'watch', z = S.at.paid ? 1 : trail(S), wr = z < 1 && living(S).some((k) => canWatch(S, k) && times(S, k)), wy = wr && nth(S, 'wary') < 3; // 起了疑心那句只说头两回，后来看人名底下写的把握就够了
    return { t: 'card', tag: '夜里', who: w ? '跟着谁' : '找谁说话', tx: w ? (S.at.paid ? T.WHO.paid : S.nm >= 2 ? T.WHO.sure[(S.seed + Math.floor((S.nMiss || 0) / 2)) % T.WHO.sure.length] : (S.nm ? T.WHO.soft : !wr ? T.WHO.watch : wy ? T.WHO.ask : '') + (wy ? T.WHO.wary : '')) : T.WHO.talk, grid: 1, show: 'num', gp: w ? z : null, gpT: !wr ? '凭功力，跟得住的把握' : living(S).some((k) => canWatch(S, k) && !times(S, k)) ? '没跟过的人，跟得住的把握' : '', opts: [...living(S).map((k) => ({ t: CAST[k].name, face: faceOf(k), dis: w && !canWatch(S, k) ? '盯过了' : '', note: (w ? times(S, k) : S.ppl[k].t) ? (w ? (z < 1 ? `再跟，${odds(trail(S, k))}` : '盯过一回') : '说过了') : CAST[k].role, ...(w ? { odds: z < 1 ? trail(S, k) : 1, n: {} } : {}), run: (ok) => (w ? watch(S, k, ok) : talk(S, k)) })), ...(w && z < 1 ? [{ ...T.WHO.snack, ...(S.snk === S.life ? { note: '' } : {}), fx: { l: -Q.snack }, wide: 1, pay: 1, dis: S.snk === S.life ? '今年请过一回了' : S.val.l > Q.snack ? '' : S.val.l === Q.snack ? '花完见底' : `要${cn(Q.snack)}灵石`, run: () => { S.snk = S.life; return { next: [{ k: 'who', w: 'watch', paid: 1 }] }; } }] : [])] };
  },
  seen: (S) => { const { id, tx } = S.at; return tell({ tag: '夜里', ...per(S, id), face: faceOf(id, S.at.mood), h: S.at.h, art: S.at.art, tx: fill(S, tx, { X: nm(S, id) }), mark: S.at.mk, mark2: S.at.mk2, gain: S.at.gain, near: S.at.near ? [id, S.at.near] : null }); },
  lore: (S) => { const r = T.LORE[S.lore]; S.at.i ??= S.lore++; const x = T.LORE[S.at.i] || r; return tell({ tag: '旧事', who: x.h, art: x.art, tx: x.tx }); },
  V: (S) => {
    if (S.at.la == null) { S.at.la = S.life > 1 && S.jl === S.life - 1 ? 1 : 0; S.jl = S.life; } // 上一回活到了七月，才说得出上回这个月怎么样
    const { id } = S.at, v = T.VAR[id], last = S.at.redo ? T.LASTR[S.at.redo - 1] : S.at.la ? v.last || T.LAST : '', lg1 = S.gone.at(-1), X = lg1 ? CAST[lg1].name : '师父';
    if (id === 'meng') { S.at.x ||= pickOf(S, S.gone); S.at.ns ||= named(S, S.at.x); const x = S.at.x; return { t: 'card', tag: '变数', names: 1, who: v.h, art: v.art, tx: fill(S, v.tx, { quiz: CAST[x].quiz, XT: ta(x), lot: S.gone.length > 1 ? '少了的那些人里头，有一个，' : '少了的那个人，' }), grid: 1, opts: S.at.ns.map((n) => ({ t: n, fx: { d: n === CAST[x].name ? 6 : -8 }, a: n === CAST[x].name ? v.ok : v.no })) }; }
    if (id === 'xin') { S.at.hz ??= S.hz.find((h) => !S.hzk[h] && !T.HZ[h].tr) || ''; const h = S.at.hz; return { t: 'card', tag: '变数', show: 'arr', who: v.h, art: v.art, tx: last + fill(S, v.tx, { hint: h ? T.HZ[h].hint : '你走吧，别在山上过年' }), opts: v.o.map((o) => ({ ...o, run: () => { if (h) S.letter = h; return {}; } })) }; }
    if (id === 'he') S.sawL = 1; // 河灯上的名字，见过一眼
    return { t: 'card', tag: '变数', who: v.h, art: v.art, tx: last + fill(S, v.tx, { n: lg(living(S).length + 1), lamp: lampOf(S) }), mark: id === 'he' ? '河灯上的名字，算一样凭据' : '', show: 'arr', opts: v.o.map((o) => ({ ...o, t: o.t.replace('{X}', X), a: o.a.replaceAll('{X}', X) })) };
  },
  mid: (S) => {
    const M = T.MID, liu = !gone(S, 'liu'), x = [...S.gone].reverse().find((k) => !(S.said || []).includes(k)) || S.gone.at(-1);
    if (!S.at.ask) { const sh = shuffle(S, living(S)).slice(0, Q.midn), i = sh.filter((k) => k !== S.K), z = rnd(S) < Q.nap; S.at.nap = z ? i[0] || '' : ''; S.at.ask = z ? i.slice(1) : i; S.at.ord = sh.map((k) => [k === S.K ? 'still' : k === S.at.nap ? 'nap' : 'ask', k]); } // 只看得见几个人的脸：要杀你的人不一定在里头，没有问的也不一定是他
    const f = { bowl: M.bowl[liu ? 0 : 1], who: liu ? '刘婶' : '有人' };
    return { t: 'card', tag: '中秋', who: M.h, art: M.art, tx: fill(S, nth(S, 'mid') > 1 ? M.tx2 : M.tx, f), show: 'arr', opts: M.o.filter((o) => o.k !== 'say' || inno(S).length).map((o) => ({ ...o, a: o.k === 'say' ? fill(S, o.a, { X: CAST[x].name, ask: S.at.ord.map(([w, k]) => CAST[k][w]).join(''), rest: living(S).length > S.at.ord.length ? M.rest : '' }) : o.a, run: () => { if (o.k === 'say') { (S.said ||= []).push(x); for (const k of S.at.ask) note(S, k, 'ask'); if (S.at.ord.some(([w]) => w === 'still')) keepLog(S, { mid: 1 }); return { mark: askd(S.at.ask) }; } return {}; } })) };
  },
  prep: (S) => {
    const L = T.LA, i = S.at.i; if (!i) S.req ||= shuffle(S, [...S.hz.map((h) => T.HZ[h].req), T.LA.fill[(S.seed + S.life * 3) % T.LA.fill.length]]).join(''); // 退回腊月，报上来的还是那几样
    const less = (o) => { const n = (o.need?.m || 0) - S.val.m, l = -S.val.l - (o.fx.l || 0); return n > 0 ? `名声还差${cn(n)}` : o.fx.l && l > 0 ? `灵石还差${lg(l)}块` : ''; }; // 还差什么
    if (!i) S.had = L.o.filter((o) => o.big && !less(o)).map((o) => o.k); // 头一件的时候还请得起的，第二件请不起了也得摆着，灰着写明还差多少
    const rk = (o) => (less(o) ? 2 : o.big ? 0 : 1), o = L.o.filter((o) => !(S.did || []).includes(o.k) && !(o.k === 'fu' && S.items.includes('fu')) && !(o.k === 'er' && S.val.p < 6) && !(o.k === 'gou' && S.items.includes('cun')) && !(o.big && (!inno(S).length || (i && less(o) && !S.had?.includes(o.k))))).sort((a, b) => rk(a) - rk(b)).map((o) => ({ ...o, note: o.k === 'cun' && S.items.includes('gou') ? '开席以前没人敢动手，黄狗就用不上了' : o.note, sure: 1, dis: less(o), run: () => { (S.did ||= []).push(o.k); return {}; } }));
    return { t: 'card', tag: '腊月', who: i ? '还有一件' : L.h, art: L.art, tx: fill(S, S.at.redo ? L.re : !i && nth(S, 'la') > 1 ? L.tx2[S.at.vn % L.tx2.length] : L.tx[i], { req: S.req }), show: 'num', opts: o };
  },
  eve: (S) => {
    const n = living(S).length + 1, its = S.items.filter((k) => ['jian', 'dao', 'tong', 'shi', 'zei', 'lv'].includes(k)).map((k) => ITEM[k].n.replace(/^天衍宗的?/, '')), g = (its.length ? `${its.join('、')}也在。` : '') + (S.items.includes('ling') ? T.EVE.ling : ''); let z = '';
    let mk = '', c = ''; if (S.items.includes('zei')) { S.at.t ??= nextTrait(S); const t = S.at.t; c = T.EVE.c[t][tv(S, S.K, t)]; learn(S, t, c); z = fill(S, T.EVE.zei, { c }); mk = noted(S, [t]); }
    return tell({ tag: '除夕', who: T.EVE.h, art: T.EVE.art, tx: fill(S, nth(S, 'eve') > 1 ? T.EVE.tx2 : T.EVE.tx, { n: lg(n), help: g + (S.flags.er ? '两个弟子留下来陪你守岁。' : ''), swap: S.swap && !S.items.includes('cun') ? T.EVE.swap : '' }) + z + (S.items.includes('cun') ? T.EVE.cun : '') + T.EVE.warn, mark: mk, cl: c ? [c] : null });
  },
  hz: (S) => {
    const id = S.hz[S.at.i], h = T.HZ[id], known = !!S.hzk[id] || S.letter === id, dog = h.at === 1 && S.items.includes('gou'), dao = h.at > 1 && S.items.includes('dao'), sniff0 = dog ? h.dog : dao ? h.dao : '', bad = dog ? '狗不让' : '道士摇头', tag = ['', '开席以前', '席上', '子时以前'][h.at];
    const t = h.tr ? (S.hzt[id] ||= pickTr(S)) : ''; if (t) S.at.fl ??= rnd(S) < .5 ? 0 : 1; // fl：要命的那个排在头里还是后头
    S.at.x ??= pickOf(S, t ? opp(S, t) : inno(S)) || S.K; S.at.ord ??= shuffle(S, [0, 1, 2]); // 选项的先后每回不一样，不然要命的老在头一条
    const M = { X: nm(S, S.at.x) }; if (t) { const v = tv(S, S.K, t), W = h.who[t], z = S.at.fl, l = looks(S); Object.assign(M, { A: h.lb ? h.lb[z] : W[v][0], B: h.lb ? h.lb[1 - z] : W[1 - v][0], p: h.pair.replace('{0}', W[z ? 1 - v : v][1]).replace('{1}', W[z ? v : 1 - v][1]), kn: S.kn[t] != null ? T.HZ2.kn.yes : l.length ? T.HZ2.kn.no[l.length - 1] : T.HZ2.kn.none, rem: S.kn[t] != null ? T.HZ2.kn.rem.replace('{w}', KNOW[t][v]) : '' }); }
    const px = (s) => s.replace(/\{(X|A|B|p|kn|rem)\}/g, (_, q) => M[q] ?? ''), now = () => { if (!t || S.kn[t] != null) return {}; learn(S, t, h.q + h.who[t][tv(S, S.K, t)][1]); return { know: [t] }; }; // 认人的关，过没过得去，都认得出一样
    const sniff = px(sniff0), warn = known ? '' : sniff;
    if (known) { const P = T.HZ2.pass, R = T.HZ2.trap, g = h.o[2], alt = other(S, S.at.i + 1); return { t: 'card', tag: S.hzk[id] ? '前世' : tag, who: h.h, art: h.art, tx: (S.hzk[id] ? px(h.two) : px(h.tx) + '你想起了那封信。') + sniff, know: 1, show: 'num', opts: [{ t: P.t, note: alt.length ? P.note2 : P.note, fx: P.fx, a: px(P.a[id]) + (alt.length ? T.HZ2.seen : ''), sure: 1, run: () => { S.hzk[id] = 1; if (alt.length) { S.hz[S.at.i + 1] = pickOf(S, newer(alt, S.ho)); S.newer = S.at.i + 1; } return {}; } }, { ...R, note: S.st ? R.note3 : looks(S).length > 2 ? R.note2 : R.note, a: px(g.a), c: h.c, n: { ...g.n, a: px(g.n.a), die: 'hz' }, hz: id, trt: t, run: now }] }; }
    return { t: 'card', tag, who: h.h, art: h.art, tx: (S.newer === S.at.i && S.at.i ? T.HZ2.newer : '') + px(h.tx) + warn, show: 'new', opts: S.at.ord.map((i) => { const o = h.o[i]; return { ...o, t: px(o.t), a: px(o.a), c: h.c, die: o.die ? 'hz' : '', n: o.n && { ...o.n, a: px(o.n.a), die: 'hz' }, bad: warn && !i ? bad : '', hz: id, trt: t, run: () => { if (!o.die) S.hzk[id] = 1; return now(); } }; }) };
  },
  two: (S) => ({ t: 'card', tag: '除夕', ...per(S, S.K), face: faceOf(S.K, '2'), h: T.TWO.h, art: T.TWO.art, tx: fill(S, S.at.re ? T.TWO.re : T.TWO.tx), opts: [{ t: T.TWO.o.t, run: () => ({ next: ['conf'] }) }, ...(S.at.re ? [] : [{ t: T.TWO.run.t, a: fill(S, T.TWO.run.a), run: () => ({ die: 'K', again: [{ k: 'two', re: 1 }] }) }])] }),
  hall: (S) => ({ t: 'card', tag: '子时', who: T.HALL.h, art: T.HALL.art, tx: fill(S, S.at.re ? T.HALL.re : S.at.bk ? T.HALL.bk : T.HALL.tx, { n: lg(living(S).length), er: S.flags.er ? T.HALL.er : '', pf: pfLine(S), warn: S.flags.dark ? T.HALL.warn[S.flags.dark - 1] : '' }), grid: 1, opts: [...living(S).map((k) => ({ t: CAST[k].name, face: faceOf(k), x: S.cross[k] ? 1 : 0, note: CAST[k].role, run: () => ({ next: [{ k: 'say', id: k }] }) })), { t: T.HALL.all, note: T.HALL.left[S.flags.dark === 1 ? 1 : 0], wide: 1, by: 'x', p: atkP(S), n: { die: 'K' }, run: () => attack(S, 'all') }] }),
  say: (S) => {
    const k = S.at.id ||= S.K, me = k === S.K, G = T.HALL.say, tr = looks(S), F = (t) => fill(S, t, { X: nm(S, k), XT: ta(k), wp: wpn(S) }), opts = [], pf = (o) => ({ ...o, by: 'x', p: atkP(S, 1), n: { die: 'K' } });
    if (S.ppl[k].k2) opts.push({ t: F(G.name[0]), note: F(G.name[1]), a: fill(S, T.HALL.name), run: () => ({ next: ['conf'] }) });
    else if (me && S.knife) opts.push({ t: F(G.got[0]), note: F(G.got[1]), a: F(T.HALL.got), run: () => ({ next: ['caught'] }) }); // 当场抓住过一回，知道刀在哪只手里
    else {
      if (S.sawL) opts.push({ t: T.CAUGHT.o.lamp.t, note: F(G.lamp), n: { die: 'K' }, run: () => ({ next: [{ k: 'nameq', w: 'lamp', say: 1, id: k }] }) });
      if (S.st || living(S).some((q) => S.ppl[q].k1)) opts.push({ t: G.stone[0], note: fill(S, G.stone[tr.length > 2 ? 1 : 2], { p: odds(stoneP(S)) }), n: { die: 'K' }, run: () => (me && rnd(S) < stoneP(S) ? { tx: fill(S, T.HALL.stone), next: [{ k: 'caught', s: 1 }] } : attack(S, 'stone', k)) }); // 光有石头，那人赖得掉；三样样子也对上了，把握大些。帮手、亲近的人也算在里头
      if (!opts.length) opts.push(pf({ t: tr.length ? `“${tr.join('，')}，就是你”` : '“就是你”', note: G.only, run: () => attack(S, 'said', k) })); // 手里有凭据，就用不着空口说
    }
    opts.push({ t: G.no, note: G.back, run: () => ({ next: [{ k: 'hall', bk: 1 }] }) });
    return { t: 'card', tag: '子时', ...per(S, k), face: faceOf(k), h: '你停在这个名字上', art: 'hall/6', tx: F(G.tx), show: 'num', opts };
  },
  caught: (S) => {
    const C = T.CAUGHT, p = S.ppl[S.K], opts = []; note(S, S.K, 'got');
    if (p.k2) opts.push({ t: fill(S, C.o.name.t), a: fill(S, T.HALL.name.replace(/^念到.*?“/, '“')), run: () => ({ next: ['conf'] }) });
    else opts.push(S.sawL ? { t: C.o.lamp.t, run: () => ({ next: [{ k: 'nameq', w: 'lamp' }] }) } : { t: fill(S, C.o.gone.t), run: () => ({ next: [{ k: 'nameq', w: 'gone' }] }) });
    if (!p.k2 && S.lore >= 3) opts.push({ t: fill(S, C.o.board.t), odds: C.o.board.odds, a: fill(S, C.o.board.a), n: { a: fill(S, C.o.board.n) }, run: (ok) => ({ next: [ok ? 'conf' : { k: 'end', e: 'mute' }] }) });
    if (p.k2) opts.push({ t: C.o.why.t, run: () => ({ next: ['conf'] }) }); else if (!S.at.why) opts.push({ t: C.o.why.t, run: () => ({ next: [{ k: 'caught', why: 1, s: S.at.s }] }) }); // 空口问，问不出来：得先让那人知道，你也记得
    const fr = helpers(S).fr[0], got = (S.flags.er ? C.er : '') + Object.keys(C.it).filter((k) => S.items.includes(k)).slice(0, S.flags.er ? 1 : 2).map((k) => C.it[k]).join(''), its = S.at.why ? '' : got || (fr ? fill(S, C.fr, { F: nm(S, fr) }) : '');
    return { t: 'card', tag: '子时', ...per(S, S.K), face: faceOf(S.K, '2'), h: '抓住了', art: 'hall/6', tx: fill(S, C.tx[S.at.why ? 2 : S.at.s ? 1 : 0], { b: lg(S.gone.length), got: CAST[S.K].got, emp: CAST[S.K].emp }) + its, opts };
  },
  nameq: (S) => { // 念对名字，才问得出为了谁。say：还没有抓住，念错了他就动手
    const { w, say } = S.at, id = S.at.id || S.K, M = T.NAME[w], x = S.gone.at(-1), right = w === 'lamp' ? lampOf(S) : CAST[x].name; if (w === 'gone') S.kq = x;
    S.at.ns ||= w === 'lamp' ? shuffle(S, [right, ...CAST[S.K].lost.like]) : named(S, x);
    return { t: 'card', tag: '子时', names: 1, ...per(S, id), face: faceOf(id, say ? '' : '2'), h: fill(S, M.h), art: 'legacy-5', tx: fill(S, M.tx, w === 'gone' ? { i: cn(IDS.indexOf(x) + 1), quiz: CAST[x].quiz, XT: ta(x) } : {}), grid: 1, opts: S.at.ns.map((n) => ({ t: n, run: () => {
      if (n === right && id === S.K) return { tx: fill(S, M.ok, { X: n, L: n }), good: 1, next: ['conf'] };
      return say ? attack(S, 'name', id, n) : { tx: fill(S, M.no, { w: n }), bad: 1, next: [{ k: 'end', e: 'mute' }] };
    } })) };
  },
  conf: (S) => { S.fin = true; S.true = true; S.ppl[S.K].k2 = 1; note(S, S.K, 'conf'); return tell({ tag: '子时', ...per(S, S.K), face: faceOf(S.K, '2'), h: `${CAST[S.K].lost.who}，${CAST[S.K].lost.n}`, art: CAST[S.K].lost.art || CAST[S.K].place, tx: CAST[S.K].conf.join('') }); },
  tellk: (S) => { const two = !inno(S).length, names = S.gone.map((k) => CAST[k].name).join('、'), M = T.TELLN[S.gone.length > 1 ? 1 : 0], less = fill(S, M[0], { b: lg(S.gone.length) }), list = S.gone.length === 1 && S.kq ? '你把那个名字，又说了一遍给' : M[1]; return tell({ tag: '子时', ...per(S, S.K), face: faceOf(S.K, '2'), h: `${lg(Math.max(1, S.kills))}回`, art: 'hall/6', tx: fill(S, two ? T.TELL2 : T.TELL, { n: S.kills > 1 ? lg(S.kills) : '一', names, less, list, hear: ones(S, 'hear'), own: ones(S, 'own') }) }); },
  paper: (S) => tell({ tag: '子时', ...per(S, S.K), face: faceOf(S.K, '2'), h: T.PAPER.h, art: T.PAPER.art, tx: fill(S, T.PAPER.tx + (S.lore >= 4 ? T.PAPER.both : T.PAPER.half), { slip: CAST[S.K].slip, pap: CAST[S.K].pap }) }),
  stone: (S) => ({ t: 'card', tag: '子时', ...per(S, S.K), face: faceOf(S.K, '2'), h: T.STONE.h, art: T.STONE.art, tx: fill(S, (S.letter ? T.STONE.letter : '') + T.STONE.tx, { wh: CAST[S.K].wh }), opts: T.STONE.o.map((o, i) => ({ t: fill(S, o.t), note: fill(S, o.note), a: fill(S, o.a), run: () => { S.stone = i ? 'K' : 'me'; return {}; } })) }),
  final: (S) => ({ t: 'card', tag: '子时', who: T.FIN.h, art: T.FIN.art, tx: fill(S, T.FIN.tx, { b: lg(S.gone.length) }), opts: T.FIN.o.map((o, i) => ({ t: o.t, note: o.note, run: () => ({ next: i === 0 ? [...S.gone.map((_, j) => ({ k: 'quiz', i: j })), 'lostk', ...(S.lore >= 3 ? ['board'] : []), 'strike'] : [{ k: 'end', e: i === 1 ? 'za' : 'shao' }] }) })) }),
  quiz: (S) => {
    const x = S.gone[S.at.i], c = CAST[x]; if (x === S.kq) { if (!S.back.includes(x)) S.back.push(x); return tell({ tag: '点名', who: `第${cn(IDS.indexOf(x) + 1)}行`, art: 'legacy-5', tx: fill(S, T.QUIZ.said, { i: cn(IDS.indexOf(x) + 1), X: c.name, back: c.back }) }); } // 刚才念对过的，不用再挑
    S.at.ns ||= named(S, x);
    return { t: 'card', tag: '点名', names: 1, who: `第${cn(IDS.indexOf(x) + 1)}行`, art: 'legacy-5', tx: fill(S, T.QUIZ.tx[S.at.i ? 1 : 0], { i: cn(IDS.indexOf(x) + 1), quiz: c.quiz, XT: ta(x) }), grid: 1, opts: S.at.ns.map((n) => ({ t: n, run: () => {
      if (n === c.name) { S.back.push(x); return { tx: fill(S, T.QUIZ.ok, { X: n, back: c.back }), good: 1 }; }
      S.miss++; if (S.stone === 'K') { S.back.push(x); return { tx: fill(S, T.QUIZ.no + T.QUIZ.fix, { w: n, X: c.name, back: c.back }), bad: 1 }; }
      return { tx: fill(S, T.QUIZ.no + T.QUIZ.left, { w: n }), bad: 1 };
    } })) };
  },
  lostk: (S) => tell({ tag: '点名', ...per(S, S.K), face: faceOf(S.K, '2'), h: CAST[S.K].lost.n, art: 'seasons-4', tx: fill(S, S.stone === 'K' ? T.LOST.k : T.LOST.me, { lret: CAST[S.K].lret }) }),
  board: () => tell({ tag: '点名', who: T.BOARD.h, art: T.BOARD.art, tx: T.BOARD.tx }),
  strike: (S) => ({ t: 'card', tag: '点名', who: T.STRIKE.h, art: T.STRIKE.art, tx: fill(S, T.STRIKE.tx), strike: S.me, opts: [{ t: T.STRIKE.o[0].t, a: fill(S, T.STRIKE.a, { cross: S.flags.cross ? T.STRIKE.cross : T.STRIKE.no }), run: () => (S.struck = 1, { next: ['door', S.stone === 'K' ? 'call' : { k: 'end', e: S.back.length < S.gone.length ? 'wei' : 'wan' }] }) }, { t: T.STRIKE.o[1].t, run: () => ({ next: [{ k: 'end', e: 'men' }] }) }] }),
  door: (S) => { const at = T.ORDER.filter((k) => !gone(S, k) || S.back.includes(k)); return tell({ tag: '除夕', who: T.DOOR.h, art: T.DOOR.art, tx: fill(S, T.DOOR.tx, { din: at.filter((k) => k !== S.K).map((k) => CAST[k].din).join(''), ldin: CAST[S.K].ldin, crowd: S.lore >= 3 ? T.DOOR.crowd : '', bowl: T.DOOR.bowl[!at.includes('liu') ? 1 : S.K === 'liu' && S.stone === 'K' ? 2 : 0] }) }); },
  call: (S) => ({ t: 'call', tag: '除夕', ...per(S, S.K), face: faceOf(S.K, '2'), h: '那副空碗筷', art: 'seasons-4', tx: fill(S, T.CALL, { open: CAST[S.K].open }), go: '到。' }),
  end: (S) => {
    const e = S.at.e, E = T.END[e], c = CAST[S.K], miss = S.gone.find((k) => !S.back.includes(k)), liu = !gone(S, 'liu') || S.back.includes('liu');
    return { t: 'end', e, who: E.h, h: E.d, tip: fill(S, E.tip || ''), art: E.art, tx: fill(S, E.tx, { mute: c.mute, note: c.note, who: liu ? '刘婶' : '有人', n: lg(S.gone.length - S.back.length), quiz: miss ? CAST[miss].quiz : '', b: lg(S.gone.length + 1) }), again: !['dao', 'hei'].includes(e) && !!S.ck, late: S.ckn || '' };
  },
};
const pro = (k) => ({ who: T.PRO[k].h, art: T.PRO[k].art, tx: T.PRO[k].tx });
export const traitText = (S, k) => { const s = S.ppl[k].see; return ['h', 's', 'f'].filter((t) => s[t]).map((t) => (t === 'h' ? ['矮', '高'] : t === 's' ? ['手软', '手糙'] : ['脚轻', '脚重'])[tv(S, k, t)]).join(' '); };

// ── 夜里 ──
const times = (S, k) => { const p = S.ppl[k]; return k === S.K ? (p.k2 ? 2 : p.k1 ? 1 : 0) : p.w || 0; }; // 盯过他几回。谁都能盯两回，单子上看不出哪一个不一样
const canWatch = (S, k) => times(S, k) < 2;
export const trail = (S, k) => (S.nm || 0) >= 2 ? 1 : Math.round(clamp(Q.watch + (S.val.x - Q.midX) * Q.byX + (S.nm || 0) * Q.soft - (k && times(S, k) ? Q.wary : 0), .2, .95) * 20) / 20; // 跟丢一回，下回容易些；接连丢了两回，第三回一定跟得上。盯过一回的人警醒了，难跟一些
function watch(S, k, ok) {
  const c = CAST[k], p = S.ppl[k];
  if (!ok) { S.nm = (S.nm || 0) + 1; S.nMiss = (S.nMiss || 0) + 1; S.mo ??= shuffle(S, T.MISS.map((_, i) => i)); const w = T.MISS[S.mo[(S.nMiss - 1) % S.mo.length]]; return { next: [{ k: 'seen', id: k, tx: w.t.replace('{st}', w.st[tv(S, k, 'f')]), h: '跟丢了', art: c.place, mood: '', mk: news(S, k, 'f'), gain: add2(S, { x: 1 }) }] }; }
  const mk = news(S, k, 'sf'); S.nm = 0;
  if (k !== S.K && p.w) { p.w = 2; return { next: [{ k: 'seen', id: k, tx: T.W2, h: '你又跟了一夜', art: c.place, mood: '', mk }] }; }
  if (k !== S.K) { p.w = 1; note(S, k, 'w'); return { next: [{ k: 'seen', id: k, tx: c.W, h: '你跟了一夜', art: c.place, mood: '', mk }] }; }
  const two = !!p.k1; p[two ? 'k2' : 'k1'] = 1; note(S, k, two ? 'k2' : 'k1');
  return { next: [{ k: 'seen', id: k, tx: two ? c.K2 + T.HOLD : c.K1, h: two ? '你又跟了一夜' : '你跟了一夜', art: c.place, mood: two ? '2' : '', mk, mk2: two ? '' : `${c.short || c.name}的小石头，一面是平的，算一样凭据` }] };
}
function talk(S, k) {
  const c = CAST[k], p = S.ppl[k]; p.tr++; const at = { k: 'seen', id: k, h: '你们说了半夜的话', art: c.place, mood: '', near: p.tr >= 2 ? 2 : 1, gain: add2(S, { d: 2 }) };
  if (!p.t) { p.t = 1; note(S, k, 't'); return { next: [{ ...at, tx: c.T + (k === S.K ? c.tYes : c.tNo) }] }; }
  const y = shuffle(S, living(S).filter((q) => q !== k).flatMap((q) => ['s', 'f'].filter((t) => !S.ppl[q].see[t]).map((t) => [q, t])))[0]; // 再去，就说起别人来
  return { next: [{ ...at, tx: y ? fill(S, T.GOSSIP, { X: nm(S, k), Y: nm(S, y[0]), line: sayOf(S, ...y) }) : pickOf(S, T.AGAIN), mk: y ? news(S, ...y) : '' }] };
}

// ── 灯 ──
function drawLamps(S) {
  const kin = S.life && !still(S) && (!inno(S).length || pool(S) < 2 || rnd(S) < kinP(S)); // 头一回只有别人的灯；死得越多，要杀你的人的灯越可能在里头，认出来以后就不再有了
  const ps = shuffle(S, kin ? [S.K, ...shuffle(S, inno(S)).slice(0, 1)] : inno(S)), os = shuffle(S, Object.keys(T.LAMP.obj).filter((o) => !S.objs.includes(o))), P = (k) => ({ k, n: CAST[k].name, f: faceOf(k, '0'), d: S.ppl[k].n.includes('w') ? T.NOTE[k].w : T.LAMP.one[k] }), O = (k) => ({ k, n: T.LAMP.obj[k].n, d: T.LAMP.obj[k].d, o: 1 });
  const a = S.life === 0 ? ps.slice(0, 3).map(P) : [...ps.slice(0, os.length ? 2 : 3).map(P), ...os.slice(0, Math.max(1, 3 - ps.length)).map(O)];
  return shuffle(S, a);
}
const kinP = (S) => Q.kl[Math.min(S.life, 3)];
const pool = (S) => inno(S).length + Object.keys(T.LAMP.obj).filter((o) => !S.objs.includes(o)).length; // 除了要杀你的人，前头还有几盏灯
export function save(S, keep) { // keep：护住的几盏
  const L = S.at?.lamps, only = L?.length === 1 ? T.LAMP.only : ''; if (S.card?.t !== 'lamps' || keep.length !== L.length - 1) return;
  const out = L.find((_, i) => !keep.includes(i)); let tx = '';
  if (out.k === S.K) { S.lost = 'k'; note(S, S.K, 'still'); tx = fill(S, T.LAMP.k[S.asked.includes('who') ? 1 : 0]); } // 没去护，他的灯自己没灭
  else if (out.o) { S.objs.push(out.k); S.lost = 'o'; tx = T.LAMP.obj[out.k].a; if (out.k === 'ce') { for (const k of IDS) S.ppl[k].n = []; S.kn = {}; S.cross = {}; S.rum = []; S.pair = null; S.st = 0; S.forgot = 1; } } else { S.gone.push(out.k); S.lost = 'p'; tx = `${CAST[out.k].name}的灯灭了。${T.LAMP.out[out.k]}${T.LAMP.far}`; }
  S.life++; const x = S.val.x, g = S.objs.includes('gong'); S.val = { ...Q.start, x: g ? 0 : Q.start.x + Math.floor((x - Q.start.x) * Q.keep) }; // 功夫留一半
  for (const [o, [k, n]] of Object.entries(Q.obj)) if (S.objs.includes(o)) S.val[k] -= n;
  for (const k of S.gone) for (const [q, n] of Object.entries(CAST[k].cost)) S.val[q] = Math.max(4, S.val[q] + n);
  S.m = 0; S.items = []; S.flags = { cross: S.flags.cross, dark: S.flags.dark, ok: S.flags.ok }; S.did = []; S.letter = ''; S.newer = 0; S.yl = []; for (const k of IDS) S.ppl[k].tr = 0; swapHz(S);
  S.q = [{ k: 'out', tx: only + tx }, ...(S.life < 4 ? ['seal'] : []), 'hai', ...(S.lost !== 'o' || !S.flags.ok ? ['roll2'] : []), ...(S.life === 1 ? ['night0'] : []), ...((S.vis?.dawn || 0) < T.DAWN.length ? ['dawn'] : []), ...(S.lost === 'p' ? ['patch'] : []), ...planPage(S)]; if (S.lost === 'o') S.flags.ok = 1; S.plan = null; next(S);
}
const still = (S) => S.ppl[S.K].n.includes('still');
const newHz = (S, i) => hzAt(S, i + 1, (h, k) => !S.hzk[k] && !(h.tr && S.hz.some((x, j) => j !== i && T.HZ[x].tr))); // 第 i 关还没见过的。认人的关，一年里头至多一道
function other(S, i) { // 第 i 关是认得的，还有没有没见过的可以换
  const id = S.hz[i]; return id && S.hzk[id] && S.letter !== id ? newHz(S, i) : [];
}
function swapHz(S) { // 第二回起，认得的关里换掉一样，有时候换掉两样
  S.swap = 0; for (const i of [0, 1, 2]) if (!fitHz(S, S.hz[i])) { const b = newHz(S, i); S.hz[i] = pickOf(S, b.length ? b : hzAt(S, i + 1, (h) => !h.tr)); }
  if (S.life < 2) return; const n = rnd(S) < Q.swap ? 2 : 1;
  for (const i of shuffle(S, [0, 1, 2])) { const a = newHz(S, i); if (S.swap < n && S.hzk[S.hz[i]] && a.length) { S.hz[i] = pickOf(S, newer(a, S.ho)); S.swap++; } }
}
const planPage = (S) => (S.ev.some((e) => S.evs[e.id]?.n >= 2) ? ['plan'] : []);
export function setPlan(S, id, i) { if (S.card?.t !== 'plan' || !EV[id]?.two.o[i]) return; S.evs[id].pick = i; S.card.rows.find((r) => r.id === id).pick = i; }

// ── 一年 ──
function newYear(S) {
  const v = S.vars.length ? S.vars.shift() : '', M = Object.fromEntries(S.ev.map((e) => [e.m, e.id]));
  S.plan = [];
  for (let m = 1; m <= 11; m++) { if (M[m]) S.plan.push({ k: 'E', id: M[m], m }); else if (m === 8) S.plan.push({ k: 'mid', m }); else if (m === 7 && v) S.plan.push({ k: 'V', id: v, m }); else S.plan.push({ k: 'P', m }); if ([3, 6, 9, 11].includes(m)) S.plan.push({ k: 'night', i: [3, 6, 9, 11].indexOf(m), m }); }
  S.plan.push({ k: 'prep', i: 0, m: 12 }, { k: 'prep', i: 1, m: 12 });
  if (!inno(S).length) S.plan.push({ k: 'two', m: 13 }); else S.plan.push({ k: 'eve', m: 13 }, { k: 'hz', i: 0, m: 13 }, { k: 'hz', i: 1, m: 13 }, { k: 'hz', i: 2, m: 13 }, { k: 'hall', m: 13 });
  S.req = ''; S.ck = S.ck2 = ''; S.ckn = ''; S.ck = JSON.stringify(S);
}
function calendar(S) {
  if (!S.plan) newYear(S);
  const a = S.plan.shift(); S.m = a.m; let { m, ...at } = a;
  if (at.k === 'night') { if (m === 9) S.yl.push({ m, line: fill(S, T.LINE.crop, { n: cn(S.val.p) }), moved: add2(S, { l: Math.max(2, S.val.p - Q.crop) }) }); S.yl.push({ m, line: T.LINE.eat[m], moved: add2(S, { l: -Q.eat }) }); const w = low(S); if (w) return w; } // 过了 Q.crop 个，多一个弟子多一块灵石。吃光了，当场就断粮，不等他挑完夜里做什么
  if (at.k === 'hz' && !at.i && S.items.includes('cun')) { S.yl.push({ m, line: T.HZ[S.hz[0]].cun }); return calendar(S); } // 满院子都是山下的人，开席以前那一关就没有了
  if (at.k === 'P') { const i = S.pq.findIndex(([, k]) => !gone(S, k)); if (i < 0) return calendar(S); else { const [[c, id]] = S.pq.splice(i, 1); at = { k: 'P', c, id }; } }
  if (at.k === 'E' && S.evs[at.id]?.n >= 2) { // 第三回起，照上回的办
    const st = S.evs[at.id], e = EV[at.id], o = e.two.o[st.pick]; st.n++; st.seen = [...new Set([...(st.seen || []), st.pick])]; if (o.item) gain(S, o.item); S.yl.push({ m, line: e.then[st.pick], moved: add2(S, o.fx) }); const w = rumor(S, at.id); if (w) S.yl.push({ m, line: w }); return low(S) || calendar(S);
  }
  return at;
}
const gain = (S, k) => { if (!S.items.includes(k)) S.items.push(k); };
function add(S, k, n, lo = 0) { const v = S.val, o = v[k]; v[k] = clamp(o + n, Math.min(lo, o), Q.cap[k]); return v[k] - o; }
const add2 = (S, fx = {}, lo) => { const r = {}; for (const [k, n] of Object.entries(fx)) if (n) r[k] = add(S, k, n, lo); return r; };
const dry = (S, k) => k !== 'l' || S.m < 12; // 到了腊月，灵石花光了也不要紧
const low = (S) => { if (S.fin || S.m < 1) return null; const w = ['d', 'l', 'p', 'm'].find((k) => S.val[k] <= 0 && dry(S, k)); return w ? { k: 'low', w } : null; };

// ── 往下走 ──
const strip = (n) => JSON.parse(JSON.stringify(n, (k, v) => (typeof v === 'function' ? undefined : v)));
function open(S) {
  const n = N[S.at.k](S); if (n.opts) for (const o of n.opts) { if (o.odds != null) o.p = chance(S, o); if (n.show !== 'new' && !S.fin && !o.dis) o.low = ['l', 'p', 'm', 'd'].find((k) => (o.fx?.[k] || 0) < 0 && S.val[k] + o.fx[k] <= 0 && dry(S, k)) || ''; }
  n.tx = fill(S, n.tx); for (const o of n.opts || []) { o.t = fill(S, o.t); if (o.note) o.note = fill(S, o.note); } S.card = strip(n); if (S.yl.length) { S.card.yl = S.yl; S.yl = []; }
}
function snap(S, n) { const { ck, ck2 } = S; S.ck = S.ck2 = ''; const j = JSON.stringify(S); S.ck = ck; S.ck2 = j; S.ckn = n; } // 记下这一处，结局以后能退回来
export function next(S) { if (S.q[0] === 'stone') snap(S, 'bi'); else if (!S.q.length && S.plan?.[0]?.k === 'prep' && !S.plan[0].i) snap(S, 'la'); const a = S.q.length ? S.q.shift() : calendar(S); S.at = typeof a === 'string' ? { k: a } : { ...a }; S.res = null; open(S); }
export function renew(S) { if (S.ed === ED) return S; for (const [k, v] of Object.entries({ rum: [], abs: [], log: [], hzk: {}, hzt: {}, cross: {}, said: [], asked: [], items: [] })) S[k] ??= v; S.ed = ED; if (!S.res && S.at) open(S); return S; }

export function chance(S, o) { if (o.odds >= 1) return 1; const v = S.val, p = o.odds + (o.by === 'x' ? (v.x - Q.midX) * Q.byX : o.by ? (v[o.by] - Q.mid[o.by]) * Q.byV : 0); return Math.round(clamp(p, .05, .95) * 20) / 20; }
export function pick(S, i) {
  if (S.res || !S.card?.opts) return; const n = N[S.at.k](S), o = n.opts[i]; if (!o || o.dis) return;
  const p = o.odds == null ? 1 : chance(S, o), ok = o.odds == null || rnd(S) < p, b = ok ? o : { ...o.n }, R = { i, label: fill(S, o.t), risky: o.odds != null, p: o.odds == null ? null : p, ok, got: [] }, x = {};
  R.moved = add2(S, b.fx, n.show === 'new' ? 1 : 0); let clueT = [], cl = []; // 头一回遇着的，后果看不见，家底就不会一下子见底
  if (ok && o.clue && o.hz && S.tro.every((t) => S.kn[t] != null)) { if (!S.st) { keepLog(S, { st: 1 }); S.st = R.st = 1; } x.c = T.HZ[o.hz].st; cl = [x.c]; } // 三样都知道了，再看，看见的是他身上那块石头
  else if (ok && o.clue && o.c) { const w = (q) => o.c[q][tv(S, S.K, q)], t = o.trt && S.kn[o.trt] == null ? o.trt : nextTrait(S); clueT = [t]; learn(S, t, w(t)); if (o.two) { const u = nextTrait(S); if (u !== t) { clueT.push(u); learn(S, u, w(u)); } } cl = clueT.map(w); x.c = cl.join(''); }
  // 二选一：另一个也得对得上你已经知道的样子
  if (b.pair) { const kn = Object.keys(S.kn), fit = inno(S).filter((k) => kn.every((t) => tv(S, k, t) === S.kn[t])), y = pickOf(S, fit.filter((k) => !S.ppl[k].n.includes('ask') && !S.ppl[k].w)) || pickOf(S, fit) || pickOf(S, inno(S)) || S.K, z = rnd(S) < .5 ? [S.K, y] : [y, S.K]; x.A = CAST[z[0]].name; x.B = CAST[z[1]].name; S.pair = z; }
  if (b.item) { gain(S, b.item); R.got.push(b.item); }
  if (b.flag) S.flags[b.flag] = 1;
  if (b.all) { for (const k of living(S)) S.ppl[k].tr++; R.all = 1; }
  if (n.id && b.tr) { S.ppl[n.id].tr += b.tr; R.tr = [n.id, b.tr]; }
  const u = o.run ? o.run(ok) || {} : {}; Object.assign(x, u.x); if (u.mark) R.mark = u.mark; if (u.rum) R.rum = u.rum;
  const ks = [...clueT, ...(u.know || [])]; if (ks.length) R.know = noted(S, ks); R.cl = [...cl, ...(u.cl || [])]; R.tx = fill(S, u.tx ?? b.a, x) + (n.show === 'new' && R.moved.l > b.fx?.l ? T.SHORT : ''); if (u.good) R.good = 1; if (u.bad) R.bad = 1;
  if (u.next) S.q.unshift(...u.next);
  const die = u.die || b.die; if (die) { if (o.hz) S.hzk[o.hz] = 1; if (o.hz && S.items.includes('jian') && !S.flags.lao) { S.flags.lao = 1; R.tx += T.LAO; R.saved = 1; } else if (S.items.includes('fu')) { S.items = S.items.filter((k) => k !== 'fu'); R.tx += T.FU; R.saved = 1; if (u.again) S.q.unshift(...u.again); } else { R.die = die; S.kills++; } }
  S.res = R; if (!R.tx) go(S);
}
const nth = (S, q) => (S.at.vn ??= (S.vis ||= {})[q] = (S.vis?.[q] || 0) + 1); // 这一种场面，是第几回碰上：说“又是”，得真的是又
const wpn = (S) => (S.K === 'lu' ? '剑' : '刀');
const proofs = (S) => { const p = S.ppl[S.K]; return [p.k2 ? 'name' : S.sawL && 'lamp', S.knife && 'knife', S.st ? 'st' : p.k1 && 'k1'].filter(Boolean); }; // 手里有哪几样凭据。跟到了名字，河灯上那个就是同一个，不另算
function pfLine(S) { // 一样一样说清楚
  const F = T.HALL.pf, a = proofs(S).map((k) => fill(S, F[k], { wp: wpn(S) }));
  return a.length ? fill(S, F.has, { list: a.length > 1 ? a.slice(0, -1).join('，') + '，还有' + a.at(-1) : a[0] }) + (weak(S) ? F.weak : '') : F.no;
}
const weak = (S) => !S.ppl[S.K].k2 && !S.sawL && !S.knife && !!(S.st || S.ppl[S.K].k1) && looks(S).length < 3; // 手里只有一块石头，样子还没有记全
const absLine = (q) => (q ? T.ABS[q.slice(0, -1)][+q.at(-1)] : '');
function absent(S) { // 夜里想起一个少了的人：先说刚少的，一局里一句只说一回
  const a = S.gone.filter((k) => !S.back.includes(k)).reverse(), un = [0, 1].flatMap((j) => a.map((k) => k + j)).filter((q) => !(S.abs || []).includes(q)); return un.length && (S.at.i % 2 === 0 || un.length > 1) ? un[0] : '';
}
const helpers = (S) => ({ fr: inno(S).filter((q) => S.ppl[q].tr >= 2), its: ['jian', 'cun', 'tong', 'lv', 'er', 'ling', 'zei', 'shi'].filter((q) => S.items.includes(q) || S.flags[q]) });
function atkP(S, right) { // 灯灭的那一下，躲得过的把握。认对了人，你正盯着他，把握大些
  const { fr, its } = helpers(S); return Math.round(clamp(Q.atk + (S.val.x - Q.midX) * Q.atkX + fr.length * Q.atkFr + its.reduce((s, q) => s + Q.atkIt[q], 0) + (right ? Q.atkSaid : 0), .05, .9) * 20) / 20;
}
const stoneP = (S) => Math.round(clamp(Q.stone[looks(S).length > 2 ? 1 : 0] + atkP(S) - Q.atk, .2, .95) * 20) / 20;
function attack(S, how, who, w) { // how：all 念完了 said 只说样子 stone 叫他拿石头 name 念名字。who：停在谁的名字上；w：念的是哪个名字
  const H = T.HALL, A = T.ATK, k = S.K, right = who === k, tr = looks(S), X = { X: who ? nm(S, who) : '', XT: who ? ta(who) : '', pk: who ? CAST[who].pk : '', w: how === 'name' ? w : !who ? '' : S.kn.h != null && CAST[who].h !== S.kn.h ? fill(S, H.odd[S.kn.h], { X: nm(S, who) }) : H.w[who], tr: tr.join('，') };
  const pre = !who ? '' : how === 'stone' ? fill(S, right ? H.kstone : H.wstone, X) : how === 'name' ? fill(S, right ? T.NAME.lamp.no + T.NAME.lamp.out : w === lampOf(S) ? H.wlamp2 : H.wlamp, X) : fill(S, H.it[tr.length ? 0 : 1] + (right ? H.only : H.wrong), X);
  const p = atkP(S, right), { fr, its } = helpers(S), both = (q) => (its.length ? q[its[0]] : '') + (fr.length ? fill(S, q.fr, { F: nm(S, fr[0]) }) : ''); // 帮手说一样，跟你亲近的说一个
  S.flags.dark = who ? S.flags.dark || 2 : 1; if (who && !right) S.ppl[who].tr--; if (who) note(S, who, right ? 'yes' : 'not');
  if (!right && S.ppl[k].tr >= Q.leave) return { tx: pre, next: [{ k: 'end', e: 'zou' }] };
  if (!(right && how === 'stone') && rnd(S) < p) { S.knife = 1; const h = both(A.help) || A.help.x; return { tx: pre + fill(S, A.live[pre ? 1 : 0], { help: h, wp: wpn(S) }), next: [{ k: 'caught' }] }; }
  const t = nextTrait(S), c = A.c[t][tv(S, k, t)]; learn(S, t, c); return { tx: pre + fill(S, A.die[right ? 2 : pre ? 1 : 0], { c, miss: both(A.miss) }), know: [t], cl: [c], die: 'K', again: [{ k: 'hall', re: 1 }] };
}
export function skip(S, name) { if (S.life || !/^(dead|pro[ABD])$/.test(S.at.k)) return; S.me = String(name || '').trim().slice(0, 6) || '平安'; S.q = ['lamps']; next(S); } // 看过这一晚上的，直接到灯跟前
export function setName(S, name) { if (S.card?.t !== 'roll') return; S.me = String(name || '').trim().slice(0, 6) || '平安'; next(S); }
export function cross(S, k) { if (S.cross[k]) delete S.cross[k]; else { S.cross[k] = 1; S.flags.cross = 1; } }
export function go(S) {
  const c = S.card; if (!c || c.t === 'end' || c.t === 'lamps' || c.t === 'roll' || (c.opts && !S.res)) return;
  if (S.at.k === 'dead' && !S.me) { S.q = ['proA', 'proB', 'proD', 'roll', 'named', 'lamps']; return next(S); } // 头一回死：倒回去，把这一晚上看一遍
  if (S.at.k === 'dead' || S.at.k === 'low') {
    S.res = null; S.at = pool(S) ? { k: 'lamps' } : { k: 'end', e: 'hei' }; open(S);
    if (S.card.t === 'lamps' && S.card.lamps.length === 1) save(S, []); return; // 只剩一盏了，两只手也护不住
  }
  if (S.res?.die) { S.at = { k: 'dead' }; S.res = null; S.q = []; return open(S); }
  if (S.at.k === 'patch') { /* 少了人的坏处已经算在开头的家底里 */ }
  if (S.at.k === 'conf') S.q = ['tellk', 'paper', 'stone', 'final'];
  if (S.at.k === 'call') { S.q = [{ k: 'end', e: 'dao' }]; S.struck = 0; }
  const w = low(S); if (w) { S.q = []; S.at = w; S.res = null; return open(S); }
  next(S);
}

// ── 结局以后，退回去：家底和人心退回去，知道了的事不退。late：只退回走到过的最后一处（腊月，或者落笔以前）；不然退回今年正月 ──
export function again(S, late) {
  const src = late ? S.ck2 : S.ck; if (!src) return; const c = JSON.parse(src), keep = { r: S.r, ck: S.ck, ck2: '', ckn: '', kn: S.kn, evs: S.evs, hzk: S.hzk, hzt: S.hzt, lore: S.lore, asked: S.asked, cross: S.cross, pq: S.pq, said: S.said, pair: S.pair, rum: S.rum, sawL: S.sawL, st: S.st, knife: S.knife, abs: S.abs, log: S.log, true: S.true, vis: S.vis, mo: S.mo, nMiss: S.nMiss, ...(late ? { req: S.req } : {}) };
  for (const k of IDS) c.ppl[k] = { ...S.ppl[k], tr: c.ppl[k].tr }; const { dark, cross: cr } = S.flags, vs = S.vars;
  if (!late) { const v = c.plan.find((q) => q.k === 'V'); if (v) { v.redo = vs.length ? 1 : 2; if (vs.length) { v.id = vs[0]; keep.vars = vs.slice(1); } } } // 七月换一件没出过的
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, c, keep); if (dark) S.flags.dark = dark; if (cr) S.flags.cross = 1; if (!late) { S.fin = false; S.q = planPage(S); } else if (!S.q.length && S.plan?.[0]?.k === 'prep') S.plan[0].redo = 1; next(S);
}

// ── 顶上和名册要用的 ──
export const hud = (S) => ({ val: S.val, life: S.life + 1, m: S.m, mon: MON[S.m], left: 13 - S.m, looks: looks(S),
  row: IDS.map((k) => (gone(S, k) && !S.back.includes(k) ? '' : k)), me: S.me && !S.struck });
export const nick = { shen: '沈', lu: '陆', heng: '蘅', man: '满', qian: '钱', liu: '刘', ge: '葛', pang: '庞' };
export function book(S) { // 名册：八行，没来过的那一行空着
  const txt = { still: '灯吹不灭', ask: '问过“谁？”', yes: '你点过名，没有认错', not: '你点过名，认错了', got: '你当场抓住过' }, of = (k, q) => (q === 'conf' ? `为的是${CAST[k].lost.who}，${CAST[k].lost.n}` : txt[q] || T.NOTE[k][q]);
  const pf = proofs(S).map((k) => ({ name: `${CAST[S.K].lost.n}这个名字`, lamp: '河灯上的那个名字', knife: `握过${wpn(S)}的那只手`, st: '那块小石头', k1: '那块小石头' })[k]);
  return { pf, weak: weak(S), rum: S.rum.filter((h) => !S.hzk[h]).map((h) => T.HZ[h].rum), st: S.st, rows: IDS.map((k) => (gone(S, k) && !S.back.includes(k) ? { blank: 1 } : { id: k, n: CAST[k].name, job: CAST[k].role, face: faceOf(k), tr: ['h', 's', 'f'].map((t) => (S.ppl[k].see[t] ? [TR[t][tv(S, k, t)], 1] : [t === 's' ? '手没留意过' : '脚步没留意过', 0])), x: !!S.cross[k], notes: [...S.ppl[k].n.map((q) => of(k, q)), ...(S.ppl[k].tr >= 2 ? ['跟你亲近'] : [])] })), looks: looks(S), said: said(S).map(([, q]) => q), pair: S.pair?.every((k) => !gone(S, k)) ? S.pair.map((k) => CAST[k].name) : null, asked: T.ASK.filter((a) => S.asked.includes(a.k)).map((a) => a.n), lore: T.LORE.slice(0, S.lore).map((l) => l.n), ev: S.ev.filter((e) => e.m > S.m && S.evs[e.id]?.n && !(S.evs[e.id].old && S.evs[e.id].n === 1)).map((e) => [MON[e.m], EV[e.id].sum]), hz: S.hz.filter((h) => (S.hzk[h] || S.letter === h) && !(T.HZ[h].at === 1 && S.items.includes('cun'))).map((h) => [['', '开席以前', '席上', '子时以前'][T.HZ[h].at], T.HZ[h].n]), items: [...S.items.map((k) => [ITEM[k].n, k === 'jian' && S.flags.lao ? '捞过你一回了，灯灭的时候还挡在你前头' : ITEM[k].d]), ...(S.flags.er ? [['两个弟子', '留下来陪你守岁']] : [])] };
}
const when = (x) => (x.l ? `第${cn(x.l + 1)}回${x.m ? MON[x.m] : '头一夜'}` : '头一夜'); // 一回有头尾两个除夕
export function trace(S) { // 回头看：要杀你的人，哪一回露过什么
  const K = S.K, TX = { still: '灯没有人护，也没有灭', got: '当场抓住了', yes: '你停在这个名字上，灯灭了' };
  return (S.log || []).filter((x) => x.n !== 'conf').map((x) => [when(x), x.t ? x.q || `要杀你的人，${TR[x.t][tv(S, K, x.t)]}` : x.see ? `你留意到${ta(K)}${TR[x.see][tv(S, K, x.see)]}` : x.mid ? `说起少了的人，${ta(K)}没有问“谁”` : x.st ? '身上掉下来一块小石头' : TX[x.n] || (x.n === 't' && T.NOTE[K].ty) || T.NOTE[K][x.n] || '']).filter((x) => x[1]);
}
export const seenOf = (S) => ({ ev: Object.keys(S.evs), hz: Object.keys(S.hzk), pp: IDS.flatMap((k) => ['S', 'D'].filter((c) => !S.pq.some((x) => x[0] === c && x[1] === k)).map((c) => c + k)), ms: (S.mo || []).slice(0, S.nMiss || 0) }); // 这一局见过的，下一局先拿没见过的
export const loose = (S) => IDS.filter((k) => k !== S.K && S.ppl[k].n.includes('s') && !S.ppl[k].n.includes('w')).map((k) => [CAST[k].name, T.NOTE[k].z]); // 看见过可疑的事，到末了也没弄明白的
export const item = (k) => ITEM[k];
export const evArt = (id) => [EV[id].art, EV[id].one.art, EV[id].two.art, EV[id].face, EV[id].two.face].filter(Boolean);
export const nodes = N;
