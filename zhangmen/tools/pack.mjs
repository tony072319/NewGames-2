// 发布前打包：试玩页一个版本最多 512 个文件，把图鉴里的小图、图标和音效合成几个包。
// 用法：先把整个 zhangmen 复制到一个目录（别在仓库里跑），再
//   node tools/pack.mjs <复制出来的目录>
// 它会在那个目录里：
//   1. 写 pk/<包名>.json（路径 → base64）和 pack.js（运行时把这些路径换成包里的图）；
//   2. 在 index.html 里最先载入 pack.js；
//   3. 删掉已进包的原图（这样冒烟测试一碰到漏网的路径就会报 404）；
//   4. 写 publish.json：该上传的全部文件 [{as, path}]。
// 仓库里的原图和代码都不动，ChatGPT 那边照常按 art/... 路径加图。
import fs from 'node:fs';
import path from 'node:path';

const dest = process.argv[2];
if (!dest || !fs.existsSync(path.join(dest, 'index.html'))) {
  console.error('用法：node tools/pack.mjs <复制出来的 zhangmen 目录>');
  process.exit(1);
}
if (fs.existsSync(path.join(dest, '.git'))) {
  console.error('这是仓库本身，别在这里跑：先复制一份。');
  process.exit(1);
}

// 只被 CSS 引用的图不能进包（CSS 里的 url() 换不了）
const CSS_ONLY = new Set(['art/atlas/map.webp', 'art/hall/6.webp', 'art/shrine/1.webp']);
// 页面早已不用的图：不上传
const UNUSED = new Set([
  ...['act-15', 'base-12', 'base-5', 'dao-12', 'dao-13', 'dao-15', 'dao-16', 'dao-9', 'injury', 'paper-2', 'paper-3', 'ui-8'].map((n) => `art/${n}.webp`),
  ...['corner-scroll', 'divider-brush', 'divider-cloud', 'seal-qingya'].map((n) => `art/svg/${n}.svg`),
  // 老七位人物在人物志里改用 cast-*，这几张不会再露面
  ...['a1', 'b1', 'b2', 'b4', 'b5', 'c1', 'c2'].map((n) => `art/people/${n}.webp`),
  // 与原文对不上，已从卷轴图里撤下
  'art/scroll/lg_teng5.webp', 'art/scroll/lg_wen5.webp',
]);
// 包：名字 → 文件夹（只收 webp/svg/mp3）
const PACKS = {
  svg: ['art/svg'],
  sfx: ['sound/sfx'],
  obj: ['art/arms', 'art/books', 'art/meds', 'art/tokens'],
  atlas: ['art/atlas'],
  hall: ['art/hall'],
  drama: ['art/drama'],
  people: ['art/people'],
};
const MEDIA = /\.(webp|svg|mp3|png|jpg)$/;

const rel = (p) => path.relative(dest, p).split(path.sep).join('/');
const walk = (d) => fs.existsSync(d)
  ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
  : [];

const idx = {};
fs.mkdirSync(path.join(dest, 'pk'), { recursive: true });
let packed = 0;
for (const [name, dirs] of Object.entries(PACKS)) {
  const out = {};
  for (const d of dirs) {
    for (const f of walk(path.join(dest, d)).sort()) {
      const r = rel(f);
      if (!MEDIA.test(r) || CSS_ONLY.has(r) || UNUSED.has(r)) continue;
      out[r] = fs.readFileSync(f).toString('base64');
      idx[r] = name;
      fs.unlinkSync(f);
      packed++;
    }
  }
  // 每行一条，方便看
  const body = '{\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n';
  fs.writeFileSync(path.join(dest, 'pk', name + '.json'), body);
}

const runtime = fs.readFileSync(new URL('./pack-runtime.js', import.meta.url), 'utf8');
fs.writeFileSync(path.join(dest, 'pack.js'),
  '/* 由 tools/pack.mjs 生成，别手改。 */\nvar PK_INDEX = ' + JSON.stringify(idx) + ';\n' + runtime);

const htmlPath = path.join(dest, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
if (!html.includes('src="pack.js"')) {
  html = html.replace('<link rel="stylesheet" href="style.css">', '<script src="pack.js"></script>\n<link rel="stylesheet" href="style.css">');
  if (!html.includes('src="pack.js"')) { console.error('index.html 里找不到插 pack.js 的位置'); process.exit(1); }
  fs.writeFileSync(htmlPath, html);
}

// 该上传的文件
const files = [];
const add = (r) => files.push({ as: r, path: path.resolve(dest, r) });
for (const f of fs.readdirSync(dest)) if (/\.(js|css)$/.test(f) || f === 'index.html') add(f);
for (const d of ['alt', 'dis', 'story']) for (const f of walk(path.join(dest, d))) if (f.endsWith('.js')) add(rel(f));
for (const f of walk(path.join(dest, 'art'))) { const r = rel(f); if (/\.(webp|svg)$/.test(r) && !UNUSED.has(r)) add(r); }
for (const f of walk(path.join(dest, 'sound/music'))) if (f.endsWith('.mp3')) add(rel(f));
if (fs.existsSync(path.join(dest, 'sound/listen.html'))) add('sound/listen.html');
for (const f of walk(path.join(dest, 'pk'))) add(rel(f));
fs.writeFileSync(path.join(dest, 'publish.json'), JSON.stringify(files, null, 1));
console.log(`进包 ${packed} 个文件，分 ${Object.keys(PACKS).length} 包；要上传 ${files.length} 个文件（上限 512）`);
if (files.length > 512) { console.error('超过 512 个，要再多打一包'); process.exit(1); }
