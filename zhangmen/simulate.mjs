// 自动玩很多代掌门：平均在位几年、修到什么境界、怎么死的、哪些卡没出现过。
// 用法：node zhangmen/simulate.mjs 2000
import { newReign, newMeta, choose, startYear, advance, nextYear, pickPair, prepState, goalOptions, setGoals, useSense, outcomes, candidates, close, REALMS, withAfter, topDao, DAO_NAME, relicChoices, leaveRelic } from './engine.js';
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
    for (const k of Object.keys(c[side]?.fx || {})) if (!'lrmxpd'.includes(k)) { console.log('错误数值键', c.id, k); bad++; }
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
      for (const [k, v] of Object.entries(o.fail.fx || {})) if (!'lrmxpd'.includes(k) || Math.abs(v) > 25) { console.log('失败数值', c.id, side, k, v); bad++; }
      if (o.set || o.unset || o.end) { console.log('带记号的批语不该有成败', c.id, side); bad++; }
    }
    for (const n of ['沈砚', '阿蘅', '陆青', '小满']) {
      const t = (o.after || '') + (o.fail?.after || '');
      if (t.includes(n) && !c.who.startsWith(n) && !(c.id === 'genius' && n === '小满')) console.log('后续提到了可能当掌门的弟子', c.id, side, n);
    }
  }
}
if (noAfter.length) console.log(`还没有后续的批语 ${noAfter.length} 句`);
for (const k of ['old', 'jie', 'mo', 'up', 'san']) if (!ENDINGS[k]) { console.log('缺结局', k); bad++; }

// ---- 玩家 ----
// 估一个局面好不好：弟子是根本，道心低了危险，灵石够用就行，修为越高越好
const worth = (v, x) => Math.min(v.l, 80) * 0.25 + Math.min(v.p, 60) * 1.2 + v.m * 0.15 + (v.d < 40 ? v.d * 2 : 80 + (v.d - 40) * 0.3) + x * 0.4 - (v.l < 10 ? 15 : 0);
const after = (s, fx) => { const v = { ...s.v }; for (const k in fx) if (k in v) v[k] += fx[k]; return worth(v, s.x + (fx.x || 0)); };
const steady = (s) => {
  const score = (side) => {
    const o = s.card[side];
    if (o.end) return -999;
    const r = outcomes(s, side);
    return r.bad ? r.odds * after(s, r.ok) + (1 - r.odds) * after(s, r.bad) - (o.fail.end ? 999 * (1 - r.odds) : 0) : after(s, r.ok);
  };
  return score('left') >= score('right') ? 'left' : 'right';
};
const coin = () => (rng() < 0.5 ? 'left' : 'right');
const safeSide = (s) => (s.card.left.safe ? 'left' : 'right');
const goSide = (s) => (s.card.left.go || s.card.left.trial ? 'left' : 'right');
const waitSide = (s) => (goSide(s) === 'left' ? 'right' : 'left');
const preps = (p) => [p.pill, p.heart, p.guard].filter(Boolean).length;
// 日常帖两张里挑哪张：缺什么补什么
const wantAct = (s) => {
  if (s.v.p < 15) return ['manage', 'teach'];
  if (s.v.l < 20) return ['down', 'manage'];
  if (s.x > 60 && s.pills === 0 && s.v.l > 30) return ['pill', 'close'];
  return ['close', 'teach', 'manage', 'down'];
};
const smartPair = (s) => {
  const [a, b] = s.pair;
  if (a.act && b.act) {
    const w = wantAct(s);
    const ra = w.indexOf(a.act), rb = w.indexOf(b.act);
    return (ra < 0 ? 9 : ra) <= (rb < 0 ? 9 : rb) ? 0 : 1;
  }
  return a.urgent || a.once ? 0 : b.urgent || b.once ? 1 : rng() < 0.5 ? 0 : 1;
};
// 每种玩家：pair 两张挑哪张，pick 选批语
const players = {
  乱点: {
    pair: () => (rng() < 0.5 ? 0 : 1),
    pick: (s) => coin(),
  },
  // 常人：看不到加减，凭字面猜对六成五；日常帖多半真去做；有丹有道心再去渡劫
  常人: {
    pair: (s) => (rng() < 0.6 ? smartPair(s) : rng() < 0.5 ? 0 : 1),
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return rng() < 0.7 ? safeSide(s) : coin();
      if (c.act === 'trial') { const p = prepState(s, meta, HEIRS); return (p.pill && p.heart) || REALMS[s.realm].life - s.age < 6 ? goSide(s) : waitSide(s); }
      if (c.act) return rng() < 0.75 ? goSide(s) : waitSide(s);
      const danger = s.v.d < 25 || s.v.p < 12 || s.v.l < 10;
      if (danger && useSense(s)) return steady(s);
      return rng() < 0.65 ? steady(s) : coin();
    },
  },
  // 只修炼：日常帖总挑闭关，满了就去渡劫
  只修炼: {
    pair: (s) => (s.pair[0].act === 'close' || (s.pair[0].act === 'pill' && !s.pills) ? 0 : s.pair[1].act === 'close' ? 1 : 0),
    pick: (s) => (s.card.trial !== undefined ? safeSide(s) : s.card.act ? goSide(s) : coin()),
  },
  全知: {
    pair: smartPair,
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return safeSide(s);
      if (c.act === 'trial') { const p = prepState(s, meta, HEIRS); return preps(p) >= 2 || REALMS[s.realm].life - s.age < 8 ? goSide(s) : waitSide(s); }
      if (c.act) return goSide(s);
      return steady(s);
    },
  },
};

