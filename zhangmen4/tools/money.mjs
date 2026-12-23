// 钱从哪来、花在哪：node tools/money.mjs [局数] [plain|good]，按席次分段，每年平均多少份（一份十灵石）
import { play } from './sim.mjs';
const N = +process.argv[2] || 20, how = process.argv[3] || 'plain';
const acc = {}; let yrs = {};
for (let i = 0; i < N; i++) {
  const r = play(5000 + i, how, 6, null, (k, v, seat) => { const b = seat >= 10 ? '10-12席' : seat >= 7 ? '7-9席' : seat >= 4 ? '4-6席' : '1-3席'; if (k === 'year') { yrs[b] = (yrs[b] || 0) + 1; return; } (acc[b] ||= {})[k] = (acc[b][k] || 0) + v; });
}
for (const b of Object.keys(acc).sort().reverse()) console.log(b, `${yrs[b]}年`, Object.entries(acc[b]).map(([k, v]) => `${k} ${(v / yrs[b]).toFixed(1)}`).join('  '));
