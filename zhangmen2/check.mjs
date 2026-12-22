// 查写手的稿子：node zhangmen2/check.mjs [文件…]，不给文件就查 text/ 里全部。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ART = path.join(HERE, '../zhangmen/art');
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(HERE, 'text')).filter((f) => f.endsWith('.json')).map((f) => path.join(HERE, 'text', f));

const KEYS = ['l', 'p', 'm', 'd', 'x'];
const PH = /^(a|b|aT|bT|a\.do|b\.do|h|hT|h\.go|h\.back|qian|ge|liu|n|D|line|prev|me)$/;
const TICS = [
  ['没人说话', /谁也没说话|没人说话|没人出声|没人吭声|谁也没出声|没一个人出声|没有人说话/g],
  ['很久', /半天没[动说吭]|站了很久|看了很久|坐了很久|过了好一会儿|站了好半天|看了好半天|过了很久/g],
  ['什么也没说', /什么也没说|没再说什么|什么都没说|一句话也没说/g],
  ['再没', /再没[^有人]?.{0,8}过|再也没|往后再没/g],
  ['低着头', /低着头|低下头/g],
];
const BAN = /仿佛|不禁|心中一凛|嘴角上扬|嘴角微扬|不由得|心头一震|意味深长|五味杂陈|微微一笑/;
const FARCE = /扑通|哐当|咣|嗷|连滚带爬|一屁股|杀猪|猪肝|满脸都是|哇哇|直蹦|撞翻|轰的一/; // 闹剧腔
let errs = 0, warns = 0, shout = 0;

