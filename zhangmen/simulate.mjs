// 自动玩很多代掌门：平均在位几年、修到什么境界、怎么死的、哪些卡没出现过。
// 用法：node zhangmen/simulate.mjs 2000
import { newReign, newMeta, choose, startYear, nextSeason, endSeason, openStory, backToDesk, sealChore, retreat, leaveRetreat, nextTrial, prepState, useSense, outcomes, candidates, close, REALMS, withAfter, topDao, DAO_NAME, relicChoices, leaveRelic, optKeys, optOf } from './engine.js';
import { CARDS as RAW, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';
import { writeFileSync } from 'node:fs';
const SEEN_ALL = {};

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
const keysOf = (s) => optKeys(s.card).filter((k) => optOf(s.card, k));
const steady = (s) => {
  const score = (k) => {
    const o = optOf(s.card, k);
    if (o.end) return -999;
    const r = outcomes(s, k);
    return r.bad ? r.odds * after(s, r.ok) + (1 - r.odds) * after(s, r.bad) - (o.fail.end ? 999 * (1 - r.odds) : 0) : after(s, r.ok);
  };
  return keysOf(s).reduce((b, k) => (score(k) > score(b) ? k : b));
};
const coin = (s) => { const ks = keysOf(s); return ks[Math.floor(rng() * ks.length)]; };
const safeSide = (s) => (s.card.left.safe ? 'left' : 'right');
const goSide = (s) => (s.card.left.go ? 'left' : 'right');
const waitSide = (s) => (goSide(s) === 'left' ? 'right' : 'left');
const preps = (p) => [p.pill, p.heart, p.guard].filter(Boolean).length;
// 修为满了，闭关几年：寿数够就闭久一点
const askSide = (s, meta, long) => {
  const left = REALMS[s.realm].life - s.age;
  const p = prepState(s, meta, HEIRS);
  if (left > (long ? 20 : 12)) return long ? 'm0' : preps(p) >= 2 ? 'right' : 'right';
  if (left > 6) return 'left';
  return 'left';
};
const choreBest = (s, ch) => { let b = 0, bv = -1e9; ch.opts.forEach((o, i) => { const v = after(s, o.fx || {}); if (v > bv) { bv = v; b = i; } }); return b; };
// 每种玩家：mine 这件亲自批不批；pick 选批语；chore 庶务选哪句
const players = {
  乱点: {
    mine: () => rng() < 0.5,
    pick: (s) => coin(s),
    chore: (s, ch) => Math.floor(rng() * ch.opts.length),
  },
  // 常人：要事多半亲自批，庶务挑三成；看不到加减，凭字面猜对六成五
  常人: {
    mine: (s, it) => (it.k === 'story' ? rng() < 0.85 : rng() < 0.3),
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return rng() < 0.7 ? safeSide(s) : coin(s);
      if (c.id === 'ask') return askSide(s, meta, false);
      if (c.act) return rng() < 0.75 ? goSide(s) : waitSide(s);
      const danger = s.v.d < 25 || s.v.p < 12 || s.v.l < 10;
      if (danger && useSense(s)) return steady(s);
      return rng() < 0.65 ? steady(s) : coin(s);
    },
    chore: (s, ch) => (rng() < 0.6 ? choreBest(s, ch) : Math.floor(rng() * ch.opts.length)),
  },
  // 只修炼：什么都交执事，只批闭关
  只修炼: {
    mine: (s, it) => it.k === 'story' && it.card.id === 'ask',
    pick: (s, meta) => (s.card.trial !== undefined ? safeSide(s) : s.card.id === 'ask' ? askSide(s, meta, true) : coin(s)),
    chore: () => 0,
  },
  // 全知：要事全亲自批、挑最好的；庶务只批能占便宜的
  全知: {
    mine: (s, it) => it.k === 'story' || (choreGain(s, it.ch) > 1.5),
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return safeSide(s);
      if (c.id === 'ask') return askSide(s, meta, false);
      if (c.act) return c.act === 'close' && s.x < 60 ? goSide(s) : c.act === 'close' ? waitSide(s) : goSide(s);
      return steady(s);
    },
    chore: (s, ch) => choreBest(s, ch),
  },
};
const choreGain = (s, ch) => { const base = after(s, {}); return Math.max(...ch.opts.map((o) => after(s, o.fx || {}))) - after(s, (ch.opts.find((o) => o.dao === 'jing') || ch.opts[0]).fx || {}) + 0 * base; };

