// 数值平衡体检：每句批语是不是“有得有失”，各性子的四项平均，带险的批语几成把握。
// 用法：node tools/balcheck.mjs            汇总
//       node tools/balcheck.mjs --list     再列出全部“全赚”的批语（来源、id、哪句、批语、数值）
//       node tools/balcheck.mjs --list 要事 / 庶务   只列一类
// 说明：
//   全赚 = 灵石、弟子、名声、道心、修为里只加不扣；全亏 = 只扣不加；有得有失 = 有加有扣；无数值 = 都不动。
//   只看“办成了”那一支的数值（要事里带险的另算把握）。仁厚的全赚批语引擎里有“好心的后账”（几年后扣二十灵石加库存百分之五），这里不算。
//   把握按引擎的 odds() 在一个中等局面下算：灵石500、弟子35、名声50、道心50、修为50、第二境。渡劫卡不算在内。
import { CARDS as RAW } from '../cards.js';
import { AFTER, EXTRA } from '../content.js';
import { withAfter, optKeys, optOf, odds, DAO_NAME } from '../engine.js';
import { CHORES } from '../chores.js';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const LIST = args.includes('--list');
const ONLY_KIND = args.find((a) => a === '要事' || a === '庶务');

// 庶务是哪个文件写的：逐个读 chores-*.js、alt/*.js，按 id 对上；对不上的算 chores.js
const choreSrc = {};
for (const f of [...readdirSync(ROOT).filter((f) => /^chores-.+\.js$/.test(f)), ...readdirSync(path.join(ROOT, 'alt')).filter((f) => f.endsWith('.js')).map((f) => 'alt/' + f)]) {
  try {
    const m = await import(pathToFileURL(path.join(ROOT, f)).href);
    for (const v of Object.values(m)) if (Array.isArray(v)) for (const t of v) if (t && t.id && t.opts && !choreSrc[t.id]) choreSrc[t.id] = f;
  } catch { /* 读不了的文件跳过 */ }
}

const KEYS = ['l', 'p', 'm', 'd'];
const NAME = { l: '灵石', p: '弟子', m: '名声', d: '道心' };
const gainLoss = (fx = {}) => {
  const v = { ...fx };
  if (v.r !== undefined) v.p = (v.p || 0) + v.r; // 旧写法的人心，粗算成弟子
  const ks = [...KEYS, 'x'].filter((k) => v[k]);
  return { pos: ks.some((k) => v[k] > 0), neg: ks.some((k) => v[k] < 0), none: !ks.length, v };
};
const kindOf = (fx) => { const g = gainLoss(fx); return g.none ? 'none' : g.pos && !g.neg ? 'win' : g.neg && !g.pos ? 'loss' : 'mix'; };

// 中等局面
const MID = { v: { l: 50, p: 35, m: 50, d: 50 }, x: 50, realm: 1, relics: [], age: 60, turn: 10 };
const cheng = (p) => (p >= 0.95 ? '九成五以上' : `${'零一两三四五六七八九十'[Math.round(p * 10)]}成`);
const TIERS = ['三成', '四成', '五成', '六成', '七成', '八成', '九成', '九成五以上'];

const rows = []; // { kind, src, id, key, label, fx, dao, fail, odds }
const cards = withAfter([...RAW, ...EXTRA], AFTER);
let trialN = 0;
for (const c of cards) {
  if (c.trial !== undefined) { trialN++; continue; }
  for (const k of optKeys(c)) {
    const o = optOf(c, k);
    if (!o) continue;
    const risky = !!(o.fail && (o.fail.fx || o.fail.after || o.fail.end));
    rows.push({ kind: '要事', src: c.src || 'cards.js', id: c.id, key: k, label: o.label || '', fx: o.fx || {}, dao: o.dao, fail: risky ? o.fail : null, odds: risky ? odds(MID, o) : 1, end: o.end });
  }
}
for (const t of CHORES) (t.opts || []).forEach((o, i) => rows.push({ kind: '庶务', src: choreSrc[t.id] || 'chores.js', id: t.id, key: i, label: o.label || '', fx: o.fx || {}, dao: o.dao, fail: o.fail || null, odds: o.fail ? odds(MID, o) : 1 }));

