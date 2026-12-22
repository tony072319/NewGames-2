// 打印旧版（zhangmen/）的原帖：node zhangmen2/tools/oldcard.mjs xb_shen1 'arc_shen*'
// 大事：node zhangmen2/tools/oldcard.mjs q:yue　　弟子的结局、走、死、散：node zhangmen2/tools/oldcard.mjs arc:2 ruan
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const OLD = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../zhangmen'), imp = (f) => import(pathToFileURL(path.join(OLD, f)).href);
const args = process.argv.slice(2), j = (x) => Array.isArray(x) ? x.join(' ¶ ') : (x || '');
const body = (o, pad = '   ') => { console.log(pad + j(o.after || o.text)); if (o.fail) console.log(pad + '砸：' + j(o.fail.after || o.fail.text)); };
const show = (c, A = {}) => {
  console.log(`\n### ${c.id || ''}  ${c.who || ''}  「${c.brief || ''}」 art:${c.art || ''}`); console.log(j(c.text)); if (c.pages) console.log(' ¶ ' + j(c.pages)); if (c.heart) console.log('  心：' + j(c.heart));
  const a = A[c.id] || {}; for (const o of [c.left && { ...c.left, ...(a.left || {}) }, c.right && { ...c.right, ...(a.right || {}) }, ...(c.more || []).map((m, i) => ({ ...m, ...(a['m' + i] || {}) }))].filter(Boolean)) { console.log(` · ${o.label} ${o.fx ? JSON.stringify(o.fx) : ''}`); body(o); }
};
if (args[0]?.startsWith('q:')) for (const c of JSON.parse(fs.readFileSync(path.join(OLD, `more/q-${args[0].slice(2)}.json`), 'utf8'))) show(c);
else if (args[0]?.startsWith('arc:')) {
  const o = Object.values(await imp(`dis/arc${args[0].slice(4)}.js`))[0], k = Object.keys(o).find((x) => x.endsWith(args[1] || '')); console.log(k ? JSON.stringify(o[k], null, 1) : '没有这个人');
} else {
  const M = await imp('content.js'), { CARDS } = await imp('cards.js'), all = [...CARDS, ...(M.EXTRA || [])], seen = new Set(all.map((c) => c.id));
  for (const f of fs.readdirSync(path.join(OLD, 'more')).filter((x) => x.endsWith('.json'))) { const d = JSON.parse(fs.readFileSync(path.join(OLD, 'more', f), 'utf8')), cs = Array.isArray(d) ? d : d.cards; for (const c of Array.isArray(cs) ? cs : []) if (c?.id && !seen.has(c.id)) { all.push(c); seen.add(c.id); } }
  for (const q of args) { const re = new RegExp('^' + q.replace(/\*/g, '.*') + '$'), hit = all.filter((c) => re.test(c.id)); if (!hit.length) console.log('没有：' + q); hit.forEach((c) => show(c, M.AFTER || {})); }
}
