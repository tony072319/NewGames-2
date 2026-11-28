import { evalCond, ATTR_KEYS } from './conditions.js';
import { applyEffects } from './effects.js';

const RARITY_WEIGHT = { 1: 60, 2: 30, 3: 9, 4: 1 };
export const DRAW_COUNT = 10;
export const PICK_COUNT = 3;
export const ATTR_POINTS = 20;
export const ATTR_MAX = 10;
export const START_AGE = 12;

export function drawTalents(content, rng) {
  const pool = [...content.talents];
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
}

export function newLife(content, meta, rng, choice) {
  validate(content, choice);
  const names = content.names;
  const state = {
    lifeNo: meta.lives + 1,
    name: rng.pick(names.surnames) + rng.pick(choice.gender === 'f' ? names.female : names.male),
    gender: choice.gender, origin: null, startYear: content.startYear, age: START_AGE, turn: 0,
    realm: 'mortal', attrs: Object.fromEntries(ATTR_KEYS.map((k) => [k, choice.attrs[k]])),
    cultivation: 0, lifespan: content.realms[0].lifespan, stones: 0,
    items: [], talents: [], flags: {}, relations: {}, queue: [], seen: {},
    dryStreak: 0, bigLuck: false, pendingDeath: null, death: null, history: [],
    phase: 'action', current: null,
  };
  const ctx = { state, meta, realms: content.realms };
  const grantTalent = (id) => {
    if (state.talents.includes(id)) return;
    state.talents.push(id);
    meta.codex.talents[id] = true;
    applyEffects(content.talents.find((t) => t.id === id)?.effects, ctx);
  };
  choice.talents.forEach(grantTalent);
  if (meta.carry) {
    if (meta.carry.type === 'talent') grantTalent(meta.carry.id);
    else if (!state.items.includes(meta.carry.id)) state.items.push(meta.carry.id);
    meta.carry = null;
  }
  const origin = rng.weighted(content.origins.filter((o) => evalCond(o.when, ctx)), (o) => o.weight ?? 10);
  state.origin = origin.id;
  applyEffects(origin.effects, ctx);
  return state;
}
