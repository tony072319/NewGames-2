// 模拟：node zhangmen2/tools/sim.mjs [局数]。三种玩家：乱点的、常人、会玩的。一局走到收场（四代）。
import * as E from '../engine.js';
import * as T from '../story.js';

const N = +(process.argv[2] || 500), ONLY = process.argv[3];
if (process.env.K) Object.assign(E.K, JSON.parse(process.env.K)); // 试旋钮：K='{"wearK":.3}' node tools/sim.mjs 100
const W = { l: 1, p: 1.1, m: .8, d: .9, x: 1.5 };
const util = (k, v) => (k === 'x' ? W.x * v : W[k] * (v <= 0 ? -45 : v < 15 ? 2.2 * v - 18 : v < 60 ? v : 60 + (v - 60) * .35));
const gain = (S, fx) => Object.entries(fx || {}).reduce((a, [k, n]) => a + util(k, Math.min(100, S.R.val[k] + n)) - util(k, S.R.val[k]), 0);
const extra = (o) => (o?.t || 0) * 3 + (o?.win ? 16 : 0) + Object.values(o?.prep || {}).reduce((a, b) => a + b, 0) * 3 + (o?.sense || 0) * 5 + (o?.far || 0) * 7 + (o?.die ? (o.die === 'h' || o.die === 'self' ? -22 : -6) : 0) + (o?.gone ? -14 : 0) + (o?.fall ? -120 : 0) + (o?.back ? 5 : 0) + (o?.do === 'realm' ? 22 : 0) + (o?.do === 'jieDie' ? -60 : 0) + (o?.do === 'rise' ? 60 : 0);
// 玩家看得见的只有：箭头朝上朝下、几成把握、旁边那行小字。多少、办砸了怎样，都看不见，这里也不许偷看
const seen = (v, o) => Object.fromEntries(Object.entries(v?.opts?.[o.i]?.touch || {}).map(([k, n]) => [k, Math.sign(n) * (Math.abs(n) > 1 ? 13 : k === 'x' ? 4 : 6)]));
const hint = (o) => (o.prep ? 5 : 0) + (o.win ? 14 : 0) + (o.far || 0) * 7 + (o.sense ? 4 : 0) + (o.do === 'realm' ? 22 : 0) + (o.do === 'rise' ? 40 : 0);
const score = (S, o, p, v) => { const g = gain(S, seen(v, o)) + hint(o); return (p == null ? g : p * g + (1 - p) * (gain(S, { [o.by || 'd']: v?.big ? -9 : -6 }) - 5)) - (Object.entries(seen(v, o)).some(([k, n]) => k !== 'x' && n < 0 && S.R.val[k] <= (n < -10 ? 15 : 9)) ? 25 : 0); };
const R01 = Math.random;

