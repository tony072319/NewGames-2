// Reports how much a choice echoes later: which options leave a lasting mark,
// and whether anything later reads the marks they leave.
import { loadContentNode } from './load-node.js';

const content = await loadContentNode('content');
const outcomes = (o) => (o.check ? Object.values(o.outcomes) : [o.outcome]).filter(Boolean);
const LASTING = ['flag', 'lore', 'rel', 'item', 'queue', 'talent'];
const reads = { flag: new Map(), lore: new Map(), rel: new Map(), item: new Map() };
function walk(c, where) {
  if (!c || typeof c !== 'object') return;
  for (const k of ['all', 'any']) if (Array.isArray(c[k])) c[k].forEach((x) => walk(x, where));
  if (c.not) walk(c.not, where);
  for (const k of Object.keys(reads)) if (typeof c[k] === 'string') { const m = reads[k]; if (!m.has(c[k])) m.set(c[k], new Set()); m.get(c[k]).add(where); }
}
for (const e of content.events) {
  walk(e.when, e.id);
  for (const l of e.loreText ?? []) walk(l.when, e.id);
  for (const o of e.options) { walk(o.when, e.id); for (const b of o.check?.bonus ?? []) walk(b.when, e.id); }
}
for (const list of [content.actions, content.endings, content.memories, content.epitaphs]) for (const x of list ?? []) walk(x.when, x.id ?? 'x');

let opts = 0, lasting = 0, echoed = 0;
const byFile = {};
const fileOf = (id) => id.split('_')[0];
const silent = [];
for (const e of content.events) {
  if (['fallback', 'breakthrough'].includes(e.kind)) continue;
  for (const o of e.options) {
    opts++;
    const eff = outcomes(o).flatMap((r) => r.effects ?? []);
    const marks = eff.filter((x) => LASTING.some((k) => k in x));
    const f = (byFile[fileOf(e.id)] ??= { opts: 0, lasting: 0, echoed: 0 });
    f.opts++;
    if (marks.length) { lasting++; f.lasting++; }
    const heard = marks.some((x) => ('queue' in x) || ['flag', 'lore', 'rel', 'item'].some((k) => k in x && [...(reads[k].get(x[k]) ?? [])].some((w) => w !== e.id)));
    if (heard) { echoed++; f.echoed++; } else silent.push(`${e.id}/${o.id}`);
  }
}
const pct = (a, b) => `${Math.round((100 * a) / b)}%`;
console.log(`options: ${opts}  leave a lasting mark: ${pct(lasting, opts)}  echoed later (read elsewhere or queue a follow-up): ${pct(echoed, opts)}`);
for (const [k, f] of Object.entries(byFile)) console.log(`  ${k.padEnd(4)} ${String(f.opts).padStart(4)} options  lasting ${pct(f.lasting, f.opts).padStart(4)}  echoed ${pct(f.echoed, f.opts).padStart(4)}`);
if (process.argv.includes('--list')) console.log(silent.join('\n'));
