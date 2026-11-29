// Finds which registered people and places a piece of text names.
const cache = new WeakMap();
const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function indexOf(content) {
  let idx = cache.get(content);
  if (idx) return idx;
  const labels = (list) => (list ?? []).flatMap((x) => [x.name, ...(x.aliases ?? [])].filter(Boolean).map((label) => [label, x.id]));
  const build = (pairs) => {
    const sorted = pairs.sort((a, b) => b[0].length - a[0].length);
    return { re: sorted.length ? new RegExp(sorted.map(([l]) => reEsc(l)).join('|'), 'g') : null, id: new Map(sorted) };
  };
  idx = { npcs: build(labels(content.npcs)), places: build(labels(content.places)) };
  cache.set(content, idx);
  return idx;
}

export function mentions(content, text) {
  const idx = indexOf(content);
  const find = ({ re, id }) => (re ? [...new Set((String(text ?? '').match(re) ?? []).map((m) => id.get(m)))] : []);
  return { npcs: find(idx.npcs), places: find(idx.places) };
}

// Marks everyone and everywhere this text names as known in this life.
export function noteMentions(ctx, text) {
  const { state, content } = ctx;
  const found = mentions(content, text);
  state.met ??= {};
  state.places ??= {};
  for (const id of found.npcs) state.met[id] = true;
  for (const id of found.places) state.places[id] = true;
  return found;
}
