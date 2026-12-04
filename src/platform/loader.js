// Loads the content pack described by content/index.json through an injected reader.
// Optional files (pictures) may be missing or broken; the game runs without them.
const OPTIONAL = new Set(['art']);
export async function loadContent(readJson) {
  const index = await readJson('index.json');
  const content = { startYear: index.startYear };
  const keys = Object.keys(index.files);
  const loaded = await Promise.all(keys.map((k) => (OPTIONAL.has(k) ? readJson(index.files[k]).catch(() => null) : readJson(index.files[k]))));
  keys.forEach((k, i) => { content[k] = loaded[i]; });
  const packs = await Promise.all(index.events.map((p) => readJson(p)));
  content.events = packs.flat();
  content.eventById = new Map();
  for (const e of content.events) {
    if (!e.kind) e.kind = 'random';
    if (content.eventById.has(e.id)) throw new Error(`duplicate event id: ${e.id}`);
    content.eventById.set(e.id, e);
  }
  // Work out who each event is about from the names that appear in its text.
  const names = (content.npcs ?? []).flatMap((n) => [n.name, ...(n.aliases ?? [])].filter(Boolean).map((label) => [label, n.id]));
  for (const e of content.events) {
    if (Array.isArray(e.about)) continue;
    const blob = JSON.stringify(e);
    e.about = [...new Set(names.filter(([label]) => blob.includes(label)).map(([, id]) => id))];
  }
  const fallbacks = content.events.filter((e) => e.kind === 'fallback');
  if (fallbacks.length !== 1) throw new Error('need exactly one fallback event');
  content.fallbackEvent = fallbacks[0];
  return content;
}
