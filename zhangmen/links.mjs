// 剧情连接检查：记号（set / req.has / req.not）、伏笔（seed / echo）是否都接上
import { withAfter, optKeys, optOf, CARRY } from './engine.js';
import { CARDS, HEIRS } from './cards.js';
import { AFTER, EXTRA } from './content.js';
const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
const setBy = {}, usedBy = {}, seeds = {}, echoes = {};
const add = (m, k, id) => ((m[k] ||= new Set()).add(id));
const ENGINE_FLAGS = ['rose0', 'rose1', 'rose2', 'rose3', 'jie_hurt'];
for (const c of DECK) {
  for (const k of optKeys(c)) {
    const o = optOf(c, k); if (!o) continue;
    for (const f of [].concat(o.set || [], o.fail?.set || [])) add(setBy, f, c.id);
    for (const f of [].concat(o.unset || [])) add(usedBy, f, c.id + '(unset)');
    if (o.seed) add(seeds, o.seed, c.id);
    if (o.fail?.seed) add(seeds, o.fail.seed, c.id);
  }
  for (const f of c.req?.has || []) add(usedBy, f, c.id);
  for (const f of c.req?.not || []) add(usedBy, f, c.id + '(not)');
  if (c.echo) add(echoes, c.echo.flag, c.id);
}
for (const h of Object.values(HEIRS)) { if (h.need) add(usedBy, h.need, 'HEIRS'); for (const f of h.not || []) add(usedBy, f, 'HEIRS(not)'); }
const broken = Object.keys(usedBy).filter((f) => !setBy[f] && !ENGINE_FLAGS.includes(f) && [...usedBy[f]].some((x) => !x.endsWith('(not)') && !x.endsWith('(unset)')));
const dangling = Object.keys(setBy).filter((f) => !usedBy[f]);
const seedNoEcho = Object.keys(seeds).filter((f) => !echoes[f]);
const echoNoSeed = Object.keys(echoes).filter((f) => !seeds[f]);
const show = (t, list, m) => console.log(`\n${t}：${list.length}\n` + list.map((f) => `  ${f} ← ${[...(m[f] || [])].join(', ')}`).join('\n'));
show('要这个记号、却没有卡会设它（剧情接不上）', broken, usedBy);
show('设了记号、却没有卡用它（伏笔落空）', dangling, setBy);
show('埋了伏笔、没有回响', seedNoEcho, seeds);
show('有回响、没埋伏笔', echoNoSeed, echoes);
// 跨代的记号：不是 c_ 开头的不会传给下一代。用它的卡要求 gens 比设它的卡大，就接不上
const gensOf = (id) => DECK.find((c) => c.id === id)?.req?.gens || 0;
const cross = Object.keys(usedBy).filter((f) => !f.startsWith('c_') && !CARRY.includes(f) && setBy[f] && [...usedBy[f]].some((u) => !u.includes('(') && u !== 'HEIRS' && gensOf(u) > Math.max(...[...setBy[f]].map(gensOf))));
show('非 c_ 记号却要跨代才用得上', cross, usedBy);
