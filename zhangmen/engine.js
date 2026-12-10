// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
//
// 一年怎么过：
//   1. 年初安排三件事（闭关、讲道、下山、理事、炼丹），结果当场算好；
//   2. 这一年发生一件事：一张帖子，两句批语，成败看掌门自身；
//   3. 年末：弟子吃用、香火、拜师的人、没人管时出的岔子，然后长一岁。
// 修为圆满后可以准备渡劫：道心、破境丹、护法，备得越齐越稳。渡劫那一年只过三道劫。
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

// ---------- 年初的五件事 ----------
export const ACTIONS = {
  close: { name: '闭关' },
  teach: { name: '讲道', target: true },
  down: { name: '下山' },
  manage: { name: '理事' },
  pill: { name: '炼丹' },
};
export const PER_YEAR = 3;
export const PASSIVE = 2; // 不闭关也有的一点修为
export const CLOSE_X = 6; // 闭关一年的修为（再乘境界的快慢）
export const TEACH_X = 7; // 讲道一年，弟子修为（再乘资质）
export const PILL_COST = 20; // 两百灵石一炉
export const PILL_ODDS = 0.75;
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
  return { gens: 0, history: [], used: {}, flags: {}, served: [], pending: null, lastEnd: null, sect: null, fallen: false, dis: {} };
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
    sense: SENSE_START + (heir.realm || 0) * SENSE_PER_REALM,
    revealed: false,
    phase: 'goals', // goals → plan → event → end → plan …；渡劫：prep → trial → end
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
const val = (s, k) => (k === 'x' ? s.x : k === 'age' ? s.age : s.v[k]);

export function eligible(card, s, meta = {}, inTrial = false) {
  if ((card.trial !== undefined) !== inTrial) return false;
  // realms：劫卡只在这几个境界渡劫时出（0 炼气渡筑基劫 … 3 元婴渡飞升劫）
  if (card.realms && !card.realms.includes(s.realm)) return false;
  if (card.once && s.used[card.id]) return false;
  if (card.perReign && (s.usedReign || {})[card.id]) return false;
  const who = npcOf(card);
  // also：卡里讲到、但不是说话人的弟子，他当了掌门、已故或下山了，这张卡也不再出
  for (const w of [who, ...(card.also || [])]) if (w && (w === s.heir.id || (meta.served || []).includes(w) || meta.dis?.[w]?.gone)) return false;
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
    return pick(list.length ? list : cards.filter((c) => c.trial === s.trial.step && !c.realms && !c.req), rng, (c) => (c.realms || c.req ? 4 : 1));
  }
  const pool = cards.filter((c) => eligible(c, s, meta) && !s.recent.includes(c.id) && (!c.first || s.turn === 0));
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
  s.phase = s.trial ? 'trial' : 'event';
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
    out[k] = k === 'x' ? Math.round(dv * realm(s).rate) : k === 'p' ? dv : Math.round(dv * k0);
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

// ---------- 年初：安排三件事 ----------
// 年里各件事的说法。{n} 是讲道带的弟子。
const SAY = {
  close: ['后山石室里坐了三个月，丹田里那口气厚了一层。', '闭关到第二个月，你听得见松针落地的声音了。', '石室的灯添了九回油。你出关时，弟子说你瘦了。', '你在石室里把老掌门留下的那本心法从头又走了一遍。'],
  teach: ['{n}总算把第三式练顺了。夜里端了碗面来，说是谢师父。', '你给{n}讲了一夜的经，{n}听到天亮，一句没打盹。', '{n}问了一个你答不上来的问题。你想了三天，回去告诉了{n}。', '你陪{n}在后山喂了一个月的招，{n}的剑稳了。'],
  downL: ['你在山下三个镇子讲经，化回来一袋灵石。', '你替镇上的米行看了风水，掌柜塞了一包灵石。', '你帮一个商队驱了一路的山魈，领队付了酬金。'],
  downM: ['你替一个村子驱了狐祟。青崖的名字在山下传开了。', '你在州城的论道会上坐了半天，说了三句话，人都记住了。', '你一路走一路替人看病，没收钱，回山时身后跟着一串谢你的人。'],
  manage: ['你把三年的账从头理了一遍，找出两笔糊涂账。', '你带着弟子补了祖师堂的漏，又立了两条门规。', '你挨个找外门弟子说了话，有两个想下山的，又留了下来。'],
  pillOk: ['丹炉开了七天，出了一颗破境丹，成色不错。', '你守着丹炉熬了半个月，炉盖掀开，一颗圆溜溜的破境丹。'],
  pillBad: ['丹炉炸了。灵石白花了，丹房的屋顶也得修。', '火候差了一点，一炉药全成了焦炭。'],
};
export const planCost = (acts) => (acts.includes('pill') ? PILL_COST : 0);
export const closeGain = (s) => CLOSE_X * realm(s).rate; // 修为记小数，显示时取整