for (const [name, P] of Object.entries(players)) {
  const years = [];
  const deaths = {};
  const realms = [0, 0, 0, 0];
  const seen = {};
  let ups = 0, falls = 0, lines = 0, goals = 0, reigns = 0, picks = 0, pairs = 0, quiet = 0, winters = 0, echoes = 0, worlds = 0;
  const daos = {};
  for (let i = 0; i < N / LINE; i++) {
    lines++;
    const meta = newMeta();
    let s = newReign(undefined, meta);
    for (let g = 0; g < LINE; g++) {
      const opts = goalOptions(s, meta, HEIRS);
      setGoals(s, opts.slice(0, 2));
      startYear(s, CARDS, meta, HEIRS, rng);
      while (!s.over && s.turn < 400) {
        if (s.quiet) { quiet += s.quiet.years; s.quiet = null; }
        if (s.pair) { pairs++; pickPair(s, P.pair(s), meta, HEIRS, rng); }
        if (s.card) {
          if (s.card.echo) echoes++;
          if (s.card.world && s.card.step === 0) worlds++;
          seen[s.card.id] = (seen[s.card.id] || 0) + 1;
          picks++;
          choose(s, P.pick(s, meta), rng, meta, HEIRS);
        }
        if (s.over) break;
        if (advance(s, CARDS, meta, HEIRS, rng)) break;
        if (s.phase === 'winter') { winters++; nextYear(s, CARDS, meta, HEIRS, rng); }
      }
      daos[topDao(s) || 'none'] = (daos[topDao(s) || 'none'] || 0) + 1;
      reigns++;
      goals += (s.goals || []).filter((x) => x.done).length;
      years.push(s.turn);
      deaths[s.over] = (deaths[s.over] || 0) + 1;
      realms[s.realm]++;
      if (s.over === 'up') ups++;
      const cands = candidates(s, meta, HEIRS, OUTER, rng);
      close(s, meta, cands);
      { const rc = relicChoices(meta); if (rc.length) leaveRelic(meta, rc[Math.floor(rng() * rc.length)]); }
      if (meta.fallen) { falls++; break; }
      s = newReign(cands[0], meta);
    }
  }
  const n = years.length;
  years.sort((a, b) => a - b);
  const pct = (v) => ((v / n) * 100).toFixed(0) + '%';
  console.log(`\n【${name}】${n} 任掌门，平均在位 ${(years.reduce((a, b) => a + b, 0) / n).toFixed(1)} 年，中位数 ${years[n >> 1]}，最长 ${years[n - 1]}；每任平均做成 ${(goals / reigns).toFixed(2)} 个目标`);
  console.log(`门派：${lines} 座青崖派里，${falls} 座在十代以内散了`);
  console.log(`节奏：每任平均批 ${(picks / reigns).toFixed(0)} 张帖子（其中 ${(pairs / reigns).toFixed(0)} 次两张挑一张），看 ${(winters / reigns).toFixed(0)} 个冬天，一晃而过的太平年占 ${((quiet / years.reduce((a, b) => a + b, 1)) * 100).toFixed(0)}%`);
  console.log(`每任平均：伏笔回响 ${(echoes / reigns).toFixed(1)} 回，江湖大事 ${(worlds / reigns).toFixed(2)} 回`);
  console.log('道：', Object.entries(daos).map(([k, v]) => `${DAO_NAME[k] || '无'} ${pct(v)}`).join('  '));
  console.log('境界：', REALMS.map((r, i) => `${r.name} ${pct(realms[i])}`).join('  '), ` 飞升 ${pct(ups)}`);
  console.log('死法：', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ENDINGS[k]?.title || k} ${pct(v)}`).join('  '));
  const never = CARDS.filter((c) => !seen[c.id]).map((c) => c.id);
  if (never.length) console.log(`从没出现 ${never.length} 张：`, never.slice(0, 40).join(', '));
}
if (bad) { console.log(`\n内容有 ${bad} 处错误`); process.exit(1); }
