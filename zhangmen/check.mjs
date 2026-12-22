// 内容检查：写作助手写完自己跑。
// 用法：node zhangmen/check.mjs zhangmen/more/xxx.json   （新卡文件）
//       node zhangmen/check.mjs zhangmen/after/xxx.json  （给旧卡补东西的文件）
// 不带参数：检查全部内容。有 ERROR 就要改到 0。
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CARDS, ENDINGS, HEIRS } from './cards.js';
import { CARRY, withAfter } from './engine.js';
import { CHORES, ALT_MISS } from './chores.js';
import { QUESTS, PILLARS } from './quests.js';

const dir = fileURLToPath(new URL('.', import.meta.url));
const KINDS = ['fight', 'talk', 'money', 'people', 'mind'];
const NAMES = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song' };
const HEIR_IDS = [...Object.keys(HEIRS), 'outer', 'you'];
// chose：选过哪句（{卡id: ['left','m0']}）；life：寿元剩不到几年
const REQ_KEYS = ['has', 'not', 'year', 'realm', 'v', 'gens', 'fresh', 'prev', 'heir', 'notHeir', 'act', 'npc', 'dao', 'dis', 'relic', 'stew', 'stewXp', 'stewPow', 'feng', 'bld', 'ago', 'chose', 'life', 'gensMax', 'before'];
// cool：冷却年数；again：前任出过、再出时换的正文 {text, hook, brief, heart}
// re：这一脉出过、再出时（没换成 again 的）换的说法 {text, hook, brief, heart}（2026-12-19）
const CARD_KEYS = ['id', 'who', 'text', 'req', 'once', 'perReign', 'urgent', 'newyear', 'first', 'weight', 'also', 'left', 'right', 'npc', 'trial', 'realms', 'src', 'act', 'hook', 'brief', 'heart', 'cause', 'skip', 'echo', 'world', 'step', 'more', 'cool', 'again', 're', 'pages', 'letter', 'part', 'arcEnd'];
// pages：选之前的后几页；letter：书信 { from, to? }；part：连场里被接的卡，只能由 next 接出来
// like：第三四句剧情上算哪一句；mark/of：人情账（要事里也认，但引擎只在庶务里记账）
const OPT_KEYS = ['label', 'fx', 'after', 'fail', 'kind', 'set', 'unset', 'aff', 'end', 'safe', 'dao', 'go', 'tx', 'pill', 'steady', 'trial', 'seed', 'fate', 'dx', 'retreat', 'stewOut', 'stewXp', 'stewPow', 'up', 'like', 'next', 'later', 'zhuan',
  // 弟子主线和大目标（2026-12-22，见 design/writer-heart.md）：wish 心愿近一步/远一步；arcEnd 结局名；legacy 余泽；prep 大目标的准备点；win 这一场算过；bold 险招
  'wish', 'arcEnd', 'legacy', 'prep', 'win', 'bold'];
// next：看完后果接着出哪张（part 卡）；later：几年后的回响 { years: [a, b], text, req? }；zhuan：进列传的一句
// after 里 _card 能改的
const CARD_PATCH = ['brief', 'heart', 'hook', 'text', 'req', 'once', 'cause', 'perReign', 'cool', 'again', 're', 'also', 'weight', 'urgent', 'echo', 'who', 'pages', 'letter', 'part'];
const MARKS = ['恩', '怨', '诺'];
// 地方类的 who：记人情账必须写 of
const PLACE = /^(山门|外门|内门|伙房|灶房|厨房|账房|库房|知客|门房|后山|灵田|丹房|藏经阁|执事|戒律堂|议事堂|演武场|祖师堂|柴房|山下|镇上|县里|门里|弟子)/;
const ROUND_OF = Object.fromEntries(Object.values(QUESTS).flatMap((q) => q.rounds)); // 大目标三场的帖子 → 看哪一样
const QUEST_CARD = new Set(Object.values(QUESTS).flatMap((q) => [q.start, ...q.prep, ...q.rounds.map((r) => r[0]), ...Object.values(q.ends)])); // 大目标的帖子：aff、dx、fate 里可以写 d1（最强的弟子）
const ENGINE_FLAGS = [...Object.keys(QUESTS).flatMap((k) => ['win', 'mid', 'lose'].map((r) => `c_q_${k}_${r}`)), // 大目标的结果：引擎设
  ...['shen', 'heng', 'lu', 'man', 'xie', 'song'].flatMap((id) => ['passed_' + id, 'c_' + id + '_dead']), ...['w_book', 'w_loan', 'w_p', 'w_m', 'w_pupil', 'w_l']]; // 遗命 id：引擎在领了遗命的那一代设
const ACT_KEYS = ['close', 'teach', 'down', 'manage', 'pill', 'trial'];
const DAOS = ['ren', 'ying', 'jing', 'yin'];
const len = (t) => [...(t || '')].length;
const files = (sub) => readdirSync(dir + sub).filter((f) => f.endsWith('.json')).map((f) => dir + sub + '/' + f);

let errors = 0;
let warns = 0;
const err = (where, msg) => { errors++; console.log(`ERROR ${where}: ${msg}`); };
const warn = (where, msg) => { warns++; console.log(`warn  ${where}: ${msg}`); };

