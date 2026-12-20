// 四项数值逐年曲线（2026-12-20 作者：“看灵石、弟子、名声、道心在不同玩家手里每年怎么变，弄成图”）
// 用法：node tools/yearchart.mjs 输出.pdf 数据1.json 数据2.json ... [--key 常人,全知,乱点,只批要事] [--title 标题]
// 数据由 simulate.mjs 的 YEARLY=文件 写出：{ 玩家名: [ { ser: [[第几年, 灵石, 弟子, 名声, 道心, 代(0起), 境界], ...], end, fallen, ups } ] }
// 出一份 PDF：对比图（几种主要玩家叠在一张图）、存活曲线、第一代在位逐年、每种玩家一小格的分面图。静态图，不需要悬停。
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const KEY = opt('--key', '常人,全知,乱点,只批要事').split(',');
// --groups "标题:甲,乙,丙,丁;标题2:..."：每组一页叠图（每组最多四种，四种颜色）。不给就只用 --key 那一组
const GROUPS = (opt('--groups', '') || '').split(';').filter(Boolean).map((g) => { const [t, l] = g.split(':'); return { title: t, keys: l.split(',') }; });
const TITLE = opt('--title', '四项数值逐年变化');
const NOTE = opt('--note', '');
// --intro 文件：一段 HTML（结论要点），单独成一页放在标题页后面
const INTRO = opt('--intro', '');
const [out, ...files] = args;
if (!out || !files.length) { console.error('用法：node tools/yearchart.mjs 输出.pdf 数据.json ...'); process.exit(1); }

// 合并
const all = {};
for (const f of files) for (const [k, ls] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) (all[k] ||= []).push(...ls);
const names = Object.keys(all).sort((a, b) => (KEY.indexOf(a) + 1 || 99) - (KEY.indexOf(b) + 1 || 99) || a.localeCompare(b, 'zh'));
const keys = KEY.filter((k) => all[k]).slice(0, 4);
const groups = (GROUPS.length ? GROUPS : [{ title: '主要玩家对比', keys: KEY }]).map((g) => ({ ...g, keys: g.keys.filter((k) => all[k]).slice(0, 4) })).filter((g) => g.keys.length);

const STATS = [
  { i: 1, name: '灵石', mul: 10, unit: '' },
  { i: 2, name: '弟子', mul: 1, unit: '人' },
  { i: 3, name: '名声', mul: 1, unit: '' },
  { i: 4, name: '道心', mul: 1, unit: '' },
];
const YMAX = 150, Y1 = 80;
const q = (a, p) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); const t = (b.length - 1) * p, lo = Math.floor(t), hi = Math.ceil(t); return b[lo] + (b[hi] - b[lo]) * (t - lo); };
// 每种玩家、每年：在世门派的中位数和四分位
function series(name, first = false) {
  const ls = all[name], ymax = first ? Y1 : YMAX;
  const by = Array.from({ length: ymax + 1 }, () => STATS.map(() => []));
  for (const L of ls) {
    const g0 = first ? L.ser.filter((r) => r[5] === 0) : L.ser;
    for (const r of g0) if (r[0] <= ymax) STATS.forEach((st, k) => by[r[0]][k].push(r[st.i] * st.mul));
  }
  const alive = Array.from({ length: ymax + 1 }, (_, y) => ls.filter((L) => !L.fallen || L.end >= y).length / ls.length);
  const nMin = Math.max(10, Math.round(ls.length * 0.1)); // 这一年在世的门派太少就不画，免得线乱跳
  const raw = by.map((ks) => ks.map((a) => (a.length >= nMin ? { n: a.length, med: q(a, 0.5), lo: q(a, 0.25), hi: q(a, 0.75) } : null)));
  // 前后各两年取平均（五年滑动），只平滑有数的年份，断开处照旧断开
  const sm = raw.map((ks, y) => ks.map((r, k) => { if (!r) return null; const w = [-2, -1, 0, 1, 2].map((d) => raw[y + d]?.[k]).filter(Boolean); const av = (f) => w.reduce((a, b) => a + b[f], 0) / w.length; return { n: r.n, med: av('med'), lo: av('lo'), hi: av('hi') }; }));
  return { by: sm, alive, n: ls.length, reign1: q(ls.map((L) => L.ser.filter((r) => r[5] === 0).length), 0.5) };
}
const S = Object.fromEntries(names.map((n) => [n, series(n)]));
const S1 = Object.fromEntries(names.map((n) => [n, series(n, true)]));

