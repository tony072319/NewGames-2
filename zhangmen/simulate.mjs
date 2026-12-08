// 自动玩很多代掌门：平均在位几年、修到什么境界、怎么死的、哪些卡没出现过。
// 用法：node zhangmen/simulate.mjs 2000
import { newReign, newMeta, deal, choose, useSense, effects, candidates, close, year, METERS, REALMS, withAfter } from './engine.js';
import { CARDS as RAW, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';

const CARDS = withAfter([...RAW, ...EXTRA], AFTER);

const N = Number(process.argv[2] || 2000);
const LINE = 10; // 每个门派连着传几代
let seed = 12345;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

// ---- 校验内容 ----
let bad = 0;
const noAfter = [];
const ids = new Set();
for (const c of CARDS) {
  if (ids.has(c.id)) { console.log('重复 id', c.id); bad++; }
  ids.add(c.id);
  for (const side of ['left', 'right']) {
    if (!c[side]?.label) { console.log('缺批语', c.id, side); bad++; }
    for (const k of Object.keys(c[side]?.fx || {})) if (!'lrmx'.includes(k)) { console.log('错误数值键', c.id, k); bad++; }
    for (const k of Object.keys(c[side]?.aff || {})) if (!HEIRS[k]) { console.log('错误弟子键', c.id, k); bad++; }
    if (c[side]?.end && !ENDINGS[c[side].end]) { console.log('缺结局', c.id, c[side].end); bad++; }
  }
  if (c.trial !== undefined && !(c.left.safe || c.right.safe)) { console.log('劫卡没有稳妥选项', c.id); bad++; }
  for (const side of ['left', 'right']) {
    const o = c[side];
    if (!o) continue;
    if (!o.end && !o.after) noAfter.push(`${c.id}.${side}`);
    const len = (t) => [...(t || '')].length;
    if (o.after && (len(o.after) < 30 || len(o.after) > 130)) console.log('后续长度', c.id, side, len(o.after));
    if (o.fail) {
      if ((o.fail.odds !== undefined && !(o.fail.odds > 0 && o.fail.odds < 1)) || !o.fail.after) { console.log('成败分支不完整', c.id, side); bad++; }
      for (const [k, v] of Object.entries(o.fail.fx || {})) if (!'lrmx'.includes(k) || Math.abs(v) > 25) { console.log('失败数值', c.id, side, k, v); bad++; }
      if (o.set || o.unset || o.end) { console.log('带记号的批语不该有成败', c.id, side); bad++; }
    }
    for (const n of ['沈砚', '阿蘅', '陆青', '小满']) {
      const t = (o.after || '') + (o.fail?.after || '');
      if (t.includes(n) && !c.who.startsWith(n) && !(c.id === 'genius' && n === '小满')) console.log('后续提到了可能当掌门的弟子', c.id, side, n);
    }
  }
}
for (const { key } of METERS) for (const e of ['0', '100']) if (!ENDINGS[`${key}-${e}`]) { console.log('缺结局', key, e); bad++; }
if (noAfter.length) console.log(`还没有后续的批语 ${noAfter.length} 句`);
for (const k of ['old', 'jie', 'mo', 'up']) if (!ENDINGS[k]) { console.log('缺结局', k); bad++; }

// ---- 玩家 ----
// 稳健：看得到真实加减，尽量把三项拉回 50，平手时选修为高的
const steady = (s) => {
  const score = (side) => {
    if (s.card[side].end) return 999; // 不主动选直接送命的批语
    const fx = effects(s, side);
    let worst = 0;
    for (const { key } of METERS) worst = Math.max(worst, Math.abs(s.v[key] + (fx[key] || 0) - 50));
    return worst - (fx.x || 0) * 0.3;
  };
  return score('left') <= score('right') ? 'left' : 'right';
};
const coin = () => (rng() < 0.5 ? 'left' : 'right');
const players = {
  乱点: (s) => (s.card.trial !== undefined ? coin() : coin()),
  // 常人：看不到加减，凭字面猜对六成五；某项快到头时用神识；渡劫时七成选稳妥
  常人: (s) => {
    if (s.card.trial !== undefined) return rng() < 0.7 ? (s.card.left.safe ? 'left' : 'right') : coin();
    const danger = METERS.some(({ key }) => s.v[key] < 25 || s.v[key] > 75);
    if (danger && useSense(s)) return steady(s);
    return rng() < 0.65 ? steady(s) : coin();
  },
  全知: (s) => (s.card.trial !== undefined ? (s.card.left.safe ? 'left' : 'right') : steady(s)),
};

for (const [name, play] of Object.entries(players)) {
  const years = [];
  const deaths = {};
  const realms = [0, 0, 0, 0];
  const seen = {};
  let ups = 0;
  for (let i = 0; i < N / LINE; i++) {
    const meta = newMeta();
    let s = newReign(undefined, meta);
    for (let g = 0; g < LINE; g++) {
      while (!s.over && s.turn < 600) {
        const c = deal(s, CARDS, rng, meta);
        seen[c.id] = (seen[c.id] || 0) + 1;
        choose(s, play(s), rng);
      }
      years.push(year(s));
      deaths[s.over] = (deaths[s.over] || 0) + 1;
      realms[s.realm]++;
      if (s.over === 'up') ups++;
      const cands = candidates(s, meta, HEIRS, OUTER, rng);
      close(s, meta, cands);
      s = newReign(cands[0], meta);
    }
  }
  const n = years.length;
  years.sort((a, b) => a - b);
  const pct = (v) => ((v / n) * 100).toFixed(0) + '%';
  console.log(`\n【${name}】${n} 任掌门，平均在位 ${(years.reduce((a, b) => a + b, 0) / n).toFixed(1)} 年，中位数 ${years[n >> 1]}，最长 ${years[n - 1]}`);
  console.log('境界：', REALMS.map((r, i) => `${r.name} ${pct(realms[i])}`).join('  '), ` 飞升 ${pct(ups)}`);
  console.log('死法：', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ENDINGS[k]?.title || k} ${pct(v)}`).join('  '));
  const never = CARDS.filter((c) => !seen[c.id]).map((c) => c.id);
  if (never.length) console.log('从没出现：', never.join(', '));
}
if (bad) { console.log(`\n内容有 ${bad} 处错误`); process.exit(1); }
