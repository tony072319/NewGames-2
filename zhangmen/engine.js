// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
// 会要掌门命的只有掌门自己：寿元到头、渡劫失败、道心崩了入魔，或者某件事里被人害死。
// 门派是家底：灵石、弟子、名声，多了不会死人；弟子走光了，青崖派就散了，这一脉到此为止。
export const METERS = [
  { key: 'l', name: '灵石', glyph: '石', count: true },
  { key: 'p', name: '弟子', glyph: '徒', count: true },
  { key: 'm', name: '名声', glyph: '名' },
  { key: 'd', name: '道心', glyph: '心' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1 },
  { name: '筑基', life: 110, rate: 0.55 },
  { name: '金丹', life: 170, rate: 0.3 },
  { name: '元婴', life: 250, rate: 0.16 },
];
// 宗门里有名有姓、可能接班的弟子。卡牌的 who 以这些名字开头时，该弟子当了掌门或已故就不再出现。
export const NPC = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song' };
const NPC_IDS = Object.values(NPC);
// 传给下一代的记号：欠债、结仇、盟约、旧人旧事
export const CARRY = ['loan', 'refused_ty', 'vassal', 'ty_war', 'ty_won', 'fox', 'zu_alive', 'search_zu', 'lied_xueyi', 'gave_xueyi', 'kept_genius', 'deeds', 'heng_wed', 'shen_gone'];

