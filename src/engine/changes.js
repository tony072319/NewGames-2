// Turns a before/after pair of states into a short, readable list of what changed.
import { ATTR_KEYS } from './conditions.js';
import { ATTR_NAMES, CHANGE_LABELS as L, moneyName } from './labels.js';

const signed = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
const tone = (n) => (n > 0 ? 'up' : 'down');
const nameOf = (list, id) => list?.find((x) => x.id === id)?.name ?? id;

export function summarize(before, after, metaBefore, metaAfter, content) {
  const out = [];
  const num = (label, a, b) => { const d = (b ?? 0) - (a ?? 0); if (d) out.push({ text: `${label} ${signed(d)}`, tone: tone(d) }); };
  const realmChanged = before.realm !== after.realm;
  if (realmChanged) out.push({ text: `${L.realm} ${nameOf(content.realms, after.realm)}`, tone: 'gain' });
  for (const k of ATTR_KEYS) num(ATTR_NAMES[k], before.attrs[k], after.attrs[k]);
  if (!realmChanged) num(L.cultivation, before.cultivation, after.cultivation);
  if (before.realm === 'mortal' && after.realm !== 'mortal' && before.stones !== after.stones) {
    out.push({ text: `银钱 ${before.stones} 两 折成 灵石 ${after.stones} 块`, tone: 'note' });
  } else num(moneyName(after.realm), before.stones, after.stones);
  num(L.lifespan, before.lifespan, after.lifespan);
  for (const id of Object.keys(after.relations)) num(`${nameOf(content.npcs, id)} ${L.rel}`, before.relations[id], after.relations[id]);
  for (const id of after.items) if (!before.items.includes(id)) out.push({ text: `${L.gain} ${nameOf(content.items, id)}`, tone: 'gain' });
  for (const id of before.items) if (!after.items.includes(id)) out.push({ text: `${L.loss} ${nameOf(content.items, id)}`, tone: 'loss' });
  for (const id of after.talents) if (!before.talents.includes(id)) out.push({ text: `${L.talent} ${nameOf(content.talents, id)}`, tone: 'gain' });
  const learned = Object.keys(metaAfter.lore).filter((k) => !metaBefore.lore[k]).length;
  if (learned) out.push({ text: L.lore, tone: 'note' });
  return out;
}
