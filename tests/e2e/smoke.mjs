// Browser smoke test: play one whole life on a phone-sized viewport.
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const fail = (msg) => { console.error('SMOKE FAIL: ' + msg); process.exitCode = 1; throw new Error(msg); };

const server = await serve();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  const screen = () => page.getAttribute('#app', 'data-screen');
  const has = async (sel) => (await page.locator(sel).count()) > 0;
  // The page ignores taps in the first moment of a new view (double-tap guard), so pause like a person would.
  const click = async (sel) => { await page.waitForTimeout(280); await page.locator(sel).first().click(); };
  const waitScreen = (name) => page.waitForSelector(`#app[data-screen="${name}"]`, { timeout: 5000 });

  await page.goto(server.url);
  await waitScreen('title');
  await click('[data-action="new-life"]');
  await waitScreen('setup');
  if (!(await page.locator('[data-action="begin"]').isDisabled())) fail('begin should be disabled before choices are made');
  await click('[data-action="gender-f"]');
  if (!(await page.inputValue('[data-field="name"]'))) fail('choosing a gender should suggest a name');
  await page.fill('[data-field="name"]', '林小七');
  for (let i = 0; i < 3; i++) await page.locator('[data-action="talent"]').nth(i).click();
  // Adding points must not scroll the page back to the top.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const yBefore = await page.evaluate(() => window.scrollY);
  for (const attr of ['gengu', 'wuxing', 'xinxing', 'qiyun', 'jiashi']) {
    for (let i = 0; i < 4; i++) await click(`[data-action="attr-plus"][data-attr="${attr}"]`);
  }
  if (await page.evaluate(() => window.scrollY) < yBefore - 5) fail('page jumped while adding attribute points');
  await click('[data-action="begin"]');
  await waitScreen('turn');
  if (!(await page.innerText('.status')).includes('林小七')) fail('typed name was not used');
  for (const tab of ['bag', 'journal', 'people', 'map']) {
    await click(`[data-action="tab"][data-tab="${tab}"]`);
    await page.waitForSelector('.screen-title');
  }
  await click('[data-action="tab"][data-tab="story"]');
  // The menu: volume is kept, and closing it returns to the same page.
  await click('[data-action="menu-open"]');
  await page.waitForSelector('.menu');
  await page.locator('[data-field="vol-music"]').fill('30');
  await click('.menu [data-action="menu-close"]');
  if (await has('.menu')) fail('menu did not close');
  const vol = await page.evaluate(() => JSON.parse(localStorage.getItem('fangu.settings.v1') ?? '{}').music);
  if (vol !== 0.3) fail('music volume was not saved: ' + vol);

  // A life opens on a scene of its own: the first screen offers choices, not actions.
  if (!(await has('[data-action="option"]'))) fail('a new life should open on its opening scene');
  // Reload in the middle of an event: same screen, same options.
  await page.waitForSelector('[data-action="option"]');
  const before = await page.locator('[data-action="option"]').allInnerTexts();
  await page.reload();
  await waitScreen('turn');
  const after = await page.locator('[data-action="option"]').allInnerTexts();
  if (JSON.stringify(before) !== JSON.stringify(after)) fail(`options changed after reload: ${before} -> ${after}`);

  // Abandoning a life takes two taps, and backing out keeps the life.
  await click('[data-action="to-title"]');
  await waitScreen('title');
  await click('[data-action="abandon"]');
  if (!(await has('[data-action="new-life"]'))) fail('abandon should ask for confirmation');
  await click('[data-action="new-life"]');
  await waitScreen('setup');
  await click('[data-action="back"]');
  await waitScreen('title');
  await click('[data-action="continue"]');
  await waitScreen('turn');
  const kept = await page.locator('[data-action="option"]').allInnerTexts();
  if (JSON.stringify(kept) !== JSON.stringify(before)) fail('life was lost after backing out of setup');

  let steps = 0, celebrated = 0;
  while ((await screen()) !== 'ending') {
    if (++steps > 500) fail('life did not end within 500 steps');
    if (await has('[data-action="celebrate-close"]')) { celebrated += 1; await click('[data-action="celebrate-close"]'); continue; }
    // The years that ran by themselves come on a page of their own, never beside a choice.
    if (await has('[data-action="log-next"]')) {
      if (await has('[data-action="option"]')) fail('the years log shares a screen with a choice');
      await click('[data-action="log-next"]');
    } else if (await has('[data-action="option"]')) await click('[data-action="option"]');
    else if (await has('[data-action="next"]')) await click('[data-action="next"]');
    else if (await has('[data-action="act"]')) await click('[data-action="act"]');
    else fail('nothing to click on screen ' + (await screen()));
  }
  // The life poster draws and can be closed.
  await click('[data-action="poster"]');
  await page.waitForSelector('.poster-inner img', { timeout: 10000 });
  const big = await page.evaluate(() => document.querySelector('.poster-inner img').naturalHeight);
  if (big !== 1920) fail('poster should be 1080×1920, got height ' + big);
  await click('[data-action="poster-close"]');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (overflow) fail('horizontal overflow on the ending screen');
  // Restarting from the menu asks first, then goes straight to a new birth.
  await click('[data-action="menu-open"]');
  await click('[data-action="menu-wipe"]');
  if (!(await has('[data-action="menu-wipe-yes"]'))) fail('wiping everything should ask for confirmation');
  await click('[data-action="menu-cancel"]');
  await click('.menu [data-action="menu-close"]');
  await click('[data-action="to-reincarnate"]');
  await waitScreen('reincarnate');
  await click('[data-action="carry-none"]');
  await waitScreen('title');
  const text = await page.innerText('#app');
  if (!text.includes('第 2 世')) fail('title should announce the 2nd life, got: ' + text.slice(0, 80));
  await click('[data-action="codex"]');
  await waitScreen('codex');
  await click('[data-action="back"]');
  await waitScreen('title');
  if (problems.length) fail(problems.join('\n'));
  console.log(`SMOKE OK (${steps} steps)`);
} finally {
  await browser.close();
  server.close();
}