const RECENT = 12; // 最近出过的卡，暂不重复
// 在位第 AGING_FROM 年起，每年的事都更重一点
export const AGING_FROM = 30;
export const AGING_STEP = 0.01;
export const PASSIVE = 2; // 不闭关，每年打坐涨的修为
export const SENSE_START = 3;
export const SENSE_PER_REALM = 2;
// 成败：普通批语也有小概率办砸；冒险的批语底数低。实际把握还看掌门自身：
// fight 打斗看境界和修为，talk 交涉看名声，money 钱事看灵石，people 用人看弟子多少，mind 心性看境界和道心。
export const BASE_ODDS = 0.88;
export const RISKY_BELOW = 0.8;
export const FAIL_SCALE = 0.8; // 失败时的变化打折，免得到处办砸把人逼死
// 门派开销：弟子要吃饭（每 UPKEEP 个弟子一年一块灵石），山下香火和田租看名声
export const UPKEEP = 15;
export const INCOME = (m) => 3 + Math.floor(m / 25);
// 有点名声，就有人上山拜师：名声过 RECRUIT 隔年来一个，过 60 每年一个
export const RECRUIT = 30;
export const TRIAL_HARD = 0.07; // 境界越高，天劫越难：每高一境，劫卡把握少这么多
export const FAME_HOME = 30; // 名声不去经营，一年年淡回这里
// 闭关：每年修为大涨，要耗丹药灵石；门里的事交给执事，执事办事不如你
export const CLOSE_X = 8;
export const CLOSE_L = 4;
export const DEPUTY = 0.15; // 执事办事，把握比你低这么多
export const CLOSE_YEARS = [3, 10];
// 新开山门时的家底
export const START = { l: 60, p: 37, m: 40, d: 60 };
const CAP = { l: 999, p: 300, m: 100, d: 100 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const year = (s) => s.turn + 1;
export const realm = (s) => REALMS[s.realm];
export const mult = (s) => 1 + Math.max(0, s.turn - AGING_FROM) * AGING_STEP;
export const npcOf = (card) => card.npc || Object.entries(NPC).find(([n]) => card.who.startsWith(n))?.[1] || null;

export const FIRST_HEIR = { id: 'you', name: '', title: '', age: 32, realm: 0, x: 20, fx: {} };

// 旧写法：卡上的 r（人心）折成弟子人数。改写过的批语带 v2，不折。
const P_PER_R = 0.35;
function upgradeFx(fx) {
  if (!fx || fx.r === undefined) return fx;
  const { r, ...rest } = fx;
  const p = r === 0 ? 0 : Math.sign(r) * Math.max(1, Math.round(Math.abs(r) * P_PER_R));
  return p ? { ...rest, p: (rest.p || 0) + p } : rest;
}
function upgradeOpt(o) {
  if (!o || o.v2) return o;
  return { ...o, fx: upgradeFx(o.fx), fail: o.fail ? { ...o.fail, fx: upgradeFx(o.fail.fx) } : o.fail };
}
function upgradeReq(q) {
  if (!q?.v?.r) return q;
  const { r, ...v } = q.v;
  const [op, n] = r;
  return { ...q, v: { ...v, p: [op, op === '<' ? Math.round(n * 0.8) : Math.round(n * 1.2)] } };
}

export function newMeta() {
  return { gens: 0, history: [], used: {}, flags: {}, served: [], pending: null, lastEnd: null, sect: null, fallen: false };
}

export function newReign(heir = FIRST_HEIR, meta = newMeta()) {
  // 门派的家底一代代传下来；道心是掌门自己的
  const v = { ...START, ...(meta.sect || {}), d: START.d };
  for (const [k, dv] of Object.entries(upgradeFx(heir.fx) || {})) if (k in v) v[k] = clamp(v[k] + dv, k === 'p' ? 1 : 0, CAP[k]);
  return {
    gen: meta.gens + 1,
    heir: { id: heir.id, name: heir.name, title: heir.title },
    v,
    x: heir.x || 0,
    realm: heir.realm || 0,
    age: heir.age,
    turn: 0,
    flags: { ...meta.flags },
    used: { ...meta.used },
    usedReign: {},
    recent: [],
    aff: {},
    sense: SENSE_START + (heir.realm || 0) * SENSE_PER_REALM,
    revealed: false,
    trial: null,
    news: null,
    card: null,
    over: null,
  };
}

function cmp(v, rule) {
  const [op, n] = rule;
  return op === '<' ? v < n : v > n;
}
const val = (s, k) => (k === 'x' ? s.x : k === 'age' ? s.age : s.v[k]);

export function eligible(card, s, meta = {}, inTrial = false) {
  if ((card.trial !== undefined) !== inTrial) return false;
  // realms：劫卡只在这几个境界渡劫时出（0 炼气渡筑基劫 … 3 元婴渡飞升劫）
  if (card.realms && !card.realms.includes(s.realm)) return false;
  if (card.once && s.used[card.id]) return false;
  if (card.perReign && (s.usedReign || {})[card.id]) return false;
  const who = npcOf(card);
  // also：卡里讲到、但不是说话人的弟子，他当了掌门或已故，这张卡也不再出
  for (const w of [who, ...(card.also || [])]) if (w && (w === s.heir.id || (meta.served || []).includes(w))) return false;
  const q = card.req || {};
  if (q.has && !q.has.every((f) => s.flags[f])) return false;
  if (q.not && q.not.some((f) => s.flags[f])) return false;
  if (q.year && year(s) < q.year) return false;
  if (q.realm && s.realm < q.realm) return false;
  if (q.v && !Object.entries(q.v).every(([k, rule]) => cmp(val(s, k), rule))) return false;
  if (q.gens && (meta.gens || 0) < q.gens) return false;
  if (q.fresh && (meta.gens || 0) > 0) return false;
  // prev：前任怎么死的（结局键）；heir：现任是谁（弟子 id，外门弟子写 outer）
  if (q.prev && !q.prev.includes(meta.lastEnd)) return false;
  const me = s.heir.id.startsWith('o') && s.heir.id !== 'you' ? 'outer' : s.heir.id;
  if (q.heir && !q.heir.includes(me)) return false;
  if (q.notHeir && q.notHeir.includes(me)) return false;
  return true;
}

function pick(list, rng, w = (c) => c.weight || (c.req ? 3 : 1)) {
  const total = list.reduce((a, c) => a + w(c), 0);
  let x = rng() * total;
  for (const c of list) {
    x -= w(c);
    if (x < 0) return c;
  }
  return list[list.length - 1];
}

// 渡劫中只出劫卡；开局卡优先；有条件的后续卡权重高；urgent 的立刻出
export function draw(s, cards, rng = Math.random, meta = {}) {
  if (s.trial) {
    const list = cards.filter((c) => c.trial === s.trial.step && !s.recent.includes(c.id) && eligible(c, s, meta, true));
    // 写明境界的劫卡比通用的劫卡更常出
    return pick(list.length ? list : cards.filter((c) => c.trial === s.trial.step && !c.realms && !c.req), rng, (c) => (c.realms || c.req ? 4 : 1));
  }
  const pool = cards.filter((c) => eligible(c, s, meta) && !s.recent.includes(c.id) && (!c.first || s.turn === 0));
  // 开局卡：条件越具体越优先（前任死法、现任是谁），同样具体的随机挑一张
  const firsts = pool.filter((c) => c.first);
  if (firsts.length) {
    const spec = (c) => (c.req?.prev ? 2 : 0) + (c.req?.heir && !c.req.heir.includes('you') ? 2 : 0) + (c.req?.gens ? 1 : 0);
    const top = Math.max(...firsts.map(spec));
    return pick(firsts.filter((c) => spec(c) === top), rng);
  }
  const urgent = pool.filter((c) => c.urgent);
  const from = urgent.length ? urgent : pool.length ? pool : cards.filter((c) => !c.once && !c.first && !c.req && c.trial === undefined && !npcOf(c));
  return pick(from, rng);
}

export function deal(s, cards, rng, meta) {
  s.card = draw(s, cards, rng, meta);
  s.revealed = false;
  return s.card;
}

// 神识：看清这张帖子两边各动哪几项、往哪边动
export function useSense(s) {
  if (s.sense <= 0 || s.revealed) return false;
  s.sense -= 1;
  s.revealed = true;
  return true;
}

// 把后续剧情（after、成败分支）和改写过的数值并进卡牌。_card 是卡本身要改的（出现条件）。
export function withAfter(cards, after) {
  const merge = (o, a) => (a ? { ...o, ...a, fail: o.fail || a.fail ? { ...(o.fail || {}), ...(a.fail || {}) } : undefined } : o);
  return cards.map((c) => {
    const a = after[c.id] || {};
    const card = { ...c, ...(a._card || {}) };
    card.req = upgradeReq(card.req);
    return { ...card, left: upgradeOpt(merge(c.left, a.left)), right: upgradeOpt(merge(c.right, a.right)) };
  });
}

function scaled(s, fx) {
  const out = {};
  const k0 = mult(s);
  for (const [k, dv] of Object.entries(fx || {})) {
    if (!dv) continue;
    out[k] = k === 'x' ? Math.round(dv * realm(s).rate) : k === 'p' ? dv : Math.round(dv * k0);
  }
  return out;
}
// 真实的变化量（给神识显示用，也是 choose 实际用的数）。有成败的批语，bad 是失败时的变化，odds 是成功的概率。
export function effects(s, side) {
  return scaled(s, s.card[side].fx);
}
const lean = (v, mid, span = mid) => clamp((v - mid) / span, -1, 1);
export function odds(s, opt, minus = 0) {
  if (!opt.fail) return 1;
  let p = (opt.fail.odds ?? BASE_ODDS) - minus - (s.trial ? TRIAL_HARD * s.realm : 0);
  const k = opt.kind;
  if (k === 'fight') p += 0.07 * s.realm + 0.1 * lean(s.x, 50) - 0.05;
  else if (k === 'talk') p += 0.2 * lean(s.v.m, 50);
  else if (k === 'money') p += 0.2 * lean(s.v.l, 50);
  else if (k === 'people') p += 0.2 * lean(s.v.p, 35);
  else if (k === 'mind') p += 0.05 * s.realm + 0.2 * lean(s.v.d, 50);
  return Math.round(clamp(p, 0.3, 0.97) * 100) / 100;
}
export const isRisky = (opt) => !!opt.fail && (opt.fail.odds ?? BASE_ODDS) < RISKY_BELOW;
const failFx = (s, opt) => Object.fromEntries(Object.entries(scaled(s, opt.fail.fx)).map(([k, v]) => [k, Math.round(v * FAIL_SCALE)]));
export function outcomes(s, side) {
  const opt = s.card[side];
  return { ok: scaled(s, opt.fx), bad: opt.fail ? failFx(s, opt) : null, odds: odds(s, opt) };
}

// 把变化加到身上，返回实际动了多少
function apply(s, fx) {
  const before = { ...s.v, x: s.x };
  for (const [k, dv] of Object.entries(fx)) {
    if (k === 'x') s.x = clamp(s.x + dv, 0, 100);
    else if (k in s.v) s.v[k] = clamp(s.v[k] + dv, 0, CAP[k]);
  }
  const moved = {};
  for (const k of Object.keys(s.v)) if (s.v[k] !== before[k]) moved[k] = s.v[k] - before[k];
  if (s.x !== before.x) moved.x = s.x - before.x;
  return moved;
}
const addUp = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = (a[k] || 0) + v; return a; };