// 安排这一年：acts 是三件事的键，target 是讲道带的弟子 id。结果记进 s.log。
export function plan(s, acts, target, meta, heirs, rng = Math.random) {
  s.news = null;
  const before = { ...s.v, x: s.x, age: s.age, pills: s.pills };
  const log = { before, lines: [], taught: null, notes: [] };
  const add = (fx) => apply(s, fx);
  for (const a of acts) {
    if (a === 'close') {
      add({ x: closeGain(s) });
      log.lines.push(['闭关', R(rng, SAY.close)]);
    } else if (a === 'teach') {
      const h = heirs[target];
      const d = meta.dis[target];
      if (!h || !d) continue;
      const tb = { x: d.x, realm: d.realm, tie: s.aff[target] || 0 };
      d.x += Math.round(TEACH_X * (h.gift || 1) * (d.realm ? 0.6 : 1));
      if (d.x >= 100 && d.realm < 2) { d.realm += 1; d.x = 0; log.notes.push(`${h.name}突破了，成了${REALMS[d.realm].name}。`); }
      d.x = Math.min(d.x, 100);
      s.aff[target] = Math.min(4, (s.aff[target] || 0) + 1);
      s.neglect[target] = 0;
      log.taught = { id: target, name: h.name, title: h.title, before: tb, after: { x: d.x, realm: d.realm, tie: s.aff[target] } };
      log.lines.push(['讲道', R(rng, SAY.teach).replaceAll('{n}', h.name)]);
    } else if (a === 'down') {
      if (rng() < 0.6) { add({ l: 8 + Math.floor(rng() * 7) }); log.lines.push(['下山', R(rng, SAY.downL)]); }
      else { add({ m: 3 + Math.floor(rng() * 3) }); log.lines.push(['下山', R(rng, SAY.downM)]); }
    } else if (a === 'manage') {
      add({ l: 3 });
      log.lines.push(['理事', R(rng, SAY.manage)]);
    } else if (a === 'pill') {
      add({ l: -PILL_COST });
      if (rng() < PILL_ODDS) { s.pills += 1; log.lines.push(['炼丹', R(rng, SAY.pillOk)]); }
      else log.lines.push(['炼丹', R(rng, SAY.pillBad)]);
    }
  }
  log.acts = acts;
  log.moved = Object.fromEntries(Object.keys(s.v).filter((k) => s.v[k] !== before[k]).map((k) => [k, s.v[k] - before[k]]));
  s.log = log;
  s.phase = 'event';
}

