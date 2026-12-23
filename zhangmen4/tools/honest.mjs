// 写着几成，真的就是几成吗：自动玩很多局，把批语上写的把握跟真办成的比一比
// （渡劫按页面上写的那个数算：批语本身 × 这一关的劫力）
// 用法：node zhangmen4/tools/honest.mjs [局数 40] [种子 900000] [打法 rand|plain|good]
import * as E from '../engine.js';
import { play } from './sim.mjs';
const N = Number(process.argv[2] || 40), seed0 = Number(process.argv[3] || 900000), strat = process.argv[4] || 'rand', bin = {}, by = {};
const add = (o, k, p, bad) => { (o[k] ||= [0, 0, 0]); o[k][0]++; o[k][1] += p; if (bad) o[k][2]++; };
let prev = null;
for (let i = 0; i < N; i++) { prev = null; play(seed0 + i, strat, 6, null, null, (s, meta) => {
  if (prev && s.last && prev.s === s && s.last !== prev.last && (s.last.rolled || prev.trial)) {
    const p = prev.odds[s.last.label];
    if (p != null) { const k = prev.trial ? '渡劫' : (Math.floor(p * 10 + 1e-9) / 10).toFixed(1); add(bin, k, p, s.last.failed); add(by, (prev.trial ? `劫 第${prev.step + 1}关 ${prev.safe[s.last.label] ? '稳' : '险'}` : prev.kind[s.last.label] || '-'), p, s.last.failed); }
  }
  prev = null;
  if (s.card) { const odds = {}, kind = {}, safe = {}; const T = s.trial; for (const k of E.optKeys(s.card)) { const o = E.optOf(s.card, k); if (!o || (!o.fail && !T)) continue; const own = E.odds(s, o); odds[o.label] = T ? own * (o.safe ? E.stepOdds(s, T.prep || {}, T.step, T.bonus || 0) : E.riskOdds(s, T.prep || {}, T.step, T.bonus || 0)) : own; kind[o.label] = o.kind; safe[o.label] = !!o.safe; } prev = { s, last: s.last, odds, kind, safe, trial: !!T, step: T?.step }; }
}); }
const show = (o) => { for (const k of Object.keys(o).sort()) { const [n, p, bad] = o[k], w = p / n, r = 1 - bad / n, se = Math.sqrt(w * (1 - w) / n); console.log(k.padEnd(10), String(n).padStart(5), (w * 100).toFixed(1) + '%', (r * 100).toFixed(1) + '%', Math.abs(r - w) > 3 * se ? '←差得多' : ''); } };
console.log('写的把握 次数 写的平均 真成的'); show(bin); console.log('—'); show(by);
