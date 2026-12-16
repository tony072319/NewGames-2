// 找文字里写了“N 灵石 / N 个弟子 / 收了 N 个”而数值对不上的
import { CHORES } from '../chores.js';
import { CARDS } from '../cards.js';
import { AFTER, EXTRA } from '../content.js';
import { withAfter } from '../engine.js';
const D = { 零: 0, 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 百: 100, 千: 1000, 半: 0.5 };
function cn(s) { // 简单中文数字
  if (/^\d+$/.test(s)) return +s;
  let total = 0, cur = 0;
  for (const ch of s) { const v = D[ch]; if (v === undefined) return null; if (v >= 10) { total += (cur || 1) * v; cur = 0; } else cur = v; }
  return total + cur;
}
const out = [];
const chk = (id, where, text, fx) => {
  if (Array.isArray(text)) text = text.join('');
  if (!text) return;
  for (const m of text.matchAll(/([零一两二三四五六七八九十百千\d]+)(?:块|颗)?灵石/g)) {
    const n = cn(m[1]); if (n == null) continue;
    const l = (fx?.l || 0) * 10;
    if (Math.abs(n) !== Math.abs(l)) out.push(`${id}\t${where}\t灵石 文字${n} 实际${l}\t${text.slice(Math.max(0, m.index - 20), m.index + 20)}`);
  }
  for (const m of text.matchAll(/(?:收|留下|留了|来了|走了|下山了?|添了)([零一两二三四五六七八九十百]+)(?:个|名)(?:弟子|孩子|人)?/g)) {
    const n = cn(m[1]); if (n == null) continue;
    const p = fx?.p || 0;
    if (p && Math.abs(n) !== Math.abs(p)) out.push(`${id}\t${where}\t人数 文字${n} 实际${p}\t${text.slice(Math.max(0, m.index - 15), m.index + 25)}`);
  }
};
for (const ch of CHORES) for (const [i, o] of (ch.opts || []).entries()) { chk(ch.id, `opt${i}.label`, o.label, o.fx); chk(ch.id, `opt${i}.res`, o.res, o.fx); }
for (const c of withAfter([...CARDS, ...EXTRA], AFTER)) for (const k of ['left', 'right']) { const o = c[k]; if (!o) continue; chk(c.id, k + '.label', o.label, o.fx); chk(c.id, k + '.after', o.after, o.fx); }
for (const c of withAfter([...CARDS, ...EXTRA], AFTER)) for (const [i, o] of (c.more || []).entries()) { chk(c.id, 'm' + i + '.after', o.after, o.fx); }
console.log(out.length); console.log(out.join('\n'));
