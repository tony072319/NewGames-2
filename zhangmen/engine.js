// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
//
// 只有一个动作：批帖子、落印。一年怎么过：
//   春：案头两张日常帖（闭关、讲道、下山、理事、炼丹），挑一张亲自批，决定这一年主要干什么；
//   夏、秋：要紧的年份再来两件事，常常接着春天那件事（闭关时有人上门，下山路上出事）。两张挑一张，另一张交执事；
//   冬：最后一张帖子背面写这一年。太平年只批春天那张，或者几年一晃而过（照旧做去年那件事）。
// 修为圆满后有人来问何时渡劫；准备（道心、破境丹、护法）写在帖子上。去渡劫，这一年剩下的就是三道劫。
// 会要掌门命的：寿尽、渡劫失败、道心崩了入魔、某件冒险的事里遭难。弟子走光，青崖派就散了。
export const METERS = [
  { key: 'l', name: '灵石' },
  { key: 'p', name: '弟子' },
  { key: 'm', name: '名声' },
  { key: 'd', name: '道心' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1 },
  { name: '筑基', life: 90, rate: 0.6 },
  { name: '金丹', life: 120, rate: 0.38 },
  { name: '元婴', life: 150, rate: 0.2 },
];
// 宗门里有名有姓、可能接班的弟子。卡牌的 who 以这些名字开头时，该弟子当了掌门或已故就不再出现。
export const NPC = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song' };
const NPC_IDS = Object.values(NPC);
// 传给下一代的记号：欠债、结仇、盟约、旧人旧事
export const CARRY = ['loan', 'refused_ty', 'vassal', 'ty_war', 'ty_won', 'fox', 'zu_alive', 'search_zu', 'lied_xueyi', 'gave_xueyi', 'kept_genius', 'deeds', 'heng_wed', 'shen_gone'];

const RECENT = 12; // 最近出过的卡，暂不重复
export const AGING_FROM = 30; // 在位第 AGING_FROM 年起，每年的事都更重一点
export const AGING_STEP = 0.01;
export const SENSE_START = 3;
export const SENSE_PER_REALM = 2;
// 成败：普通批语也有小概率办砸；冒险的批语底数低。实际把握看掌门自身：
// fight 打斗看境界和修为，talk 交涉看名声，money 钱事看灵石，people 用人看弟子多少，mind 心性看境界和道心。
export const BASE_ODDS = 0.88;
export const RISKY_BELOW = 0.8;
export const FAIL_SCALE = 0.8;
// 门派开销：弟子要吃饭（每 UPKEEP 个弟子一年一份灵石），山下香火看名声。灵石一份显示成十块。
export const UPKEEP = 15;
export const INCOME = (m) => 3 + Math.floor(m / 25);
export const RECRUIT = 30; // 名声过这个数，隔年有人来拜师；过 60 每年来
export const FAME_HOME = 30; // 名声不经营，一年年淡回这里
export const START = { l: 60, p: 37, m: 40, d: 60 };
const CAP = { l: 999, p: 300, m: 100, d: 100 };
const SEASON = ['春', '夏', '秋'];
export const seasonName = (i) => SEASON[i] || '冬';

// ---------- 日常的事 ----------
export const ACTS = { close: '闭关', teach: '讲道', down: '下山', manage: '理事', pill: '炼丹', trial: '渡劫' };
export const PASSIVE = 2; // 不闭关也有的一点修为
export const TEACH_X = 7; // 太平年照旧讲道，弟子长的修为（再乘资质）
export const PILL_COST = 20; // 两百灵石一炉
export const BUSY = 0.35; // 一年里事多（春夏秋三张）的机会；有急事必定事多
export const QUIET = 0.5; // 事少的年份里，干脆一晃而过的机会
export const XMULT = 2; // 帖子上的修为（闭关）再乘这个
export const QUIET_CLOSE = 12; // 太平年照旧闭关的修为
export const LOOSE = 0.12; // 没人管的一年，弟子下山的机会
export const DELEGATE_ODDS = 0.12; // 执事办事，比你亲自批更容易砸
export const DAO = { ren: '仁', ying: '铁', jing: '算', yin: '隐' };
// 传家之物：剑让打斗更有把握，手札让渡劫稳一点，门规让门里少出岔子
export const RELICS = {
  jian: { name: '佩剑', desc: '打斗更有把握' },
  shouzha: { name: '修行手札', desc: '渡劫的每一关都稳一点' },
  mengui: { name: '一条门规', desc: '门里少出岔子，弟子不轻易下山' },
};
export const WORLD_GAP = [30, 50]; // 江湖大事，隔几年一回
export const DAO_NAME = { ren: '仁厚', ying: '强硬', jing: '精明', yin: '避世' };
// 渡劫：三道劫各看一样准备。道心够了心魔那关稳，有丹天雷那关稳，有人护法外魔那关稳。
export const TRIAL_HARD = 0.12; // 境界越高，劫越难
export const PREP_BONUS = 0.12;
export const HEART_OK = 50;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const year = (s) => s.turn + 1;
export const realm = (s) => REALMS[s.realm];
export const mult = (s) => 1 + Math.max(0, s.turn - AGING_FROM) * AGING_STEP;
export const npcOf = (card) => card.npc || Object.entries(NPC).find(([n]) => card.who.startsWith(n))?.[1] || null;

