// 弟子主线、大目标的内容检查（2026-12-22）。用法：node tools/arccheck.mjs [arc1|arc2|arc3|arc4|大目标id]，不带参数查全部。
// 写手交稿前跑到 0 个错。check.mjs 查单张帖子的格式，这里查一整条线接不接得上。
import { CARDS, HEIRS } from '../cards.js';
import { AFTER, EXTRA } from '../content.js';
import { withAfter, optKeys, optOf, npcOf } from '../engine.js';
import { QUESTS } from '../quests.js';
import { ARC1 } from '../dis/arc1.js';
import { ARC2 } from '../dis/arc2.js';
import { ARC3 } from '../dis/arc3.js';
import { ARC4 } from '../dis/arc4.js';
import { H1_CHORES } from '../chores-h1.js';
import { H2_CHORES } from '../chores-h2.js';
import { H3_CHORES } from '../chores-h3.js';
import { H4_CHORES } from '../chores-h4.js';

const only = process.argv[2];
const D = Object.fromEntries(withAfter([...CARDS, ...EXTRA], AFTER).map((c) => [c.id, c]));
const len = (t) => [...String(t || '')].length;
let bad = 0;
const err = (w, m) => { bad++; console.log(`错  ${w}：${m}`); };
const WHO = { arc1: ['shen', 'heng', 'lu'], arc2: ['g2ruan', 'g2gan', 'g2luo'], arc3: ['g3sui', 'g3liang', 'g3nian'], arc4: ['g4zheng', 'g4que', 'g4ruo'] };
const all = (c) => optKeys(c).map((k) => [k, optOf(c, k)]).filter(([, o]) => o);
const flat = (x) => [].concat(x ?? []).join('');

