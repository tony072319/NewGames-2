// 州城论剑会：十二家门派，三年一回，按输赢排座。青崖从末席坐起。
// 一回三场，比哪三样三年前就抽好；每人只上一场，谁打谁由掌门排。赢两场往前挪一席，全胜挪两席；输了往后退一席。
// 末席上接连输两回，椅子归别人，青崖从盟里除名（结局 m-0）。
import { absYear, bldLv, REALMS, roster } from './engine.js';
import { baoAny, baoMul, baoSum } from './bao.js';
import { BOUT, BOUT_WHO, GUESTS, KIND_KEYS, KINDS, ORDER0, SEAT_LINE, SECTS, sectSay, SWAP_OUT, WAIT_SECT } from './sects.js';

export { KINDS };
export const SEATS = 12;
export const SEAT_GAP = 3; // 三年一回
// 对面第几席，平均战力多少（下标是席次）。2026-12-25 各席提了二到六点：盲玩说论剑会偏容易，照玩家看得到的来，胜率六成五改到六成三，坐过第一席六成一改到五成二
export const SEAT_POW = [0, 172, 156, 141, 126, 112, 99, 87, 75, 64, 54, 43, 33];
export const SPREAD = [8, 0, -7]; // 同一家三个人有强有弱
export const DRIFT = 0.8; // 别家也在长：每年长这么多，最多 DRIFT_MAX
export const DRIFT_MAX = 30;
export const DIFF = 60; // 战力差 DIFF 点，把握差十成
export const P_LO = 0.08;
export const P_HI = 0.92;
export const FORTE = 10; // 比的正是拿手的那一样
export const BLD_POW = 6; // 对应的屋子每层
export const KIND_OF_BLD = { dan: 'dan', cang: 'fa', gate: 'zhen', field: null };
const BLD_OF_KIND = { dan: 'dan', fa: 'cang', zhen: 'gate' };
// 弟子拿手哪一样
export const FORTES = {
  shen: 'zhen', heng: 'dan', lu: 'jian', xie: 'jian', song: 'jian', man: 'fa',
  g2ruan: 'fa', g2gan: 'dan', g2luo: 'quan', g3sui: 'quan', g3liang: 'fa', g3nian: 'zhen', g4zheng: 'jian', g4que: 'quan', g4ruo: 'zhen',
};
export const STRIKES = 2; // 末席上接连输几回除名
export const shareOf = (seat) => 2 + (SEATS - seat) * 0.8; // 一年的份例（一份十灵石）
export const WIN_L = (seat) => 8 + (SEATS - seat) * 2; // 赢了的彩头
export const WIN_M = [0, 0, 8, 12];
export const LOSE_M = [-9, -6];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a, rng) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pickNew = (list, used, rng) => { const un = list.map((_, i) => i).filter((i) => !used.includes(i)); const i = (un.length ? un : list.map((_, k) => k))[Math.floor(rng() * (un.length || list.length))]; used.push(i); if (used.length >= list.length) used.splice(0, used.length - 1); return list[i]; };

export const mySeat = (meta) => (meta?.seat ? meta.seat.order.indexOf('qy') + 1 : SEATS);
export const rivalId = (meta) => { const o = meta.seat.order, i = o.indexOf('qy'); return i > 0 ? o[i - 1] : o[1]; };
export const rivalName = (meta) => (meta?.seat ? SECTS[rivalId(meta)].name : '');
export const seatLeft = (s, meta) => (meta?.seat ? Math.max(0, meta.seat.next - absYear(s)) : 0);
export const seatDue = (s, meta) => !!meta?.seat && absYear(s) >= meta.seat.next;

