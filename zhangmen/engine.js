// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
// 三项宗门数值两头都会死；修为只管往上攒，攒满渡劫；寿元到头就老死。
export const METERS = [
  { key: 'l', name: '灵石', glyph: '石' },
  { key: 'r', name: '人心', glyph: '人' },
  { key: 'm', name: '名望', glyph: '名' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1 },
  { name: '筑基', life: 120, rate: 0.85 },
  { name: '金丹', life: 200, rate: 0.75 },
  { name: '元婴', life: 320, rate: 0.65 },
];
// 宗门里有名有姓、可能接班的弟子。卡牌的 who 以这些名字开头时，该弟子当了掌门或已故就不再出现。
export const NPC = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song' };
const NPC_IDS = Object.values(NPC);
// 传给下一代的记号：欠债、结仇、盟约、旧人旧事
export const CARRY = ['loan', 'refused_ty', 'vassal', 'ty_war', 'ty_won', 'fox', 'zu_alive', 'search_zu', 'lied_xueyi', 'gave_xueyi', 'kept_genius', 'deeds', 'heng_wed', 'shen_gone'];

const RECENT = 12; // 最近出过的卡，暂不重复
// 难度：宗门数值变化乘 SCALE；在位第 AGING_FROM 年起每年再加一点，越老越难
export const SCALE = 1.45;
export const AGING_FROM = 20;
export const AGING_STEP = 0.015;
export const PASSIVE = 3; // 每年自己打坐涨的修为
export const SENSE_START = 3;
export const SENSE_PER_REALM = 2;
// 成败：普通批语也有小概率办砸；标“险”的批语底数低。实际把握还看掌门的本事：
// fight 打斗看境界和修为，talk 交涉看名望，money 钱事看灵石，people 用人看人心，mind 心性看境界和修为。
export const BASE_ODDS = 0.88;
export const RISKY_BELOW = 0.8;
export const FAIL_SCALE = 0.8; // 失败时的变化打折，免得到处办砸把人逼死
export const SETTLE = 1; // 每过一年，三项数值各往 50 回这么多：时间会平息怨气，也会花掉余钱

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const year = (s) => s.turn + 1;
export const realm = (s) => REALMS[s.realm];
export const mult = (s) => SCALE * (1 + Math.max(0, s.turn - AGING_FROM) * AGING_STEP);
export const npcOf = (card) => card.npc || Object.entries(NPC).find(([n]) => card.who.startsWith(n))?.[1] || null;

export const FIRST_HEIR = { id: 'you', name: '', title: '', age: 32, realm: 0, x: 20, fx: {} };

export function newMeta() {
  return { gens: 0, history: [], used: {}, flags: {}, served: [], pending: null, lastEnd: null };
}

