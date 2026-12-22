// 自动玩很多代掌门：平均在位几年、修到什么境界、怎么死的、哪些卡没出现过。
// 用法：node zhangmen/simulate.mjs 2000
import { ARCS, QUESTS, PILLARS, pillarNow, arcInfo, arcOf, questOf, questOdds, lifeLeft, chainNext, zhuanText, handover, roster, isBig, absYear, BOOK_LIFE, COOL, newReign, newMeta, choose, startYear, nextSeason, endSeason, openStory, backToDesk, sealChore, retreat, leaveRetreat, nextTrial, prepState, eatOdds, useSense, outcomes, candidates, close, REALMS, withAfter, topDao, DAO_NAME, relicChoices, leaveRelic, leaveNothing, optKeys, optOf, buyPill, KIND_BASE, KIND_PCT, skyAt, skyOf, SKY_CYCLE, retreatBonus, canWaitSky, waitSky } from './engine.js';
import { CARDS as RAW, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';
import { writeFileSync } from 'node:fs';
const SEEN_ALL = {};
const REP_B = Array(8), REP_ID = {}, REP_ID100 = {}, REP_SID = {}, REP_SID100 = {};

// SKIP=long.json,g2.json：不算这些文件的新卡（对比改前改后用）
const SKIP = (process.env.SKIP || '').split(',').filter(Boolean);
const CARDS = withAfter([...RAW, ...EXTRA.filter((c) => !SKIP.includes(c.src))], AFTER);
const RAW_BY = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const REP_WIN = Number(process.env.REP_WIN || 100); // 重复统计：开山多少年内算“前段”

const N = Number(process.argv[2] || 2000);
const LINE = Number(process.env.LINE || 10); // 每个门派连着传几代（LINE=1 只跑第一代，看新手开局）
let seed = Number(process.env.SEED || 12345);
// 2026-12-17 换成 mulberry32。原来的 seed * 1103515245 超出了 JS 浮点的精度，算出来只有 10466 个数一循环，
// 换种子只是换起点，几处多抽一次随机数就能让结果整体偏几个点（见 design/plan-numbers.md 实施记录五）
const rng = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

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
    for (const k of Object.keys(c[side]?.aff || {})) if (!HEIRS[k] && !(k === 'd1' && questOf(c.id))) { console.log('错误弟子键', c.id, k); bad++; }
    if (c[side]?.end && !ENDINGS[c[side].end]) { console.log('缺结局', c.id, c[side].end); bad++; }
  }
  if (c.trial !== undefined && !(c.left.safe || c.right.safe)) { console.log('劫卡没有稳妥选项', c.id); bad++; }
  for (const side of ['left', 'right']) {
    const o = c[side];
    if (!o) continue;
    if (!o.end && !o.after) noAfter.push(`${c.id}.${side}`);
    const len = (t) => [...(t || '')].length;
    if (o.after && !Array.isArray(o.after) && (len(o.after) < 30 || len(o.after) > 130)) console.log('后续长度', c.id, side, len(o.after));
    if (o.fail) {
      if ((o.fail.odds !== undefined && !(o.fail.odds > 0 && o.fail.odds < 1)) || !o.fail.after) { console.log('成败分支不完整', c.id, side); bad++; }
      for (const [k, v] of Object.entries(o.fail.fx || {})) if (!'lrmxpd'.includes(k) || Math.abs(v) > 25) { console.log('失败数值', c.id, side, k, v); bad++; }
      // 有成败的批语，办砸了记号照样设下。只提醒，不算错（check.mjs 管 after 里新加的）
      if (o.set || o.unset || o.end) console.log('提醒：带记号的批语有成败分支（办砸了记号照样设）', c.id, side);
    }
    // 后续提到可能当掌门的弟子：说话人是他、also 里有他、req.heir 排除了他、req.has 有 c_<id>_dead、req.dis 要他在门里，都算护住了
    for (const [n, id] of [['沈砚', 'shen'], ['阿蘅', 'heng'], ['陆青', 'lu'], ['小满', 'man'], ['谢孤', 'xie'], ['松月', 'song']]) {
      const t = [].concat(o.after || [], o.fail?.after || []).join('');
      if (!t.includes(n)) continue;
      const q = c.req || {};
      const guarded = c.who.startsWith(n) || c.npc === id || (c.also || []).includes(id) || (q.heir && !q.heir.includes(id) && !q.heir.includes('outer')) || (q.notHeir || []).includes(id)
        || (q.has || []).includes(`c_${id}_dead`) || !!q.dis?.[id] || (c.id === 'genius' && id === 'man');
      if (!guarded) console.log('后续提到了可能当掌门的弟子', c.id, side, n);
    }
  }
}
if (noAfter.length) console.log(`还没有后续的批语 ${noAfter.length} 句`);
for (const k of ['old', 'jie', 'mo', 'up', 'san']) if (!ENDINGS[k]) { console.log('缺结局', k); bad++; }

// ---- 玩家 ----
// 估一个局面好不好：弟子是根本，道心低了危险，灵石够用就行，修为越高越好
// 全知看得见道心对修炼、渡劫的实际好处（到 60 都很值），也知道白拿的好心几年后要还账
let smart = false;
const dWorth = (d) => (smart ? (d < 60 ? d * 2 : 120 + (d - 60) * 0.5) : d < 40 ? d * 2 : 80 + (d - 40) * 0.3);
const worth = (v, x) => Math.min(v.l, 80) * 0.25 + Math.min(v.p, 60) * 1.2 + v.m * 0.15 + dWorth(v.d) + x * 0.4 - (v.l < 10 ? 15 : 0);
const kindDebt = (o) => (smart && o?.dao === 'ren' && !Object.values(o.fx || {}).some((v) => v < 0) ? 0.25 * (KIND_BASE + KIND_PCT * 70) : 0);
const after = (s, fx) => { const v = { ...s.v }; for (const k in fx) if (k in v) v[k] += fx[k]; return worth(v, s.x + (fx.x || 0)); };
const keysOf = (s) => optKeys(s.card).filter((k) => optOf(s.card, k));
// 大目标（2026-12-22）：过一场值多少、准备点值多少、余泽值多少。谁都知道要赢，全知看得更重
const aim = (o, r) => (o.win ? (r.bad ? r.odds : 1) * (smart ? 14 : 9) : 0)
  + Object.values(o.prep || {}).reduce((a, v) => a + v, 0) * (smart ? 2 : 1.2)
  + (o.legacy ? o.legacy.v * Math.min(o.legacy.years, 20) * (o.legacy.k === 'p' ? 1.2 : o.legacy.k === 'd' ? 0.5 : 0.3) * 0.6 : 0);