// 数值的说法
export const fameWord = (m) => (m < 20 ? '无人知晓' : m < 45 ? '小有名气' : m < 70 ? '一方名门' : m < 90 ? '名动一州' : '天下皆知');
export const heartWord = (d) => (d < 20 ? '心魔缠身' : d < 40 ? '心浮气躁' : d < 70 ? '平稳' : d < 90 ? '清明' : '道心通明');
export const tieWord = (a) => (a <= -2 ? '心寒' : a === -1 ? '有心结' : a === 0 ? '生分' : a === 1 ? '敬重' : a === 2 ? '亲近' : '最信你');

export const FIRST_HEIR = { id: 'you', name: '', title: '', age: 32, realm: 0, x: 20, fx: {} };

// 旧写法：卡上的 r（人心）折成弟子人数。改写过的批语带 v2，不折。
function upgradeFx(fx) {
  if (!fx || fx.r === undefined) return fx;
  const { r, ...rest } = fx;
  const p = r === 0 ? 0 : Math.sign(r) * Math.max(1, Math.round(Math.abs(r) * 0.35));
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
  return { gens: 0, history: [], used: {}, flags: {}, served: [], pending: null, lastEnd: null, sect: null, fallen: false, dis: {}, clock: 0, seeds: {}, worldNext: null, worldDone: [], relics: [] };
}

// 弟子名册：门里现在有哪些有名有姓的弟子。修为、境界、岁数记在 meta.dis 里，一代代跟着走。
export function roster(s, meta, heirs) {
  const out = [];
  for (const [id, h] of Object.entries(heirs)) {
    if (id === s.heir.id || meta.served.includes(id)) continue;
    if (h.need && !s.flags[h.need]) continue;
    if (h.not && h.not.some((f) => s.flags[f])) continue;
    const d = (meta.dis[id] ||= { x: h.x, realm: h.realm, age: h.age, gone: false });
    if (d.gone) continue;
    out.push({ id, name: h.name, title: h.title, desc: h.desc, gift: h.gift || 1, x: d.x, realm: d.realm, age: d.age, tie: s.aff[id] || 0 });
  }
  return out;
}

