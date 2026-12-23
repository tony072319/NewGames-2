// 打包试玩页：ESBUILD=<esbuild 程序> node zhangmen4/tools/pack.mjs <空的输出目录>
// 给了 ESBUILD，就把所有代码并成一个 k.js、样式并成一个 k.css（打开快，更新时只传两三个文件）；没给就照原样一个个放。
// 页面根目录 = 原版的代码、样式、图、声音；快版自己的代码放在 kuai/ 里。只往输出目录里写，仓库不动。
// 一个版本最多 512 个文件：图鉴小图、图标、音效合成 pk/*.json，运行时由 pack.js 换回来（和原版 tools/pack.mjs 一个办法）。
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const H = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OLD = path.join(H, '../zhangmen'), OUT = path.resolve(process.argv[2] || '');
if (!process.argv[2]) { console.error('用法：node tools/pack.mjs <空的输出目录>'); process.exit(1); }
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.error('输出目录不是空的，换一个：', OUT); process.exit(1); }
const read = (f) => fs.readFileSync(f), text = (f) => fs.readFileSync(f, 'utf8');
const walk = (d, p = '') => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), p + e.name + '/') : [p + e.name])) : []);
const put = (f, d) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), d); };
// 原版 pack.mjs 里定下的两张单子照用：不能进包的、早就不用的
const src = text(path.join(OLD, 'tools/pack.mjs'));
const CSS_ONLY = new Set(['art/atlas/map.webp', 'art/hall/6.webp', 'art/shrine/1.webp']);
if (![...CSS_ONLY].every((f) => src.includes(f))) throw new Error('原版 pack.mjs 的 CSS_ONLY 变了，这里也要跟着改');
const UNUSED = new Set([...['act-15', 'base-12', 'base-5', 'dao-12', 'dao-13', 'dao-15', 'dao-16', 'dao-9', 'injury', 'paper-2', 'paper-3', 'ui-8'].map((n) => `art/${n}.webp`), ...['corner-scroll', 'divider-brush', 'divider-cloud', 'seal-qingya'].map((n) => `art/svg/${n}.svg`), ...['a1', 'b1', 'b2', 'b4', 'b5', 'c1', 'c2'].map((n) => `art/people/${n}.webp`), 'art/scroll/lg_teng5.webp', 'art/scroll/lg_wen5.webp']);
const PACKS = { svg: ['art/svg/'], sfx: ['sound/sfx/'], obj: ['art/arms/', 'art/books/', 'art/meds/', 'art/tokens/'], atlas: ['art/atlas/'], hall: ['art/hall/'], drama: ['art/drama/'], people: ['art/people/'] };
// 代码和样式：原版的主程序、重新开始、检查脚本不要
const NO = new Set(['main.js', 'restart.js']), ES = process.env.ESBUILD || '';
if (!ES) for (const f of fs.readdirSync(OLD)) if (/\.(js|css)$/.test(f) && !NO.has(f)) put(f, read(path.join(OLD, f)));
if (!ES) for (const d of ['alt', 'dis', 'story']) for (const f of walk(path.join(OLD, d))) if (f.endsWith('.js')) put(`${d}/${f}`, read(path.join(OLD, d, f)));
if (!ES) for (const f of fs.readdirSync(H)) if (/\.(js|css)$/.test(f) && !/\.tmp\./.test(f)) put('kuai/' + f, text(path.join(H, f)).replaceAll('../zhangmen/', '../'));
// 图和声音
const idx = {}, box = Object.fromEntries(Object.keys(PACKS).map((k) => [k, {}]));
for (const top of ['art', 'sound']) for (const f0 of walk(path.join(OLD, top))) {
  const f = `${top}/${f0}`;
  if (!/\.(webp|svg|mp3)$/.test(f) && f !== 'sound/listen.html') continue;
  if (UNUSED.has(f)) continue;
  const k = CSS_ONLY.has(f) ? null : Object.keys(PACKS).find((n) => PACKS[n].some((d) => f.startsWith(d)));
  if (k) { box[k][f] = read(path.join(OLD, f)).toString('base64'); idx[f] = k; } else put(f, read(path.join(OLD, f)));
}
for (const [k, o] of Object.entries(box)) put(`pk/${k}.json`, '{\n' + Object.entries(o).map(([a, b]) => JSON.stringify(a) + ':' + JSON.stringify(b)).join(',\n') + '\n}\n');
put('pack.js', '/* 由 tools/pack.mjs 生成，别手改。 */\nvar PK_INDEX = ' + JSON.stringify(idx) + ';\n' + text(path.join(OLD, 'tools/pack-runtime.js')));
// 页面
let html = text(path.join(H, 'index.html'));
const swap = (a, b) => { if (!html.includes(a)) throw new Error('index.html 里找不到：' + a); html = html.replaceAll(a, b); };
swap('<base href="../zhangmen/">\n', ''); swap('../zhangmen4/', 'kuai/');
swap('<link rel="stylesheet" href="style.css">', '<script src="pack.js"></script>\n<link rel="stylesheet" href="style.css">');
if (ES) {
  const entry = [...html.matchAll(/<script type="module" src="([^"]+)"><\/script>\n?/g)].map((m) => m[1]);
  const real = (f) => (f.startsWith('kuai/') ? path.join(H, f.slice(5)) : path.join(OLD, f));
  const js = execFileSync(ES, ['--bundle', '--format=esm', '--minify', '--charset=utf8', '--target=es2021,safari15', '--loader=js'], { input: entry.map((f) => `import ${JSON.stringify(real(f))};`).join('\n'), cwd: H, maxBuffer: 1 << 28 }).toString();
  if (!js.includes('import.meta.url')) throw new Error('声音目录的写法变了，看 zhangmen/audio.js');
  put('k.js', js);
  const css = [...html.matchAll(/<link rel="stylesheet" href="((?!https)[^"]+)">\n?/g)].map((m) => m[1]);
  put('k.css', css.map((f) => text(real(f)).replaceAll('../zhangmen/', '')).join('\n'));
  let first = true; html = html.replace(/<link rel="stylesheet" href="(?!https)[^"]+">\n?/g, () => (first ? ((first = false), '<link rel="stylesheet" href="k.css">\n') : ''));
  first = true; html = html.replace(/<script type="module" src="[^"]+"><\/script>\n?/g, () => (first ? ((first = false), '<script type="module" src="k.js"></script>\n') : ''));
}
if (html.includes('../zhangmen')) throw new Error('index.html 里还有 ../zhangmen');
put('index.html', html);
const all = walk(OUT), size = all.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
fs.writeFileSync(OUT + '-files.json', JSON.stringify(all.map((f) => ({ as: f, path: path.join(OUT, f) })), null, 1));
console.log(`${all.length} 个文件（上限 512），进包 ${Object.keys(idx).length} 个，${(size / 1048576).toFixed(1)} MB → ${OUT}`);
if (all.length > 512) { console.error('超过 512 个，要再多打一包'); process.exit(1); }