export function newReign(heir = FIRST_HEIR, meta = newMeta()) {
  const v = { l: 50, r: 50, m: 50 };
  for (const [k, dv] of Object.entries(heir.fx || {})) v[k] = clamp(v[k] + dv, 15, 85);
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

// 把后续剧情（after、成败分支）并进卡牌
export function withAfter(cards, after) {
  const merge = (o, a) => (a ? { ...o, ...a, fail: o.fail || a.fail ? { ...(o.fail || {}), ...(a.fail || {}) } : undefined } : o);
  return cards.map((c) => {
    const a = after[c.id];
    if (!a) return c;
    return { ...c, left: merge(c.left, a.left), right: merge(c.right, a.right) };
  });
}

function scaled(s, fx) {
  const out = {};
  const k0 = mult(s);
  for (const [k, dv] of Object.entries(fx || {})) {
    if (!dv) continue;
    out[k] = k === 'x' ? Math.round(dv * realm(s).rate) : Math.round(dv * k0);
  }
  return out;
}
// 真实的变化量（给神识显示用，也是 choose 实际用的数）。有成败的批语，bad 是失败时的变化，odds 是成功的概率。
export function effects(s, side) {
  return scaled(s, s.card[side].fx);
}
export function odds(s, opt) {
  if (!opt.fail) return 1;
  let p = opt.fail.odds ?? BASE_ODDS;
  const lean = (v) => (v - 50) / 50;
  const k = opt.kind;
  // 成败看自身：打斗看境界和修为，交涉看名望，钱事看灵石，用人看人心，心性看境界和修为
  if (k === 'fight') p += 0.07 * s.realm + 0.1 * lean(s.x) - 0.05;
  else if (k === 'talk') p += 0.2 * lean(s.v.m);
  else if (k === 'money') p += 0.2 * lean(s.v.l);
  else if (k === 'people') p += 0.2 * lean(s.v.r);
  else if (k === 'mind') p += 0.07 * s.realm + 0.12 * lean(s.x) - 0.05;
  return Math.round(clamp(p, 0.3, 0.97) * 100) / 100;
}
export const isRisky = (opt) => !!opt.fail && (opt.fail.odds ?? BASE_ODDS) < RISKY_BELOW;
export function outcomes(s, side) {
  const opt = s.card[side];
  const bad = opt.fail ? Object.fromEntries(Object.entries(scaled(s, opt.fail.fx)).map(([k, v]) => [k, Math.round(v * FAIL_SCALE)])) : null;
  return { ok: scaled(s, opt.fx), bad, odds: odds(s, opt) };
}

function gainX(s, dv) {
  s.x = clamp(s.x + dv, 0, 100);
}

// 选择左/右。返回结局键，没死则 null。s.news 记下突破、重伤等要告诉玩家的事。
export function choose(s, side, rng = Math.random) {
  const c = s.card;
  const opt = c[side];
  s.news = null;
  const failed = !!opt.fail && rng() >= odds(s, opt);
  const before = { ...s.v, x: s.x };
  for (let [k, dv] of Object.entries(scaled(s, failed ? opt.fail.fx : opt.fx))) {
    if (failed) dv = Math.round(dv * FAIL_SCALE);
    if (k === 'x') gainX(s, dv);
    else s.v[k] = clamp(s.v[k] + dv, 0, 100);
  }
  const moved = {};
  for (const k of ['l', 'r', 'm']) if (s.v[k] !== before[k]) moved[k] = s.v[k] - before[k];
  if (s.x !== before.x) moved.x = s.x - before.x;
  // 落印之后发生了什么：给界面显示
  s.last = { who: c.who, label: opt.label, after: (failed ? opt.fail.after : opt.after) || '', risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined };
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = (s.aff[who] || 0) + n;
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  s.used[c.id] = true;
  (s.usedReign ||= {})[c.id] = true;
  s.recent = [c.id, ...s.recent].slice(0, RECENT);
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
        if (s.realm === REALMS.length - 1) return (s.over = 'up');
        s.realm += 1;
        s.x = 0;
        s.sense += SENSE_PER_REALM;
        s.flags['rose' + s.realm] = true; // 突破后的剧情卡用 req.has: ["rose1"] 之类接上
        delete s.flags.jie_hurt;
        s.news = { type: 'rise', realm: realm(s).name, life: realm(s).life };
      } else if (safe === 1) {
        s.x = 40;
        s.age += 8;
        s.news = { type: 'hurt' };
        s.flags.jie_hurt = true;
      } else {
        return (s.over = 'jie');
      }
    }
  } else {
    gainX(s, Math.round(PASSIVE * realm(s).rate));
    for (const { key } of METERS) if (s.v[key] > 0 && s.v[key] < 100) s.v[key] += Math.sign(50 - s.v[key]) * Math.min(SETTLE, Math.abs(50 - s.v[key]));
  }

  for (const { key } of METERS) {
    if (s.v[key] <= 0) return (s.over = `${key}-0`);
    if (s.v[key] >= 100) return (s.over = `${key}-100`);
  }
  if (opt.end) return (s.over = opt.end);
  if (s.age >= realm(s).life) return (s.over = 'old');
  if (!s.trial && s.x >= 100) {
    s.trial = { step: 0, safe: 0 };
    s.news = { type: 'trial', last: s.realm === REALMS.length - 1 };
  }
  return null;
}

// 遗命：死后谁能接班。前任器重的人更服众。
export function candidates(s, meta, heirs, outer, rng = Math.random) {
  const list = [];
  for (const [id, h] of Object.entries(heirs)) {
    if (id === s.heir.id || meta.served.includes(id)) continue;
    if (h.need && !s.flags[h.need]) continue;
    if (h.not && h.not.some((f) => s.flags[f])) continue;
    const aff = s.aff[id] || 0;
    if (aff <= -3) continue; // 心寒下山了
    const fx = { ...h.fx, r: (h.fx.r || 0) + clamp(aff * 4, -12, 12) };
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

// 一代结束：记入族谱，把该传的东西传下去
export function close(s, meta, cands) {
  meta.history.push({ gen: s.gen, name: s.heir.name, years: year(s), end: s.over, realm: s.realm, age: s.age });
  meta.gens = meta.history.length;
  if (NPC_IDS.includes(s.heir.id)) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  // 传给下一代：CARRY 里的，和所有以 c_ 开头的记号
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  meta.lastEnd = s.over;
  meta.pending = { end: s.over, cands };
}
