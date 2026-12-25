// 真玩会碰到的每一屏，手机上要不要滚：node zhangmen4/tools/screens.mjs [宽x高，默认 390x664] [列几条，默认 30] [第几份/共几份，几份一起跑快些] [局数，默认 24]
// 自动玩几十局，每一种屏（哪张帖子、带不带缘起、哪句批语的后果、过年、论剑会……）的局面留一份，在真浏览器里照原样摆出来量，占几成按碰到的次数算。
// fit.mjs 是一张张帖子单摆着量（全），这一份带着顶栏的提醒、缘起、大事第几场、贴士量（真）；两份都要过。超过六个像素算要滚。结局、传位那几页本来就长，不量
// SEE=1：帖子都当成用过神识的（心思、每句的后果都亮着）
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { play } from './sim.mjs'; import { pagesOf } from '../engine.js';
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname), [W, H] = (process.argv[2] || '390x664').split('x').map(Number), N = +(process.argv[3] || 30), [PK, PN] = (process.argv[4] || '1/1').split('/').map(Number), G = +(process.argv[5] || 24);
// 照 main.js render() 的先后认这一屏是什么
const seq = {}, turnOf = (k, n) => `${k} ${(seq[k] = (seq[k] || 0) + 1) % n}`;
const name = (s) => {
  if (s.over) return null;
  if (s.phase === 'out') return ['出关', turnOf('出关', 20)];
  if (s.card) { const c = s.card, k = s.trial ? '渡劫' : c.id === 'yishi' ? '议事' : c.id === 'ask' ? '闭关' : c.quest ? '大事' : c.letter ? '书信' : '帖子', e = c.origin || c.cause || c.old ? '（缘起）' : ''; return [k, `${c.id}${c.id === 'yishi' ? turnOf('', 60) : c.id === 'ask' ? String(c.text).slice(0, 9) + !!c.more + s.realm : ''}${e}`]; }
  if (s.choreIdx != null) return ['庶务', s.desk[s.choreIdx].ch.id];
  if (s.last) return [s.last.trial ? '渡劫后果' : '后果', `${s.last.id || s.last.who} ${s.last.label}${s.last.failed ? ' 办砸' : ''}`];
  return { bao: ['宝贝', turnOf('宝贝', 40)], bi: ['论剑会', turnOf('论剑会', 60)], bir: ['论剑会结果', turnOf('论剑会结果', 120)], ledger: ['过年', turnOf('过年', 200)], desk: ['案头', turnOf('案头', 150)] }[s.phase];
};
const M = new Map();
for (let i = 0; i < G; i++) play(5000 + i, ['mark', 'plain', 'rand', 'good'][i % 4], 6, null, null, (s, meta) => { const a = name(s); if (!a) return; const k = a.join(' '), o = M.get(k); if (o) { o.n++; if (o.n % 7) return; o.st = JSON.stringify({ run: s, meta }); } else M.set(k, { kind: a[0], n: 1, st: JSON.stringify({ run: s, meta }) }); });
const SHOT = (process.env.SHOT || '').split('|').filter(Boolean); // SHOT="子串|子串" DIR=图目录：只摆这几屏，拍下来看
const L = [...M].filter(([k]) => !SHOT.length || SHOT.some((x) => k.includes(x))).sort((a, b) => (a[0] < b[0] ? -1 : 1)).filter((_, i) => i % PN === PK - 1);
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
// 给页面开一道后门：直接摆一份局面（只在这里，不写进游戏）
const HOOK = `  const SEE = ${!!process.env.SEE};\n` + "  window.__st = (t) => { const o = JSON.parse(t); run = o.run; meta = o.meta; if (run.last && !run.last.pic) run.last.pic = art('season-2'); run.pg = 0; run.lpg = 0; if (SEE && run.card && !run.trial) { run.revealed = true; run.pg = (run.card.pages || []).length; } render(); if (SEE) toHeart(); return run.card ? 1 + (run.card.pages || []).length : run.last ? pagesOf(run.last.after || ' ').length : 1; }; window.__pg = (i) => { run.pg = i; run.lpg = i; render(); };\n", AT = '  function play() {\n';
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); if (f.endsWith('zhangmen4/main.js')) { const t = fs.readFileSync(f, 'utf8'); if (t.split(AT).length !== 2) throw new Error('main.js 里找不到 play()，后门没处开'); return r.end(t.replace(AT, HOOK + AT)); } fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, ok)); const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
await p.addInitScript(() => localStorage.setItem('qykuai.op', '1')); await p.goto(`http://localhost:${srv.address().port}/zhangmen4/index.html`); await p.waitForSelector('#start'); await p.waitForTimeout(500); await p.click('#start'); await p.waitForSelector('#card'); await p.waitForTimeout(600);
if (SHOT.length) { for (const [k, o] of L) { const n = await p.evaluate((x) => window.__st(x), o.st); for (let i = 0; i < n; i++) { if (i) await p.evaluate((j) => window.__pg(j), i); await p.waitForTimeout(350); const f = `${process.env.DIR || '.'}/${k.replace(/[^\w\u4e00-\u9fff]+/g, '_')}${n > 1 ? `_${i + 1}` : ''}-${W}.png`; await p.screenshot({ path: f }); console.log(f, await p.evaluate(() => { const v = document.querySelector('#view'), c = document.querySelector('#card'); return `滚${v.scrollHeight - v.clientHeight} ${c?.className || ''}`; })); } } await b.close(); srv.close(); process.exit(0); }
const R = [];
for (let i = 0; i < L.length; i += 40) { const J = L.slice(i, i + 40), out = await p.evaluate(async (S) => { await document.fonts.ready; const A = [], tick = () => new Promise((k) => setTimeout(k, 0)); for (const t of S) { const n = window.__st(t), a = []; for (let j = 0; j < n; j++) { if (j) window.__pg(j); await tick(); const v = document.querySelector('#view'), pi = document.querySelector('#pi'), blank = pi && !pi.textContent ? pi.offsetHeight + 24 : 0; a.push([Math.max(0, v.scrollHeight - v.clientHeight - blank), (v.innerText || '').replace(/\s/g, '').length, [...document.querySelectorAll('#foot .opt')].filter((e) => e.offsetHeight > 48).length]); } A.push(a); } return A; }, J.map(([, o]) => o.st)); J.forEach(([k, o], q) => out[q].forEach(([over, len, two], pg) => R.push({ k: k + (out[q].length > 1 ? ` 第${pg + 1}页` : ''), kind: o.kind, n: o.n, over, len, two }))); }
const T = {}; for (const r of R) { const t = (T[r.kind] ||= { 种: 0, 次: 0, 滚: 0, 两行: 0, 字: 0, 最多: 0 }); t.种++; t.次 += r.n; t.字 += r.n * r.len; if (r.over > 6) t.滚 += r.n; if (r.two) t.两行 += r.n; t.最多 = Math.max(t.最多, r.over); }
console.log(`${W}×${H} 第${PK}份，共${PN}份，${G}局`); for (const [k, t] of Object.entries(T).sort((a, z) => z[1].次 - a[1].次)) console.log(`${k.padEnd(6)} ${t.种}种 ${t.次}回 均${Math.round(t.字 / t.次)}字 要滚的占${(t.滚 / t.次 * 100).toFixed(1)}% 最多滚${t.最多}${t.两行 ? ` 有批语折成两行的占${Math.round(t.两行 / t.次 * 100)}%` : ''}`);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(R));
for (const r of R.filter((x) => x.over > 6).sort((a, z) => z.n * Math.min(60, z.over) - a.n * Math.min(60, a.over)).slice(0, N)) console.log(`  ${r.k}  ${r.n}回 滚${r.over} ${r.len}字`);
if (errs.length) console.log('页面报错', errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