export function play(kind, seed, hook) {
  const S = E.create(seed), rec = { reigns: [], cards: 0, chars: 0 };
  let cards = 0, chars = 0;
  const note = (end) => { rec.reigns.push({ g: S.R.g, end, yr: S.R.yr, cards, chars, val: { ...S.R.val }, swaps: S.R.swaps, own: S.R.own, fails: S.R.fails + S.R.ledger.length, lows: S.R.lows, far: S.R.far, res: S.R.ev?.res, realm: S.R.realm, dead: S.R.dead.length, hero: S.R.dead.filter((d) => d.key).length, tried: S.R.log.some((x) => x.id === 'jie1') }); cards = chars = 0; };
  for (let i = 0; i < 1500; i++) {
    const v = E.view(S); hook?.(S, v);
    if (v.t === 'fin') { rec.fin = v.kind; if (S.R.end === 'fin') note(v.kind); break; }
    if (v.t === 'name') { E.setName(S, '叶迟'); continue; }
    if (v.t === 'heir') { const l = v.list; const h = kind === 'random' ? l[Math.floor(R01() * l.length)] : l[0]; E.choose(S, h && (h.key || h.name)); continue; }
    if (v.t === 'line') { E.setLine(S, R01() < .2 ? '' : v.sug[0]); continue; }
    if (v.t === 'epi') { note(S.R.end); E.go(S); continue; }
    if (v.t !== 'card') { E.go(S); continue; }
    const c = E.cardOf(S);
    if (v.step === 'pick') {
      cards++; chars += [...v.text].length;
      if (v.held >= 0) { if (kind === 'random' ? R01() < .5 : score(S, { ...c.opts[v.held], i: v.held }, v.opts[v.held].p, v) > -4) { E.pick(S, v.held); continue; } E.tear(S); }
      const ok = c.opts.map((o, i) => i).filter((i) => !v.opts[i].no);
      let i;
      if (kind === 'random') i = ok[Math.floor(R01() * ok.length)];
      else {
        if (v.canSense && c.opts.some((o) => o.odds) && (kind === 'good' ? v.big || v.id.startsWith('heart') || /b3/.test(v.id) : R01() < .15)) E.sense(S);
        const vv = E.view(S), noise = kind === 'good' ? 2 : 10, whim = kind === 'normal' && R01() < .4; // 常人有时候就是想看看这句会怎样
        const sc = ok.map((i) => { const o = { ...c.opts[i], i }; let s = whim ? 0 : score(S, o, vv.opts[i].p, vv); if (o.far < 0 && S.R.far + o.far <= 0) s -= 80; const dm = vv.opts[i].doom; if (dm) s -= dm.sure ? (dm.last ? 70 : 22) : (dm.last ? 40 : 10) * (1 - (vv.opts[i].p ?? 1)); /* 红字写着会见底，看得见 */ if (o.do === 'toJie') s = S.R.val.x >= (kind === 'good' ? 78 : 82) ? 60 : -60; if (o.do === 'stay') s = -5; if (o.do === 'toPass') s = v.id === 'jie3' ? (kind === 'good' && vv.opts[0].p < .4 ? 90 : 0) : 0; if (o.do === 'smash') s = 30; return [s + (R01() - .5) * 2 * noise, i]; });
        sc.sort((a, b) => b[0] - a[0]); i = sc[0][1];
      }
      E.pick(S, i);
    } else if (v.step === 'fail') {
      const o = c.opts[v.res.i], big = o.fail?.die === 'h' || o.fail?.die === 'self' || o.fail?.fall || o.fail?.do === 'jieDie';
      const low = Object.values(v.hud.val).slice(0, 4).some((n) => n <= 4);
      let sw; const f = S.R.far, left = v.strip.left; // 看得见：换完还剩几步
      if (kind === 'random') sw = R01() < .5;
      else if (kind === 'normal') sw = left <= 0 ? big && R01() < .15 : big ? R01() < .85 : low ? R01() < .8 : R01() < (f >= 4 ? .4 : f === 3 ? .3 : .1);
      else sw = left > 0 && (big || low || (S.R.yr >= 9 && f >= 4) || (f >= 4 && gain(S, o.fx) - gain(S, o.fail.fx) > 16));
      sw ? E.swap(S) : E.own(S);
    } else { chars += [...(v.res.after + (v.res.more || []).join(''))].length; E.next(S); }
  }
  return rec;
}

if (process.argv[1].endsWith('sim.mjs')) {
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%';
  for (const k of ONLY ? [ONLY] : ['random', 'normal', 'good']) {
    const rs = []; let fins = {};
    for (let i = 0; i < N; i++) { const r = play(k, i * 7919 + 13); rs.push(...r.reigns); fins[r.fin] = (fins[r.fin] || 0) + 1; }
    const nm = { random: '乱点的', normal: '常人', good: '会玩的' }[k];
    console.log(`\n【${nm}】${N} 局`);
    for (let g = 1; g <= 4; g++) {
      const a = rs.filter((r) => r.g === g), n = a.length, c = (e) => a.filter((r) => r.end === e).length, av = (f) => (a.reduce((s, r) => s + f(r), 0) / Math.max(1, n));
      console.log(`第${g}代 散 ${pct(c('san'), n)} 换出去 ${pct(c('out'), n)} 雷下 ${pct(c('die'), n)} 飞升 ${pct(c('rise'), n)} 传位 ${pct(c('pass'), n)}${g === 4 ? ` 收场 ${pct(a.filter((r) => ['smash', 'enter', 'up', 'on'].includes(r.end)).length, n)}` : ''}｜渡劫 ${pct(a.filter((r) => r.tried).length, n)}｜帖 ${av((r) => r.cards).toFixed(1)} 字 ${Math.round(av((r) => r.chars))}｜砸 ${av((r) => r.fails).toFixed(1)} 换 ${av((r) => r.swaps).toFixed(1)} 见底 ${av((r) => r.lows).toFixed(2)} 死 ${av((r) => r.dead).toFixed(1)}｜末 灵${av((r) => r.val.l).toFixed(0)} 弟${av((r) => r.val.p).toFixed(0)} 名${av((r) => r.val.m).toFixed(0)} 道${av((r) => r.val.d).toFixed(0)} 修${av((r) => r.val.x).toFixed(0)}｜大事 赢${pct(a.filter((r) => r.res === 'win').length, n)} 险${pct(a.filter((r) => r.res === 'mid').length, n)} 输${pct(a.filter((r) => r.res === 'lose').length, n)}`);
    }
    console.log('收场', fins);
  }
}