// 一年过去：弟子吃饭、香火进账、名声淡去。没钱了，弟子就一个个下山。
function yearEnd(s) {
  const fx = { l: INCOME(s.v.m) - Math.ceil(s.v.p / UPKEEP) };
  if (s.v.l > 0 && (s.v.m >= 60 || (s.v.m >= RECRUIT && s.turn % 2 === 0))) fx.p = 1;
  if (s.v.m > FAME_HOME) fx.m = -1;
  else if (s.v.m < FAME_HOME - 10) fx.m = 1;
  const moved = apply(s, fx);
  if (s.v.l <= 0) {
    addUp(moved, apply(s, { p: -2, d: -1 }));
    s.broke = (s.broke || 0) + 1;
  } else s.broke = 0;
  return moved;
}

// 有没有到头：门散、入魔、寿尽
function checkOver(s) {
  if (s.v.p <= 0) return (s.over = 'san');
  if (s.v.d <= 0) return (s.over = 'mo');
  if (s.age >= realm(s).life) return (s.over = 'old');
  return null;
}
function maybeTrial(s) {
  if (!s.trial && s.x >= 100) {
    s.trial = { step: 0, safe: 0 };
    s.news = { type: 'trial', last: s.realm === REALMS.length - 1 };
    return true;
  }
  return false;
}
function markUsed(s, c) {
  s.used[c.id] = true;
  (s.usedReign ||= {})[c.id] = true;
  s.recent = [c.id, ...s.recent].slice(0, RECENT);
}

