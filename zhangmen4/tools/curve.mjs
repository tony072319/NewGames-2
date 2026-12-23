// 四样家底一年年怎么走：node tools/curve.mjs [局数] [rand|plain|good]
import { play } from './sim.mjs';
const N = +process.argv[2] || 30, how = process.argv[3] || 'plain';
const Y = {};
for (let i = 0; i < N; i++) { const L = []; play(9000 + i, how, 8, L); let y = 0; for (const t of L) { const m = t.match(/年末 (\{.*?\}) x(\d+) r(\d) 席(\d+) 战(\{.*?\})/); if (!m) continue; y++; const v = JSON.parse(m[1]), w = JSON.parse(m[5]); (Y[y] ||= []).push({ ...v, r: +m[3], seat: +m[4], mine: w.mine, foe: w.foe, odds: w.odds }); } }
const q = (a, p) => a.slice().sort((x, z) => x - z)[Math.floor((a.length - 1) * p)];
for (const y of [1, 2, 3, 4, 5, 7, 9, 12, 15, 18, 21, 25, 30, 36, 42, 50, 60]) { const a = Y[y]; if (!a) break; const f = (k) => `${k}:${[0.1, 0.5, 0.9].map((p) => Math.round(q(a.map((z) => z[k]), p))).join('/')}`; console.log(`${y}年 ${a.length}局`, ['l', 'p', 'm', 'd', 'r', 'seat', 'mine', 'foe'].map(f).join('  '), `把握${q(a.map((z) => z.odds), 0.5).toFixed(2)}`); }
