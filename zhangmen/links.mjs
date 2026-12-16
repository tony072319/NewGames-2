// 剧情连接检查：记号（set / req.has / req.not）、伏笔（seed / echo）是否都接上
import { withAfter, optKeys, optOf, CARRY } from './engine.js';
import { CARDS, HEIRS } from './cards.js';
import { AFTER, EXTRA } from './content.js';
const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
const setBy = {}, usedBy = {}, seeds = {}, echoes = {};
const add = (m, k, id) => ((m[k] ||= new Set()).add(id));
const ENGINE_FLAGS = ['rose0', 'rose1', 'rose2', 'rose3', 'jie_hurt', ...['shen', 'heng', 'lu', 'man', 'xie', 'song'].flatMap((id) => ['passed_' + id, 'c_' + id + '_dead']), ...['w_book', 'w_loan', 'w_p', 'w_m', 'w_pupil', 'w_l']];
for (const c of DECK) {
  for (const k of optKeys(c)) {
    const o = optOf(c, k); if (!o) continue;
    for (const f of [].concat(o.set || [], o.fail?.set || [])) add(setBy, f, c.id);
    for (const f of [].concat(o.unset || [])) add(usedBy, f, c.id + '(unset)');
    if (o.seed) add(seeds, o.seed, c.id);
    if (o.fail?.seed) add(seeds, o.fail.seed, c.id);
  }
  for (const f of [...(c.req?.has || []), ...(c.req?.before || [])]) add(usedBy, f, c.id);
  for (const f of c.req?.not || []) add(usedBy, f, c.id + '(not)');
  if (c.echo) add(echoes, c.echo.flag, c.id);
}
// 庶务的批语也能 set / seed / unset
{
  const { CHORES } = await import('./chores.js');
  for (const t of CHORES) for (const o of [...(t.opts || []), ...(t.esc?.opts || [])]) {
    for (const f of [].concat(o.set || [])) add(setBy, f, 'chore:' + t.id);
    for (const f of [].concat(o.unset || [])) add(usedBy, f, 'chore:' + t.id + '(unset)');
    if (o.seed) add(seeds, o.seed, 'chore:' + t.id);
  }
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

// ---------- 本轮新字段：人情账、选过哪句 ----------
// 内容还在陆续交，这里只报数，不算错
{
  const { CHORES } = await import('./chores.js');
  const MARKS = ['恩', '怨', '诺'];
  const ids = new Set(CHORES.map((t) => t.id));
  const marks = { 恩: [], 怨: [], 诺: [] }, backs = { 恩: [], 怨: [], 诺: [] }, fromBad = [], fromMarkless = [], fromBy = {};
  for (const t of CHORES) {
    for (const o of [...(t.opts || []), ...(t.esc?.opts || [])]) if (MARKS.includes(o.mark)) marks[o.mark].push(t.id);
    if (t.back === undefined) continue;
    const b = typeof t.back === 'string' ? { kind: t.back } : t.back;
    if (b.kind) backs[b.kind]?.push(t.id);
    for (const f of [].concat(b.from || [])) {
      add(fromBy, f, t.id);
      const src = CHORES.find((x) => x.id === f);
      if (!ids.has(f)) fromBad.push(`${t.id} → ${f}`);
      else if (![...(src.opts || []), ...(src.esc?.opts || [])].some((o) => !b.kind || o.mark === b.kind)) fromMarkless.push(`${t.id} → ${f}（那张没有记“${b.kind}”的批语）`);
    }
  }
  console.log('\n人情账：');
  for (const k of MARKS) console.log(`  ${k}：${new Set(marks[k]).size} 张庶务记账，${backs[k].length} 张回头帖接得住${marks[k].length && !backs[k].length ? '  ← 记了账却没有回头帖' : ''}`);
  const hooked = new Set(Object.keys(fromBy));
  const loose = [...new Set([...marks.恩, ...marks.怨, ...marks.诺])].filter((id) => !hooked.has(id));
  console.log(`  点名接某张的回头帖：${Object.values(fromBy).reduce((a, s) => a + s.size, 0)} 张，接住 ${hooked.size} 张庶务；记了账、只靠通用回头帖的 ${loose.length} 张`);
  console.log(`  back.from 指向不存在的庶务：${fromBad.length}${fromBad.length ? '\n    ' + fromBad.join('\n    ') : ''}`);
  console.log(`  back.from 指向的庶务没有对应的记账：${fromMarkless.length}${fromMarkless.length ? '\n    ' + fromMarkless.join('\n    ') : ''}`);
  // 选过哪句
  const byId = Object.fromEntries(DECK.map((c) => [c.id, c]));
  const chose = DECK.filter((c) => c.req?.chose);
  const choseBad = [];
  for (const c of chose) for (const [id, ks] of Object.entries(c.req.chose)) { const t = byId[id]; if (!t) choseBad.push(`${c.id} → ${id}（没有这张卡）`); else for (const k of [].concat(ks)) if (!optOf(t, k)) choseBad.push(`${c.id} → ${id}.${k}（没有这句）`); }
  const likes = DECK.reduce((a, c) => a + (c.more || []).filter((o) => o.like).length, 0);
  console.log(`\n选过哪句：req.chose ${chose.length} 张，指错的 ${choseBad.length}${choseBad.length ? '\n    ' + choseBad.join('\n    ') : ''}；第三四句写了 like 的 ${likes} 句`);
  console.log(`冷却/旧事重提：写了 cool 的 ${DECK.filter((c) => c.cool != null).length} 张，写了 again 的 ${DECK.filter((c) => c.again).length} 张；后事线（req.life）${DECK.filter((c) => c.req?.life != null).length} 张`);
}

// ---------- 剧情丰富这一轮：连场、回响、列传、书信、每代专属 ----------
{
  const byId = Object.fromEntries(DECK.map((c) => [c.id, c]));
  const into = {}, bad = [];
  let afterPages = 0, later = 0, zhuan = 0;
  for (const c of DECK) for (const k of optKeys(c)) {
    const o = optOf(c, k); if (!o) continue;
    for (const x of [o, o.fail || {}]) {
      for (const id of [].concat(x.next || [])) { add(into, id, c.id); if (!byId[id]) bad.push(`${c.id}.${k} → ${id}（没有这张卡）`); else if (!byId[id].part) bad.push(`${c.id}.${k} → ${id}（没写 part）`); }
      if (Array.isArray(x.after)) afterPages++;
      if (x.later) later++;
      if (x.zhuan) zhuan++;
    }
  }
  const parts = DECK.filter((c) => c.part);
  const orphan = parts.filter((c) => !into[c.id]).map((c) => c.id);
  // 连场有多长：从不是 part 的卡出发，顺着 next 走
  const depth = (id, seen = new Set()) => { if (seen.has(id) || !byId[id]) return 0; seen.add(id); const c = byId[id]; let m = 0; for (const k of optKeys(c)) { const o = optOf(c, k); for (const n of [].concat(o?.next || [], o?.fail?.next || [])) m = Math.max(m, depth(n, seen)); } return 1 + m; };
  const heads = DECK.filter((c) => !c.part && optKeys(c).some((k) => optOf(c, k)?.next));
  const loops = [];
  const walk = (id, path) => { if (path.includes(id)) { loops.push([...path, id].join(' → ')); return; } const c = byId[id]; if (!c) return; for (const k of optKeys(c)) { const o = optOf(c, k); for (const n of [].concat(o?.next || [], o?.fail?.next || [])) walk(n, [...path, id]); } };
  for (const h of heads) walk(h.id, []);
  console.log(`\n连场：开头 ${heads.length} 张，被接的 part 卡 ${parts.length} 张，最长 ${Math.max(0, ...heads.map((h) => depth(h.id)))} 张；指错的 ${bad.length}${bad.length ? '\n    ' + bad.join('\n    ') : ''}；没人接的 part 卡 ${orphan.length}${orphan.length ? '：' + orphan.join(', ') : ''}；绕圈的 ${loops.length}${loops.length ? '\n    ' + [...new Set(loops)].slice(0, 10).join('\n    ') : ''}`);
  console.log(`分页：正文写了 pages 的 ${DECK.filter((c) => c.pages).length} 张，后果分页的批语 ${afterPages} 句；书信 ${DECK.filter((c) => c.letter).length} 封`);
  console.log(`回响（later）${later} 句，列传句（zhuan）${zhuan} 句；每代专属：只到某代为止（gensMax）的 ${DECK.filter((c) => c.req?.gensMax != null).length} 张`);
  try { const { XIANBI } = await import('./story/xianbi.js'); const by = [0, 1, 2, 3].map((q) => XIANBI.filter((x) => x.season == null || x.season === q).length); console.log(`闲笔 ${XIANBI.length} 句（春夏秋冬能用的：${by.join('/')}）`); } catch (e) { console.log('闲笔读不出来：' + e.message); }
}