// 重开的局（meta.mix）：头一席还是天衍宗，前半截、后半截各自打乱，头一个对手不一定是谁。
// 后半截六家里抽五家（平时轮不到的铁剑门也在里头），剩下一家在席外候着
const mixOrder = (rng) => [ORDER0[0], ...shuffle(ORDER0.slice(1, 6), rng), ...shuffle([...ORDER0.slice(6, 11), 'tiejian'], rng).slice(0, 5), ORDER0[11]];
// 头一回：排好座，抽好第一届比哪三样
export function fixSeat(s, meta, rng = Math.random) {
  if (!meta.seat) {
    meta.seat = { order: meta.mix ? mixOrder(rng) : [...ORDER0], next: SEAT_GAP - 1, kinds: null, foes: null, lose: 0, best: SEATS, n: 0, buff: 0, hist: [], said: {} };
    setup(s, meta, rng);
  }
  if (s) s.seatN = mySeat(meta);
  return meta.seat;
}
// 下一届：比哪三样、对面谁上哪一场，三年前就定下，看得见
export function setup(s, meta, rng, keepFoes = false) {
  const S = meta.seat;
  // 青松观并进青崖以后，席上换成铁剑门；铁剑门已经在席上，就换候着的那家
  for (const [id, r] of Object.entries(SWAP_OUT)) if (S.order.includes(id) && (s?.flags?.[r.flag] || meta.flags?.[r.flag])) { const by = S.order.includes(r.by) ? Object.keys(SECTS).find((k) => k !== id && !S.order.includes(k)) : r.by; if (by) S.order[S.order.indexOf(id)] = by; }
  // 送礼换比法的，至少换掉一样（十回里有一回抽到原样，灵石白花）
  const k0 = keepFoes ? [...(S.kinds || [])].sort().join() : '';
  for (let n = 0; n < 9; n++) { S.kinds = shuffle(KIND_KEYS, rng).slice(0, 3); if ([...S.kinds].sort().join() !== k0) break; }
  const r = SECTS[rivalId(meta)];
  const left = r.who.map((_, i) => i);
  const seatOf = (k) => { const j = left.findIndex((i) => r.who[i].k === k); return left.splice(j >= 0 ? j : 0, 1)[0]; };
  const who = S.kinds.map(seatOf);
  // 还是那家的三个人，谁强谁弱跟上回一样（盲玩：“姚二破阵上年33，今年46，涨得莫名其妙”）
  const was = new Map(S.foes && S.rival === rivalId(meta) ? S.foes.map((f) => [f.i, f.d]) : []);
  const sp = shuffle(SPREAD, rng).map((d) => d + Math.round((rng() - 0.5) * 6));
  S.foes = who.map((i, j) => ({ i, d: was.get(i) ?? sp[j] }));
  S.rival = rivalId(meta);
  // 这一回得空的客卿
  if (!keepFoes || !S.guest) {
    const last = S.guest?.i, pool = GUESTS.map((_, i) => i).filter((i) => i !== last);
    const fit = pool.filter((i) => S.kinds.includes(GUESTS[i].k)); // 多半请得着对路的
    const from = fit.length && rng() < 0.75 ? fit : pool;
    S.guest = { i: from[Math.floor(rng() * from.length)], d: Math.round(rng() * 16) - 4, hired: false };
  }
}
// 客卿：多能打、要价多少（份，一份十灵石）
export function guestView(s, meta) {
  const G = meta.seat?.guest;
  if (!G) return null;
  const g = GUESTS[G.i], me = mySeat(meta), base = SEAT_POW[me > 1 ? me - 1 : 2] + Math.min(DRIFT_MAX, absYear(s) * DRIFT);
  return { ...g, name: KINDS[g.k].name, pow: Math.round(base + G.d), hired: !!G.hired, fit: meta.seat.kinds.includes(g.k), price: Math.max(4, Math.round((9 + (SEATS - me) * 3) * (1 + G.d / 50) * baoMul(s, 'guestMul'))) };
}
export function foePow(s, meta, j) {
  const S = meta.seat, me = mySeat(meta), seat = me > 1 ? me - 1 : 2;
  const defend = me === 1 ? 10 + 5 * Math.min(4, S.crown || 0) : 0; // 坐上头一把椅子，来抢的一回比一回狠
  return Math.max(8, Math.round(SEAT_POW[seat] + defend + Math.min(DRIFT_MAX, absYear(s) * DRIFT) + S.foes[j].d + (S.foeMod || 0) - baoSum(s, 'rival')));
}
export function foeView(s, meta) {
  const S = meta.seat, r = SECTS[S.rival];
  return S.kinds.map((k, j) => ({ k, name: KINDS[k].name, how: KINDS[k].how, foe: r.who[S.foes[j].i], pow: foePow(s, meta, j) }));
}

