// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
//
// 一年四季，每季一张案头（见下面“案头”一节）。下面是旧的说明，日常帖和故事帖现在都是案头上的“要事”：
//   春：案头两张日常帖（闭关、讲道、下山、理事、炼丹），挑一张亲自批，决定这一年主要干什么；
//   夏、秋：要紧的年份再来两件事，常常接着春天那件事（闭关时有人上门，下山路上出事）。两张挑一张，另一张交执事；
//   冬：最后一张帖子背面写这一年。太平年只批春天那张，或者几年一晃而过（照旧做去年那件事）。
// 修为圆满后有人来问何时渡劫；准备（道心、破境丹、护法）写在帖子上。去渡劫，这一年剩下的就是三道劫。
// 会要掌门命的：寿尽、渡劫失败、道心崩了入魔、某件冒险的事里遭难。弟子走光，青崖派就散了。
import { CHORES, FOLK } from './chores.js';

export const METERS = [
  { key: 'l', name: '灵石' },
  { key: 'p', name: '弟子' },
  { key: 'm', name: '名声' },
  { key: 'd', name: '道心' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1 },
  { name: '筑基', life: 90, rate: 0.55 },
  { name: '金丹', life: 120, rate: 0.3 },
  { name: '元婴', life: 150, rate: 0.195 },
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
export const RISE_NOTE = ['', '\n\n往后门里的屋子能修到二层；山下的人、别的门派，看青崖的眼光也要变了，会有新的人上门。', '\n\n屋子能修到三层了。你成了一方宗师，找上门来的事，比从前大得多。', '\n\n元婴的寿数长得看不到头。认得你小时候的人，一个个都没了。'];
export const HOARD = 100;
// 换代时留下的弟子：寿终正寝最稳，入魔、众叛、逼宫最伤；剩不到 FALL_BELOW 人，门就散了
export const KEEP = { up: 1.15, old: 0.88, jie: 0.75, mo: 0.6, 'r-0': 0.5, 'r-100': 0.6 };
export const FALL_BELOW = 15;
export const TURNOVER = 0.07; // 人总会走：每年学成、年老下山的比例
// 每季结账：弟子的月例、名声换来的香火、灵田的收成、屋子的修缮
export const SALARY = 0.06; // 每个弟子每季的月例（份，一份十灵石）
export const INCENSE = 0.035; // 每点名声每季的香火
export const bldSum = (meta) => Object.values(meta?.bld || {}).reduce((a, b) => a + b, 0);
export const pillCost = (meta) => Math.round(PILL_COST * (1 - 0.15 * bldLv(meta, 'dan')));
// 名声不经营，淡回到这里：门大、境界高，底子就高
export const fameHome = (s) => Math.round(20 + Math.min(s.v.p, 60) / 5 + s.realm * 8);
// 道心定修为：心不静，修不动
export const dMul = (s) => 0.6 + 0.7 * clamp(s.v.d, 0, 100) / 100;
export function seasonFlow(s, meta) {
  return { 香火: s.v.m * INCENSE + s.realm * 0.4, 月例: -s.v.p * SALARY * (1 + s.v.p / 100), 灵田: 1.5 * bldLv(meta, 'field'), 修缮: -0.3 * bldSum(meta) };
}
function settleSeason(s, meta) {
  const f = seasonFlow(s, meta);
  const net = Object.values(f).reduce((a, b) => a + b, 0) + (s.lAcc || 0);
  const whole = Math.trunc(net);
  s.lAcc = net - whole;
  const short = s.v.l + whole < 0;
  apply(s, { l: whole });
  const L = s.log;
  const acc = L ? (L.flow ||= {}) : {};
  for (const [k, v] of Object.entries(f)) acc[k] = (acc[k] || 0) + v;
  s.flowLast = Object.fromEntries(Object.entries(f).filter(([, v]) => Math.abs(v) >= 0.05).map(([k, v]) => [k, Math.round(v * 10)]));
  s.flowShort = 0;
  if (short) {
    // 发不出月例：人心散，名声也坏
    const n = Math.max(1, Math.round(s.v.p * 0.06));
    apply(s, { p: -n, d: -1, m: -2 });
    s.flowShort = n;
    L?.notes.push(`库里发不出月例，${n}个弟子下了山，山下也传开了。`);
  }
}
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
export const PILL_COST = 35; // 三百五十灵石一炉
export const BUSY = 0.35; // 一年里事多（春夏秋三张）的机会；有急事必定事多
export const QUIET = 0.5; // 事少的年份里，干脆一晃而过的机会
export const XMULT = 1.45; // 帖子上的修为（闭关）再乘这个
export const QUIET_CLOSE = 12; // 太平年照旧闭关的修为
export const LOOSE = 0.12; // 没人管的一年，弟子下山的机会
export const DELEGATE_ODDS = 0.12; // 执事办事，比你亲自批更容易砸
export const DAO = { ren: '仁', ying: '铁', jing: '算', yin: '隐' };
// 传家之物：剑让打斗更有把握，手札让渡劫稳一点，门规让门里少出岔子
export const RELICS = {
  jian: { name: '佩剑', desc: '打斗、比试更有把握，上门闹事的人少' },
  shouzha: { name: '修行手札', desc: '修炼快一成，渡劫每一关都稳一点' },
  mengui: { name: '一条门规', desc: '弟子少走四成，换代时少有人分家，门里少出岔子' },
};
export const WORLD_GAP = [30, 50]; // 江湖大事，隔几年一回
export const DAO_NAME = { ren: '仁厚', ying: '强硬', jing: '精明', yin: '避世' };
// 渡劫：三道劫各看一样准备。道心够了心魔那关稳，有丹天雷那关稳，有人护法外魔那关稳。
export const TRIAL_HARD = 0.13; // 境界越高，劫越难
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

export function newReign(heir = FIRST_HEIR, meta = newMeta(), rand = Math.random) {
  // 门派的家底一代代传下来；道心是掌门自己的
  const v = { ...START, ...(meta.sect ? { l: meta.sect.l, p: meta.sect.p, m: meta.sect.m } : {}), d: START.d };
  // 新掌门不得人心（和前任不亲，或是外头来的），又走一批
  let split = null;
  if (meta.sect && heir.id !== 'you') {
    const k = heir.aff == null ? 0.9 : heir.aff <= 0 ? 0.85 : 1;
    v.p = Math.max(1, Math.round(v.p * k));
    // 分家：有长老不服新掌门，带着自己的人另立门户
    const bad = ['mo', 'r-0', 'r-100', 'jie'].includes(meta.lastEnd);
    const odds = 0.15 + (bad ? 0.2 : 0) + (heir.aff == null || heir.aff <= 0 ? 0.15 : 0) - (heir.stew ? 0.12 : 0) - ((meta.relics || []).includes('mengui') ? 0.15 : 0);
    if (rand() < odds) { const n = Math.round(v.p * (0.3 + rand() * 0.15)); v.p = Math.max(1, v.p - n); split = n; }
  }
  for (const [k, dv] of Object.entries(upgradeFx(heir.fx) || {})) if (k in v) v[k] = clamp(v[k] + dv, k === 'p' ? 1 : 0, CAP[k]);
  return {
    split,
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
    goals: [],
    dao: { ren: 0, ying: 0, jing: 0, yin: 0, ...(heir.dao ? { [heir.dao]: 2 } : {}) },
    seeds: { ...(meta.seeds || {}) },
    clock0: meta.clock || 0,
    relics: [...(meta.relics || [])],
    world: null,
    bio: [],
    season: 0,
    act: null, // 这一年亲自做了什么（日常帖里 go 的那句）
    npc: null, // 讲道带的弟子
    steady: false,
    desk: [], // 这一季案头上的事
    deskIdx: null,
    ledger: [],
    cost: 0, // 这一季亲手批了多少（少修多少）
    seen: {}, // 这一年亲手管过的弟子
    yearSeals: 0,
    backlog: [], // 闭关时压着的要事
    retreatPending: null,
    out: null,
    choreRecent: [],
    steward: { ...STEWARD0, ...(meta.steward || {}) },
    trialYear: false,
    sense: SENSE_START + (heir.realm || 0) * SENSE_PER_REALM,
    revealed: false,
    phase: 'desk', // desk 案头 → ledger 季末交代 → desk …；out 出关；trial 渡劫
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
  // ago：req.has 里的记号要设下至少这么多年，才出
  if (q.ago && !(q.has || []).every((f) => absYear(s) - (s.seeds?.['@' + f]?.at ?? -1e9) >= q.ago)) return false;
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
  if (q.stew && !q.stew.includes(s.steward?.id || 'qian')) return false;
  if (q.stewXp && !cmp(s.steward?.xp || 0, q.stewXp)) return false;
  if (q.stewPow && !cmp(stewPow(s), q.stewPow)) return false;
  if (q.feng && fengOf(meta) !== q.feng) return false;
  if (q.bld && !Object.entries(q.bld).every(([k, r]) => cmp(bldLv(meta, k), r))) return false;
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
  const pool = cards.filter((c) => !c.act && !c.world && !c.newyear && eligible(c, s, meta) && !s.recent.includes(c.id) && (!c.first || s.turn === 0) && !(exclude || []).includes(c.id));
  const firsts = pool.filter((c) => c.first);
  if (firsts.length) {
    const spec = (c) => (c.req?.prev ? 2 : 0) + (c.req?.heir && !c.req.heir.includes('you') ? 2 : 0) + (c.req?.gens ? 1 : 0);
    const top = Math.max(...firsts.map(spec));
    return pick(firsts.filter((c) => spec(c) === top), rng);
  }
  const urgent = pool.filter((c) => c.urgent);
  const from = urgent.length ? urgent : pool.length ? pool : cards.filter((c) => !c.act && !c.newyear && !c.once && !c.first && !c.req && c.trial === undefined && !npcOf(c));
  return pick(from, rng, (c) => (c.echo ? 10 : c.req?.act ? 8 : c.req?.dis || c.req?.relic ? 5 : c.weight || (c.req ? 3 : 1)));
}
// 日常帖：两张不同的事
function dailyPool(s, cards, meta) {
  return cards.filter((c) => c.act && c.act !== 'trial' && !c.world && !s.recent.includes(c.id) && eligible(c, s, meta)
    && !(c.act === 'pill' && s.v.l < pillCost(meta)));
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
    // 第三、四句批语：卡上 more，或者 after 里的 m0、m1
    const more = [...(c.more || [])];
    for (const k of Object.keys(a).filter((k) => /^m\d+$/.test(k)).sort()) more[Number(k.slice(1))] = merge(more[Number(k.slice(1))] || {}, a[k]);
    const out = { ...card, left: upgradeOpt(merge(c.left, a.left)), right: upgradeOpt(merge(c.right, a.right)) };
    if (more.length) out.more = more.filter(Boolean).map(upgradeOpt);
    return out;
  });
}

