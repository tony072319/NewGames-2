// 浏览器试玩测试：开局、一路点到死、传位、再玩，确认没有报错。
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
const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/fonts\.g/.test(m.text()) && errors.push(m.text()));

await page.goto(url);
await page.click('#start');
await page.waitForSelector('#play:not([hidden])');
if (shots) {
  await page.click('#sense');
  await page.click('#optR');
  await page.screenshot({ path: join(shots, 'play.png') });
}
let picks = 0;
let senses = 0;
let closes = 0;
for (let reign = 0; reign < 3; reign++) {
  while (await page.isHidden('#end')) {
    if (!(await page.isDisabled('#sense')) && Math.random() < 0.15) { await page.click('#sense'); senses++; }
    let closed = false;
    if (!(await page.isDisabled('#close')) && Math.random() < 0.2) { await page.click('#close'); closed = true; closes++; }
    const opt = closed || Math.random() < 0.5 ? (closed ? '#optR' : '#optL') : '#optR';
    await page.click(opt);
    if (Math.random() < 0.5) await page.click(opt); else await page.click('#seal');
    await page.waitForTimeout(800);
    if (await page.isVisible('#goon')) {
      if (shots && closed && !(await page.$('#shot-close'))) { await page.screenshot({ path: join(shots, 'close.png') }); await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<i id="shot-close" hidden></i>')); }
      if (shots && picks === 3) await page.screenshot({ path: join(shots, 'after.png') });
      await page.click('#goon');
      await page.waitForTimeout(300);
    }
    picks++;
    if (picks > 900) throw new Error('一直没死');
  }
  if (shots && reign === 0) await page.screenshot({ path: join(shots, 'end.png'), fullPage: true });
  if (await page.isVisible('[data-new]')) { await page.click('[data-new]'); await page.waitForSelector('#play:not([hidden])'); continue; }
  await page.click('.heir');
  await page.waitForSelector('#play:not([hidden])');
}
// 重新载入，存档应该还在
await page.reload();
const t = await page.textContent('#t-gen');
const who = await page.textContent('#reign').catch(() => '');
await browser.close();
server.close();
if (errors.length) { console.error('出错：', errors); process.exit(1); }
console.log(`通过：批了 ${picks} 张帖子，用了 ${senses} 次神识、闭关 ${closes} 次，传了三代；重新载入后标题显示「${t}」`);