function checker(file) {
  const E = (w, m) => { errs++; console.log(`  错 ${w}：${m}`); };
  const W = (w, m) => { warns++; console.log(`  提醒 ${w}：${m}`); };
  const arts = {}, faces = {}, all = [], stats = { cards: 0, opts: 0, risk: 0, die: 0, ask: 0, len: [] };
  const len = (s) => [...String(s || '').replace(/\{[^}]*\}/g, '某某')].length;
  const text = (w, s, lo, hi, what) => {
    if (typeof s !== 'string' || !s.trim()) return E(w, `缺${what}`);
    const n = len(s);
    if (n < lo * .8 || n > hi * 1.25) E(w, `${what} ${n} 字，要 ${lo}–${hi}`); else if (n < lo || n > hi) W(w, `${what} ${n} 字，要 ${lo}–${hi}`);
    if (BAN.test(s)) E(w, `${what}用了禁词“${s.match(BAN)[0]}”`);
    if (/["']/.test(s)) E(w, `${what}里有英文引号，用“”`);
    if ((s.match(/“/g) || []).length !== (s.match(/”/g) || []).length) E(w, `${what}引号不成对`);
    for (const [, k] of s.matchAll(/\{([^}]*)\}/g)) if (!PH.test(k)) E(w, `${what}里不认得占位符 {${k}}`);
    if (/镜/.test(s) && !/there/.test(what)) W(w, `${what}提到了镜子`);
    if (/^(text|after|heart|fall|gone|san|take|pass)$/.test(what)) {
      const x = (s.match(/！/g) || []).length, q = (s.match(/“/g) || []).length; shout += x;
      if (x > 1) W(w, `${what}喊了 ${x} 声“！”，一段最多一声，最好没有`);
      if (q > (what === 'text' ? 4 : 3)) W(w, `${what}里有 ${q} 处引号，太碎`);
      if (FARCE.test(s)) W(w, `${what}像闹剧：“${s.match(FARCE)[0]}”`);
      const ss = s.split(/[。！？]/).filter((t) => len(t) > 1); if (ss.length > 3 && n / ss.length < 13) W(w, `${what}句子太碎，平均 ${(n / ss.length).toFixed(0)} 字一句`);
    }
    all.push(s);
  };
  const long = (w, s) => { for (const x of String(s).replace(/“[^”]*”/g, '').split(/[。！？]/)) for (const y of x.split(/[：；]/)) if (len(y) > 48) W(w, `这句太长（${len(y)} 字）：${y.slice(0, 20)}…`); };
  const fx = (w, f, big) => {
    if (!f || typeof f !== 'object') return E(w, '缺 fx');
    for (const [k, v] of Object.entries(f)) { if (!KEYS.includes(k)) E(w, `fx 里不认得 ${k}`); if (!Number.isInteger(v)) E(w, `fx.${k} 要整数`); if (Math.abs(v) > (big ? 18 : 12)) W(w, `fx.${k}=${v} 太大`); }
  };
  const numbers = (w, s, f) => {
    const cn = { 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    const num = (t) => { if (/^\d+$/.test(t)) return +t; let n = 0, c = 0; for (const ch of t) { if (ch === '百') { n += (c || 1) * 100; c = 0; } else if (ch === '十') { n += (c || 1) * 10; c = 0; } else c = cn[ch] || 0; } return n + c; };
    for (const m of String(s).matchAll(/([一二两三四五六七八九十百]+)(?:块)?灵石/g)) { const v = num(m[1]); if (v >= 20 && Math.abs(f?.l || 0) * 10 !== v) W(w, `正文说${m[1]}灵石，fx.l=${f?.l || 0}（对得上就不用管）`); }
  };
  function card(w, c, o = {}) {
    if (!c || typeof c !== 'object') return E(w, '没写');
    stats.cards++;
    if (!c.who) E(w, '缺 who');
    if (c.role && len(c.role) > 5) W(w, `role ${len(c.role)} 字，要 ≤4`);
    if (!c.art) E(w, '缺 art'); else { if (!fs.existsSync(path.join(ART, c.art + '.webp'))) E(w, `没有这张图：${c.art}`); arts[c.art] = (arts[c.art] || 0) + 1; }
    if (c.face && !fs.existsSync(path.join(ART, c.face + '.webp'))) E(w, `没有这张脸：${c.face}`);
    if (c.face) { const k = c.who.replace(/^老/, ''); faces[c.face] ??= k; if (faces[c.face] !== k) W(w, `${c.face} 这张脸给了 ${faces[c.face]} 又给 ${k}`); }
    text(w, c.brief, 3, 12, 'brief'); text(w, c.text, 70, o.big ? 190 : 150, 'text'); long(w, c.text);
    if (!o.noheart) text(w, c.heart, 8, 45, 'heart');
    const op = c.opts || [];
    if (op.length < 2 || op.length > 4) E(w, `批语 ${op.length} 句，要 2–4`);
    if (op.length === 2 && !o.big) W(w, '只有两句批语');
    let ask = 0;
    op.forEach((q, i) => {
      const z = `${w} 第${i + 1}句`; stats.opts++;
      text(z, q.label, 2, 11, 'label'); text(z, q.mem, 4, 22, 'mem'); text(z, q.after, 60, o.big ? 165 : 145, 'after'); long(z, q.after); fx(z, q.fx, o.big); numbers(z, q.after, q.fx);
      if (/^(你|我)/.test(q.mem || '')) E(z, 'mem 不写主语，从动词起'); if (/[。！？]$/.test(q.mem || '')) E(z, 'mem 不带句号');
      if (q.ask) { ask++; stats.ask++; text(z, q.ask, 4, 28, 'ask'); }
      const v = Object.values(q.fx || {}); const pos = v.some((n) => n > 0) || q.t > 0 || q.win || q.prep, neg = v.some((n) => n < 0) || q.t < 0 || q.odds;
      if (!pos) W(z, '没有好处'); if (!neg) W(z, '没有代价');
      if (q.odds != null) {
        stats.risk++;
        if (q.odds < .3 || q.odds > .9) E(z, `odds ${q.odds} 要 0.35–0.85`);
        if (!KEYS.includes(q.by)) E(z, 'by 要写 l p m d x 之一');
        if (!q.fail) E(z, '有 odds 没 fail'); else {
          text(z + '·砸', q.fail.after, 60, o.big ? 165 : 145, 'after'); long(z + '·砸', q.fail.after); fx(z + '·砸', q.fail.fx, o.big); numbers(z + '·砸', q.fail.after, q.fail.fx);
          text(z + '·砸', q.fail.mem, 4, 22, 'mem'); if (/[你我]/.test(q.fail.mem || '')) E(z + '·砸', 'fail.mem 不写你我'); if (/[。！？]$/.test(q.fail.mem || '')) E(z + '·砸', 'mem 不带句号');
          if (!Object.values(q.fail.fx || {}).some((n) => n < 0) && !q.fail.die && !q.fail.gone && !q.fail.fall) W(z + '·砸', '办砸了不疼');
          if (q.fail.die) { stats.die++; if (!['a', 'b', 'h', 'self'].includes(q.fail.die)) E(z, `die 不认得 ${q.fail.die}`); if (['a', 'b'].includes(q.fail.die) && !new RegExp(`\\{${q.fail.die}\\}`).test(q.fail.after + c.text)) E(z, `死的是 {${q.fail.die}}，正文里没写到`); }
        }
      } else if (q.fail) E(z, '有 fail 没 odds');
      if (q.die) stats.die++;
      if (o.opt) o.opt(z, q, i);
    });
    if (!ask && !o.noask) W(w, '没有一句批语有 ask');
    const risk = op.filter((q) => q.odds != null).length;
    if (!risk && !o.sure) W(w, '没有一句会办砸');
    if (risk === op.length && op.length > 2) W(w, '每句都会办砸，没有稳的');
    const ls = op.map((q) => q.label); if (new Set(ls).size !== ls.length) E(w, '批语重了');
  }
  let j;
  console.log(`\n== ${path.basename(file)}`);
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errs++; console.log('  错 JSON 读不了：' + e.message); return; }
  const base = path.basename(file);
  if (/^trio/.test(base)) {
    if (!Array.isArray(j.people) || j.people.length !== 3) E(base, '要三个人');
    for (const p of j.people || []) {
      const n = p.name || p.key;
      text(n, p.want, 4, 16, 'want'); text(n, p.there, 6, 24, 'there'); text(n, p.go, 3, 16, 'go'); text(n, p.back, 3, 16, 'back'); text(n, p.fall, 50, 120, 'fall'); text(n, p.gone, 50, 120, 'gone'); text(n, p.san, 50, 120, 'san');
      for (const k of ['near', 'far']) { text(n + ' take.' + k, p.take?.[k], 80, 200, 'take'); text(n + ' pass.' + k, p.pass?.[k], 25, 75, 'pass'); }
      if (typeof p.she !== 'boolean') E(n, 'she 要写 true 或 false');
      const cs = p.cards || {};
      for (const k of ['b1', 'b2', 'b3', 'endA', 'endB', 'leave', 'grave', 'foe']) card(`${n} ${k}`, cs[k], { big: k !== 'b1' && k !== 'b2', sure: /end|leave|grave|foe/.test(k), noask: /end|leave|grave|foe/.test(k), opt: (z, q) => { if (/^end/.test(k)) { if (!q.end) E(z, '结局要写 end'); else if (len(q.end) > 10) E(z, `end ${len(q.end)} 字，要 ≤10`); if (!/trio4/.test(file) && !q.now) E(z, '结局要写 now：下一代照镜子，镜子里的人问起他，拿这句答'); else if (q.now && (len(q.now) > 36 || /[。！？”]$/.test(q.now))) E(z, 'now 要 ≤36 字，末尾不带句号'); } } });
      const L = cs.leave?.opts || []; if (!L.some((q) => q.t >= 2)) E(n + ' leave', '要有一句留住他（t: 3）'); if (!L.some((q) => q.gone && !q.foe)) E(n + ' leave', '要有一句放他走（gone）'); if (!L.some((q) => q.foe)) E(n + ' leave', '要有一句翻脸（gone + foe）');
      if (!(cs.foe?.opts || []).some((q) => q.back)) E(n + ' foe', '要有一句认回来（back）');
      if (!(cs.b3?.opts || []).some((q) => q.fail && (q.fail.die === 'self' || q.fail.gone))) E(n + ' b3', '要有一句险的，办砸了他死（die: self）或者走（gone）');
      for (const k of ['b1', 'b2', 'b3']) if (!(cs[k]?.opts || []).some((q) => q.t > 0) || !(cs[k]?.opts || []).some((q) => q.t < 0 || q.fail?.t < 0)) W(`${n} ${k}`, 't 要有近有远');
    }
  } else if (/^ev-/.test(base)) {
    if (!j.id || !j.name || !j.due) E(base, '缺 id、name、due'); if (len(j.name) > 5) W(base, 'name 要短');
    if ((j.pillars || []).length !== 3) E(base, 'pillars 要三样'); for (const p of j.pillars || []) { if (!KEYS.includes(p.by)) E(base, `pillar.by ${p.by}`); if (len(p.name) > 5) W(base, `${p.name} 太长`); }
    const cs = j.cards || {};
    for (const k of ['start', 'p1', 'p2', 'r1', 'r2', 'r3', 'win', 'mid', 'lose']) card(`${j.name} ${k}`, cs[k], { big: !/^p/.test(k), sure: !/^r/.test(k), noask: /^p/.test(k), noheart: false, opt: (z, q) => {
      if (/^(start|p1|p2)$/.test(k) && !q.prep) E(z, '备战的批语要写 prep'); if (q.prep) for (const [a, b] of Object.entries(q.prep)) if (!['0', '1', '2'].includes(a) || Math.abs(b) > 2) E(z, `prep 写错了 ${a}:${b}`);
      if (/^(win|mid|lose)$/.test(k) && q.odds) E(z, '结果不写 odds'); if (/^r/.test(k) && q.odds && !q.win) E(z, '有把握的这句要写 win: true'); } });
    if (!/\{n\}/.test(cs.start?.text || '')) E(j.name + ' start', '正文要用 {n} 写还有几年');
    let hd = 0; for (const k of ['r1', 'r2', 'r3']) { const op = cs[k]?.opts || []; if (!/\{h\}/.test(cs[k]?.text || '')) E(`${j.name} ${k}`, '正文要有上阵的 {h}'); if (!op.some((q) => q.win && !q.odds)) E(`${j.name} ${k}`, '要有一句舍（一定过，不写 odds）'); if (op.some((q) => q.fail?.die === 'h')) hd++; }
    if (hd < 2) E(j.name, '三场里至少两场，险的那句办砸了 {h} 会死');
  } else if (/^debt/.test(base)) {
    for (const d of j) {
      if (!d.id) E(base, '缺 id'); if (!Array.isArray(d.after)) E(d.id, 'after 要写 [最少几年, 最多几年]');
      card(d.id + ' a', d.a, {});
      const seen = new Set(); (d.b || []).forEach((b, i) => { card(`${d.id} b${i}`, b, { big: true, sure: true }); for (const w of b.when || []) { if (seen.has(w)) E(d.id, `第 ${w} 句接了两张 b`); seen.add(w); } if (/你当年|当年你/.test(JSON.stringify(b.text))) W(`${d.id} b${i}`, '别写“你当年”，用 {D}'); });
      (d.a?.opts || []).forEach((_, i) => { if (!seen.has(i)) E(d.id, `第 ${i} 句没有接的 b`); });
      if (d.c) d.c.forEach((c, i) => card(`${d.id} c${i}`, c, { big: true, sure: true }));
    }
  } else if (/^low/.test(base)) {
    for (const k of ['l', 'p', 'm', 'd']) { if (!(j[k] || []).length) E(k, '至少一张'); (j[k] || []).forEach((c, i) => { card(`${k}${i}`, c, { big: true, sure: true, noask: true }); const o = c.opts || []; if (o.length !== 3) E(`${k}${i}`, '要三句'); if (!(o[0]?.fx?.[k] >= 12) || o[0]?.odds) E(`${k}${i}`, '第一句要一定过，把见底的那样补回来'); if (!o[1]?.fail?.fall) E(`${k}${i}`, '第二句要赌，砸了写 fall: true'); }); }
  } else return console.log('  （不认得的文件，跳过）');
  for (const [k, n] of Object.entries(arts)) if (n > 2) W('配图', `${k} 用了 ${n} 次`);
  const T = all.join('\n');
  for (const [n, re] of TICS) { const c = (T.match(re) || []).length; if (c > 2) W('滥用', `“${n}”这类写法 ${c} 处，要 ≤2`); }
  if (shout > 8) W('喊', `整份 ${shout} 声“！”，要 ≤8`); shout = 0;
  const ends = {}; for (const s of all) { const e = s.replace(/[”。！？…]+$/, '').slice(-3); ends[e] = (ends[e] || 0) + 1; }
  console.log(`  共 ${stats.cards} 张，${stats.opts} 句批语，会办砸的 ${stats.risk}，会死人的 ${stats.die}，有 ask 的 ${stats.ask}，${[...T].length} 字`);
}
for (const f of files) checker(f);
console.log(`\n错 ${errs}，提醒 ${warns}`);
process.exit(errs ? 1 : 0);