// 全部内容
const extra = [];
for (const f of files('more')) {
  try { for (const c of JSON.parse(readFileSync(f, 'utf8'))) extra.push({ ...c, src: f.split('/').pop() }); } catch (e) { err(f, 'JSON 解析失败：' + e.message); }
}
const afterFiles = {};
for (const f of files('after')) {
  try { afterFiles[f] = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(f, 'JSON 解析失败：' + e.message); }
}
const all = [...CARDS, ...extra];
const byId = {};
for (const c of all) {
  if (byId[c.id]) err(c.id, `id 重复（${byId[c.id].src || 'cards.js'} 和 ${c.src || 'cards.js'}）`);
  byId[c.id] = c;
}
// 合并后的卡（after 按文件名顺序合并，和 build-after 一样）：查 m0/m1 补丁、like、_card 改过的条件
const afterMerged = {};
for (const f of Object.keys(afterFiles).sort()) for (const [id, sides] of Object.entries(afterFiles[f])) {
  const A = (afterMerged[id] ||= {});
  for (const [side, add] of Object.entries(sides)) { const cur = (A[side] ||= {}); for (const [k, v] of Object.entries(add)) cur[k] = k === 'fail' && cur.fail ? { ...cur.fail, ...v } : v; }
}
const merged = Object.fromEntries(withAfter(all, afterMerged).map((c) => [c.id, c]));
// 哪些记号有人写
const written = new Set([...CARRY, 'rose1', 'rose2', 'rose3', 'jie_hurt', ...ENGINE_FLAGS]); // 引擎自己写的记号
const seeded = new Set();
const addSet = (o) => { for (const f of [].concat(o?.set || [], o?.unset || [])) written.add(f); if (o?.seed) seeded.add(o.seed); };
for (const c of all) { addSet(c.left); addSet(c.right); for (const o of c.more || []) addSet(o); }
for (const data of Object.values(afterFiles)) for (const sides of Object.values(data)) for (const o of Object.values(sides)) addSet(o);
// 庶务的批语也能 set / seed
for (const t of CHORES) for (const o of [...(t.opts || []), ...(t.esc?.opts || [])]) addSet(o);

