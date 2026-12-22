// 发布前比对：哪些文件跟线上不一样。
// 用法：node tools/pubdiff.mjs <list_files 结果存成的文件> <pack 过的目录>
//   list_files 的结果（JSON，含 files[].path / sha256）存成文件后传进来；目录里要有 pack.mjs 生成的 publish.json。
//   输出改了的文件和线上多出来的文件，并写 <目录>/pubdiff.json（changed 直接当 publish_files 的 files，remove 当 remove）。
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path';
const [liveFile, dir] = process.argv.slice(2);
const live = JSON.parse(fs.readFileSync(liveFile, 'utf8'));
const files = Array.isArray(live) ? live : live.files;
const L = new Map(files.map((f) => [f.path, f.sha256]));
const pub = JSON.parse(fs.readFileSync(path.join(dir, 'publish.json'), 'utf8'));
const want = new Set(pub.map((f) => f.as));
const changed = pub.filter((f) => L.get(f.as) !== crypto.createHash('sha256').update(fs.readFileSync(f.path)).digest('hex'));
const remove = [...L.keys()].filter((p) => !want.has(p));
fs.writeFileSync(path.join(dir, 'pubdiff.json'), JSON.stringify({ changed, remove }, null, 1));
console.log('改了', changed.length, changed.map((f) => f.as).join(' '), '\n线上多余', remove.length, remove.join(' '));