const pc = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-');
for (const kind of ['要事', '庶务']) {
  const R = rows.filter((r) => r.kind === kind);
  const by = (t) => R.filter((r) => kindOf(r.fx) === t);
  const win = by('win'), safeWin = win.filter((r) => !r.fail || r.odds >= 0.9);
  const risky = R.filter((r) => r.fail);
  console.log(`\n【${kind}】${R.length} 句${kind === '要事' ? `（渡劫卡 ${trialN} 张不算）` : ''}`);
  console.log(`  全赚 ${win.length}（${pc(win.length, R.length)}），其中不带险或九成以上把握的 ${safeWin.length}；全亏 ${by('loss').length}（${pc(by('loss').length, R.length)}）；有得有失 ${by('mix').length}（${pc(by('mix').length, R.length)}）；无数值 ${by('none').length}`);
  console.log(`  带险 ${risky.length}（${pc(risky.length, R.length)}）` + (risky.length ? `，办砸了反而不亏的 ${risky.filter((r) => !gainLoss(r.fail.fx).neg && !r.fail.end).length}` : ''));
  // 各性子四项平均（办成那一支）
  console.log('  性子\t句数\t灵石\t弟子\t名声\t道心\t修为\t全赚\t全亏\t带险');
  const daos = [...new Set(R.map((r) => r.dao || '无'))].sort((a, b) => (DAO_NAME[b] ? 1 : 0) - (DAO_NAME[a] ? 1 : 0));
  for (const d of daos) {
    const D = R.filter((r) => (r.dao || '无') === d);
    const avg = (k) => (D.reduce((s, r) => s + (gainLoss(r.fx).v[k] || 0), 0) / D.length).toFixed(2);
    console.log(`  ${DAO_NAME[d] || d}\t${D.length}\t${avg('l')}\t${avg('p')}\t${avg('m')}\t${avg('d')}\t${avg('x')}\t${pc(D.filter((r) => kindOf(r.fx) === 'win').length, D.length)}\t${pc(D.filter((r) => kindOf(r.fx) === 'loss').length, D.length)}\t${pc(D.filter((r) => r.fail).length, D.length)}`);
  }
  // 把握分档
  if (risky.length) {
    const cnt = {};
    for (const r of risky) { const t = r.odds < 0.35 ? '三成' : cheng(r.odds); cnt[t] = (cnt[t] || 0) + 1; }
    console.log(`  带险的把握（中等局面）：${TIERS.filter((t) => cnt[t]).map((t) => `${t} ${cnt[t]}`).join('  ')}；八成及以上占 ${pc(risky.filter((r) => r.odds >= 0.75).length, risky.length)}`);
    const seen = {};
    for (const r of risky) { const b = r.fail.odds ?? '默认'; seen[b] = (seen[b] || 0) + 1; }
    console.log(`  卡上写的把握：${Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k === '默认' ? '没写(按0.88)' : k} ${v}`).join('  ')}`);
  } else console.log('  带险的：没有');
}

if (LIST) {
  const fxTxt = (fx) => Object.entries(fx).filter(([, v]) => v).map(([k, v]) => `${NAME[k] || (k === 'x' ? '修为' : k)}${v > 0 ? '+' : ''}${v}`).join(' ');
  const L = rows.filter((r) => kindOf(r.fx) === 'win' && (!ONLY_KIND || r.kind === ONLY_KIND));
  console.log(`\n全赚清单 ${L.length} 句（类\t来源\tid\t句\t批语\t数值\t性子\t把握）`);
  for (const r of L) console.log([r.kind, r.src, r.id, r.key, r.label, fxTxt(r.fx), DAO_NAME[r.dao] || r.dao || '-', r.fail ? cheng(r.odds) : '必成'].join('\t'));
}