const txt = (x) => [].concat(x ?? []).filter((y) => typeof y === 'string').join('');
// ---------- 剧情丰富这一轮：pages、after 数组、next/part、later、zhuan、letter ----------
function checkPages(w, p) {
  if (!Array.isArray(p) || !p.length) return err(w, 'pages 写成字符串数组：["第二页", "第三页"]');
  p.forEach((t, i) => { if (typeof t !== 'string' || !t.trim()) err(w, `pages 第${i + 2}页是空的`); else if (len(t) > 260) warn(w, `pages 第${i + 2}页 ${len(t)} 字，手机上一屏放不下`); });
}
function checkAfterPages(w, a) {
  if (!a.length) return err(w, 'after 数组是空的');
  a.forEach((t, i) => { if (typeof t !== 'string' || !t.trim()) err(w, `after 第${i + 1}页是空的`); else if (len(t) > 260) warn(w, `after 第${i + 1}页 ${len(t)} 字，手机上一屏放不下`); });
}
function checkLetter(w, L) {
  if (!L || typeof L !== 'object' || Array.isArray(L)) return err(w, 'letter 写成 { from: "落款", to: "抬头" }');
  if (typeof L.from !== 'string' || !L.from.trim()) err(w, 'letter.from（落款）必填');
  if (L.to !== undefined && (typeof L.to !== 'string' || !L.to.trim())) err(w, 'letter.to 写抬头（不要就别写）');
}
const nextRefs = []; // [where, 卡id]
function checkRich(where, o) {
  for (const [k, x] of [['', o], ['fail.', o.fail || {}]]) {
    if (x.next !== undefined && !(k === 'fail.' && x.next === null)) { // fail 里写 next: null = 办砸了就不接
      const ids = [].concat(x.next);
      if (!ids.length || ids.some((id) => typeof id !== 'string' || !id)) err(where, `${k}next 写卡 id（字符串）`);
      else for (const id of ids) nextRefs.push([where, id]);
    }
    if (x.later !== undefined) {
      const L = x.later;
      if (!L || typeof L !== 'object') { err(where, `${k}later 写成 { years: [3, 6], text: "…" }`); continue; }
      const y = L.years;
      if (!Array.isArray(y) || y.length !== 2 || !y.every((n) => Number.isInteger(n) && n >= 1 && n <= 200) || y[0] > y[1]) err(where, `${k}later.years 写成 [最少几年, 最多几年]，整数，1 起，前面不大于后面`);
      if (typeof L.text !== 'string' || !L.text.trim()) err(where, `${k}later.text 必填`);
      else if (len(L.text) > 260) warn(where, `${k}later.text ${len(L.text)} 字，偏长`);
      for (const q of Object.keys(L.req || {})) if (!REQ_KEYS.includes(q)) err(where, `${k}later.req 里不认识的条件 ${q}`);
      for (const f of [...(L.req?.has || []), ...(L.req?.not || [])]) if (!written.has(f)) err(where, `${k}later.req 读了记号 ${f}，但没有任何批语 set 它`);
      for (const q of Object.keys(L)) if (!['years', 'text', 'req'].includes(q)) warn(where, `${k}later 里不认识的字段 ${q}`);
    }
    if (x.zhuan !== undefined && (typeof x.zhuan !== 'string' || !x.zhuan.trim())) err(where, `${k}zhuan 写一句话`);
    else if (x.zhuan && /\{(?!name\}|age\}|years\}|prev\}|prevEnd\}|p\}|m\}|realm\})[^}]*\}/.test(x.zhuan)) warn(where, `${k}zhuan 里有不认识的占位符（能用 {name}{age}{years}{prev}{prevEnd}{p}{m}{realm}）`);
  }
}
function checkFx(where, fx, up = false) {
  for (const [k, v] of Object.entries(fx || {})) {
    if (!['l', 'p', 'm', 'd', 'x', 'r'].includes(k)) err(where, `fx 键只能是 l p m d x，不能是 ${k}`);
    else if (typeof v !== 'number' || Math.abs(v) > (up && k === "l" ? 200 : 25)) err(where, `fx.${k} = ${v}，绝对值不能超过 25`);
  }
}
function checkNames(where, card, text) {
  for (const [n, id] of Object.entries(NAMES)) {
    if (!text.includes(n)) continue;
    const ok = card.who.startsWith(n) || (card.also || []).includes(id) || (card.req?.heir && !card.req.heir.includes(id) && card.req.heir.every((h) => h !== 'outer'));
    if (!ok) err(where, `提到了“${n}”，但他可能是现任掌门或已故。只在他本人说话的卡里提，或者给卡加 "also": ["${id}"]`);
  }
}
// 弟子主线、大目标的字段
function checkHeart(where, card, o) {
  for (const x of [o, o.fail || {}]) if (x.wish !== undefined && ![1, -1].includes(x.wish)) err(where, 'wish 只能是 1 或 -1（不动就别写）');
  if (o.arcEnd !== undefined && (typeof o.arcEnd !== 'string' || !o.arcEnd.trim() || len(o.arcEnd) > 10)) err(where, 'arcEnd 写结局名，最多 10 字');
  const L = o.legacy;
  if (L !== undefined) {
    if (!L || typeof L !== 'object') err(where, 'legacy 写成 { name, k, v, years, line }');
    else {
      if (!['l', 'p', 'm', 'd'].includes(L.k)) err(where, 'legacy.k 只能是 l p m d');
      if (!(Number.isInteger(L.v) && L.v >= 1 && L.v <= (L.k === 'l' ? 3 : 1))) err(where, 'legacy.v 每年的好处：灵石 1–3，其余 1');
      if (!(Number.isInteger(L.years) && L.years >= 5 && L.years <= 30)) err(where, 'legacy.years 5 到 30 年');
      if (!L.name || len(L.name) > 8) err(where, 'legacy.name 写名字，最多 8 字');
      if (!L.line || len(L.line) < 8 || len(L.line) > 50) err(where, 'legacy.line 写一句（8–50 字），说后人每年得什么好处');
    }
  }
  if (o.prep !== undefined) {
    const q = Object.values(QUESTS).find((x) => x.start === card.id || x.prep.includes(card.id));
    if (!q) err(where, 'prep 只能写在大目标的开头帖和准备帖上');
    else for (const [k, v] of Object.entries(o.prep)) {
      if (!q.rounds.some((r) => r[1] === k)) err(where, `prep.${k}：这件大事不看${PILLARS[k]?.name || k}（只看 ${q.rounds.map((r) => r[1]).join(' ')}）`);
      if (![-2, -1, 1, 2, 3].includes(v)) err(where, 'prep 的点数写 -2、-1、1、2、3');
    }
  }
  if ((o.win !== undefined || o.bold !== undefined) && !ROUND_OF[card.id]) err(where, 'win、bold 只能写在大目标的三场帖子上');
  if (o.win !== undefined && o.win !== true) err(where, 'win 只写 true');
  if (o.bold !== undefined && (o.bold !== true || !o.win || !o.fail)) err(where, 'bold（险招）要配 win: true 和 fail');
  if (ROUND_OF[card.id] && o.win && o.fail && o.fail.odds !== undefined) err(where, '大目标三场的把握由引擎按家底算，不写 fail.odds');
}
function checkOpt(where, card, o, isNew) {
  if (!o) return err(where, '缺批语');
  for (const k of Object.keys(o)) if (!OPT_KEYS.includes(k)) warn(where, `不认识的字段 ${k}（引擎不管它）`);
  if (o.dao !== undefined && !DAOS.includes(o.dao)) err(where, `dao 只能是 ${DAOS.join(' ')}`);
  if (isNew) {
    if (!o.label) err(where, '缺 label');
    else if (len(o.label) > 14) err(where, `批语太长（${len(o.label)} 字，最多 14）`);
    if (o.end && !ENDINGS[o.end]) err(where, `没有这个结局 ${o.end}`);
    if (card.act && !o.after && !o.trial) err(where, '缺 after');
    if ((card.act || card.hook) && !o.dao) err(where, '缺 dao');
    if (!o.end && card.trial === undefined && !card.act) {
      if (!o.after) err(where, '缺 after');
      if (!o.kind) err(where, '缺 kind');
      if (!o.fail && !o.set && !o.unset && !o.fate && !o.arcEnd && !o.prep && !ROUND_OF[card.id]) err(where, '缺 fail（没有 set/unset/end/fate/arcEnd/prep 的批语都要有失败分支）');
    }
    if (card.trial !== undefined && card.src) {
      if (!o.after) err(where, '劫卡也要写 after');
      if (o.safe && (!o.fail || !o.kind)) err(where, '劫卡里 safe 的批语要有 kind 和 fail（败了就算没过这一关）');
      if (!o.safe && o.fail) err(where, '劫卡里不 safe 的批语不写 fail');
    }
    checkFx(where, o.fx);
  }
  if (Array.isArray(o.after)) checkAfterPages(where + '.after', o.after);
  else if (o.after !== undefined && !o.end && (len(o.after) < 40 || len(o.after) > 110)) err(where, `after ${len(o.after)} 字，要 40 到 110 字`);
  if (o.fail?.end && !ENDINGS[o.fail.end]) err(where, `没有这个结局 ${o.fail.end}`);
  if (o.kind && !KINDS.includes(o.kind)) err(where, `kind 只能是 ${KINDS.join(' ')}`);
  if (o.fail) {
    if (!o.fail.after && !(card.left?.fail?.after || card.right?.fail?.after)) { /* 旧卡补 kind 时不查 */ }
    if (Array.isArray(o.fail.after)) checkAfterPages(where + '.fail.after', o.fail.after);
    else if (o.fail.after !== undefined && (len(o.fail.after) < 40 || len(o.fail.after) > 110)) err(where, `fail.after ${len(o.fail.after)} 字，要 40 到 110 字`);
    if (o.fail.odds !== undefined && !(o.fail.odds >= 0.5 && o.fail.odds <= 0.8)) err(where, 'fail.odds 要在 0.5 到 0.8 之间（不写就是普通批语，默认 0.88）');
    checkFx(where + '.fail', o.fail.fx);
  }
  for (const [h] of Object.entries(o.aff || {})) if (!HEIRS[h] && !(h === 'd1' && QUEST_CARD.has(card.id))) err(where, `aff 里没有这个弟子 ${h}`);
  if (o.like !== undefined && !['left', 'right'].includes(o.like)) err(where, 'like 只能是 left 或 right');
  checkHeart(where, card, o);
  checkRich(where, o);
  checkNames(where, card, txt(o.after) + txt(o.fail?.after) + (o.label || '') + txt(o.later?.text) + txt(o.zhuan));
}
function checkCard(c, isNew) {
  const w = c.id;
  for (const k of Object.keys(c)) if (!CARD_KEYS.includes(k)) warn(w, `不认识的字段 ${k}（引擎不管它）`);
  if (c.act !== undefined) {
    if (!ACT_KEYS.includes(c.act)) err(w, `act 只能是 ${ACT_KEYS.join(' ')}`);
    const gos = ['left', 'right'].filter((k) => c[k]?.go || c[k]?.trial).length;
    if (gos !== 1) err(w, '日常帖要恰好一句批语带 go（问渡劫帖带 trial）');
    if (c.act === 'teach' && c.npc && !c[c.left?.go ? 'left' : 'right']?.tx) warn(w, '讲道帖的 go 批语没有 tx');
  }
  if (c.req?.act && !c.cause) err(w, '有 req.act 就要写 cause');
  if (c.req?.act && c.req.act.some((a) => !ACT_KEYS.includes(a))) err(w, 'req.act 写错了');
  if (isNew) {
    if (!c.who) err(w, '缺 who');
    if (len(c.text) < 30 || len(c.text) > 200) err(w, `text ${len(c.text)} 字，要 30 到 200 字`);
  }
  const q = c.req || {};
  for (const k of Object.keys(q)) if (!REQ_KEYS.includes(k)) err(w, `req 里不认识的条件 ${k}`);
  for (const f of [...(q.has || []), ...(q.before || []), ...(q.not || [])]) if (!written.has(f)) err(w, `读了记号 ${f}，但没有任何批语 set 它`);
  if (c.echo && !seeded.has(c.echo.flag)) err(w, `回响 ${c.echo.flag} 没有任何批语 seed 它`);
  if (c.echo && c.cause) warn(w, '伏笔帖不用写 cause，引擎会自己写');
  if (c.world !== undefined && ![0, 1, 2].includes(c.step)) err(w, '江湖大事的卡要写 step 0/1/2');
  if (q.relic && !['jian', 'shouzha', 'mengui'].includes(q.relic)) err(w, 'req.relic 只能是 jian shouzha mengui');
  for (const e of q.prev || []) if (!ENDINGS[e]) err(w, `prev 里没有这个结局 ${e}`);
  for (const h of [...(q.heir || []), ...(q.notHeir || [])]) if (!HEIR_IDS.includes(h)) err(w, `heir 里没有这个人 ${h}`);
  if (q.v) for (const [k, r] of Object.entries(q.v)) if (!['l', 'r', 'p', 'm', 'd', 'x', 'age'].includes(k) || !Array.isArray(r) || !['<', '>'].includes(r[0])) err(w, `req.v 写法不对：${k}`);
  if (c.first && !(q.prev || q.heir || q.gens || q.fresh)) err(w, '开局卡（first）要有 prev、heir、gens 或 fresh 条件');
  if (c.urgent && !(c.once || c.perReign)) warn(w, 'urgent 卡最好加 once 或 perReign，不然会一直插队');
  newScope.add(c.id);
  if (!QUEST_CARD.has(c.id) && /\{(qn|d1|ta1)\}/.test(JSON.stringify(c))) err(w, '{qn}、{d1}、{ta1} 只能写在大目标的帖子里');
  checkNames(w, c, c.text + txt(c.pages));
  if (c.pages !== undefined) checkPages(w, c.pages);
  if (c.letter !== undefined) checkLetter(w, c.letter);
  checkOpt(w + '.left', c, c.left, isNew);
  checkOpt(w + '.right', c, c.right, isNew);
  (c.more || []).forEach((o, i) => checkOpt(`${w}.m${i}`, c, o, isNew));
  if ((c.more || []).length > 2) err(w, '批语最多四句（left、right、再加两句 more）');
}

