// 内容检查：写作助手写完自己跑。
// 用法：node zhangmen/check.mjs zhangmen/more/xxx.json   （新卡文件）
//       node zhangmen/check.mjs zhangmen/after/xxx.json  （给旧卡补东西的文件）
// 不带参数：检查全部内容。有 ERROR 就要改到 0。
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CARDS, ENDINGS, HEIRS } from './cards.js';
import { CARRY, withAfter } from './engine.js';
import { CHORES } from './chores.js';

const dir = fileURLToPath(new URL('.', import.meta.url));
const KINDS = ['fight', 'talk', 'money', 'people', 'mind'];
const NAMES = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song' };
const HEIR_IDS = [...Object.keys(HEIRS), 'outer', 'you'];
// chose：选过哪句（{卡id: ['left','m0']}）；life：寿元剩不到几年
const REQ_KEYS = ['has', 'not', 'year', 'realm', 'v', 'gens', 'fresh', 'prev', 'heir', 'notHeir', 'act', 'npc', 'dao', 'dis', 'relic', 'stew', 'stewXp', 'stewPow', 'feng', 'bld', 'ago', 'chose', 'life'];
// cool：冷却年数；again：前任出过、再出时换的正文 {text, hook, brief, heart}
const CARD_KEYS = ['id', 'who', 'text', 'req', 'once', 'perReign', 'urgent', 'newyear', 'first', 'weight', 'also', 'left', 'right', 'npc', 'trial', 'realms', 'src', 'act', 'hook', 'brief', 'heart', 'cause', 'skip', 'echo', 'world', 'step', 'more', 'cool', 'again'];
// like：第三四句剧情上算哪一句；mark/of：人情账（要事里也认，但引擎只在庶务里记账）
const OPT_KEYS = ['label', 'fx', 'after', 'fail', 'kind', 'set', 'unset', 'aff', 'end', 'safe', 'dao', 'go', 'tx', 'pill', 'steady', 'trial', 'seed', 'fate', 'dx', 'retreat', 'stewOut', 'stewXp', 'stewPow', 'up', 'like'];
// after 里 _card 能改的
const CARD_PATCH = ['brief', 'heart', 'hook', 'text', 'req', 'once', 'cause', 'perReign', 'cool', 'again', 'also', 'weight', 'urgent', 'echo', 'who'];
const MARKS = ['恩', '怨', '诺'];
// 地方类的 who：记人情账必须写 of
const PLACE = /^(山门|外门|内门|伙房|灶房|厨房|账房|库房|知客|门房|后山|灵田|丹房|藏经阁|执事|戒律堂|议事堂|演武场|祖师堂|柴房|山下|镇上|县里|门里|弟子)/;
const ENGINE_FLAGS = [...['shen', 'heng', 'lu', 'man', 'xie', 'song'].flatMap((id) => ['passed_' + id, 'c_' + id + '_dead']), ...['w_book', 'w_loan', 'w_p', 'w_m', 'w_pupil', 'w_l']]; // 遗命 id：引擎在领了遗命的那一代设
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
function checkOpt(where, card, o, isNew) {
  if (!o) return err(where, '缺批语');
  for (const k of Object.keys(o)) if (!OPT_KEYS.includes(k)) err(where, `不认识的字段 ${k}`);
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
      if (!o.fail && !o.set && !o.unset && !o.fate) err(where, '缺 fail（没有 set/unset/end/fate 的批语都要有失败分支）');
    }
    if (card.trial !== undefined && card.src) {
      if (!o.after) err(where, '劫卡也要写 after');
      if (o.safe && (!o.fail || !o.kind)) err(where, '劫卡里 safe 的批语要有 kind 和 fail（败了就算没过这一关）');
      if (!o.safe && o.fail) err(where, '劫卡里不 safe 的批语不写 fail');
    }
    checkFx(where, o.fx);
  }
  if (o.after !== undefined && !o.end && (len(o.after) < 40 || len(o.after) > 110)) err(where, `after ${len(o.after)} 字，要 40 到 110 字`);
  if (o.fail?.end && !ENDINGS[o.fail.end]) err(where, `没有这个结局 ${o.fail.end}`);
  if (o.kind && !KINDS.includes(o.kind)) err(where, `kind 只能是 ${KINDS.join(' ')}`);
  if (o.fail) {
    if (!o.fail.after && !(card.left?.fail?.after || card.right?.fail?.after)) { /* 旧卡补 kind 时不查 */ }
    if (o.fail.after !== undefined && (len(o.fail.after) < 40 || len(o.fail.after) > 110)) err(where, `fail.after ${len(o.fail.after)} 字，要 40 到 110 字`);
    if (o.fail.odds !== undefined && !(o.fail.odds >= 0.5 && o.fail.odds <= 0.8)) err(where, 'fail.odds 要在 0.5 到 0.8 之间（不写就是普通批语，默认 0.88）');
    checkFx(where + '.fail', o.fail.fx);
  }
  for (const [h] of Object.entries(o.aff || {})) if (!HEIRS[h]) err(where, `aff 里没有这个弟子 ${h}`);
  if (o.like !== undefined && !['left', 'right'].includes(o.like)) err(where, 'like 只能是 left 或 right');
  checkNames(where, card, (o.after || '') + (o.fail?.after || '') + (o.label || ''));
}
function checkCard(c, isNew) {
  const w = c.id;
  for (const k of Object.keys(c)) if (!CARD_KEYS.includes(k)) err(w, `不认识的字段 ${k}`);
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
  for (const f of [...(q.has || []), ...(q.not || [])]) if (!written.has(f)) err(w, `读了记号 ${f}，但没有任何批语 set 它`);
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
  checkNames(w, c, c.text);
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
  if (c.cool !== undefined && !(typeof c.cool === 'number' && c.cool >= 0)) err(w, 'cool 写年数');
  if (c.again !== undefined) { if (typeof c.again !== 'object' || !c.again.text) err(w, 'again 写成 { text: "…" }'); else if (len(c.again.text) < 30 || len(c.again.text) > 200) err(w, `again.text ${len(c.again.text)} 字，要 30 到 200 字`); }
  const all = JSON.stringify(c);
  if (/\{prev(End)?\}/.test(all) && !c.first && !(q.has || q.chose || q.prev)) warn(w, '用了 {prev}：讲前任做过的事，要用 req.chose 或 req.has 证明前任真做过');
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
          for (const k of Object.keys(o.req || {})) if (!REQ_KEYS.includes(k)) err(id, `_card.req 里不认识的条件 ${k}`);
          for (const f of [...(o.req?.has || []), ...(o.req?.not || [])]) if (!written.has(f)) err(id, `_card.req 读了记号 ${f}，但没有任何批语 set 它`);
          if (o.text !== undefined && (len(o.text) < 30 || len(o.text) > 200)) err(id, `_card.text ${len(o.text)} 字，要 30 到 200 字`);
          continue;
        }
        // 第三、四句批语：m0、m1。可以整句新写，也可以给已有的那句打补丁（比如只写 like），合并后再整句查
        newScope.add(id);
        if (/^m[01]$/.test(side)) { for (const k of Object.keys(o)) if (!OPT_KEYS.includes(k)) err(`${id}.${side}`, `不认识的字段 ${k}`); mTouched.add(id + '|' + side); continue; }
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
    if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 3) err(w, '庶务要两三句批语');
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
      if ((o.aff || o.tx) && !t.dis) err(w, '没有 dis 的庶务不能写 aff、tx');
    }
  }
}
console.log(`\n${errors} 个 ERROR，${warns} 个提醒。`);
process.exit(errors ? 1 : 0);
