// Declarative effect applier. See the plan's "数据约定·效果".
import { REALM_ORDER } from './conditions.js';

export const EFFECT_KINDS = ['attr', 'stat', 'flag', 'lore', 'item', 'talent', 'rel', 'queue', 'realm', 'codex', 'die', 'goal'];
export const EFFECT_STATS = ['stones', 'cultivation', 'lifespan', 'age'];
const FLOORED = new Set(['stones', 'cultivation']);
export const SILVER_PER_STONE = 10;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function addUnique(list, id) { if (!list.includes(id)) list.push(id); }

export function applyEffects(effects, ctx) {
  if (!effects) return;
  const { state, meta, realms } = ctx;
  for (const e of effects) {
    if ('attr' in e) {
      state.attrs[e.attr] = Math.max(0, (state.attrs[e.attr] ?? 0) + e.add);
    } else if ('stat' in e) {
      const v = (state[e.stat] ?? 0) + e.add;
      state[e.stat] = FLOORED.has(e.stat) ? Math.max(0, v) : v;
    } else if ('flag' in e) {
      if ('set' in e) state.flags[e.flag] = e.set;
      else state.flags[e.flag] = (Number(state.flags[e.flag]) || 0) + e.add;
    } else if ('lore' in e) {
      meta.lore[e.lore] = true;
    } else if ('item' in e) {
      if (e.take) state.items = state.items.filter((i) => i !== e.item);
      else addUnique(state.items, e.item);
    } else if ('talent' in e) {
      addUnique(state.talents, e.talent);
    } else if ('rel' in e) {
      state.relations[e.rel] = clamp((state.relations[e.rel] ?? 0) + e.add, -100, 100);
    } else if ('queue' in e) {
      state.queue.push({ event: e.queue, due: state.turn + (e.after ?? 1) });
    } else if ('realm' in e) {
      const i = REALM_ORDER.indexOf(state.realm);
      if (i < REALM_ORDER.length - 1) {
        const span = (id) => realms.find((r) => r.id === id).lifespan;
        // Add the difference, so talent bonuses and earlier penalties carry over.
        state.lifespan += span(REALM_ORDER[i + 1]) - span(state.realm);
        // Silver is not spirit stone: on leaving the mortal world, ten 两 trade for one stone.
        if (state.realm === 'mortal') state.stones = Math.floor(state.stones / SILVER_PER_STONE);
        state.realm = REALM_ORDER[i + 1];
        state.cultivation = 0;
      }
    } else if ('codex' in e) {
      meta.codex[e.codex][e.id] = true;
    } else if ('goal' in e) {
      // The "眼下" line: what the player is after right now. Empty text clears it.
      state.goal = e.goal ? String(e.goal) : null;
    } else if ('die' in e) {
      state.pendingDeath = e.die;
    } else {
      throw new Error(`unknown effect: ${Object.keys(e)[0]}`);
    }
  }
}