// 颜色：默认分类色前四格（已过校验，亮底）；文字用文字色，不用系列色
const C = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const INK = '#191919', INK2 = '#666666', GRID = '#e6e6e6', BG = '#ffffff';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };

// 一张折线图：lines = [{ pts: [[x,y]...], color, label, band?: [[x,lo,hi]...] }]
function chart({ w = 480, h = 270, xmax, ymax, lines, title, xlab = '年', ylab = '', label = true, small = false }) {
  const m = { l: 40, r: label ? 62 : 12, t: small ? 22 : 26, b: 26 };
  const W = w - m.l - m.r, H = h - m.t - m.b;
  const step = nice(ymax / 4), top = Math.max(step, Math.ceil(ymax / step) * step);
  const X = (x) => m.l + (x / xmax) * W, Y = (y) => m.t + H - (Math.max(0, y) / top) * H;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="WenQuanYi Zen Hei, sans-serif">`;
  s += `<text x="${m.l}" y="${small ? 14 : 16}" font-size="${small ? 11 : 13}" fill="${INK}" font-weight="700">${esc(title)}</text>`;
  for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${m.l}" x2="${m.l + W}" y1="${Y(v)}" y2="${Y(v)}" stroke="${GRID}" stroke-width="1"/><text x="${m.l - 5}" y="${Y(v) + 3.5}" font-size="9.5" fill="${INK2}" text-anchor="end">${Math.round(v)}</text>`;
  const xs = xmax <= 80 ? 20 : 30;
  for (let x = 0; x <= xmax; x += xs) s += `<text x="${X(x)}" y="${m.t + H + 13}" font-size="9.5" fill="${INK2}" text-anchor="middle">${x}</text>`;
  s += `<text x="${m.l + W}" y="${m.t + H + 23}" font-size="9" fill="${INK2}" text-anchor="end">${esc(xlab)}</text>`;
  if (ylab) s += `<text x="${m.l - 5}" y="${m.t - 6}" font-size="9" fill="${INK2}" text-anchor="end">${esc(ylab)}</text>`;
  s += `<line x1="${m.l}" x2="${m.l + W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#bdbdbd" stroke-width="1"/>`;
  for (const L of lines) if (L.band?.length) {
    const up = L.band.map(([x, , hi]) => `${X(x).toFixed(1)},${Y(hi).toFixed(1)}`), dn = L.band.slice().reverse().map(([x, lo]) => `${X(x).toFixed(1)},${Y(lo).toFixed(1)}`);
    s += `<polygon points="${[...up, ...dn].join(' ')}" fill="${L.color}" opacity="0.16"/>`;
  }
  const ends = [];
  for (const L of lines) {
    // 断开的年份（这一年没有足够门派）就断线
    let d = '', pen = false;
    for (const p of L.pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`; pen = true; }
    s += `<path d="${d}" fill="none" stroke="${L.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const last = [...L.pts].reverse().find(Boolean);
    if (last && label) ends.push({ y: Y(last[1]), x: X(last[0]), text: L.label, color: L.color });
  }
  // 线尾直接标名字：上下挤开，不叠
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 11) ends[i].y = ends[i - 1].y + 11;
  for (const e of ends) s += `<circle cx="${e.x}" cy="${e.y}" r="0" /><line x1="${m.l + W + 2}" x2="${m.l + W + 8}" y1="${e.y}" y2="${e.y}" stroke="${e.color}" stroke-width="2"/><text x="${m.l + W + 10}" y="${e.y + 3.5}" font-size="10" fill="${INK}">${esc(e.text)}</text>`;
  return s + '</svg>';
}
const pts = (ser, k, xmax) => ser.by.slice(0, xmax + 1).map((r, y) => (r[k] ? [y, r[k].med] : null));
const band = (ser, k, xmax) => ser.by.slice(0, xmax + 1).map((r, y) => (r[k] ? [y, r[k].lo, r[k].hi] : null)).filter(Boolean);
const maxOf = (sets, k, xmax, useHi) => Math.max(1, ...sets.flatMap((ser) => ser.by.slice(0, xmax + 1).map((r) => (r[k] ? (useHi ? r[k].hi : r[k].med) : 0))));