// ---------- 这一年的事 ----------
export function choose(s, side, rng = Math.random) {
  const c = s.card;
  const opt = c[side];
  s.news = null;
  const failed = !!opt.fail && rng() >= odds(s, opt);
  const moved = apply(s, failed ? failFx(s, opt) : scaled(s, opt.fx));
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = clamp((s.aff[who] || 0) + n, -4, 4);
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  markUsed(s, c);
  s.card = null;
  s.last = { who: c.who, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined };
  if (s.log) s.log.event = { who: c.who, label: opt.label, failed };

  if (s.trial) {
    if (opt.safe && !failed) s.trial.safe += 1;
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
      s.log.lines.push(['渡劫', `三道劫过了${safe === 3 ? '三' : '两'}道。你成了${realm(s).name}，寿元到了${realm(s).life}。`]);
    } else if (safe === 1) {
      s.x = 40;
      s.age += 8;
      apply(s, { d: -8 });
      s.news = { type: 'hurt' };
      s.flags.jie_hurt = true;
      s.log.lines.push(['渡劫', '三道劫只过了一道。你没死，可伤了根基，折了八年寿，修为也跌了一截。']);
    } else return (s.over = 'jie');
    s.phase = 'end';
    return null;
  }
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  if (checkOver(s)) return s.over;
  s.phase = 'end';
  return null;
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
  const base = 0.74 - TRIAL_HARD * s.realm + 0.05 * s.realm;
  const ps = [prep.heart, prep.pill, prep.guard].map((ok, i) => clamp(base + (ok ? PREP_BONUS : 0) + (i === 0 ? 0.2 * lean(s.v.d, 50) : 0.1 * lean(s.x, 50) - 0.05), 0.3, 0.97));
  const [a, b, c] = ps;
  return a * b * c + a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
}
export function startTrial(s, prep) {
  if (prep.pill) s.pills -= 1;
  s.trial = { step: 0, safe: 0, prep: { heart: prep.heart, pill: prep.pill, guard: prep.guard } };
  s.log = { before: { ...s.v, x: s.x, age: s.age, pills: s.pills + (prep.pill ? 1 : 0) }, lines: [], taught: null, notes: [], acts: [] };
  s.phase = 'trial';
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
  const log = s.log || { before: { ...s.v, x: s.x, age: s.age, pills: s.pills }, lines: [], notes: [], acts: [] };
  const acts = log.acts || [];
  const trialYear = !acts.length;
  const why = (log.why = {});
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
  if (!trialYear && !acts.includes('manage')) {
    const risk = 0.15 + (s.v.m > 70 ? 0.1 : 0) + (s.v.l > 150 ? 0.1 : 0);
    if (rng() < risk) {
      const m = R(rng, MISHAPS);
      apply(s, m.fx);
      log.notes.push(m.text);
    }
  }
  // 掌门这一年既不讲道也不理事，没人管教，总有弟子待不住
  if (!trialYear && !acts.includes('manage') && !acts.includes('teach') && rng() < 0.6) {
    apply(s, { p: -2 });
    log.notes.push('这一年你没顾上门里的人，有两个弟子待不住，下山去了。');
  }
  // 修为：不闭关也有一点
  if (!trialYear) apply(s, { x: PASSIVE * realm(s).rate });
  // 冷落久了的弟子会心寒，心寒透了就下山
  for (const d of roster(s, meta, heirs)) {
    meta.dis[d.id].age += 1;
    if (log.taught?.id === d.id) continue;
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
    }
  }
  log.after = { ...s.v, x: s.x, age: s.age, pills: s.pills };
  s.phase = 'end';
  if (checkOver(s)) return s.over;
  if (s.age >= realm(s).life) return (s.over = 'old');
  return null;
}
// 年末看完，进下一年
export function nextYear(s) {
  s.log = null;
  s.phase = 'plan';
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
  s.phase = s.turn === 0 && !s.card ? 'plan' : s.phase;
}

// ---------- 传位 ----------
// 遗命：从名册里挑。前任器重的人更服众，道心更稳；再加一个外门弟子。
export function candidates(s, meta, heirs, outer, rng = Math.random) {
  if (s.over === 'san') return [];
  const list = roster(s, meta, heirs).filter((d) => d.tie > -3).map((d) => {
    const h = heirs[d.id];
    return { id: d.id, name: d.name, title: d.title, desc: d.desc, age: d.age, realm: d.realm, x: d.x, fx: { ...h.fx, d: (h.fx.d || 0) + clamp(d.tie * 3, -9, 9) }, aff: d.tie };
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

// 一代结束：记入族谱，把该传的东西传下去。门散了，这一脉就断了。
export function close(s, meta, cands) {
  const goals = (s.goals || []).filter((g) => g.done).map((g) => g.name);
  meta.history.push({ gen: s.gen, name: s.heir.name, years: s.turn, end: s.over, realm: s.realm, age: s.age, goals });
  meta.gens = meta.history.length;
  if (NPC_IDS.includes(s.heir.id)) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  meta.lastEnd = s.over;
  const keep = s.over === 'up' ? 1.2 : 0.9;
  meta.sect = { l: s.v.l, p: Math.max(1, Math.round(s.v.p * keep)), m: s.v.m, pills: s.pills };
  meta.fallen = s.over === 'san';
  meta.pending = { end: s.over, cands };
}