// 本轮新字段：req.chose、req.life、cool、again、{prev}
function checkNew(c, w) {
  const q = c.req || {};
  if (q.chose !== undefined) {
    if (typeof q.chose !== 'object' || Array.isArray(q.chose)) err(w, 'req.chose 写成 { 卡id: ["left", "m0"] }');
    else for (const [id, ks] of Object.entries(q.chose)) {
      if (!byId[id]) err(w, `req.chose 里没有这张卡 ${id}`);
      for (const k of [].concat(ks)) if (!['left', 'right', 'm0', 'm1'].includes(k)) err(w, `req.chose 里 ${id} 的 ${k} 写错了（left right m0 m1）`);
    }
  }
  if (q.life !== undefined && !(typeof q.life === 'number' && q.life > 0)) err(w, 'req.life 写一个正数（寿元剩不到几年）');
  if (q.gensMax !== undefined && !(Number.isInteger(q.gensMax) && q.gensMax >= 0)) err(w, 'req.gensMax 写整数（前面最多几代）');
  if (q.gensMax !== undefined && q.gens !== undefined && q.gens > q.gensMax) err(w, `req.gens ${q.gens} 比 gensMax ${q.gensMax} 大，这张卡永远出不来`);
  if (c.part !== undefined && c.part !== true) err(w, 'part 只写 true');
  if (c.part && (c.first || c.world !== undefined || c.act || c.newyear || c.trial !== undefined)) err(w, 'part 卡（连场里被接的）不能同时是开局、江湖大事、日常帖、开年帖或劫卡');
  if (c.cool !== undefined && !(typeof c.cool === 'number' && c.cool >= 0)) err(w, 'cool 写年数');
  if (c.again !== undefined) { if (typeof c.again !== 'object' || !c.again.text) err(w, 'again 写成 { text: "…" }'); else if (len(c.again.text) < 30 || len(c.again.text) > 200) err(w, `again.text ${len(c.again.text)} 字，要 30 到 200 字`); }
  if (c.re !== undefined) {
    // re 可写一种 {…}，或几种 [{…}, {…}]：再出时按次轮着用，轮完一遍回到原文（2026-12-19）
    const res = Array.isArray(c.re) ? c.re : [c.re];
    if (!res.length) err(w, 're 是空数组，等于没写');
    res.forEach((r, i) => {
      const at = Array.isArray(c.re) ? `re[${i}]` : 're';
      if (!r || typeof r !== 'object' || Array.isArray(r)) { err(w, `${at} 写成 { text: "…", hook: "…" }（text、hook、brief、heart 任写几项）`); return; }
      for (const [k, v] of Object.entries(r)) {
        if (!['text', 'hook', 'brief', 'heart'].includes(k)) err(w, `${at} 里只能写 text、hook、brief、heart，不能写 ${k}`);
        else if (typeof v !== 'string') err(w, `${at}.${k} 要写成一句话`);
        else if (!v.trim()) warn(w, `${at}.${k} 是空的，等于没写`);
      }
      if (!Object.keys(r).length) warn(w, `${at} 是空的，等于没写`);
      if (r.text && c.text && r.text === c.text) warn(w, `${at}.text 和原文一模一样`);
      if (r.text && (len(r.text) < 20 || len(r.text) > 220)) warn(w, `${at}.text ${len(r.text)} 字，一般 20 到 220 字`);
      if (r.text && res.some((o, j) => j < i && o && o.text === r.text)) warn(w, `${at}.text 和前面一种重了`);
    });
  }
  const all = JSON.stringify(c);
  if (/\{prev(End)?\}/.test(all) && !c.first && !(q.has || q.before || q.chose || q.prev)) warn(w, '用了 {prev}：讲前任做过的事，要用 req.chose 或 req.has 证明前任真做过');
  const ks = [c.left, c.right].some((o) => o?.set || o?.seed || o?.unset);
  if (ks) (merged[c.id]?.more || c.more || []).forEach((o, i) => { if (o && !o.like && !o.set && !o.seed && !o.unset && !o.end && !o.fate) warn(`${w}.m${i}`, '左右两句设了记号，这句没写 like，也没自己的记号'); });
}

