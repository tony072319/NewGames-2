// 浏览器试玩测试：定目标、安排每年三件事、批帖子、看年终、渡劫、传位、再玩，确认没有报错。
// 用法：node zhangmen/smoke.mjs [截图目录]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('.', import.meta.url));
const shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  const p = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  try {
    res.writeHead(200, { 'content-type': (types[extname(p)] || 'text/plain') + '; charset=utf-8' });
    res.end(await readFile(join(root, p)));
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/fonts\.g/.test(m.text()) && errors.push(m.text()));
const shot = async (name) => { if (shots) await page.screenshot({ path: join(shots, name + '.png') }); };
const taken = new Set();
const once = async (name) => { if (!taken.has(name)) { taken.add(name); await shot(name); } };
const has = (sel) => page.$(sel).then((e) => !!e);

await page.goto(url);
await page.click('#start');
await page.waitForSelector('#play:not([hidden])');
let years = 0, cards = 0, trials = 0, senses = 0;
for (let reign = 0; reign < 3; reign++) {
  for (let step = 0; await page.isHidden('#end'); step++) {
    if (step > 4000) throw new Error('一直没死');
    if (await has('[data-act=goal]')) {
      await once('goals');
      const n = await page.$$eval('[data-act=goal]', (b) => b.length);
      await page.click('[data-act=goal][data-i="0"]');
      if (n > 1) await page.click('[data-act=goal][data-i="1"]');
      await page.click('[data-act=goals]');
    } else if (await has('[data-act=plan]')) {
      if (await has('[data-act=prep]')) {
        await page.click('[data-act=prep]');
        await once('prep');
        if (Math.random() < 0.6) { await page.click('[data-act=trial]'); trials++; continue; }
        await page.click('[data-act=unprep]');
      }
      // 随手换一换安排
      if (Math.random() < 0.3) while (await has('.slot.on')) await page.click('.slot.on');
      while (await page.isDisabled('[data-act=plan]')) {
        const free = page.locator('[data-act=pick]:not(.on):not([disabled])');
        await free.nth(Math.floor(Math.random() * (await free.count()))).click();
      }
      if (await has('[data-act=target]') && Math.random() < 0.3) await page.click('[data-act=target]:last-child');
      await once('plan');
      await page.click('[data-act=plan]');
      years++;
    } else if (await has('#optL')) {
      if (!(await page.isDisabled('#sense')) && Math.random() < 0.15) { await page.click('#sense'); senses++; }
      const opt = Math.random() < 0.5 ? '#optL' : '#optR';
      await page.click(opt);
      await once('card');
      if (Math.random() < 0.5) await page.click(opt); else await page.click('#seal');
      await page.waitForSelector('#goon', { timeout: 3000 });
      await once('result');
      cards++;
      await page.click('#goon');
    } else if (await has('[data-act=nextyear]')) {
      await once('year');
      if (years === 6 && !taken.has('roster')) { await page.click('[data-act=roster]'); await once('roster'); await page.click('#r-close'); }
      await page.click('[data-act=nextyear]');
    } else {
      await page.waitForTimeout(100);
    }
  }
  if (reign === 0 && shots) await page.screenshot({ path: join(shots, 'end.png'), fullPage: true });
  if (await page.isVisible('[data-new]')) { await page.click('[data-new]'); await page.waitForSelector('#play:not([hidden])'); continue; }
  await page.click('.heir');
  await page.waitForSelector('#play:not([hidden])');
}
// 重新载入，存档应该还在
await page.reload();
const t = await page.textContent('#t-gen');
await page.click('#start');
await page.waitForSelector('#play:not([hidden])');
await browser.close();
server.close();
if (errors.length) { console.error('出错：', errors); process.exit(1); }
console.log(`通过：过了 ${years} 年、批了 ${cards} 张帖子、渡劫 ${trials} 次、神识 ${senses} 次，传了三代；重新载入后标题显示「${t}」`);
