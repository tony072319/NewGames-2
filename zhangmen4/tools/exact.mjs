// 纸上写几成，落印是不是就照几成掷：一句一句核，不靠碰运气。
// 做法：自动玩到每张帖子，把当时的局面照抄两份，掷一个比写的把握刚好小一点、刚好大一点的数，成败必须跟着翻。
// 用法：node zhangmen4/tools/exact.mjs [秒数 40] [种子 500000] [打法 rand|mark|plain|good]
import * as E from '../engine.js';
import { HEIRS } from '../../zhangmen/cards.js';
import { play } from './sim.mjs';
const secs = Number(process.argv[2] || 40), seed0 = Number(process.argv[3] || 500000), how = process.argv[4] || 'rand';
const t0 = Date.now(), copy = (x) => JSON.parse(JSON.stringify(x)), EPS = 1e-6, wrong = [];
let last = '', nOne = 0, nTrial = 0, games = 0;
// 照 seq 里的数一道一道掷，掷完了都给 0.5；返回这句批语砸没砸
const failed = (s, m, k, seq) => { const S = copy(s), M = copy(m); S.card = s.card; let q = 0; E.choose(S, k, () => (q < seq.length ? seq[q++] : 0.5), M, HEIRS); return !!S.last.failed; };
for (; Date.now() - t0 < secs * 1000; games++) play(seed0 + games, how, 6, null, null, (s, m) => {
  const c = s.card, T = s.trial;
  if (!c || (!T && s.last)) return;
  const key = `${games}|${s.gen}|${s.turn}|${s.season}|${T ? T.step : ''}|${c.id}`;
  if (key === last) return;
  last = key;
  if (!T && (s.turn + s.season + games) % 4) return; // 平常的帖子抽四分之一
  for (const k of E.optKeys(c)) {
    const o = E.optOf(c, k);
    if (!o || (!o.fail && !T)) continue;
    // 渡劫掷两道：批语本身成不成，这一关扛不扛得住
    const p = T ? (o.safe ? E.stepOdds : E.riskOdds)(s, T.prep || {}, T.step, T.bonus || 0) : E.outcomes(s, k).odds;
    const seq = (x) => (T && o.fail ? [0, x] : [x]);
    if (T) nTrial++; else nOne++;
    if (failed(s, m, k, seq(p - EPS)) || !failed(s, m, k, seq(p + EPS))) wrong.push(`${c.id} ${k}${T ? ` 第${T.step + 1}关` : ''} 写 ${p.toFixed(3)}`);
  }
});
console.log(`${how} ${games}局：平常批语 ${nOne} 句，渡劫 ${nTrial} 句，不照写的 ${wrong.length} 句`);
for (const w of wrong.slice(0, 10)) console.log('  ' + w);
process.exitCode = wrong.length ? 1 : 0;