const mTouched = new Set();
const newScope = new Set();
const only = process.argv[2] ? fileURLToPath(new URL(process.argv[2], 'file://' + process.cwd() + '/')) : null;
if (!only || only.includes('/more/')) {
  for (const c of extra) if (!only || only.endsWith(c.src)) checkCard(c, true);
}
if (!only || only.includes('/after/')) {
  for (const [f, data] of Object.entries(afterFiles)) {
    if (only && f !== only) continue;
    for (const [id, sides] of Object.entries(data)) {
      const c = byId[id];
      if (!c) { err(id, '没有这张卡'); continue; }
      for (const [side, o] of Object.entries(sides)) {
        if (side === '_card') {
          for (const k of Object.keys(o)) if (!CARD_PATCH.includes(k)) err(id, `after 的 _card 里只能改 ${CARD_PATCH.join('、')}，不能写 ${k}`);
          if (o.pages !== undefined) checkPages(id + '._card', o.pages);
          if (o.letter !== undefined) checkLetter(id + '._card', o.letter);
          for (const k of Object.keys(o.req || {})) if (!REQ_KEYS.includes(k)) err(id, `_card.req 里不认识的条件 ${k}`);
          for (const f of [...(o.req?.has || []), ...(o.req?.not || [])]) if (!written.has(f)) err(id, `_card.req 读了记号 ${f}，但没有任何批语 set 它`);
          if (o.text !== undefined && (len(o.text) < 30 || len(o.text) > 200)) err(id, `_card.text ${len(o.text)} 字，要 30 到 200 字`);
          continue;
        }
        // 第三、四句批语：m0、m1。可以整句新写，也可以给已有的那句打补丁（比如只写 like），合并后再整句查
        newScope.add(id);
        if (/^m[01]$/.test(side)) { for (const k of Object.keys(o)) if (!OPT_KEYS.includes(k)) warn(`${id}.${side}`, `不认识的字段 ${k}（引擎不管它）`); mTouched.add(id + '|' + side); continue; }
        if (!['left', 'right'].includes(side)) { err(id, `只能是 left、right、m0、m1 或 _card，不能是 ${side}`); continue; }
        const orig = c[side];
        checkOpt(`${id}.${side}`, c, { ...o, label: undefined, end: orig.end }, false);
        if (o.fail && (orig.set || orig.unset || orig.end)) err(`${id}.${side}`, '这句批语带 set/unset/end，不要加失败分支');
        if (o.fail && c.trial !== undefined) err(`${id}.${side}`, '渡劫卡不加失败分支');
      }
    }
  }
}
// 新字段：合并以后查（不带参数就查全部卡）
for (const c of Object.values(merged)) if (!only || newScope.has(c.id)) checkNew(c, c.id);
// 连场：next 指向的卡要存在、写 part: true；part 卡要有人 next 到。合并以后查全部（after 里也能写 next）
{
  // after 文件里新写的批语：补查一遍 next/later/zhuan（after 里的 left/right 上面查过，m0/m1 下面整句查）
  const into = {};
  for (const c of Object.values(merged)) for (const o of [c.left, c.right, ...(c.more || [])]) if (o) for (const x of [o, o.fail || {}]) for (const id of [].concat(x.next || [])) (into[id] ||= []).push(c.id);
  for (const [where, id] of nextRefs) {
    const t = merged[id];
    if (!t) err(where, `next 指向的卡 ${id} 不存在`);
    else if (!t.part) err(where, `next 指向的卡 ${id} 没写 part: true（不写会被平时抽到）`);
  }
  const told = new Set(nextRefs.map(([, id]) => id));
  for (const [id, from] of Object.entries(into)) { if (told.has(id) && !from.includes(id)) continue; if (!merged[id]) err(from[0], `next 指向的卡 ${id} 不存在`); else if (!merged[id].part) err(from[0], `next 指向的卡 ${id} 没写 part: true`); if (from.includes(id)) err(id, 'next 指向自己'); }
  if (!only) for (const c of Object.values(merged)) if (c.part && !into[c.id]) err(c.id, 'part 卡没有任何批语 next 到它，永远出不来');
}
// m0/m1：合并以后整句查一遍
for (const key of mTouched) {
  const [id, side] = key.split('|');
  const o = merged[id]?.more?.[Number(side.slice(1))];
  if (!o) { err(`${id}.${side}`, '这句批语不存在（只写了补丁，没有整句）'); continue; }
  checkOpt(`${id}.${side}`, byId[id], o, true);
}
// 改写数值的文件 remap/*.json
const remapFiles = (() => { try { return files('remap'); } catch { return []; } })();
const remapped = new Set();
for (const f of remapFiles) {
  if (only && f !== only) continue;
  let data;
  try { data = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(f, 'JSON 解析失败：' + e.message); continue; }
  for (const [id, sides] of Object.entries(data)) {
    const c = byId[id];
    if (!c) { err(id, '没有这张卡'); continue; }
    remapped.add(id);
    for (const [side, o] of Object.entries(sides)) {
      const w = `${id}.${side}`;
      if (side === '_card') {
        for (const k of Object.keys(o)) if (k !== 'req') err(w, `_card 里只能改 req，不能改 ${k}`);
        const q = o.req || {};
        for (const k of Object.keys(q)) if (!REQ_KEYS.includes(k)) err(w, `req 里不认识 ${k}`);
        if (q.v) for (const [k, r] of Object.entries(q.v)) if (!['l', 'p', 'm', 'd', 'x', 'age'].includes(k) || !Array.isArray(r)) err(w, `req.v 写法不对：${k}`);
        continue;
      }
      if (!['left', 'right'].includes(side)) { err(w, '只能是 left、right 或 _card'); continue; }
      for (const k of Object.keys(o)) if (!['fx', 'fail', 'end'].includes(k)) err(w, `remap 里只能写 fx、fail、end，不能写 ${k}`);
      if (!o.fx) err(w, '缺 fx（没有变化就写 {}）');
      const bad = (fx, where) => { for (const [k, v] of Object.entries(fx || {})) { if (!['l', 'p', 'm', 'd', 'x'].includes(k)) err(where, `fx 键只能是 l p m d x，不能是 ${k}`); else if (typeof v !== 'number' || Math.abs(v) > 25) err(where, `fx.${k} = ${v}，绝对值不能超过 25`); } };
      bad(o.fx, w);
      if (o.end !== undefined && o.end !== null && !ENDINGS[o.end]) err(w, `没有这个结局 ${o.end}`);
      if (o.fail) {
        const hasFail = c[side]?.fail || afterHas(id, side);
        if (!hasFail) err(w, '原批语没有失败分支，remap 里不要加 fail');
        for (const k of Object.keys(o.fail)) if (!['fx', 'end'].includes(k)) err(w, `fail 里只能写 fx、end，不能写 ${k}`);
        bad(o.fail.fx, w + '.fail');
        if (o.fail.end && !ENDINGS[o.fail.end]) err(w, `没有这个结局 ${o.fail.end}`);
      } else if (c[side]?.fail || afterHas(id, side)) err(w, '原批语有失败分支，remap 里也要写 fail.fx');
    }
  }
}
function afterHas(id, side) { for (const d of Object.values(afterFiles)) if (d[id]?.[side]?.fail) return true; return false; }
if (!only && remapFiles.length) {
  const left = all.filter((c) => !remapped.has(c.id)).map((c) => c.id);
  if (left.length) console.log(`还没改写数值的卡 ${left.length} 张`);
}