// ---------- 青崖这边 ----------
export const basePow = (f) => f.fixed ?? 10 + f.realm * 42 + Math.min(100, f.x) * 0.36;
// 能上台的人：你、内门弟子；人不够，外门补
export function fighters(s, meta, heirs) {
  const list = [{ id: 'me', name: '你', realm: s.realm, x: s.x, age: s.age, k: FORTES[s.heir.id] || null, me: true },
    ...roster(s, meta, heirs).map((d) => ({ id: d.id, name: d.name, realm: d.realm, x: d.x, age: d.age, k: FORTES[d.id] || null, she: d.she, tie: d.tie }))];
  const w = Math.min(100, Math.max(0, (Math.min(120, s.v.p) - 10) * 0.8)); // 外门人越多，挑出来的越能打
  list.push({ id: 'w1', name: '外门大弟子', realm: 0, x: w, k: null, out: true }, { id: 'w2', name: '外门二弟子', realm: 0, x: w * 0.6, k: null, out: true });
  const g = guestView(s, meta);
  if (g?.hired) list.push({ id: 'guest', name: g.n, realm: 0, x: 0, fixed: g.pow, k: g.k, she: g.she, guest: true });
  return list;
}
export const powAt = (s, meta, f, k) => Math.round(basePow(f) + (f.k === k ? FORTE : 0) + (BLD_OF_KIND[k] ? BLD_POW * bldLv(meta, BLD_OF_KIND[k]) : 0)
  + baoSum(s, 'pow', k) + (f.me ? baoSum(s, 'pow', 'me') : f.guest ? 0 : baoSum(s, 'pow', 'dis')) + (meta.seat?.buff || 0));
export const winP = (a, b) => Math.round(clamp(0.5 + (a - b) / DIFF, P_LO, P_HI) * 100) / 100;
export const twoOf = ([a, b, c]) => a * b * c + a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
export function lineOdds(s, meta, heirs, line) {
  const F = new Map(fighters(s, meta, heirs).map((f) => [f.id, f]));
  const ps = line.map((id, j) => winP(powAt(s, meta, F.get(id), meta.seat.kinds[j]), foePow(s, meta, j)));
  let all = twoOf(ps);
  // 末席铜钱：头一场输了重比一回
  if (baoAny(s, 'redo')) { let t = 0; for (let m = 0; m < 8; m++) { const w = ps.map((_, j) => !!(m & (1 << j))); const p = ps.reduce((a, q, j) => a * (w[j] ? q : 1 - q), 1); const n = w.filter(Boolean).length; const j = w.indexOf(false); t += p * (n >= 2 ? 1 : n === 1 ? ps[j] : 0); } all = t; }
  return { ps, all };
}
// 钱伯先按辈分排一个：修为高的在前
export function firstLine(s, meta, heirs) {
  return fighters(s, meta, heirs).slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || basePow(b) - basePow(a)).slice(0, 3).map((f) => f.id);
}
export function bestLine(s, meta, heirs) {
  const F = fighters(s, meta, heirs).sort((a, b) => basePow(b) - basePow(a)).slice(0, 6).map((f) => f.id);
  let best = null, bp = -1;
  for (const a of F) for (const b of F) for (const c of F) { if (a === b || b === c || a === c) continue; const p = lineOdds(s, meta, heirs, [a, b, c]).all; if (p > bp) { bp = p; best = [a, b, c]; } }
  return best;
}
// 顶上那一行用的战力：各出三个最能打的，平均下来
export function powLine(s, meta, heirs) {
  const line = bestLine(s, meta, heirs);
  const F = new Map(fighters(s, meta, heirs).map((f) => [f.id, f]));
  const mine = Math.round(line.reduce((a, id, j) => a + powAt(s, meta, F.get(id), meta.seat.kinds[j]), 0) / 3);
  const foe = Math.round([0, 1, 2].reduce((a, j) => a + foePow(s, meta, j), 0) / 3);
  return { mine, foe, odds: lineOdds(s, meta, heirs, line).all };
}