// 表：每种玩家几个关键年份的中位数
const at = (ser, y, k) => { for (let d = 0; d <= 3; d++) { const r = ser.by[y + d]?.[k] || ser.by[y - d]?.[k]; if (r) return Math.round(r.med); } return '—'; };
const fall4 = (n) => { const ls = all[n]; const f = ls.filter((L) => L.fallen && L.end <= 200).length; return Math.round((100 * f) / ls.length); };
const upLine = (n) => { const ls = all[n]; return Math.round((100 * ls.filter((L) => L.ups > 0).length) / ls.length); };
const table = `<table><thead><tr><th rowspan="2">玩家</th><th rowspan="2">门派数</th><th rowspan="2">第一代在位（中位年）</th><th colspan="4">开山第10年（中位数）</th><th colspan="4">开山第40年</th><th colspan="4">开山第80年</th><th rowspan="2">40年时还在</th><th rowspan="2">80年时还在</th></tr>
<tr>${[0, 1, 2].map(() => STATS.map((st) => `<th>${st.name}</th>`).join('')).join('')}</tr></thead><tbody>
${names.map((n) => `<tr><td>${esc(n)}</td><td>${S[n].n}</td><td>${Math.round(S[n].reign1)}</td>${[10, 40, 80].map((y) => STATS.map((_, k) => `<td>${at(S[n], y, k)}</td>`).join('')).join('')}<td>${Math.round(S[n].alive[40] * 100)}%</td><td>${Math.round(S[n].alive[80] * 100)}%</td></tr>`).join('')}
</tbody></table>`;

const overlay = (SS, xmax, xlab, ks = keys) => STATS.map((st, k) => chart({ xmax, ymax: maxOf(ks.map((n) => SS[n]), k, xmax), title: `${st.name}${st.unit ? `（${st.unit}）` : ''}`, xlab, lines: ks.map((n, i) => ({ pts: pts(SS[n], k, xmax), color: C[i], label: n })) })).join('');
const legendOf = (ks) => `<p class="lg">${ks.map((k, i) => `<span><i style="background:${C[i]}"></i>${esc(k)}</span>`).join('')}</p>`;
const aliveOf = (ks) => chart({ w: 330, h: 230, xmax: YMAX, ymax: 100, title: '还没散的门派（%）', xlab: '开山后第几年', lines: ks.map((n, i) => ({ pts: S[n].alive.map((v, y) => [y, v * 100]), color: C[i], label: n })) });
const facets = STATS.map((st, k) => {
  const ymax = maxOf(names.map((n) => S[n]), k, YMAX, true);
  return `<section class="pg"><h2>${st.name}：每种玩家一格</h2><p class="nt">线是中位数，浅色带是中间一半门派（25%–75%）。纵轴各格相同，可以直接比高低。</p><div class="grid">${names.map((n) => chart({ w: 168, h: 128, xmax: YMAX, ymax, small: true, label: false, title: n, xlab: '年', lines: [{ pts: pts(S[n], k, YMAX), band: band(S[n], k, YMAX), color: C[0], label: n }] })).join('')}</div></section>`;
}).join('');

