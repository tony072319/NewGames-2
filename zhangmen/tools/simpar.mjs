// 并行跑模拟：把几个种子 × 几种玩家分到所有 CPU 核上同时跑，最后汇总。
// 用法：node tools/simpar.mjs [每组任数=300] [种子=1-8] [玩家=常人,全知,乱点]
//   例：node tools/simpar.mjs 300 1-4 常人,全知
//   环境变量照常传给 simulate.mjs（REP=1 时会把各组的 #REP 表原样打印出来）。
//   YEARLY_DIR=目录：每组的逐年数值写到 目录/玩家-种子.json，给 tools/yearchart.mjs 画图。
//   JOBS=2：最多同时开几个（默认按 CPU 核数；别人也在跑模拟时调小）。
//   玩家可写内置玩法：大善人、精明算计、铁腕、避世清修、甩手掌柜、新手照字面（见 simulate.mjs）。
//   表里“40年还在”= 开山 40 年时门派没散的比例；“死法”按每任掌门怎么下台（s.over）计，新加的结局类型自动出现。
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const N = process.argv[2] || '300';
const seedArg = process.argv[3] || '1-8';
const players = (process.argv[4] || '常人,全知,乱点').split(',');
const seeds = seedArg.split(',').flatMap((x) => {
  const [a, b] = x.split('-').map(Number);
  return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
});
const jobs = players.flatMap((p) => seeds.map((s) => ({ p, s })));
const cores = Math.max(1, Number(process.env.JOBS) || os.cpus().length);

function run({ p, s }) {
  return new Promise((res) => {
    const ch = spawn(process.execPath, ['simulate.mjs', N], { cwd: dir, env: { ...process.env, SEED: String(s), ONLY: p, ...(process.env.YEARLY_DIR ? { YEARLY: path.join(process.env.YEARLY_DIR, `${p}-${s}.json`) } : {}) } });
    let out = '', err = '';
    ch.stdout.on('data', (d) => (out += d));
    ch.stderr.on('data', (d) => (err = (err + d).slice(-4000)));
    ch.on('close', () => res({ p, s, out, err }));
  });
}

const t0 = Date.now();
const results = [];
let next = 0;
await Promise.all(Array.from({ length: Math.min(cores, jobs.length) }, async () => {
  while (next < jobs.length) {
    const j = jobs[next++];
    results.push(await run(j));
    process.stderr.write(`\r已跑完 ${results.length}/${jobs.length}`);
  }
}));
process.stderr.write('\n');

const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
console.log(`共 ${jobs.length} 组，${cores} 核并行，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
console.log('玩家\t任数\t飞升\t飞升率\t首代飞升\t散门中位代\t四代内散\t两代内散\t40年还在\t死法（每任怎么下台）\t各种子飞升率');
for (const p of players) {
  let reigns = 0, ups = 0, up1 = 0, lines = 0, alive40 = 0; const fall = []; const per = []; const dz = {}, dt = {};
  for (const r of results.filter((x) => x.p === p).sort((a, b) => a.s - b.s)) {
    const line = r.out.split('\n').find((l) => l.startsWith('#SUM'));
    if (!line) { per.push(`${r.s}:出错`); continue; }
    const j = JSON.parse(line.slice(5));
    reigns += j.reigns; ups += j.ups; up1 += j.upGen1; fall.push(...j.fallGen);
    lines += j.lines || 0; alive40 += (j.lines || 0) - (j.fellAt || []).filter((y) => y < 40).length;
    for (const [k, v] of Object.entries(j.deaths || {})) { dz[k] = (dz[k] || 0) + v; dt[k] = (j.deathT || {})[k] || k; }
    per.push(`${r.s}:${pct(j.ups, j.reigns)}`);
  }
  const m = med(fall);
  console.log([p, reigns, ups, pct(ups, reigns), up1, m > 10 ? '十代后仍在' : `第${m}代`,
    pct(fall.filter((g) => g <= 4).length, fall.length), pct(fall.filter((g) => g <= 2).length, fall.length),
    pct(alive40, lines), Object.entries(dz).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${dt[k]}${Math.round((100 * v) / reigns)}%`).join(' ') || '-', per.join(' ')].join('\t'));
}
// 出错的组：报一行错误原因（同样的错只报一次）
{ const errs = {};
  for (const r of results) if (!r.out.includes('#SUM')) { const e = r.err.split('\n'); const i = e.findIndex((l) => /Error/.test(l)); const at = e.find((l) => /^file:.*:\d+$/.test(l)); const why = (i >= 0 ? e[i].trim() : '没有输出') + (at ? `（${at.replace(/^.*\//, '')}）` : ''); (errs[why] ||= []).push(`${r.p}${r.s}`); }
  for (const [why, who] of Object.entries(errs)) console.log(`出错 ${who.length} 组（${who.slice(0, 4).join(' ')}${who.length > 4 ? '…' : ''}）：${why}`); }
if (process.env.REP) for (const r of results) {
  const rep = r.out.split('\n').filter((l) => l.startsWith('#REP'));
  if (rep.length) console.log(`\n== ${r.p} 种子${r.s} ==\n` + rep.join('\n'));
}