export function newReign(heir = FIRST_HEIR, meta = newMeta()) {
  // 门派的家底一代代传下来；道心是掌门自己的
  const v = { ...START, ...(meta.sect ? { l: meta.sect.l, p: meta.sect.p, m: meta.sect.m } : {}), d: START.d };
  for (const [k, dv] of Object.entries(upgradeFx(heir.fx) || {})) if (k in v) v[k] = clamp(v[k] + dv, k === 'p' ? 1 : 0, CAP[k]);
  return {
    gen: meta.gens + 1,
    heir: { id: heir.id, name: heir.name, title: heir.title },
    v,
    x: heir.x || 0,
    realm: heir.realm || 0,
    age: heir.age,
    turn: 0,
    pills: meta.sect?.pills || 0,
    flags: { ...meta.flags },
    used: { ...meta.used },
    usedReign: {},
    recent: [],
    aff: {},
    neglect: {},
    goals: null,
    dao: { ren: 0, ying: 0, jing: 0, yin: 0, ...(heir.dao ? { [heir.dao]: 2 } : {}) },
    seeds: { ...(meta.seeds || {}) },
    clock0: meta.clock || 0,
    relics: [...(meta.relics || [])],
    world: null,
    bio: [],
    beats: [], // 这一年要来的事：first 开局、daily 日常、story 故事、ask 问渡劫
    season: 0,
    act: null, // 这一年亲自做了什么（日常帖里 go 的那句）
    npc: null, // 讲道带的弟子
    steady: false, // 这一年门里有人管
    lastAct: null, // 去年做的事，太平年照旧
    lastNpc: null,
    pair: null,
    quiet: null,
    delegated: null,
    trialYear: false,
    sense: SENSE_START + (heir.realm || 0) * SENSE_PER_REALM,
    revealed: false,
    phase: 'goals', // goals → year（一张张帖子）→ winter → year …
    log: null,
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
const cn2 = (n) => String(n);
export const absYear = (s) => (s.clock0 || 0) + s.turn;
// 伏笔帖的缘起：几年前、谁批的、批了什么
export function echoOf(s, card) {
  const sd = card.echo && s.seeds?.[card.echo.flag];
  return sd ? { years: absYear(s) - sd.at, label: sd.label, mine: sd.gen === s.gen } : null;
}
const val = (s, k) => (k === 'x' ? s.x : k === 'age' ? s.age : s.v[k]);

export function eligible(card, s, meta = {}, inTrial = false) {
  if ((card.trial !== undefined) !== inTrial) return false;
  // realms：劫卡只在这几个境界渡劫时出（0 炼气渡筑基劫 … 3 元婴渡飞升劫）
  if (card.realms && !card.realms.includes(s.realm)) return false;
  if (card.once && s.used[card.id]) return false;
  if (card.perReign && (s.usedReign || {})[card.id]) return false;
  const who = npcOf(card);
  // also：卡里讲到、但不是说话人的弟子，他当了掌门、已故或下山了，这张卡也不再出
  const back = (w) => card.left?.fate?.[w] === 'back' || card.right?.fate?.[w] === 'back';
  for (const w of [who, ...(card.also || [])]) if (w && (w === s.heir.id || (meta.served || []).includes(w) || meta.dis?.[w]?.dead || (meta.dis?.[w]?.gone && !back(w)))) return false;
  if (card.echo) {
    const sd = s.seeds?.[card.echo.flag];
    if (!sd) return false;
    const n = absYear(s) - sd.at;
    if (n < (card.echo.min ?? 3) || n > (card.echo.max ?? 40)) return false;
  }
  const q = card.req || {};
  if (q.has && !q.has.every((f) => s.flags[f])) return false;
  if (q.not && q.not.some((f) => s.flags[f])) return false;
  if (q.year && year(s) < q.year) return false;
  if (q.realm && s.realm < q.realm) return false;
  if (q.act && !q.act.includes(s.act)) return false;
  if (q.npc && s.npc !== q.npc) return false;
  if (q.dao && topDao(s) !== q.dao) return false;
  if (q.relic && !(s.relics || []).includes(q.relic)) return false;
  if (q.dis) {
    for (const [id, rules] of Object.entries(q.dis)) {
      const d = meta.dis?.[id];
      if (!d || d.gone || d.dead || id === s.heir.id || (meta.served || []).includes(id)) return false;
      for (const [k, r] of Object.entries(rules)) if (!cmp(k === 'tie' ? s.aff[id] || 0 : d[k], r)) return false;
    }
  }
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
export function draw(s, cards, rng = Math.random, meta = {}, exclude = null) {
  if (s.trial) {
    const list = cards.filter((c) => c.trial === s.trial.step && !s.recent.includes(c.id) && eligible(c, s, meta, true));
    return pick(list.length ? list : cards.filter((c) => c.trial === s.trial.step && !c.realms && !c.req), rng, (c) => (c.realms || c.req ? 4 : 1));
  }
  const pool = cards.filter((c) => !c.act && !c.world && eligible(c, s, meta) && !s.recent.includes(c.id) && (!c.first || s.turn === 0) && !(exclude || []).includes(c.id));
  const firsts = pool.filter((c) => c.first);
  if (firsts.length) {
    const spec = (c) => (c.req?.prev ? 2 : 0) + (c.req?.heir && !c.req.heir.includes('you') ? 2 : 0) + (c.req?.gens ? 1 : 0);
    const top = Math.max(...firsts.map(spec));
    return pick(firsts.filter((c) => spec(c) === top), rng);
  }
  const urgent = pool.filter((c) => c.urgent);
  const from = urgent.length ? urgent : pool.length ? pool : cards.filter((c) => !c.act && !c.once && !c.first && !c.req && c.trial === undefined && !npcOf(c));
  return pick(from, rng, (c) => (c.echo ? 10 : c.req?.act ? 8 : c.req?.dis || c.req?.relic ? 5 : c.weight || (c.req ? 3 : 1)));
}
// 日常帖：两张不同的事
function dailyPool(s, cards, meta) {
  return cards.filter((c) => c.act && c.act !== 'trial' && !c.world && !s.recent.includes(c.id) && eligible(c, s, meta)
    && !(c.act === 'pill' && s.v.l < PILL_COST));
}

export function deal(s, cards, rng, meta) {
  s.card = draw(s, cards, rng, meta);
  s.revealed = false;
  return s.card;
}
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
    out[k] = k === 'x' ? dv * realm(s).rate * XMULT : k === 'p' ? dv : Math.round(dv * k0);
  }
  return out;
}
export function effects(s, side) {
  return scaled(s, s.card[side].fx);
}
const lean = (v, mid, span = mid) => clamp((v - mid) / span, -1, 1);
// 渡劫时每道劫各看一样准备
function prepBonus(s) {
  if (!s.trial) return 0;
  const p = s.trial.prep || {};
  return [p.heart, p.pill, p.guard][s.trial.step] ? PREP_BONUS : 0;
}
export function odds(s, opt) {
  if (!opt.fail) return 1;
  let p = (opt.fail.odds ?? BASE_ODDS) + (s.trial ? prepBonus(s) - TRIAL_HARD * s.realm : 0);
  const k = opt.kind;
  if (s.trial && (s.relics || []).includes('shouzha')) p += 0.06;
  if (k === 'fight') p += 0.07 * s.realm + 0.1 * lean(s.x, 50) - 0.05 + ((s.relics || []).includes('jian') ? 0.06 : 0);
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

function checkOver(s) {
  if (s.v.p <= 0) return (s.over = 'san');
  if (s.v.d <= 0) return (s.over = 'mo');
  return null;
}
function markUsed(s, c) {
  s.used[c.id] = true;
  (s.usedReign ||= {})[c.id] = true;
  s.recent = [c.id, ...s.recent].slice(0, RECENT);
}
const R = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------- 一年 ----------
const snap = (s) => ({ ...s.v, x: s.x, age: s.age, pills: s.pills });
// 道：批语的倾向攒得最多、至少三回的那一种
// 强硬的批语在日常帖里少，攒一回多算一点，免得这条路几乎走不出来
const DAO_W = { ying: 1.6 };
export function topDao(s) {
  const e = Object.entries(s.dao || {}).sort((a, b) => b[1] - a[1]);
  return e[0] && e[0][1] >= 3 && e[0][1] > (e[1]?.[1] || 0) ? e[0][0] : null;
}
// 没有问渡劫的帖子时，用这一张
const ASK = {
  id: 'ask', act: 'trial', who: '你自己 · 后山', hook: '修为圆满了', brief: '决意渡劫',
  text: '修为满了。后山的雷云这半个月没散过，夜里弟子们都睡不着。去，还是再等一等？',
  left: { label: '就在今年', trial: true, dao: 'ying', fx: {} },
  right: { label: '再等一年', dao: 'yin', fx: {}, after: '你把这个念头压了下去。再准备一年，心里踏实些。' },
};

// 年初：这一年要来几件事。有急事、修为满了、头一年，事就多；太平年只一张，或者干脆没有
function beginYear(s, cards, meta) {
  s.log = { before: snap(s), lines: [], notes: [], why: {} };
  s.season = 0;
  s.act = null;
  s.npc = null;
  s.steady = false;
  s.pair = null;
  s.card = null;
  s.last = null;
  s.delegated = null;
  s.trialYear = false;
  s.world = null;
  s.phase = 'year';
  return s;
}
function planBeats(s, cards, meta, rng) {
  if (s.x >= 100) return ['ask', 'daily', 'story'];
  if (s.turn === 0 && !s.bio.length) return ['first', 'daily', 'story'];
  // 江湖大事：到了年份，这一年整年都围着它转
  if (meta.worldNext == null) meta.worldNext = absYear(s) + 20 + Math.floor(rng() * 15);
  if (absYear(s) >= meta.worldNext) {
    const ids = [...new Set(cards.filter((c) => c.world && c.step === 0 && eligible(c, s, meta)).map((c) => c.world))].filter((w) => !(meta.worldDone || []).includes(w));
    meta.worldNext = absYear(s) + WORLD_GAP[0] + Math.floor(rng() * (WORLD_GAP[1] - WORLD_GAP[0]));
    if (ids.length) {
      s.world = ids[Math.floor(rng() * ids.length)];
      (meta.worldDone ||= []).push(s.world);
      return ['world', 'world', 'world'];
    }
  }
  const urgent = cards.some((c) => !c.act && !c.world && (c.urgent || c.echo) && !s.recent.includes(c.id) && eligible(c, s, meta));
  if (urgent || rng() < BUSY) return ['daily', 'story', 'story'];
  if (s.lastAct && rng() < QUIET) return [];
  return ['daily'];
}

// 弟子长修为（讲道）
function teach(s, meta, heirs, id, gain, notes) {
  const h = heirs[id];
  const d = meta.dis[id];
  if (!h || !d) return;
  d.x += Math.round(gain * (h.gift || 1) * (d.realm ? 0.6 : 1));
  if (d.x >= 100 && d.realm < 2) { d.realm += 1; d.x = 0; notes.push(`${h.name}突破了，成了${REALMS[d.realm].name}。`); }
  d.x = Math.min(d.x, 100);
  s.neglect[id] = 0;
}

// 太平年：照旧做去年那件事，这一年就过去了
function quietYear(s, meta, heirs, rng, q) {
  const a = s.lastAct;
  s.act = a;
  if (a === 'close') apply(s, { x: QUIET_CLOSE * realm(s).rate });
  else if (a === 'teach' && s.lastNpc && roster(s, meta, heirs).some((d) => d.id === s.lastNpc)) {
    s.npc = s.lastNpc;
    teach(s, meta, heirs, s.lastNpc, TEACH_X, s.log.notes);
    s.aff[s.lastNpc] = Math.min(4, (s.aff[s.lastNpc] || 0) + 1);
  } else if (a === 'manage') { s.steady = true; apply(s, { l: 3 }); }
  else if (a === 'down') apply(s, rng() < 0.6 ? { l: 10 } : { m: 4 });
  q.years += 1;
  q.acts.push(a);
  endYear(s, meta, heirs, rng);
  q.notes.push(...s.log.notes);
}

// 开始新的一年；太平年一口气过掉（最多五年），记在 s.quiet 里给界面看
export function startYear(s, cards, meta, heirs, rng = Math.random) {
  s.quiet = null;
  let q = null;
  for (let k = 0; ; k++) {
    beginYear(s, cards, meta);
    s.beats = planBeats(s, cards, meta, rng);
    if (s.beats.length) break;
    if (k >= 4) { s.beats = ['daily']; break; }
    q ||= { years: 0, before: snap(s), acts: [], notes: [], fromAge: s.age };
    quietYear(s, meta, heirs, rng, q);
    if (s.over) break;
  }
  if (q) { q.after = snap(s); s.quiet = q; }
  if (!s.over) nextBeat(s, cards, meta, heirs, rng);
  return s;
}

// 下一件事：一张帖子（s.card），或者两张挑一张（s.pair）。这一年的事完了返回 null
export function nextBeat(s, cards, meta, heirs, rng = Math.random) {
  s.pair = null;
  s.card = null;
  s.revealed = false;
  if (s.trial) {
    s.card = draw(s, cards, rng, meta);
    return 'trial';
  }
  while (s.season < s.beats.length) {
    const b = s.beats[s.season];
    if (b === 'first') {
      const c = draw(s, cards, rng, meta);
      if (c.first) { s.card = c; return b; }
      s.beats[s.season] = 'story';
      continue;
    }
    if (b === 'world') {
      const list = cards.filter((c) => c.world === s.world && c.step === s.season && eligible(c, s, meta));
      if (list.length) { s.card = pick(list, rng, (c) => (c.req ? 4 : 1)); return b; }
      s.beats[s.season] = 'story';
      continue;
    }
    if (b === 'ask') {
      const list = cards.filter((c) => c.act === 'trial' && !s.recent.includes(c.id) && eligible(c, s, meta));
      s.card = list.length ? pick(list, rng) : ASK;
      return b;
    }
    if (b === 'daily') {
      roster(s, meta, heirs);
      const list = dailyPool(s, cards, meta);
      if (!list.length) { s.beats[s.season] = 'story'; continue; }
      const a = pick(list, rng);
      const rest = list.filter((c) => c.act !== a.act);
      if (rest.length) s.pair = [a, pick(rest, rng)];
      else s.card = a;
      return b;
    }
    const a = draw(s, cards, rng, meta);
    if (a.first || a.urgent) { s.card = a; return b; }
    const c2 = draw(s, cards, rng, meta, [a.id]);
    if (c2 && c2.id !== a.id && !c2.urgent && !c2.first) s.pair = [a, c2];
    else s.card = a;
    return b;
  }
  return null;
}

// 两张挑一张：另一张交给执事
export function pickPair(s, i, meta, heirs, rng = Math.random) {
  const chosen = s.pair[i];
  const other = s.pair[1 - i];
  s.pair = null;
  s.card = chosen;
  s.revealed = false;
  s.delegated = delegate(s, other, rng, meta, heirs);
  return chosen;
}
function delegate(s, c, rng, meta, heirs) {
  markUsed(s, c);
  const short = c.who.split(' · ')[0];
  if (c.act) return { who: c.who, short, skipped: true };
  if (c.skip) {
    const moved = apply(s, scaled(s, c.skip.fx));
    s.log.lines.push(['执事', `${short}的事交给了执事。${c.skip.after || ''}`]);
    return { who: c.who, short, after: c.skip.after || '', moved };
  }
  const sides = ['left', 'right'].filter((k) => !c[k].end && !c[k].trial);
  const side = sides.length ? sides[Math.floor(rng() * sides.length)] : 'left';
  const opt = c[side];
  const failed = !!opt.fail && rng() >= odds(s, opt) - DELEGATE_ODDS;
  const moved = apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx));
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  aftermath(s, c, opt, meta, heirs);
  s.log.lines.push(['执事', `${short}的事，执事替你批了“${opt.label}”${failed ? '，没办好' : ''}。`]);
  return { who: c.who, short, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', failed, moved };
}

// 批语埋下的伏笔、弟子的命
function aftermath(s, c, opt, meta, heirs) {
  if (opt.seed && s.seeds) s.seeds[opt.seed] = { at: absYear(s), label: opt.label, gen: s.gen, who: c.who.split(' · ')[0] };
  if (!meta) return;
  for (const [id, n] of Object.entries(opt.dx || {})) {
    const d = meta.dis[id];
    if (d) d.x = clamp(d.x + n, 0, 100);
  }
  for (const [id, f] of Object.entries(opt.fate || {})) {
    const d = meta.dis[id];
    if (!d) continue;
    const name = heirs?.[id]?.name || '';
    if (f === 'dead') { d.dead = true; d.gone = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${name}死了`, label: '', w: 2.5 }); }
    else if (f === 'gone') { d.gone = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${name}离开了青崖派`, label: '', w: 1.5 }); }
    else if (f === 'back' && !d.dead) { d.gone = false; s.aff[id] = Math.max(s.aff[id] || 0, 0); s.neglect[id] = 0; }
  }
}