const html = `<!doctype html><meta charset="utf-8"><style>
@page { size: A4 landscape; margin: 12mm; }
body { font-family: 'WenQuanYi Zen Hei', sans-serif; color: ${INK}; background: ${BG}; margin: 0; }
h1 { font-size: 22px; margin: 0 0 6px; } h2 { font-size: 16px; margin: 0 0 4px; }
.pg { page-break-after: always; } .pg:last-child { page-break-after: auto; }
.nt { font-size: 11.5px; color: ${INK2}; margin: 0 0 8px; line-height: 1.6; }
.two { display: grid; grid-template-columns: repeat(2, 480px); gap: 0 24px; }
.three { display: grid; grid-template-columns: repeat(3, 330px); gap: 0 12px; }
.grid { display: grid; grid-template-columns: repeat(6, 168px); gap: 0 4px; }
.lg { font-size: 11.5px; margin: 0 0 6px; } .lg span { margin-right: 16px; } .lg i { display: inline-block; width: 14px; height: 3px; vertical-align: middle; margin-right: 5px; border-radius: 2px; }
table { border-collapse: collapse; font-size: 10.5px; margin-top: 8px; } th, td { border-bottom: 1px solid ${GRID}; padding: 3px 6px; text-align: right; } th { color: ${INK2}; font-weight: 400; } td:first-child, th:first-child { text-align: left; }
ul { font-size: 12px; line-height: 1.7; margin: 6px 0; padding-left: 18px; }
</style>
<section class="pg"><h1>${esc(TITLE)}</h1>
<p class="nt">数据来自模拟：每座门派从开山一路传下去（最多十代），每年开春记一次灵石、弟子、名声、道心。图上的线是还没散的门派的中位数。${esc(NOTE)}</p>
<ul><li>接下来 ${groups.length} 页：每页一组玩家叠在一起比（${groups.map((g) => esc(g.title)).join('、')}），开山后 ${YMAX} 年。</li><li>然后：还没散的门派占几成；第一代掌门在位那些年。</li><li>最后四页：灵石、弟子、名声、道心各一页，每种玩家一小格，带中间一半门派的范围。</li></ul>
${table}</section>
${INTRO ? `<section class="pg">${readFileSync(INTRO, 'utf8')}</section>` : ''}
${groups.map((g) => `<section class="pg"><h2>${esc(g.title)}（开山后逐年，跨代）</h2><p class="nt">线是还没散的门派的中位数（前后五年平均）。换代时人会掉一截，所以有台阶；门派散了就不再计入，线断开表示剩下的太少。</p>${legendOf(g.keys)}<div class="two">${overlay(S, YMAX, '开山后第几年', g.keys)}</div></section>`).join('')}
<section class="pg"><h2>还没散的门派占几成</h2><div class="three">${groups.map((g) => `<div><p class="lg"><b>${esc(g.title)}</b></p>${aliveOf(g.keys)}</div>`).join('')}</div></section>
<section class="pg"><h2>${esc(groups[0].title)}：第一代掌门在位逐年</h2><p class="nt">只算第一代，横轴是在位第几年。</p>${legendOf(groups[0].keys)}<div class="two">${overlay(S1, Y1, '在位第几年', groups[0].keys)}</div></section>
${facets}`;
const htmlPath = out.replace(/\.pdf$/, '') + '.html';
writeFileSync(htmlPath, html);
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({ path: out, format: 'A4', landscape: true, printBackground: true });
await page.setViewportSize({ width: 1123, height: 794 });
await page.screenshot({ path: out.replace(/\.pdf$/, '') + '-p1.png', fullPage: true });
await browser.close();
console.log('写好了', out, '（同名 .html、-p1.png 是预览）', names.join('、'));
