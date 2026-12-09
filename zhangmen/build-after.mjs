// 把写作助手交的内容合成 content.js，供网页和模拟器使用。
//   after/*.json：给已有卡补的东西（后续 after、失败分支 fail、成败类型 kind），按卡 id 和左右合并
//   more/*.json：新卡，每个文件是一个数组，格式和 cards.js 里的卡一样（后续直接写在批语里）
// 用法：node zhangmen/build-after.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const json = (sub) => readdirSync(dir + sub).filter((f) => f.endsWith('.json')).sort().map((f) => [f, JSON.parse(readFileSync(dir + sub + '/' + f, 'utf8'))]);

const after = {};
for (const [, data] of json('after')) {
  for (const [id, sides] of Object.entries(data)) {
    after[id] ||= {};
    for (const [side, add] of Object.entries(sides)) {
      const cur = (after[id][side] ||= {});
      for (const [k, v] of Object.entries(add)) {
        cur[k] = k === 'fail' && cur.fail ? { ...cur.fail, ...v } : v;
      }
    }
  }
}
// remap/*.json：按新数值（灵石 l、弟子 p、名声 m、道心 d）改写过的批语，整个替换 fx，标 v2；_card 改卡本身（出现条件）
for (const [, data] of json('remap')) {
  for (const [id, sides] of Object.entries(data)) {
    after[id] ||= {};
    for (const [side, add] of Object.entries(sides)) {
      if (side === '_card') { after[id]._card = { ...(after[id]._card || {}), ...add }; continue; }
      const cur = (after[id][side] ||= {});
      if (add.fx) cur.fx = add.fx;
      if (add.end !== undefined) cur.end = add.end;
      if (add.fail) cur.fail = { ...(cur.fail || {}), ...add.fail };
      cur.v2 = true;
    }
  }
}
const extra = [];
for (const [f, data] of json('more')) for (const c of data) extra.push({ ...c, src: f });

writeFileSync(dir + 'content.js', '// 由 build-after.mjs 生成，不要手改：改 after/*.json 和 more/*.json 后重新运行它。\n'
  + 'export const AFTER = ' + JSON.stringify(after, null, 1) + ';\n'
  + 'export const EXTRA = ' + JSON.stringify(extra, null, 1) + ';\n');
console.log(`content.js：补充 ${Object.keys(after).length} 张旧卡，新卡 ${extra.length} 张`);
