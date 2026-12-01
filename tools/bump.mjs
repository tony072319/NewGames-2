// Release gate: raise the version and write one line into docs/CHANGELOG.md.
// usage: npm run bump -- "一句话说明这一版改了什么"
import { readFile, writeFile } from 'node:fs/promises';

const note = process.argv.slice(2).join(' ').trim();
if (!note) { console.error('需要一句说明：npm run bump -- "改了什么"'); process.exit(1); }
const file = 'src/version.js';
const src = await readFile(file, 'utf8');
const [, major, minor, patch] = src.match(/'(\d+)\.(\d+)\.(\d+)'/).map(Number);
const next = `${major}.${minor}.${patch + 1}`;
await writeFile(file, src.replace(/'\d+\.\d+\.\d+'/, `'${next}'`));
const log = 'docs/CHANGELOG.md';
const old = await readFile(log, 'utf8').catch(() => '# 版本记录\n\n');
const date = new Date().toISOString().slice(0, 10);
const [head, ...rest] = old.split('\n\n');
await writeFile(log, [head, `- **${next}**（${date}）${note}`, ...rest].join('\n\n').replace(/\n{3,}/g, '\n\n'));
console.log(next);
