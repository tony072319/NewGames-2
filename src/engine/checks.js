import { evalCond } from './conditions.js';
import { LABELS, TENTHS } from './labels.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function checkChance(check, ctx) {
  let p = check.base + (ctx.state.attrs[check.attr] ?? 0) * (check.per ?? 5);
  for (const b of check.bonus ?? []) if (evalCond(b.when, ctx)) p += b.add;
  return clamp(Math.round(p), 5, 95);
}

export function rollCheck(check, outcomes, ctx, rng) {
  return rollDetail(check, outcomes, ctx, rng).key;
}

// Like a tabletop check: roll 1–100, succeed when the roll is no more than the line.
// A roll within the lowest tenth of the line is a great success; 96 and up a disaster.
export function rollDetail(check, outcomes, ctx, rng) {
  const chance = checkChance(check, ctx);
  const roll = rng.int(1, 100);
  let key;
  if (roll <= chance) key = roll <= Math.floor(chance / 10) && outcomes.crit ? 'crit' : 'success';
  else key = roll >= 96 && outcomes.fumble ? 'fumble' : 'fail';
  return { key, roll, chance };
}

// What makes up the success line, in words a player can follow.
export function checkBreakdown(check, ctx) {
  const value = ctx.state.attrs[check.attr] ?? 0;
  const per = check.per ?? 5;
  const mods = (check.bonus ?? []).filter((b) => evalCond(b.when, ctx)).map((b) => ({ label: describe(b.when, ctx.content), add: b.add }));
  return { attr: check.attr, value, per, base: check.base, mods, chance: checkChance(check, ctx) };
}

function describe(c, content) {
  if (!c || typeof c !== 'object') return '前事';
  const name = (list, id) => (list ?? []).find((x) => x.id === id)?.name;
  if (c.all || c.any) return describe((c.all ?? c.any)[0], content);
  if (c.not) return '前事';
  if (c.item) return name(content?.items, c.item) ?? '随身之物';
  if (c.talent) return name(content?.talents, c.talent) ?? '天赋';
  if (c.rel) return `${name(content?.npcs, c.rel) ?? ''}的交情`;
  if (c.lore) return '前世见闻';
  if (c.attr) return '天资';
  if (c.flag) return '前事';
  if (c.stat) return '境况';
  return '前事';
}

export function chanceLabel(p) {
  return LABELS.chance + TENTHS[clamp(Math.round(p / 10), 1, 9) - 1] + '成';
}
