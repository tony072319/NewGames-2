import { evalCond } from './conditions.js';
import { renderText } from './text.js';
import { LABELS } from './labels.js';

export const RECAP_MAX = 12;
export const MEMORY_MAX = 5;
const CODEX_KEYS = ['events', 'endings', 'talents', 'npcs', 'items'];

export function newMeta() {
  return { version: 1, lives: 0, lore: {}, everSeen: {}, carry: null,
    codex: { events: {}, endings: {}, talents: {}, npcs: {}, items: {} } };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function isValidMeta(m) {
  return isObj(m) && m.version === 1 && Number.isInteger(m.lives) && m.lives >= 0 &&
    isObj(m.lore) && Object.values(m.lore).every((v) => v === true) && isObj(m.everSeen) && isObj(m.codex) && CODEX_KEYS.every((k) => isObj(m.codex[k])) &&
    (m.carry === null || (isObj(m.carry) && ['talent', 'item'].includes(m.carry.type) && typeof m.carry.id === 'string'));
}

function best(list, ctx) {
  return list.filter((x) => evalCond(x.when, ctx)).sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0];
}

function recapOf(ctx) {
  const { state, content } = ctx;
  const rows = state.history.map((h) => {
    const option = content.eventById.get(h.event)?.options.find((o) => o.id === h.option);
    return { age: h.age, text: option ? renderText(option.text, state) : LABELS.continue };
  });
  if (rows.length <= RECAP_MAX) return rows;
  const out = [];
  for (let i = 0; i < RECAP_MAX; i++) out.push(rows[Math.round((i * (rows.length - 1)) / (RECAP_MAX - 1))]);
  return out;
}

function inheritablesOf(ctx) {
  const { state, content } = ctx;
  const named = (list, id) => list.find((x) => x.id === id)?.name ?? id;
  return [
    ...state.talents.map((id) => ({ type: 'talent', id, name: named(content.talents, id) })),
    ...state.items.map((id) => ({ type: 'item', id, name: named(content.items, id) })),
  ];
}

export function ending(ctx) {
  const { state, content } = ctx;
  const c = { ...ctx, death: state.death };
  const e = best(content.endings, c);
  return {
    id: e.id, name: e.name, text: renderText(e.text, state),
    epitaph: renderText(best(content.epitaphs, c)?.text, state),
    recap: recapOf(ctx), inheritables: inheritablesOf(ctx),
    memories: (content.memories ?? []).filter((m) => evalCond(m.when, c))
      .sort((x, y) => (y.priority ?? 0) - (x.priority ?? 0)).slice(0, MEMORY_MAX)
      .map((m) => renderText(m.text, state)),
  };
}

export function reincarnate(ctx, carry) {
  const { state, meta } = ctx;
  if (state.phase !== 'dead') throw new Error('not dead');
  const e = ending(ctx);
  if (carry && !e.inheritables.some((i) => i.type === carry.type && i.id === carry.id)) throw new Error('not inheritable');
  meta.lives += 1;
  meta.codex.endings[e.id] = true;
  meta.carry = carry ? { type: carry.type, id: carry.id } : null;
}
