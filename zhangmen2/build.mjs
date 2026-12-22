// 把写手的稿子合成 content.js：node zhangmen2/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), D = path.join(H, 'text');
const C = { trios: {}, events: {}, debts: [], low: { l: [], p: [], m: [], d: [] } };
for (const f of fs.readdirSync(D).filter((x) => x.endsWith('.json')).sort()) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch (e) { console.log('跳过', f, e.message); continue; }
  if (/^trio/.test(f)) C.trios[j.set] = j; else if (/^ev-/.test(f)) C.events[j.id] = j; else if (/^debt/.test(f)) C.debts.push(...j); else if (/^low/.test(f)) for (const k of Object.keys(C.low)) C.low[k].push(...(j[k] || []));
}
fs.writeFileSync(path.join(H, 'content.js'), '// 由 build.mjs 从 text/*.json 合成，别手改。\nexport const C = ' + JSON.stringify(C) + ';\n');
console.log(`弟子 ${Object.keys(C.trios).length} 组，大事 ${Object.keys(C.events).length} 桩，旧账 ${C.debts.length} 桩，救急 ${Object.values(C.low).flat().length} 张`);
