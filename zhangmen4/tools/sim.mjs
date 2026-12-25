// 自动模拟：node tools/sim.mjs [局数] [会玩的程度 rand|mark|plain|good] [代数上限]
// rand 乱点；mark 照玩家看得到的来（批语后头只有小图、红点、把握，涨跌靠读文字猜，十回猜对 SEE 回）；plain、good 看得见数，good 更细
import { CARDS, HEIRS, OUTER } from '../../zhangmen/cards.js';
import * as E from '../engine.js';
import { DECK, CHORES } from '../deck.js';
import { bestLine, firstLine, guestView, lineOdds, mySeat, powLine, seatLeft } from '../seat.js';
import { BAO } from '../bao.js';
import { yishiMore } from '../yishi.js';

const SHUT = +(process.env.SHUT ?? 0); // 能闭门谢客就闭门的机会：1 是一件不见，看这样玩是不是占便宜
const PASS = +(process.env.PASS ?? 1); // 自己传位：0 从不；1 剩下的寿元够不着下一境就传；2 满十年就传
const RNG = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const SEE = +(process.env.SEE ?? 0.75);
const MID = { l: [4, 14], p: [2, 6], m: [4, 12], d: [3, 10], x: [4, 12] }; // 没红点、有红点的，心里各当成多少
const guess = (s, fx, rng) => Object.fromEntries(Object.entries(fx || {}).filter(([k, v]) => v && MID[k]).map(([k, v]) => [k, (rng() < SEE ? 1 : -1) * Math.sign(v) * MID[k][E.isBigMove(s, k, Math.abs(v)) ? 1 : 0]]));
// 一句批语值多少：四样哪样低，哪样就更金贵
const need = (v, lo, mid) => (v < lo ? 3 : v < mid ? 1.5 : 1);
export function worth(s, fx, how) {
  const v = s.v, f = fx || {};
  let w = 0;
  w += (f.l || 0) * 0.55 * need(v.l, 12, 25) * (f.l < 0 && v.l + f.l <= 0 ? 6 : 1);
  w += (f.p || 0) * 1.7 * need(v.p, 12, 20) * (f.p < 0 && v.p + f.p <= 3 ? 8 : 1);
  w += (f.m || 0) * 0.7 * need(v.m, 15, 28) * (f.m < 0 && v.m + f.m <= 0 ? 6 : 1);
  w += (f.d || 0) * 0.6 * need(v.d, 25, 45) * (f.d < 0 && v.d + f.d <= 0 ? 6 : 1);
  w += (f.x || 0) * 0.3;
  return w;
}
const optWorth = (s, side, how, meta, heirs, rng) => {
  const c = s.card, o = E.optOf(c, side), O = E.outcomes(s, side);
  if (how === 'mark' && !o.raw) { O.ok = guess(s, O.ok, rng); if (O.bad) O.bad = guess(s, O.bad, rng); }
  let w = worth(s, O.ok, how);
  if (O.bad) w = O.odds * w + (1 - O.odds) * worth(s, O.bad, how);
  const D = o.do || {};
  const P = O.odds;
  if (o.up) w += 12 + ({ dan: 4, cang: 5, gate: 4, field: 6 }[o.up] || 0);
  if (D.work) w += 70; if (D.dis) w += D.x * 0.55; if (D.all) w += D.all * 1.5; if (D.bao) w += 22 * P; if (D.pill) w += (s.x > 50 ? 14 : 5) * P;
  if (D.shop) w += 20; if (D.tutor) w += 14; { const k = seatLeft(s, meta) <= 1 ? 1.6 : 0.4, F = o.fail?.do || {}, g = (d) => (d.buff || 0) - (d.foe || 0) + (d.guest ? 6 : 0); w += k * (O.bad ? P * g(D) + (1 - P) * g(F) : g(D)); } if (D.debt) w += D.debt.l * 0.35; if (D.tie) w += 3;
  if (o.aff) w += Object.values(o.aff).reduce((a, b) => a + b, 0) * 1.2;
  if (o.win) w += 25 * P; if (o.prep) w += 6; if (o.wish) w += o.wish * 3; if (o.tx) w += o.tx * 0.6; if (o.legacy) w += 5;
  if (o.end) w -= 60;
  return w;
};
const pickSide = (s, how, rng, meta, heirs) => {
  const ks = E.payable(s);
  if (how === 'rand') return ks[Math.floor(rng() * ks.length)];
  if (s.card.id === 'ask') return 'left';
  if (s.trial) return ks.find((k) => E.optOf(s.card, k).safe) || ks[0];
  const noise = how === 'good' ? 1.5 : 9;
  return ks.map((k) => [k, optWorth(s, k, how, meta, heirs, rng) + (rng() - 0.5) * noise]).sort((a, b) => b[1] - a[1])[0][0];
};
const baoWorth = (id, s) => { const b = BAO[id]; return (b.l ? 9 : 0) + (b.pow ? 7 : 0) + (b.rival ? 9 : 0) + (b.xMul ? 9 : 0) + (b.disMul ? 9 : 0) + (b.shareMul ? 5 : 0) + (b.now ? 6 : 0) + (b.recMul ? 5 : 0) + 3; };
// see(s, meta)：每走一步看一眼（截图存档、检查脚本用），返回 true 就停
export function play(seed, how = 'plain', maxGen = 30, log = null, tap = null, see = null) {
  const rng = RNG(seed), meta = E.newMeta(), T = { gens: 0, years: 0, screens: 0, taps: 0, chars: 0, ends: [], seats: [], reign: [], best: 12, wins: 0, fights: 0, fOdds: 0, rise: [], up: false, first: null, zero: {}, l: [], n: 0, long: 0, cards: 0 };
  meta.mix = seed % 2 === 1 ? seed : 0; // 一半的局当成重开的，座次、谁先找上门打乱
  let s = E.newReign(E.FIRST_HEIR, meta, rng);
  E.startYear(s, DECK, meta, HEIRS, rng, CHORES);
  let guard = 0;
  let L0 = s.v.l, was = '起手';
  while (guard++ < 60000) {
    if (see && see(s, meta)) break;
    if (tap) { if (s.v.l !== L0) tap(was, s.v.l - L0, mySeat(meta)); L0 = s.v.l; was = s.phase === 'bi' ? '论剑会' : s.card ? (s.card.id === 'yishi' ? '议事' : s.trial ? '渡劫' : '批帖子') : s.last ? '换季' : s.phase === 'desk' ? '案头' : s.phase; }
    if (s.over) {
      T.gens += 1; T.ends.push(s.over); T.seats.push(mySeat(meta)); T.reign.push(s.turn); T.rise.push(s.realm); T.years += s.turn; T.best = Math.min(T.best, meta.seat.best);
      if (s.over === 'up') T.up = true;
      if (log) log.push(`== 第${s.gen}代 ${s.over} 在位${s.turn} 境界${s.realm} 席${mySeat(meta)} ${JSON.stringify(s.v)}`);
      const cands = E.candidates(s, meta, HEIRS, OUTER, rng);
      E.close(s, meta, cands, rng);
      if (meta.fallen || T.gens >= maxGen || T.up) break;
      const i = how === 'rand' ? Math.floor(rng() * cands.length) : cands.map((c, k) => [k, c.realm * 60 + c.x * 0.6 - c.age * 1.2 + c.aff * 3]).sort((a, b) => b[1] - a[1])[0][0];
      const h = E.handover(meta, i, null);
      T.screens += 4; T.taps += 6;
      s = E.newReign(h, meta, rng);
      E.startYear(s, DECK, meta, HEIRS, rng, CHORES);
      continue;
    }
    if (s.phase === 'ledger') { { const Y = s.yearView, F = Object.values(Y.flow); if (F.reduce((a, b) => a + b, 0) !== (Y.after.l - Y.before.l) * 10 || (Y.flow['批事'] || 0) % 10 || (s.log?.bill || []).reduce((a, e) => a + e.l * 10, 0) !== (Y.flow['批事'] || 0)) T.bill = (T.bill || 0) + 1; } if (tap) { tap('year', 1, mySeat(meta)); for (const [k, v] of Object.entries(s.yearView.flow)) tap('·' + k, v / 10, mySeat(meta)); } T.screens++; T.taps++; T.l.push(s.v.l); if (log) log.push(`第${s.gen}代${s.turn}年末 ${JSON.stringify(s.v)} x${Math.round(s.x)} r${s.realm} 席${mySeat(meta)} 战${JSON.stringify(powLine(s, meta, HEIRS))} 宝${(s.bao || []).length} ${JSON.stringify(s.yearView.flow)} ${s.jing}`); E.startYear(s, DECK, meta, HEIRS, rng, CHORES); continue; }
    if (s.phase === 'bao') { T.screens++; T.taps += 2; const ids = s.baoPick.ids; const id = how === 'rand' ? ids[Math.floor(rng() * ids.length)] : ids.slice().sort((a, b) => baoWorth(b, s) - baoWorth(a, s))[0]; const old = (s.bao || []).slice().sort((a, b) => baoWorth(a, s) - baoWorth(b, s))[0]; E.takeBao(s, meta, HEIRS, id, E.baoFull(s, id) && (how === 'rand' || baoWorth(id, s) > baoWorth(old, s)) ? old : null); E.goOn(s, DECK, meta, HEIRS, rng, CHORES); continue; }
    if (s.phase === 'bi') { T.screens++; T.taps += 2; { const g = guestView(s, meta); if (g && s.v.l >= g.price * (how === 'good' ? 1.3 : 1.6) && how !== 'rand') { const a = lineOdds(s, meta, HEIRS, bestLine(s, meta, HEIRS)).all; meta.seat.guest.hired = true; const b = lineOdds(s, meta, HEIRS, bestLine(s, meta, HEIRS)).all; meta.seat.guest.hired = false; if (b - a > 0.08 && a < 0.8) { E.hireGuest(s, meta); T.guests = (T.guests || 0) + 1; } } else if (g && how === 'rand' && rng() < 0.3) E.hireGuest(s, meta); } s.line = how === 'good' ? bestLine(s, meta, HEIRS) : how !== 'rand' && rng() < 0.6 ? bestLine(s, meta, HEIRS) : firstLine(s, meta, HEIRS); const p = lineOdds(s, meta, HEIRS, s.line).all; T.fOdds += p; T.fights++; const C = E.fightNow(s, meta, HEIRS, rng); if (C.ok) T.wins++; if (log) log.push(`  论剑会 vs${C.rival} 把握${p.toFixed(2)} ${C.wins}胜 ${C.from}→${C.to}${C.dead ? ' 除名' : ''}`); continue; }
    if (s.phase === 'bir') { T.screens++; T.taps++; E.afterFight(s, DECK, meta, HEIRS, rng); continue; }
    if (s.phase === 'out') { T.screens++; T.taps++; E.leaveRetreat(s, DECK, meta, HEIRS, rng, CHORES); continue; }
    if (s.last) { T.screens++; T.taps++; T.chars += E.flatText(s.last.after).length;
      if (s.trial) { E.nextTrial(s, DECK, meta, rng); continue; }
      const nx = E.nextCard(s, DECK, meta); if (nx) { E.chainNext(s, DECK, meta); continue; }
      // 开年议事还能加价再办一样：看得上才接着议，看不上就往下走
      { const c = s.season === 0 && s.yiRest ? yishiMore({ ...s }) : null, S2 = c && { ...s, card: c }; if (c && E.optOf(c, pickSide(S2, how, rng, meta, HEIRS)).yi === 'save') { E.yiDone(s, DECK, meta, HEIRS, rng, CHORES); continue; } }
      E.goOn(s, DECK, meta, HEIRS, rng, CHORES); continue; }
    if (s.card) { T.screens++; T.taps += 2; T.n++; { const pp = s.card.pages || []; T.screens += pp.length; T.taps += pp.length; T.chars += [s.card.text || '', ...pp].join('').length; } T.cards++; if (((s.card.pages || []).at(-1) || s.card.text || '').length > 108) T.long++; const side = pickSide(s, how, rng, meta, HEIRS); const o = E.optOf(s.card, side); E.choose(s, side, rng, meta, HEIRS); continue; }
    // 自己传位（乱点的不传）
    if (how !== 'rand' && PASS && E.canPass(s) && (PASS === 2 || E.lifeLeft(s) <= 2 || (s.x < 100 && (100 - s.x) / Math.max(0.5, 4 * E.deskGain({ ...s, shut: false }, meta)) + 1 > E.lifeLeft(s)))) { E.passOn(s); T.pass = (T.pass || 0) + 1; T.taps += 3; continue; }
    // 案头：头一件自己点开，还有一件的话批完头一件直接打开（goOn）
    if (s.choreIdx == null) {
      T.screens++; T.taps++; T.desks = (T.desks || 0) + 1;
      const idx = s.desk.map((_, i) => i).filter((i) => !s.desk[i].done);
      if (!idx.length) { T.empty = (T.empty || 0) + 1; E.goOn(s, DECK, meta, HEIRS, rng, CHORES); continue; }
      if (E.canShut(s) && ((SHUT && rng() < SHUT) || (how === 'good' && s.x < 100 && s.x > 70 && rng() < 0.35))) { T.shut = (T.shut || 0) + 1; T.taps++; E.shutDoor(s, DECK, meta, HEIRS, rng, CHORES); continue; }
      const rank = (i) => { const it = s.desk[i]; return (it.k === 'story' ? 2 + (E.isHeart(it.card.id) ? 3 : 0) + (it.card.world ? 1 : 0) : 1) + rng() * 2; };
      const i = how === 'rand' ? idx[Math.floor(rng() * idx.length)] : idx.sort((a, b) => rank(b) - rank(a))[0];
      if (s.desk[i].k !== 'chore') { E.openStory(s, i); continue; }
      E.openChore(s, i);
    }
    { const i = s.choreIdx, ch = s.desk[i].ch; T.screens += 2; T.taps += 3; T.n++; T.chars += (ch.text || '').length + (ch.scene || '').length;
      let k = 0;
      const ok = E.chorePay(s, ch);
      if (how === 'rand') k = ok[Math.floor(rng() * ok.length)];
      else k = ch.opts.map((o, j) => [j, worth(s, how === 'mark' ? guess(s, E.choreFx(s, ch, o), rng) : E.choreFx(s, ch, o), how) + (o.tx || 0) * 0.5 + (rng() - 0.5) * (how === 'good' ? 1 : 5)]).filter(([j]) => ok.includes(j)).sort((a, b) => b[1] - a[1])[0][0];
      E.sealChore(s, i, k, meta, HEIRS); E.goOn(s, DECK, meta, HEIRS, rng, CHORES);
    }
  }
  T.works = (meta.works || []).length;
  T.fallen = !!meta.fallen; T.guard = guard;
  return T;
}
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const N = +process.argv[2] || 200, hows = process.argv[3] ? [process.argv[3]] : ['rand', 'mark', 'plain', 'good'], G = +process.argv[4] || 12;
  if (process.argv[5]) { const L = []; const r = play(+process.argv[5], hows[0], G, L); console.log(L.join('\n')); console.log(JSON.stringify({ ...r, l: undefined })); process.exit(0); }
  for (const how of hows) {
    const t0 = Date.now(), R = []; let err = 0;
    for (let i = 0; i < N; i++) { try { R.push(play(1000 + i, how, G)); } catch (e) { if (!err++) console.log('出错', i, e.stack.split('\n').slice(0, 5).join('\n')); } if (Date.now() - t0 > 45000) break; }
    const avg = (f) => (R.reduce((a, r) => a + f(r), 0) / R.length);
    const pct = (f) => Math.round(avg((r) => (f(r) ? 1 : 0)) * 100) + '%';
    const e1 = {}; for (const r of R) for (const e of r.ends) e1[e] = (e1[e] || 0) + 1;
    const q = (a, p) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
    console.log(`【${how}】${R.length}局 错${err} 账不平${R.reduce((a, r) => a + (r.bill || 0), 0)}年 空案头${R.reduce((a, r) => a + (r.empty || 0), 0)}回`, `第一代在位${avg((r) => r.reign[0]).toFixed(1)}年 境界${avg((r) => r.rise[0]).toFixed(2)} 首代末席次${avg((r) => r.seats[0]).toFixed(1)}`,
      `门散在第1代${pct((r) => r.fallen && r.gens === 1)} 两代内${pct((r) => r.fallen && r.gens <= 2)} 四代内${pct((r) => r.fallen && r.gens <= 4)}`, `飞升${pct((r) => r.up)} 首代飞升${pct((r) => r.ends[0] === 'up')} 坐过第一席${pct((r) => r.best === 1)} 最好席次${avg((r) => r.best).toFixed(1)}`,
      `一代${avg((r) => r.n / Math.max(1, r.reign.length)).toFixed(0)}件 闭门${avg((r) => (r.shut || 0) / Math.max(1, r.years)).toFixed(2)}次每年`, `大工程${avg((r) => r.works || 0).toFixed(1)} 客卿${avg((r) => (r.guests || 0) / Math.max(1, r.fights)).toFixed(2)}`, `论剑会胜率${Math.round(avg((r) => r.wins / Math.max(1, r.fights)) * 100)}% 平均把握${Math.round(avg((r) => r.fOdds / Math.max(1, r.fights)) * 100)}%`, `代数${avg((r) => r.gens).toFixed(1)} 年数${avg((r) => r.years).toFixed(0)}`,
      `每年${(avg((r) => r.screens / Math.max(1, r.years))).toFixed(1)}屏 ${(avg((r) => r.taps / Math.max(1, r.years))).toFixed(1)}下 ${(avg((r) => r.chars / Math.max(1, r.years))).toFixed(0)}字`, `长帖${Math.round(avg((r) => r.long / Math.max(1, r.cards)) * 100)}%`, `年末灵石中位${q(R.flatMap((r) => r.l), 0.5)} 九成${q(R.flatMap((r) => r.l), 0.9)}`, JSON.stringify(e1), `${Date.now() - t0}ms`);
  }
}
