import { createRng } from '../src/engine/rng.js';
import { drawTalents, newLife } from '../src/engine/setup.js';
import { newMeta } from '../src/engine/meta.js';
import { loadContentNode } from '../tools/load-node.js';

export const content = await loadContentNode();
export const ATTRS = { gengu: 4, wuxing: 6, xinxing: 4, qiyun: 3, jiashi: 3 };
export const plainChoice = () => ({ gender: 'f', talents: ['t_sturdy', 't_bookish', 't_calm'], attrs: { ...ATTRS } });

export function makeCtx(seed = 1, c = content, meta = newMeta()) {
  const rng = createRng(seed);
  const state = newLife(c, meta, rng, plainChoice());
  return { state, meta, content: c, realms: c.realms, rng };
}

// A tiny hand-made content pack for precise control in tests.
export function miniContent(events, extra = {}) {
  const c = {
    startYear: 1000,
    realms: content.realms,
    actions: [
      { id: 'breakthrough', name: 'b', priority: 100, effects: [] },
      { id: 'a1', name: 'a1', priority: 10, effects: [] },
      { id: 'a2', name: 'a2', priority: 5, effects: [] },
    ],
    talents: content.talents, origins: [{ id: 'o', name: 'o', text: 't', effects: [] }], names: content.names,
    endings: content.endings, epitaphs: content.epitaphs, lexicon: { terms: [] }, npcs: [], items: [],
    events: [{ id: 'fb', kind: 'fallback', limit: 'repeat', text: 'fallback', options: [{ id: 'on', text: 'on', outcome: { text: 'r', effects: [] } }] }, ...events],
    ...extra,
  };
  for (const e of c.events) if (!e.kind) e.kind = 'random';
  c.eventById = new Map(c.events.map((e) => [e.id, e]));
  c.fallbackEvent = c.events[0];
  return c;
}
export const opt = (id = 'o1', effects = []) => ({ id, text: id, outcome: { text: 'result', effects } });

// A life may open on a scene of its own (the opening chronicle); play through it to the first choice of action.
export function playToAction(g) {
  for (let i = 0; i < 20 && g.phase !== 'action' && g.phase !== 'dead'; i++) {
    if (g.phase === 'event') g.choose(g.view().options[0].id);
    if (g.phase === 'result') g.next();
  }
  return g;
}