for (const [name, P] of Object.entries(players)) {
  if (process.env.ONLY && name !== process.env.ONLY) continue;
  const years = [];
  const deaths = {};
  const realms = [0, 0, 0, 0];
  const seen = {};
  let ups = 0, falls = 0, lines = 0, reigns = 0, mineN = 0, stewN = 0, seasons = 0, retreatY = 0, retreats = 0, echoes = 0, worlds = 0, stories = 0;
  const daos = {};
  const lAt = {}; let trials = 0, trialPill = 0;
  for (let i = 0; i < N / LINE; i++) {
    lines++;
    const meta = newMeta();
    let s = newReign(undefined, meta);
    for (let g = 0; g < LINE; g++) {
      startYear(s, CARDS, meta, HEIRS, rng);
      while (!s.over && s.turn < 400) {
        if (s.phase === 'desk') {
          for (const it of s.desk) if (it.k === 'story') { seen[it.card.id] = (seen[it.card.id] || 0) + 1; stories++; if (it.card.echo) echoes++; if (it.card.world && it.card.step === 0) worlds++; }
          for (let k = 0; k < s.desk.length && !s.over && s.phase === 'desk'; k++) {
            const it = s.desk[k];
            if (it.done || !(it.k === 'story' || P.mine(s, it))) continue;
            mineN++;
            if (it.k === 'chore') { sealChore(s, k, P.chore(s, it.ch), meta, HEIRS); continue; }
            openStory(s, k);
            choose(s, P.pick(s, meta), rng, meta, HEIRS);
            if (s.over) break;
            if (s.retreatPending) { retreat(s, CARDS, meta, HEIRS, rng); break; }
            backToDesk(s);
          }
          if (s.over || s.phase === 'out') continue;
          stewN += s.desk.filter((it) => !it.done).length;
          seasons++;
          if (s.season === 3) { const b = Math.min(40, Math.floor(s.turn / 5) * 5); (lAt[b] ||= []).push(s.v.l); }
          if (endSeason(s, CARDS, meta, HEIRS, rng)) break;
          nextSeason(s, CARDS, meta, HEIRS, rng);
        } else if (s.phase === 'out') {
          retreats++; retreatY += s.out.years;
          leaveRetreat(s, CARDS, meta, HEIRS, rng);
        } else if (s.phase === 'trial') {
          trials++; if (s.trial?.prep?.pill) trialPill++;
          while (s.trial && !s.over) { choose(s, P.pick(s, meta), rng, meta, HEIRS); if (s.trial) nextTrial(s, CARDS, meta, rng); }
          if (s.over) break;
          startYear(s, CARDS, meta, HEIRS, rng);
        } else throw new Error('卡住了：' + s.phase);
      }
      daos[topDao(s) || 'none'] = (daos[topDao(s) || 'none'] || 0) + 1;
      reigns++;
      years.push(s.turn); (globalThis.PEND ||= []).push(s.v.p);
      deaths[s.over] = (deaths[s.over] || 0) + 1;
      realms[s.realm]++;
      if (s.over === 'up') ups++;
      const cands = candidates(s, meta, HEIRS, OUTER, rng);
      close(s, meta, cands);
      { const rc = relicChoices(meta); if (rc.length) leaveRelic(meta, rc[Math.floor(rng() * rc.length)]); }
      if (meta.fallen) { falls++; break; }
      s = newReign(cands[0], meta, rng);
    }
  }
  const n = years.length;
  years.sort((a, b) => a - b);
  const total = years.reduce((a, b) => a + b, 0);
  const pct = (v) => ((v / n) * 100).toFixed(0) + '%';
  console.log(`\n【${name}】${n} 任掌门，平均在位 ${(total / n).toFixed(1)} 年，中位数 ${years[n >> 1]}，最长 ${years[n - 1]}`);
  console.log(`门派：${lines} 座青崖派里，${falls} 座在十代以内散了`);
  console.log(`节奏：每任看 ${(seasons / reigns).toFixed(0)} 张案头，亲手批 ${(mineN / reigns).toFixed(0)} 件，交执事 ${(stewN / reigns).toFixed(0)} 件；闭关 ${(retreats / reigns).toFixed(1)} 回，占在位年数 ${((retreatY / total) * 100).toFixed(0)}%`);
  console.log(`每任平均：要事 ${(stories / reigns).toFixed(0)} 件，伏笔回响 ${(echoes / reigns).toFixed(1)} 回，江湖大事 ${(worlds / reigns).toFixed(2)} 回`);
  console.log('道：', Object.entries(daos).map(([k, v]) => `${DAO_NAME[k] || '无'} ${pct(v)}`).join('  '));
  console.log('境界：', REALMS.map((r, i) => `${r.name} ${pct(realms[i])}`).join('  '), ` 飞升 ${pct(ups)}`);
  console.log('死法：', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ENDINGS[k]?.title || k} ${pct(v)}`).join('  '));
  if (process.env.ECON) { console.log('灵石（显示值）按在位年数：', Object.entries(lAt).map(([k, a]) => { a.sort((x, y) => x - y); return `${k}年 中${a[a.length >> 1] * 10}/高${a[Math.floor(a.length * 0.9)] * 10}`; }).join('  ')); console.log(`渡劫 ${trials} 回，带丹 ${trialPill}`); }
  if (globalThis.PEND) { const a = globalThis.PEND.sort((x, y) => x - y); console.log(`临终弟子数：低一成 ${a[Math.floor(a.length * 0.1)]}，中 ${a[a.length >> 1]}，高一成 ${a[Math.floor(a.length * 0.9)]}`); globalThis.PEND = null; }
  for (const [k, v] of Object.entries(seen)) SEEN_ALL[k] = (SEEN_ALL[k] || 0) + v;
  const never = CARDS.filter((c) => !seen[c.id] && c.trial === undefined && c.act !== 'trial').map((c) => c.id);
  if (never.length) console.log(`从没出现 ${never.length} 张：`, never.slice(0, 40).join(', '));
}
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(SEEN_ALL));
if (bad) { console.log(`\n内容有 ${bad} 处错误`); process.exit(1); }
