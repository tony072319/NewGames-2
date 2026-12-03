// Scan event prose for AI-flavoured phrasing ("不是A而是B", "一丝", "命运的齿轮"...).
// Pulls every text, option result and conditional paragraph out of the given event files,
// runs tools/deslop/check-ai-patterns.cjs over them, and prints each hit with its event id.
//
// usage: node tools/deslop-events.mjs content/events/a.json [more files...]
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const files = process.argv.slice(2);
if (!files.length) { console.error('usage: node tools/deslop-events.mjs <events.json>...'); process.exit(2); }

const lines = [];
const where = [];
const add = (id, text) => {
  for (const l of String(text ?? '').split('\n')) { lines.push(l); where.push(id); }
  lines.push(''); where.push(id);
};
for (const f of files) {
  for (const e of JSON.parse(await readFile(f, 'utf8'))) {
    add(e.id, e.text);
    for (const l of e.loreText ?? []) add(`${e.id}(条件段)`, l.text);
    for (const o of e.options ?? []) {
      for (const [k, r] of Object.entries(o.outcomes ?? { _: o.outcome })) add(`${e.id}/${o.id}${k === '_' ? '' : '.' + k}`, r?.text);
    }
  }
}
const dir = await mkdtemp(join(tmpdir(), 'deslop-'));
const md = join(dir, 'events.md');
await writeFile(md, lines.join('\n'));
let out = '';
try {
  out = execFileSync('node', [join(here, 'deslop/check-ai-patterns.cjs'), '--mode=short', md], { encoding: 'utf8' });
} catch (err) { out = err.stdout ?? ''; }
let hits = 0;
for (const row of out.split('\n')) {
  const m = row.match(/^.*?events\.md:(\d+):\d+: (.*)$/);
  if (!m) continue;
  hits++;
  console.log(`${where[Number(m[1]) - 1]}  ${m[2]}`);
}
console.log(hits ? `\n共 ${hits} 处，逐条看语境改写（advisory 可按语境保留）。` : '没有扫出 AI 套话。');
