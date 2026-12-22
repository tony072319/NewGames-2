// 浏览器试玩测试：案头批要事和庶务、交执事、看季末交代、闭关出关、渡劫、传位、再玩，确认没有报错。
// 用法：node zhangmen/smoke.mjs [截图目录]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('.', import.meta.url));
const shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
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
let years = 0, cards = 0, chores = 0, seasons = 0, outs = 0, senses = 0, pages = 0, apages = 0, chains = 0, xianbi = 0, laters = 0, letters = 0, quests = 0, arcs = 0, smalls = 0;
for (let reign = 0; reign < 3; reign++) {
  for (let step = 0; await page.isHidden('#end'); step++) {
    if (step > 20000) throw new Error('一直没死');
    if (step % 300 === 0) console.log('代', reign, '步', step, '年', years, await page.textContent('.sub2').catch(() => ''));
    // 要事分页：先点「往下看」翻到最后一页才有批语
    if (await has('#pgnext')) { await once('pages'); if (await has('.is-letter')) letters++; await page.click('#pgnext'); pages++; continue; }
    if (await has('.opt')) {
      const isChore = await has('.chorecard');
      if (await has('.is-letter')) letters++;
      const tag = await page.textContent('#card .tg').catch(() => '');
      if (tag === '大事') { quests++; await once('questcard'); } else if (tag === '弟子') { arcs++; await once('arccard'); }
      await once(isChore ? 'chorecard' : 'card');
      if (!(await page.isDisabled('#sense')) && Math.random() < 0.15) { await page.click('#sense'); senses++; }
      const n = await page.locator('.opt').count();
      const opt = page.locator('.opt').nth(Math.floor(Math.random() * n));
      await opt.click();
      if (Math.random() < 0.5) await opt.click(); else await page.click('#seal');
      await page.waitForSelector('#goon, #lpgnext', { timeout: 3000 });
      // 后果分页
      for (let k = 0; k < 12 && await has('#lpgnext'); k++) { await once('afterpages'); await page.click('#lpgnext'); apages++; }
      await page.waitForSelector('#goon', { timeout: 3000 });
      await once(isChore ? 'choreresult' : tag === '大事' ? 'questresult' : tag === '弟子' ? 'arcresult' : 'result');
      if (await has('#goon.chain')) { chains++; await once('chain'); }
      if (!taken.has('flip') && await has('[data-act=flip]')) { await page.click('[data-act=flip]'); await once('flip'); await page.click('[data-act=flip]'); }
      if (isChore) chores++; else cards++;
      await page.click('#goon');
    } else if (await has('#endseason')) {
      await once('desk');
      if (await has('.xianbi')) xianbi++;
      if (!taken.has('quest') && await has('[data-act=quest]')) { await page.click('[data-act=quest]'); await once('quest'); await page.click('#st-close'); }
      const r = Math.random();
      if (await has('[data-act=story]')) await page.locator('[data-act=story]').first().click();
      else if (r < 0.6 && await has('[data-act=chore]')) {
        const n = await page.locator('[data-act=chore]').count();
        await page.locator('[data-act=chore]').nth(Math.floor(Math.random() * n)).click();
      } else {
        if (years === 2 && !taken.has('steward')) {
          await page.locator('#more [data-act=steward]').click(); await once('steward');
          await page.locator('[data-act=pickst]').last().click();
          if (!(await page.isHidden('#steward'))) throw new Error('换执事后名单没合上');
        }
        if (years === 4 && !taken.has('chron')) { await page.locator('#more [data-act=chron]').click(); await once('chron'); await page.click('#c-close'); }
        if (years === 3 && !taken.has('roster')) { await page.click('[data-act=roster]'); await once('roster'); await page.click('#r-close'); }
        await page.click('#endseason');
        seasons++;
      }
    } else if (await has('[data-act=nextseason]')) {
      const txt = await page.textContent('[data-act=nextseason]');
      if (await has('.later')) { laters++; await once('later'); }
      if (await has('details.bag-more')) smalls++;
      if (txt.includes('过年')) { await once('winter'); years++; } else await once('ledger');
      await page.click('[data-act=nextseason]');
    } else if (await has('[data-act=leaveout]')) {
      await once('out');
      outs++;
      await page.click('[data-act=leaveout]');
    } else {
      await page.waitForTimeout(100);
    }
  }
  if (reign === 0 && shots) await page.screenshot({ path: join(shots, 'end.png'), fullPage: true });
  // 换代分屏：结局 → 你走后 → 留一样东西 → 传位 → 确认 → 遗命与交接 → 接掌门令
  for (let k = 0; k < 20 && await page.isHidden('#play'); k++) {
    if (shots) await page.screenshot({ path: join(shots, `end-${reign}-${k}.png`) });
    if (await page.isVisible('[data-new]')) { await page.click('[data-new]'); break; }
    if (await has('[data-relic]')) { await page.locator('[data-relic]').first().click(); continue; }
    if (await has('.heir[data-i]')) { await page.locator('.heir[data-i]').first().click(); continue; }
    if (await has('[data-will]') && await page.isDisabled('[data-step=take]')) { await page.locator('[data-will]').first().click(); continue; }
    if (await has('[data-step=take]')) { await page.click('[data-step=take]'); continue; }
    if (await has('[data-step="5"]')) { await page.click('[data-step="5"]'); continue; }
    await page.locator('[data-step]').last().click();
  }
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
if (!quests || !arcs || !smalls) { console.error(`三代里大事帖 ${quests} 张、弟子主线帖 ${arcs} 张、合成一行的小事 ${smalls} 季，不该有 0`); process.exit(1); }
console.log(`大事帖 ${quests} 张、弟子主线帖 ${arcs} 张、小事合成一行 ${smalls} 季`);
console.log(`新字段：正文翻页 ${pages} 次、后果翻页 ${apages} 次、连场 ${chains} 回、书信 ${letters} 封、看到闲笔 ${xianbi} 回、回响 ${laters} 回`);
console.log(`通过：过了 ${years} 个年、看了 ${seasons} 张案头、亲手批了 ${cards} 件要事和 ${chores} 件庶务、出关 ${outs} 回、神识 ${senses} 次，传了三代；重新载入后标题显示「${t}」`);
