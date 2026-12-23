// 打包试玩页：node zhangmen3/pack.mjs <输出目录>。只带用得到的图和声音，把 ../zhangmen/ 的路改成包里的路。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), OLD = path.join(H, '../zhangmen'), OUT = path.resolve(process.argv[2] || path.join(H, '../dist-zhangmen3'));
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.log('输出目录不是空的，换一个：', OUT); process.exit(1); }
const code = ['index.html', 'style.css', 'main.js', 'engine.js', 'cast.js', 'events.js', 'story.js'], src = Object.fromEntries(code.map((f) => [f, fs.readFileSync(path.join(H, f), 'utf8')])), text = Object.values(src).join('\n');
const walk = (d, p = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), p + e.name + '/') : [p + e.name]));
const put = (f, d) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), d); };
// 图：代码里写到名字的；'heng-*' 这样按心情取的人脸，四张都带上
const use = new Set(), all = walk(path.join(OLD, 'art')).filter((f) => /\.(webp|svg|png)$/.test(f));
for (const f of all) { const n = f.replace(/\.\w+$/, ''); if (text.includes(`'${n}'`) || text.includes(`'${n}@`) || text.includes(`art/${f}`)) use.add(f); }
for (const [, b] of text.matchAll(/'([\w/]+-)\*'/g)) for (const m of [0, 1, 2, 3]) if (all.includes(`${b}${m}.webp`)) use.add(`${b}${m}.webp`);
for (const f of code) put(f, src[f].replaceAll('../zhangmen/audio.js', './audio.js').replaceAll('../zhangmen/art/', 'art/'));
for (const f of use) put('art/' + f, fs.readFileSync(path.join(OLD, 'art', f)));
for (const f of walk(path.join(H, 'art'))) put('art/' + f, fs.readFileSync(path.join(H, 'art', f)));
// 声音：曲子和音效都只带 main.js 里用到的
const AM = "let mode = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'all';", au0 = fs.readFileSync(path.join(OLD, 'audio.js'), 'utf8'); if (!au0.includes(AM)) throw new Error('audio.js 里那一句变了，看看还要不要包一层 try');
const au = au0.replace(AM, "let mode = 'all'; try { mode = localStorage.getItem(KEY) || 'all'; } catch (_) {}"), list = au.match(/const SFX = \[([^\]]*)\]/)[1], has = (n) => src['main.js'].includes(`'${n}'`), SF = [...list.matchAll(/'(\w+)'/g)].map((m) => m[1]).filter(has);
put('audio.js', au.replace(list, SF.map((n) => `'${n}'`).join(', ')));
for (const k of ['music', 'sfx']) for (const f of fs.readdirSync(path.join(OLD, 'sound', k))) if (has(f.replace(/\.\w+$/, ''))) put(`sound/${k}/${f}`, fs.readFileSync(path.join(OLD, 'sound', k, f)));
const out = walk(OUT), size = out.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
fs.writeFileSync(OUT + '-files.json', JSON.stringify(out.map((f) => ({ as: f, path: path.join(OUT, f) })), null, 1));
console.log(`${out.length} 个文件，${(size / 1048576).toFixed(1)} MB，画 ${use.size} 张 → ${OUT}`);
