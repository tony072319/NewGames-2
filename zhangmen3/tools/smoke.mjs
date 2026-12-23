// 冒烟：真开浏览器，四种屏幕一起乱点着玩到结局，看有没有报错、漏字、伸出屏幕、点不动。
// node zhangmen3/tools/smoke.mjs [局数=8] [包的目录]   给了目录就查打好的包，不给就查源文件
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PACK = process.argv[3], ROOT = PACK ? path.resolve(PACK) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), N = +(process.argv[2] || 8), URLP = PACK ? '/' : '/zhangmen3/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const miss = new Set(), bad = new Set(), errs = new Set(), kinds = new Set(), ends = {}; let screens = 0;
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { miss.add(q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, ok));
const b = await chromium.launch(), sizes = [[390, 844], [360, 640], [1200, 820], [740, 380]];
async function game(g) {
  const [w, h] = sizes[g % sizes.length], cx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await cx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errs.add(`${w}×${h} ${e.message}`)); await p.route(/fonts\.g|jsdelivr/, (r) => r.abort());
  await p.goto(`http://localhost:${srv.address().port}${URLP}?debug`); await p.click('#start'); await p.evaluate((s) => { const z = window.__zm; z.S = z.E.create(s, {}); }, 101 + g * 977);
  for (let turn = 0; turn < 90; turn++) {
    const out = await p.evaluate(async ({ g, turn, W }) => {
      const z = window.__zm, $ = (i) => document.getElementById(i), vis = (e) => !e.closest('[hidden]') && !e.disabled, Q = (s) => [...document.querySelectorAll(s)].filter(vis), bad = [], kinds = []; let n = 0, r = g * 7919 + turn * 131 + 5; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), any = (a) => a[Math.floor(rnd() * a.length)], LEAK = /[{}]|undefined|NaN|\[object|null/;
      for (let i = 0; i < 24; i++) {
        const S = z.S, k = S.at.k, blk = !$('black').hidden, box = blk ? $('black') : $('play'), t = box.innerText, at = `${S.life + 1}回 ${k}${S.at.id ? '.' + S.at.id : ''}`; n++; kinds.push(k + (S.at.e || ''));
        const m = t.match(LEAK); if (m) bad.push(`${at}：漏了 ${m[0]}：…${t.slice(Math.max(0, m.index - 20), m.index + 20).replace(/\n/g, ' ')}`);
        if (document.documentElement.scrollWidth > W + 1) bad.push(`${at}：页面比屏幕宽`);
        for (const e of box.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && !e.closest('svg, .ill, .bk') && (q.right > W + 2 || q.left < -2)) { bad.push(`${at}：${e.className || e.tagName} 伸出屏幕`); break; } }
        if (!blk && ['card', 'tell'].includes(S.card.t) && !box.querySelector('[data-act="pgup"]')) { const z0 = (x) => String(x || '').replace(/[\s｜]/g, ''), want = z0(S.res ? S.res.tx : S.card.tx).slice(0, 6), see = [...box.querySelectorAll('.tx')].map((e) => z0(e.textContent)).join(''); if (want && !see.includes(want)) bad.push(`${at}：正文没摆出来，该是“${want}”，看见的是“${see.slice(0, 12)}”`); }
        if (S.card.t === 'lamps') { const l = Q('.lamp'), go = $('black').querySelector('.go'); if (!go.disabled) bad.push(`${at}：没护灯就能按`); l.slice(0, l.length - 1).forEach((x) => x.click()); if (go.disabled) bad.push(`${at}：护满了还按不动`); go.click(); await new Promise((ok) => setTimeout(ok, 270)); continue; }
        if (blk) { Q('#black .go')[0].click(); continue; }
        if (S.card.t === 'end') return { over: S.at.e, n, bad, kinds };
        if ($('name')) { $('name').value = rnd() < .5 ? '' : '沈砚'; Q('#foot .go')[0].click(); if ($('name') && z.S.at.k === 'roll') { $('name').value = '测试掌门'; Q('#foot .go')[0].click(); } continue; }
        if (rnd() < .05) { const x = any(Q('[data-sheet]')); if (x) { x.click(); const s = $('sheet'), mm = s.innerText.match(LEAK); if (s.hidden) bad.push(`${at}：${x.dataset.sheet} 点不开`); if (mm) bad.push(`${at}：小窗 ${x.dataset.sheet} 漏了 ${mm[0]}`); const c = any(Q('.cx')); if (c) c.click(); $('sheet').querySelector('[data-act="shut"]').click(); } }
        if (S.card.t === 'plan') { const l = Q('.pl'); if (l.length) any(l).click(); Q('#foot .go')[0].click(); continue; }
        const o = any(Q('.opt')); if (o && !S.res) { const j = o.dataset.opt, was = S.at, card = S.card; o.click(); if (S.res || S.at !== was || S.card !== card) bad.push(`${at}：点一下就落印了`); (rnd() < .5 ? document.querySelector(`.opt[data-opt="${j}"]`) : Q('.stampb')[0]).click(); if (!S.res && S.at === was && S.card === card) bad.push(`${at}：落印没反应`); continue; }
        const go = Q('#foot .go')[0]; if (!go) { bad.push(`${at}：没有按钮可点`); return { over: 'stuck', n, bad, kinds }; } go.click();
      }
      return { n, bad, kinds };
    }, { g, turn, W: w });
    screens += out.n; out.bad.forEach((x) => bad.add(`${w}×${h} ${x}`)); out.kinds.forEach((k) => kinds.add(k));
    if (out.over) { ends[out.over] = (ends[out.over] || 0) + 1; return cx.close(); }
    if (turn % 5 === 3) { const mark = () => { const S = window.__zm.S; return JSON.stringify([S.life, S.m, S.at, S.val, !!S.res]); }, a = await p.evaluate(mark); await p.reload(); await p.click(await p.evaluate(() => document.getElementById('again').textContent.includes('上一局') ? '#again' : '#start')); const c = await p.evaluate(mark); if (a !== c) bad.add(`读档对不上：${a} → ${c}`); }
  }
  bad.add(`${w}×${h} 第 ${g + 1} 局没走到结局`); await cx.close();
}
let next = 0; await Promise.all(Array.from({ length: Math.min(4, N) }, async () => { while (next < N) await game(next++); })); await b.close(); srv.close();
console.log(`走了 ${N} 局，${screens} 屏，${kinds.size} 种场面，结局 ${JSON.stringify(ends)}`);
if (miss.size) console.log('缺文件', [...miss].slice(0, 12)); if (errs.size) console.log('报错', [...errs].slice(0, 8)); if (bad.size) console.log(`问题 ${bad.size}：\n` + [...bad].slice(0, 25).join('\n'));
if (errs.size || bad.size || miss.size) process.exit(1); console.log('都好');
