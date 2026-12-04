// 自动玩很多代掌门，看平均能活几年、怎么死的、哪些卡没出现过。
// 用法：node zhangmen/simulate.mjs 3000
import { newReign, deal, choose, year, METERS } from './engine.js';
import { CARDS, ENDINGS } from './cards.js';

const N = Number(process.argv[2] || 2000);
let seed = 12345;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

// 三种玩家：乱点的、常人、全知（看得到加减、尽量把每项拉回 50）
const steady = (s) => {
    const score = (side) => {
      let worst = 0;
      for (const { key } of METERS) {
        const v = s.v[key] + (s.card[side].fx?.[key] || 0);
        worst = Math.max(worst, Math.abs(v - 50));
      }
      return worst;
    };
    return score('left') <= score('right') ? 'left' : 'right';
};
// 真人看不到加减方向，只看到“哪几项会动”，所以“常人”只有七成时候选对
const players = {
  乱点: () => (rng() < 0.5 ? 'left' : 'right'),
  常人: (s) => (rng() < 0.7 ? steady(s) : rng() < 0.5 ? 'left' : 'right'),
  全知: steady,
};

// 校验内容
const ids = new Set();
for (const c of CARDS) {
  if (ids.has(c.id)) console.log('重复 id', c.id);
  ids.add(c.id);
  for (const side of ['left', 'right']) {
    if (!c[side]?.label) console.log('缺选项', c.id, side);
    for (const k of Object.keys(c[side].fx || {})) if (!'lrmd'.includes(k)) console.log('错误数值键', c.id, k);
  }
}
for (const { key } of METERS) for (const e of ['0', '100']) if (!ENDINGS[`${key}-${e}`]) console.log('缺结局', key, e);

for (const [name, pick] of Object.entries(players)) {
  const years = [];
  const deaths = {};
  const seen = {};
  for (let i = 0; i < N; i++) {
    const s = newReign(1);
    const meta = { gens: i % 2 };
    while (!s.over && s.turn < 400) {
      const c = deal(s, CARDS, rng, meta);
      seen[c.id] = (seen[c.id] || 0) + 1;
      choose(s, pick(s));
    }
    years.push(year(s));
    deaths[s.over || '超时'] = (deaths[s.over || '超时'] || 0) + 1;
  }
  years.sort((a, b) => a - b);
  const avg = (years.reduce((a, b) => a + b, 0) / N).toFixed(1);
  console.log(`\n【${name}】${N} 代掌门，平均在位 ${avg} 年，中位数 ${years[N >> 1]} 年，最长 ${years[N - 1]} 年`);
  console.log('死法：', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ENDINGS[k]?.title || k} ${((v / N) * 100).toFixed(0)}%`).join('  '));
  const never = CARDS.filter((c) => !seen[c.id]).map((c) => c.id);
  if (never.length) console.log('从没出现：', never.join(', '));
}