// 选择左/右。返回结局键，没死则 null。s.news 记下突破、重伤等要告诉玩家的事。
export function choose(s, side, rng = Math.random) {
  const c = s.card;
  const opt = c[side];
  s.news = null;
  const failed = !!opt.fail && rng() >= odds(s, opt);
  const moved = apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx));
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = (s.aff[who] || 0) + n;
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  markUsed(s, c);
  s.turn += 1;
  s.age += 1;
  s.card = null;

  if (s.trial) {
    if (opt.safe && !failed) s.trial.safe += 1;
    s.trial.step += 1;
    if (s.trial.step === 3) {
      const safe = s.trial.safe;
      s.trial = null;
      // 为这一次渡劫做的安排（护法、有人觊觎），劫过了就作废，不留到下一次
      delete s.flags.xa_guard;
      delete s.flags.xa_eyed;
      if (safe >= 2) {
        if (s.realm === REALMS.length - 1) s.over = 'up';
        else {
          s.realm += 1;
          s.x = 0;
          s.sense += SENSE_PER_REALM;
          s.flags['rose' + s.realm] = true; // 突破后的剧情卡用 req.has: ["rose1"] 之类接上
          delete s.flags.jie_hurt;
          s.news = { type: 'rise', realm: realm(s).name, life: realm(s).life };
        }
      } else if (safe === 1) {
        s.x = 40;
        s.age += 8;
        addUp(moved, apply(s, { d: -8 }));
        s.news = { type: 'hurt' };
        s.flags.jie_hurt = true;
      } else s.over = 'jie';
    }
  } else {
    addUp(moved, apply(s, { x: Math.round(PASSIVE * realm(s).rate) }));
    addUp(moved, yearEnd(s));
  }
  for (const k of Object.keys(moved)) if (!moved[k]) delete moved[k];
  // 落印之后发生了什么：给界面显示
  s.last = { who: c.who, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined };
  if (s.over) return s.over;
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  if (checkOver(s)) return s.over;
  maybeTrial(s);
  return null;
}

// 闭关时执事替你办的事：只挑不牵扯剧情的寻常帖子
const routine = (c) => !c.req && !c.once && !c.perReign && !c.first && !c.urgent && c.trial === undefined && !npcOf(c)
  && ![c.left, c.right].some((o) => o.end || o.set || o.unset || o.aff);
// 闭关里可能出的岔子
export const MISHAPS = [
  { text: '有几个弟子等不到你出关，收拾包袱下山了。', fx: { p: -3 } },
  { text: '库房的锁被撬了，丢了一匣灵石。执事查了半个月，没查出是谁。', fx: { l: -12 } },
  { text: '山下传言青崖掌门闭关走火、已经死了，上山的香客少了一大半。', fx: { m: -6 } },
  { text: '两个执事为了一块灵田吵翻了，各拉一帮人，门里冷了好一阵。', fx: { p: -2, d: -2 } },
];

