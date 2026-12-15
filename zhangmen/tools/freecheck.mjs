// 找"白拿"的庶务选项：只加不减的选项，或者某个选项在每一项上都不比别的差。
// 用法：node tools/freecheck.mjs chores-n5.js [更多文件]   不给文件就查全部
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const keys = ['l', 'p', 'm', 'd', 'x'];
let files = process.argv.slice(2);
if (!files.length) files = readdirSync(dir).filter((f) => /^chores-.*\.js$/.test(f)).concat('chores.js');
let total = 0;
const other = new Set();
for (const g of readdirSync(dir).filter((x) => /^chores-.*\.js$/.test(x))) for (const arr of Object.values(await import(join(dir, g)))) if (Array.isArray(arr)) for (const c of arr) c?.id && other.add(c.id);
for (const f of files) {
  const mod = await import(join(dir, f));
  for (const arr of Object.values(mod)) if (Array.isArray(arr)) for (const c of arr) {
    if (!c?.opts || c.opts.length < 2) continue;
    if (f === 'chores.js' && other.has(c.id)) continue;
    const v = c.opts.map((o) => o.fx || {});
    const bad = [];
    v.forEach((fx, i) => {
      const vals = Object.values(fx);
      const costAff = (c.opts[i].aff || 0) < 0;
      if (vals.some((x) => x > 0) && vals.every((x) => x >= 0) && !costAff) bad.push(`#${i}只加不减`);
    });
    v.forEach((a, i) => { if (v.every((b, j) => i === j || keys.every((k) => (a[k] || 0) >= (b[k] || 0))) && Object.values(a).some((x) => x)) bad.push(`#${i}压过别的选项`); });
    if (bad.length) { total++; console.log(`${f}\t${c.id}\t${bad.join(' ')}\t${c.opts.map((o) => o.label + JSON.stringify(o.fx || {})).join(' | ')}`); }
  }
}
console.log('共', total);
