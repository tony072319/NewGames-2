// 看某几个弟子（或某几张帖子）合并以后的样子。写手接旧线用。
// 用法：node tools/npcs.mjs <正文最多几字> <弟子id或帖子id…>，例：node tools/npcs.mjs 1500 g2ruan xb_shen1
import { CARDS } from '../cards.js';
import { EXTRA, AFTER } from '../content.js';
import { withAfter, npcOf, optKeys, optOf } from '../engine.js';
const N = Number(process.argv[2] || 600);
const ids = process.argv.slice(3);
const st = (x) => (Array.isArray(x) ? x.join(' ¶ ') : x || '');
for (const c of withAfter([...CARDS, ...EXTRA], AFTER)) {
  if (!ids.includes(npcOf(c)) && !ids.includes(c.id)) continue;
  if (c.act) { console.log(`- ${c.id} act:${c.act} ${st(c.text).slice(0, 60)}`); continue; }
  const { left, right, more, text, pages, who, id, src, heart, brief, hook, v2, ...rest } = c;
  console.log(`\n### ${id} [${src || 'cards.js'}] ${who} 「${brief || ''}」 ${JSON.stringify(rest)}`);
  console.log('  ' + [text, ...(pages || [])].map(st).join(' ‖ ').slice(0, N));
  for (const k of optKeys(c)) {
    const o = optOf(c, k);
    if (!o) continue;
    const { label, after, fail, kind, dao, fx, v2: _, ...r } = o;
    console.log(`  - ${k}「${label}」${dao || ''} ${JSON.stringify(fx || {})} ${Object.keys(r).length ? JSON.stringify(r) : ''} → ${st(after).slice(0, Math.round(N / 3))}`);
  }
}