export function scaled(s, fx) {
  const out = {};
  const k0 = mult(s);
  for (const [k, dv] of Object.entries(fx || {})) {
    if (!dv) continue;
    out[k] = k === 'x' ? dv * realm(s).rate * XMULT : k === 'p' ? dv : Math.round(dv * k0);
  }
  return out;
}
export function effects(s, side) {
  return scaled(s, optOf(s.card, side).fx);
}
const lean = (v, mid, span = mid) => clamp((v - mid) / span, -1, 1);
// 渡劫时每道劫各看一样准备
function prepBonus(s) {
  if (!s.trial) return 0;
  const p = s.trial.prep || {};
  return ([p.heart, p.pill, p.guard][s.trial.step] ? PREP_BONUS : 0) + (s.trial.bonus || 0);
}
export function odds(s, opt) {
  if (!opt.fail) return 1;
  let p = (opt.fail.odds ?? BASE_ODDS) + (s.trial ? prepBonus(s) - TRIAL_HARD * s.realm : 0);
  const k = opt.kind;
  if (s.trial && (s.relics || []).includes('shouzha')) p += 0.06;
  if (k === 'fight') p += 0.07 * s.realm + 0.1 * lean(s.x, 50) - 0.05 + ((s.relics || []).includes('jian') ? 0.1 : 0);
  else if (k === 'talk') p += 0.2 * lean(s.v.m, 50);
  else if (k === 'money') p += 0.2 * lean(s.v.l, 50);
  else if (k === 'people') p += 0.2 * lean(s.v.p, 35);
  else if (k === 'mind') p += 0.05 * s.realm + 0.2 * lean(s.v.d, 50);
  return Math.round(clamp(p, 0.3, 0.97) * 100) / 100;
}
export const isRisky = (opt) => !!opt.fail && (opt.fail.odds ?? BASE_ODDS) < RISKY_BELOW;
const failFx = (s, opt) => Object.fromEntries(Object.entries(scaled(s, opt.fail.fx)).map(([k, v]) => [k, Math.round(v * FAIL_SCALE)]));
export function outcomes(s, side) {
  const opt = optOf(s.card, side);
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

// ---------- 案头 ----------
// 一年四季，每季案头摆六到九件事：一两件“要事”（写好的故事帖，三四种批法），其余是一行字的庶务。
// 亲手批一件，就少修炼一分；没批的交给执事，执事照自己的脾气办，办得多了越来越熟。
// 修为满了要闭关渡劫：闭关几年，这几年全归执事，攒下的要事等你出关。
export const SEASONS = ['春', '夏', '秋', '冬'];
export const SEASON_X = 3; // 一季全交给执事，能修的修为（再乘境界的系数）
export const CHORE_COST = 0.5; // 亲手批一件庶务，少修的
export const STORY_COST = 1; // 亲手批一件要事，少修的
export const RETREAT_X = 8; // 闭关一年的修为
export const STEWARD0 = { id: 'qian', name: '钱伯', dao: 'jing', xp: 0 };
export const ZHOU = { id: 'zhou', name: '周账房', dao: 'jing', xp: 0 };
// 门里的屋子：每处 0–3 级，传代
export const BLD = {
  dan: { name: '丹房', desc: '每层每年一成多几率出一颗破境丹，炼丹便宜一成半' },
  cang: { name: '藏经阁', desc: '每层修炼快一成二' },
  gate: { name: '山门', desc: '每层少出岔子，弟子少走一成半' },
  field: { name: '灵田', desc: '每层每季收十五灵石' },
};
export const bldLv = (meta, k) => (meta?.bld || {})[k] || 0;
// 门风：你和执事一年年的批法积出来的
export const FENG_NAME = { jing: '精打细算', ren: '厚道', ying: '强横', yin: '清静' };
export function addFeng(meta, dao, w = 1) {
  if (!meta || !dao || !FENG_NAME[dao]) return;
  const f = (meta.feng ||= { jing: 0, ren: 0, ying: 0, yin: 0 });
  f[dao] = (f[dao] || 0) + w;
}
export function fengOf(meta) {
  const e = Object.entries(meta?.feng || {}).sort((a, b) => b[1] - a[1]);
  if (!e.length || e[0][1] < 10 || e[0][1] < (e[1]?.[1] || 0) * 1.4) return null;
  return e[0][0];
}
// 门史：一年记一行
function chron(s, meta, text) {
  if (!meta || !text) return;
  (meta.chron ||= []).push({ g: s.gen, n: s.heir.name, y: s.turn + 1, a: s.age, t: text });
  if (meta.chron.length > 800) meta.chron.splice(0, meta.chron.length - 800);
}
// 这一季全交出去能修多少（藏经阁加成）
export const deskGain = (s, meta) => Math.max(0, SEASON_X - (s.cost || 0)) * realm(s).rate * (1 + 0.12 * bldLv(meta, 'cang')) * dMul(s) * ((s.relics || []).includes('shouzha') ? 1.1 : 1);
const baseSteward = (meta) => (meta?.qianGone ? { ...ZHOU, xp: meta.stewardXp?.zhou || 0 } : { ...STEWARD0, xp: meta?.stewardXp?.qian || 0 });
// 执事卸任：钱伯是告老，弟子是换回原来的
export function stewardOut(s, meta) {
  const st = s.steward || {};
  (meta.stewardXp ||= {});
  if (st.id === 'qian') { meta.qianGone = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '钱伯告老还乡', label: '', w: 2.5 }); }
  else if (st.id && st.id !== 'zhou') meta.stewardXp[st.id] = st.xp || 0;
  s.steward = baseSteward(meta);
}
// 亲手批了精明省钱的那句：钱进了账，心里也亏了一点
function stingy(s, opt, moved, big = false) {
  const f = opt.fx || {};
  if (opt.dao !== 'jing' || !(f.l > 0) || f.d < 0 || f.p < 0 || f.m < 0) return moved;
  const n = big && opt.fx.l >= 6 ? 2 : 1;
  const e = apply(s, { d: -n });
  if (e.d) moved.d = (moved.d || 0) + e.d;
  return moved;
}
// 执事的威望：交给他的事越多越高，你亲手批的多就降。高了会先替你批，弟子执事会成接班人选
export const stewPow = (s) => s.steward?.pow || 0;
export const powWord = (s) => { const p = stewPow(s); return p < 20 ? '' : p < 45 ? '有些威望' : p < 65 ? '门里都听他的' : '大权在握'; };
const bumpPow = (s, n) => { if (s.steward) s.steward.pow = clamp((s.steward.pow || 0) + n, 0, 100); };
export const STEWARD_DAO = { jing: '精明：省灵石，也凉人心', ren: '仁厚：肯花钱，人心暖', ying: '强硬：立威，也树敌', yin: '避世：少生事，也少进项' };
const STEWARD_ORDER = { jing: ['jing', 'yin', 'ying', 'ren'], ren: ['ren', 'yin', 'jing', 'ying'], ying: ['ying', 'jing', 'ren', 'yin'], yin: ['yin', 'jing', 'ren', 'ying'] };
export const stewardSkill = (s) => Math.min(1, (s.steward?.xp || 0) / 150);
export const stewardWord = (s) => { const k = stewardSkill(s); return k < 0.2 ? '生手' : k < 0.5 ? '渐熟' : k < 0.9 ? '老练' : '滴水不漏'; };
export const optKeys = (c) => ['left', 'right', ...(c.more || []).map((_, i) => 'm' + i)];
export const optOf = (c, k) => (/^m\d+$/.test(k) ? (c.more || [])[Number(k.slice(1))] : c[k]);

