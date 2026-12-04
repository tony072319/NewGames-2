// 把 after/*.json（写作助手交的后续剧情）合成 after.js，供网页和模拟器使用。
// 用法：node zhangmen/build-after.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const all = {};
for (const f of readdirSync(dir + 'after').filter((f) => f.endsWith('.json')).sort()) {
  Object.assign(all, JSON.parse(readFileSync(dir + 'after/' + f, 'utf8')));
}
writeFileSync(dir + 'after.js', '// 由 build-after.mjs 从 after/*.json 生成：每句批语落印之后的后续，和有成败的批语的失败分支。\nexport const AFTER = ' + JSON.stringify(all, null, 1) + ';\n');
console.log(`after.js：${Object.keys(all).length} 张卡`);
