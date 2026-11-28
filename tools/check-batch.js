// Validates one batch file against the whole pack before it is registered in content/index.json.
// usage: node tools/check-batch.js content/events/<file>.json
import { readFile } from 'node:fs/promises';
import { loadContentNode } from './load-node.js';
import { validateContent, textLength } from './validate.js';

const file = process.argv[2];
const content = await loadContentNode();
const registry = JSON.parse(await readFile('docs/setting/registry.json', 'utf8'));
let batch;
try { batch = JSON.parse(await readFile(file, 'utf8')); } catch (e) { console.log(`ERROR cannot parse ${file}: ${e.message}`); process.exit(1); }
const ids = new Set(batch.map((e) => e.id));
content.events = content.events.filter((e) => !ids.has(e.id));
const clash = batch.filter((e) => content.eventById.has(e.id) && !content.events.every((x) => x.id !== e.id)).map((e) => e.id);
for (const e of batch) { if (!e.kind) e.kind = 'random'; content.events.push(e); }
const dup = batch.map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i);
content.eventById = new Map(content.events.map((e) => [e.id, e]));
const { errors, warnings } = validateContent(content, { assumeSet: registry });
const mine = (i) => [...ids].some((id) => i.where.includes(id));
const errs = errors.filter(mine), warns = warnings.filter(mine);
for (const id of [...dup, ...clash]) console.log(`ERROR [schema] event ${id}: duplicate id`);
for (const w of warns) console.log(`warn  [${w.rule}] ${w.where}: ${w.message}`);
for (const e of errs) console.log(`ERROR [${e.rule}] ${e.where}: ${e.message}`);
let chars = 0;
for (const e of batch) {
  chars += textLength(e.text);
  for (const o of e.options ?? []) for (const oc of o.check ? Object.values(o.outcomes ?? {}) : [o.outcome]) chars += textLength(oc?.text);
}
console.log(`${file}: ${batch.length} events, about ${chars} chars, ${errs.length + dup.length} errors, ${warns.length} warnings`);
process.exit(errs.length + dup.length ? 1 : 0);