// 修为满了：执事来问闭关几年
const ASK = {
  id: 'ask', who: '执事 · 后山石室', hook: '修为满了', brief: '闭关渡劫', urgentAsk: true,
  text: '掌门修为已到圆满，再往上就是破境的关口。石室打扫过了。您闭关这几年，门里的庶务我照旧办；要紧的事我不敢替您拿主意，只能先压着，等您出关。',
  heart: '执事心里也怕：您一闭就是好几年，万一出不来，这满山的人往哪儿去？',
  left: { label: '闭关三年', retreat: 3, dao: 'ying', fx: {}, after: '你进了石室。门在身后合上，外头的事，这三年都与你无关了。' },
  right: { label: '闭关七年', retreat: 7, dao: 'yin', fx: {}, after: '你进了石室。七年，够一个外门弟子长成大人。' },
  more: [
    { label: '闭关十五年，不破不出', retreat: 15, dao: 'yin', fx: {}, after: '你进了石室，吩咐执事：十五年内，天塌下来也别叫你。' },
    { label: '门里离不开，今年先不闭', dao: 'ren', fx: {}, after: '你把这个念头压了下去。修为是满了，可寿数不等人。' },
  ],
};
export const retreatBonus = (years) => (years >= 15 ? 0.08 : years >= 7 ? 0.04 : 0);

function freshLog(s) { return { before: snap(s), lines: [], notes: [], why: {} }; }

// 新的一年
export function startYear(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.log = freshLog(s);
  s.act = null;
  s.npc = null;
  s.steady = false;
  s.trialYear = false;
  s.seen = {};
  s.yearSeals = 0;
  s.world = null;
  s.season = 0;
  s.out = null;
  // 江湖大事：到了年份，这一年春夏秋各一件
  if (meta.worldNext == null) meta.worldNext = absYear(s) + 20 + Math.floor(rng() * 15);
  if (absYear(s) >= meta.worldNext) {
    const ids = [...new Set(cards.filter((c) => c.world && c.step === 0 && eligible(c, s, meta)).map((c) => c.world))].filter((w) => !(meta.worldDone || []).includes(w));
    meta.worldNext = absYear(s) + WORLD_GAP[0] + Math.floor(rng() * (WORLD_GAP[1] - WORLD_GAP[0]));
    if (ids.length) { s.world = ids[Math.floor(rng() * ids.length)]; (meta.worldDone ||= []).push(s.world); }
  }
  s.nyCard = s.turn > 0 ? newYearCard(s, cards, meta, rng) : null;
  return openDesk(s, cards, meta, heirs, rng, chores);
}

// 开年大事：过完年，开春头一件。一半是议修屋子，一半是开年的大事帖
const BUILD_AFTER = {
  dan: ['柴房边垒起一间砖屋，泥炉换了铜炉。看炉的弟子把药名一样样贴在墙上。', '丹房添了药房和铜鼎，炉火日夜不熄，山腰上飘着药香。', '后山地火引进了石殿，丹房成了青崖最热的地方，外派的人闻着味就来打听。'],
  cang: ['旧屋里钉起一排书架，樟木箱里的经卷总算见了光。', '书架加了两层，又盖了半间阁楼，弟子们抢着来抄经。', '三层经楼落成，顶层是静室。你在里面坐了一夜，比在石室里还清明。'],
  gate: ['山门前立起石门，添了门房。外人上山，总算有人先拦一拦。', '百级石阶修到山腰，牌楼上刻着青崖二字，远远就看得见。', '护山大阵布成那天，山门外起了一层薄雾，生人走进来就转回原处。'],
  field: ['荒坡开出五亩梯田，头一季的灵稻长得稀，可总归是自家的。', '石渠引来了山泉，又开了五亩，秋收时伙房的米缸第一回装满。', '田边埋下聚灵石，一年三熟，钱伯算账时手都在抖。'],
};
const BUILD_COST = [20, 50, 120]; // 两百、五百、一千二灵石
// 境界越高，屋子能修得越高：炼气只能修一层，筑基两层，金丹以上三层
export const bldCap = (s) => Math.min(3, (s.realm || 0) + 1);
function newYearCard(s, cards, meta, rng) {
  const ups = Object.keys(BLD).filter((k) => bldLv(meta, k) < bldCap(s) && BUILD_COST[bldLv(meta, k)] <= s.v.l - 6);
  const pool = cards.filter((c) => c.newyear && eligible(c, s, meta) && !s.recent.includes(c.id));
  const useBuild = ups.length && (!pool.length || rng() < 0.45);
  if (!useBuild) return pool.length ? pick(pool, rng) : null;
  const pickK = ups.slice().sort(() => rng() - 0.5).slice(0, 3);
  const opt = (k, i) => {
    const lv = bldLv(meta, k);
    const cost = BUILD_COST[lv];
    return { label: `修${BLD[k].name}（${['一', '二', '三'][lv]}层）`, kind: 'money', dao: ['ying', 'ren', 'yin'][i] || 'ying', up: k, fx: { l: -cost }, after: BUILD_AFTER[k][lv] + `（${BLD[k].desc}。）` };
  };
  const os = pickK.map(opt);
  const lines = pickK.map((k) => `${BLD[k].name}${bldLv(meta, k) ? '眼下是' + ['', '一', '二', '三'][bldLv(meta, k)] + '层' : '还没修'}`).join('，');
  return {
    id: 'ny_build', who: '执事 · 开年议事', newyear: true, hook: '今年动不动土', brief: '开年议修屋子',
    text: `正月初五，执事把今年的账摊在你案上：${lines}。库里的钱只够动一处，动了哪处，这一年门里就围着哪处转。也可以一处都不动，钱留着过日子。`,
    heart: '执事心里早有主意，只是这种事，他得听掌门一句话。',
    left: os[0], right: os[1] || { label: '今年不动土', kind: 'money', dao: 'jing', fx: { l: 2 }, after: '钱留在库里。弟子们有些失望，可这一年的饭碗是满的。' },
    more: [...os.slice(2), ...(os[1] ? [{ label: '今年不动土', kind: 'money', dao: 'jing', fx: { l: 2 }, after: '钱留在库里。弟子们有些失望，可这一年的饭碗是满的。' }] : [])],
  };
}

