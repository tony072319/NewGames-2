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
  await page.hover('#optR');
  await page.screenshot({ path: join(shots, 'play.png') });
}
let picks = 0;
for (let reign = 0; reign < 2; reign++) {
  while (await page.isHidden('#end')) {
    await page.click(Math.random() < 0.5 ? '#optL' : '#optR');
    await page.waitForTimeout(360);
    picks++;
    if (picks > 600) throw new Error('一直没死');
  }
  if (shots && reign === 0) await page.screenshot({ path: join(shots, 'end.png') });
  await page.click('#next');
  await page.waitForSelector('#play:not([hidden])');
}
const who = await page.textContent('#who');
const reign = await page.textContent('#reign');
await browser.close();
server.close();
if (errors.length) { console.error('出错：', errors); process.exit(1); }
console.log(`通过：点了 ${picks} 次，死了两代，第三代开局「${who}」 ${reign}`);