// 记进生平：越要紧的事分量越重
function remember(s, c, opt, failed) {
  const w = c.act ? (c.act === 'trial' ? 2 : 0.4) : 1 + (c.first ? 2 : 0) + (c.once ? 1 : 0) + (c.urgent ? 1 : 0) + (c.req ? 0.5 : 0) + (failed ? 0.5 : 0) + (opt.end ? 3 : 0) + (c.echo ? 2 : 0) + (c.world ? 1.5 : 0) + (opt.fate ? 1.5 : 0);
  if (c.trial !== undefined) return;
  s.bio.push({ t: s.turn, age: s.age, who: c.who.split(' · ')[0], brief: c.brief || '', label: opt.label, failed, w });
}

// ---------- 批一张帖子 ----------
export function choose(s, side, rng = Math.random, meta = null, heirs = null) {
  const c = s.card;
  const opt = c[side];
  s.news = null;
  const failed = !!opt.fail && rng() >= odds(s, opt);
  const moved = apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx));
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = clamp((s.aff[who] || 0) + n, -4, 4);
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  if (opt.dao && s.dao && opt.dao in s.dao) s.dao[opt.dao] += DAO_W[opt.dao] || 1;
  markUsed(s, c);
  s.card = null;
  s.last = { who: c.who, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined, act: c.act || null, go: !!opt.go };
  if (s.bio) remember(s, c, opt, failed);
  aftermath(s, c, opt, meta, heirs);
  // 日常帖：这一年真去做了这件事
  if (opt.go && c.act) {
    s.act = c.act;
    if (['close', 'teach', 'manage', 'down'].includes(c.act)) s.lastAct = c.act;
    if (c.act === 'teach' && c.npc && meta && heirs) {
      roster(s, meta, heirs);
      s.npc = c.npc;
      s.lastNpc = c.npc;
      const d0 = meta.dis[c.npc] ? { ...meta.dis[c.npc] } : null;
      if (opt.tx) teach(s, meta, heirs, c.npc, opt.tx, s.log?.notes || []);
      if (d0 && meta.dis[c.npc]) s.last.taught = { id: c.npc, name: heirs[c.npc].name, x0: d0.x, x1: meta.dis[c.npc].x, realm: meta.dis[c.npc].realm };
    }
    if (opt.steady) s.steady = true;
    if (opt.pill && !failed) s.pills += opt.pill;
  }
  if (opt.trial && meta && heirs && s.x >= 100) {
    startTrial(s, prepState(s, meta, heirs));
    return null;
  }

  if (s.trial) {
    if (opt.safe && !failed) s.trial.safe += 1;
    s.trial.step += 1;
    if (s.trial.step < 3) return null;
    const safe = s.trial.safe;
    s.trial = null;
    s.season = 99; // 渡完劫，这一年就到头了
    delete s.flags.xa_guard;
    delete s.flags.xa_eyed;
    if (safe >= 2) {
      if (s.realm === REALMS.length - 1) return (s.over = 'up');
      s.realm += 1;
      s.x = 0;
      s.sense += SENSE_PER_REALM;
      s.flags['rose' + s.realm] = true;
      delete s.flags.jie_hurt;
      s.news = { type: 'rise', realm: realm(s).name, life: realm(s).life };
      s.last.after = `${s.last.after}\n\n三道劫过了${safe === 3 ? '三' : '两'}道。你成了${realm(s).name}，寿元到了${realm(s).life}。`;
      s.log?.lines.push(['渡劫', `三道劫过了${safe === 3 ? '三' : '两'}道，你成了${realm(s).name}。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `渡劫成了${realm(s).name}`, label: '', w: 3, rise: true });
    } else if (safe === 1) {
      s.x = 40;
      s.age += 8;
      apply(s, { d: -8 });
      s.news = { type: 'hurt' };
      s.flags.jie_hurt = true;
      s.last.after = `${s.last.after}\n\n三道劫只过了一道。你没死，可伤了根基，折了八年寿，修为也跌了一截。`;
      s.log?.lines.push(['渡劫', '三道劫只过了一道，重伤，折寿八年。']);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '渡劫失败，重伤折寿', label: '', w: 2.5 });
    } else return (s.over = 'jie');
    return null;
  }
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  return checkOver(s);
}

// 批完一张，进下一件事；这一年的事完了就过冬。返回结局键或 null
export function advance(s, cards, meta, heirs, rng = Math.random) {
  if (s.over) return s.over;
  if (!s.trial) s.season += 1;
  if (nextBeat(s, cards, meta, heirs, rng)) return null;
  return endYear(s, meta, heirs, rng);
}

// ---------- 渡劫 ----------
// 准备齐了几样：道心、破境丹、护法（和你亲近的弟子）
export function prepState(s, meta, heirs) {
  const guards = roster(s, meta, heirs).filter((d) => d.tie >= 2);
  return {
    full: s.x >= 100,
    heart: s.v.d >= HEART_OK,
    pill: s.pills > 0,
    guard: guards.length > 0,
    guardName: guards[0]?.name || '',
  };
}
// 现在去渡劫，三关过两关的把握（按稳妥的批语、一般的底数估）
export function trialChance(s, prep) {
  const base = 0.74 - TRIAL_HARD * s.realm + 0.05 * s.realm + ((s.relics || []).includes('shouzha') ? 0.06 : 0);
  const ps = [prep.heart, prep.pill, prep.guard].map((ok, i) => clamp(base + (ok ? PREP_BONUS : 0) + (i === 0 ? 0.2 * lean(s.v.d, 50) : 0.1 * lean(s.x, 50) - 0.05), 0.3, 0.97));
  const [a, b, c] = ps;
  return a * b * c + a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
}
export function startTrial(s, prep) {
  if (prep.pill) s.pills -= 1;
  s.trial = { step: 0, safe: 0, prep: { heart: prep.heart, pill: prep.pill, guard: prep.guard } };
  s.trialYear = true;
}

// ---------- 年末 ----------
export const MISHAPS = [
  { text: '有几个弟子觉得山上没奔头，收拾包袱下山了。', fx: { p: -3 } },
  { text: '库房的锁被撬了，丢了一匣灵石，没查出是谁。', fx: { l: -10 } },
  { text: '两个执事为了一块灵田吵翻了，各拉一帮人，门里冷了好一阵。', fx: { p: -2, d: -2 } },
  { text: '山下传青崖派的闲话，说你们掌门只顾自己修炼。上山的香客少了。', fx: { m: -5 } },
];
// 这一年过完：吃用、香火、拜师、岔子、冷落的弟子，然后长一岁。返回结局键或 null。
export function endYear(s, meta, heirs, rng = Math.random) {
  const log = (s.log ||= { before: snap(s), lines: [], notes: [], why: {} });
  const why = (log.why ||= {});
  // 吃用和香火
  const inc = INCOME(s.v.m), eat = Math.ceil(s.v.p / UPKEEP);
  apply(s, { l: inc - eat });
  why.l = `香火进账${inc * 10}，弟子吃用${eat * 10}`;
  if (s.v.l <= 0) { apply(s, { p: -2, d: -1 }); log.notes.push('库里没钱了，有两个弟子饿得下了山。'); }
  // 拜师的人
  if (s.v.l > 0 && (s.v.m >= 60 || (s.v.m >= RECRUIT && s.turn % 2 === 0))) { apply(s, { p: 1 }); why.p = '山下来了拜师的'; }
  // 名声淡去
  if (s.v.m > FAME_HOME) apply(s, { m: -1 });
  else if (s.v.m < FAME_HOME - 10) apply(s, { m: 1 });
  // 没人理事，就容易出岔子；名声大、家底厚更招人
  if (!s.trialYear && !s.steady) {
    const rule = (s.relics || []).includes('mengui');
    const risk = 0.12 + (s.v.m > 70 ? 0.1 : 0) + (s.v.l > 150 ? 0.1 : 0) - (rule ? 0.06 : 0);
    if (rng() < risk) {
      const m = R(rng, MISHAPS);
      apply(s, m.fx);
      log.notes.push(m.text);
    }
    if (s.act !== 'teach' && rng() < LOOSE * (rule ? 0.5 : 1)) {
      apply(s, { p: -2 });
      log.notes.push('这一年你没顾上门里的人，有两个弟子待不住，下山去了。');
    }
  }
  // 修为：不闭关也有一点
  if (!s.trialYear) apply(s, { x: PASSIVE * realm(s).rate });
  // 冷落久了的弟子会心寒，心寒透了就下山
  for (const d of roster(s, meta, heirs)) {
    meta.dis[d.id].age += 1;
    if (meta.dis[d.id].age >= REALMS[d.realm].life) {
      meta.dis[d.id].dead = meta.dis[d.id].gone = true;
      log.notes.push(`${d.name}寿元尽了，${cn2(meta.dis[d.id].age)}岁，走得很安静。`);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `送走了${d.name}`, label: '', w: 2 });
      continue;
    }
    if (s.npc === d.id) continue;
    s.neglect[d.id] = (s.neglect[d.id] || 0) + 1;
    if (s.neglect[d.id] >= 6) {
      s.neglect[d.id] = 0;
      s.aff[d.id] = (s.aff[d.id] || 0) - 1;
      if (s.aff[d.id] <= -3) { meta.dis[d.id].gone = true; log.notes.push(`${d.name}心寒了，留了封信，下山去了。`); }
      else log.notes.push(`你好些年没管${d.name}了，${d.name}跟你生分了些。`);
    }
  }
  s.turn += 1;
  s.age += 1;
  // 这一代的目标
  for (const g of s.goals || []) {
    if (!g.done && goalMet(s, meta, heirs, g)) {
      g.done = true;
      apply(s, { d: 4, m: 3 });
      log.notes.push(`做成了一件事：${g.name}。`);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: g.name, label: '', w: 2, goal: true });
    }
  }
  log.after = snap(s);
  s.phase = 'winter';
  s.card = null;
  s.pair = null;
  if (checkOver(s)) return s.over;
  if (s.age >= realm(s).life) return (s.over = 'old');
  return null;
}
// 冬天看完，进下一年
export function nextYear(s, cards, meta, heirs, rng = Math.random) {
  s.last = null;
  return startYear(s, cards, meta, heirs, rng);
}

// ---------- 这一代的目标 ----------
export function goalOptions(s, meta, heirs) {
  const R2 = REALMS[s.realm + 1];
  const p = Math.ceil((s.v.p + 12) / 5) * 5;
  const l = Math.ceil((s.v.l + 50) / 10) * 10;
  const m = Math.min(95, Math.ceil((s.v.m + 20) / 5) * 5);
  const list = [];
  if (R2) list.push({ id: 'realm', name: `寿尽前修成${R2.name}`, desc: `你现在是${realm(s).name}，寿元${realm(s).life}`, target: s.realm + 1 });
  else list.push({ id: 'realm', name: '飞升', desc: '青崖派要出一位真仙', target: 4 });
  list.push({ id: 'p', name: `弟子到${p}人`, desc: `现在${s.v.p}人`, target: p });
  list.push({ id: 'l', name: `库里攒到${l * 10}灵石`, desc: `现在${s.v.l * 10}`, target: l });
  list.push({ id: 'm', name: `名声到${m}`, desc: `现在${s.v.m}，${fameWord(s.v.m)}`, target: m });
  if (roster(s, meta, heirs).some((d) => d.realm === 0)) list.push({ id: 'pupil', name: '带出一个筑基的弟子', desc: '讲道能让弟子修为长进', target: 1 });
  return list;
}
function goalMet(s, meta, heirs, g) {
  if (g.id === 'realm') return s.realm >= g.target;
  if (g.id === 'p') return s.v.p >= g.target;
  if (g.id === 'l') return s.v.l >= g.target;
  if (g.id === 'm') return s.v.m >= g.target;
  if (g.id === 'pupil') return roster(s, meta, heirs).some((d) => d.realm >= g.target);
  return false;
}
export function setGoals(s, goals) {
  s.goals = goals.map((g) => ({ ...g, done: false }));
  s.phase = 'year';
}

// ---------- 传位 ----------
// 遗命：从名册里挑。前任器重的人更服众，道心更稳；再加一个外门弟子。
export function candidates(s, meta, heirs, outer, rng = Math.random) {
  if (s.over === 'san') return [];
  const list = roster(s, meta, heirs).filter((d) => d.tie > -3).map((d) => {
    const h = heirs[d.id];
    return { id: d.id, dao: h.dao, name: d.name, title: d.title, desc: d.desc, age: d.age, realm: d.realm, x: d.x, fx: { ...h.fx, d: (h.fx.d || 0) + clamp(d.tie * 3, -9, 9) }, aff: d.tie };
  });
  list.sort((a, b) => b.aff - a.aff || b.realm - a.realm || b.x - a.x);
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

// 临终留给下一代的东西（每代留一样，攒着传下去）
export const relicChoices = (meta) => Object.keys(RELICS).filter((k) => !(meta.relics || []).includes(k));
export function leaveRelic(meta, id) {
  if (RELICS[id] && !(meta.relics ||= []).includes(id)) {
    meta.relics.push(id);
    const h = meta.history[meta.history.length - 1];
    if (h) h.left = id;
  }
}

// 一代结束：记入族谱，把该传的东西传下去。门散了，这一脉就断了。
export function close(s, meta, cands) {
  const goals = (s.goals || []).filter((g) => g.done).map((g) => g.name);
  const life = (s.bio || []).slice().sort((a, b) => b.w - a.w).slice(0, 6).sort((a, b) => a.t - b.t || a.age - b.age);
  meta.history.push({ gen: s.gen, name: s.heir.name, years: s.turn, end: s.over, realm: s.realm, age: s.age, goals, dao: topDao(s), life });
  meta.gens = meta.history.length;
  if (NPC_IDS.includes(s.heir.id)) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  meta.lastEnd = s.over;
  const keep = s.over === 'up' ? 1.2 : 0.9;
  meta.sect = { l: s.v.l, p: Math.max(1, Math.round(s.v.p * keep)), m: s.v.m, pills: s.pills };
  meta.fallen = s.over === 'san';
  meta.clock = (meta.clock || 0) + s.turn;
  meta.seeds = { ...(s.seeds || {}) };
  meta.relics = [...(s.relics || [])];
  meta.history[meta.history.length - 1].relics = [...meta.relics];
  meta.pending = { end: s.over, cands };
}