const steady = (s) => {
  const score = (k) => {
    const o = optOf(s.card, k);
    if (o.end) return -999;
    const r = outcomes(s, k);
    return (r.bad ? r.odds * after(s, r.ok) + (1 - r.odds) * after(s, r.bad) - (o.fail.end ? 999 * (1 - r.odds) : 0) : after(s, r.ok)) - kindDebt(o) + aim(o, r);
  };
  return keysOf(s).reduce((b, k) => (score(k) > score(b) ? k : b));
};
const coin = (s) => { const ks = keysOf(s); return ks[Math.floor(rng() * ks.length)]; };
const safeSide = (s) => (s.card.left.safe ? 'left' : 'right');
const goSide = (s) => (s.card.left.go ? 'left' : 'right');
const waitSide = (s) => (goSide(s) === 'left' ? 'right' : 'left');
const preps = (p) => [p.pill, p.heart, p.guard].filter(Boolean).length;
// 修为满了，闭关几年：批语下面写着“会死在里面”，谁也不会去选（乱点除外）
const askYears = (s) => keysOf(s).map((k) => [k, optOf(s.card, k).retreat || 0]).filter(([, n]) => n).sort((a, b) => a[1] - b[1]);
const askWait = (s) => keysOf(s).find((k) => !optOf(s.card, k).retreat) || 'left';
const askN = (s, n) => { const L = askYears(s).filter(([, y]) => y < lifeLeft(s)); return L.length ? (L.filter(([, y]) => y <= n).pop() || L[0])[0] : askWait(s); };
const askSide = (s, meta, long) => {
  const left = lifeLeft(s);
  // 头一回破境（炼气）：一年、三年、七年，四成、四成、两成
  if (s.realm === 0 && !long) { const r = rng(); return askN(s, left <= 10 ? 1 : r < 0.4 ? 1 : r < 0.8 ? 3 : 7); }
  if (left > (long ? 20 : 12)) return askN(s, long ? 15 : 7);
  return askN(s, 3);
};
// 天时（只管飞升劫，见 design/plan-tianshi.md）。闭关三、七、十五年，出关那年渡劫
const skyIn = (s, n) => skyAt(absYear(s) + n, skyOf(s)).id;
const UP_REALM = REALMS.length - 1;
// 全知：把今后能走的路都排一遍（再压几年 × 闭三、七、十五年，出关时还活着），挑天时加闭关加成最大的；早一年出关略好一点
const smartAsk = (s, meta) => {
  if (s.realm === 0) return askN(s, 1);
  if (s.realm !== UP_REALM) return askSide(s, meta, false);
  const left = REALMS[s.realm].life - s.age;
  let best = null, bv = -1e9;
  // 大事到期那年会被叫出关（闭关帖上写着），按实闭的年数算（2026-12-22 补：原先全知不看这句，常被叫出来撞上坏天时）
  const Q = meta.quest?.told ? meta.quest.due : null;
  for (let w = 0; w < SKY_CYCLE; w++) for (const [k, n0] of askYears(s)) {
    const n = Q != null && Q > absYear(s) + w ? Math.min(n0, Q - absYear(s) - w) : n0;
    if (w + n >= left) continue;
    const v = skyAt(absYear(s) + w + n, skyOf(s)).fx + retreatBonus(n) - 0.004 * (w + n);
    if (v > bv) { bv = v; best = w ? askWait(s) : k; }
  }
  return best || askN(s, 3);
};
// 常人：不琢磨几年一转，只看今年的天。三成的时候当回事：雷厚就压一年，天净就赶紧闭三年（其实出关时天净多半过了）
const plainAsk = (s, meta) => {
  if (s.realm === UP_REALM && rng() < 0.3) {
    const now = skyIn(s, 0);
    if (now === 'hou' && REALMS[s.realm].life - s.age > 12) return askWait(s);
    if (now === 'jing') return askN(s, 3);
  }
  return askSide(s, meta, false);
};
const choreBest = (s, ch) => { let b = 0, bv = -1e9; ch.opts.forEach((o, i) => { const v = after(s, o.fx || {}) - kindDebt(o); if (v > bv) { bv = v; b = i; } }); return b; };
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
      if (c.id === 'ask') return plainAsk(s, meta);
      if (c.act) return rng() < 0.75 ? goSide(s) : waitSide(s);
      const danger = s.v.d < 25 || s.v.p < 12 || s.v.l < 10;
      if (danger && useSense(s)) return steady(s);
      return rng() < 0.65 ? steady(s) : coin(s);
    },
    chore: (s, ch) => (rng() < 0.6 ? choreBest(s, ch) : Math.floor(rng() * ch.opts.length)),
  },
  // 只批要事（2026-12-17 盲玩新手的打法）：要事全亲自批、凭字面猜，庶务一件不碰
  只批要事: {
    mine: (s, it) => it.k === 'story',
    pick: (s, meta) => players.常人.pick(s, meta),
    chore: () => 0,
  },
  // 只批要事但听劝：执事提醒过（弟子在掉 / 没人管）以后，庶务每件有一半机会亲手批
  只批要事听劝: {
    mine: (s, it) => it.k === 'story' || ((s.warnP || s.neglectGrace) && rng() < 0.5),
    pick: (s, meta) => players.常人.pick(s, meta),
    chore: (s, ch) => players.常人.chore(s, ch),
  },
  // 只修炼：什么都交执事，只批闭关
  只修炼: {
    mine: (s, it) => it.k === 'story' && it.card.id === 'ask',
    pick: (s, meta) => (s.card.trial !== undefined ? safeSide(s) : s.card.id === 'ask' ? askSide(s, meta, true) : coin(s)),
    chore: () => 0,
  },
  // 只修道心：庶务全交执事，要事亲自批、挑加道心和修为最多的，渡劫全选稳、带丹
  只修道心: {
    mine: (s, it) => it.k === 'story',
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return safeSide(s);
      if (c.id === 'ask') return askSide(s, meta, false);
      if (c.act) return c.act === 'close' ? goSide(s) : waitSide(s);
      const sc = (k) => { const o = optOf(c, k); if (o.end) return -999; const r = outcomes(s, k); const f = r.ok; return (f.d || 0) * 2 + (f.x || 0) - (s.v.p < 20 && f.p < 0 ? 50 : 0); };
      return keysOf(s).reduce((b, k) => (sc(k) > sc(b) ? k : b));
    },
    chore: () => 0,
  },
  // 全知：要事全亲自批、挑最好的；庶务只批能占便宜的
  全知: {
    mine: (s, it) => it.k === 'story' || (choreGain(s, it.ch) > 1.5),
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return safeSide(s);
      if (c.id === 'ask') return smartAsk(s, meta);
      if (c.act) return c.act === 'close' && s.x < 60 ? goSide(s) : c.act === 'close' ? waitSide(s) : goSide(s);
      return steady(s);
    },
    chore: (s, ch) => choreBest(s, ch),
  },
};
// ---- 内置玩法（2026-12-20 从测试员的玩法文件收进来，给数值平衡每轮看）----
// 只在 ONLY 点名时跑（ONLY=大善人 或 ONLY=大善人,铁腕），不点名的默认跑法不变，验收线不受影响
// 渡劫都走稳路、出关没丹就买、有丹就服
const daoPick = (keys, get, dao, re) => {
  const a = keys.filter((k) => get(k).dao === dao);
  if (a.length) return a[Math.floor(rng() * a.length)];
  const b = keys.filter((k) => re.test(get(k).label || ''));
  if (b.length) return b[0];
  return keys[Math.floor(rng() * keys.length)];
};
const SOFT_RE = /留下|收|帮|给|放|救|施|赠|让|饶|善|养|济|助/;
const CALC_RE = /账|算|换|交换|条件|折|价|利|租|钱|买|卖|赊|抵|契|约|议|讲|分成|各|三七|一半|按|收费|抽/;
const HARD_RE = /罚|赶|不许|打|逐|斥|杖|禁|关|收|拒|驱|严|斩|砸|夺|绝|不准|不见|不给/;
const NOVICE = (() => {
  const has = (t, ws) => ws.some((w) => t.includes(w));
  const MONEY = ['收', '卖', '省', '不花', '不借', '不买', '不给', '节', '化缘', '讨', '赚', '典', '当', '减', '削', '加'];
  const KEEP = ['留', '收下', '收留', '收入', '招', '救', '放过', '不赶', '不走', '宽限', '照顾', '接', '请回', '追回', '赎'];
  const NICE = ['礼', '谢', '准', '赏', '请', '亲自', '敬', '大祭', '上香', '道歉', '好好', '厚', '让', '见', '迎'];
  const SAFE = ['不', '稳', '慢', '等', '守', '缓', '再说', '先', '驳回', '算了', '放着', '罢'];
  const score = (s, label) => (s.v.l < 30 && has(label, MONEY) ? 3 : 0) + (s.v.p < 20 && has(label, KEEP) ? 3 : 0) + (s.v.m < 30 && has(label, NICE) ? 2 : 0) + (has(label, SAFE) ? 1 : 0);
  // 只看字面：缺什么就挑字面上像补什么的；看见“可能办砸”六成躲开
  return (s, items) => { let best = 0, bv = -1; items.forEach((it, i) => { const sc = score(s, it.label || '') + (it.fail && rng() < 0.6 ? -4 : 0) - i * 0.01; if (sc > bv) { bv = sc; best = i; } }); return best; };
})();
const sure = { buyPill: () => true, keepPill: () => false };
const special = (s, meta, act) => { const c = s.card; return c.trial !== undefined ? safeSide(s) : c.id === 'ask' ? plainAsk(s, meta) : c.act ? act(s, meta) : null; };
const PERSONAS = {
  // 大善人：只挑仁厚；没有仁厚就挑字面上心软的
  大善人: {
    ...sure,
    mine: (s, it) => it.k === 'story' || rng() < 0.5,
    pick: (s, meta) => special(s, meta, goSide) ?? daoPick(keysOf(s), (k) => optOf(s.card, k), 'ren', SOFT_RE),
    chore: (s, ch) => { const r = ch.opts.findIndex((o) => o.dao === 'ren'); if (r >= 0) return r; const f = ch.opts.findIndex((o) => SOFT_RE.test(o.label || '')); return f >= 0 ? f : Math.floor(rng() * ch.opts.length); },
    relic: (meta, rc) => rc[Math.floor(rng() * rc.length)] || 'none',
    will: (wills) => ['w_pupil', 'w_loan', 'w_p'].map((id) => wills.find((w) => w.id === id)).find(Boolean) || wills[0],
  },
  // 精明算计：只挑精明；没有就挑字面上算账的
  精明算计: {
    ...sure,
    mine: (s, it) => it.k === 'story' || rng() < 0.7,
    pick: (s, meta) => special(s, meta, players.常人.pick) ?? daoPick(keysOf(s), (k) => optOf(s.card, k), 'jing', CALC_RE),
    chore: (s, ch) => daoPick(ch.opts.map((_, i) => i), (i) => ch.opts[i], 'jing', CALC_RE),
    relic: (meta, rc) => rc[Math.floor(rng() * rc.length)] || 'none',
    will: (wills) => wills[Math.floor(rng() * wills.length)],
  },
  // 铁腕：只挑强硬；没有就挑字面上狠的
  铁腕: {
    ...sure,
    mine: (s, it) => it.k === 'story' || rng() < 0.8,
    pick: (s, meta) => special(s, meta, players.常人.pick) ?? daoPick(keysOf(s), (k) => optOf(s.card, k), 'ying', HARD_RE),
    chore: (s, ch) => daoPick(ch.opts.map((_, i) => i), (i) => ch.opts[i], 'ying', HARD_RE),
    relic: (meta, rc) => (rc.includes('mengui') ? 'mengui' : rc[0] || 'none'),
    will: (wills) => { const WP = ['w_m', 'w_l', 'w_pupil', 'w_book', 'w_p', 'w_loan']; return [...wills].sort((a, b) => WP.indexOf(a.id) - WP.indexOf(b.id))[0]; },
  },
  // 避世清修：只挑避世，闭长关；庶务多半交执事
  避世清修: {
    ...sure,
    mine: (s, it) => (it.k === 'story' ? it.card.id === 'ask' || it.card.trial !== undefined || rng() < 0.6 : rng() < 0.2),
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return safeSide(s);
      if (c.id === 'ask') return askSide(s, meta, true);
      if (c.act) return goSide(s);
      const ks = keysOf(s);
      return ks.find((k) => optOf(c, k).dao === 'yin' && !optOf(c, k).end) || ks.find((k) => !optOf(c, k).end) || ks[0];
    },
    chore: (s, ch) => Math.max(0, ch.opts.findIndex((o) => o.dao === 'yin')),
    relic: (meta, rc) => (rc.includes('shouzha') ? 'shouzha' : rc[0] || 'none'),
    will: (wills) => wills.find((w) => /修|炼|关|道|悟/.test(JSON.stringify(w))) || wills[0],
  },
  // 甩手掌柜：庶务全交执事；要事（模拟里要事总得批）一律选第一句，渡劫走稳路
  甩手掌柜: {
    ...sure,
    mine: () => false,
    pick: (s, meta) => special(s, meta, () => keysOf(s)[0]) ?? keysOf(s)[0],
    chore: () => 0,
    relic: (meta, rc) => rc[0] || 'none',
    will: (wills) => wills[0],
  },
  // 新手照字面：不看数值，缺什么就挑字面上像补什么的；渡劫八成走稳路
  新手照字面: {
    ...sure,
    mine: (s, it) => it.k === 'story' || s.turn < 1 || rng() < 0.85,
    pick: (s, meta) => {
      const c = s.card;
      if (c.trial !== undefined) return rng() < 0.8 ? safeSide(s) : coin(s);
      if (c.id === 'ask') return plainAsk(s, meta);
      if (c.act) return rng() < 0.75 ? goSide(s) : waitSide(s);
      const ks = keysOf(s);
      return ks[NOVICE(s, ks.map((k) => optOf(c, k)))];
    },
    chore: (s, ch) => NOVICE(s, ch.opts),
    relic: (meta, rc) => rc[0] || 'none',
    will: (wills) => wills[0],
  },
};
for (const [k, v] of Object.entries(PERSONAS)) players[k] = { ...v, extra: true };
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
// PERSONA=文件：外加一种玩家（测试员写的玩法）。文件 export default (H) => ({ name, mine, pick, chore, buyPill?, keepPill?, relic?, will? })，H 是下面这些现成的帮手
// （2026-12-20 作者：多派人模拟不同玩家，画四项数值逐年怎么变）
if (process.env.PERSONA) {
  const { pathToFileURL } = await import('node:url');
  const { resolve } = await import('node:path');
  const mod = await import(pathToFileURL(resolve(process.env.PERSONA)).href);
  const H = { rng, coin, steady, safeSide, goSide, waitSide, askSide, plainAsk, smartAsk, choreBest, outcomes, optOf, keysOf, useSense, after, worth, players, REALMS };
  const def = mod.default(H);
  players[def.name] = def;
}
const choreGain = (s, ch) => { const base = after(s, {}); return Math.max(...ch.opts.map((o) => after(s, o.fx || {}))) - after(s, (ch.opts.find((o) => o.dao === 'jing') || ch.opts[0]).fx || {}) + 0 * base; };