// ---------- 开打 ----------
// 两回要紧的往前挪：开山以来头一回，和头一回坐上第一席
const FIRST_UP = '两个人抬着青崖的椅子往前挪了一格。他们说，这把椅子头一回抬，原来这么轻。';
const FIRST_TOP = '唱名从头一个念起。执事张了张嘴，停住了，把名册拿近了又看一眼：“青崖派。”满堂的椅子一齐响，十一家的人都站了起来。';
const fill = (t, a, b) => t.replaceAll('{ta2}', b.she ? '她' : '他').replaceAll('{ta}', a.me ? '你' : a.she ? '她' : '他').replaceAll('{a}', a.name).replaceAll('{b}', b.n);
export function fight(s, meta, heirs, line, rng) {
  const S = meta.seat, foes = foeView(s, meta), F = new Map(fighters(s, meta, heirs).map((f) => [f.id, f]));
  const from = mySeat(meta), r = SECTS[S.rival];
  let redo = baoAny(s, 'redo');
  const bouts = line.map((id, j) => {
    const a = F.get(id), k = S.kinds[j], b = foes[j];
    const mine = powAt(s, meta, a, k), p = winP(mine, b.pow);
    let win = rng() < p, again = false;
    if (!win && redo) { redo = false; again = true; win = rng() < p; }
    const said = (S.said[k] ||= { win: [], lose: [] });
    let text = fill(pickNew(BOUT[k][win ? 'win' : 'lose'], said[win ? 'win' : 'lose'], rng), a, b.foe);
    const own = BOUT_WHO[id]?.[win ? 'win' : 'lose'];
    { const key = id + (win ? 'w' : 'l'), n = (S.ownN ||= {})[key] || 0; if (own?.length > n) { text += fill(pickNew(own, (S.said[key] ||= []), rng), a, b.foe); S.ownN[key] = n + 1; } } // 各人自己那几句，一句只说一回
    return { k, name: b.name, foe: b.foe.n, foeT: b.foe.t, foePow: b.pow, id, who: a.name, mine, p, win, again, text };
  });
  const wins = bouts.filter((b) => b.win).length;
  const ok = wins >= 2;
  const o = S.order;
  let step = 0;
  const move = (d) => { const i = o.indexOf('qy'), j = i + d; if (j < 0 || j >= o.length) return false; [o[i], o[j]] = [o[j], o[i]]; step -= d; return true; };
  if (ok) { if (from === 1) S.crown = (S.crown || 0) + 1; for (let n = wins - 1; n > 0; n--) if (!move(-1)) break; S.lose = 0; }
  else if (!move(1)) S.lose += 1;
  const to = mySeat(meta);
  if (to === 1 && from !== 1) S.crown = 0;
  const top = to === 1 && S.best > 1, first = to < from && !S.hist.some((h) => h.to < h.from);
  S.best = Math.min(S.best, to);
  const mul = baoMul(s, 'spoil');
  const gain = ok ? { l: Math.round(WIN_L(to) * mul), m: Math.round(WIN_M[wins] * mul) } : { m: LOSE_M[Math.min(1, wins)] };
  // 别家也有起落：离青崖远的两家换一换
  let news = '';
  if (rng() < 0.55) {
    const i = o.indexOf('qy'), spots = []; for (let k = 0; k < o.length - 1; k++) if (Math.abs(k - i) > 1 && Math.abs(k + 1 - i) > 1) spots.push(k);
    if (spots.length) { const k = spots[Math.floor(rng() * spots.length)]; news = `${SECTS[o[k + 1]].name}赢了${SECTS[o[k]].name}，两家换了座次。`; [o[k], o[k + 1]] = [o[k + 1], o[k]]; }
  }
  const lineOf = (k) => pickNew(SEAT_LINE[k], (S.said['seat' + k] ||= []), rng);
  const out = { n: S.n + 1, rival: r.name, rivalId: S.rival, bouts, wins, ok, from, to, step, gain, move: (top ? FIRST_TOP : first ? FIRST_UP : lineOf(to < from ? 'up' : to > from ? 'down' : 'stay')).replace('挪了一格', from - to === 2 ? '挪了两格' : '挪了一格'), top, big: top || first, tail: sectSay(S.rival, ok ? 'win' : 'lose', S.hist.filter((h) => h.rid === S.rival && h.wins >= 2 === ok).length), news, strike: S.lose, dead: S.lose >= STRIKES, wait: WAIT_SECT };
  S.n += 1;
  S.hist.push({ y: absYear(s), g: s.gen, rival: r.name, rid: S.rival, wins, from, to });
  if (S.hist.length > 40) S.hist.shift();
  S.buff = 0;
  S.foeMod = 0;
  S.next = absYear(s) + SEAT_GAP;
  s.seatN = to;
  setup(s, meta, rng);
  return out;
}
export const realmX = (r, x) => (x < 1 ? `初入${REALMS[r].name}` : `${REALMS[r].name}${Math.floor(Math.min(100, x))}`);
export const realmShort = (f) => f.guest ? '客卿' : realmX(f.realm, f.x);