// 一季的案头
export function openDesk(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.phase = 'desk';
  s.card = null;
  s.last = null;
  s.choreDGain = 0;
  s.deskIdx = null;
  s.cost = 0;
  s.ledger = [];
  s.retreatPending = null;
  s.seasonBefore = snap(s);
  s.choreIdx = null;
  roster(s, meta, heirs);
  checkSteward(s, meta, heirs);
  const items = [];
  const has = (c) => items.some((it) => it.card?.id === c.id);
  const add = (c) => { if (c && !has(c)) items.push({ k: 'story', card: c, done: null }); };
  if (s.season === 0 && s.nyCard) { items.push({ k: 'story', card: s.nyCard, done: null, ny: true }); s.nyCard = null; }
  while ((s.backlog || []).length && items.length < 3) add(s.backlog.shift());
  if (s.season === 0 && s.x >= 100) add(ASK);
  if (s.turn === 0 && s.season === 0 && !s.bio.length) { const c = draw(s, cards, rng, meta); if (c.first) add(c); }
  if (s.world && s.season < 3) {
    const list = cards.filter((c) => c.world === s.world && c.step === s.season && eligible(c, s, meta));
    if (list.length) add(pick(list, rng, (c) => (c.req ? 4 : 1)));
  }
  let want = 1 + (rng() < 0.45 ? 1 : 0);
  for (let k = 0; k < 6 && items.length < want + (items.length ? 1 : 0) && items.length < 3; k++) {
    const daily = dailyPool(s, cards, meta).filter((c) => !has(c));
    const c = daily.length && rng() < (s.season === 0 ? 0.5 : 0.3) ? pick(daily, rng) : draw(s, cards, rng, meta, items.map((it) => it.card.id));
    if (c && !c.first) add(c);
    if (items.length >= want) break;
  }
  for (const ch of (s.dueNext || []).splice(0)) items.push({ k: 'chore', ch, done: null });
  const n = Math.max(3, 6 + Math.floor(rng() * 3) - items.length);
  const pre = stewPow(s) >= 55 ? Math.min(0.5, (stewPow(s) - 45) / 80) : 0;
  for (const ch of pickChores(s, meta, heirs, rng, chores, n)) {
    const it = { k: 'chore', ch, done: null };
    if (pre && !ch.due && !ch.isEsc && !ch.id.startsWith('recruit') && rng() < pre) {
      const o = stewardPick(s, ch.opts);
      it.done = { by: 'steward', pre: true, label: o.label, res: o.res, moved: runChore(s, ch, o, meta, heirs) };
      addFeng(meta, o.dao, 1);
    }
    items.push(it);
  }
  s.desk = items;
  return s;
}

// 挑几件庶务，填好人名
export function pickChores(s, meta, heirs, rng, chores, n) {
  const ros = roster(s, meta, heirs);
  const recent = (s.choreRecent ||= []);
  const feng = fengOf(meta);
  const ok = chores.filter((t) => (!t.s || t.s.includes(s.season)) && (!t.realm || s.realm >= t.realm) && (!t.dis || ros.length)
    && !Object.entries(t.need || {}).some(([k, r]) => !cmp(s.v[k], r))
    && (!t.feng || t.feng === feng)
    && (!t.lv || (t.lv <= bldCap(s) && s.v.l > BUILD_COST[t.lv - 1]))
    && (!t.bld || Object.entries(t.bld).every(([k, r]) => cmp(bldLv(meta, k), r) && (!t.lv || bldLv(meta, k) === t.lv - 1))));
  const wt = (t) => (t.feng ? 4 : t.lv ? 2.5 : t.bld ? 1.5 : t.due ? 0.6 : 1);
  // 像一副牌：没见过的先出，全见过一轮再洗牌
  const shown = new Set(meta.choreSeen ||= []);
  let fresh = ok.filter((t) => !shown.has(t.id) && !recent.includes(t.id));
  if (fresh.length < n) {
    const keep = new Set(ok.map((t) => t.id));
    meta.choreSeen = meta.choreSeen.filter((id) => !keep.has(id));
    fresh = ok.filter((t) => !recent.includes(t.id));
  }
  const pool = (fresh.length >= n ? fresh : ok).slice();
  // 开春总有人来拜师
  const isRec = (t) => t.id === 'recruit' || t.id.startsWith('recruit_');
  const recs = s.season === 0 ? ok.filter(isRec) : [];
  let pin = -1;
  if (recs.length) {
    const unseen = recs.filter((t) => !shown.has(t.id));
    const from = unseen.length ? unseen : recs;
    const r = from[Math.floor(rng() * from.length)];
    for (let k = pool.length - 1; k >= 0; k--) if (isRec(pool[k])) pool.splice(k, 1);
    pool.unshift(r);
    pin = 0;
  } else for (let k = pool.length - 1; k >= 0; k--) if (isRec(pool[k])) pool.splice(k, 1);
  const out = [];
  while (out.length < n && pool.length) {
    let j = 0;
    if (!(out.length === 0 && pin >= 0)) {
      let x = rng() * pool.reduce((a, t) => a + wt(t), 0);
      for (j = 0; j < pool.length - 1; j++) { x -= wt(pool[j]); if (x < 0) break; }
    }
    const t = pool.splice(j, 1)[0];
    const d = t.dis ? ros[Math.floor(rng() * ros.length)] : null;
    const name = FOLK_PICK(rng);
    const fill = (x) => String(x || '').replaceAll('{dis}', d?.name || '').replaceAll('{name}', name);
    const inst = (u) => ({ id: t.id, dis: d?.id || null, cat: t.cat || 'rule', who: fill(u.who || t.who), text: fill(u.text), scene: fill(u.scene || u.text), heart: u.heart ? fill(u.heart) : '', opts: u.opts.map((o) => ({ ...o, fx: Object.keys(o.fx || {}).length ? o.fx : EMPTY_FX[o.dao] || { d: 1 }, label: fill(o.label), res: fill(o.res) })) });
    const ch = inst(t);
    if (t.feng) ch.feng = t.feng;
    if (t.due && t.esc) { ch.due = true; ch.esc = { ...inst(t.esc), id: t.id + '_esc', isEsc: true }; }
    out.push(ch);
    recent.unshift(t.id);
    meta.choreSeen.push(t.id);
  }
  s.choreRecent = recent.slice(0, 48);
  return out;
}
// 没写数值的批语，按脾气补一点小变化，免得交代里看着什么都没发生
const EMPTY_FX = { jing: { l: 1 }, ren: { p: 1, l: -1 }, ying: { m: 1 }, yin: { d: 1, m: -1 } };
const FOLK_PICK = (rng) => FOLK[Math.floor(rng() * FOLK.length)];

