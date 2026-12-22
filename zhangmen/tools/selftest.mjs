// 自测：onceVer / alt once / pool / re / ny_build 轮换 / 旧存档
import { newMeta, newReign, pickChores, openDesk, startYear, endSeason, absYear, fixMeta, NY_BUILD_OPEN, choose } from '../engine.js';
import { CARDS, HEIRS } from '../cards.js';
import { CHORES } from '../chores.js';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const O = (dao, label = '好', res = '办了') => ({ label, res, dao, fx: { l: 1 } });
const base = (id, extra = {}) => ({ id, cat: 'rule', who: '执事', text: id + '原文', scene: id + '原文场景', opts: [O('jing'), O('ren')], ...extra });
const fresh = () => { const meta = newMeta(); const s = newReign(undefined, meta, rng); s.turn = 5; return { meta, s }; };

// 1. onceVer：三种写法各出一回，之后不再出
{
  const { meta, s } = fresh();
  const A = base('t_once', { onceVer: true, alt: [{ text: 'A1', scene: 'A1场景' }, { text: 'A2', scene: 'A2场景' }] });
  const filler = base('t_fill');
  const seen = [];
  for (let i = 0; i < 30; i++) { s.season = i % 4; s.choreRecent = []; for (const ch of pickChores(s, meta, HEIRS, rng, [A, filler], 2)) if (ch.id === 't_once') seen.push(ch.text); }
  ok(seen.length === 3 && new Set(seen).size === 3, `onceVer：30 季里出了 ${seen.length} 回、${new Set(seen).size} 种写法（要 3/3）：${seen.join('、')}`);
  // 跨代：meta 传下去仍不出
  const s2 = newReign(undefined, meta, rng); s2.turn = 3;
  let again = 0; for (let i = 0; i < 10; i++) { s2.choreRecent = []; for (const ch of pickChores(s2, meta, HEIRS, rng, [A, filler], 2)) if (ch.id === 't_once') again++; }
  ok(again === 0, `onceVer：换代后再出 ${again} 回（要 0）`);
}
// 2. alt once：那一种只出一回，其余照常轮，整件不被封
{
  const { meta, s } = fresh();
  const B = base('t_alto', { alt: [{ text: 'B1', scene: 'B1场景', once: true }, { text: 'B2', scene: 'B2场景' }] });
  const cnt = {};
  for (let i = 0; i < 40; i++) { s.choreRecent = []; for (const ch of pickChores(s, meta, HEIRS, rng, [B], 1)) { cnt[ch.text] = (cnt[ch.text] || 0) + 1; if (ch.once) cnt.ONCEFLAG = 1; } }
  ok(cnt.B1 === 1 && cnt.B2 > 5 && cnt.t_alto原文 > 5 && !cnt.ONCEFLAG, `alt once：B1 ${cnt.B1} 回、B2 ${cnt.B2}、原文 ${cnt.t_alto原文}，整件没被标 once：${!cnt.ONCEFLAG}`);
  ok(!meta.choreOnce.t_alto, 'alt once 不会写进 meta.choreOnce（整件不被封）');
}
// 3. 开春拜师：通用 recruit 一直在，onceVer 的拜师帖出完就没
{
  const { meta, s } = fresh();
  const R0 = base('recruit', { s: [0], text: '今春有孩子来拜师' });
  const R1 = base('recruit_t', { s: [0], onceVer: true, text: '猎户领儿子来', alt: [{ text: '猎户又来', scene: 'x' }] });
  const other = [base('o1'), base('o2'), base('o3')];
  let springs = 0, withRec = 0, r1 = 0, two = 0;
  for (let y = 0; y < 20; y++) { s.season = 0; springs++; const out = pickChores(s, meta, HEIRS, rng, [R0, R1, ...other], 3); const recs = out.filter((c) => c.id.startsWith('recruit')); if (recs.length) withRec++; if (recs.length > 1) two++; r1 += recs.filter((c) => c.id === 'recruit_t').length; }
  ok(withRec === springs && two === 0 && r1 === 2, `拜师：${springs} 个春天里 ${withRec} 个有拜师帖、${two} 个出两张、猎户 ${r1} 回（要 20/0/2）`);
}
// 4. pool：每次挑一条、不连着重、{prev} 能用、label/res/heart/esc 都换
{
  const { meta, s } = fresh();
  meta.history.push({ name: '老赵' }); meta.gens = 1; meta.lastEnd = 'old';
  const C = base('t_pool', { text: '{p.who}来借{p.thing}', scene: '{p.who}说{p.why}', heart: '心里：{p.who}', pool: { p: [
    { who: '张三', thing: '锄头', why: '地荒了' }, { who: '李四', thing: '米', why: '{prev}当年借过他' }, { who: '王五', thing: '牛', why: '牛病了' } ] },
    opts: [{ label: '借给{p.who}', res: '{p.who}扛着{p.thing}走了', dao: 'ren', fx: { l: -1 } }, O('jing')],
    alt: [{ text: '{p.who}又来了', scene: '还是{p.thing}' }] });
  const got = []; let bad = 0, prevOk = false, altOk = false;
  for (let i = 0; i < 40; i++) { s.turn = 5 + i; s.choreRecent = []; const [ch] = pickChores(s, meta, HEIRS, rng, [C], 1); got.push(ch.text);
    const all = JSON.stringify(ch); if (/\{p\.|\{prev\}/.test(all)) bad++; if (ch.scene.includes('老赵当年借过他')) prevOk = true; if (ch.text.endsWith('又来了') && !/\{/.test(ch.scene)) altOk = true;
    if (ch.ver == null) { const who = ch.text.slice(0, 2); if (!ch.opts[0].label.includes(who) || !ch.opts[0].res.includes(who) || !ch.heart.includes(who)) bad++; } }
  const whos = got.map((t) => t.slice(0, 2)); let rep = 0; for (let i = 1; i < whos.length; i++) if (whos[i] === whos[i - 1]) rep++;
  ok(bad === 0, `pool：没换掉的占位符/对不上的批语 ${bad} 处（要 0）`);
  ok(rep === 0 && new Set(whos).size === 3, `pool：40 回里连着同一条 ${rep} 次（要 0），用到 ${new Set(whos).size} 条`);
  ok(prevOk, 'pool：字段里的 {prev} 换成了前任名字');
  ok(altOk, 'pool：alt 写法也能用顶层 pool');
  ok(meta.chorePool.t_pool && Array.isArray(meta.chorePool.t_pool.p), 'pool：上回挑的记在 meta.chorePool');
  // 急件 esc 也换
  const D = base('t_due', { due: true, pool: { k: [{ a: '甲' }, { a: '乙' }] }, text: '{k.a}的急件', esc: { text: '{k.a}急了', scene: '{k.a}在门口', opts: [O('jing', '见{k.a}'), O('ren')] } });
  s.choreRecent = []; const [dc] = pickChores(s, meta, HEIRS, rng, [D], 1);
  ok(dc.esc && !/\{k\./.test(JSON.stringify(dc)) && dc.esc.text[0] === dc.text[0], `pool：急件 esc 跟原帖用同一条（${dc.text} / ${dc.esc?.text}）`);
}
// 5. re：出过的卡再出换说法；前任出过、有 again 的用 again
{
  const card = { id: 't_re', who: '刘掌柜 · 钱庄', text: '原文：刘掌柜来放贷。', hook: '原钩子', brief: '原摘要', left: { label: '借', fx: { l: 5 } }, right: { label: '不借', fx: { d: 1 } }, re: { text: '又来：刘掌柜又上山了。', hook: '又一回' } };
  const { meta, s } = fresh();
  const desk = () => { s.backlog = []; s.recent = []; openDesk(s, [card], meta, HEIRS, rng, []); return s.desk.find((it) => it.k === 'story' && it.card.id === 't_re')?.card; };
  let c1 = null; for (let i = 0; i < 20 && !c1; i++) c1 = desk();
  ok(c1 && c1.text.startsWith('原文') && c1.hook === '原钩子', `re：头一回出原文（${c1?.text}）`);
  s.lastAt.t_re = absYear(s) - 20;
  let c2 = null; for (let i = 0; i < 20 && !c2; i++) c2 = desk();
  ok(c2 && c2.text.startsWith('又来') && c2.hook === '又一回' && c2.brief === '原摘要' && c2.isRe, `re：出过再出换 re（${c2?.text} / ${c2?.hook} / ${c2?.brief}）`);
  // again 优先
  const card2 = { ...card, again: { text: '旧事重提：师父那年借过。' } };
  meta.picks.t_re = { g: 0, label: '借', k: 'left' }; s.gen = 2;
  let c3 = null; for (let i = 0; i < 20 && !c3; i++) { s.backlog = []; s.recent = []; openDesk(s, [card2], meta, HEIRS, rng, []); c3 = s.desk.find((it) => it.k === 'story' && it.card.id === 't_re')?.card; }
  ok(c3 && c3.text.startsWith('旧事重提') && c3.hook === '原钩子' && !c3.isRe, `re：前任出过、有 again 时用 again、不叠 re（${c3?.text} / ${c3?.hook}）`);
  // 开年帖也换
  const ny = { id: 't_ny', newyear: true, who: '执事 · 开年', text: '开年原文', left: { label: 'a', fx: {} }, right: { label: 'b', fx: {} }, re: { text: '开年又一回' } };
  s.lastAt.t_ny = absYear(s) - 3; s.nyCard = ny; s.season = 0; s.backlog = []; openDesk(s, [], meta, HEIRS, rng, []);
  ok(s.desk[0].card.text === '开年又一回' && ny.text === '开年原文', `re：写好的开年帖出过再出也换（${s.desk[0].card.text}），原卡没被改`);
}
// 5c. re 写几种：第二回 re[0]、第三回 re[1]、第四回又 re[0]；批了才算一回（choose → markUsed 记 s.reN）
{
  const card = { id: 't_ra', who: '刘掌柜 · 钱庄', text: '原文', left: { label: '借', fx: { l: 1 }, dao: 'jing' }, right: { label: '不借', fx: { d: 1 }, dao: 'ren' }, re: [{ text: '又一' }, { text: '又二' }] };
  const { meta, s } = fresh();
  const seen = [];
  for (let round = 0; round < 4; round++) {
    let c = null;
    for (let i = 0; i < 30 && !c; i++) { s.backlog = []; s.recent = []; s.usedReign = {}; s.used = {}; openDesk(s, [card], meta, HEIRS, rng, []); c = s.desk.find((it) => it.k === 'story' && it.card.id === 't_ra')?.card; }
    seen.push(c?.text);
    s.card = c; choose(s, 'left', rng, meta, HEIRS);
    s.turn += 20; if (s.lastAt.t_ra != null) s.lastAt.t_ra -= 20;
  }
  ok(seen.join(',') === '原文,又一,又二,又一', `re 几种轮着用：${seen.join(' → ')}（要 原文 → 又一 → 又二 → 又一），s.reN=${s.reN?.t_ra}`);
}
// 5d. 问闭关：这一脉头一回原文，往后轮 ASK_RE
{
  const { meta, s } = fresh(); s.gen = 2;
  const heads = [];
  for (let i = 0; i < 4; i++) { s.season = 0; s.x = 100; s.backlog = []; s.recent = []; openDesk(s, [], meta, HEIRS, rng, []); const c = s.desk.find((it) => it.card?.id === 'ask')?.card; heads.push(c ? c.text.slice(0, 6) : '无'); }
  ok(heads[0].startsWith('掌门修为') && new Set(heads).size === 4 && !heads.includes('无'), `问闭关轮换：${heads.join(' / ')}`);
}
// 5b. 执事接着批的连场：下一张头一回出，不换 re；再来一回才换
{
  const A = { id: 't_head', who: '甲 · 山下', text: '连场开头', left: { label: '接', fx: {}, next: 't_part', dao: 'jing' }, right: { label: '也接', fx: {}, next: 't_part', dao: 'ren' } };
  const B = { id: 't_part', part: true, who: '乙 · 山下', text: '连场下一张原文', left: { label: 'a', fx: {}, dao: 'jing' }, right: { label: 'b', fx: {}, dao: 'ren' }, re: { text: '连场下一张又一回' } };
  const { meta, s } = fresh();
  const run = () => { s.desk = [{ k: 'story', card: A, done: null }]; s.phase = 'desk'; s.ledger = []; s.cost = 0; endSeason(s, [A, B], meta, HEIRS, rng); return s.desk.find((it) => it.card?.id === 't_part')?.card; };
  const b1 = run();
  ok(b1 && b1.text === '连场下一张原文', `re：执事接着批的连场，头一回是原文（${b1?.text}）`);
  s.turn += 10; s.season = 0;
  const b2 = run();
  ok(b2 && b2.text === '连场下一张又一回', `re：连场下一张再来一回换 re（${b2?.text}）`);
}
// 6. ny_build 开头轮换
{
  const { meta, s } = fresh();
  s.v.l = 999; const heads = [];
  for (let y = 0; y < 16; y++) { s.turn = 5 + y; startYear(s, [], meta, HEIRS, rng, []); const c = s.desk.find((it) => it.ny)?.card; if (c?.id === 'ny_build') heads.push(NY_BUILD_OPEN.findIndex((h) => c.text.startsWith(h))); }
  let rep = 0; for (let i = 1; i < heads.length; i++) if (heads[i] === heads[i - 1]) rep++;
  ok(heads.length >= 8 && rep === 0 && !heads.includes(-1) && new Set(heads).size === Math.min(heads.length, NY_BUILD_OPEN.length), `ny_build：${heads.length} 回动土，开头 ${heads.join(',')}，连着重 ${rep} 次，用到 ${new Set(heads).size}/${NY_BUILD_OPEN.length} 种`);
}
// 7. 旧存档：meta 没有 chorePool / choreVer / choreLast，s 没有 lastAt，照常跑真内容
{
  const { meta, s } = fresh();
  for (const k of ['chorePool', 'choreVer', 'choreLast', 'nyBuildV']) delete meta[k];
  meta.choreSeen = ['recruit', 'recruit_n2_a'];
  delete s.lastAt;
  let err = null, n = 0;
  try { for (let y = 0; y < 12; y++) { s.turn = 5 + y; startYear(s, CARDS, meta, HEIRS, rng); n += s.desk.length; for (let q = 1; q < 4; q++) { s.season = q; openDesk(s, CARDS, meta, HEIRS, rng); n += s.desk.length; } } } catch (e) { err = e; }
  ok(!err && n > 100 && meta.chorePool && meta.choreVer, `旧存档：跑 12 年没报错（${err ? err.stack : n + ' 件案头'}），新字段补上了`);
  // 旧存档 choreVer 里已有的写法：onceVer 的当出过
  const m2 = newMeta(); delete m2.chorePool; m2.choreVer = { t_once2: [0, 1] }; fixMeta(m2);
  const s2 = newReign(undefined, m2, rng); s2.turn = 3;
  const E = base('t_once2', { onceVer: true, alt: [{ text: 'E1', scene: 'x' }, { text: 'E2', scene: 'y' }] });
  const ts = []; for (let i = 0; i < 10; i++) { s2.choreRecent = []; for (const ch of pickChores(s2, m2, HEIRS, rng, [E, base('f2')], 2)) if (ch.id === 't_once2') ts.push(ch.text); }
  ok(ts.length === 1 && ts[0] === 'E2', `旧存档：choreVer 里记过的写法算出过，只剩 E2 出了一回（${ts.join('、')}）`);
}
// 8. 真内容：拜师帖每个春天都有
{
  const { meta, s } = fresh(); let miss = 0;
  for (let y = 0; y < 60; y++) { s.turn = 5 + y; s.season = 0; s.choreRecent = []; const out = pickChores(s, meta, HEIRS, rng, CHORES, 4); if (!out.some((c) => c.id === 'recruit' || c.id.startsWith('recruit_'))) miss++; }
  ok(miss === 0, `真内容：60 个春天里没有拜师帖的 ${miss} 个（要 0）`);
}
console.log(fails ? `\n${fails} 项没过` : '\n全部通过');
process.exit(fails ? 1 : 0);
