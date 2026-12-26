// 弟子主线、大目标、余泽（2026-12-22，设计 design/plan-heart.md）。
// 规则都在这里；engine.js 在开案头、批帖子、年末、交接几处叫它。跟 engine.js 互相引用，所以顶层代码不碰 engine 的东西。
import { ARC1 } from '../zhangmen/dis/arc1.js';
import { ARC2 } from '../zhangmen/dis/arc2.js';
import { ARC3 } from '../zhangmen/dis/arc3.js';
import { ARC4 } from '../zhangmen/dis/arc4.js';
import { QUESTS as Q0, PILLARS as P0 } from '../zhangmen/quests.js';
import { absYear, bldLv, BLD, byWord, cnNum, cnP, eligible, fillPrev, lifeLeft, optKeys, optOf, REALMS, roster, tieWord } from './engine.js';

// 快版：论剑大会、评山门这两件不出（州城论剑会三年一回，已经有了）；三样准备的线按快版的家底重画
export const QUESTS = Object.fromEntries(Object.entries(Q0).filter(([id]) => !['lunjian', 'yipin'].includes(id)));
const MIDS = { dis: { mid: 95 }, me: { mid: 100, grow: 9 }, p: { mid: 34 }, l: { mid: 52 }, m: { mid: 48 }, gate: { mid: 1.2 }, d: { mid: 62 }, tie: { mid: 2.5 } };
export const PILLARS = Object.fromEntries(Object.entries(P0).map(([k, v]) => [k, { ...v, ...(MIDS[k] || {}) }]));
// 弟子主线也走得快些：原来写第几年来，按一半折算（六成五的时候，头一代走完一条的只有一成多，如愿的二十局里一局）
const quick = (a) => ({ ...a, at: (a.at || []).map((y) => 1 + Math.round((y - 1) * 0.5)) });
// 弟子老死那几句写在年底那页，原文长的减短些（只删，不添）
const DIE = {
  shen: '沈砚枕头底下压着一本名册。走了的，死在外头的，名字后头都写着人在哪儿。他自己在最后一页，后头空着。第二天早课照册子点名，点到最后一个，满院子齐声答了一声：“到。”',
  heng: '阿蘅枕头边拿帕子包着两个馒头。那天一早，山门外来了三十几个人，挑担的，抱孩子的，拄拐的，谁也没去叫过他们。从那年起，青崖的灶上夜里总留着一锅热的。',
  lu: '陆青床底下的木箱里压着一摞纸，画的是怎么挨打不死，躲、挡、滚，画得歪歪扭扭，末一页写着：“难看，管用。”外门照着那摞纸练，满地打滚，没有一个人笑。',
  g2ruan: '阮迟床头一本簿子，记着这些年谁托过他什么事，办完一件，后头打个勾。末一条是替伙房看看漏烟的灶口，没有勾。那天下午，你蹲在灶前和泥。晚上回屋，你把那个勾补上了。',
  g2gan: '甘有余的小算盘搁在枕头边，末几档上还停着一个数，对了三本账，都对不上。后来是伙房的人认出来的：是那天山上吃饭的人数，连他自己也算在里头。没有人去拨它。',
  g2luo: '骆檀那张弓还挂在床头，弦松着。师妹把弓翻过来，看见弓背里侧刻着一排排小字。头几行都是“爹说”，磨得发白。再往下，隔几行就有一句“掌门说”，有一句你自己都忘了。',
  g3sui: '殷穗枕头边搁着半个馍，拿帕子包着，硬得像块石头。没有人舍得扔。后来上山的孩子，头一顿饭吃完，伙房总要再掰半个馍，塞进他袖子里。',
  g3liang: '龚亮的桌面上有个小坑，是他拿指节叩出来的，叩了一辈子。桌子没舍得扔，搬进了藏经阁。往后谁去查旧事，翻开书，总要先往那个坑里叩一下。',
  g3nian: '邬念早给自己备好了碑，就差末一行。手最稳的小弟子刻了一整天，还是歪了一笔。碑就这么立在后山，没人去磨平它。她那套錾子归了那孩子，往后青崖的碑，都是他刻的。',
  g4zheng: '晏铮没了的那天早上，台阶只扫到半山，扫帚靠着那棵松树。外门的孩子接着往下扫，扫到山脚才看见，竹柄上磨出两道凹，正好搁下两只手。那一把后来一直挂在门房墙上。',
  g4que: '俞小鹊枕头底下压着一张纸，是她自己给自己算的账：这一辈子，押对的有几成。前头写得密密麻麻，后头的数涂了又改，最后全划掉了，底下只留两个字：不亏。',
  g4ruo: '裴若水住的地方没什么东西，能让的，早让完了。墙上挂着一只干葫芦，底下贴了张小条，是她的字：“这个不让。”第二年开春，不知道谁在墙根底下撒了一把籽，到夏天，爬了半面墙。',
};
// 阿蘅接令那天端来的糕，原文写“还是有点硬”：她头一回送糕那张不一定碰得上，不说“还是”
const TAKE = { heng: ['糕还是有点硬，桂花还是放多了。', '糕有点硬，桂花放多了。'] };
const tidy = (id, a) => { if (!TAKE[id]) return a; const near = a.take.near.replace(...TAKE[id]); if (near === a.take.near) throw new Error(`TAKE：${id} 里没有要换的话`); return { ...a, take: { ...a.take, near } }; };
export const ARCS = Object.fromEntries(Object.entries({ ...ARC1, ...ARC2, ...ARC3, ...ARC4 }).map(([id, a]) => [id, quick(tidy(id, DIE[id] ? { ...a, die: DIE[id] } : a))]));
// 每代的三个主角；第四代往后都用最后一组
export const COHORT = [['shen', 'heng', 'lu'], ['g2ruan', 'g2gan', 'g2luo'], ['g3sui', 'g3liang', 'g3nian'], ['g4zheng', 'g4que', 'g4ruo']];
export const ARC_GAP = 1; // 同一个人两张主线帖之间至少隔几年
export const ARC_WISH = 2; // 心愿合计到这个数，走结局 a；差一步的，难关那张顺着他也算
export const ARC_END_AFTER = 1; // 最后一张帖子之后几年出结局（开春单独来，不占夏秋的案头，见 engine.js 的 openSpring）
export const FOE_YEARS = [3, 5]; // 翻脸以后几年回来
export const QUEST_FROM = 3; // 这一脉头一件大事，最早第几年（先打过一回论剑会）
export const QUEST_MIN = 4; // 大目标最少给几年
export const QUEST_MAX = 6;
export const QUEST_LIFE = 0.55; // 给几年：不超过剩下寿元的这一成数
export const QUEST_PER_REIGN = 2; // 一代最多来几件新的
export const QUEST_REST = 1; // 两件大事之间至少歇几年（再加零到两年）。原版两年，快版一代短，歇久了顶上那格老空着
export const PREP_PT = 0.06; // 一个准备点加多少把握
export const BOLD_ODDS = 0.2; // 险招少多少把握
export const QUEST_LO = 0.1;
export const QUEST_HI = 0.88;
const cohortOf = (id) => COHORT.findIndex((g) => g.includes(id)) + 1;
export const cohortNow = (gen) => Math.min(gen, COHORT.length);