// 亲手批一件庶务
export function sealChore(s, i, k, meta, heirs) {
  const it = s.desk[i];
  if (!it || it.k !== 'chore' || it.done) return null;
  const o = it.ch.opts[k];
  const moved = stingy(s, o, runChore(s, it.ch, o, meta, heirs, true));
  if (o.dao && s.dao) s.dao[o.dao] += (DAO_W[o.dao] || 1) * 0.4;
  addFeng(meta, o.dao, 1);
  if (it.ch.dis) s.seen[it.ch.dis] = true;
  s.cost += CHORE_COST;
  s.yearSeals = (s.yearSeals || 0) + 1;
  it.done = { by: 'you', label: o.label, res: o.res, moved };
  return it.done;
}
function runChore(s, ch, o, meta, heirs, mine = false) {
  // 执事办的事，长不到也伤不到你的道心
  const { d: dd = 0, ...rest } = scaled(s, o.fx);
  if (!mine && dd < 0) { s.stewD = (s.stewD || 0) + dd / 8; if (s.stewD <= -1) { rest.d = -1; s.stewD += 1; } }
  // 庶务养道心有个限度：一季里亲手批庶务，道心最多长 2
  const own = scaled(s, o.fx);
  if (mine && own.d > 0) { const room = Math.max(0, 2 - (s.choreDGain || 0)); own.d = Math.min(own.d, room); s.choreDGain = (s.choreDGain || 0) + own.d; if (!own.d) delete own.d; }
  // 执事经手的进项，到库里总要打个折扣
  if (!mine && rest.l > 0) rest.l = Math.round(rest.l * 0.75);
  const moved = apply(s, mine ? own : rest);
  if (ch.dis && o.aff) s.aff[ch.dis] = clamp((s.aff[ch.dis] || 0) + o.aff, -4, 4);
  if (ch.dis && o.tx && meta && heirs) teach(s, meta, heirs, ch.dis, o.tx, s.log?.notes || []);
  if (o.up && meta) buildUp(s, meta, o.up);
  return moved;
}
function buildUp(s, meta, k) {
  if (!BLD[k]) return;
  const b = (meta.bld ||= {});
  if ((b[k] || 0) >= 3) return;
  b[k] = (b[k] || 0) + 1;
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${BLD[k].name}修到了${['', '一', '二', '三'][b[k]]}层`, label: '', w: 1.8 });
}
// 执事批庶务：照脾气挑
function stewardPick(s, opts) {
  const order = STEWARD_ORDER[s.steward?.dao] || STEWARD_ORDER.jing;
  for (const d of order) { const o = opts.find((x) => x.dao === d); if (o) return o; }
  return opts[0];
}

// 打开一件庶务
export function openChore(s, i) {
  const it = s.desk?.[i];
  if (!it || it.k !== 'chore' || it.done) return null;
  s.choreIdx = i;
  s.revealed = false;
  return it.ch;
}
export function closeChore(s) { s.choreIdx = null; s.revealed = false; }

// 换执事：钱伯，或者名册上的弟子。换人从生手做起；各人攒下的经验记着
export function stewardList(s, meta, heirs) {
  const base = meta.qianGone ? { id: 'zhou', name: '周账房', title: '账房', dao: 'jing', desc: '钱伯带出来的徒弟，算盘打得没师父响。' }
    : { id: 'qian', name: '钱伯', title: '老执事', dao: 'jing', desc: '跟过三代掌门的老账房。' };
  return [base,
    ...roster(s, meta, heirs).map((d) => ({ id: d.id, name: d.name, title: d.title, dao: heirs[d.id]?.dao || 'ren', desc: d.desc }))];
}
export function setSteward(s, meta, heirs, id) {
  const st = s.steward || { ...STEWARD0 };
  if (st.id === id) return st;
  const c = stewardList(s, meta, heirs).find((x) => x.id === id);
  if (!c) return st;
  const xps = (meta.stewardXp ||= {});
  xps[st.id || 'qian'] = st.xp || 0;
  // 撤下一个大权在握的弟子执事，他心里不痛快
  if (stewPow(s) >= 45 && st.id && !['qian', 'zhou'].includes(st.id) && s.aff) s.aff[st.id] = clamp((s.aff[st.id] || 0) - 1, -4, 4);
  s.steward = { id: c.id, name: c.name, dao: c.dao, xp: ['qian', 'zhou'].includes(c.id) ? xps[c.id] || 0 : 0, pow: 0 };
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${c.name}当了执事`, label: '', w: 0.8 });
  return s.steward;
}
// 执事是弟子：走了、死了、接了班，就换回钱伯
export function checkSteward(s, meta, heirs) {
  const st = s.steward;
  if (!st || !st.id) { s.steward = baseSteward(meta); return; }
  if (st.id === 'qian' && meta.qianGone) { s.steward = baseSteward(meta); return; }
  if (['qian', 'zhou'].includes(st.id)) return;
  if (!stewardList(s, meta, heirs).some((x) => x.id === st.id)) s.steward = baseSteward(meta);
}

// 打开一件要事
export function openStory(s, i) {
  const it = s.desk[i];
  if (!it || it.k !== 'story' || it.done) return null;
  s.card = it.card;
  s.deskIdx = i;
  s.revealed = false;
  return s.card;
}
// 看完要事的结果，回到案头
export function backToDesk(s) {
  s.choreIdx = null;
  s.last = null;
  s.card = null;
  s.deskIdx = null;
  s.phase = 'desk';
}

// 这一季批完：剩下的交执事，算修为，记交代。冬天连这一年一起结。返回结局键或 null
export function endSeason(s, cards, meta, heirs, rng = Math.random, opts = {}) {
  s.choreIdx = null;
  for (const it of s.desk || []) {
    if (it.done) continue;
    if (it.k === 'chore' && it.ch.due && it.ch.esc) {
      it.done = { by: 'steward', label: '压着', res: '执事做不了这个主，只好压着。拖到下一季，事情大了。', moved: {}, held: true };
      (s.dueNext ||= []).push(it.ch.esc);
      continue;
    }
    if (it.k === 'chore') {
      const o = stewardPick(s, it.ch.opts);
      addFeng(meta, o.dao, 1);
      it.done = { by: 'steward', label: o.label, res: o.res, moved: runChore(s, it.ch, o, meta, heirs) };
    } else if (it.card.id === 'ask') {
      it.done = { by: 'steward', label: '压着', res: '执事不敢替你定闭关的事，帖子压回了案头。', moved: {} };
    } else if (it.card.urgent || it.card.echo || it.card.world || it.card.first) {
      // 要紧的事，执事办也得办
      const d = delegate(s, it.card, rng, meta, heirs);
      it.done = { by: 'steward', label: d.label || '挡下了', res: d.after, moved: d.moved, failed: d.failed };
    } else {
      const d = delegate(s, it.card, rng, meta, heirs);
      it.done = { by: 'steward', label: d.label || '挡下了', res: d.after, moved: d.moved, failed: d.failed };
    }
    s.steward.xp += 1;
  }
  for (const it of s.desk || []) bumpPow(s, it.done?.by === 'you' ? -0.4 : 0.3);
  const gain = deskGain(s, meta);
  s.seasonX = apply(s, { x: gain }).x || 0;
  settleSeason(s, meta);
  s.phase = 'ledger';
  if (s.over) return s.over;
  if (opts.retreat) return null;
  if (s.season === 3) return endYear(s, meta, heirs, rng);
  return checkOver(s);
}
// 交代看完：下一季，或者下一年
export function nextSeason(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  if (s.season >= 3) return startYear(s, cards, meta, heirs, rng, chores);
  s.season += 1;
  return openDesk(s, cards, meta, heirs, rng, chores);
}

// 闭关：这一季剩下的交执事，之后几年都由执事代管。出关时给一份清单。
export function retreat(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  const years = s.retreatPending?.years || 1;
  s.retreatPending = null;
  endSeason(s, cards, meta, heirs, rng, { retreat: true });
  const R = { years: 0, want: years, from: s.age, before: snap(s), count: 0, lines: [], notes: [], kept: [] };
  s.retreating = true;
  for (let y = 0; y < years && !s.over; y++) {
    if (y > 0) { s.log = freshLog(s); s.season = 0; s.act = null; s.npc = null; s.seen = {}; s.yearSeals = 0; }
    s.act = 'close';
    for (let q = y === 0 ? s.season + 1 : 0; q < 4; q++) {
      s.season = q;
      settleSeason(s, meta);
      for (const ch of pickChores(s, meta, heirs, rng, chores, 5)) { runChore(s, ch, stewardPick(s, ch.opts), meta, heirs); R.count += 1; s.steward.xp += 1; }
      if (rng() < 0.6) {
        const c = draw(s, cards, rng, meta);
        if (!c || c.first) continue;
        if ((c.urgent || c.echo || c.world || c.once) && (s.backlog ||= []).length < 3 && !s.backlog.some((b) => b.id === c.id)) {
          s.backlog.push(c);
          s.recent = [c.id, ...s.recent].slice(0, RECENT);
          R.kept.push(c);
        } else {
          const d = delegate(s, c, rng, meta, heirs);
          R.count += 1;
          s.steward.xp += 1;
          R.lines.push(`${c.brief || short(c.who) + '的事'}：执事批了“${d.label || '挡下了'}”${d.failed ? '，没办好' : ''}。`);
        }
      }
    }
    apply(s, { x: RETREAT_X * realm(s).rate });
    endYear(s, meta, heirs, rng);
    R.notes.push(...s.log.notes);
    R.years += 1;
  }
  s.retreating = false;
  R.after = snap(s);
  R.trial = s.x >= 100 && !s.over;
  R.bonus = retreatBonus(years);
  s.out = R;
  s.phase = 'out';
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `闭关${years}年`, label: '', w: years >= 7 ? 1.5 : 0.6 });
  return s.over || null;
}
// 出关以后：修为满了就渡劫，否则回案头过新的一年
export function leaveRetreat(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  const R = s.out;
  s.out = null;
  if (R?.trial) {
    startTrial(s, prepState(s, meta, heirs), R.bonus);
    s.phase = 'trial';
    s.card = draw(s, cards, rng, meta);
    s.revealed = false;
    return 'trial';
  }
  startYear(s, cards, meta, heirs, rng, chores);
  return null;
}
const short = (who) => String(who || '').split(' · ')[0];

