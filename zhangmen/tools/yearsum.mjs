// 逐年数据的文字摘要（给测试员看，不用画图）：node tools/yearsum.mjs 数据1.json 数据2.json ...
// 数据由 simulate.mjs 的 YEARLY=文件 写出。每种玩家打印：门派数、还在的比例、几个年份的中位数（灵石按显示值）
import { readFileSync } from 'node:fs';
const all = {};
for (const f of process.argv.slice(2)) for (const [k, ls] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) (all[k] ||= []).push(...ls);
const med = (a) => { if (a.length < 3) return '—'; const b = a.slice().sort((x, y) => x - y); return Math.round(b[b.length >> 1]); };
const YS = [0, 5, 10, 20, 30, 40, 60, 80, 100, 120];
for (const [name, ls] of Object.entries(all)) {
  const alive = (y) => Math.round((100 * ls.filter((L) => !L.fallen || L.end >= y).length) / ls.length);
  console.log(`\n【${name}】${ls.length} 座门派；有人飞升的门派 ${Math.round((100 * ls.filter((L) => L.ups > 0).length) / ls.length)}%；还没散：20年 ${alive(20)}%  40年 ${alive(40)}%  80年 ${alive(80)}%  120年 ${alive(120)}%`);
  console.log('年份\t' + YS.join('\t'));
  for (const [i, nm, mul] of [[1, '灵石', 10], [2, '弟子', 1], [3, '名声', 1], [4, '道心', 1]]) {
    console.log(nm + '\t' + YS.map((y) => med(ls.flatMap((L) => L.ser.filter((r) => r[0] === y).map((r) => r[i] * mul)))).join('\t'));
  }
  // 第一代在位年数、每代交接时的弟子
  const reign1 = ls.map((L) => L.ser.filter((r) => r[5] === 0).length);
  console.log(`第一代在位年数中位 ${med(reign1)}；` + [0, 1, 2, 3].map((g) => { const a = ls.map((L) => L.ser.filter((r) => r[5] === g)).filter((x) => x.length); return `第${g + 1}代 ${a.length} 任，开头弟子中位 ${med(a.map((x) => x[0][2]))}、结尾 ${med(a.map((x) => x[x.length - 1][2]))}`; }).join('；'));
}