// 帖子 → 哪个弟子的主线；帖子 → 哪件大目标的哪一步
const ARC_OF = {};
for (const [id, a] of Object.entries(ARCS)) for (const cid of [...(a.beats || []).flat(), a.ends?.a, a.ends?.b, a.bye, a.foe]) if (cid) ARC_OF[cid] = id;
const QUEST_OF = {};
for (const [id, q] of Object.entries(QUESTS)) {
  QUEST_OF[q.start] = { id, step: 'start' };
  q.prep.forEach((c, i) => { QUEST_OF[c] = { id, step: 'prep', i }; });
  q.rounds.forEach(([c, k], i) => { QUEST_OF[c] = { id, step: 'round', i, k }; });
  for (const [r, c] of Object.entries(q.ends)) QUEST_OF[c] = { id, step: 'end', r };
}
export const arcOf = (cid) => ARC_OF[cid] || null;
export const questOf = (cid) => QUEST_OF[cid] || null;
// 主线帖、大目标帖：不进随机牌堆，只由下面排
export const isHeart = (cid) => !!(ARC_OF[cid] || QUEST_OF[cid]);

const MAPS = new WeakMap();
const byId = (cards) => { let m = MAPS.get(cards); if (!m || m.size !== cards.length) { m = new Map(cards.map((c) => [c.id, c])); MAPS.set(cards, m); } return m; };
const num = (id) => [...String(id || '')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// 重开的局（meta.mix 是这一局的号码）：谁先找上门按号码排，不再局局一样。头一局照原来的
const mixRnd = (meta, key) => { let t = (Math.imul(Number(meta.mix), 0x9E3779B1) ^ num(key)) + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mixTo = (meta, ids, vals, id) => vals.slice().sort((a, b) => a - b)[ids.slice().sort((a, b) => mixRnd(meta, a) - mixRnd(meta, b)).indexOf(id)];
// 弟子主线：同一代三个人，谁打头换着来
export function arcAt(meta, id) {
  const a = ARCS[id].at, g = meta?.mix ? COHORT.find((x) => x.includes(id)) : null;
  if (!g) return a;
  const d = mixTo(meta, g, g.map((x) => ARCS[x].at[0]), id) - a[0];
  return a.map((y) => Math.max(1, y + d));
}
// 头几年的江湖熟人（纪长川、滕七、文先生、常顺）：哪一年露头换着来
const EARLY = { lg_ji1: 1, lg_teng1: 2, lg_wen1: 4, lg_chang1: 5 };
export const earlyYear = (meta, id) => (EARLY[id] && meta?.mix ? mixTo(meta, Object.keys(EARLY), Object.values(EARLY), id) : null);

// 旧存档：补上新字段
export function fixHeart(s, meta) {
  if (!meta) return;
  meta.arc ||= {};
  meta.arcBase ||= {};
  meta.questDone ||= [];
  meta.legacy ||= [];
  if (meta.quest === undefined) meta.quest = null;
  if (s && meta.arcBase[s.gen] == null) meta.arcBase[s.gen] = s.clock0 || 0;
}
// 新一代接任：没等到的大目标，至少再留三年；门里刚垮过一回（断炊、众叛、入魔）的，至少再留五年（自动玩：三年的话，接手又垮的有一半垮在这件事上）
export function heartReign(meta, gen, clock0) {
  fixHeart(null, meta);
  meta.arcBase[gen] = clock0;
  const least = clock0 + (['l-0', 'r-0', 'mo'].includes(meta.lastEnd) ? 5 : 3);
  if (meta.quest && meta.quest.due < least) { meta.quest.push = (meta.quest.push || 0) + least - meta.quest.due; meta.quest.due = least; }
}

// ---------- 弟子主线 ----------
// 主线不看原帖的年份、代数、岁数，只看记号和数值
const STRIP = ['year', 'gens', 'gensMax', 'ago', 'dis', 'life', 'fresh'];
const BARE = new WeakMap();
function bare(c, id) {
  let b = BARE.get(c);
  if (!b) {
    const req = Object.fromEntries(Object.entries(c.req || {}).filter(([k]) => !STRIP.includes(k)));
    b = { ...c, who: '', npc: null, once: false, perReign: false, req, also: (c.also || []).filter((x) => x !== id) };
    BARE.set(c, b);
  }
  return b;
}
// 末一回能不能如愿：合计够了；差一步的，最近一回（难关那张）顺着他也算
const wishOk = (st) => st.w >= ARC_WISH || (st.w === ARC_WISH - 1 && st.lw > 0);
const arcOk = (c, id, s, meta) => !!c && eligible(bare(c, id), s, meta);
// 走到第几张了（beats 里最后一张出过的）；-1 是一张都没有
export function arcDone(s, id) {
  const a = ARCS[id];
  let k = -1;
  (a?.beats || []).forEach((b, i) => { if ([].concat(b).some((x) => s.used?.[x])) k = i; });
  return k;
}
const arcSeen = (s, id) => (ARCS[id]?.beats || []).filter((b) => [].concat(b).some((x) => s.used?.[x])).length;
// 这条线上一张是哪年出的
const arcLast = (s, id) => { const a = ARCS[id]; return Math.max(-99, ...[...(a.beats || []).flat(), a.bye, a.foe].map((x) => (s.used?.[x] ? s.lastAt?.[x] ?? -99 : -99))); };
// 心愿合计。旧存档没记过的，照当年批的那句补算
export function arcState(meta, id, cards = null) {
  let st = meta.arc?.[id];
  if (!st) {
    let w = 0;
    if (cards) for (const x of (ARCS[id]?.beats || []).flat()) {
      const p = meta.picks?.[x], c = p && byId(cards).get(x), o = c && optOf(c, p.k);
      if (o) w += o.wish || 0;
    }
    st = (meta.arc ||= {})[id] = { w, end: null };
  }
  return st;
}
function nextBeat(s, meta, id, cards) {
  const a = ARCS[id];
  const C = byId(cards);
  for (let i = arcDone(s, id) + 1; i < a.beats.length; i++) {
    const c = [].concat(a.beats[i]).map((x) => C.get(x)).find((x) => arcOk(x, id, s, meta));
    if (c) return { c, i };
  }
  const st = arcState(meta, id, cards);
  const c = C.get(wishOk(st) ? a.ends.a : a.ends.b);
  return !s.used[a.ends.a] && !s.used[a.ends.b] && arcOk(c, id, s, meta) ? { c, i: a.beats.length, end: true } : null;
}
// 这一季该出谁的主线帖：离开 > 反目 > 往下走的一张（这一代的人在前，谁走得远先出谁）
// 从开山算起第几回摆案头（一年夏、秋两回）
export const deskNo = (s) => absYear(s) * 2 + (s.season === 2 ? 1 : 0);
export function nextArc(s, meta, heirs, cards) {
  fixHeart(s, meta);
  const now = absYear(s);
  const here = new Set(roster(s, meta, heirs).map((d) => d.id));
  const C = byId(cards);
  const list = [];
  const g0 = cohortNow(s.gen);
  for (const [id, a] of Object.entries(ARCS)) {
    const g = cohortOf(id);
    const d = meta.dis?.[id];
    if (!a.beats || g > g0 || id === s.heir.id || (meta.served || []).includes(id) || d?.dead) continue;
    const st = arcState(meta, id, cards), ys = arcAt(meta, id);
    const own = g === g0 ? 1 : 0;
    if (st.foeAt != null && now >= st.foeAt && s.flags[`c_${id}_foe`] && !s.used[a.foe] && arcOk(C.get(a.foe), id, s, meta) && !(s.heldN?.[a.foe] >= 2 && (s.arcSkip?.[id] ?? 0) > deskNo(s))) list.push({ id, c: C.get(a.foe), kind: 2, own, late: now - st.foeAt, step: 'foe' });
    if ((s.arcSkip?.[id] ?? 0) > deskNo(s) && ((s.aff[id] || 0) > -3 || s.heldN?.[a.bye] >= 2)) continue; // 上一季刚摆过、没批
    const base = meta.arcBase[g] ?? meta.arcBase[s.gen] ?? 0;
    if (!here.has(id)) {
      // 还没进门：只有这一代的三个人会来；没收下的、走了的不再来
      const c = C.get([].concat(a.beats[0])[0]);
      if (!own || d?.gone || !heirs[id]?.need || s.flags[heirs[id].need] || !c || s.used[c.id]) continue;
      const due = base + ys[0] - 1;
      if (now >= due && arcOk(c, id, s, meta)) list.push({ id, c, kind: 1, own, late: now - due, step: 'beat', i: 0 });
      continue;
    }
    if ((s.aff[id] || 0) <= -3 && !st.end && !s.used[a.bye] && arcOk(C.get(a.bye), id, s, meta)) { list.push({ id, c: C.get(a.bye), kind: 3, own, late: 0, step: 'bye' }); continue; }
    if (st.end) continue;
    const nb = nextBeat(s, meta, id, cards);
    if (!nb) continue;
    const at = nb.end ? ys[ys.length - 1] + ARC_END_AFTER : ys[nb.i];
    const due = Math.max(base + at - 1, arcLast(s, id) + ARC_GAP);
    if (now >= due) list.push({ id, c: nb.c, kind: 1, own, late: now - due, step: nb.end ? 'end' : 'beat', i: nb.i });
  }
  if (!list.length) return null;
  // 等了一年还没见过面的先来；见过了，谁的事走得远先接着走谁的：三个人轮着来，一代里谁的事都见不着尾
  const rank = (x) => (x.step === 'beat' && !x.i ? (x.late >= 1 ? 9 : 0) : x.i ?? 0);
  list.sort((x, y) => y.kind - x.kind || y.own - x.own || rank(y) - rank(x) || y.late - x.late);
  return list[0];
}
// 案头上那张主线帖的小标：第几回
export function arcTag(s, id, step, heirs) {
  const a = ARCS[id];
  const name = heirs?.[id]?.name || '';
  if (step === 'bye') return { id, name, text: '辞行' };
  if (step === 'foe') return { id, name, text: '回来了' };
  if (step === 'end') return { id, name, text: '末一回' };
  return { id, name, text: `第${cnNum(arcSeen(s, id) + 1)}回`, no: arcSeen(s, id) + 1, total: a.beats.length + 1 };
}
// 名册、传位页用：他想要什么、走到哪了、你和他之间的几件事
export function arcInfo(s, meta, id, cards = null, n = 3) {
  const a = ARCS[id];
  if (!a) return null;
  const st = arcState(meta, id, cards);
  const seen = arcSeen(s, id), last = arcDone(s, id) >= a.beats.length - 1;
  const C = cards ? byId(cards) : null;
  const log = [];
  for (const x of [...a.beats.flat(), a.ends?.a, a.ends?.b, a.bye, a.foe]) {
    const p = x && meta.picks?.[x];
    const c = p && C?.get(x);
    if (p && c && c.id !== [].concat(a.beats[0])[0]) log.push({ y: p.y, when: absYear(s) > p.y ? `${cnP(absYear(s) - p.y)}年前` : '今年早些时候', brief: c.brief || '', label: p.label, by: byWord(p.g, s.gen, p.by) });
  }
  for (const e of meta.dis?.[id]?.deeds || []) log.push({ y: e.y, when: absYear(s) > e.y ? `${cnP(absYear(s) - e.y)}年前` : '今年早些时候', brief: e.brief, label: e.label, by: byWord(e.g, s.gen, 'you') }); // 大事里出过力的
  log.sort((x, y) => x.y - y.y);
  // 还要几回：left 走到末一回，soon 是半路上有一句能提早了结的（阿蘅应了婚事）
  const done = arcDone(s, id), early = C ? a.beats.findIndex((b, i) => i > done && i < a.beats.length - 1 && [].concat(b).some((x) => { const c = C.get(x); return c && optKeys(c).some((k) => optOf(c, k).arcEnd); })) : -1;
  return { want: !st.end && (seen >= (a.wantAt || 2) || st.w >= ARC_WISH) ? a.want : null, hint: st.end ? null : a.hint, seen, total: a.beats.length + 1, left: a.beats.length - done, soon: early > done ? early - done : 0, end: st.end || null, glad: !!st.glad, gap: last && wishOk(st) ? 0 : Math.max(0, ARC_WISH - st.w), last: last || !!st.end, own: cohortOf(id) === cohortNow(s.gen), log: log.slice(-n) };
}
// 庶务、讲道帖用：这条线走到哪了。side 是圆满成哪一种（a 如愿、b 没如愿）
export function arcStage(s, meta, id) {
  const a = ARCS[id], st = meta?.arc?.[id];
  return { seen: a ? arcSeen(s, id) : 0, end: st?.end || null, side: !st?.end ? null : s.used?.[a.ends.a] ? 'a' : s.used?.[a.ends.b] ? 'b' : null }; // 翻脸后又认回来的，两头都不算
}
const near = (aff) => (aff || 0) >= 2;
export const takeText = (id, aff) => ARCS[id]?.take?.[near(aff) ? 'near' : 'far'] || '';
export const passText = (id, aff) => ARCS[id]?.pass?.[near(aff) ? 'near' : 'far'] || '';
export const dieText = (id) => ARCS[id]?.die || '';
export const goneText = (id) => ARCS[id]?.gone || '';
export const sanText = (id) => ARCS[id]?.san || '';
// 亲疏掉到 −3：还有一张辞行帖没出过，就先不走，等你见他一面
export const waitsBye = (s, meta, id, aff) => !!ARCS[id]?.bye && !s.used?.[ARCS[id].bye] && !meta?.arc?.[id]?.end && aff <= -3;

// ---------- 大目标 ----------
// 哪件江湖大事现在不能来：和大目标撞题的
export function worldBlocked(s, meta, w) {
  for (const [id, q] of Object.entries(QUESTS)) {
    const live = meta.quest?.id === id;
    const d = (meta.questDone || []).filter((x) => x.id === id);
    if ((q.avoid || []).includes(w) && (live || d.length)) return true;
    if ((q.wait || []).includes(w) && (live || d[d.length - 1]?.r === 'lose')) return true;
    if ((q.apart || []).includes(w) && (live || d.some((x) => x.g === s.gen))) return true;
  }
  return false;
}
// 这一脉眼下不出的旧帖子（抽牌时整副牌只算一次）
export function hiddenSet(meta) {
  if (!meta?.quest && !meta?.questDone?.length) return [];
  const on = new Set([meta.quest?.id, ...(meta.questDone || []).map((x) => x.id)]);
  return [...[...on].flatMap((id) => QUESTS[id]?.hide || []), ...(meta.questDone || []).flatMap((x) => QUESTS[x.id]?.hideEnd?.[x.r] || [])];
}
function pickQuest(s, meta, rng, cards) {
  const C = byId(cards);
  const now = absYear(s);
  const done = meta.questDone;
  // after：这件江湖大事先来过了，头一回的就不再开（帖子按头一回写的）；avoid：来过就再也不开
  const okW = (q) => !(q.avoid || []).some((w) => (meta.worldDone || []).includes(w)) && !(q.apart || []).some((w) => (meta.worldGen || {})[w] === s.gen);
  const all = Object.entries(QUESTS).filter(([, q]) => (meta.gens || 0) >= q.gens && okW(q) && C.has(q.start) && q.rounds.every(([c]) => C.has(c)));
  let list = done.filter((d) => d.g === s.gen).length < QUEST_PER_REIGN ? all.filter(([id, q]) => !done.some((d) => d.id === id) && !(q.after || []).some((w) => (meta.worldDone || []).includes(w))) : [];
  if (!list.length) list = all.filter(([id, q]) => q.repeat && done.some((d) => d.id === id) && !done.some((d) => d.id === id && now - d.at < 10));
  if (!list.length) return null;
  let x = rng() * list.reduce((a, [, q]) => a + (q.w || 1), 0);
  for (const [id, q] of list) { x -= q.w || 1; if (x < 0) return id; }
  return list[list.length - 1][0];
}
// 三样准备眼下的数：弟子、亲疏、屋子要看门里的情形，记在 s.qs 里给 odds 用（odds 拿不到 meta）
export function questSnap(s, meta, heirs) {
  const ros = roster(s, meta, heirs);
  const pow = ros.map((d) => ({ d, n: d.realm * 100 + Math.min(100, d.x) })).sort((a, b) => b.n - a.n);
  const top = pow[0]?.d;
  const wai = Math.min(60, s.v.p), top2 = (i) => pow[i]?.n ?? wai; // 内门缺人的位子从外门里挑：人越多，越挑得出能打的
  s.qs = {
    dis: (top2(0) + top2(1)) / 2,
    tie: ros.reduce((a, d) => a + d.tie, 0),
    gate: bldLv(meta, 'gate'),
    T: (s.turn || 0) + Math.max(0, (meta.quest?.due ?? 0) - absYear(s)), // 到期那年是在位第几年
    bld: Object.keys(BLD).reduce((a, k) => a + bldLv(meta, k), 0),
    pts: { ...(meta.quest?.pts || {}) },
    d1: top ? { id: top.id, name: top.name, she: !!top.she } : null,
  };
  return s.qs;
}
// 掌门这一样：破一个境界另加 28 点（把握 +10%）。原来炼气满一百和筑基零是同一个数，破了境把握一点不动
const ME_STEP = 128;
export function pillarNow(s, k) {
  if (k === 'me') return s.realm * ME_STEP + Math.min(100, s.x);
  return k in s.v ? s.v[k] : s.qs?.[k] || 0;
}
// 正好五成把握要多少
const pillarMid = (s, k) => {
  const P = PILLARS[k];
  return P.grow ? Math.min(P.growMax, P.mid + P.grow * (k === 'me' ? s.qs?.T ?? s.turn ?? 0 : (s.gen || 1) - 1)) : P.mid;
};
// 一样准备到了 v 这么多，有几成把握
const oddsAt = (s, k, v) => Math.max(QUEST_LO, Math.min(QUEST_HI, 0.5 + (v - pillarMid(s, k)) / PILLARS[k].span + PREP_PT * (s.qs?.pts?.[k] || 0)));
export const questFull = (s, k) => !!PILLARS[k] && oddsAt(s, k, pillarNow(s, k)) >= QUEST_HI; // 到顶了，再多也不涨
// 一样准备眼下几成把握
export function questOdds(s, k, bold = false) {
  const P = PILLARS[k];
  if (!P) return 0.5;
  const p = oddsAt(s, k, pillarNow(s, k)) - (bold ? BOLD_ODDS : 0);
  return Math.round(Math.max(0.05, p) * 100) / 100;
}
const lvText = (n) => `${n === 2 ? '两' : cnNum(n)}层`;
// 还差多少，写给玩家看：不到五成写五成要多少，过了五成写八成要多少（先前的准备算进去）；差得太远就只写再多一成要多少
function needText(s, k) {
  const P = PILLARS[k], shown = Math.round(questOdds(s, k) * 10); // 界面上四舍五入写成几成
  if (questFull(s, k)) return '。到顶了';
  if (k === 'tie' || shown >= 8) return '';
  const need = (g) => Math.max(1, Math.ceil(pillarMid(s, k) + (g / 10 - 0.55 - PREP_PT * (s.qs?.pts?.[k] || 0)) * P.span - 1e-9));
  let goal = shown < 5 ? 5 : 8;
  if (need(goal) - pillarNow(s, k) > P.span * 0.3) goal = shown + 1;
  const n = need(goal);
  if (n > (P.max ?? Infinity)) return '';
  const step = k === 'me' ? ME_STEP : 100;
  let r = Math.min(REALMS.length - 1, Math.floor(n / step)), x = n - r * step;
  if (x > 100) { r = Math.min(REALMS.length - 1, r + 1); x = 0; }
  const t = k === 'l' ? `${n * 10}灵石` : k === 'p' ? `${n}人` : k === 'gate' || k === 'bld' ? lvText(n) : k === 'me' || k === 'dis' ? `${k === 'dis' ? '两人平均' : ''}${REALMS[r].name}${x ? `、修为${x}` : ''}` : n;
  // 屋子一层一层修、境界一层一层破，够得着的那个数往往不止想要的那几成：照那个数实际有的写（盲玩：“一层五成，却写六成要两层”，两层其实是七成）
  return `。${cnP(Math.round(oddsAt(s, k, k === 'me' || k === 'dis' ? r * step + x : n) * 10))}成把握要${t}`;
}
// 眼下是多少，写给玩家看
function nowText(s, meta, heirs, k) {
  if (k === 'dis') {
    const top = roster(s, meta, heirs).map((d) => ({ d, n: d.realm * 100 + Math.min(100, d.x) })).sort((a, b) => b.n - a.n).slice(0, 2);
    return top.length ? `眼下：${top.map(({ d }) => `${d.name}${REALMS[d.realm].name}${Math.floor(d.x)}`).join('、')}${top.length < 2 ? '，另一个从外门里挑' : ''}` : '眼下：没有内门弟子，只能从外门里挑';
  }
  if (k === 'me') return `眼下：${REALMS[s.realm].name}、修为${Math.floor(s.x)}`;
  const v = pillarNow(s, k);
  if (k === 'l') return v < 0 ? `眼下：欠着${-v * 10}灵石` : `眼下：${v * 10}灵石`;
  if (k === 'p') return `眼下：${v}人`;
  if (k === 'gate') return `眼下：${v ? `修了${lvText(v)}` : (s.qs?.pts?.gate || 0) > 0 ? '门墙加厚过，还没起层' : '一层没修'}`;
  if (k === 'bld') return `眼下：${v ? `一共${lvText(v)}` : '一处没修'}`;
  if (k === 'tie') return `眼下：${roster(s, meta, heirs).map((d) => `${d.name}${tieWord(d.tie)}`).join('、') || '门里没有内门弟子'}`;
  return `眼下：${v}`;
}
// 给界面：案头顶上那一行、点开的说明
export function questView(s, meta, heirs) {
  const Q = meta?.quest;
  const q = Q && QUESTS[Q.id];
  if (!q || !Q.told) return null;
  questSnap(s, meta, heirs);
  return {
    id: Q.id, name: q.name, short: q.short || q.name, left: Math.max(0, Q.due - absYear(s)), due: Q.due, old: Q.g < s.gen, push: Q.push || 0,
    pillars: q.rounds.map(([, k]) => ({ k, name: PILLARS[k].name, tip: PILLARS[k].tip, now: nowText(s, meta, heirs, k) + needText(s, k), odds: questOdds(s, k), pts: Q.pts?.[k] || 0, per: PREP_PT })),
  };
}
// 闭关 years 年会不会撞上到期那年：撞上就在到期那年开春叫你出关，返回实际能闭几年（不撞返回 null）
export function questCut(s, meta, years) {
  const Q = meta?.quest;
  if (!Q?.told) return null;
  const left = Q.due - absYear(s);
  return left < years ? { years: Math.max(1, left), name: QUESTS[Q.id].name } : null;
}
export const questDue = (s, meta) => !!meta?.quest?.told && absYear(s) >= meta.quest.due;
export function questName(meta) { return QUESTS[meta?.quest?.id]?.name || ''; }
// 眼下的大事要看哪几处屋子（开年动土帖用）
export function questWants(meta) {
  const q = meta?.quest?.told && QUESTS[meta.quest.id];
  if (!q) return [];
  const ks = q.rounds.map(([, k]) => k);
  return ks.includes('bld') ? Object.keys(BLD) : ks.includes('gate') ? ['gate'] : [];
}

// 这一季有没有大目标的帖子：开头帖（夏）、两张准备帖、到期那年开春三场
export function nextQuest(s, meta, heirs, cards, rng) {
  fixHeart(s, meta);
  const C = byId(cards);
  const now = absYear(s);
  const Q = meta.quest;
  if (!Q) {
    if (s.season !== 1) return null;
    if (now < (meta.questNext ?? QUEST_FROM) || lifeLeft(s) < 7) return null;
    const id = pickQuest(s, meta, rng, cards);
    if (!id) return null;
    const dur = Math.max(QUEST_MIN, Math.min(QUEST_MAX, Math.floor(lifeLeft(s) * QUEST_LIFE)) - Math.floor(rng() * 2));
    meta.quest = { id, at: now, due: now + dur, dur, g: s.gen, pts: {}, wins: 0, round: 0, p: 0, told: false, again: meta.questDone.some((d) => d.id === id) };
    if (meta.worldNext != null && Math.abs(meta.worldNext - meta.quest.due) <= 1) meta.worldNext = meta.quest.due + 2;
    return C.get(QUESTS[id].start);
  }
  const q = QUESTS[Q.id];
  if (!q) { meta.quest = null; return null; }
  if (!Q.told) return s.season >= 1 ? C.get(q.start) : null;
  // 三场连着打；断在半道（关了页面）的，下一季接着打
  if (now >= Q.due) return C.get(Q.round < 3 ? q.rounds[Q.round][0] : q.ends[questResult(meta)]);
  const at = [Q.at + Math.round(Q.dur * 0.35), Q.at + Math.round(Q.dur * 0.75)];
  if (Q.p < 2 && s.season >= 1 && now >= at[Q.p]) return C.get(q.prep[Q.p]) || null;
  return null;
}
// 大目标的帖子摆上案头前：填年数、最强的弟子，三场的批语标上看哪一样
export function dressQuest(s, meta, c) {
  const Q = QUEST_OF[c.id];
  if (!Q || !meta?.quest) return c;
  const d1 = s.qs?.d1;
  const src = Q.step === 'start' && meta.quest.again && c.again ? { ...c, ...c.again } : c;
  let js = JSON.stringify(src);
  if (js.includes('{')) js = js.replaceAll('{qn}', cnNum(Math.max(1, meta.quest.due - absYear(s)))).replaceAll('{d1}', d1 ? d1.name : '外门大弟子').replaceAll('{ta1}', d1?.she ? '她' : '他');
  const card = JSON.parse(js);
  delete card.again;
  if (d1) for (const k of optKeys(src)) { const raw = JSON.stringify(optOf(src, k) || ''), o = optOf(card, k); if (o && (raw.includes('{d1}') || raw.includes('{ta1}'))) o.d1 = 1; } // 写到这位弟子的批语：批了，名册的往事里记一笔（engine.js 的 seal）
  const swap = (o) => {
    for (const k of ['aff', 'dx', 'fate']) if (o[k] && 'd1' in o[k]) {
      const { d1: v, ...rest } = o[k];
      if (d1) rest[d1.id] = v;
      else if (k === 'fate' && !((o.fx?.p || 0) < 0)) o.fx = { ...(o.fx || {}), p: (o.fx?.p || 0) - 1 };
      if (Object.keys(rest).length) o[k] = rest; else delete o[k];
    }
  };
  if (Q.step === 'round' && meta.quest.sac) {
    const [left, right, ...more] = optKeys(card).map((k) => optOf(card, k)).filter((o) => !(o.win && !o.fail));
    if (left && right) { card.left = left; card.right = right; card.more = more; }
  }
  for (const k of optKeys(card)) { const o = optOf(card, k); if (!o) continue; swap(o); if (Q.step === 'round' && o.win && o.fail) o.qk = Q.k; }
  card.quest = { id: Q.id, name: QUESTS[Q.id].name, step: Q.step, ...(Q.step === 'round' ? { i: Q.i, k: Q.k, pillar: PILLARS[Q.k].name } : {}), ...(Q.r ? { r: Q.r } : {}) };
  return card;
}
// 三场打完接哪张结果帖
export const questResult = (meta) => { const w = meta?.quest?.wins || 0; return w >= 2 ? 'win' : w === 1 ? 'mid' : 'lose'; };
export const questSkip = (meta, cid) => { const Q = QUEST_OF[cid]; return !!Q && Q.step === 'end' && (meta?.quest?.id !== Q.id || Q.r !== questResult(meta)); };

// ---------- 批完以后 ----------
// 主线帖：记心愿、结局、翻脸；大目标帖：记准备点、过没过、结果。返回给界面看的一小段
// 收尾那句批下去，他如不如愿：末一回来的是如愿那张，批的又没拧着他（aff 不减，deck.js 的 NUM 里也没写 sad）；半路就圆满的（阿蘅出嫁，两间学堂并成一间）就是如愿。说不上的返回 null
export function gladOf(c, opt) {
  const id = ARC_OF[c?.id], a = ARCS[id];
  if (!id || !opt?.arcEnd) return null;
  if (c.id === a.ends?.a) return (opt.aff?.[id] ?? 0) >= 0 && !opt.sad;
  return (a.beats || []).flat().includes(c.id) ? true : null;
}
export function heartAfter(s, meta, heirs, c, opt, failed, by) {
  if (!meta) return null;
  const now = absYear(s);
  const id = ARC_OF[c.id];
  let out = null;
  if (id) {
    const st = arcState(meta, id);
    const w = (failed && opt.fail?.wish !== undefined ? opt.fail.wish : opt.wish) || 0;
    st.w += w;
    if (w || (ARCS[id].beats || []).slice(-1).flat().includes(c.id)) st.lw = w; // 最近一回是近了还是远了
    if (opt.arcEnd) {
      st.end = opt.arcEnd; st.endAt = now;
      if (gladOf(c, opt)) st.glad = true;
    }
    if ([].concat(opt.set || []).includes(`c_${id}_foe`)) st.foeAt = now + FOE_YEARS[0] + (num(id + now) % (FOE_YEARS[1] - FOE_YEARS[0] + 1));
    if (opt.fate?.[id] === 'back') st.foeAt = null;
    out = { arc: id, name: heirs?.[id]?.name || '', she: !!heirs?.[id]?.she, wish: w, end: opt.arcEnd || null, glad: !!(opt.arcEnd && st.glad) };
  }
  const Q = QUEST_OF[c.id];
  if (Q && meta.quest?.id === Q.id) {
    const M = meta.quest;
    for (const [k, v] of Object.entries(opt.prep || {})) M.pts[k] = (M.pts[k] || 0) + v;
    if (opt.prep && Q.step !== 'round') out = { quest: Q.id, prep: opt.prep };
    if (Q.step === 'start') M.told = true;
    if (Q.step === 'prep') M.p = Math.max(M.p, Q.i + 1);
    if (Q.step === 'round') {
      const ok = !!opt.win && !failed;
      M.round = Q.i + 1;
      if (ok) M.wins += 1;
      if (opt.win && !opt.fail) M.sac = true; // 一定过的那句，三场只能用一回
      (M.log ||= []).push({ k: Q.k, ok });
      out = { quest: Q.id, name: QUESTS[Q.id].name, round: Q.i + 1, ok, wins: M.wins, last: Q.i === 2, r: Q.i === 2 ? questResult(meta) : null };
    }
    if (Q.step === 'end') {
      const r = questResult(meta);
      s.flags[`c_q_${Q.id}_${r}`] = true;
      if (s.seeds) s.seeds[`@c_q_${Q.id}_${r}`] = { at: now };
      (s.why ||= {})[`c_q_${Q.id}_${r}`] = { at: now, label: opt.label, gen: s.gen, by };
      meta.questDone.push({ id: Q.id, r, at: now, g: s.gen, wins: M.wins });
      meta.questNext = now + QUEST_REST + (num(Q.id + now) % 3);
      meta.quest = null;
    }
  }
  if (opt.legacy && (!opt.legacy.glad || out?.glad)) { // glad：如了愿才有
    const L = opt.legacy;
    // 同一样好处已经有两份了：先排着，前头的到了年头再接上
    const two = legacyNow(s, meta).filter((e) => e.k === L.k && e.v >= L.v), cur = two.length >= LEGACY_MAX, more = cur ? Math.max(0, now + L.years - Math.min(...two.map((e) => e.till))) : 0;
    meta.legacy.push({ name: L.name, k: L.k, v: L.v, till: now + L.years, line: fillPrev(meta, L.line), who: id ? heirs?.[id]?.name || '' : '', g: s.gen });
    out = { ...(out || {}), legacy: { name: L.name, line: fillPrev(meta, L.line), ...(cur ? { same: two.map((e) => e.name), more, now: { [L.k]: L.v * LEGACY_NOW } } : {}) } };
  }
  return out;
}
// 每年的余泽：还没过期的，按项加起来
export const LEGACY_MAX = 2;
export const LEGACY_NOW = 5; // 第三份起先排着，当场另折五年的给（盲玩：“好几年的主线做完，写着先排着，正动情的时候被泼一盆冷水”）
export function legacyNow(s, meta) {
  const now = absYear(s);
  const by = {};
  // 同一样好处最多算两份，拣厚的、年头长的（攒多了门派就散不掉了，2026-12-22；一份改两份，2026-12-25）
  for (const e of meta?.legacy || []) if (e.till > now) (by[e.k] ||= []).push(e);
  return Object.values(by).flatMap((L) => L.sort((a, b) => b.v - a.v || b.till - a.till).slice(0, LEGACY_MAX));
}
