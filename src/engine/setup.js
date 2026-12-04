import { evalCond, ATTR_KEYS } from './conditions.js';
import { applyEffects } from './effects.js';
import { noteMentions } from './mentions.js';

const RARITY_WEIGHT = { 1: 50, 2: 28, 3: 20, 4: 14, 5: 6 };
export const NAME_MAX = 6;
// A player-typed name: trimmed, no markup characters, one to six characters long.
export function cleanName(raw) {
  const s = String(raw ?? '').replace(/[\s<>&"'{}|\\]/g, '');
  const n = [...s].length;
  return n >= 1 && n <= NAME_MAX ? s : null;
}
export function randomName(names, gender, rng) {
  return rng.pick(names.surnames) + rng.pick(gender === 'f' ? names.female : names.male);
}
export const DRAW_COUNT = 10;
export const PICK_COUNT = 3;
export const ATTR_POINTS = 20;
export const ATTR_MAX = 10;
export const START_AGE = 12;

export function drawTalents(content, rng) {
  // A talent or origin marked retired is kept for old saves but no longer drawn.
  const pool = content.talents.filter((t) => !t.retired);
  const out = [];
  while (out.length < DRAW_COUNT && pool.length) {
    const t = rng.weighted(pool, (x) => RARITY_WEIGHT[x.rarity] ?? 1);
    out.push(t.id);
    pool.splice(pool.indexOf(t), 1);
  }
  return out;
}

function validate(content, choice) {
  if (choice.gender !== 'm' && choice.gender !== 'f') throw new Error('bad gender');
  const ts = choice.talents;
  const ok = Array.isArray(ts) && ts.length === PICK_COUNT && new Set(ts).size === PICK_COUNT &&
    ts.every((id) => content.talents.some((t) => t.id === id));
  if (!ok) throw new Error('talents must be 3 of the drawn 10');
  let total = 0;
  for (const k of ATTR_KEYS) {
    const v = choice.attrs?.[k];
    if (!Number.isInteger(v) || v < 0 || v > ATTR_MAX) throw new Error('attr out of range');
    total += v;
  }
  if (total !== ATTR_POINTS) throw new Error('attrs must total 20');
  if (choice.name != null && !cleanName(choice.name)) throw new Error('bad name');
}

export function newLife(content, meta, rng, choice) {
  validate(content, choice);
  const names = content.names;
  const rolled = randomName(names, choice.gender, rng);
  const state = {
    lifeNo: meta.lives + 1,
    name: choice.name != null ? cleanName(choice.name) : rolled,
    gender: choice.gender, origin: null, startYear: content.startYear, age: START_AGE, turn: 0,
    realm: 'mortal', attrs: Object.fromEntries(ATTR_KEYS.map((k) => [k, choice.attrs[k]])),
    cultivation: 0, lifespan: content.realms[0].lifespan, stones: 0,
    items: [], talents: [], flags: {}, relations: {}, queue: [], seen: {},
    dryStreak: 0, bigLuck: false, pendingDeath: null, death: null, history: [], met: {}, places: { p0: true },
    phase: 'action', current: null, goal: null, chapter: 0,
  };
  const ctx = { state, meta, realms: content.realms };
  const grantTalent = (id) => {
    if (state.talents.includes(id)) return;
    state.talents.push(id);
    meta.codex.talents[id] = true;
    applyEffects(content.talents.find((t) => t.id === id)?.effects, ctx);
  };
  choice.talents.forEach(grantTalent);
  // A mark a talent or the family left: later scenes can say so instead of "you once chose".
  const markFrom = (effects, say) => {
    state.marks ??= {};
    for (const e of effects ?? []) if ('flag' in e) state.marks['flag:' + e.flag] = { age: START_AGE, turn: 0, text: say, born: true, h: -1 };
  };
  for (const id of choice.talents) { const t = content.talents.find((x) => x.id === id); markFrom(t?.effects, `天赋「${t?.name}」`); }
  if (meta.carry) {
    if (meta.carry.type === 'talent') grantTalent(meta.carry.id);
    else if (!state.items.includes(meta.carry.id)) state.items.push(meta.carry.id);
    meta.carry = null;
  }
  const origin = rng.weighted(content.origins.filter((o) => !o.retired && evalCond(o.when, ctx)), (o) => o.weight ?? 10);
  state.origin = origin.id;
  applyEffects(origin.effects, ctx);
  markFrom(origin.effects, `出身「${origin.name}」`);
  noteMentions({ state, content }, origin.text);
  return state;
}