// 庶务模板
if (!only) {
  for (const id of ALT_MISS) err('alt ' + id, '没有这个 id 的庶务');
  const seenC = new Set();
  for (const t of CHORES) {
    const w = 'chore ' + t.id;
    if (seenC.has(t.id)) err(w, 'id 重复');
    seenC.add(t.id);
    if (!t.who || !t.text) err(w, '缺 who 或 text');
    if (!['money', 'build', 'people', 'outside', 'rule'].includes(t.cat)) err(w, '缺 cat（money/build/people/outside/rule）');
    if (!t.scene) err(w, '缺 scene');
    const BLDK = ['dan', 'cang', 'gate', 'field'];
    if (t.feng && !DAOS.includes(t.feng)) err(w, 'feng 写错了');
    if (t.bld) for (const [k, r] of Object.entries(t.bld)) if (!BLDK.includes(k) || !Array.isArray(r)) err(w, 'bld 写错了');
    if (t.lv && (!t.bld || !t.opts.some((o) => o.up))) err(w, '升级帖要有 bld 和一句 up');
    for (const o of t.opts || []) if (o.up && !BLDK.includes(o.up)) err(w, 'up 写错了');
    if (t.due) {
      if (!t.esc || !Array.isArray(t.esc.opts) || t.esc.opts.length < 2) err(w, '急件要有 esc 和两三句批语');
      for (const o of t.esc?.opts || []) { if (!o.label || !o.res || !DAOS.includes(o.dao)) err(w, 'esc 批语缺 label/res/dao'); checkFx(w, o.fx); }
    }
    if (t.gen !== undefined && !(Number.isInteger(t.gen) && t.gen >= 1)) err(w, 'gen 写至少第几代（整数）');
    if (t.gensMax !== undefined && !(Number.isInteger(t.gensMax) && t.gensMax >= 1)) err(w, 'gensMax 写最多到第几代（整数）');
    // 一件事的另几种写法（作者 2026-12-17：庶务防重复）
    if (t.alt !== undefined) {
      if (!Array.isArray(t.alt) || !t.alt.length) err(w, 'alt 要写成数组');
      // once：只这一种写法一脉里最多出一回（2026-12-19）
      const ALT_KEYS = ['who', 'text', 'scene', 'heart', 'opts', 'when', 'of', 'folk', 'once'];
      (Array.isArray(t.alt) ? t.alt : []).forEach((a, i) => {
        const wa = `${w}.alt${i + 1}`;
        for (const k of Object.keys(a)) if (!ALT_KEYS.includes(k)) err(wa, `alt 里只能写 ${ALT_KEYS.join('/')}，不能写 ${k}`);
        if (!a.scene) err(wa, 'alt 要写 scene');
        if (a.once !== undefined && a.once !== true) err(wa, 'alt 的 once 只写 true');
        if (!a.text) warn(wa, 'alt 没写 text，案头标题和原文一样');
        if (/\{dis\}/.test(JSON.stringify(a)) && !t.dis) err(wa, '原帖没有 dis，alt 里不能用 {dis}');
        if (/\{who\}|\{ago\}|\{label\}/.test(JSON.stringify(a)) && t.back === undefined) err(wa, '{who}{ago}{label} 只能用在回头帖里');
        const wh = a.when || {};
        for (const k of Object.keys(wh)) if (!['s', 'need', 'gen', 'gensMax', 'feng'].includes(k)) err(wa, `when 里只能写 s/need/gen/gensMax/feng，不能写 ${k}`);
        if (wh.feng && !DAOS.includes(wh.feng)) err(wa, 'when.feng 写错了');
        if (a.opts) {
          if (!Array.isArray(a.opts) || a.opts.length < 2 || a.opts.length > 3) err(wa, 'alt 的 opts 要两三句');
          for (const o of a.opts || []) {
            if (!o.label || !o.res) err(wa, '批语缺 label 或 res');
            if (!DAOS.includes(o.dao)) err(wa, `批语“${o.label}”缺 dao`);
            if (o.mark !== undefined && !MARKS.includes(o.mark)) err(wa, `mark 只能是 ${MARKS.join(' ')}`);
            checkFx(wa, o.fx, !!o.up);
            if ((o.aff || o.tx) && !t.dis && !t.arc) err(wa, '没有 dis 的庶务不能写 aff、tx');
            if (o.up && !(t.opts || []).some((b) => b.up === o.up)) err(wa, 'alt 不能新加建筑升级');
          }
        }
      });
    }
    if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 3) err(w, '庶务要两三句批语');
    checkChorePool(t, w);
    // {name} 的男女：folk 'f' 抽女名，不写或 'm' 抽男名。{name} 后面三十字里出“她”却没标 f，或标了 f 却出“他”，提醒
    const vers = [t, ...(Array.isArray(t.alt) ? t.alt : []).map((a) => ({ ...t, ...a, alt: undefined }))];
    const folkSeen = new Set();
    vers.forEach((v, i) => {
      const wv = i ? `${w}.alt${i}` : w;
      if (v.folk !== undefined && !['f', 'm'].includes(v.folk)) err(wv, "folk 只能写 'f' 或 'm'");
      const strs = [];
      const walk = (x) => { if (typeof x === 'string') strs.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'alt' && k !== 'when') walk(y); };
      walk(v);
      for (const str of strs) {
        let k = -1;
        while ((k = str.indexOf('{name}', k + 1)) >= 0) {
          const win = str.slice(k + 6, k + 36);
          const she = win.includes('她');
          const he = /(?<!其)他(?!们)/.test(win);
          const key = `${v.folk || ''}|${str.slice(k, k + 36)}`;
          if (folkSeen.has(key)) continue;
          if (she && v.folk !== 'f') { folkSeen.add(key); warn(wv, `{name} 后面写了“她”，要标 folk: 'f'：${str.slice(Math.max(0, k - 6), k + 36)}`); }
          else if (he && v.folk === 'f') { folkSeen.add(key); warn(wv, `标了 folk: 'f'，{name} 后面却写了“他”：${str.slice(Math.max(0, k - 6), k + 36)}`); }
        }
      }
    });
    // 人情账：mark 恩/怨/诺；who 是地方的要写 of；回头帖 back
    const src = JSON.stringify(t);
    const named = /\{dis\}|\{name\}/.test(src);
    if (t.back !== undefined) {
      const b = typeof t.back === 'string' ? { kind: t.back } : t.back;
      if (!b || (b.kind !== undefined && !MARKS.includes(b.kind))) err(w, 'back 写 恩/怨/诺，或者 { kind, from }');
      if (b && b.kind === undefined && !b.from) err(w, 'back 对象里至少写 kind 或 from');
      if (t.min !== undefined && typeof t.min !== 'number') err(w, 'min 写年数');
      if (t.max !== undefined && typeof t.max !== 'number') err(w, 'max 写年数');
      if (b && !b.from && !/\{who\}/.test(src)) warn(w, '通用回头帖没用 {who}，玩家看不出是谁回来了');
    } else if (/\{who\}|\{ago\}|\{label\}/.test(src)) err(w, '{who}{ago}{label} 只能用在回头帖（写了 back 的）里');
    if (t.of !== undefined && (typeof t.of !== 'string' || !t.of)) err(w, 'of 写欠账的人名');
    if (t.bad !== undefined && typeof t.bad !== 'boolean') err(w, 'bad 写 true 或 false');
    for (const o of [...(t.opts || []), ...(t.esc?.opts || [])]) {
      if (o.mark !== undefined && !MARKS.includes(o.mark)) err(w, `mark 只能是 ${MARKS.join(' ')}`);
      if (o.mark && !o.of && !t.of && !named && t.back === undefined && PLACE.test(t.who || '')) err(w, `批语“${o.label}”记了人情账，可 who 是地方（${t.who}），要写 of`);
      if (o.of !== undefined && (typeof o.of !== 'string' || !o.of)) err(w, 'of 写欠账的人名');
    }
    for (const o of t.opts || []) {
      if (!o.label || !o.res) err(w, '批语缺 label 或 res');
      if (!DAOS.includes(o.dao)) err(w, `批语“${o.label}”缺 dao`);
      checkFx(w, o.fx, !!o.up);
      if ((o.aff || o.tx) && !t.dis && !t.arc) err(w, '没有 dis 的庶务不能写 aff、tx');
    }
  }
}
// 按写法只出一回（onceVer）、随机词库（pool，正文写 {键.字段}）：2026-12-19 防文字重复
function checkChorePool(t, w) {
  if (t.onceVer !== undefined && t.onceVer !== true) err(w, 'onceVer 只写 true');
  if (t.id === 'recruit' && (t.onceVer || t.once)) err(w, '通用拜师帖 recruit 要一直能出（开春总要有一张拜师帖），不能写 onceVer 或 once');
  const P = t.pool;
  if (P !== undefined && (!P || typeof P !== 'object' || Array.isArray(P))) { err(w, 'pool 写成 { 键: [ { 字段: "…" }, … ] }'); return; }
  const keys = P ? Object.keys(P) : [];
  for (const k of keys) {
    const list = P[k];
    if (!Array.isArray(list) || !list.length) { err(w, `pool.${k} 要写成至少一条的数组`); continue; }
    if (list.length < 2) warn(w, `pool.${k} 只有一条，换不了词`);
    list.forEach((e, i) => {
      if (!e || typeof e !== 'object' || Array.isArray(e)) { err(w, `pool.${k} 第 ${i + 1} 条要写成 { 字段: "…" }`); return; }
      for (const [f, v] of Object.entries(e)) {
        if (typeof v !== 'string') err(w, `pool.${k} 第 ${i + 1} 条的 ${f} 要写成一句话`);
        else if (!v.trim()) warn(w, `pool.${k} 第 ${i + 1} 条的 ${f} 是空的`);
      }
    });
  }
  if (P && /\{dis\}/.test(JSON.stringify(P)) && !(t.dis || t.disSex || t.disYears)) err(w, '没有 dis 的庶务，pool 里不能用 {dis}');
  // 占位符：原文、急件、每条 alt 里引擎会换的几处
  const strs = [];
  const unit = (u, where) => {
    if (!u || typeof u !== 'object') return;
    for (const f of ['who', 'text', 'scene', 'heart', 'of']) if (typeof u[f] === 'string') strs.push([where, u[f]]);
    for (const o of Array.isArray(u.opts) ? u.opts : []) for (const f of ['label', 'res', 'of']) if (typeof o?.[f] === 'string') strs.push([where, o[f]]);
  };
  unit(t, w);
  unit(t.esc, w + '.esc');
  (Array.isArray(t.alt) ? t.alt : []).forEach((a, i) => unit(a, `${w}.alt${i + 1}`));
  const used = new Set();
  for (const [where, str] of strs) {
    for (const m of str.matchAll(/\{([^{}.\s]+)\.([^{}.\s]+)\}/g)) {
      const [ph, k, f] = m;
      used.add(k);
      if (!P) { err(where, `${ph}：这件庶务没写 pool`); continue; }
      if (!Array.isArray(P[k])) { err(where, `${ph}：pool 里没有 ${k}`); continue; }
      const miss = P[k].map((e, i) => (e && typeof e === 'object' && typeof e[f] === 'string' ? -1 : i + 1)).filter((i) => i > 0);
      if (miss.length) err(where, `${ph}：pool.${k} 第 ${miss.join('、')} 条没写 ${f}`);
    }
  }
  for (const k of keys) if (!used.has(k)) warn(w, `pool.${k} 写了，正文里没用 {${k}.…}`);
  // 字段里套 {键.字段} 不换（只换一层）
  if (P && /\{[^{}.\s]+\.[^{}.\s]+\}/.test(JSON.stringify(P))) err(w, 'pool 的字段里不能再写 {键.字段}（只换一层）');
}
console.log(`\n${errors} 个 ERROR，${warns} 个提醒。`);
process.exit(errors ? 1 : 0);
