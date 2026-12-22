// 打包试玩页：node zhangmen2/pack.mjs <输出目录>。只带用得到的图和声音，把 ../zhangmen/ 的路改成包里的路。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), OLD = path.join(H, '../zhangmen'), OUT = path.resolve(process.argv[2] || path.join(H, '../dist-zhangmen2'));
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.log('输出目录不是空的，换一个：', OUT); process.exit(1); }
const code = ['main.js', 'engine.js', 'story.js', 'content.js', 'style.css', 'index.html'], src = Object.fromEntries(code.map((f) => [f, fs.readFileSync(path.join(H, f), 'utf8')]));
const all = []; (function walk(d, p) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name), p + e.name + '/') : /\.(webp|svg|png)$/.test(e.name) && all.push(p + e.name); })(path.join(OLD, 'art'), '');
const text = Object.values(src).join('\n'), use = new Set();
for (const f of all) { const n = f.replace(/\.\w+$/, ''); if (text.includes(`"${n}"`) || text.includes(`'${n}'`) || text.includes(`\`${n}\``) || text.includes(`art/${f}`)) use.add(f); }
for (const [, b] of text.matchAll(/'([\w/]+)\*'/g)) for (const m of [0, 1, 2, 3]) if (all.includes(`${b}-${m}.webp`)) use.add(`${b}-${m}.webp`); // 人脸按心情取：笑、怒、悲，还有镜子里那张
for (const [, b, n] of text.matchAll(/'([\w/]+-)' \+ Math\.min\((\d+)/g)) for (let i = 1; i <= +n; i++) if (all.includes(`${b}${i}.webp`)) use.add(`${b}${i}.webp`); // 'dao-' + Math.min(4, …) 这样拼出来的
const put = (f, d) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), d); };
for (const f of code) put(f, src[f].replaceAll('../zhangmen/audio.js', './audio.js').replaceAll('../zhangmen/art/', 'art/'));
for (const f of use) put('art/' + f, fs.readFileSync(path.join(OLD, 'art', f)));
for (const f of fs.readdirSync(path.join(H, 'art'))) put('art/' + f, fs.readFileSync(path.join(H, 'art', f)));
const au0 = fs.readFileSync(path.join(OLD, 'audio.js'), 'utf8'), list0 = au0.match(/const SFX = \[([^\]]*)\]/)[1], SF = [...list0.matchAll(/'(\w+)'/g)].map((m) => m[1]).filter((n) => src['main.js'].includes(`'${n}'`)); // 音效只带用到的
put('audio.js', au0.replace(list0, SF.map((n) => `'${n}'`).join(', ')));
const snd = { music: [...text.matchAll(/audio\.music\(([^)]*)\)/g)].map((m) => m[1]).join(' '), sfx: text };
for (const k of ['music', 'sfx']) for (const f of fs.readdirSync(path.join(OLD, 'sound', k))) { const n = f.replace(/\.\w+$/, ''); if (k === 'sfx' ? SF.includes(n) : snd.music.includes(`'${n}'`) || text.includes(`'${n}'`)) put(`sound/${k}/${f}`, fs.readFileSync(path.join(OLD, 'sound', k, f))); }
const list = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : list.push(path.join(d, e.name)); })(OUT);
fs.writeFileSync(path.join(OUT, '..', path.basename(OUT) + '-files.json'), JSON.stringify(list.map((f) => ({ as: path.relative(OUT, f), path: f })), null, 1));
console.log(`${list.length} 个文件，${(list.reduce((a, f) => a + fs.statSync(f).size, 0) / 1048576).toFixed(1)} MB，画 ${use.size} 张 → ${OUT}`);
