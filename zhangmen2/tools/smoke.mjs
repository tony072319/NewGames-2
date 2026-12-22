// 冒烟：真开浏览器，乱点着玩几整局，看有没有报错、漏字、撑破屏幕。
// node zhangmen2/tools/smoke.mjs [局数=4]   几局同时走，一分钟上下
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), N = +(process.argv[2] || 4);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { miss.add(q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const miss = new Set(), bad = [], errs = []; await new Promise((ok) => srv.listen(0, ok));
const b = await chromium.launch(), sizes = [[390, 844], [360, 640], [1200, 820], [740, 900]]; let screens = 0; const ends = {}, kinds = new Set();
const game = async (g) => {
  const [w, h] = sizes[g % sizes.length], cx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await cx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errs.push(`${w}×${h} ${e.message}`)); await p.route(/fonts\.g|jsdelivr/, (r) => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/zhangmen2/?debug`); await p.click('#start');
  await p.evaluate((s) => { const z = window.__zm; z.S = z.E.create(s); }, 101 + g * 977);
  let over = false, reloads = 0;
  for (let turn = 0; turn < 60 && !over; turn++) {
    const out = await p.evaluate(({ g, turn, W }) => {
      const z = window.__zm, vis = (e) => e && !e.closest('[hidden]') && !e.disabled, Q = (s) => [...document.querySelectorAll(s)].filter(vis), bad = [], kinds = []; let n = 0, r = g * 7919 + turn * 131 + 5; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let i = 0; i < 40; i++) {
        const S = z.S, v = z.E.view(S), black = document.getElementById('black'), where = `第${S.R.g}代${S.R.yr}年 ${v.t === 'card' ? v.step + ' ' + v.id : v.t}`;
        const t = (black.hidden ? document.getElementById('play') : black).innerText; n++; kinds.push(v.t === 'card' ? (v.k === 'st' ? v.id : v.k + '.' + v.c) + '/' + v.step : v.t);
        const m = t.match(/[{}]|undefined|NaN|\[object|null/); if (m) bad.push(`${where}：漏了 ${m[0]}：…${t.slice(Math.max(0, m.index - 20), m.index + 20).replace(/\n/g, ' ')}`);
        if (document.documentElement.scrollWidth > W + 1) bad.push(`${where}：页面比屏幕宽 ${document.documentElement.scrollWidth}`);
        for (const e of document.querySelectorAll('#hud *, #view *, #foot *')) { const q = e.getBoundingClientRect(); if (q.width && !e.closest('svg') && !e.closest('.pic') && (q.right > W + 2 || q.left < -2)) { bad.push(`${where}：${e.className || e.tagName} 伸出屏幕`); break; } }
        if (v.t === 'fin' && black.hidden) return { over: v.kind, n, bad, kinds };
        if (!black.hidden) { const go = black.querySelector('.go'); (go || black).click(); continue; }
        if (v.t === 'name') { document.getElementById('name').value = rnd() < .5 ? '' : '测试掌门'; Q('#foot .go')[0].click(); continue; }
        if (v.t === 'line') { if (rnd() < .3) Q('[data-act="noline"]')[0].click(); else { document.getElementById('line').value = ['', '粥要稠，话要少', '别学我！', '一二三四五六七八九十一二三四五六'][Math.floor(rnd() * 4)] || '走'; Q('[data-act="line"]')[0].click(); } continue; }
        if (v.t === 'heir') { const l = Q('[data-heir]'); l[Math.floor(rnd() * l.length)].click(); Q('[data-act="heir"]')[0].click(); continue; }
        if (rnd() < .06) { const s = Q('[data-sheet]'); const x = s[Math.floor(rnd() * s.length)]; x.click(); const st = document.getElementById('sheet'), mm = st.innerText.match(/[{}]|undefined|NaN|\[object|null/); if (st.hidden) bad.push(`${where}：${x.dataset.sheet} 点不开`); if (mm) bad.push(`${where}：小窗 ${x.dataset.sheet} 漏了 ${mm[0]}`); st.querySelector('[data-act="shut"]').click(); }
        const pry = Q('[data-act="sense"]')[0]; if (pry && rnd() < .2) { pry.click(); continue; }
        const opts = Q('.opt'); if (opts.length) { const o = opts[Math.floor(rnd() * opts.length)]; if (v.held >= 0) { (rnd() < .5 ? Q('[data-act="tear"]')[0] : Q('[data-now]')[0] || o).click(); continue; } const i = o.dataset.opt; o.click(); if (z.S.step !== 'pick' && !o.dataset.now) bad.push(`${where}：点一下就落印了`); document.querySelector(`.opt[data-opt="${i}"]`)?.click(); continue; }
        const foot = Q('#foot button, .offer button'); if (!foot.length) { bad.push(`${where}：没有按钮可点`); return { over: 'stuck', n, bad, kinds }; }
        foot[Math.floor(rnd() * foot.length)].click();
      }
      return { n, bad, kinds };
    }, { g, turn, W: w });
    screens += out.n; bad.push(...out.bad.map((x) => `${w}×${h} ${x}`)); out.kinds.forEach((k) => kinds.add(k));
    if (out.over) { over = true; ends[out.over] = (ends[out.over] || 0) + 1; }
    else if (turn % 9 === 4) { reloads++; const a = await p.evaluate(() => { const S = window.__zm.S; return [S.R.g, S.R.yr, S.step, S.R.log.length].join(); }); await p.reload(); await p.click('#start'); const c = await p.evaluate(() => { const S = window.__zm.S; return [S.R.g, S.R.yr, S.step, S.R.log.length].join(); }); if (a !== c) bad.push(`读档对不上：${a} → ${c}`); }
  }
  if (!over) bad.push(`${w}×${h} 第 ${g + 1} 局没走到收场`);
  await cx.close();
};
let next = 0; await Promise.all(Array.from({ length: Math.min(4, N) }, async () => { while (next < N) await game(next++); }));   // 四局一起走，省一半多的工夫
await b.close(); srv.close();
const uniq = [...new Set(bad)]; console.log(`走了 ${N} 局，${screens} 屏，${kinds.size} 种场面，收场 ${JSON.stringify(ends)}`);
if (miss.size) console.log('缺文件', [...miss].slice(0, 12)); if (errs.length) console.log('报错', [...new Set(errs)].slice(0, 8)); if (uniq.length) console.log(`问题 ${uniq.length}：\n` + uniq.slice(0, 25).join('\n'));
if (errs.length || uniq.length || miss.size) process.exit(1); console.log('都好');
