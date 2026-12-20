// 四种性子对比：一条命令跑 大善人、精明算计、铁腕、避世清修 和 常人（对照），打印谁稳、谁散、怎么散、四项走势。
// 用法：node tools/temperament.mjs [每组任数=300] [种子=1-4] [玩家=大善人,精明算计,铁腕,避世清修,常人]
//   默认同时开 3 个（JOBS=2 可再少开；机器 4 核，别人也在跑）。300 任 × 4 种子 × 5 种玩家大约要十几分钟，先试可用 60 1-2。
//   KEEP=目录：逐年数据留在这个目录（玩家-种子.json），可再拿 tools/yearsum.mjs、tools/yearchart.mjs 看；不写就用完即删。
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const N = process.argv[2] || '300';
const seeds = process.argv[3] || '1-4';
const players = (process.argv[4] || '大善人,精明算计,铁腕,避世清修,常人').split(',');
const ydir = process.env.KEEP ? (mkdirSync(process.env.KEEP, { recursive: true }), process.env.KEEP) : mkdtempSync(path.join(os.tmpdir(), 'zm-temper-'));

const out = await new Promise((res) => {
  const ch = spawn(process.execPath, ['tools/simpar.mjs', N, seeds, players.join(',')], { cwd: dir, env: { ...process.env, JOBS: process.env.JOBS || '3', YEARLY_DIR: ydir } });
  let o = '';
  ch.stdout.on('data', (d) => (o += d));
  ch.stderr.on('data', (d) => process.stderr.write(d));
  ch.on('close', () => res(o));
});

// simpar 的汇总表
const lines = out.trim().split('\n');
const head = lines.findIndex((l) => l.startsWith('玩家\t'));
const cols = head >= 0 ? lines[head].split('\t') : [];
const table = {};
for (const l of lines.slice(head + 1)) { const c = l.split('\t'); if (players.includes(c[0])) table[c[0]] = Object.fromEntries(cols.map((k, i) => [k, c[i]])); }

// 逐年数据
const all = {};
for (const f of readdirSync(ydir).filter((f) => f.endsWith('.json'))) {
  try { for (const [k, ls] of Object.entries(JSON.parse(readFileSync(path.join(ydir, f), 'utf8')))) (all[k] ||= []).push(...ls); } catch { /* 坏文件跳过 */ }
}
if (!process.env.KEEP) rmSync(ydir, { recursive: true, force: true });

const med = (a) => { if (a.length < 3) return '—'; const b = a.slice().sort((x, y) => x - y); return Math.round(b[b.length >> 1]); };
// [年, 灵石, 弟子, 名声, 道心, 代, 境界]；灵石按显示值（×10）
const four = (rows) => [1, 2, 3, 4].map((i) => med(rows.map((r) => r[i] * (i === 1 ? 10 : 1)))).join('/');
// 第 y 年的样子：那年还没散的门派，取 y 年以前最后一条记录（闭关的年份没有记录）
const at = (ls, y) => four(ls.filter((L) => !L.fallen || L.end >= y).map((L) => L.ser.filter((r) => r[0] <= y).pop()).filter(Boolean));

console.log(lines[0] || '');
console.log('\n四种性子对比（四项 = 灵石/弟子/名声/道心 的中位数，只算那年还在的门派）');
console.log('玩家\t40年还在\t散门中位代\t飞升率\t第10年\t第20年\t第40年\t散前一年\t死法');
for (const p of players) {
  const t = table[p] || {};
  const ls = all[p] || [];
  const fallen = ls.filter((L) => L.fallen && L.ser.length);
  console.log([p, t['40年还在'] || '-', t['散门中位代'] || '-', t['飞升率'] || '-', at(ls, 10), at(ls, 20), at(ls, 40),
    fallen.length >= 3 ? four(fallen.map((L) => L.ser[L.ser.length - 1])) : '—', t['死法（每任怎么下台）'] || '-'].join('\t'));
}
if (head < 0) { console.log('\nsimpar 没给出汇总表，原样输出：\n' + out); process.exit(1); }
