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