for (const [file, A] of Object.entries({ arc1: ARC1, arc2: ARC2, arc3: ARC3, arc4: ARC4 })) {
  if (only && only !== file) continue;
  for (const id of WHO[file]) {
    const a = A[id];
    const name = HEIRS[id].name;
    if (!a) { err(file, `还没写 ${name}（${id}）`); continue; }
    const w = `${name}`;
    if (!a.want || len(a.want) > 16) err(w, `want 要 1–16 字（现在 ${len(a.want)}）`);
    if (!a.hint || len(a.hint) > 16) err(w, `hint 要 1–16 字（现在 ${len(a.hint)}）`);
    if (!Array.isArray(a.beats) || a.beats.length < 4) err(w, 'beats 至少四张');
    if (!Array.isArray(a.at) || a.at.length !== (a.beats || []).length) err(w, 'at 要和 beats 一样长');
    if (!(Number.isInteger(a.wantAt) && a.wantAt >= 1 && a.wantAt <= (a.beats || []).length)) err(w, 'wantAt 写第几张以后露出想要的东西');
    for (const [k, lo, hi] of [['gone', 30, 110], ['die', 50, 160]]) if (len(a[k]) < lo || len(a[k]) > hi) err(w, `${k} ${len(a[k])} 字，要 ${lo}–${hi}`);
    for (const k of ['near', 'far']) {
      if (len(a.take?.[k]) < 90 || len(a.take?.[k]) > 260) err(w, `take.${k} ${len(a.take?.[k])} 字，要 90–260`);
      if (len(a.pass?.[k]) < 20 || len(a.pass?.[k]) > 80) err(w, `pass.${k} ${len(a.pass?.[k])} 字，要 20–80`);
    }
    const cards = [...(a.beats || []).flat(), a.ends?.a, a.ends?.b, a.bye, a.foe];
    for (const cid of cards) {
      const c = D[cid];
      if (!cid) { err(w, 'ends.a / ends.b / bye / foe 都要写卡 id'); continue; }
      if (!c) { err(w, `没有这张帖子 ${cid}`); continue; }
      if (npcOf(c) !== id && !(c.also || []).includes(id) && !(a.beats || []).flat().slice(0, 1).includes(cid)) err(w, `${cid} 的 who 要以“${name}”开头，或者写 also: ["${id}"]`);
      if (c.part) err(w, `${cid} 写了 part，引擎排不出来`);
      if (!c.once) err(w, `${cid} 要写 once: true`);
      if (!c.brief) err(w, `${cid} 缺 brief（传位那页要用）`);
      if (all(c).length < 3 && !(a.beats || []).flat().slice(0, 2).includes(cid)) err(w, `${cid} 只有 ${all(c).length} 句批语，至少三句`);
    }
    for (const cid of (a.beats || []).slice(1).flat()) {
      const c = D[cid]; if (!c) continue;
      const ws = all(c).map(([, o]) => o.wish || 0);
      if (!ws.includes(1)) err(w, `${cid} 没有一句 wish: 1`);
      if (!ws.includes(-1)) err(w, `${cid} 没有一句 wish: -1`);
    }
    for (const k of ['a', 'b']) {
      const c = D[a.ends?.[k]]; if (!c) continue;
      const names = all(c).map(([, o]) => o.arcEnd);
      if (names.some((x) => !x)) err(w, `${c.id}（结局 ${k}）每句批语都要写 arcEnd`);
      if (new Set(names).size !== names.length) err(w, `${c.id} 的 arcEnd 有重的`);
      if (k === 'a' && !all(c).some(([, o]) => o.legacy)) err(w, `${c.id}（结局 a）至少一句要留 legacy`);
      if (!all(c).some(([, o]) => o.zhuan)) err(w, `${c.id} 至少一句写 zhuan`);
    }
    const bye = D[a.bye];
    if (bye) {
      const os = all(bye).map(([, o]) => o);
      if (!os.some((o) => o.fate?.[id] === 'gone')) err(w, `${bye.id}（离开）要有一句 fate: {"${id}": "gone"}`);
      if (!os.some((o) => o.fate?.[id] !== 'gone' && (o.aff?.[id] || 0) >= 1)) err(w, `${bye.id}（离开）要有一句把人留住（aff ≥ 1，不写 fate）`);
      if (!os.some((o) => [].concat(o.set || []).includes(`c_${id}_foe`))) err(w, `${bye.id}（离开）要有一句翻脸：set 里有 c_${id}_foe`);
    }
    const foe = D[a.foe];
    if (foe && !(foe.req?.has || []).includes(`c_${id}_foe`)) err(w, `${foe.id}（反目）req.has 要写 c_${id}_foe`);
    if (foe && !all(foe).some(([, o]) => o.fate?.[id] === 'back')) err(w, `${foe.id}（反目）要有一句能把人认回来：fate: {"${id}": "back"}, unset`);
  }
}
// 主角的庶务（chores-hN.js）和圆满以后的讲道帖（more/arc-tN.json）
const seenId = new Set();
for (const [file, A, H] of [['arc1', ARC1, H1_CHORES], ['arc2', ARC2, H2_CHORES], ['arc3', ARC3, H3_CHORES], ['arc4', ARC4, H4_CHORES]]) {
  if (only && only !== file) continue;
  for (const t of H) {
    const w = `庶务 ${t.id}`;
    if (seenId.has(t.id)) err(w, 'id 重了'); seenId.add(t.id);
    const a = A[t.arc?.id];
    if (!a) { err(w, `arc.id 要是 ${WHO[file].join('、')} 里的一个`); continue; }
    if (!t.once) err(w, '要写 once: true');
    if ('min' in t.arc && !(t.arc.min >= 1 && t.arc.min <= a.beats.length)) err(w, `arc.min 要在 1–${a.beats.length}`);
    if (t.arc.side && !['a', 'b'].includes(t.arc.side)) err(w, "arc.side 写 'a' 或 'b'");
    if (t.arc.is) { const names = ['a', 'b'].flatMap((k) => all(D[a.ends[k]]).map(([, o]) => o.arcEnd)); for (const x of t.arc.is) if (!names.includes(x)) err(w, `arc.is 里的“${x}”不是他的结局名（${names.join('、')}）`); }
    if (!t.arc.is && !t.arc.side && !t.arc.min) err(w, 'arc 里要写 min、side、is 其中一样');
    const name = HEIRS[t.arc.id].name;
    if (!`${t.text}${t.scene}`.includes(name)) err(w, `正文里没提${name}`);
    if (len(t.text) < 6 || len(t.text) > 24) err(w, `text ${len(t.text)} 字，要 6–24`);
    if (len(t.scene) < 40 || len(t.scene) > 130) err(w, `scene ${len(t.scene)} 字，要 40–130`);
    if (!t.heart || len(t.heart) > 45) err(w, `heart 要 1–45 字（现在 ${len(t.heart)}）`);
    if ((t.opts || []).length !== 3) err(w, '要三句批语');
    for (const [i, o] of (t.opts || []).entries()) {
      if (len(o.label) > 14) err(w, `第${i + 1}句 label ${len(o.label)} 字，最多 14`);
      if (len(o.res) < 25 || len(o.res) > 100) err(w, `第${i + 1}句 res ${len(o.res)} 字，要 25–100`);
      if (!['ren', 'ying', 'jing', 'yin'].includes(o.dao)) err(w, `第${i + 1}句缺 dao`);
      const vs = [...Object.values(o.fx || {}), o.aff || 0];
      if (!vs.some((v) => v < 0)) err(w, `第${i + 1}句没有代价`);
      if (!vs.some((v) => v > 0)) err(w, `第${i + 1}句没有好处`);
    }
    if (new Set((t.opts || []).map((o) => o.dao)).size < 3) err(w, '三句的 dao 要各不相同');
  }
  if (H.length) for (const id of WHO[file]) {
    const n = (f) => H.filter((t) => t.arc?.id === id && f(t.arc)).length;
    const isIn = (k) => (x) => x.side === k || (x.is || []).some((v) => all(D[A[id].ends[k]]).some(([, o]) => o.arcEnd === v));
    if (n((x) => x.min) < 2 || n(isIn('a')) < 2 || n(isIn('b')) < 2) err(HEIRS[id].name, `庶务：没走完的 ${n((x) => x.min)} 件、如愿 ${n(isIn('a'))} 件、没如愿 ${n(isIn('b'))} 件，各要两件`);
    const T = Object.values(D).filter((c) => c.act === 'teach' && c.npc === id && c.arcEnd);
    if (T.length !== 1) err(HEIRS[id].name, `圆满以后的讲道帖要正好一张（现在 ${T.length}）`);
    else if ([].concat(T[0].re || []).length < 2) err(HEIRS[id].name, `${T[0].id} 的 re 至少两种写法`);
  }
}
for (const [id, q] of Object.entries(QUESTS)) {
  if (only && only !== id) continue;
  const w = q.name;
  for (const cid of [q.start, ...q.prep, ...q.rounds.map((r) => r[0]), ...Object.values(q.ends)]) if (!D[cid]) err(w, `没有这张帖子 ${cid}`);
  const st = D[q.start];
  if (st) {
    if (!JSON.stringify(st).includes('{qn}')) err(w, `${q.start} 正文要写 {qn}（还有几年）`);
    const os = all(st).map(([, o]) => o);
    if (os.filter((o) => o.prep).length < 2) err(w, `${q.start} 至少两句写 prep`);
  }
  for (const cid of q.prep) { const c = D[cid]; if (!c) continue; const os = all(c).map(([, o]) => o); if (!os.some((o) => Object.values(o.prep || {}).some((v) => v > 0))) err(w, `${cid} 要有一句加准备点`); if (!os.some((o) => !o.prep || Object.values(o.prep).some((v) => v < 0))) err(w, `${cid} 要有一句不加、或者减准备点（眼前的好处）`); }
  q.rounds.forEach(([cid, k], i) => {
    const c = D[cid]; if (!c) return;
    const os = all(c).map(([, o]) => o);
    if (os.length < 3) err(w, `${cid} 至少三句批语`);
    if (!os.some((o) => o.win && o.fail && !o.bold)) err(w, `${cid} 要有一句稳的：win + fail`);
    if (!os.some((o) => o.win && o.bold)) err(w, `${cid} 要有一句险的：win + bold + fail`);
    if (!os.some((o) => (o.win && !o.fail) || !o.win)) err(w, `${cid} 要有一句舍（win 不写 fail）或让（不写 win）`);
    if (i > 0 && !c.part) err(w, `${cid} 要写 part: true`);
    const next = q.rounds[i + 1]?.[0];
    if (next && os.some((o) => ![].concat(o.next || []).includes(next))) err(w, `${cid} 每句批语都要 next: "${next}"`);
    if (!next && os.some((o) => { const n = [].concat(o.next || []); return !Object.values(q.ends).every((e) => n.includes(e)); })) err(w, `${cid} 每句批语都要 next: ${JSON.stringify(Object.values(q.ends))}（引擎按过了几场接对应那张）`);
  });
  for (const [k, cid] of Object.entries(q.ends)) { const c = D[cid]; if (!c) continue; if (!c.part) err(w, `${cid} 要写 part: true`); if (all(c).length < 3) err(w, `${cid} 至少三句批语`); if (!all(c).some(([, o]) => o.zhuan)) err(w, `${cid} 至少一句写 zhuan`); if (k === 'win' && !all(c).some(([, o]) => o.legacy)) err(w, `${cid} 至少一句留 legacy`); }
}
console.log(bad ? `\n${bad} 处要改。` : '\n弟子主线、大目标：没有问题。');
process.exit(bad ? 1 : 0);
