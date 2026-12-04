// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
export const METERS = [
  { key: 'l', name: '灵石', glyph: '石' },
  { key: 'r', name: '人心', glyph: '人' },
  { key: 'm', name: '名望', glyph: '名' },
  { key: 'd', name: '道心', glyph: '道' },
];
export const SEASONS = ['春', '夏', '秋', '冬'];
const START = 50;
const RECENT = 12; // 最近出过的卡，暂不重复
// 难度：所有数值变化乘这个数；在位第 6 年以后每年再加 5%，越老越难
export const SCALE = 1.45;
export const AGING_FROM = 6;
export const AGING_STEP = 0.05;
export const mult = (s) => SCALE * (1 + Math.max(0, year(s) - AGING_FROM) * AGING_STEP);

export function newReign(gen = 1) {
  return {
    gen,
    v: { l: START, r: START, m: START, d: START },
    turn: 0, // 每张卡一个季节
    flags: {},
    used: {},
    recent: [],
    card: null,
    over: null,
  };
}

export const year = (s) => Math.floor(s.turn / 4) + 1;
export const season = (s) => SEASONS[s.turn % 4];

function cmp(v, rule) {
  const [op, n] = rule;
  return op === '<' ? v < n : v > n;
}

export function eligible(card, s, meta = {}) {
  if (card.once && s.used[card.id]) return false;
  const q = card.req || {};
  if (q.has && !q.has.every((f) => s.flags[f])) return false;
  if (q.not && q.not.some((f) => s.flags[f])) return false;
  if (q.year && year(s) < q.year) return false;
  if (q.v && !Object.entries(q.v).every(([k, rule]) => cmp(s.v[k], rule))) return false;
  if (q.gens && (meta.gens || 0) < q.gens) return false;
  if (q.fresh && (meta.gens || 0) > 0) return false;
  return true;
}

// 优先级：开局卡 > 有前置条件的后续卡 > 普通卡（按权重）
export function draw(s, cards, rng = Math.random, meta = {}) {
  const pool = cards.filter((c) => eligible(c, s, meta) && !s.recent.includes(c.id) && (!c.first || s.turn === 0));
  const first = pool.find((c) => c.first);
  if (first && s.turn === 0) return first;
  const urgent = pool.filter((c) => c.urgent);
  const from = urgent.length ? urgent : pool.length ? pool : cards.filter((c) => !c.once && !c.first && !c.req);
  const total = from.reduce((a, c) => a + (c.weight || (c.req ? 3 : 1)), 0);
  let x = rng() * total;
  for (const c of from) {
    x -= c.weight || (c.req ? 3 : 1);
    if (x < 0) return c;
  }
  return from[from.length - 1];
}

export function deal(s, cards, rng, meta) {
  s.card = draw(s, cards, rng, meta);
  return s.card;
}

// 选择左/右。返回结局键（如 'l-0'），没死则 null。
export function choose(s, side) {
  const c = s.card;
  const opt = c[side];
  const k0 = mult(s);
  for (const [k, dv] of Object.entries(opt.fx || {})) {
    s.v[k] = Math.max(0, Math.min(100, s.v[k] + Math.round(dv * k0)));
  }
  for (const f of [].concat(opt.set || [])) s.flags[f] = true;
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
  s.used[c.id] = true;
  s.recent = [c.id, ...s.recent].slice(0, RECENT);
  s.turn += 1;
  s.card = null;
  for (const { key } of METERS) {
    if (s.v[key] <= 0) return (s.over = `${key}-0`);
    if (s.v[key] >= 100) return (s.over = `${key}-100`);
  }
  if (opt.end) return (s.over = opt.end);
  return null;
}

// 预览：哪些数值会动、动得大不大（不告诉方向，这是玩法的关键）
export function preview(card, side) {
  const out = {};
  for (const [k, dv] of Object.entries(card[side].fx || {})) {
    if (dv) out[k] = Math.abs(dv) >= 12 ? 'big' : 'small';
  }
  return out;
}
