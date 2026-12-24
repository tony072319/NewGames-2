// 用命令行一屏一屏手玩（给试玩的人和助手用）。
//   开：node zhangmen4/tools/hand.mjs serve <端口> [宽 高] [路径，默认 /zhangmen4/index.html]
//   玩：node zhangmen4/tools/hand.mjs <端口> <动作> [动作…]
// 动作：数字 = 点那个编号的按钮（批语点两下＝落印，自动点第二下）；shot = 拍一张图；look = 只看不动；back = 滚到底看看。
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname), [a0, ...rest] = process.argv.slice(2);
if (a0 !== 'serve') {
  const r = await fetch(`http://localhost:${a0}/__do`, { method: 'POST', body: JSON.stringify(rest.length ? rest : ['look']) });
  console.log(await r.text()); process.exit(0);
}
const PORT = +rest[0], W = +(rest[1] || 390), H = +(rest[2] || 664), SUB = rest[3] || '/zhangmen4/index.html', DIR = fs.mkdtempSync(path.join(process.env.SHOTS || os.tmpdir(), 'hand-'));
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
let p, shots = 0; const errs = [];
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
const SEL = '#pgnext, #lpgnext, #goon, .opt, .tie.big[data-act], #shut, .bao[data-act], [data-act=baotake], [data-act=baodrop], .bme, .fpick, [data-act=hire], [data-act=fight], [data-act=birgo], [data-act=newyear], [data-act=leaveout], [data-act=outpill], [data-act=outeat], [data-act=back], [data-act=cback], [data-act=sense]:not([disabled]), [data-act=csense]:not([disabled]), .more .link, #end button, #start, .sheet .ghost, #st-close, [data-pass], .heir.pick, #foot button, .stat-pop button, dialog[open] button';
async function screen(first) {
  await p.waitForTimeout(first ? 700 : 420);
  return p.evaluate((SEL) => {
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && !e.closest('[hidden]'); };
    document.querySelectorAll('[data-hand]').forEach((e) => e.removeAttribute('data-hand'));
    const pop = [...document.querySelectorAll('.sheet, dialog[open]')].find((e) => vis(e) && !e.hidden);
    const root = pop || [...document.querySelectorAll('.screen')].find(vis) || document.body;
    let n = 0; const list = [];
    for (const e of root.querySelectorAll(SEL)) { if (!vis(e) || e.hasAttribute('data-hand')) continue; if (e.disabled && !e.matches('.opt')) continue; e.setAttribute('data-hand', ++n); list.push(`[${n}] ${e.innerText.replace(/\s+/g, ' ').trim() || e.title || e.id}${e.disabled || e.getAttribute('aria-disabled') === 'true' ? '（按不下去）' : ''}`); }
    const clean = (t) => t.replace(/\n青崖\n掌门(?=\n|$)/g, '').replace(/^展画\n|\n展画(?=\n)/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    const v = document.querySelector('#view'), top = document.querySelector('#play .top');
    if (pop) return `【小窗】\n${clean(pop.innerText)}\n—— 能点的：\n${list.join('\n')}`;
    if (root.id === 'play') return `【${clean(top.innerText).replace(/\n/g, ' ')}】\n${clean(v.innerText)}\n${v.scrollHeight - v.clientHeight > 18 ? `（这一屏要往下滚 ${v.scrollHeight - v.clientHeight} 像素才读得完）\n` : ''}—— 能点的：\n${list.join('\n')}`;
    return `${clean(root.innerText)}\n—— 能点的：\n${list.join('\n')}`;
  }, SEL);
}
async function act(a) {
  if (a === 'look') return screen();
  if (a === 'shot' || a === 'back') { if (a === 'back') await p.evaluate(() => { for (const s of ['#view', '#end', '#stat']) { const e = document.querySelector(s); if (e) e.scrollTop = 1e6; } }); await p.waitForTimeout(250); const f = path.join(DIR, `${String(++shots).padStart(3, '0')}.png`); await p.screenshot({ path: f }); return `图：${f}`; }
  if (!(await p.$('[data-hand]'))) await screen(true);
  const e = await p.$(`[data-hand="${+a}"]`); if (!e) return `没有编号 ${a} 的按钮，先 look 一下。`;
  const opt = await e.evaluate((x) => x.matches('.opt') && x.getAttribute('aria-disabled') !== 'true');
  await e.click({ timeout: 4000 }).catch((x) => errs.push('点不动：' + x.message.split('\n')[0]));
  if (opt) { await p.waitForTimeout(60); if (await e.isVisible().catch(() => false)) await e.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); }
  return screen();
}
http.createServer(async (q, r) => {
  if (q.url === '/__do') { let b = ''; for await (const c of q) b += c; const out = []; for (const a of JSON.parse(b)) out.push(await act(a)); if (errs.length) out.push('报错：' + errs.splice(0).join('\n')); r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); return r.end(out.join('\n\n========\n')); }
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(PORT, async () => {
  const b = await chromium.launch(); p = await b.newPage({ viewport: { width: W, height: H }, reducedMotion: 'reduce' });
  p.on('pageerror', (e) => errs.push('页面报错 ' + (e.stack || e.message).split('\n').slice(0, 2).join(' | '))); await p.goto(`http://localhost:${PORT}${SUB}`); console.log(`好了，端口 ${PORT}，图放在 ${DIR}`);
});