const pctOf = (a, b) => (b ? Math.round((100 * (a || 0)) / b) + '%' : '-');
for (const [name, P] of Object.entries(players)) {
  if (ONLY ? !ONLY.includes(name) : P.extra) continue;
  smart = name === '全知';
  const years = [];
  const deaths = {};
  const realms = [0, 0, 0, 0];
  const seen = {};
  let ups = 0, falls = 0, fall2 = 0, upGen1 = 0, gen1 = 0, lines = 0, reigns = 0, mineN = 0, stewN = 0, seasons = 0, retreatY = 0, retreats = 0, echoes = 0, worlds = 0, stories = 0;
  const daos = {};
  const fellAt = []; // 散了的门派，开山后第几年散的（simpar 算“40 年还在”）
  const fallGen = [], upGen = Array(LINE).fill(0), reignGen = Array(LINE).fill(0); let lineUp = 0, lineUpFlag = false;
  const lAt = {}; let trials = 0, trialPill = 0;
  // 本轮新加的统计
  const T = { backs: 0, years: 0, bookOld: 0, coolHit: 0, normal: 0, ov: 0, ovN: 0, ovOld: 0, candLow: 0, candN: 0, outMiss: 0, tieBad: 0, origin: 0, firstBig: [], gaps: 0, gapN: 0, worldFirst: [], willDone: 0, willFail: 0, willN: 0, sense10: [], x1: [], gen2world: 0, gen2: 0, chain: 0, big15: 0, urg15: 0, by15: {}, line15: 0, later: 0, zhuanLen: [], xianbi: 0, deskN: 0,
    rise1: [], q: {}, qg: {}, qodds: {}, qval: {}, arc: {}, arcEnds: {}, own20: [], bye: 0, foe: 0, clicks: 0, cYears: 0, die1: 0 };
  // 大目标、弟子主线的统计：批之前记三场的把握，批之后记结果
  const note = (s) => { const Q = s.card && questOf(s.card.id); if (Q?.step === 'round') { const o = (T.qodds[Q.k] ||= []); o.push(questOdds(s, Q.k)); const v = ((T.qval[Q.k] ||= {})[Q.k === 'me' ? 10 * Math.floor((s.turn || 0) / 10) : Math.min(5, s.gen)] ||= []); v.push(Math.round(pillarNow(s, Q.k))); } };
  const tally = (s) => {
    const h = s.last?.heart;
    if (!h) return;
    if (h.arc && h.end) T.arcEnds[`${h.arc}:${h.end}`] = (T.arcEnds[`${h.arc}:${h.end}`] || 0) + 1;
    if (h.quest && h.last) { T.q[h.r] = (T.q[h.r] || 0) + 1; const q = (T.qg[h.quest] ||= { win: 0, mid: 0, lose: 0 }); q[h.r]++; }
  };
  const normal = (c) => !c.once && !c.act && c.trial === undefined && c.world === undefined && !c.first && !c.newyear && c.id !== 'ask';
  // FLOW=1：每年灵石、弟子、名声、道心从哪来到哪去（第一代、后面几代分开）；FLOWACC
  const FL = [{ y: 0 }, { y: 0 }], fkind = (c) => c.ny || c.id?.startsWith?.('ny_') ? '开年' : c.trial !== undefined ? '渡劫' : arcOf(c.id) ? '主线' : questOf(c.id) ? (questOf(c.id).step === 'round' ? '大目标三场' : questOf(c.id).step === 'end' ? '大目标结果' : '大目标准备') : '要事';
  const acc = (s, src, f) => { if (!process.env.FLOW) return f(); const F = FL[s.gen > 1 ? 1 : 0], o = (F[typeof src === 'string' ? src : fkind(src)] ||= { l: 0, p: 0, m: 0, d: 0 }), b = { ...s.v }, r = f(); for (const k of 'lpmd') o[k] += s.v[k] - b[k]; return r; };
  for (let i = 0; i < N / LINE; i++) {
    lines++;
    const meta = newMeta();
    let s = newReign(undefined, meta);
    const genSeen = []; const LS = {}, LC = {}, LSK = {}; // 重复统计（REP=1）：这一脉见过的要事、庶务（庶务按写法分）
    lineUpFlag = false;
    const lineStart = absYear(s);
    const yser = []; // YEARLY：这一脉每年开春的 [第几年, 灵石, 弟子, 名声, 道心, 第几代(0起), 境界]
    for (let g = 0; g < LINE; g++) {
      startYear(s, CARDS, meta, HEIRS, rng);
      const shownAt = {};
      const mineSeen = new Set();
      let lastBigY = 0, firstBig = null, worldY = null;
      const deskSeen = new Set();
      let yLast = -1;
      while (!s.over && s.turn < 400) {
        if (process.env.YEARLY && s.turn !== yLast) { yLast = s.turn; yser.push([absYear(s) - lineStart, s.v.l, s.v.p, s.v.m, s.v.d, g, s.realm]); } // 每年头一回看到就记，闭关的年份也记
        if (s.phase === 'desk' && !deskSeen.has(s.desk)) {
          deskSeen.add(s.desk);
          T.deskN++; if (s.xianbi) T.xianbi++;
          const y = s.turn + 1;
          if (y === 10 && s.season === 0 && name === '常人' && g === 0) T.sense10.push(s.sense);
          if (y === 2 && s.season === 0 && g === 0) T.x1.push(s.x);
          for (const ch of s.desk.filter((it) => it.k === 'chore').map((it) => it.ch)) if (ch.backOf) { T.backs++; if (firstBig == null) firstBig = y; if (y - lastBigY > 6) T.gaps++; T.gapN++; lastBigY = y; }
          if (process.env.REP) for (const it of s.desk) {
            const b = Math.min(REP_B.length - 1, Math.floor((absYear(s) - lineStart) / 20)), R = (REP_B[b] ||= [0, 0, 0, 0]);
            if (it.k === 'story') {
              if (it.card.act || it.card.trial !== undefined) continue;
              R[0]++;
              // 同一句话又上了案头（写了 again、隔代重提换了说法的不算），一张卡在一个回合里只记一次
              const sk = it.card.id + '#' + String(it.card.text || '').slice(0, 40), a = absYear(s); // 按读到的那句话算：换成 again / re 的不算重复
              if (LS[it.card.id]) R[1]++;
              if (LSK[sk] != null && LSK[sk] < a) { REP_SID[it.card.id] = (REP_SID[it.card.id] || 0) + 1; if (a - lineStart < REP_WIN) REP_SID100[it.card.id] = (REP_SID100[it.card.id] || 0) + 1; }
              if (LSK[sk] == null || LSK[sk] < a) LSK[sk] = a + 1e-9;
              LS[it.card.id] = 1;
            }
            // 庶务按写法和读到的话算（词库拼出的不同说法分开算）
            else if (it.k === 'chore') { const key = it.ch.id + '#' + (it.ch.ver || 0) + '#' + String(it.ch.text || '').replace(/[^\u4e00-\u9fff]/g, '').slice(0, 12) + String(it.ch.heart || '').slice(0, 12), a = absYear(s); R[2]++; if (LC[key]) { R[3]++; if (a - LC[key] < 30) R[4] = (R[4] || 0) + 1; REP_ID[it.ch.id] = (REP_ID[it.ch.id] || 0) + 1; if (a - lineStart < REP_WIN) REP_ID100[it.ch.id] = (REP_ID100[it.ch.id] || 0) + 1; } LC[key] = a + 1e-9; }
          }
          // TL=n：打印前 n 座门派前三代每季案头（要事 id、讲前任的庶务），看节奏（2026-12-18）
          if (process.env.TL && i < Number(process.env.TL) && g <= 2) console.log(`#TL 代${g + 1} 年${y} 季${s.season} ` + s.desk.map((it) => (it.k === 'story' ? `[${it.ny ? '开年:' : ''}${it.card.id} ${it.card.brief || ''}]` : it.ch.id.startsWith('g2c_') || /前任|老掌门/.test(`${it.ch.text}${it.ch.scene || ''}`) ? `(前任庶务:${it.ch.id})` : '')).filter(Boolean).join(' '));
          for (const it of s.desk) if (it.k === 'story') {
            const c = it.card;
            if (c.origin && c.origin.kind !== 'echo') T.origin++;
            if (isBig(c) && !c.first && c.id !== 'ask') { if (g === 0 && y <= 15) { T.big15++; if (c.urgent) T.urg15++; (T.by15[i * 100 + y] = (T.by15[i * 100 + y] || 0) + 1); } if (firstBig == null) firstBig = y; if (y - lastBigY > 6) T.gaps++; T.gapN++; lastBigY = y; }
            if (c.world !== undefined && worldY == null) worldY = y;
            if (normal(c)) {
              T.normal++;
              const a = absYear(s);
              if (shownAt[c.id] != null && a - shownAt[c.id] < (c.cool ?? COOL)) T.coolHit++;
              shownAt[c.id] = a;
              if (!mineSeen.has(c.id)) { mineSeen.add(c.id); if (g === 1) { T.ovN++; if (genSeen[0]?.has(c.id)) { T.ov++; if (c.old) T.ovOld++; } } }
            }
          }
        }
        if (s.phase === 'desk') {
          T.clicks += s.desk.reduce((a, it) => a + (it.k === 'story' ? (it.done ? 0 : 3 + (it.card.pages?.length || 0)) : 0), 0) + 2;
          for (const it of s.desk) if (it.k === 'story') { seen[it.card.id] = (seen[it.card.id] || 0) + 1; stories++; if (it.card.echo) echoes++; if (it.card.world && it.card.step === 0) worlds++; }
          for (let k = 0; k < s.desk.length && !s.over && s.phase === 'desk'; k++) {
            const it = s.desk[k];
            if (it.done || !(it.k === 'story' || P.mine(s, it))) continue;
            mineN++;
            if (it.k === 'chore') { T.clicks += 3; acc(s, '亲批庶务', () => sealChore(s, k, P.chore(s, it.ch), meta, HEIRS)); continue; }
            openStory(s, k);
            note(s, meta);
            acc(s, s.card, () => choose(s, P.pick(s, meta), rng, meta, HEIRS));
            tally(s);
            // 连场：看完后果接着出下一张，当场批
            while (!s.over && chainNext(s, CARDS, meta)) { T.chain++; T.clicks += 2; seen[s.card.id] = (seen[s.card.id] || 0) + 1; note(s, meta); acc(s, s.card, () => choose(s, P.pick(s, meta), rng, meta, HEIRS)); tally(s); }
            if (s.over) break;
            if (s.retreatPending) { const t0 = s.turn; acc(s, '闭关里', () => retreat(s, CARDS, meta, HEIRS, rng)); FL[s.gen > 1 ? 1 : 0].y += s.turn - t0; break; }
            backToDesk(s);
          }
          if (s.over || s.phase === 'out') continue;
          stewN += s.desk.filter((it) => !it.done).length;
          seasons++;
          if (s.season === 3) { const b = Math.min(40, Math.floor(s.turn / 5) * 5); (lAt[b] ||= []).push(s.v.l); for (const e of meta.book || []) if (absYear(s) - e.y > BOOK_LIFE) T.bookOld++; }
          const pb = s.v.p, lb = s.v.l;
          FL[s.gen > 1 ? 1 : 0].y += 0.25;
          const ov = acc(s, s.season === 3 ? '冬末（含年底走人）' : '季末（执事、月例）', () => endSeason(s, CARDS, meta, HEIRS, rng));
          if (process.env.FLOW && s.small?.done) { const F = FL[s.gen > 1 ? 1 : 0], o = (F['其中小事'] ||= { l: 0, p: 0, m: 0, d: 0 }); for (const k of 'lpmd') o[k] += s.small.done.moved?.[k] || 0; }
          if (process.env.TL && i < Number(process.env.TL) && g <= 2 && s.log?.warn && pb !== -1) console.log(`#WARN 代${g + 1} ${s.log.why?.p || ''} || ${s.log.warn}`);
          if (process.env.PTRACE && g === 0 && i < 2) console.log(`#P 年${s.turn} 季${s.season} 人${pb}→${s.v.p} 石${lb}→${s.v.l} 名${s.v.m} 心${s.v.d} ${JSON.stringify(s.log?.why || {})} ${(s.log?.notes || []).join('|').slice(0, 120)}`);
          if (s.season === 3) T.laterY = (T.laterY || 0) + (s.log?.later || []).length;
          if (ov) break;
          nextSeason(s, CARDS, meta, HEIRS, rng);
        } else if (s.phase === 'out') {
          // 出关撞上雷厚：常人看得见字，三成会压着修为再等一年（2026-12-17 加的退路）
          // 全知会算：出关那年不是天净、寿数够等到下一回天净，就一年一年压着等（2026-12-18 补：原先全知不会用这个退路）
          if (name === '全知' && canWaitSky(s, meta) && s.out.sky !== 'jing') {
            let k = 1; while (k <= SKY_CYCLE && skyIn(s, k) !== 'jing') k++;
            if (REALMS[s.realm].life - s.age > k + 3) { T.wait = (T.wait || 0) + 1; waitSky(s, CARDS, meta, HEIRS, rng); continue; }
          }
          if (name === '常人' && canWaitSky(s, meta) && s.out.sky === 'hou' && REALMS[s.realm].life - s.age > 2 && rng() < 0.3) { T.wait = (T.wait || 0) + 1; waitSky(s, CARDS, meta, HEIRS, rng); continue; }
          T.later += (s.out.later || []).length;
          retreats++; retreatY += s.out.years;
          // 出关要渡劫、身上没丹：全知、只修道心一定先开一炉，常人七成
          if (!process.env.NOBUY && s.out.trial && !s.pills && (P.buyPill ? P.buyPill(s, meta) : (name === '全知' || name === '只修道心' || (name === '常人' && rng() < 0.7)))) buyPill(s, meta);
          // 服不服丹（2026-12-20 出关页可选）：不是飞升劫、不服也有八成把握时，全知留着给后面的劫，常人四成留着
          if (s.out.trial && s.pills && s.realm < REALMS.length - 1 && (P.keepPill ? P.keepPill(s, meta, eatOdds(s, meta, HEIRS, false, s.out.bonus, CARDS)) : (name === '全知' || name === '常人') && eatOdds(s, meta, HEIRS, false, s.out.bonus, CARDS) >= 0.8 && (name === '全知' || rng() < 0.4))) s.out.keepPill = true;
          leaveRetreat(s, CARDS, meta, HEIRS, rng);
        } else if (s.phase === 'trial') {
          trials++; if (s.trial?.prep?.pill) trialPill++;
          const skyK = s.realm === UP_REALM ? skyIn(s, 0) : null; if (skyK) (T.sky ||= {})[skyK] = (T.sky[skyK] || 0) + 1;
          if (process.env.TRACE) { (T.tr ||= []).push([s.v.d, s.v.p, s.trial.prep.heart ? 1 : 0, s.trial.prep.guard ? 1 : 0, s.realm, s.age, Math.max(-9, ...roster(s, meta, HEIRS).map((d) => d.tie)), roster(s, meta, HEIRS).length]); }
          const r0 = s.realm;
          while (s.trial && !s.over) { choose(s, P.pick(s, meta), rng, meta, HEIRS); if (s.trial) nextTrial(s, CARDS, meta, rng); }
          if (process.env.TRACE) { const R = (T.rr ||= [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]); R[r0][0]++; if (s.realm > r0 || s.over === 'up') R[r0][1]++; if (s.over === 'jie') R[r0][2]++; }
          if (skyK && s.over === 'up') (T.skyUp ||= {})[skyK] = (T.skyUp[skyK] || 0) + 1;
          if (g === 0 && r0 === 0 && s.realm === 1) T.rise1.push(s.turn + 1);
          if (s.over) break;
          startYear(s, CARDS, meta, HEIRS, rng);
        } else throw new Error('卡住了：' + s.phase);
      }
      daos[topDao(s) || 'none'] = (daos[topDao(s) || 'none'] || 0) + 1;
      reigns++; T.kind = (T.kind || 0) + (s.kindN || 0);
      years.push(s.turn); (globalThis.PEND ||= []).push(s.v.p);
      deaths[s.over] = (deaths[s.over] || 0) + 1;
      realms[s.realm]++;
      if (s.over === 'up') { ups++; upGen[g]++; lineUpFlag = true; }
      reignGen[g]++;
      if (g === 0) { gen1++; if (s.over === 'up') upGen1++; }
      genSeen[g] = mineSeen;
      T.cYears += s.turn;
      for (const [id, a] of Object.entries(ARCS)) { if (s.usedReign[a.bye]) T.bye++; if (s.usedReign[a.foe]) T.foe++; }
      if (s.turn >= 20) { const own = Object.keys(ARCS).filter((id) => arcInfo(s, meta, id)?.own); T.own20.push(own.filter((id) => meta.arc[id]?.end || meta.dis[id]?.gone).length); }
      T.years += s.turn;
      if (g === 0) { if (firstBig != null) T.firstBig.push(firstBig); T.worldFirst.push(worldY ?? 999); }
      if (g === 1) { T.gen2++; if (worldY != null) T.gen2world++; }
      for (const gl of s.goals || []) if (gl.will) { T.willN++; if (gl.done) T.willDone++; if (gl.failed) T.willFail++; const W = ((T.willBy ||= {})[gl.id] ||= [0, 0, 0]); W[0]++; if (gl.done) W[1]++; if (gl.failed) W[2]++; }
      const ros = s.over === 'san' ? [] : roster(s, meta, HEIRS);
      const cands = candidates(s, meta, HEIRS, OUTER, rng);
      // 名册上的关系 = 继位页的关系
      for (const d of ros) { const c = cands.find((x) => x.id === d.id); if (c && c.aff !== d.tie) T.tieBad++; }
      if (s.over !== 'san') {
        T.candN++;
        if (cands.length < 2) T.candLow++;
        for (const id of Object.keys(HEIRS)) if (meta.dis[id] && id !== s.heir.id && !meta.served.includes(id) && !cands.some((c) => c.id === id) && !cands.out.some((o) => o.id === id)) T.outMiss++;
      }
      if (process.env.DUMPEND) (globalThis.ENDS ||= []).push({ g, p: s.v.p, l: s.v.l, m: s.v.m, d: s.v.d, realm: s.realm, over: s.over, turn: s.turn, age: s.age });
      close(s, meta, cands, rng);
      T.zhuanLen.push([...zhuanText(meta.zhuan[meta.zhuan.length - 1])].length);
      if (process.env.TL && i < Number(process.env.TL) && g <= 1) { console.log('#CHRON ' + (meta.chron || []).filter((e) => e.g === s.gen).slice(0, 4).map((e) => e.t).join(' / ')); console.log('#ZHUAN ' + zhuanText(meta.zhuan[meta.zhuan.length - 1])); }
      // 传家之物（2026-12-18 加代价、“什么也不留”能追回人）：乱点四选一；常人随机，走人多时一半不留；全知按局面
      { const rc = meta.fallen ? [] : relicChoices(meta);
        if (rc.length) {
          const lost = meta.lost || 0, sp = meta.sect?.p || 0, rich = (meta.sect?.l || 0) >= Math.max(1, sp) * 2;
          let pick;
          if (P.relic) pick = P.relic(meta, rc, { lost, sp, rich });
          else if (name === '乱点') pick = [...rc, 'none'][Math.floor(rng() * (rc.length + 1))];
          else if (name === '全知') pick = lost >= 12 || sp < 15 ? 'none' : rc.includes('shouzha') ? 'shouzha' : rc.includes('mengui') && rich ? 'mengui' : rc.includes('jian') ? 'jian' : 'none';
          else pick = lost >= 8 && rng() < 0.5 ? 'none' : rc[Math.floor(rng() * rc.length)];
          const RS = (T.relic ||= { n: 0, back: 0 });
          RS.n++; RS[pick] = (RS[pick] || 0) + 1;
          if (pick === 'none') RS.back += leaveNothing(meta); else leaveRelic(meta, pick);
        } }
      if (meta.fallen && g === 0) (T.fall1 ||= []).push(s.turn);
      if (meta.fallen) { falls++; if (g < 2) fall2++; fallGen.push(g + 1); fellAt.push(absYear(s) - lineStart); break; }
      if (g === LINE - 1) fallGen.push(LINE + 1);
      const wills = meta.pending.wills || [];
      // 全知挑最守得住的遗命（交接页写明了得失）；常人、乱点随手挑
      const WPREF = ['w_p', 'w_loan', 'w_l', 'w_book', 'w_m', 'w_pupil'];
      const wPick = P.will && wills.length ? P.will(wills, meta) : name === '全知' ? [...wills].sort((a, b) => WPREF.indexOf(a.id) - WPREF.indexOf(b.id))[0] : wills[Math.floor(rng() * wills.length)];
      const heir = handover(meta, 0, wills.length && !process.env.NOWILL ? wPick.id : null);
      s = newReign(heir, meta, rng);
    }
    if (lineUpFlag) lineUp++;
    if (process.env.YEARLY) ((globalThis.YR ||= {})[name] ||= []).push({ ser: yser, end: absYear(s) - lineStart, fallen: !!meta.fallen, ups: lineUpFlag ? 1 : 0 });
  }
  const n = years.length;
  years.sort((a, b) => a - b);
  const total = years.reduce((a, b) => a + b, 0);
  const pct = (v) => ((v / n) * 100).toFixed(0) + '%';
  console.log(`\n【${name}】${n} 任掌门，平均在位 ${(total / n).toFixed(1)} 年，中位数 ${years[n >> 1]}，最长 ${years[n - 1]}`);
  console.log(`门派：${lines} 座青崖派里，${falls} 座在十代以内散了，其中两代内散 ${fall2} 座；首代飞升 ${upGen1}/${gen1}`);
  { const f = (T.fall1 || []).sort((a, b) => a - b); console.log(`第一代就散：${f.length}/${gen1}（${(100 * f.length / Math.max(1, gen1)).toFixed(1)}%）${f.length ? `，散在第几年 中位${f[f.length >> 1]} 最早${f[0]}` : ''}`); }
  {
    const fg = fallGen.slice().sort((a, b) => a - b);
    const by = (k) => fallGen.filter((x) => x <= k).length;
    console.log(`散门代数：中位第 ${fg[fg.length >> 1] > LINE ? LINE + '代后仍在' : fg[fg.length >> 1]} 代；两代内散 ${by(2)}/${lines}，四代内 ${by(4)}/${lines}，六代内 ${by(6)}/${lines}`);
    console.log(`飞升按代（飞升/在位人数）：`, upGen.map((u, i) => `${i + 1}代 ${u}/${reignGen[i]}`).join('  '), `；有人飞升的门派 ${lineUp}/${lines}`);
    // deaths 按 s.over 计（不认识的值也照记），deathT 是结局名，给 simpar 显示用
    const deathT = Object.fromEntries(Object.keys(deaths).map((k) => [k, ENDINGS[k]?.title || (k === 'undefined' ? '未完' : k)]));
    console.log(`#SUM ${JSON.stringify({ name, reigns, ups, upGen1, lines, lineUp, fallGen, fellAt, deaths, deathT, sky: T.sky || {}, skyUp: T.skyUp || {} })}`);
  }
  if (process.env.FLOW) for (const [i, F] of FL.entries()) console.log(`#FLOW ${name} ${i ? '后几代' : '第一代'}（每年） ` + Object.entries(F).filter(([k]) => k !== 'y').map(([k, o]) => `${k} 石${(o.l / F.y).toFixed(1)} 人${(o.p / F.y).toFixed(2)} 名${(o.m / F.y).toFixed(2)} 心${(o.d / F.y).toFixed(2)}`).join('｜'));
  console.log(`节奏：每任看 ${(seasons / reigns).toFixed(0)} 张案头，亲手批 ${(mineN / reigns).toFixed(0)} 件，交执事 ${(stewN / reigns).toFixed(0)} 件；闭关 ${(retreats / reigns).toFixed(1)} 回，占在位年数 ${((retreatY / total) * 100).toFixed(0)}%`);
  console.log(`每任平均：要事 ${(stories / reigns).toFixed(0)} 件，伏笔回响 ${(echoes / reigns).toFixed(1)} 回，江湖大事 ${(worlds / reigns).toFixed(2)} 回`);
  console.log('道：', Object.entries(daos).map(([k, v]) => `${DAO_NAME[k] || '无'} ${pct(v)}`).join('  '));
  console.log('境界：', REALMS.map((r, i) => `${r.name} ${pct(realms[i])}`).join('  '), ` 飞升 ${pct(ups)}`);
  console.log('死法：', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ENDINGS[k]?.title || k} ${pct(v)}`).join('  '));
  if (process.env.ECON) { console.log('灵石（显示值）按在位年数：', Object.entries(lAt).map(([k, a]) => { a.sort((x, y) => x - y); return `${k}年 中${a[a.length >> 1] * 10}/高${a[Math.floor(a.length * 0.9)] * 10}`; }).join('  ')); console.log(`渡劫 ${trials} 回，带丹 ${trialPill}；白拿的仁厚批语每任 ${((T.kind || 0) / reigns).toFixed(1)} 回`); }
  if (globalThis.PEND) { const a = globalThis.PEND.sort((x, y) => x - y); console.log(`临终弟子数：低一成 ${a[Math.floor(a.length * 0.1)]}，中 ${a[a.length >> 1]}，高一成 ${a[Math.floor(a.length * 0.9)]}`); globalThis.PEND = null; }
  {
    const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : '-'; };
    const pc = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '-');
    { const v = Object.values(T.by15); const lines15 = T.firstBig.length || 1; console.log(`第一代前15年：大事每座门派 ${(T.big15 / lines15).toFixed(1)} 件（其中急事 ${(T.urg15 / lines15).toFixed(1)}），有大事的年份里一年最多 ${Math.max(0, ...v)} 件，一年3件以上的年份占 ${pc(v.filter((x) => x >= 3).length, v.length)}`); }
    console.log(`连场接出 ${T.chain} 张；回响到期（闭关里）${T.later} 段，年末 ${T.laterY || 0} 段；闲笔出现在 ${pc(T.xianbi, T.deskN)} 的案头；列传中位 ${med(T.zhuanLen)} 字，最长 ${Math.max(0, ...T.zhuanLen)} 字`);
    console.log(`人情账：回头帖 ${T.backs} 张，平均每 ${T.backs ? (T.years / T.backs).toFixed(1) : '∞'} 年一张；超过 ${BOOK_LIFE} 年还挂着的 ${T.bookOld} 笔；带缘起标签（选过哪句/记号）的要事 ${T.origin} 张`);
    console.log(`去重复：普通要事 ${T.normal} 张，${COOL} 年内重出 ${T.coolHit} 次；第二代与第一代重合 ${pc(T.ov, T.ovN)}，重合的带“旧事重提” ${pc(T.ovOld, T.ov)}`);
    console.log(`传位：候选不到 2 人 ${T.candLow}/${T.candN}；内门没进名单又没写原因 ${T.outMiss}；名册和继位页关系对不上 ${T.tieBad}；遗命 ${T.willN} 条，做到 ${T.willDone}、没守住 ${T.willFail}`);
    console.log(`节奏（第一代）：第一件大事中位第 ${med(T.firstBig)} 年；第一件江湖大事中位第 ${med(T.worldFirst)} 年，10 年前遇上 ${pc(T.worldFirst.filter((y) => y <= 10).length, T.worldFirst.length)}；大事间隔 >6 年 ${pc(T.gaps, T.gapN)}；第二代遇上江湖大事 ${pc(T.gen2world, T.gen2)}${T.sense10.length ? `；第 10 年神识中位 ${med(T.sense10)}` : ''}；第 2 年开春修为中位 ${med(T.x1).toFixed ? med(T.x1).toFixed(1) : med(T.x1)}`);
  }
  {
    const med = (a, q = 0.5) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) * q)] : '-'; };
    const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '-');
    const qn = Object.values(T.q).reduce((a, b) => a + b, 0);
    console.log(`第一代头回破境：${T.rise1.length}/${gen1} 座，中位第 ${med(T.rise1)} 年（早四分之一 ${med(T.rise1, 0.25)}，晚四分之一 ${med(T.rise1, 0.75)}）；每年点击约 ${(T.clicks / Math.max(1, T.cYears)).toFixed(0)} 次`);
    // PIL=1：三场那天各样家底的分布（按第几代），校准 quests.js 的 PILLARS 用
    if (process.env.PIL) for (const [k, G] of Object.entries(T.qval)) console.log(`#PIL ${name} ${PILLARS[k].name} ${Object.entries(G).map(([g, a]) => { const b = [...a].sort((x, y) => x - y), q = (p) => b[Math.floor((b.length - 1) * p)]; return `${g}${k === 'me' ? '年起' : '代'}(${b.length}):${q(.2)}/${q(.5)}/${q(.8)}`; }).join('  ')}`);
    console.log(`大目标：每任 ${(qn / reigns).toFixed(2)} 件，赢 ${pctOf(T.q.win, qn)} 险胜 ${pctOf(T.q.mid, qn)} 输 ${pctOf(T.q.lose, qn)}；把握平均 ${Object.entries(T.qodds).map(([k, a]) => `${PILLARS[k].name}${avg(a)}`).join(' ')}；各件（赢/险胜/输） ${Object.entries(T.qg).map(([k, q]) => `${QUESTS[k].short} ${q.win}/${q.mid}/${q.lose}`).join('  ')}`);
    console.log(`弟子主线：在位满二十年的，三人里走到结局或离开 平均 ${avg(T.own20)}（至少两个的 ${pctOf(T.own20.filter((x) => x >= 2).length, T.own20.length)}）；辞行 ${(T.bye / reigns).toFixed(2)}/任，反目回来 ${(T.foe / reigns).toFixed(2)}/任；结局 ${Object.entries(T.arcEnds).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, v]) => `${k} ${v}`).join('，')}`);
  }
  if (T.relic) { const R = T.relic, pc = (k) => `${(((R[k] || 0) / R.n) * 100).toFixed(0)}%`; console.log(`传家之物 ${R.n} 回：佩剑 ${pc('jian')}  手札 ${pc('shouzha')}  门规 ${pc('mengui')}  不留 ${pc('none')}，不留每回追回 ${((R.back) / Math.max(1, R.none || 0)).toFixed(1)} 人`); }
  if (T.willBy) console.log('遗命 条/做到/没守住：', Object.entries(T.willBy).map(([k, v]) => `${k} ${v.join('/')}`).join('  '));
  if (T.rr) console.log('各境界渡劫 次/过/死：', T.rr.map((r) => r.join('/')).join('  '));
  if (T.tr) { const m = (i) => { const b = T.tr.map((r) => r[i]).sort((x, y) => x - y); return `${b[b.length >> 2]}/${b[b.length >> 1]}/${b[(b.length * 3) >> 2]}`; }; const avg = (i) => (T.tr.reduce((a, r) => a + r[i], 0) / T.tr.length).toFixed(2); console.log(`渡劫时 道心 ${m(0)} 弟子 ${m(1)} 心备 ${avg(2)} 护法 ${avg(3)} 境界 ${avg(4)} 年龄 ${m(5)} 最亲弟子 ${m(6)} 名册人数 ${m(7)}`); }
  for (const [k, v] of Object.entries(seen)) SEEN_ALL[k] = (SEEN_ALL[k] || 0) + v;
  const never = CARDS.filter((c) => !seen[c.id] && c.trial === undefined && c.act !== 'trial').map((c) => c.id);
  if (never.length) console.log(`从没出现 ${never.length} 张：`, never.slice(0, 40).join(', '));
}
if (process.env.DUMPEND) writeFileSync(process.env.DUMPEND, JSON.stringify(globalThis.ENDS || []));
if (process.env.YEARLY) writeFileSync(process.env.YEARLY, JSON.stringify(globalThis.YR || {}));
if (process.env.REP) {
  console.log('\n#REP 同一脉开山后，案头见过的占几成（20 年一段；庶务按写法算）');
  REP_B.forEach((R, b) => R && console.log(`${b * 20}-${b * 20 + 19}${b === REP_B.length - 1 ? '+' : ''}年  要事 ${Math.round((100 * R[1]) / R[0])}%（${R[0]}）  庶务 ${Math.round((100 * R[3]) / R[2])}%（${R[2]}），其中三十年内见过的 ${Math.round((100 * (R[4] || 0)) / R[2])}%`));
  // REP_TOP=文件：重复最多的庶务（同一种写法）和要事（同一句话），每行“类 id 总次数 开山 REP_WIN 年内次数”
  if (process.env.REP_TOP) writeFileSync(process.env.REP_TOP, [
    ...Object.entries(REP_ID).sort((a, b) => b[1] - a[1]).map(([k, v]) => `chore\t${k}\t${v}\t${REP_ID100[k] || 0}`),
    ...Object.entries(REP_SID).sort((a, b) => b[1] - a[1]).map(([k, v]) => `story\t${k}\t${v}\t${REP_SID100[k] || 0}`),
  ].join('\n'));
}
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(SEEN_ALL));
if (bad) { console.log(`\n内容有 ${bad} 处错误`); process.exit(1); }