// 日常帖（act）交给执事：执事替你推了
function delegate(s, c, rng, meta, heirs) {
  markUsed(s, c);
  if (c.act) return { label: '今年没空', after: '执事替你回了：掌门今年抽不开身。', moved: {} };
  // 原来两句带记号的（故事链），执事只在这两句里挑，免得链子断掉
  const chain = ['left', 'right'].some((k) => c[k]?.set || c[k]?.unset);
  const keys = (chain ? ['left', 'right'] : optKeys(c)).filter((k) => { const o = optOf(c, k); return o && !o.end && !o.trial && !o.retreat && !o.stewOut; });
  const order = STEWARD_ORDER[s.steward?.dao] || STEWARD_ORDER.jing;
  let side = null;
  for (const d of order) { side = keys.find((k) => optOf(c, k).dao === d); if (side) break; }
  if (!side && c.skip) {
    const moved = apply(s, scaled(s, c.skip.fx));
    return { label: '挡下了', after: c.skip.after || '', moved };
  }
  side ||= keys.length ? keys[Math.floor(rng() * keys.length)] : 'left';
  const opt = optOf(c, side);
  const failed = !!opt.fail && rng() >= odds(s, opt) - DELEGATE_ODDS * (1 - stewardSkill(s));
  // 执事办事，修为和道心都长不到你身上
  const { x: _x, d: _d, ...fx } = failed ? failFx(s, opt) : scaled(s, opt.fx);
  const moved = apply(s, fx);
  for (const f of [].concat(opt.set || [])) { s.flags[f] = true; if (s.seeds && f.startsWith('c_')) s.seeds['@' + f] = { at: absYear(s) }; }
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  aftermath(s, c, opt, meta, heirs);
  addFeng(meta, opt.dao, 1);
  return { label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', failed, moved };
}

// 讲道：弟子长修为
function teach(s, meta, heirs, id, gain, notes) {
  const h = heirs[id];
  const d = meta.dis[id];
  if (!h || !d) return;
  d.x += Math.round(gain * (h.gift || 1) * (d.realm ? 0.6 : 1));
  if (d.x >= 100 && d.realm < 2) { d.realm += 1; d.x = 0; notes.push(`${h.name}突破了，成了${REALMS[d.realm].name}。`); }
  d.x = Math.min(d.x, 100);
  s.neglect[id] = 0;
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
  const opt = optOf(c, side);
  s.news = null;
  const failed = !!opt.fail && rng() >= odds(s, opt);
  const moved = apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx));
  if (!failed && c.trial === undefined) stingy(s, opt, moved, true);
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = clamp((s.aff[who] || 0) + n, -4, 4);
  for (const f of [].concat(opt.set || [])) { s.flags[f] = true; if (s.seeds && f.startsWith('c_')) s.seeds['@' + f] = { at: absYear(s) }; }
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  if (opt.dao && s.dao && opt.dao in s.dao) s.dao[opt.dao] += DAO_W[opt.dao] || 1;
  if (c.id !== 'ask') addFeng(meta, opt.dao, 1.5);
  if (opt.stewXp && s.steward) s.steward.xp = Math.max(0, (s.steward.xp || 0) + opt.stewXp);
  if (opt.stewPow) bumpPow(s, opt.stewPow);
  if (opt.stewOut && meta) stewardOut(s, meta);
  if (opt.up && meta) buildUp(s, meta, opt.up);
  if (c.id !== 'ask') markUsed(s, c);
  const npc0 = npcOf(c);
  if (npc0 && s.seen) s.seen[npc0] = true;
  s.card = null;
  s.last = { who: c.who, text: c.text, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined, act: c.act || null, go: !!opt.go };
  if (s.bio && c.id !== 'ask') remember(s, c, opt, failed);
  aftermath(s, c, opt, meta, heirs);
  // 案头上的这件要事批完了
  const it = s.deskIdx != null ? s.desk?.[s.deskIdx] : null;
  if (it && !s.trial) {
    it.done = { by: 'you', label: opt.label, res: s.last.after, moved, failed };
    s.cost += STORY_COST;
    s.yearSeals = (s.yearSeals || 0) + 1;
  }
  if (opt.retreat) s.retreatPending = { years: opt.retreat };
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

  if (s.trial) {
    // 稳妥的批语也只是把握大些：境界越高越难，准备齐了、闭关久了稳一点
    if (opt.safe && !failed) { if (rng() < stepOdds(s, s.trial.prep || {}, s.trial.step, s.trial.bonus || 0)) s.trial.safe += 1; else { s.last.shaken = true; s.last.failed = true; s.last.after = `${s.last.after || ''}\n\n念头是对的，可这一关的劫力太重，你没扛住。`; } }
    s.trial.step += 1;
    if (s.trial.step < 3) return null;
    const safe = s.trial.safe;
    s.trial = null;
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
      s.last.after = `${s.last.after}\n\n三道劫过了${safe === 3 ? '三' : '两'}道。你成了${realm(s).name}，寿元到了${realm(s).life}。${RISE_NOTE[s.realm] || ''}`;
      s.log?.lines.push(['渡劫', `三道劫过了${safe === 3 ? '三' : '两'}道，你成了${realm(s).name}。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `渡劫成了${realm(s).name}`, label: '', w: 3, rise: true });
    } else if (safe === 1) {
      s.x = 20;
      s.age += 10;
      apply(s, { d: -10 });
      s.news = { type: 'hurt' };
      s.flags.jie_hurt = true;
      s.last.after = `${s.last.after}\n\n三道劫只过了一道。你没死，可伤了根基，折了十年寿，修为跌回了两成。`;
      s.log?.lines.push(['渡劫', '三道劫只过了一道，重伤，折寿十年。']);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '渡劫失败，重伤折寿', label: '', w: 2.5 });
    } else return (s.over = 'jie');
    return null;
  }
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  return checkOver(s);
}

// 批完一张，进下一件事；这一年的事完了就过冬。返回结局键或 null
// 渡劫中：批完一道，下一道
export function nextTrial(s, cards, meta, rng = Math.random) {
  s.last = null;
  s.card = draw(s, cards, rng, meta);
  s.revealed = false;
  return s.card;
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
// 每一关选了稳妥的批语，过关的把握
export function stepOdds(s, prep, i, bonus = 0) {
  const ok = [prep.heart, prep.pill, prep.guard][i];
  const base = 0.82 - TRIAL_HARD * s.realm + ((s.relics || []).includes('shouzha') ? 0.05 : 0) + bonus + (ok ? PREP_BONUS : -0.06);
  const lean2 = i === 0 ? 0.15 * lean(s.v.d, 50) : 0.08 * lean(s.x, 50);
  return clamp(base + lean2, 0.3, 0.96);
}
// 现在去渡劫，三关过两关的把握（假定每关都选稳妥的）
export function trialChance(s, prep, bonus = 0) {
  const [a, b, c] = [0, 1, 2].map((i) => stepOdds(s, prep, i, bonus));
  return a * b * c + a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
}
export function buyPill(s, meta) {
  const c = pillCost(meta);
  if (s.v.l < c) return false;
  apply(s, { l: -c });
  s.pills = (s.pills || 0) + 1;
  return true;
}
export function startTrial(s, prep, bonus = 0) {
  if (prep.pill) s.pills -= 1;
  s.trial = { step: 0, safe: 0, bonus, prep: { heart: prep.heart, pill: prep.pill, guard: prep.guard } };
  s.trialYear = true;
}

// ---------- 年末的几条规矩（endYear 和顶上的数字说明共用） ----------
export const DAN_DROP = 0.12; // 丹房每层每年出一颗破境丹的机会
const hasRelic = (s, k) => (s.relics || []).includes(k);
// 今年冬天有没有人来拜师：库里得有钱；名声过 60 每年来，过 30 隔年来
export const recruitNow = (s) => s.v.l > 0 && (s.v.m >= 60 || (s.v.m >= RECRUIT && s.turn % 2 === 0));
// 每年学成、年老下山的比例：道心低走得多，山门、门规留人
export const turnoverRate = (s, meta) => TURNOVER * (s.v.d < 30 ? 1.5 : s.v.d > 70 ? 0.7 : 1) * (1 - 0.15 * bldLv(meta, 'gate')) * (hasRelic(s, 'mengui') ? 0.6 : 1);
// 一年出岔子的机会：名声太低太高、家底太厚都招事；执事熟、山门、门规、佩剑压事
export const mishapRisk = (s, meta) => (0.12 - (hasRelic(s, 'jian') ? 0.04 : 0) + (s.v.m < 20 ? 0.08 : 0) + (s.v.m > 70 ? 0.1 : 0) + (s.v.l > 150 ? 0.1 : 0) + (s.retreating ? 0.06 : 0)) * (1 - 0.5 * stewardSkill(s)) * (1 - 0.12 * bldLv(meta, 'gate')) - (hasRelic(s, 'mengui') ? 0.06 : 0);
// 一年亲手批不到六件，没人管的弟子走两个的机会
export const looseRisk = (s) => LOOSE * (1 - 0.6 * stewardSkill(s)) * (hasRelic(s, 'mengui') ? 0.5 : 1);
// 家大业大：库里过一千，多出的每年花掉一成五
export const hoardLoss = (l) => (l > HOARD ? Math.ceil((l - HOARD) * 0.15) : 0);
// 名声一年淡一点，往 fameHome 回
export const fameDrift = (s) => { const fh = fameHome(s); return s.v.m > fh ? -1 : s.v.m < fh - 8 ? 1 : 0; };
// 某一类批语，眼下比平常多几成把握（和 odds 里的算法一样）
export const kindLean = (s, k) => (k === 'talk' ? 0.2 * lean(s.v.m, 50) : k === 'money' ? 0.2 * lean(s.v.l, 50) : k === 'people' ? 0.2 * lean(s.v.p, 35) : k === 'mind' ? 0.05 * s.realm + 0.2 * lean(s.v.d, 50) : 0);

// ---------- 顶上的数字：每年怎么变、眼下有什么好处坏处 ----------
// 只是照现在的样子往前推一年，不算你批帖子、随机的岔子。灵石用内部单位（一份十块），显示时再乘十。
const pct = (v) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
const ling = (v) => Math.round(v * 10);
export function statInfo(s, meta, heirs = null) {
  const v = s.v;
  const flow = seasonFlow(s, meta);
  const seasonNet = Object.values(flow).reduce((a, b) => a + b, 0);
  const out = {};
  // 灵石
  {
    const parts = Object.entries(flow).filter(([, x]) => Math.abs(x) >= 0.05).map(([name, x]) => ({ name, perYear: x * 4 }));
    const lose = hoardLoss(v.l + seasonNet * 4);
    if (lose) parts.push({ name: '家大业大', perYear: -lose });
    const left = seasonNet < 0 ? Math.floor(v.l / -seasonNet) : null;
    const mo = kindLean(s, 'money');
    out.l = {
      now: v.l, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        `月例每季${ling(-flow.月例)}，香火每季${ling(flow.香火)}${left != null ? `；照这样，库里还够${left}季` : ''}`,
        `理财、花钱的批语，把握${pct(mo)}（${v.l < 50 ? '库里越空越没底气' : '库里五百以上，越多越有底气'}）`,
        v.l > HOARD ? `库里过了${HOARD * 10}：多出的每年花掉一成五，今年约${ling(hoardLoss(v.l))}` : `库里过${HOARD * 10}，多出的部分每年要花掉一成五`,
        v.l > 150 ? `家底过${1500}，招人惦记：出岔子的机会+10%` : `家底过1500会招人惦记，出岔子的机会+10%`,
        v.l <= 0 ? '库里空了：没人来拜师，月例发不出就有弟子下山' : `发不出月例时，走掉约${Math.max(1, Math.round(v.p * 0.06))}个弟子，名声−2、道心−1`,
      ],
      how: '庶务、要事里的批语，修屋子、炼丹都花灵石；灵田能多收。',
    };
  }
  // 弟子
  {
    const rec = v.l > 0 ? (v.m >= 60 ? 1 : v.m >= RECRUIT ? 0.5 : 0) : 0;
    const tr = turnoverRate(s, meta);
    const parts = [];
    if (rec) parts.push({ name: rec === 1 ? '拜师（每年一人）' : '拜师（隔年一人）', perYear: rec });
    parts.push({ name: '学成、年老下山', perYear: -v.p * tr });
    const pe = kindLean(s, 'people');
    const keep = Math.round(v.p * KEEP.old);
    out.p = {
      now: v.p, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        `每季月例每人${(SALARY * (1 + v.p / 100) * 10).toFixed(1)}灵石，共${ling(-flow.月例)}；人越多，每人越贵`,
        `用人、管人的批语，把握${pct(pe)}（以三十五人为准）`,
        `每年走${(tr * 100).toFixed(1)}%（道心${v.d < 30 ? '低于30，×1.5' : v.d > 70 ? '高于70，×0.7' : '平常，×1'}${bldLv(meta, 'gate') ? `，山门×${(1 - 0.15 * bldLv(meta, 'gate')).toFixed(2)}` : ''}${hasRelic(s, 'mengui') ? '，门规×0.6' : ''}）`,
        `一年亲手批不到六件，有${Math.round(looseRisk(s) * 100)}%的机会再走两个`,
        `门大名声底子也高：名声会淡回${fameHome(s)}`,
        `换代时，寿终正寝约留下${keep}人；少于${FALL_BELOW}人门就散了${v.p < 25 ? '（眼下已经危险）' : ''}`,
      ],
      how: '庶务里收人、赶人，要事的批语；名声高了有人来拜师。',
    };
  }
  // 名声
  {
    const fh = fameHome(s);
    const dm = fameDrift(s);
    const parts = dm ? [{ name: dm < 0 ? `淡回${fh}` : `回升到${fh - 8}以上`, perYear: dm }] : [];
    const ta = kindLean(s, 'talk');
    out.m = {
      now: v.m, perYear: dm, parts,
      none: dm ? '' : `名声在${fh - 8}到${fh}之间，不会自己涨落`,
      effects: [
        `香火每季${ling(flow.香火)}灵石（每点名声每季${(INCENSE * 10).toFixed(2)}）`,
        v.m >= 60 ? '每年冬天有人来拜师' : v.m >= RECRUIT ? `隔年有人来拜师（到60每年来）` : `没人来拜师（到${RECRUIT}隔年来，到60每年来）`,
        `交涉、说情的批语，把握${pct(ta)}`,
        v.m < 20 ? '名声低于20：出岔子的机会+8%' : v.m > 70 ? '名声高于70：招人眼红，出岔子的机会+10%' : '名声在20到70之间，不额外招事',
        `不经营会淡回${fh}（弟子多、境界高，底子就高）`,
      ],
      how: '要事、庶务的批语；做成这一代的目标名声+3。',
    };
  }
  // 道心
  {
    const mi = kindLean(s, 'mind');
    const tr = v.d < 30 ? 1.5 : v.d > 70 ? 0.7 : 1;
    let trial = '';
    if (heirs) {
      const p = prepState(s, meta, heirs);
      const a = stepOdds(s, p, 0);
      const b = stepOdds(s, { ...p, heart: !p.heart }, 0);
      trial = `渡劫心魔那关：把握${Math.round(a * 100)}%${p.heart ? `（道心不到${HEART_OK}只剩${Math.round(b * 100)}%）` : `（道心到${HEART_OK}能到${Math.round(b * 100)}%）`}`;
    }
    out.d = {
      now: v.d, perYear: 0, parts: [],
      none: '道心不会自己涨落，只看你的批法',
      effects: [
        `修炼速度×${dMul(s).toFixed(2)}（道心100时×1.30，0时×0.60）`,
        trial || `渡劫心魔那关：道心${HEART_OK}以上才稳`,
        `心性、定力的批语，把握${pct(mi)}`,
        `弟子流失×${tr}${v.d < 30 ? '（低于30，人心散）' : v.d > 70 ? '（高于70，人心定）' : '（30到70之间）'}`,
        v.d <= 25 ? `道心只剩${v.d}，到0就入魔，这一代就完了` : '道心到0就入魔，这一代就完了',
      ],
      how: '亲手批的事最养道心，也最伤道心；执事替你办的伤不太到你。精明省钱的批语会凉一点心。做成目标+4，渡劫重伤−10。',
    };
  }
  // 修为
  {
    const g = deskGain({ ...s, cost: 0 }, meta) * 4;
    const R = realm(s);
    const left = Math.max(0, 100 - s.x);
    out.x = {
      now: Math.floor(s.x), perYear: g, parts: [{ name: '事都交执事，一年最多', perYear: g }],
      years: s.x >= 100 ? 0 : g > 0 ? Math.ceil(left / g) : null,
      effects: [
        `${R.name}修得${R.rate === 1 ? '最快' : `慢，只有炼气的${Math.round(R.rate * 100)}%`}；道心×${dMul(s).toFixed(2)}${bldLv(meta, 'cang') ? `，藏经阁×${(1 + 0.12 * bldLv(meta, 'cang')).toFixed(2)}` : ''}${hasRelic(s, 'shouzha') ? '，手札×1.1' : ''}`,
        `亲手批一件庶务少修${CHORE_COST}分工夫，一件要事少修${STORY_COST}分（一季共${SEASON_X}分）`,
        `闭关一年另加${Math.round(RETREAT_X * R.rate * 10) / 10}`,
        s.x >= 100 ? '修为圆满，可以闭关渡劫了' : `修满100就能闭关渡劫；寿元还剩${R.life - s.age}年`,
      ],
      how: '每季交给执事的事越多，修得越多；有的批语也加修为。',
    };
  }
  return out;
}
// 背包：破境丹和传家之物
export function bagInfo(s, meta, heirs = null) {
  const p = heirs ? prepState(s, meta, heirs) : { heart: s.v.d >= HEART_OK, pill: (s.pills || 0) > 0, guard: false };
  const withP = stepOdds(s, { ...p, pill: true }, 1);
  const noP = stepOdds(s, { ...p, pill: false }, 1);
  const tWith = trialChance(s, { ...p, pill: true });
  const tNo = trialChance(s, { ...p, pill: false });
  const dn = bldLv(meta, 'dan');
  const pill = {
    n: s.pills || 0, cost: pillCost(meta),
    effects: [
      `渡劫时天雷那关服下：这一关把握${Math.round(withP * 100)}%，没有丹${Math.round(noP * 100)}%`,
      `照现在算，三关过两关：有丹约${Math.round(tWith * 100)}%，没丹约${Math.round(tNo * 100)}%`,
      `一次渡劫只吃一颗；境界越高，劫越难（每升一境各关−${Math.round(TRIAL_HARD * 100)}%）`,
      dn ? `丹房${dn}层：每年有${Math.round(DAN_DROP * dn * 100)}%的机会白得一颗，炼丹便宜${Math.round(15 * dn)}%` : '修了丹房，每年有机会白得一颗，炼丹也便宜',
    ],
  };
  const relics = (s.relics || []).filter((k) => RELICS[k]).map((k) => ({ id: k, name: RELICS[k].name, desc: RELICS[k].desc, effects: RELIC_FX[k] || [] }));
  return { pill, relics };
}
// 传家之物的实际数字（和 odds、mishapRisk、turnoverRate、deskGain、stepOdds 里一致）
const RELIC_FX = {
  jian: ['打斗、比试的批语把握+10%', '每年出岔子的机会−4%'],
  shouzha: ['修炼×1.1', '渡劫每一关把握+5%（险招+6%）'],
  mengui: ['弟子流失×0.6', '每年出岔子的机会−6%', '没人管时走人的机会减半', '换代时分家的机会−15%'],
};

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
  // 一年的进出（每季已经结过）
  const F = log.flow || {};
  why.l = Object.entries(F).filter(([, v]) => Math.abs(v) >= 0.05).map(([k, v]) => `${k}${v > 0 ? '进' : '出'}${Math.round(Math.abs(v) * 10)}`).join('，');
  // 拜师的人
  if (recruitNow(s)) { apply(s, { p: 1 }); why.p = '山下来了拜师的'; }
  // 人总会走：学成下山的、老了回乡的，每年少六分
  { const e = s.v.p * turnoverRate(s, meta); const n = Math.floor(e) + (rng() < e % 1 ? 1 : 0); if (n) { apply(s, { p: -n }); why.p = (why.p ? why.p + '，' : '') + `${n}人学成或年老下山`; } }
  // 名声淡去
  { const dm = fameDrift(s); if (dm) apply(s, { m: dm }); }
  // 没人理事，就容易出岔子；名声大、家底厚更招人
  // 执事越熟，门里越少出岔子；闭关的年份没人镇着，岔子多些
  if (!s.trialYear && !s.steady) {
    if (rng() < mishapRisk(s, meta)) {
      const m = R(rng, MISHAPS);
      apply(s, m.fx);
      log.notes.push(m.text);
    }
    if ((s.yearSeals || 0) < 6 && rng() < looseRisk(s)) {
      apply(s, { p: -2 });
      log.notes.push('这一年你没顾上门里的人，有两个弟子待不住，下山去了。');
    }
  }
  // 家大业大：库里存过一千，多出的部分每年要花掉一成五（打点、人情、被人惦记）
  if (s.v.l > HOARD) { const lose = hoardLoss(s.v.l); apply(s, { l: -lose }); why.l += `，家大业大花销${lose * 10}`; }
  const dn = bldLv(meta, 'dan');
  if (dn && rng() < DAN_DROP * dn) { s.pills = (s.pills || 0) + 1; log.notes.push('丹房今年出了一颗破境丹。'); }
  bumpPow(s, -1);
  // 门风慢慢淡
  for (const k of Object.keys(meta.feng || {})) meta.feng[k] *= 0.9;
  // 门史：这一年最要紧的一件
  const yb = (s.bio || []).filter((b) => b.t === s.turn).sort((a, b) => b.w - a.w)[0];
  if (yb) chron(s, meta, `${yb.who ? yb.who + '：' : ''}${yb.brief}${yb.label ? `，批“${yb.label}”` : ''}`);
  // 冷落久了的弟子会心寒，心寒透了就下山
  for (const d of roster(s, meta, heirs)) {
    meta.dis[d.id].age += 1;
    if (meta.dis[d.id].age >= REALMS[d.realm].life) {
      meta.dis[d.id].dead = meta.dis[d.id].gone = true;
      log.notes.push(`${d.name}寿元尽了，${cn2(meta.dis[d.id].age)}岁，走得很安静。`);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `送走了${d.name}`, label: '', w: 2 });
      continue;
    }
    if (s.npc === d.id || s.seen?.[d.id]) { s.neglect[d.id] = 0; continue; }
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
  s.card = null;
  if (checkOver(s)) return s.over;
  if (s.age >= realm(s).life) return (s.over = 'old');
  return null;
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
  // 当了多年执事、门里都听他的弟子，自然是接班人选
  const st = s.steward;
  for (const d of list) if (st && st.id === d.id && (st.pow || 0) >= 40) {
    d.stew = true;
    d.desc = `当了多年执事，门里都听${d.name}的。` + d.desc;
    d.fx = { ...d.fx, p: (d.fx.p || 0) + 4, l: (d.fx.l || 0) + 6 };
  }
  list.sort((a, b) => (b.stew ? 1 : 0) - (a.stew ? 1 : 0) || b.aff - a.aff || b.realm - a.realm || b.x - a.x);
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
  // 换代是青崖最虚的时候：老掌门怎么走的，决定多少人留下；人太少就撑不起门户
  const keep = KEEP[s.over] ?? 0.7;
  const p2 = Math.max(0, Math.round(s.v.p * keep));
  meta.sect = { l: Math.round(s.v.l * 0.8), p: Math.max(1, p2), m: s.v.m, pills: s.pills };
  meta.lost = Math.max(0, s.v.p - p2);
  meta.fallen = s.over === 'san' || p2 < FALL_BELOW;
  meta.clock = (meta.clock || 0) + s.turn;
  meta.seeds = { ...(s.seeds || {}) };
  meta.relics = [...(s.relics || [])];
  meta.steward = { ...s.steward };
  meta.history[meta.history.length - 1].relics = [...meta.relics];
  meta.pending = { end: s.over, cands };
}