// 闭关 n 年。门里寻常的事由执事去办，掌门只管修炼。修为满了、或者人没了，提前出关。
export function seclude(s, n, cards, rng = Math.random, meta = {}) {
  s.news = null;
  s.card = null;
  const pool = cards.filter((c) => routine(c) && eligible(c, s, meta));
  const report = { years: 0, events: [], mishaps: [], moved: {}, starved: false };
  for (let i = 0; i < n; i++) {
    report.years += 1;
    s.turn += 1;
    s.age += 1;
    let gain = Math.round(CLOSE_X * realm(s).rate);
    if (s.v.l >= CLOSE_L) addUp(report.moved, apply(s, { l: -CLOSE_L }));
    else { gain = Math.round(gain / 2); report.starved = true; }
    addUp(report.moved, apply(s, { x: gain, d: 1 }));
    // 执事办一件事
    if (pool.length && rng() < 0.7) {
      const c = pick(pool, rng);
      const side = rng() < 0.5 ? 'left' : 'right';
      const opt = c[side];
      const failed = !!opt.fail && rng() >= odds(s, opt, DEPUTY);
      addUp(report.moved, apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx)));
      report.events.push({ who: c.who, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', failed });
    }
    // 掌门不在，名声大、家底厚，就招人惦记
    const risk = 0.08 + (s.v.m > 70 ? 0.08 : 0) + (s.v.l > 150 ? 0.08 : 0);
    if (rng() < risk) {
      const m = MISHAPS[Math.floor(rng() * MISHAPS.length)];
      addUp(report.moved, apply(s, m.fx));
      report.mishaps.push(m.text);
    }
    addUp(report.moved, yearEnd(s));
    if (checkOver(s) || s.x >= 100) break;
  }
  for (const k of Object.keys(report.moved)) if (!report.moved[k]) delete report.moved[k];
  s.last = { who: `闭关 · ${report.years} 年`, label: '', after: '', moved: report.moved, seclude: report };
  if (!s.over) maybeTrial(s);
  return report;
}

// 遗命：死后谁能接班。前任器重的人更服众，带得住人。
export function candidates(s, meta, heirs, outer, rng = Math.random) {
  if (s.over === 'san') return [];
  const list = [];
  for (const [id, h] of Object.entries(heirs)) {
    if (id === s.heir.id || meta.served.includes(id)) continue;
    if (h.need && !s.flags[h.need]) continue;
    if (h.not && h.not.some((f) => s.flags[f])) continue;
    const aff = s.aff[id] || 0;
    if (aff <= -3) continue; // 心寒下山了
    const fx = { ...h.fx, d: (h.fx.d || 0) + clamp(aff * 3, -9, 9) };
    list.push({ id, name: h.name, title: h.title, desc: h.desc, age: h.age + Math.floor(s.turn / 2), realm: h.realm, x: h.x, fx, aff });
  }
  list.sort((a, b) => b.aff - a.aff);
  list.splice(3);
  const r = (n) => Math.floor(rng() * n);
  const t = outer.traits[r(outer.traits.length)];
  list.push({
    id: 'o' + (meta.gens + 1),
    name: outer.surnames[r(outer.surnames.length)] + outer.given[r(outer.given.length)],
    title: '外门弟子',
    desc: t.desc,
    age: 22 + r(16),
    realm: 0,
    x: t.x || 20,
    fx: t.fx,
    aff: 0,
  });
  return list;
}

// 一代结束：记入族谱，把该传的东西传下去。门散了，这一脉就断了。
export function close(s, meta, cands) {
  meta.history.push({ gen: s.gen, name: s.heir.name, years: year(s), end: s.over, realm: s.realm, age: s.age });
  meta.gens = meta.history.length;
  if (NPC_IDS.includes(s.heir.id)) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  // 传给下一代：CARRY 里的，和所有以 c_ 开头的记号
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  meta.lastEnd = s.over;
  // 掌门一死，总有些弟子跟着散了；飞升的掌门，反倒招来一批求仙的
  const keep = s.over === 'up' ? 1.2 : 0.9;
  meta.sect = { l: s.v.l, p: Math.max(1, Math.round(s.v.p * keep)), m: s.v.m };
  meta.fallen = s.over === 'san';
  meta.pending = { end: s.over, cands };
}
