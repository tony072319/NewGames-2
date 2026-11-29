// Declarative condition evaluator. See the plan's "数据约定·条件".
export const REALM_ORDER = ['mortal', 'qi', 'foundation', 'core', 'nascent', 'spirit'];
export const ATTR_KEYS = ['gengu', 'wuxing', 'xinxing', 'qiyun', 'jiashi'];
export const STAT_KEYS = ['age', 'turn', 'stones', 'cultivation', 'lifespan', 'lifeNo', 'year'];
export const COND_KINDS = ['all', 'any', 'not', 'attr', 'stat', 'realm', 'realmGte', 'flag', 'lore',
  'item', 'talent', 'origin', 'gender', 'rel', 'death', 'met'];

export const worldYear = (state) => state.startYear + (state.age - 12);

function cmp(value, cond) {
  const hasOp = 'gte' in cond || 'lte' in cond || 'eq' in cond;
  if (!hasOp) return Boolean(value);
  const n = typeof value === 'number' ? value : value === true ? 1 : 0;
  if ('gte' in cond && !(n >= cond.gte)) return false;
  if ('lte' in cond && !(n <= cond.lte)) return false;
  if ('eq' in cond && !(n === cond.eq)) return false;
  return true;
}

export function evalCond(cond, ctx) {
  if (cond == null) return true;
  const { state, meta } = ctx;
  if ('all' in cond) return cond.all.every((c) => evalCond(c, ctx));
  if ('any' in cond) return cond.any.some((c) => evalCond(c, ctx));
  if ('not' in cond) return !evalCond(cond.not, ctx);
  if ('attr' in cond) return cmp(state.attrs[cond.attr] ?? 0, cond);
  if ('stat' in cond) return cmp(cond.stat === 'year' ? worldYear(state) : state[cond.stat] ?? 0, cond);
  if ('realm' in cond) return state.realm === cond.realm;
  if ('realmGte' in cond) return REALM_ORDER.indexOf(state.realm) >= REALM_ORDER.indexOf(cond.realmGte);
  if ('flag' in cond) return cmp(state.flags[cond.flag] ?? 0, cond);
  if ('lore' in cond) return Boolean(meta.lore[cond.lore]);
  if ('item' in cond) return state.items.includes(cond.item);
  if ('talent' in cond) return state.talents.includes(cond.talent);
  if ('origin' in cond) return state.origin === cond.origin;
  if ('gender' in cond) return state.gender === cond.gender;
  if ('rel' in cond) return cmp(state.relations[cond.rel] ?? 0, cond);
  if ('death' in cond) return ctx.death === cond.death;
  if ('met' in cond) return Boolean(state.met?.[cond.met]);
  const keys = Object.keys(cond);
  if (keys.length === 0) return true;
  throw new Error(`unknown condition: ${keys[0]}`);
}
