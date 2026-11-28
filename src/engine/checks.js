import { evalCond } from './conditions.js';
import { LABELS, TENTHS } from './labels.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function checkChance(check, ctx) {
  let p = check.base + (ctx.state.attrs[check.attr] ?? 0) * (check.per ?? 5);
  for (const b of check.bonus ?? []) if (evalCond(b.when, ctx)) p += b.add;
  return clamp(Math.round(p), 5, 95);
}

export function rollCheck(check, outcomes, ctx, rng) {
  const p = checkChance(check, ctx);
  const roll = rng.int(1, 100);
  if (roll <= p) return roll <= Math.floor(p / 10) && outcomes.crit ? 'crit' : 'success';
  return roll >= 96 && outcomes.fumble ? 'fumble' : 'fail';
}

export function chanceLabel(p) {
  return LABELS.chance + TENTHS[clamp(Math.round(p / 10), 1, 9) - 1] + '成';
}
