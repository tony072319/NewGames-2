// 弟子的线：每一张离上一张、离头一张隔几年（自动玩量），带年月、岁数的句子拎出来，看隔一年、隔二十年读都说不说得通
// node tools/arcgap.mjs [毫秒，默认 40000] [人，逗号隔开，默认全部]   BRIEF=1 只列隔几年
import { play } from './sim.mjs';
import * as H from '../heart.js';
import * as E from '../engine.js';
import { DECK } from '../deck.js';

const MS = +(process.argv[2] || 40000), only = process.argv[3]?.split(','), t0 = Date.now(), step = {};
const idsOf = (a) => [...a.beats.flat(), a.ends?.a, a.ends?.b, a.bye, a.foe].filter(Boolean);
for (let i = 0; Date.now() - t0 < MS; i++) {
  const last = {}, first = {}, seen = new Set();
  play(i + 1, i % 2 ? 'mark' : 'plain', 5, null, null, (s) => {
    const c = s.card;
    if (!c?.arc || s.last) return;
    const k = `${s.gen}|${s.turn}|${c.id}`, id = Object.keys(H.ARCS).find((x) => idsOf(H.ARCS[x]).includes(c.id));
    if (seen.has(k) || !id) return;
    seen.add(k);
    const now = E.absYear(s), S = (step[c.id] ||= { g: [], f: [], n: 0 });
    S.n++;
    if (last[id] == null) first[id] = now; else { S.g.push(now - last[id]); S.f.push(now - first[id]); }
    last[id] = now;
  });
}
const over = (a, n) => Math.round((a.filter((v) => v >= n).length / a.length) * 100);
const q = (a) => (a.sort((x, y) => x - y), a.length ? `${a[0]}/${a[a.length >> 1]}/${a[a.length - 1]}（六年以上${over(a, 6)}%，二十年以上${over(a, 20)}%）` : '头一张');
const RE = /[^。！？”“\n]*(?:[一二两三四五六七八九十几半百]+(?:多|来)?[年岁月天夜日]|今年|去年|前年|那年|当年|早年|往年|头一回|第[一二三四五六七八九十]+[回次年]|还是|从前|以前|小时候|长大|老了|如今|这些年)[^。！？”“\n]*/g;
const str = (x) => (typeof x === 'string' ? x : JSON.stringify(x));
for (const [id, a] of Object.entries(H.ARCS)) {
  if (only && !only.includes(id)) continue;
  console.log(`\n## ${id} 第几年来 ${JSON.stringify(a.at)}（隔几年：最少/中间/最多）`);
  const list = [...a.beats.map((b, i) => [`第${i + 1}张`, [b].flat()]), ['如愿', [a.ends?.a]], ['没如愿', [a.ends?.b]], ['告辞', [a.bye]], ['回来', [a.foe]]];
  for (const [nm, ids] of list) for (const cid of ids.filter(Boolean)) {
    const c = DECK.find((x) => x.id === cid), S = step[cid] || { g: [], f: [], n: 0 };
    console.log(`- ${nm} ${cid} 出过${S.n}回，隔上一张 ${q(S.g)}，隔头一张 ${q(S.f)}`);
    if (process.env.BRIEF || !c) continue;
    for (const [w, t] of [['正文', c.text], ['神识', c.heart], ...[c.left, c.right, ...(c.more || [])].filter(Boolean).flatMap((o) => [[`批“${str(o.label)}”`, o.after], ['办砸了', o.fail?.after]])]) {
      const hit = t && str(t).match(RE);
      if (hit) console.log('   ', w, hit.map((x) => x.trim()).join(' ／ '));
    }
  }
}
