// 冒烟：真开浏览器点几年。node zhangmen4/tools/smoke.mjs [秒数，默认 40] [图目录]
// 四页同时走（两种手机、一种小手机、一台电脑）：没有报错、没有缺图、没有横向滚动、关掉再开接着玩、门散了能重开。
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname), MS = +(process.argv[2] || 40) * 1000, DIR = process.argv[3];
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, ok));
const URL0 = `http://localhost:${srv.address().port}/zhangmen4/index.html`, T0 = Date.now(), errs = [], KEY = 'qykuai.v1';
const b = await chromium.launch();
const RUNS = [{ n: '手机', w: 390, h: 664, seed: 11 }, { n: '手机二', w: 390, h: 844, seed: 22 }, { n: '小手机', w: 360, h: 640, seed: 33 }, { n: '电脑', w: 1280, h: 800, seed: 44 }];
const sum = await Promise.all(RUNS.map(async ({ n, w, h, seed }) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), bad = (m) => errs.push(`${n}：${m}`);
  p.on('pageerror', (e) => bad('页面报错 ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|jsdelivr|ERR_|Failed to load resource/.test(m.text())) bad('控制台 ' + m.text().slice(0, 160)); });
  p.on('response', (r) => { if (r.status() >= 400 && /localhost/.test(r.url())) bad('缺文件 ' + r.url().replace(/.*localhost:\d+/, '')); });
  await p.addInitScript((s) => { let a = s >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seed);
  await p.goto(URL0); await p.waitForSelector('#start'); await p.waitForTimeout(400);
  const T = { 年: 0, 屏: 0, 点: 0, 论剑: 0, 换代: 0, 重开: 0, 接着玩: 0 };
  const has = async (s) => { const e = await p.$(s); return !!e && await e.isVisible(); }, tap = async (s) => { await p.click(s, { timeout: 6000 }); T.点++; };
  const look = async (t) => { T.屏++; const v = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, bad: (document.body.innerText.match(/undefined|NaN|\[object|\{(?:rival|a|b|ta)\}/) || [])[0] })); if (v.over > 0) bad(`${t} 横向多出 ${v.over} 像素`); if (v.bad) bad(`${t} 字里露出 ${v.bad}`); if (DIR && T.屏 <= 12) await p.screenshot({ path: `${DIR}/${n}-${String(T.屏).padStart(2, '0')}-${t}.png` }); };
  await look('标题'); await tap('#start');
  let k = seed, half = false;
  try {
    while (Date.now() - T0 < MS) {
      await p.waitForTimeout(20);
      if (!half && T.年 === 2) { half = true; const before = await p.evaluate((K) => JSON.parse(localStorage.getItem(K)).run?.turn, KEY); await p.reload(); await p.waitForSelector('#start'); await p.waitForTimeout(300); await tap('#start'); await p.waitForTimeout(300); const after = await p.evaluate((K) => JSON.parse(localStorage.getItem(K)).run?.turn, KEY); if (before !== after) bad(`关掉再开，年份从 ${before} 变成 ${after}`); T.接着玩++; }
      if (await has('#end')) {
        await look('结局');
        if (await has('[data-new]')) { T.重开++; await tap('[data-new]'); continue; }
        if (await has('[data-step="1"]')) { await tap('[data-step="1"]'); await p.waitForTimeout(60); await look('传位'); const c = await p.locator('.heir.pick').count(); await p.locator('.heir.pick').nth(k++ % c).click(); await p.waitForTimeout(40); await p.locator('.heir.pick.on').click(); await p.waitForTimeout(60); await look('交接'); T.换代++; }
        if (await has('[data-step=play]')) await tap('[data-step=play]'); continue;
      }
      if (await has('#pgnext')) { await tap('#pgnext'); continue; }
      if (await has('.bao[data-act=baoarm]')) { await look('宝贝'); const nb = await p.locator('[data-act=baoarm]').count(); if (nb === 1 && k++ % 3 === 0) { await tap('[data-act=baono]'); await p.waitForTimeout(100); continue; } await p.locator('[data-act=baoarm]').nth(k++ % nb).click(); await p.waitForTimeout(40); if (await has('[data-act=baodrop]')) { await p.locator('[data-act=baodrop]').nth(k++ % 6).click(); await p.waitForTimeout(40); } await tap('[data-act=baotake]'); await p.waitForTimeout(100); continue; }
      if (await has('[data-act=fight]')) { await look('论剑会'); T.论剑++; await p.locator('.bme').nth(k % 3).click(); await p.waitForTimeout(40); await p.locator('.fpick').nth(k++ % (await p.locator('.fpick').count())).click(); await p.waitForTimeout(40); await tap('[data-act=fight]'); await p.waitForTimeout(60); for (let i = 0; i < 2; i++) { await look(`论剑会第${i + 1}场`); await tap('[data-act=birnext]'); await p.waitForTimeout(60); } await look('论剑会结果'); await tap('[data-act=birgo]'); continue; }
      if (await has('.opt')) { await look('帖子'); const o = p.locator('.opt:not([aria-disabled="true"])'), el = o.nth(k++ % (await o.count())), skip = (await el.innerText()).includes('就办这些'); await el.click(); await p.waitForTimeout(25); await el.click(); T.点 += 2; if (skip) { await p.waitForTimeout(700); continue; } await p.waitForSelector('#goon, #lpgnext', { timeout: 6000 }); while (await has('#lpgnext')) { await tap('#lpgnext'); await p.waitForTimeout(60); } await look('后果'); await tap('#goon'); continue; }
      if (await has('#shut')) { await look('案头'); if (k++ % 5 === 4) await tap('#shut'); else { const o = p.locator('.tie.big[data-act]'); await o.nth(k % (await o.count())).click(); T.点++; } continue; }
      if (await has('[data-act=newyear]')) { await look('过年'); T.年++; await tap('[data-act=newyear]'); continue; }
      if (await has('[data-act=leaveout]')) { await look('出关'); await tap('[data-act=leaveout]'); continue; }
      await p.waitForTimeout(400); if (!(await has('.opt, #goon, #shut, #end, #pgnext, #lpgnext, [data-act=newyear], [data-act=fight], [data-act=leaveout], .bao'))) { await look('不认得的屏'); bad('走到一屏不认得的'); break; }
    }
  } catch (e) { bad('走不下去：' + e.message.split('\n')[0]); if (DIR) await p.screenshot({ path: `${DIR}/${n}-卡住.png` }); }
  if (T.年 < 2) bad(`只走了 ${T.年} 年`);
  await p.close(); return `${n} ${w}×${h}：` + Object.entries(T).map(([a, v]) => a + v).join(' ');
}));
await b.close(); srv.close();
console.log(sum.join('\n')); const U = [...new Set(errs)]; console.log(U.length ? '有毛病：\n' + U.slice(0, 20).join('\n') : '没有毛病'); process.exit(U.length ? 1 : 0);
