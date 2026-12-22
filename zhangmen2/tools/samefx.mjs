// 对照数目：改稿跟上次提交的那版比，每张帖子的得失大小、把握、记号有没有动过。node zhangmen2/tools/samefx.mjs trio2.json
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rev = process.env.REV || 'HEAD';
for (const f of process.argv.slice(2)) {
  const now = JSON.parse(fs.readFileSync(path.join(HERE, 'text', path.basename(f)), 'utf8')), old = JSON.parse(execFileSync('git', ['show', `${rev}:zhangmen2/text/${path.basename(f)}`], { cwd: HERE, maxBuffer: 1e8 }));
  const cards = (d) => { const o = {}; if (d.people) for (const p of d.people) for (const k in p.cards) o[p.key + ' ' + k] = p.cards[k]; else if (d.cards) Object.assign(o, d.cards); else if (Array.isArray(d)) for (const x of d) { o[x.id + ' a'] = x.a; for (const s of ['b', 'c']) (x[s] || []).forEach((c, i) => { o[`${x.id} ${s}${i}[${c.when}]`] = c; }); } else for (const k in d) d[k].forEach((c, i) => { o[k + i] = c; }); return o; };
  const size = (fx) => { let g = 0, l = 0; for (const v of Object.values(fx || {})) v > 0 ? g += v : l += v; return `+${g}${l || '-0'}`; }, flags = (o) => ['odds', 'by', 't', 'win', 'gone', 'foe', 'back', 'die', 'fall'].filter((k) => o[k] && k !== 'by').map((k) => k + (o[k] === true ? '' : o[k])).join(' ') + (o.prep ? ' prep' + JSON.stringify(o.prep) : '');
  const sig = (o) => `${size(o.fx)} ${flags(o)}${o.fail ? ` | 砸 ${size(o.fail.fx)} ${flags(o.fail)}` : ''}`.replace(/ +/g, ' ').trim();
  const A = cards(old), B = cards(now); let n = 0;
  for (const k in A) { if (!B[k]) { console.log(`少了 ${k}`); n++; continue; } const a = A[k].opts.map(sig), b = B[k].opts.map(sig), rest = [...b], miss = []; for (const x of a) { const i = rest.indexOf(x); if (i < 0) miss.push(x); else rest.splice(i, 1); } if (miss.length || rest.length) { n++; console.log(`${k}\n   原来：${miss.join('  ／  ')}\n   现在：${rest.join('  ／  ')}`); } }
  for (const k in B) if (!A[k]) { console.log(`多了 ${k}`); n++; }
  console.log(`${path.basename(f)}：${n ? n + ' 张帖子的数目动过' : '数目都没动'}`);
}
