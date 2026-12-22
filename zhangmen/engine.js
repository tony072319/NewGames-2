// 《掌门》规则。不碰浏览器，随机数可注入，方便自动模拟。
//
// 一年四季，每季一张案头（见下面“案头”一节）。下面是旧的说明，日常帖和故事帖现在都是案头上的“要事”：
//   春：案头两张日常帖（闭关、讲道、下山、理事、炼丹），挑一张亲自批，决定这一年主要干什么；
//   夏、秋：要紧的年份再来两件事，常常接着春天那件事（闭关时有人上门，下山路上出事）。两张挑一张，另一张交执事；
//   冬：最后一张帖子背面写这一年。太平年只批春天那张，或者几年一晃而过（照旧做去年那件事）。
// 修为圆满后有人来问何时渡劫；准备（道心、破境丹、护法）写在帖子上。去渡劫，这一年剩下的就是三道劫。
// 会要掌门命的：寿尽、渡劫失败、道心崩了入魔、某件冒险的事里遭难。弟子走光，青崖派就散了。
import { CHORES, FOLK_M, FOLK_F } from './chores.js';
import { NAMED_OK } from './chores-arc.js';
import { NY_BUILD_OPEN, NY_BUILD_HEART, ASK_RE } from './sys-text.js';
import { ZHUAN } from './story/zhuan.js';
import { XIANBI } from './story/xianbi.js';
import { HEIRS_G2 } from './dis/g2.js';
import { HEIRS_G3 } from './dis/g3.js';
import { HEIRS_G4 } from './dis/g4.js';
import { ARCS, arcInfo, arcOf, arcState, arcTag, dieText, sanText, dressQuest, fixHeart, goneText, heartAfter, heartReign, hiddenSet, isHeart, legacyNow, nextArc, nextQuest, questCut, questDue, questOdds, questOf, questSkip, questSnap, questWants, arcStage, waitsBye, worldBlocked } from './heart.js';
export { ARCS, PILLARS, PREP_PT, QUESTS, pillarNow, arcInfo, arcOf, arcTag, isHeart, legacyNow, passText, questCut, questName, questOdds, questOf, questView, sanText, takeText } from './heart.js';

export const METERS = [
  { key: 'l', name: '灵石' },
  { key: 'p', name: '弟子' },
  { key: 'm', name: '名声' },
  { key: 'd', name: '道心' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1.6 }, // 2026-12-22 原 1：第一次破境提前到第六到八年（作者批）
  // 2026-12-19 缩短在位（作者同意）：寿元 90/120/150 → 75/95/110，修炼速度约乘 1.5 补回飞升率
  { name: '筑基', life: 75, rate: 0.78 }, // 2026-12-22 筑基以上放慢一成到一成半（0.84/0.365/0.256 → 0.78/0.335/0.215），抵掉炼气提速省下的年头； 原 90、0.55；同日灵石收紧后再加约 5%（0.8→0.84。加一成全知飞升 18%，不加 7%）
  { name: '金丹', life: 95, rate: 0.335 }, // 0.35→0.365 同上； // 原 120、0.23（更早0.3）；金丹、元婴修得更慢，寿数开始卡人（见 design/plan-numbers.md 实施记录）
  { name: '元婴', life: 110, rate: 0.215 }, // 0.245→0.256 同上； // 原 150、0.16（更早0.195→0.15→0.16，见实施记录五）
];
// 宗门里有名有姓、可能接班的弟子。卡牌的 who 以这些名字开头时，该弟子当了掌门或已故就不再出现。
// 第二代以后进门的新弟子（dis/g*.js，2026-12-18）也按名字认
export const NPC = { 沈砚: 'shen', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 谢孤: 'xie', 松月: 'song',
  ...Object.fromEntries(Object.entries({ ...HEIRS_G2, ...HEIRS_G3, ...HEIRS_G4 }).map(([id, h]) => [h.name, id])) };
const NPC_IDS = Object.values(NPC);
// 传给下一代的记号：欠债、结仇、盟约、旧人旧事
export const CARRY = ['loan', 'refused_ty', 'vassal', 'ty_war', 'ty_won', 'fox', 'zu_alive', 'search_zu', 'lied_xueyi', 'gave_xueyi', 'kept_genius', 'deeds', 'heng_wed', 'shen_gone'];

const RECENT = 12; // 最近出过的卡，暂不重复
export const AGING_FROM = 30; // 在位第 AGING_FROM 年起，每年的事都更重一点
export const AGING_STEP = 0.01;
export const SENSE_START = 3;
export const SENSE_PER_REALM = 2;
// 成败：普通批语也有小概率办砸；冒险的批语底数低。实际把握看掌门自身：
// fight 打斗看境界和修为，talk 交涉看名声，money 钱事看灵石，people 用人看弟子多少，mind 心性看境界和道心。
// 2026-12-20 数值：作者“几成把握不能多半都判成功，要结合数值”。底数 0.88→0.8，收益越大越难；
// 相关那一项高于中间加得多（到顶 +ODDS_UP），低于中间扣得少（到底 −ODDS_DOWN），普通批语不低于 ODDS_FLOOR——
// 不然“数值一低、把握跟着低、办砸更多、数值更低”成死循环。渡劫另算（oddsTrial），不动。详见 design/balance/rules.md
export const BASE_ODDS = 0.8;
export const OLD_BASE = 0.88; // 写手按 0.88 定的 fail.odds：换算到新底数时减 OWN_SHIFT
export const OWN_SHIFT = 0.065;
export const ODDS_UP = 0.4;
export const ODDS_DOWN = 0.2;
export const ODDS_FLOOR = 0.5;
export const GAIN_FREE = 4; // 收益点（灵石/2 + 弟子×2 + 名声 + 道心 + 修为/2，只算加的）超过这个
export const GAIN_ODDS = 0.015; // 每多一点，把握少这么多
export const GAIN_ODDS_MAX = 0.2;
export const RISKY_BELOW = 0.8;
export const FAIL_SCALE = 0.8;
// 门派开销：弟子要吃饭（每 UPKEEP 个弟子一年一份灵石），山下香火看名声。灵石一份显示成十块。
export const UPKEEP = 15;
export const RISE_NOTE = ['', '\n\n往后门里的屋子能修到二层；山下的人、别的门派，看青崖的眼光也要变了，会有新的人上门。', '\n\n屋子能修到三层了。你成了一方宗师，找上门来的事，比从前大得多。', '\n\n元婴的寿数长得看不到头。认得你小时候的人，一个个都没了。'];
// 好心的后账：亲手批了仁厚的批语、却一样都没付（只加不扣），记一笔；过几年有人找上门
export const KIND_DELAY = [3, 6]; // 几年后到期
export const KIND_BASE = 2; // 每笔先扣这么多（二十灵石）
export const KIND_PCT = 0.05; // 再扣库存的百分之五（原百分之三：越有钱，白拿的好心后账越重）
const freeKind = (o) => o?.dao === 'ren' && !Object.values(o.fx || {}).some((v) => v < 0);
function owe(s) {
  const n = (s.kindN = (s.kindN || 0) + 1);
  (s.owe ||= []).push(s.turn + KIND_DELAY[0] + (n % (KIND_DELAY[1] - KIND_DELAY[0] + 1)));
}
export const oweDue = (s, turn = s.turn) => (s.owe || []).filter((t) => t <= turn).length;
export const oweCost = (s, n) => (n ? n * KIND_BASE + Math.ceil(Math.max(0, s.v.l) * KIND_PCT * n) : 0);
export const HOARD = 50; // 库里过五百，多出的每年花掉一成五（原一千→七百。2026-12-19：钱多得好心批语等于白送，降线；同时藏经阁三层降价、修炼加快一成补回全知飞升，见实施记录七）
// 换代时留下的弟子：寿终正寝最稳（原0.88，2026-12-17 改0.8），入魔、众叛、逼宫最伤；剩不到 FALL_BELOW 人，门就散了
export const KEEP = { up: 1.05, old: 0.74, jie: 0.75, mo: 0.6, 'r-0': 0.5, 'r-100': 0.6 }; // up、old 2026-12-22 原 1.15、0.8：庶务减半后二代以后太好活，换代时多走几个
export const FALL_BELOW = 1; // 作者 2026-12-17：弟子走光（0 人）门才散。原 25（更早 20、15）
// 换代分家（作者 2026-12-16：常人三四代散门）。老掌门一走就算，算在散门线之前：
// 机会 = 底数 + 走得不好（入魔、被逐、渡劫死）+ 门里没有和你亲的弟子；有亲近弟子（关系2以上）、执事在候选里、门规、库里有钱都能压一压。
// 开山祖师走时门人念旧，机会小些。分走的人占 SPLIT_CUT 之间。
// 2026-12-17：分家不再直接散门，改成带走大半人（SPLIT_BASE 0.2→0.4，SPLIT_CUT 三到五成→五到八成），人剩得少，下一代靠“人心惶惶”一路掉到 0。
export const SPLIT_BASE = 0.4;
export const SPLIT_BAD = 0.2;
export const SPLIT_COLD = 0.15;
export const SPLIT_WARM = 0.1;
export const SPLIT_STEW = 0.12;
export const SPLIT_RULE = 0.15; // 门规
export const SPLIT_RICH = 0.15; // 库里每个弟子摊得到 RICH_PER 份（一份十灵石）以上：钱能留人
export const RICH_PER = 2;
export const SPLIT_FOUNDER = 0.25;
export const SPLIT_CUT = [0.5, 0.8]; // 原0.3–0.55（更早0.3–0.45）
const BAD_END = ['mo', 'r-0', 'r-100', 'jie'];
export function splitOdds(s, best, stew, end = s.over) {
  const rich = s.v.l >= Math.max(1, s.v.p) * RICH_PER;
  return clamp(SPLIT_BASE - (s.gen === 1 ? SPLIT_FOUNDER : 0) + (BAD_END.includes(end) ? SPLIT_BAD : 0) + (best <= 0 ? SPLIT_COLD : 0) - (best >= 2 ? SPLIT_WARM : 0)
    - (stew ? SPLIT_STEW : 0) - ((s.relics || []).includes('mengui') ? SPLIT_RULE : 0) - (rich ? SPLIT_RICH : 0), 0, 0.9);
}
export const REC_BIG = 1 / 6; // 开春拜师：一大群孩子那张（recruit）占几成春天（见 pickChores）
// 2026-12-20 作者：“不能因为交给执事太多就惩罚。”原来一年亲手批庶务不满三件再走 5%（CHORE_MIN / NEGLECT）、
// 亲手批不满六件有机会再走两人（LOOSE / looseRisk），都去掉。交给执事的代价改成看得见的：执事只挑中规中矩的批语（stewChoose）。
// 四项见底（作者 2026-12-20：“每个到 0 门派都输”）：弟子、灵石、名声、道心任何一项到 0，门派散，这一脉到此为止。
// 弟子到 0 当场散。灵石、名声、道心到 0 先报警，到期那个年底还是 0 才散：春夏秋到 0，期限是当年年底；冬天、闭关里到 0，期限是第二年年底。
export const ZERO_KEYS = ['l', 'm', 'd'];
export const SAN_OF = { p: 'san', l: 'san-l', m: 'san-m', d: 'san-d' };
export const isSan = (o) => o === 'san' || String(o || '').startsWith('san-');
// 四项低了互相牵连（原有：库空发不出月例 → 走人、名声−2、道心−1；名声低 → 没人拜师、香火少；道心低于30 → 流失×1.5、修炼慢）
export const FAME_LOW = 15; // 名声低于这个：弟子嫌门派丢人，流失再×FAME_LOW_TURN；香火只剩一半
export const FAME_LOW_TURN = 1.3;
export const D_LOW = 20; // 道心低于这个：掌门心神不定，批语把握再−D_LOW_ODDS（渡劫不算）
export const D_LOW_ODDS = 0.05;
export const TURNOVER = 0.1; // 人总会走：每年学成、年老下山的比例（原0.07；2026-12-17 人走得更快 0.085；2026-12-22 见底有了救急帖，补回散门 0.1）
// 人心惶惶（作者 2026-12-17：0 人才散，但人要走得快）：门里少于 PANIC_BELOW 人，每年再走 PANIC_RATE（至少 1 人），也没人来拜师。
// 没有这一条，人少了月例便宜、库里有钱，门会吊在十几个人上不死不活。
export const TURN_DLOW = 1.5; // 道心低于30，流失×这个
export const TURN_DHIGH = 0.7; // 道心高于70，流失×这个
export const MENGUI_TURN = 0.6; // 门规：流失×这个
export const PANIC_BELOW = 14; // 原 15：2026-12-20 文字和人数对不上的“弟子+”改掉以后（要事里净少约 56 人），常人四代内散 74%，降一人回到 62%
export const PANIC_RATE = 0.2; // 原 0.25：2026-12-19 钱收紧、常人少选仁厚以后人掉得多，四代内散到 70% 以上，松一点
export const PANIC_MIN = 2; // 每年至少走两个
// 观望期（2026-12-18 盲玩：二代接手头一年 14→7，按常识批也掉一半）：新掌门在位头 WATCH_YEARS 年，门里还在看新掌门，
// 人心惶惶那条不算、名声够照样有人来拜师。交接时分家、不服走的人已经扣进开局人数，头一年再按惶惶扣一回，等于一件事罚两遍，
// 新手还没摸清门道就垮了。第二年起照常：观望期里要把人收到 PANIC_BELOW 以上。
export const WATCH_YEARS = 1;
export const watching = (s) => (s.turn || 0) < WATCH_YEARS;
export const panicN = (s) => (!watching(s) && s.v.p > 0 && s.v.p < PANIC_BELOW ? Math.min(s.v.p, Math.max(PANIC_MIN, Math.round(s.v.p * PANIC_RATE))) : 0);
// 每季结账：弟子的月例、名声换来的香火、灵田的收成、屋子的修缮
export const SALARY = 0.06; // 每个弟子每季的月例（份，一份十灵石）
export const SHORT_RATE = 0.06; // 发不出月例那一季走掉的比例
export const shortN = (p) => Math.max(1, Math.round(p * SHORT_RATE));
export const INCENSE = 0.035; // 每点名声每季的香火
export const FIELD_IN = 1.5; // 灵田每层每季收成
export const REPAIR = 0.3; // 每层屋子每季的修缮
export const INCENSE_REALM = 0.4; // 掌门境界每高一层，每季多收的香火
export const bldSum = (meta) => Object.values(meta?.bld || {}).reduce((a, b) => a + b, 0);
export const pillCost = (meta, s = null) => Math.round(PILL_COST * (1 + PILL_REALM * (s?.realm ?? meta?.realmNow ?? 0)) * (1 - 0.15 * bldLv(meta, 'dan')));
export const PILL_REALM = 0.5; // 境界每高一层，破境丹贵五成（炼气350、筑基525、金丹700、元婴875）
export const PILL_PASS = 1;
export const PILL_TOX = 2; // 丹毒：服一颗破境丹渡劫，道心−2（2026-12-19：渡劫回回带丹等于不用选，给用丹一点代价）
export const PILL_MAX = 2; // 身上最多揣两颗；传给下一代最多一颗
// 名声不经营，淡回到这里：门大、境界高，底子就高
// 前任余荫（2026-12-21 数值）：新掌门接任头几年，山下还认前任的名头——香火里的境界加成、名声的底子按前任境界算，每年淡 LEGACY_FADE 层，
// 淡到新掌门自己的境界为止。前任修得越高（会玩的一脉），新掌门接得越稳；不然元婴传给炼气，香火一下少一截、名声往下掉，二三代头几年断炊、没人拜师。
export const SECT_L = 1; // 换代时库里留下的比例（2026-12-21 数值第四轮 0.8→1：家底整份传下去，二三代头几年少断炊）
export const LEGACY_FADE = 0.1;
export const legacyRealm = (s) => Math.max(s.realm || 0, (s.legacyR || 0) - (s.turn || 0) * LEGACY_FADE);
export const fameHome = (s) => Math.round(20 + Math.min(s.v.p, 60) / 5 + legacyRealm(s) * 8);
// 道心定修为：心不静，修不动
export const D_MUL = [0.5, 0.7]; // 道心0时×0.5，100时×1.2（原0.7–1.15；更早0.6–1.3）。2026-12-17：道心高的修得快一点，低的慢一点
export const dMul = (s) => D_MUL[0] + D_MUL[1] * clamp(s.v.d, 0, 100) / 100;
export function seasonFlow(s, meta) {
  return { 香火: (s.v.m * INCENSE + legacyRealm(s) * INCENSE_REALM) * (s.v.m < FAME_LOW ? 0.5 : 1), 月例: -s.v.p * SALARY * (1 + s.v.p / 100) * (relicCost(s, 'mengui') ? MENGUI_PAY : 1), 灵田: FIELD_IN * bldLv(meta, 'field'), 修缮: -REPAIR * bldSum(meta) };
}
function settleSeason(s, meta) {
  const f = seasonFlow(s, meta);
  const net = Object.values(f).reduce((a, b) => a + b, 0) + (s.lAcc || 0);
  const whole = Math.trunc(net);
  s.lAcc = net - whole;
  const short = s.v.l + whole < 0;
  apply(s, { l: whole });
  const L = s.log;
  const acc = L ? (L.flow ||= {}) : {};
  for (const [k, v] of Object.entries(f)) acc[k] = (acc[k] || 0) + v;
  s.flowLast = Object.fromEntries(Object.entries(f).filter(([, v]) => Math.abs(v) >= 0.05).map(([k, v]) => [k, Math.round(v * 10)]));
  s.flowShort = 0;
  if (short) {
    // 发不出月例：人心散，名声也坏
    const n = shortN(s.v.p);
    pTag(s, 'short', apply(s, { p: -n, d: -1, m: -2 }).p);
    s.flowShort = n;
    L?.notes.push(`库里发不出月例，${n}个弟子下了山，山下也传开了。`);
  }
  if (s.v.p > 0) zeroWatch(s);
}
export const INCOME = (m) => 3 + Math.floor(m / 25);
export const RECRUIT = 27; // 名声低于这个，来拜师的人少（只用在提示文字里；实际人数见 recruitRate）
// 2026-12-20 数值：原来名声过 27 隔年一人、过 60 每年一人、不到 27 一个不来——名声一掉弟子就先崩。
// 改成逐步变：每年来 (名声−REC_M0)/REC_SPAN 人（最多 REC_MAX），再乘“养得起”：库里够 REC_PAY_YEARS 年月例算 1，
// 少了按比例减（最少 REC_GOLD_MIN），多了最多 REC_GOLD_MAX。库空、人心惶惶照旧没人来。
export const REC_M0 = 0;
export const REC_SPAN = 30;
export const REC_MAX = 1.8;
export const REC_PAY_YEARS = 2;
export const REC_GOLD_MIN = 0.3;
export const REC_GOLD_MAX = 1.25;
export const FAME_HOME = 30; // 名声不经营，一年年淡回这里
export const START = { l: 60, p: 37, m: 40, d: 60 };
const CAP = { l: 999, p: 300, m: 100, d: 100 };
const SEASON = ['春', '夏', '秋'];
export const seasonName = (i) => SEASON[i] || '冬';

// ---------- 日常的事 ----------
export const ACTS = { close: '闭关', teach: '讲道', down: '下山', manage: '理事', pill: '炼丹', trial: '渡劫' };
export const PASSIVE = 2; // 不闭关也有的一点修为
export const TEACH_X = 7; // 太平年照旧讲道，弟子长的修为（再乘资质）
export const PILL_COST = 35; // 三百五十灵石一炉
export const BUSY = 0.35; // 一年里事多（春夏秋三张）的机会；有急事必定事多
export const QUIET = 0.5; // 事少的年份里，干脆一晃而过的机会
export const XMULT = 1.7; // 帖子上的修为（闭关）再乘这个（原 1.45；2026-12-21 数值第四轮：修得快些，常人也有机会摸到飞升）
export const QUIET_CLOSE = 12; // 太平年照旧闭关的修为
export const DELEGATE_ODDS = 0.12; // 执事办事，比你亲自批更容易砸
export const DAO = { ren: '仁', ying: '铁', jing: '算', yin: '隐' };
// 传家之物：剑让打斗更有把握，手札让渡劫稳一点，门规让门里少出岔子
// 2026-12-18（design/plan-handover.md）：好处不变，各加一样代价（bad），fit 是“什么局面该留”。
// 代价只对新留下的生效：旧存档里已有的记在 relicOld，老东西老规矩，不带代价。
export const RELICS = {
  jian: { name: '佩剑', desc: '打斗、比试更有把握，上门闹事的人少', bad: '拿剑的人去说和，人家先怕三分，信不过七分', fit: '外患多、走强硬路、名声不高的门派' },
  shouzha: { name: '修行手札', desc: '修炼快一些，渡劫每一关都稳一点', bad: '手札只写给掌门一个人看，讲道时弟子长进慢', fit: '冲境界、冲飞升的一脉；想带出筑基弟子的别留' },
  mengui: { name: '一条门规', desc: '弟子少走四成，换代时少有人分家，门里少出岔子', bad: '门规里写着月例按时足发，月例多发两成五', fit: '库里宽裕、拿钱换人的门派；穷门派别留' },
};
export const JIAN_TALK = 0.06; // 佩剑的代价：说和（talk）的批语把握−6%
export const SHOUZHA_TEACH = 0.7; // 手札的代价：讲道时弟子长进×0.7（试过0.8，全知飞升不回升：12.5%→11.8%，不是这条的事）
export const MENGUI_PAY = 1.25; // 门规的代价：月例×1.25
export const NONE_BACK = 0.3; // 什么也不留：把遗物散给要走的老弟子，这次换代走的人追回三成（向上取整）
export const NONE_BACK_MAX = 6; // 最多追回这么多人
export const PUPIL_AGE = 40; // 遗命“带出筑基弟子”：炼气弟子不超过这个岁数才算还带得出（炼气寿数六十）
export const NONE_D = 5; // 什么也不留：下一代道心+5（不背前人的影子）
// 这件传家之物带不带代价：新留下的带，旧存档里本来就有的（relicOld）不带
export const relicCost = (s, k) => (s.relics || []).includes(k) && !(s.relicOld || []).includes(k);
export const WORLD_GAP = [12, 20]; // 江湖大事，隔几年一回
export const WORLD_FIRST = [5, 8]; // 第一件江湖大事在第几年（这一脉从头算）
export const DAO_NAME = { ren: '仁厚', ying: '强硬', jing: '精明', yin: '避世' };
// 渡劫：三道劫各看一样准备。道心够了心魔那关稳，有丹天雷那关稳，有人护法外魔那关稳。
export const TRIAL_BASE = 0.82; // 稳路每关的底数
export const ASCEND_HARD = 0.35; // 2026-12-22 原 0.32，和天净的加成一起加三分：会挑天时的不变，乱撞的难一点。 飞升劫每关再难这么多（作者 2026-12-16：飞升要难）。2026-12-18：0.21→0.32，同时天净 +0.32、雷厚 −0.3、飞升劫底线 0.12：会挑天时的人照旧，乱撞的难
export const TRIAL_HARD = -0.03; // 境界每高一层，劫的把握变化（原0.13→0.06→2026-12-21 第四轮 −0.03：飞升那关反而略好过，配合 TRIAL_CAP 封顶）
// 2026-12-21 数值第四轮：渡劫每关把握最多八成（原九成七），三关全过最多约五成——飞升要“玩出来”，备得再齐也有风险
export const TRIAL_CAP = 0.8;
export const PREP_BONUS = 0.08; // 2026-12-21 数值第四轮 0.16→0.08（原 0.12）：有上限 TRIAL_CAP 后，备齐的加成收小，免得全知飞升过高，见 design/balance/rules.md 第八节
export const HEART_OK = 50;
export const RISK_GAP = 0.4; // 渡劫的险路：把握比稳路低这么多；过了另加道心 RISK_D
export const RISK_D = 2;
export const SAFE_COST = 0.08; // 渡劫的稳路：每关另花库存的这一成（布阵、请人、打点）
export const HEART_LEAN = 0.08; // 心魔那关看道心（原0.15→0.10→第三轮0.15→2026-12-21 第四轮 0.08）
export const HEART_MID = 50; // 心魔那关：道心以这个数为准
export const GUARD_LEAN = 0.12; // 外魔那关看弟子多少，以四十人为准（原看修为0.08）
export const SHOUZHA_TRIAL = 0.03; // 手札：渡劫每关（原0.05）
export const SHOUZHA_X = 1.06; // 手札：修炼（原1.1）
// 开山一代不得飞升（作者 2026-12-16 定，硬规则）：第一代掌门最多修到元婴，修为满了也没有飞升劫可渡
export const FOUNDER_NO_ASCEND = false; // 作者 2026-12-21 取消：会玩的人能玩出第一代飞升，给这个自由度（第一代飞升应当很难）
export const founderLocked = (s) => FOUNDER_NO_ASCEND && s?.gen === 1 && s.realm === REALMS.length - 1;
export const FOUNDER_NOTE = '青崖还是个小门派，山门的地脉还浅，祖师堂里只供着两三块牌位。根基未稳，接不住天上那道劫——你这一代，元婴便是头了，飞升要留给后人。';
export const HURT_YEARS = [10, 20]; // 渡劫重伤折寿：同一境界第一次、第二次（作者 2026-12-16：再败不死，伤得更重）

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const year = (s) => s.turn + 1;
export const realm = (s) => REALMS[s.realm];
export const mult = (s) => 1 + Math.max(0, s.turn - AGING_FROM) * AGING_STEP;
// 每张卡讲的是哪个弟子：只算一次记下来（模拟提速，2026-12-17）
const NPC_MEMO = new WeakMap();
export const npcOf = (card) => {
  if (NPC_MEMO.has(card)) return NPC_MEMO.get(card);
  const r = card.npc || Object.entries(NPC).find(([n]) => card.who.startsWith(n))?.[1] || null;
  NPC_MEMO.set(card, r);
  return r;
};

// 数值的说法
// 2026-12-20：低档从“20以下 无人知晓”改成“25以下 名声不好”。二十多张帖子按名声25以下写“名声坏了”，名册上却还显示小有名气（盲玩）
export const fameWord = (m) => (m < 25 ? '名声不好' : m < 45 ? '小有名气' : m < 70 ? '一方名门' : m < 90 ? '名动一州' : '天下皆知');
export const heartWord = (d) => (d < 20 ? '心魔缠身' : d < 40 ? '心浮气躁' : d < 70 ? '平稳' : d < 90 ? '清明' : '道心通明');
export const tieWord = (a) => (a <= -2 ? '心寒' : a === -1 ? '有心结' : a === 0 ? '生分' : a === 1 ? '敬重' : a === 2 ? '亲近' : '最信你');

export const FIRST_HEIR = { id: 'you', name: '', title: '', age: 32, realm: 0, x: 40, fx: {} }; // x 原 20：老掌门临终渡了一口真气（2026-12-22）

// 旧写法：卡上的 r（人心）折成弟子人数。改写过的批语带 v2，不折。
function upgradeFx(fx) {
  if (!fx || fx.r === undefined) return fx;
  const { r, ...rest } = fx;
  const p = r === 0 ? 0 : Math.sign(r) * Math.max(1, Math.round(Math.abs(r) * 0.35));
  return p ? { ...rest, p: (rest.p || 0) + p } : rest;
}
function upgradeOpt(o) {
  if (!o || o.v2) return o;
  return { ...o, fx: upgradeFx(o.fx), fail: o.fail ? { ...o.fail, fx: upgradeFx(o.fail.fx) } : o.fail };
}
function upgradeReq(q) {
  if (!q?.v?.r) return q;
  const { r, ...v } = q.v;
  const [op, n] = r;
  return { ...q, v: { ...v, p: [op, op === '<' ? Math.round(n * 0.8) : Math.round(n * 1.2)] } };
}

export function newMeta() {
  return { gens: 0, history: [], used: {}, flags: {}, served: [], pending: null, lastEnd: null, sect: null, fallen: false, dis: {}, clock: 0, seeds: {}, worldNext: null, worldDone: [], relics: [],
    book: [], picks: {}, choreOnce: {}, will: null, why: {}, lastAt: {}, worldGen: {}, outerUsed: [], tips: {}, next: null,
    later: [], zhuan: [], xbSeen: [], choreVer: {}, choreLast: {}, chorePool: {}, reN: {}, skyOff: null, relicOld: [], relicV: 1,
    arc: {}, arcBase: {}, quest: null, questDone: [], questNext: null, legacy: [] };
}

// ---------- 记性：选了哪句、为什么出这张卡 ----------
const CN_D = '零一二三四五六七八九';
export const cnNum = (n) => {
  n = Math.max(0, Math.floor(n));
  if (n < 10) return CN_D[n];
  if (n < 20) return '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 100) return CN_D[Math.floor(n / 10)] + '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 1000) { const r = n % 100; return CN_D[Math.floor(n / 100)] + '百' + (r === 0 ? '' : r < 10 ? '零' + CN_D[r] : r < 20 ? '一' + cnNum(r) : cnNum(r)); }
  return String(n);
};
// 量词前用“两”（两人、两年、两件），序数和光数仍用 cnNum（第二年、名声二十）
export const cnP = (n) => (Math.floor(n) === 2 ? '两' : cnNum(n));
// 谁批的：你、执事、师父（上一代）、前人（更早）
export const byWord = (g, gen, by) => (g === gen ? (by === 'steward' ? '执事替你' : '你') : g === gen - 1 ? '师父' : '前人');
// 前任怎么走的
export const PREV_END = { old: '寿尽坐化', jie: '渡劫没能过去', mo: '走火入魔', up: '白日飞升', san: '眼看着门散了', 'r-0': '被弟子逐下了山', 'r-100': '被长老会请去了后山', 'l-0': '在断炊那年走了', 'l-100': '死在了库房里', 'm-0': '被正道盟除了名', 'm-100': '赴宴再没回来', 'san-l': '眼看着库里断了炊、门散了', 'san-m': '眼看着名声坏尽、门散了', 'san-d': '道心崩了，门人散尽' };
export const prevName = (meta) => { const h = (meta?.history || [])[(meta?.history || []).length - 1]; return h?.name || '师父'; };
// 卡上的 {prev}、{prevEnd}
export function fillPrev(meta, obj) {
  const js = JSON.stringify(obj);
  if (!js.includes('{prev')) return obj;
  const end = meta?.lastEnd ? PREV_END[meta.lastEnd] || '走了' : '坐化了';
  const nm = prevName(meta);
  // 第一代掌门没有名字：正文里你叫他“师父”；引号里是别人在说话，叫“老掌门”（滕七、闻九不是青崖弟子）
  const js1 = nm === '师父' ? js.replace(/“[^”"]*”/g, (q) => q.replaceAll('{prev}', '老掌门')) : js;
  return JSON.parse(js1.replaceAll('{prevEnd}', end).replaceAll('{prev}', nm));
}
// 旧存档：补上新字段
export function fixMeta(meta) {
  const d = newMeta();
  for (const k of ['book', 'picks', 'why', 'lastAt', 'worldGen', 'outerUsed', 'tips', 'choreOnce', 'later', 'zhuan', 'xbSeen', 'choreVer', 'choreLast', 'chorePool', 'reN']) if (!meta[k] || typeof meta[k] !== 'object') meta[k] = d[k];
  if (meta.will === undefined) meta.will = null;
  if (meta.next === undefined) meta.next = null;
  if (meta.skyOff === undefined) meta.skyOff = SKY_OFF;
  // 传家之物加代价以前的存档：已有的几件记成老东西，不带代价（2026-12-18）
  if (meta.relicV == null) { meta.relicOld = [...(meta.relics || [])]; meta.relicV = 1; }
  meta.relicOld ||= [];
  fixHeart(null, meta);
  return meta;
}
export function fixRun(s) {
  if (!s) return s;
  s.lastAt ||= {};
  s.reN ||= {};
  s.why ||= {};
  if (s.lastBig == null) s.lastBig = absYear(s);
  s.goals ||= [];
  s.tieDrop ||= {};
  s.zhuan ||= [];
  if (s.age0 == null) s.age0 = s.age - s.turn;
  // 旧存档：领了遗命、却还没有遗命记号的，补上
  s.flags ||= {};
  for (const g of s.goals) if (g?.will && g.id) s.flags[g.id] = true;
  // 传家之物加代价以前的存档：这一代身上已有的几件不带代价
  if (s.relicOld == null) s.relicOld = [...(s.relics || [])];
  // 旧存档：案头还没批的庶务按现在的数据重填数值（2026-12-20：作者截图“收作杂役”显示弟子+2，是 12-15 改数值以前发下的帖子，存档里还是老数）
  for (const it of s.desk || []) if (it.k === 'chore' && !it.done) refxChore(it.ch);
  for (const ch of s.dueNext || []) refxChore(ch);
  return s;
}
function refxChore(ch) {
  const t = ch?.id && CHORES.find((c) => c.id === ch.id.replace(/_esc$/, ''));
  if (!t || (ch.isEsc && t.alt?.length)) return; // 急件没记写法，有换皮的不动
  let u = ch.ver && t.alt?.[ch.ver - 1] ? choreAlt(t, ch.ver) : t;
  if (ch.isEsc) u = u.esc;
  if (!u?.opts || u.opts.length !== ch.opts?.length) return;
  ch.opts.forEach((o, j) => {
    const f = u.opts[j].fx;
    o.fx = { ...(Object.keys(f || {}).length ? f : EMPTY_FX[u.opts[j].dao] || { d: 1 }) };
    if (ch.aside?.kind === '恩' && o.dao === 'ren') o.fx.m = (o.fx.m || 0) + 1;
    if (ch.aside?.kind === '怨') o.fx.l = (o.fx.l || 0) - 1;
    if (ch.big) o.fx = bigFx(ch, o, o.fx);
  });
  if (ch.esc) refxChore(ch.esc);
}

// ---------- 连场、回响、列传、闲笔（剧情丰富这一轮，见 design/plan-rich.md） ----------
// 后果分页：批语的 after 写成数组时，引擎用 PAGE 连成一个字符串（存档、交代里照旧是字符串），界面按 PAGE 拆页
export const PAGE = '\f';
export const afterText = (a) => (Array.isArray(a) ? a.filter((x) => x != null && x !== '').join(PAGE) : a || '');
export const pagesOf = (t) => String(t ?? '').split(PAGE).filter((x, i, a) => x !== '' || a.length === 1);
export const flatText = (t) => String(t ?? '').replaceAll(PAGE, '\n\n');
// 败了的时候，fail 里写了就用 fail 的（next、later、zhuan 都一样）
const sideOf = (opt, failed, k) => (failed && opt.fail && opt.fail[k] !== undefined ? opt.fail[k] : opt[k]);
// 一张卡要不要出：只看 req（闲笔、回响用）
const reqOk = (req, s, meta) => !req || eligible({ id: '_req', who: '', req }, s, meta);
// 不耗随机数的“随手挑一个”：模拟器的随机序列不受影响
const hashPick = (list, n) => list[((Math.imul(n | 0, 2654435761) >>> 0) % list.length)];
const idNum = (id) => [...String(id || '')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 0);

// 连场：批语写 next，看完后果立刻接着出那张卡（同一季，不占案头名额、不扣修为、不算冷却）。一季最多接这么多张
export const CHAIN_MAX = 6;
function findNext(ids, s, cards, meta) {
  for (const id of [].concat(ids || [])) {
    const c = cards.find((x) => x.id === id);
    if (c && !questSkip(meta, id) && eligible(c, s, meta)) return c;
  }
  return null;
}
// 眼下批完的这张，有没有下一张要接（界面用它决定按钮写“往下看”还是“回到案头”）
export function nextCard(s, cards, meta) {
  if (!s.last?.next || s.over || s.trial || s.retreatPending || s.last.trial) return null;
  if ((s.chainN || 0) >= CHAIN_MAX) return null;
  return findNext(s.last.next, s, cards, meta);
}
// 接着出下一张：放上案头（已经摊开），返回这张卡；没有就返回 null
export function chainNext(s, cards, meta) {
  const c = nextCard(s, cards, meta);
  if (!c) return null;
  s.chainN = (s.chainN || 0) + 1;
  s.last = null;
  s.choreIdx = null;
  const card = dress(s, meta, c);
  s.desk.push({ k: 'story', card, done: null, part: true });
  s.deskIdx = s.desk.length - 1;
  s.card = card;
  s.revealed = false;
  s.pg = 0;
  s.phase = 'desk';
  s.lastBig = absYear(s);
  return card;
}

// 回响：批语写 later，几年后在年末交代里冒出来，记进门史。存在 meta 里，跨代也算
export const LATER_MAX = 60;
function addLater(s, meta, c, opt, failed, by) {
  const L = sideOf(opt, failed, 'later');
  if (!meta || !L || !L.text) return;
  const [a, b] = Array.isArray(L.years) ? L.years : [L.years ?? 3, L.years ?? 3];
  const lo = Math.max(1, Math.min(a, b)), hi = Math.max(lo, Math.max(a, b));
  const at = absYear(s) + lo + (Math.abs(idNum(c.id) + absYear(s)) % (hi - lo + 1));
  (meta.later ||= []).push({ at, text: L.text, ...(L.req ? { req: L.req } : {}), id: c.id, label: opt.label, g: s.gen, by });
  if (meta.later.length > LATER_MAX) meta.later.splice(0, meta.later.length - LATER_MAX);
}
// 年末：到期的回响。条件不满足就作废
function settleLater(s, meta, log) {
  const now = absYear(s);
  const due = (meta.later || []).filter((e) => e.at <= now);
  if (!due.length) return;
  meta.later = meta.later.filter((e) => e.at > now);
  for (const e of due) {
    if (!reqOk(e.req, s, meta)) continue;
    const t = fillPrev(meta, e.text);
    (log.later ||= []).push(t);
    chron(s, meta, chronLine(t));
  }
}
// 门史一行：长段落只取第一句
const chronLine = (t) => { const x = flatText(t).replace(/\s+/g, ''); if ([...x].length <= 40) return x; const m = x.match(/^[^。！？]+[。！？]/); return m && [...m[0]].length <= 60 ? m[0] : [...x].slice(0, 39).join('') + '…'; };

// 列传：每张亲手批的大事记一笔；批语写了 zhuan 就用那句，没写的大事用 ZHUAN.plain 兜底。每代最多取 ZHUAN_MAX 件
export const ZHUAN_MAX = 8;
const ZHUAN_W = 10; // 写了 zhuan 句的，优先进传
function noteZhuan(s, c, opt, failed, w) {
  if (!s.zhuan || c.trial !== undefined || NO_PICK.includes(c.id)) return;
  const z = sideOf(opt, failed, 'zhuan');
  if (z) s.zhuan.push({ t: s.turn, a: s.age, w: w + ZHUAN_W, z });
  else if (isBig(c)) s.zhuan.push({ t: s.turn, a: s.age, w, brief: c.brief || `${short(c.who)}的事`, label: opt.label, failed: !!failed });
}
const pickT = (arr, n) => (Array.isArray(arr) ? (arr.length ? hashPick(arr, n) : '') : arr || '');
const fillVars = (t, V) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (k in V && k !== 'heir' ? V[k] : m));
// 灵石、名声、道心见底散门的列传结尾（占位，剧情部可在 story/zhuan.js 的 close 里写同名键盖掉）
const ZHUAN_SAN = {
  'san-l': ['{name}在位{years}年，库中断炊，月例不继。弟子相继拜别下山，青崖遂散。'],
  'san-m': ['{name}在位{years}年，声名败尽，山下无人再认青崖。门人渐散，一脉至此而绝。'],
  'san-d': ['{name}晚年道心崩坏，门人畏之，夜半尽去。在位{years}年，青崖遂散。'],
};
// 把这一代拼成一篇传（close 时调用；{heir} 等传位时再填）
function buildZhuan(s, meta, prev, prevEnd) {
  const Z = ZHUAN || {};
  const founder = s.gen === 1 && !s.heir.name;
  const name = s.heir.name || `第${cnNum(s.gen)}代掌门`;
  // {age}{years}{p} 用阿拉伯数字，{m} 是名声词（写手 2026-12-16 定）
  // 传是第三人称：前任没有名字时（显示成“师父”）写“前任掌门”
  const V = { name, age: String(s.age0 ?? s.age - s.turn), years: String(s.turn), prev: !prev || prev === '师父' ? '前任掌门' : prev, prevEnd, p: String(meta.sect?.p ?? s.v.p), m: fameWord(s.v.m), realm: REALMS[s.realm].name };
  const n0 = s.gen * 7 + s.turn;
  // 第一代没有名字：开头写全称，正文和结尾改称“掌门”，免得一篇里七八个“第一代掌门”
  const Vm = founder ? { ...V, name: '掌门' } : V;
  const list = (s.zhuan || []).map((e, i) => ({ ...e, i })).sort((a, b) => b.w - a.w || a.i - b.i).slice(0, ZHUAN_MAX).sort((a, b) => a.t - b.t || a.i - b.i);
  // 渡劫成了新境界：写手在 zhuan.js 里给了 rise 句式就用（{now} 是新境界）
  const rises = Z.rise ? (s.bio || []).filter((b) => b.rise).map((b, i) => ({ t: b.t, i: 1000 + i, rise: b.brief.replace(/^渡劫成了/, '') })) : [];
  const mid = [...list, ...rises].sort((a, b) => a.t - b.t || a.i - b.i).map((e, i) => {
    if (e.rise) return fillVars(pickT(Z.rise, n0 + i), { ...Vm, now: e.rise });
    if (e.z) return fillVars(e.z, Vm);
    return fillVars(pickT(Z.plain, n0 + i), { ...Vm, brief: e.brief, label: e.label });
  }).filter(Boolean);
  const endT = pickT(Z.close?.[s.over] || ZHUAN_SAN[s.over] || Z.close?.default, n0);
  return {
    g: s.gen, name, end: s.over,
    open: fillVars(pickT(founder && Z.founder ? Z.founder : Z.open, n0), V),
    mid: mid.length ? mid : [fillVars(pickT(Z.none, n0), Vm)].filter(Boolean),
    close: fillVars(endT, Vm),
    heir: null,
  };
}
// 一篇传的全文。还没传位（或门散了）时，带 {heir} 的那一小句不出
export function zhuanText(z) {
  if (!z) return '';
  let end = z.close || '';
  if (z.heir) end = end.replaceAll('{heir}', z.heir);
  else if (end.includes('{heir}')) {
    // 按句拆：{heir} 在句首那一小句，整句不要；在句中，只去掉那一小句
    end = end.split(/(?<=[。！？])/).map((sen) => {
      if (!sen.includes('{heir}')) return sen;
      const cl = sen.split(/(?<=[，；：])/);
      if (cl[0].includes('{heir}')) return '';
      return cl.filter((x) => !x.includes('{heir}')).join('').replace(/[，；：]$/, '。');
    }).join('');
  }
  return [z.open, ...(z.mid || []), end].filter(Boolean).join('');
}

// 闲笔：每季案头顶上一句山门小景。按季节、req 挑，尽量不重复（这一脉记着出过哪些）
const xbKey = (x) => [...String(x.text)].slice(0, 16).join('');
function pickXianbi(s, meta) {
  const ok = (XIANBI || []).filter((x) => x && x.text && (x.season == null || x.season === s.season) && reqOk(x.req, s, meta));
  if (!ok.length) return null;
  const seen = new Set((meta.xbSeen ||= []));
  let fresh = ok.filter((x) => !seen.has(xbKey(x)));
  if (!fresh.length) {
    const keys = new Set(ok.map(xbKey));
    meta.xbSeen = meta.xbSeen.filter((k) => !keys.has(k));
    fresh = ok;
  }
  const x = hashPick(fresh, absYear(s) * 4 + s.season + s.gen * 131);
  meta.xbSeen.push(xbKey(x));
  if (meta.xbSeen.length > 600) meta.xbSeen.splice(0, meta.xbSeen.length - 600);
  return fillPrev(meta, x.text);
}

// 弟子名册：门里现在有哪些有名有姓的弟子。修为、境界、岁数记在 meta.dis 里，一代代跟着走。
export function roster(s, meta, heirs) {
  const out = [];
  for (const [id, h] of Object.entries(heirs)) {
    if (id === s.heir.id || meta.served.includes(id)) continue;
    if (h.need && !s.flags[h.need]) continue;
    if (h.not && h.not.some((f) => s.flags[f])) continue;
    // since：哪年进的门（这一脉的年）。开山就在的弟子（没有 need）和旧存档里没记的，都当老弟子，不记
    const d = (meta.dis[id] ||= { x: h.x, realm: h.realm, age: h.age, gone: false, ...(h.need ? { since: absYear(s) } : {}) });
    if (d.gone) continue;
    out.push({ id, name: h.name, title: h.title, desc: h.desc, gift: h.gift || 1, x: d.x, realm: d.realm, age: d.age, tie: s.aff[id] || 0, she: !!h.she, since: d.since ?? null });
  }
  return out;
}

// 接手第一季案头上那句：交接时走的人（分家跟长老走的、不服新掌门的）。盲玩以为还要再走，其实已扣进开局人数，这里说明白（2026-12-18）
export function takeNote(s) {
  const a = s?.split || 0, b = s?.take || 0;
  if (!a && !b) return '';
  const head = a && b ? `交接那几天已经走了${cnP(a + b)}人：${cnP(a)}个跟着一位不服的长老另立了门户，${cnP(b)}个是不服你接位的老弟子。`
    : a ? `交接那几天，已经有${cnP(a)}个弟子跟着一位不服的长老下了山，另立了门户。`
    : `交接那几天，已经有${cnP(b)}个不服你接位的老弟子下了山。`;
  return `${head}名册上已经没有他们，眼下的人数是扣掉以后的。`;
}
// 接任时人心不服又走一批：留下的比例。外门来的（没有和前任的亲疏）留九成，和前任生分（亲疏 ≤ 0）的留八成五
export const TAKEOVER_OUTER = 0.9;
export const TAKEOVER_COLD = 0.85;
export function newReign(heir = FIRST_HEIR, meta = newMeta(), rand = Math.random) {
  // 门派的家底一代代传下来；道心是掌门自己的
  const v = { ...START, ...(meta.sect ? { l: meta.sect.l, p: meta.sect.p, m: meta.sect.m } : {}), d: START.d };
  // 新掌门不得人心（和前任不亲，或是外头来的），又走一批
  let split = null, take = 0;
  if (meta.sect && heir.id !== 'you') {
    const k = heir.aff == null ? TAKEOVER_OUTER : heir.aff <= 0 ? TAKEOVER_COLD : 1;
    const p0 = v.p;
    v.p = Math.max(1, Math.round(v.p * k));
    take = p0 - v.p; // 不服新掌门、接任时走的（takeNote 用）
    // 分家已在老掌门走时（close）算过、扣进了 meta.sect.p；这里只把人数带给案头那句提示
    split = meta.splitN || null;
  }
  for (const [k, dv] of Object.entries(upgradeFx(heir.fx) || {})) if (k in v) v[k] = clamp(v[k] + dv, k === 'p' ? 1 : 0, CAP[k]);
  fixMeta(meta);
  // 交接时定下的：落选的人和新掌门的关系、前任的遗命
  const next = meta.next || {};
  meta.next = null;
  // 上一代什么也没留：新掌门不背前人的影子
  if (next.clean) v.d = clamp(v.d + NONE_D, 0, CAP.d);
  // 遗命的目标按开局真实的家底算（交接时只记了比例）
  const will = willAtStart(next.will || null, v, heir?.realm || 0);
  meta.will = will;
  const clock0 = meta.clock || 0;
  heartReign(meta, meta.gens + 1, clock0);
  // 天时的周期每一脉开山时随机定（作者 2026-12-17）；旧存档由 fixMeta 补成原来的 SKY_OFF
  if (meta.skyOff == null) meta.skyOff = Math.floor(rand() * SKY_CYCLE);
  return {
    skyOff: meta.skyOff,
    split,
    take,
    gen: meta.gens + 1,
    legacyR: meta.sect?.realm || 0, // 前任境界（前任余荫）
    heir: { id: heir.id, name: heir.name, title: heir.title },
    v,
    x: heir.x || 0,
    realm: heir.realm || 0,
    age: heir.age,
    turn: 0,
    pills: meta.sect?.pills || 0,
    // passed_<弟子id>：这一代接任时落选的内门候选（引擎设，只在这一代）
    // 遗命 id（w_book 等）：这一代领了哪条遗命，只在这一代（不是 c_ 开头，不传代）
    flags: { ...meta.flags, ...Object.fromEntries((next.passed || []).map((id) => ['passed_' + id, true])), ...(will ? { [will.id]: true } : {}) },
    used: { ...meta.used },
    usedReign: {},
    recent: [],
    aff: { ...(next.aff || {}) },
    neglect: {},
    goals: will ? [{ ...will, done: false, failed: false }] : [],
    lastAt: { ...(meta.lastAt || {}) }, // 每张要事最近一次出现在哪一年（这一脉的年）
    reN: { ...(meta.reN || {}) }, // 每张要事这一脉里重出过几回（re 换说法轮着用）
    why: { ...(meta.why || {}) }, // 记号是谁、哪年、批了哪句设下的
    lastBig: clock0, // 上一回出大事的年份
    tieDrop: {}, // 弟子哪年为什么跟你生分了
    firstCut: true, // 第一季案头减负
    dao: { ren: 0, ying: 0, jing: 0, yin: 0, ...(heir.dao ? { [heir.dao]: 2 } : {}) },
    seeds: { ...(meta.seeds || {}) },
    clock0: meta.clock || 0,
    relics: [...(meta.relics || [])],
    relicOld: [...(meta.relicOld || [])],
    clean: !!next.clean,
    world: null,
    bio: [],
    zhuan: [], // 列传：这一代记下的大事（批语上的 zhuan 句，或大事兜底）
    age0: heir.age, // 接任时的岁数
    xianbi: null, // 这一季案头顶上的闲笔
    pg: 0, // 要事正文翻到第几页（pages）
    lpg: 0, // 后果翻到第几页（after 写成数组）
    season: 0,
    act: null, // 这一年亲自做了什么（日常帖里 go 的那句）
    npc: null, // 讲道带的弟子
    steady: false,
    desk: [], // 这一季案头上的事
    deskIdx: null,
    ledger: [],
    cost: 0, // 这一季亲手批了多少（少修多少）
    seen: {}, // 这一年亲手管过的弟子
    yearSeals: 0,
    backlog: [], // 闭关时压着的要事
    retreatPending: null,
    out: null,
    choreRecent: [],
    steward: { ...STEWARD0, ...(meta.steward || {}) },
    trialYear: false,
    sense: SENSE_START + (heir.realm || 0) * SENSE_PER_REALM,
    revealed: false,
    phase: 'desk', // desk 案头 → ledger 季末交代 → desk …；out 出关；trial 渡劫
    log: null,
    trial: null,
    news: null,
    card: null,
    over: null,
  };
}

function cmp(v, rule) {
  const [op, n] = rule;
  return op === '<' ? v < n : v > n;
}
const cn2 = (n) => String(n);
export const absYear = (s) => (s.clock0 || 0) + s.turn;
// 伏笔帖的缘起：几年前、谁批的、批了什么
export function echoOf(s, card) {
  const sd = card.echo && s.seeds?.[card.echo.flag];
  return sd ? { years: absYear(s) - sd.at, label: sd.label, mine: sd.gen === s.gen } : null;
}
// 缘起：这张卡是因为哪一年批的哪一句才出的（伏笔、选过哪句、设下的记号）
export function originOf(s, meta, card) {
  const e = echoOf(s, card);
  if (e) return { ...e, by: e.mine ? '你' : '师父', kind: 'echo' };
  const q = card.req || {};
  const now = absYear(s);
  for (const id of Object.keys(q.chose || {})) {
    const p = meta?.picks?.[id];
    if (p) return { years: now - p.y, label: p.label, mine: p.g === s.gen, by: byWord(p.g, s.gen, p.by), kind: 'chose' };
  }
  for (const f of q.has || []) {
    const w = s.why?.[f];
    if (w && w.label) return { years: now - w.at, label: w.label, mine: w.gen === s.gen, by: byWord(w.gen, s.gen, w.by), kind: 'has' };
  }
  return null;
}
// 旧事重提：前任出过的同一张卡
export function oldOf(s, meta, card) {
  const p = meta?.picks?.[card.id];
  return p && p.g < s.gen ? { label: p.label, by: byWord(p.g, s.gen), g: p.g } : null;
}
// 选过哪句：req.chose = { 卡id: ['left', 'm0'] }，选的那句或它 like 的那句在列表里就算
export const choseOk = (meta, chose) => Object.entries(chose || {}).every(([id, ks]) => { const p = meta?.picks?.[id]; return p && [].concat(ks).some((k) => k === p.k || k === p.like); });
export const lifeLeft = (s) => realm(s).life - s.age;
const val = (s, k) => (k === 'x' ? s.x : k === 'age' ? s.age : s.v[k]);

export function eligible(card, s, meta = {}, inTrial = false) {
  if ((card.trial !== undefined) !== inTrial) return false;
  // realms：劫卡只在这几个境界渡劫时出（0 炼气渡筑基劫 … 3 元婴渡飞升劫）
  if (card.realms && !card.realms.includes(s.realm)) return false;
  if (card.once && s.used[card.id]) return false;
  if (card.perReign && (s.usedReign || {})[card.id]) return false;
  const who = npcOf(card);
  // also：卡里讲到、但不是说话人的弟子，他当了掌门、已故或下山了，这张卡也不再出
  const gone = (w) => w && (w === s.heir.id || (meta.served || []).includes(w) || meta.dis?.[w]?.dead || (meta.dis?.[w]?.gone && !(card.left?.fate?.[w] === 'back' || card.right?.fate?.[w] === 'back')));
  if (gone(who)) return false;
  if (card.also) for (const w of card.also) if (gone(w)) return false;
  if (card.echo) {
    const sd = s.seeds?.[card.echo.flag];
    if (!sd) return false;
    const n = absYear(s) - sd.at;
    if (n < (card.echo.min ?? 3) || n > (card.echo.max ?? 40)) return false;
  }
  const q = card.req || {};
  if (q.has && !q.has.every((f) => s.flags[f])) return false;
  if (q.chose && !choseOk(meta, q.chose)) return false;
  // before：这些记号必须是前几任设下的（本任自己设的不算），讲“前任做过的事”用
  if (q.before && !q.before.every((f) => s.flags[f] && (s.why?.[f]?.gen ?? 0) < s.gen)) return false;
  // life：寿元剩不到这么多年才出（后事线）
  if (q.life != null && lifeLeft(s) > q.life) return false;
  // 讲某个弟子的事、没写 once 的：一代只出一回
  if (!card.once && !card.act && card.trial === undefined && (who || (card.also || []).length) && (s.usedReign || {})[card.id]) return false;
  // ago：req.has 里的记号要设下至少这么多年，才出
  if (q.ago && !(q.has || []).every((f) => absYear(s) - (s.seeds?.['@' + f]?.at ?? -1e9) >= q.ago)) return false;
  if (q.not && q.not.some((f) => s.flags[f])) return false;
  // year：在位满第几年才出；写成 [起, 止] 是只在在位第几到第几年出（交接期的事，2026-12-18）
  if (Array.isArray(q.year) ? year(s) < (q.year[0] || 1) || year(s) > q.year[1] : q.year && year(s) < q.year) return false;
  if (q.realm && s.realm < q.realm) return false;
  if (q.act && !q.act.includes(s.act)) return false;
  if (q.npc && s.npc !== q.npc) return false;
  if (q.dao && topDao(s) !== q.dao) return false;
  if (q.relic && !(s.relics || []).includes(q.relic)) return false;
  if (q.dis) {
    for (const [id, rules] of Object.entries(q.dis)) {
      const d = meta.dis?.[id];
      if (!d || d.gone || d.dead || id === s.heir.id || (meta.served || []).includes(id)) return false;
      for (const [k, r] of Object.entries(rules)) if (!cmp(k === 'tie' ? s.aff[id] || 0 : d[k], r)) return false;
    }
  }
  if (q.v && !Object.entries(q.v).every(([k, rule]) => cmp(val(s, k), rule))) return false;
  if (q.gens && (meta.gens || 0) < q.gens) return false;
  // gensMax：前面最多几代（只第二代 = { gens: 1, gensMax: 1 }）
  if (q.gensMax != null && (meta.gens || 0) > q.gensMax) return false;
  if (q.stew && !q.stew.includes(s.steward?.id || 'qian')) return false;
  if (q.stewXp && !cmp(s.steward?.xp || 0, q.stewXp)) return false;
  if (q.stewPow && !cmp(stewPow(s), q.stewPow)) return false;
  if (q.feng && fengOf(meta) !== q.feng) return false;
  if (q.bld && !Object.entries(q.bld).every(([k, r]) => cmp(bldLv(meta, k), r))) return false;
  if (q.fresh && (meta.gens || 0) > 0) return false;
  // prev：前任怎么死的（结局键）；heir：现任是谁（弟子 id，外门弟子写 outer）
  if (q.prev && !q.prev.includes(meta.lastEnd)) return false;
  const me = s.heir.id.startsWith('o') && s.heir.id !== 'you' ? 'outer' : s.heir.id;
  if (q.heir && !q.heir.includes(me)) return false;
  if (q.notHeir && q.notHeir.includes(me)) return false;
  return true;
}

function pick(list, rng, w = (c) => c.weight || (c.req ? 3 : 1)) {
  const total = list.reduce((a, c) => a + w(c), 0);
  let x = rng() * total;
  for (const c of list) {
    x -= w(c);
    if (x < 0) return c;
  }
  return list[list.length - 1];
}

// ---------- 去重复 ----------
export const COOL = 8; // 普通要事出过以后，这么多年内不再出（卡上 cool 改短）
export const OLD_W = 0.25; // 前任出过的卡，再出的机会
export const OLD_GAP = 3; // 两张旧事重提之间至少隔这么多季（不到就再乘 OLD_NEAR）
export const OLD_NEAR = 0.15;
export const DRY = 4; // 连着这么多年没大事，大事和没见过的卡加权
export const DRY_W = 3;
export const DRY_MORE = 5; // 满这么多年没大事，这一季多一张要事
export const DRY_WORLD = 7; // 满这么多年仍没大事，江湖大事提前到今年
// 大事：伏笔回响、江湖大事、急事、开局、接着记号或选过哪句来的后续、境界卡、后事线
export const SEEN_W = 0.6; // 这一代出过的普通要事，再出的权重（0.3 时全知飞升掉到约 11%，2026-12-18 调到 0.6）
export const WHO_COOL = 2; // 同一个人两年内又来
export const WHO_W = 0.5; // 原 0.25，同上
const whoKey = (c) => npcOf(c) || (c.who || '').split(' · ')[0] || null;
const yearEnd = (c) => (Array.isArray(c.req?.year) ? c.req.year[1] : null);
export const isBig = (c) => !!c && !c.act && (isHeart(c.id) || !!c.echo || c.world !== undefined || !!c.urgent || !!c.first || !!c.req?.has || !!c.req?.chose || !!c.req?.realm || c.req?.life != null);
const coolOf = (c) => (c.cool != null ? c.cool : COOL);
// 冷却：没写 once 的普通要事，出过以后 cool 年内不再出（日常帖、劫卡、江湖大事不管）
export const cooled = (c, s) => !c.once && !c.act && c.trial === undefined && c.world === undefined && s.lastAt?.[c.id] != null && absYear(s) - s.lastAt[c.id] < coolOf(c);
export const dryYears = (s) => absYear(s) - (s.lastBig ?? absYear(s));

// 渡劫中只出劫卡；开局卡优先；有条件的后续卡权重高；urgent 的立刻出
// 牌堆里不随局面变的那部分筛选，每副牌只做一次（模拟提速，2026-12-17）
const DECK_MEMO = new WeakMap();
function deckOf(cards) {
  let d = DECK_MEMO.get(cards);
  if (!d || d.n !== cards.length) {
    d = { n: cards.length, main: cards.filter((c) => !c.act && !c.world && !c.newyear && !c.part && !isHeart(c.id)),
      daily: cards.filter((c) => c.act && c.act !== 'trial' && !c.world && !c.part), trial: {} };
    d.endTeach = new Set(d.daily.filter((c) => c.arcEnd).map((c) => c.npc));
    DECK_MEMO.set(cards, d);
  }
  return d;
}
export function draw(s, cards, rng = Math.random, meta = {}, exclude = null, opts = null) {
  if (s.trial) {
    const list = cards.filter((c) => c.trial === s.trial.step && !s.recent.includes(c.id) && eligible(c, s, meta, true));
    return pick(list.length ? list : cards.filter((c) => c.trial === s.trial.step && !c.realms && !c.req), rng, (c) => (c.realms || c.req ? 4 : 1));
  }
  const rec = new Set(s.recent), exc = new Set([...(exclude || []), ...hiddenSet(meta)]);
  // 开局卡只在头一年；第二代起只在头一季（原来整个头一年都先抽开局卡、抽到又不摆，头一年后三季只剩日常帖，接任的事全拖到第二年，2026-12-18）
  const firstOk = s.turn === 0 && (!(meta?.gens > 0) || !s.season);
  const base = deckOf(cards).main.filter((c) => !rec.has(c.id) && (!c.first || firstOk) && !exc.has(c.id) && eligible(c, s, meta));
  const pool = base.filter((c) => !cooled(c, s));
  const firsts = pool.filter((c) => c.first);
  if (firsts.length) {
    const spec = (c) => (c.req?.prev ? 2 : 0) + (c.req?.heir && !c.req.heir.includes('you') ? 2 : 0) + (c.req?.gens ? 1 : 0);
    const top = Math.max(...firsts.map(spec));
    return pick(firsts.filter((c) => spec(c) === top), rng);
  }
  // 交接期的事（req.year 写了 [起, 止]）：到了最后两年还没出，排在急事前头，一季最多一张（2026-12-18 第二代测试：接任的事拖到第三年才出）
  const qNow0 = absYear(s) * 4 + (s.season || 0);
  if (s.soonQ !== qNow0) {
    const soon = pool.filter((c) => { const m = yearEnd(c); return m != null && year(s) >= m - 1; });
    if (soon.length) { s.soonQ = qNow0; return pick(soon, rng, (c) => (yearEnd(c) <= year(s) ? 3 : 1)); }
  }
  const urgent = pool.filter((c) => c.urgent);
  const w0 = (c) => (c.echo ? 10 : c.req?.act ? 8 : c.req?.dis || c.req?.relic ? 5 : c.weight || (c.req ? 3 : 1));
  if (urgent.length) return pick(urgent, rng, w0);
  // 没卡可出：从冷却里挑最早出过的那张，不把刚出过的原文塞回来
  if (!pool.length) {
    if (base.length) return base.slice().sort((a, b) => (s.lastAt?.[a.id] ?? -1e9) - (s.lastAt?.[b.id] ?? -1e9))[0];
    return pick(cards.filter((c) => !c.act && !c.newyear && !c.once && !c.first && !c.part && !c.req && c.trial === undefined && !npcOf(c) && !isHeart(c.id)), rng);
  }
  const dry = dryYears(s) >= DRY;
  const big = opts?.big;
  const from = big && pool.some(isBig) ? pool.filter(isBig) : pool;
  // 旧事重提别连着出：上一张前任出过的卡离现在不到 OLD_GAP 季，再出的机会再压低
  const qNow = absYear(s) * 4 + (s.season || 0);
  const oldNear = s.lastOld != null && qNow - s.lastOld < OLD_GAP;
  const got = pick(from, rng, (c) => {
    let w = w0(c);
    if (!c.again && oldOf(s, meta, c)) w *= oldNear ? OLD_W * OLD_NEAR : OLD_W; // 写了 again 的卡本来就该每代出
    if (prevN(s) >= PREV_YEAR && prevCard(s, meta, c)) w *= OLD_NEAR; // 今年讲前任的事够数了
    if (dry && (isBig(c) || !(meta?.picks || {})[c.id])) w *= DRY_W;
    // 2026-12-17 盲玩说同一人、同一张隔几年又出：这一代出过的普通卡、两年内刚露过面的人，再出的机会压低（只压权重，不会抽空牌堆）
    if (!isBig(c)) {
      if (s.usedReign?.[c.id]) w *= SEEN_W;
      const k = whoKey(c);
      if (k && s.lastWho?.[k] != null && absYear(s) - s.lastWho[k] < WHO_COOL) w *= WHO_W;
    }
    return w;
  });
  if (got && !got.again && oldOf(s, meta, got)) s.lastOld = qNow;
  return got;
}
// 日常帖：两张不同的事
function dailyPool(s, cards, meta) {
  const d = deckOf(cards);
  // 讲道帖：主角的线走完以后换一张（卡上写 arcEnd: true），原来那两张不再出（2026-12-22）
  const stage = (c) => !c.arcEnd && !d.endTeach.has(c.npc) ? true : !!c.arcEnd === !!meta?.arc?.[c.npc]?.end;
  return d.daily.filter((c) => !s.recent.includes(c.id) && (c.act !== 'teach' || stage(c)) && eligible(c, s, meta)
    && !(c.act === 'pill' && (s.v.l < pillCost(meta, s) || (s.pills || 0) >= PILL_MAX)));
}

export function deal(s, cards, rng, meta) {
  s.card = draw(s, cards, rng, meta);
  s.revealed = false;
  return s.card;
}
export function useSense(s) {
  if (s.sense <= 0 || s.revealed) return false;
  s.sense -= 1;
  s.revealed = true;
  return true;
}

// 把后续剧情（after、成败分支）和改写过的数值并进卡牌。_card 是卡本身要改的（出现条件）。
export function withAfter(cards, after) {
  const merge = (o, a) => (a ? { ...o, ...a, fail: o.fail || a.fail ? { ...(o.fail || {}), ...(a.fail || {}) } : undefined } : o);
  return cards.map((c) => {
    const a = after[c.id] || {};
    const card = { ...c, ...(a._card || {}) };
    card.req = upgradeReq(card.req);
    // 第三、四句批语：卡上 more，或者 after 里的 m0、m1
    const more = [...(c.more || [])];
    for (const k of Object.keys(a).filter((k) => /^m\d+$/.test(k)).sort()) more[Number(k.slice(1))] = merge(more[Number(k.slice(1))] || {}, a[k]);
    const out = { ...card, left: upgradeOpt(merge(c.left, a.left)), right: upgradeOpt(merge(c.right, a.right)) };
    if (more.length) out.more = more.filter(Boolean).map(upgradeOpt).map((o) => ({ ...o }));
    // like：第三、四句“剧情上算哪一句”，自己没写的记号从那一句抄过来
    for (const o of out.more || []) {
      const src = o.like && o.like !== o && optOf(out, o.like);
      if (!src || src === o) continue;
      for (const k of LIKE_KEYS) if (o[k] === undefined && src[k] !== undefined) o[k] = src[k];
    }
    return out;
  });
}

const LIKE_KEYS = ['set', 'unset', 'seed', 'fate'];
// 2026-12-20 数值：名声低于 FAME_PAD，批语里扣的名声按 名声/FAME_PAD 打折（最少 FAME_PAD_MIN）——名声坏到一定地步，再坏也坏不到哪去。
// 不然模拟里名声一路卖到 0、门散成了头号死法（常人七成五、全知全部）。批语上显示的数就是打过折的。
export const FAME_PAD = 25;
export const FAME_PAD_MIN = 0.3;
export const D_PAD = 25; // 道心同理（0 = 不打折）
export const lowPad = (s, k) => { const L = k === 'm' ? FAME_PAD : D_PAD; return L ? clamp((s.v?.[k] ?? L) / L, FAME_PAD_MIN, 1) : 1; };
export function scaled(s, fx, gold = false) {
  const out = {};
  const k0 = mult(s);
  for (const [k, dv] of Object.entries(fx || {})) {
    if (!dv) continue;
    out[k] = k === 'x' ? dv * realm(s).rate * XMULT : k === 'p' || (gold && k === 'l') ? dv : Math.round(dv * k0 * (dv < 0 && (k === 'm' || k === 'd') ? lowPad(s, k) : 1));
  }
  return out;
}
export function effects(s, side) {
  return okFx(s, s.card, optOf(s.card, side));
}
const lean = (v, mid, span = mid) => clamp((v - mid) / span, -1, 1);
// 渡劫时每道劫各看一样准备
function prepBonus(s) {
  if (!s.trial) return 0;
  const p = s.trial.prep || {};
  return ([p.heart, p.pill, p.guard][s.trial.step] ? PREP_BONUS : 0) + (s.trial.bonus || 0);
}
// 收益点：这句批语成了能得多少（只算加的）
export const gainPts = (fx) => Object.entries(fx || {}).reduce((g, [k, v]) => g + (v > 0 ? (k === 'p' ? 2 * v : k === 'l' || k === 'x' ? v / 2 : k === 'm' || k === 'd' ? v : 0) : 0), 0);
// 相关那一项偏离中间多少 → 把握加减：高于中间按 ODDS_UP，低于中间按 ODDS_DOWN
const tilt = (v, mid, span = mid) => { const t = lean(v, mid, span); return t > 0 ? ODDS_UP * t : ODDS_DOWN * t; };
// 渡劫：老公式（底数 0.88、±0.2），不动
function oddsTrial(s, opt) {
  const k = opt.kind;
  let p = (opt.fail.odds ?? OLD_BASE) + prepBonus(s) - TRIAL_HARD * s.realm;
  if ((s.relics || []).includes('shouzha')) p += SHOUZHA_TRIAL;
  if (k === 'fight') p += 0.07 * s.realm + 0.1 * lean(s.x, 50) - 0.05 + ((s.relics || []).includes('jian') ? 0.1 : 0);
  else if (k === 'talk') p += 0.2 * lean(s.v.m, 50) - (relicCost(s, 'jian') ? JIAN_TALK : 0);
  else if (k === 'money') p += 0.2 * lean(s.v.l, 50);
  else if (k === 'people') p += 0.2 * lean(s.v.p, 35);
  else if (k === 'mind') p += 0.05 * s.realm + 0.2 * lean(s.v.d, 50);
  return Math.round(clamp(p, 0.3, TRIAL_CAP) * 100) / 100;
}
// 这句批语的底数：写手写了 fail.odds 的减 OWN_SHIFT；没写的 BASE_ODDS，收益点过 GAIN_FREE 再往下扣
export const baseOdds = (opt) => (opt.fail.odds !== undefined ? opt.fail.odds - OWN_SHIFT : BASE_ODDS - Math.min(GAIN_ODDS_MAX, GAIN_ODDS * Math.max(0, gainPts(opt.fx) - GAIN_FREE)));
export function odds(s, opt) {
  if (!opt.fail) return 1;
  if (s.trial) return oddsTrial(s, opt);
  if (opt.qk) return questOdds(s, opt.qk, opt.bold);
  const b = baseOdds(opt);
  const p = b + kindLean(s, opt.kind) - (opt.kind === 'talk' && relicCost(s, 'jian') ? JIAN_TALK : 0) + (opt.kind === 'fight' && hasRelic(s, 'jian') ? 0.1 : 0) - (s.v.d < D_LOW ? D_LOW_ODDS : 0);
  return Math.round(clamp(p, Math.min(ODDS_FLOOR, b), 0.95) * 100) / 100; // 下限：不低于五成（底数本来就低于五成的，不低于底数）
}
// 标“险”：写手写了低把握的（原底数 0.88 下低于 RISKY_BELOW）；默认底数的批语不算险
export const isRisky = (opt) => !!opt.fail && (!!opt.bold || (opt.fail.odds !== undefined && opt.fail.odds < RISKY_BELOW));
// 人数照正文写的扣，不打折；灵石正文写了数目的也不打折（2026-12-22，原来写着走了五个、实扣四个）
// 正文写了灵石数目的，也不跟着在位年数涨（mult）：写着一百二十，第三十五年也收一百二十
const SAYS_L = /[零一两二三四五六七八九十百千\d]+(?:块|颗|枚)?灵石/;
const GOLD = new WeakMap();
const saysL = (c, opt, bad = false) => {
  let g = GOLD.get(opt);
  if (!g) {
    const has = (...a) => SAYS_L.test(a.flat(3).filter(Boolean).join(''));
    g = [has(c?.text, c?.pages, opt.label, opt.after), has(opt.fail?.after)];
    GOLD.set(opt, g);
  }
  return g[bad ? 1 : 0];
};
export const okFx = (s, c, opt) => scaled(s, opt.fx, saysL(c, opt));
const failFx = (s, opt) => {
  const gold = saysL(null, opt, true);
  return Object.fromEntries(Object.entries(scaled(s, opt.fail.fx, gold)).map(([k, v]) => [k, Math.round(k === 'p' || (k === 'l' && gold) ? v : v * FAIL_SCALE)]));
};
// 这一句批下去，会把哪几样批到 0（批语底下提醒用；只看办成了的情形）
export const drains = (s, fx) => ['l', 'p', 'm', 'd'].filter((k) => (fx?.[k] || 0) < 0 && s.v[k] > 0 && s.v[k] + fx[k] <= 0);
export function outcomes(s, side) {
  const opt = optOf(s.card, side);
  return { ok: okFx(s, s.card, opt), bad: opt.fail ? failFx(s, opt) : null, odds: odds(s, opt) };
}

// 把变化加到身上，返回实际动了多少
function apply(s, fx) {
  const before = { ...s.v, x: s.x };
  for (const [k, dv] of Object.entries(fx)) {
    if (k === 'x') s.x = clamp(s.x + dv, 0, 100);
    else if (k in s.v) s.v[k] = clamp(s.v[k] + dv, 0, CAP[k]);
  }
  const moved = {};
  for (const k of Object.keys(s.v)) if (s.v[k] !== before[k]) moved[k] = s.v[k] - before[k];
  if (s.x !== before.x) moved.x = s.x - before.x;
  // 一年里人进了多少、走了多少（年终“弟子在走”分开说进出，2026-12-18）
  if (moved.p && s.log) { if (moved.p > 0) s.log.pIn = (s.log.pIn || 0) + moved.p; else s.log.pOut = (s.log.pOut || 0) - moved.p; }
  return moved;
}
// 记下这批人是为什么来、为什么走的（n 带正负）
const pTag = (s, k, n) => { if (n && s.log) (s.log.pw ||= {})[k] = (s.log.pw[k] || 0) + n; };
// 批要事、批庶务让人数变了，逐笔记下（2026-12-18 盲玩：“我什么都没干，人就一直掉”）。
// 给界面用的约定，字段名别改：s.log.pEv = [{ label 批语原文（变量已替换）, n 实际进出人数（带正负）, by 'you' 亲手批 | 'stew' 执事代批（含闭关时、执事先批的） }]
// 旧存档 s.log 没有 pEv：读的地方一律按空数组算
const pEvAdd = (s, label, n, by, meta = null) => {
  if (!n || !s.log) return;
  let t = String(label || '');
  if (t.includes('{prev') && meta) t = fillPrev(meta, t);
  (s.log.pEv ||= []).push({ label: t, n, by });
};

// ended：刚过完的那一年（年底结算时传 s.turn - 1）；不传就只看弟子、记下哪项到了 0
function checkOver(s, ended = null) {
  if (s.v.p <= 0) return (s.over = 'san');
  zeroWatch(s, ended != null ? ended + 1 : null); // 年底结算里才到 0 的，期限是下一个年底
  if (ended != null) for (const k of ZERO_KEYS) { const z = s.zero?.[k]; if (z && s.v[k] <= 0 && z.due <= ended) return (s.over = SAN_OF[k]); }
  return null;
}
// 灵石、名声、道心到 0：记下期限、出一句提醒；补回来就撤掉。返回这一下新到 0 的提醒（没有就空串）
const ZERO_NAME = { l: '灵石', m: '名声', d: '道心' };
export const zeroDue = (s) => (s.season >= 3 || s.retreating ? s.turn + 1 : s.turn);
export function zeroWarnText(s, k, due) {
  const when = due > s.turn ? '明年年底' : '今年年底';
  const who = stewName(s);
  if (k === 'l') {
    const net = s.flowLast ? Object.values(s.flowLast).reduce((a, b) => a + b, 0) : null, n = s.zeroN?.l || 0;
    const head = [`${who}捧着账本来找你：“库里一文不剩了`, `${who}把空钱匣子搁在你案上：“库里又见底了`, `${who}站在门口没进来：“掌门，库里又空了`][Math.min(n, 2)];
    if (net > 0) return `${head}。好在香火还续得上，一季能进${net}灵石，先别往外掏了。”`;
    return `${head}${net < 0 ? `，一季还要往外贴${-net}灵石` : ''}。${when}还是空的，月例发不出，门就散了。得批几件进钱的。”`;
  }
  if (k === 'm') return `${who}从山下回来，脸色很难看：“山下都在骂青崖，名声坏到底了。${when}名声还是零，没人肯认青崖这块牌子，门就散了。”`;
  return `${who}在门口站了很久才进来：“掌门，弟子们这些日子都躲着您走。${when}道心还是这样，门里的人就散了。”`;
}
function zeroWatch(s, dueAt = null) {
  let fresh = '';
  for (const k of ZERO_KEYS) {
    const z = s.zero?.[k];
    if (s.v[k] > 0) {
      if (!z) continue;
      delete s.zero[k];
      const N = s.log?.notes, i = N ? N.indexOf(z.text) : -1, t = `${ZERO_NAME[k]}见过底，又补回来了。`;
      if (i >= 0) N.splice(i, 1); // 当年就补回来的，年终不再重念那句警告
      if (N && !N.includes(t)) N.push(t);
      continue;
    }
    if (z) continue;
    const due = dueAt ?? zeroDue(s);
    const text = zeroWarnText(s, k, due);
    (s.zero ||= {})[k] = { due, at: absYear(s), text };
    (s.zeroN ||= {})[k] = (s.zeroN[k] || 0) + 1;
    s.log?.notes.push(text);
    fresh += (fresh ? '\n' : '') + text;
  }
  return fresh;
}
// 眼下哪几项在 0、期限是哪年年底（给界面：[{ k, name, due, text, left }]，left = 还剩几个年底，0 表示今年年底）
// 到期仍是 0、门散的那一年，年终交代 / 出关页上最后一句
const SAN_NOTE = {
  'san-l': (s) => `${stewName(s)}把账本合上了：“库里空了这么久，月例一文没发出去。弟子们一拨一拨来磕头，都下山了。”`,
  'san-m': (s) => `${stewName(s)}从山下回来，什么也没说。山下已经没有人肯认青崖这块牌子，弟子们一个一个下了山。`,
  'san-d': (s) => `${stewName(s)}跪在你门外：“掌门，弟子们怕您。他们夜里收拾了东西，都走了。”`,
};
export const zeroList = (s) => ZERO_KEYS.filter((k) => s.zero?.[k] && s.v[k] <= 0).map((k) => ({ k, name: ZERO_NAME[k], due: s.zero[k].due, text: s.zero[k].text, left: s.zero[k].due - s.turn }));
function markUsed(s, c) {
  s.used[c.id] = true;
  if (c.re && (s.lastAt ||= {})[c.id] != null) (s.reN ||= {})[c.id] = (s.reN[c.id] || 0) + 1; // 重出了一回（换说法轮到第几种）
  (s.lastAt ||= {})[c.id] = absYear(s);
  (s.usedReign ||= {})[c.id] = true;
  { const k = whoKey(c); if (k && !c.act) (s.lastWho ||= {})[k] = absYear(s); }
  s.recent = [c.id, ...s.recent].slice(0, RECENT);
}
const R = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------- 一年 ----------
const snap = (s) => ({ ...s.v, x: s.x, age: s.age, pills: s.pills });
// 道：批语的倾向攒得最多、至少三回的那一种
// 强硬的批语在日常帖里少，攒一回多算一点，免得这条路几乎走不出来
const DAO_W = { ying: 1.6 };
export function topDao(s) {
  const e = Object.entries(s.dao || {}).sort((a, b) => b[1] - a[1]);
  return e[0] && e[0][1] >= 3 && e[0][1] > (e[1]?.[1] || 0) ? e[0][0] : null;
}

// ---------- 案头 ----------
// 一年四季，每季案头摆六到九件事：一两件“要事”（写好的故事帖，三四种批法），其余是一行字的庶务。
// 亲手批一件，就少修炼一分；没批的交给执事，执事照自己的脾气办，办得多了越来越熟。
// 修为满了要闭关渡劫：闭关几年，这几年全归执事，攒下的要事等你出关。
export const SEASONS = ['春', '夏', '秋', '冬'];
export const SEASON_X = 3; // 一季全交给执事，能修的修为（再乘境界的系数）
export const CHORE_COST = 0.5; // 亲手批一件庶务，少修的
export const STORY_COST = 1; // 亲手批一件要事，少修的
export const HAND_X = 0.5; // 交给执事的庶务，每件至少保住的修为（2026-12-21 作者：交执事不能是 +0）。0.5 时全知飞升 58%、0.35 时 49%、0.25 时 39%（常人都在 6–7%，0.5 时 15%），先取 0.25，作者 2026-12-21 定为 0.5
export const RETREAT_X = 8; // 闭关一年的修为
export const RETREAT_L = 2; // 闭关一年的花销（石室聚灵、护关弟子），再乘 1+境界×0.5
export const retreatCost = (s) => Math.round(RETREAT_L * (1 + 0.5 * s.realm));
export const STEWARD0 = { id: 'qian', name: '钱伯', dao: 'jing', xp: 0 };
export const ZHOU = { id: 'zhou', name: '周账房', dao: 'jing', xp: 0 };
// 门里的屋子：每处 0–3 级，传代
export const BLD = {
  dan: { name: '丹房', desc: '每层每年有几分几率出一颗破境丹，炼丹便宜一成半' },
  cang: { name: '藏经阁', desc: '每层修炼快一成二' },
  gate: { name: '山门', desc: '每层少出岔子，弟子少走一成半' },
  field: { name: '灵田', desc: `每层每季收${cnNum(FIELD_IN * 10)}灵石` },
};
export const bldLv = (meta, k) => (meta?.bld || {})[k] || 0;
// 门风：你和执事一年年的批法积出来的
export const FENG_NAME = { jing: '精打细算', ren: '厚道', ying: '强横', yin: '清静' };
export function addFeng(meta, dao, w = 1) {
  if (!meta || !dao || !FENG_NAME[dao]) return;
  const f = (meta.feng ||= { jing: 0, ren: 0, ying: 0, yin: 0 });
  f[dao] = (f[dao] || 0) + w;
}
export function fengOf(meta) {
  const e = Object.entries(meta?.feng || {}).sort((a, b) => b[1] - a[1]);
  if (!e.length || e[0][1] < 10 || e[0][1] < (e[1]?.[1] || 0) * 1.4) return null;
  return e[0][0];
}
// 门史：一年记一行
const chronSelf = (s, b) => (b.brief || '').includes(b.who) || /执事|钱伯|周账房|账房/.test(b.who) || b.who === stewName(s) || /掌门令|接任|接位|坐化|新丧/.test(b.brief || '');
// back：已经过了年（turn、age 已加一）再记这一年的事，往回退一年
function chron(s, meta, text, back = 0) {
  if (!meta || !text) return;
  (meta.chron ||= []).push({ g: s.gen, n: s.heir.name, y: s.turn + 1 - back, a: s.age - back, t: text });
  if (meta.chron.length > 800) meta.chron.splice(0, meta.chron.length - 800);
}
// 这一季全交出去能修多少（藏经阁加成）
// 第一年亲手批不扣修为（新掌门先熟悉门里的事）
export const freeYear = (s) => s.turn === 0;
// 这一季交给执事的庶务（没批的 + 执事先批了的；亲手批的不算）。按钮上的数和季末结算都从案头算，两处一致
export const handedChores = (s) => (s.desk || []).filter((it) => it.k === 'chore' && it.done?.by !== 'you').length + (s.small?.n || 0);
// 基数 = max(全交的修为 − 亲批耗时, 每件交执事的庶务 0.5)，后一项不超过全交的修为
export const deskBase = (s) => Math.max(0, SEASON_X - (freeYear(s) ? 0 : s.cost || 0), Math.min(SEASON_X, HAND_X * handedChores(s)));
export const deskGain = (s, meta) => deskBase(s) * realm(s).rate * (1 + 0.12 * bldLv(meta, 'cang')) * dMul(s) * ((s.relics || []).includes('shouzha') ? SHOUZHA_X : 1);
const baseSteward = (meta) => (meta?.qianGone ? { ...ZHOU, xp: meta.stewardXp?.zhou || 0 } : { ...STEWARD0, xp: meta?.stewardXp?.qian || 0 });
// 执事卸任：钱伯是告老，弟子是换回原来的
export function stewardOut(s, meta) {
  const st = s.steward || {};
  (meta.stewardXp ||= {});
  if (st.id === 'qian') { meta.qianGone = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '钱伯告老还乡', label: '', w: 2.5 }); }
  else if (st.id && st.id !== 'zhou') meta.stewardXp[st.id] = st.xp || 0;
  s.steward = baseSteward(meta);
}
// 亲手批了精明省钱的那句：钱进了账，心里也亏了一点
// 扣几点道心（0 不扣）；界面预览也可以用
export const stingyN = (opt, big = false) => { const f = opt?.fx || {}; return opt?.dao === 'jing' && f.l > 0 && !(f.d < 0) && !(f.p < 0) && !(f.m < 0) ? (big && f.l >= 6 ? 2 : 1) : 0; };
function stingy(s, opt, moved, big = false) {
  const n = stingyN(opt, big);
  if (!n) return moved;
  const e = apply(s, { d: -n });
  if (e.d) moved.d = (moved.d || 0) + e.d;
  return moved;
}
// 执事的威望：交给他的事越多越高，你亲手批的多就降。高了会先替你批，弟子执事会成接班人选
export const stewPow = (s) => s.steward?.pow || 0;
export const powWord = (s) => { const p = stewPow(s); return p < 20 ? '' : p < 45 ? '有些威望' : p < 65 ? '门里都听他的' : '大权在握'; };
const bumpPow = (s, n) => { if (s.steward) s.steward.pow = clamp((s.steward.pow || 0) + n, 0, 100); };
export const STEWARD_DAO = { jing: '精明：省灵石，也凉人心', ren: '仁厚：肯花钱，人心暖', ying: '强硬：立威，也树敌', yin: '避世：少生事，也少进项' };
const STEWARD_ORDER = { jing: ['jing', 'yin', 'ying', 'ren'], ren: ['ren', 'yin', 'jing', 'ying'], ying: ['ying', 'jing', 'ren', 'yin'], yin: ['yin', 'jing', 'ren', 'ying'] };
export const stewardSkill = (s) => Math.min(1, (s.steward?.xp || 0) / 150);
export const stewardWord = (s) => { const k = stewardSkill(s); return k < 0.2 ? '生手' : k < 0.5 ? '渐熟' : k < 0.9 ? '老练' : '滴水不漏'; };
export const optKeys = (c) => ['left', 'right', ...(c.more || []).map((_, i) => 'm' + i)];
export const optOf = (c, k) => (/^m\d+$/.test(k) ? (c.more || [])[Number(k.slice(1))] : c[k]);

// 修为满了：执事来问闭关几年
const ASK = {
  id: 'ask', who: '执事 · 后山石室', hook: '修为满了', brief: '闭关渡劫', urgentAsk: true,
  text: '掌门修为已到圆满，再往上就是破境的关口。石室打扫过了。您闭关这几年，门里的庶务我照旧办；要紧的事我不敢替您拿主意，只能先压着，等您出关。',
  heart: '执事心里也怕：您一闭就是好几年，万一出不来，这满山的人往哪儿去？',
  left: { label: '闭关三年', retreat: 3, dao: 'ying', fx: {}, after: '你进了石室。门在身后合上，外头的事，这三年都与你无关了。' },
  right: { label: '闭关七年', retreat: 7, dao: 'yin', fx: {}, after: '你进了石室。七年，够一个外门弟子长成大人。' },
  more: [
    { label: '闭关十五年，不破不出', retreat: 15, dao: 'yin', fx: {}, after: '你进了石室，吩咐执事：十五年内，天塌下来也别叫你。' },
    { label: '门里离不开，今年先不闭', dao: 'ren', fx: {}, after: '你把这个念头压了下去。修为是满了，可寿数不等人。' },
  ],
};
// 炼气破筑基：一年、三年、七年（2026-12-22：头一回破境别太久）
const ASK_ONE = { label: '闭关一年', retreat: 1, dao: 'ying', fx: {}, after: '你进了石室。只给自己一年，成不成都得出来。' };
// 这一脉头一回问闭关用原文，往后每回轮着用 sys-text.js 的 ASK_RE（计数记在 s.reN.__ask，跨代带着）
function askCard(s) {
  const n = (s.reN ||= {}).__ask || 0;
  s.reN.__ask = n + 1;
  const r = n && ASK_RE.length ? ASK_RE[(n - 1) % ASK_RE.length] : null;
  const A = s.realm === 0 ? { ...ASK, left: ASK_ONE, right: ASK.left, more: [ASK.right, ASK.more[1]] } : ASK;
  return r ? { ...A, ...(r.text ? { text: r.text } : {}), ...(r.heart ? { heart: r.heart } : {}) } : A;
}
export const retreatBonus = (years) => (years >= 15 ? 0.08 : years >= 7 ? 0.04 : years >= 2 ? 0 : -0.04); // 只闭一年：每关少四分（2026-12-22）
// 天时（2026-12-17，见 design/plan-tianshi.md）：飞升那道劫看出关那一年的天。北边的雷云 SKY_CYCLE 年一转：
// 天净两年（飞升劫每关 +SKY_GOOD）、云聚两年、雷厚四年（每关 −SKY_BAD）、雷稀两年。只管元婴渡的飞升劫，按这一脉的年份（absYear）算，跨代连着。
// 要拿到它，得看懂几年一转、掐着出关的年份闭关（闭关三、七、十五年），或者肯压着修为等几年。
export const SKY_CYCLE = 10;
export const SKY_OFF = 1; // 旧存档用：absYear 9、10 头一回天净。新开山的一脉随机（meta.skyOff，0–9）
export const skyOf = (s) => s?.skyOff ?? SKY_OFF;
export const SKY_GOOD = 0.35;
export const SKY_BAD = 0.3;
export const SKY = [
  { id: 'jing', name: '天净', len: 2, fx: SKY_GOOD, say: '夜里天色干净，北边听不见雷。' },
  { id: 'ju', name: '云聚', len: 2, fx: 0, say: '北边的云又一层层聚起来了。' },
  { id: 'hou', name: '雷厚', len: 4, fx: -SKY_BAD, say: '北边的雷云压得很低，夜夜闷雷。' },
  { id: 'xi', name: '雷稀', len: 2, fx: 0, say: '北边的雷声，一年比一年稀了。' },
];
export const skyPhase = (y, off = SKY_OFF) => ((((y + off) % SKY_CYCLE) + SKY_CYCLE) % SKY_CYCLE);
export function skyAt(y, off = SKY_OFF) {
  let p = skyPhase(y, off);
  for (const k of SKY) { if (p < k.len) return k; p -= k.len; }
  return SKY[0];
}
// 闭关 years 年、出关那年渡劫，天时给飞升劫每关加减多少（不是飞升劫就是 0）
export const skyFx = (s, years = 0) => (s.realm === REALMS.length - 1 ? skyAt(absYear(s) + years, skyOf(s)).fx : 0);
// 石室墙上前人刻的：最近两回天净起头的年份，离今年几年（这一脉开山以前的不算）
export function skyMarks(s) {
  const now = absYear(s), out = [];
  for (let y = now; y >= 0 && out.length < 2; y--) if (skyPhase(y, skyOf(s)) === 0 && y < now) out.push(now - y);
  return out;
}
const CN_N = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
// 每关加减几成（给玩家看的说法）
// 不是整成的（比如 0.32）前面加“约”
const chengTxt = (v, more) => `${Math.abs(v * 10 - Math.round(v * 10)) > 0.01 ? '约' : ''}${more}${CN_N[Math.round(v * 10)]}成`;
export const SKY_FX_TEXT = `天净那年出关，每关${chengTxt(SKY_GOOD, '多')}把握；雷厚那年出关，每关${chengTxt(SKY_BAD, '少')}`;
// 盲玩（2026-12-17）：规则要讲清，答案留给玩家自己算。周期结构写明，今年是哪一段、哪年出关赶上什么，玩家自己推
export const SKY_HINT = `老执事说，飞升那道劫看出关那一年的天。北边的雷云${CN_N[SKY_CYCLE]}年一转：${SKY.map((k) => k.name + CN_N[k.len] + '年').join('、')}，转完又从天净起头。${SKY_FX_TEXT}；云聚、雷稀不加不减。`;
// 今年天象，带名字
export const skyLine = (s) => { const k = skyAt(absYear(s), skyOf(s)); return `今年天象·${k.name}：${k.say}`; };

function freshLog(s) { return { before: snap(s), lines: [], notes: [], why: {} }; }

// 新的一年
export function startYear(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.log = freshLog(s);
  if (meta) meta.realmNow = s.realm; // 界面上 pillCost(meta) 没传 s 时按这个境界算价
  s.act = null;
  s.npc = null;
  s.steady = false;
  s.trialYear = false;
  s.seen = {};
  s.yearSeals = 0;
  s.yearChores = 0;
  s.world = null;
  s.season = 0;
  s.out = null;
  s.worldAgain = false;
  fixMeta(meta);
  fixRun(s);
  // 神识：每年开春回一次
  const senseCap = SENSE_START + s.realm * SENSE_PER_REALM;
  if (s.turn > 0 && s.sense < senseCap) s.sense += 1;
  // 江湖大事：到了年份，这一年春夏秋各一件。第一件在第 5–8 年；太久没大事就提前
  if (meta.worldNext == null) meta.worldNext = absYear(s) + WORLD_FIRST[0] - 1 + Math.floor(rng() * (WORLD_FIRST[1] - WORLD_FIRST[0] + 1));
  if (dryYears(s) >= DRY_WORLD && meta.worldNext > absYear(s)) meta.worldNext = absYear(s);
  // 大目标到期前后一年，江湖大事往后让
  if (meta.quest && absYear(s) >= meta.quest.due - 1 && meta.worldNext <= meta.quest.due + 1) meta.worldNext = meta.quest.due + 2;
  if (absYear(s) >= meta.worldNext) {
    const all = [...new Set(cards.filter((c) => c.world && c.step === 0 && eligible(c, s, meta)).map((c) => c.world))].filter((w) => !worldBlocked(s, meta, w));
    let ids = all.filter((w) => !(meta.worldDone || []).includes(w));
    // 都出过了：前几代出过的，换个说法再来一回（卡上写 again）
    if (!ids.length) {
      const back = all.filter((w) => (meta.worldGen[w] ?? 0) < s.gen);
      const g0 = Math.min(...back.map((w) => meta.worldGen[w] ?? 0));
      ids = back.filter((w) => (meta.worldGen[w] ?? 0) === g0);
      if (ids.length) s.worldAgain = true;
    }
    meta.worldNext = absYear(s) + WORLD_GAP[0] + Math.floor(rng() * (WORLD_GAP[1] - WORLD_GAP[0]));
    if (ids.length) { s.world = ids[Math.floor(rng() * ids.length)]; if (!(meta.worldDone ||= []).includes(s.world)) meta.worldDone.push(s.world); meta.worldGen[s.world] = s.gen; }
  }
  s.nyCard = s.turn > 0 ? newYearCard(s, cards, meta, rng) : null;
  return openDesk(s, cards, meta, heirs, rng, chores);
}

// 开年大事：过完年，开春头一件。一半是议修屋子，一半是开年的大事帖
const BUILD_AFTER = {
  dan: ['柴房边垒起一间砖屋，泥炉换了铜炉。看炉的弟子把药名一样样贴在墙上。', '丹房添了药房和铜鼎，炉火日夜不熄，山腰上飘着药香。', '丹炉搬进了后山的石殿，风吹不着，雨淋不着，外派的人闻着味就来打听。'],
  cang: ['旧屋里钉起一排书架，樟木箱里的经卷总算见了光。', '书架加了两层，又盖了半间阁楼，弟子们抢着来抄经。', '三层经楼落成，顶层是静室。你在里面坐了一夜，比在石室里还清明。'],
  gate: ['山门前立起石门，添了门房。外人上山，总算有人先拦一拦。', '百级石阶修到山腰，牌楼上刻着青崖二字，远远就看得见。', '护山大阵布成那天，山门外起了一层薄雾，生人走进来就转回原处。'],
  field: ['荒坡开出五亩梯田，头一季的灵稻长得稀，可总归是自家的。', '石渠引来了山泉，又开了五亩，秋收时伙房的米缸第一回装满。', '田边埋下聚灵石，一年三熟，钱伯算账时手都在抖。'],
};
// 开年议事的头一段：去年门里人数怎么变的（2026-12-17：原来每年一字不差）
function nyLine(s) {
  const y = s.yearSum || {};
  const v = s.v;
  return y.dp < 0 ? `去年门里少了${cnP(-y.dp)}人，眼下${cnP(v.p)}人。` : y.dp > 0 ? `去年门里多了${cnP(y.dp)}人，眼下${cnP(v.p)}人。` : `去年门里人数没动，还是${cnP(v.p)}人。`;
}
const BUILD_COST = [20, 50, 90]; // 两百、五百、九百灵石（第三层原一千二：家大业大线降到五百以后攒不到）
// 境界越高，屋子能修得越高：炼气只能修一层，筑基两层，金丹以上三层
export const bldCap = (s) => Math.min(3, (s.realm || 0) + 1);
// 开年议事：每年换一个话题（人、钱、道心、名声、外头的事），按局面挑最要紧的，去年说过的今年不说。
// 2026-12-18 第二代测试：年年是同一个修屋子的帖子。修屋子挪出去，单独一张“动土”帖，隔几年才来一回。
const NY_TALK = {
  people: {
    name: '人', hook: '今年怎么留人', brief: '开年议留人',
    say: (s) => [`说到人，他把名册翻到最后几页，划掉的名字比去年多。${s.v.m < RECRUIT ? `名声只有${s.v.m}，山下很少有人来拜师。` : ''}他问您今年拿什么留人。`,
      `他说伙房里已经有人在打听山下的活计了，再不想法子，开了春还得走几个。`],
    opts: [
      { label: '月例添一成，先稳住人', kind: 'money', dao: 'ren', fx: { l: -8, p: 2 }, after: '月例袋子沉了一点，伙房也多了一个菜。年底点名，走的人比往年少。' },
      { label: '派人下山招徒', kind: 'people', dao: 'ying', fx: { l: -5, p: 2, d: -1 }, after: '几个能说会道的弟子下山跑了一个月，领回来一串半大孩子。新人毛躁，老弟子嫌吵，可山上总算热闹了。' },
      { label: '去留随缘，不强留', kind: 'mind', dao: 'yin', fx: { d: 2, p: -1 }, after: '你说想走的就让他走，留下的才是自己人。开春果然又走了一个。执事没再劝，只是把名册收得很仔细。' },
    ],
  },
  money: {
    name: '钱', hook: '今年的饭碗', brief: '开年议钱粮',
    say: (s) => [`说到钱，库里只剩${s.v.l * 10}灵石，他把算盘推过来，说照去年的花法撑不到秋后。`,
      `他把去年的进出念了一遍，出的比进的多，问您今年先顾哪头。`],
    opts: [
      { label: '先缩开支：月例减一成', kind: 'money', dao: 'jing', fx: { l: 8, p: -1 }, after: '月例少了一成，伙房的菜也减了一样。有个弟子嘀咕了两句，开春就下了山，库里却总算见了底下的余钱。' },
      { label: '接山下的护院、押镖活计', kind: 'money', dao: 'ying', fx: { l: 8, m: -2 }, after: '弟子们轮着下山给商号押镖，一年下来挣了不少。只是山下有人说，青崖派如今也做起了镖局的买卖。' },
      { label: '把库里几件旧法器当了', kind: 'money', dao: 'yin', fx: { l: 7, d: -2 }, after: '当铺的朝奉拿放大镜看了半天，给的价不高。东西是祖上传下来的，你签字的时候手停了一下。' },
    ],
  },
  mind: {
    name: '道心', hook: '掌门的心事', brief: '开年议掌门的心',
    say: () => ['说到这儿他停了停，说门里人都瞧着掌门的脸色，您这一年心不定，底下人也跟着慌。',
      '他没提账，只说您夜里屋里的灯总亮到三更，问是不是有什么放不下的事。'],
    opts: [
      { label: '闭门静坐一个月', kind: 'mind', dao: 'yin', fx: { d: 4, l: -3 }, after: '你在石室里坐了一个月，出来时眼睛是清的。门里的事攒了一案头，执事替你压着，没出乱子。' },
      { label: '请山下寺里的老和尚来讲经', kind: 'talk', dao: 'ren', fx: { d: 3, l: -3, m: 1 }, after: '老和尚讲了三天，讲的都是种地、挑水的事。你听着听着，心里那块石头不知什么时候落了地。' },
      { label: '照常理事，心乱就多做事', kind: 'mind', dao: 'jing', fx: { d: 2, m: -1 }, after: '你一早就坐到案前，一件件批下去。批到天黑，心里那点乱，倒真被事情压住了。' },
    ],
  },
  fame: {
    name: '名声', hook: '山下怎么说青崖', brief: '开年议名声',
    say: (s) => [`说到名声，他说山下提起青崖，十个人里有八个要想一想才记得${s.v.m < RECRUIT ? '，所以很少有人来拜师' : ''}。他问今年要不要出去露露脸。`,
      `他说县里新开了两家武馆，抢的都是原本要上青崖的孩子。名声这东西，不去养就淡了。`],
    opts: [
      { label: '办一场开山讲道，请四邻来听', kind: 'talk', dao: 'ying', fx: { m: 5, l: -8 }, after: '讲道那天山门口停满了车马。你讲得不算好，可来的人回去都说青崖派气派。' },
      { label: '派弟子下山义诊、修桥', kind: 'people', dao: 'ren', fx: { m: 3, l: -4 }, after: '弟子们在山下修了一座石桥，桥头刻着“青崖”两个小字。过桥的人走着走着就记住了。' },
      { label: '名声是别人嘴里的，不去管', kind: 'mind', dao: 'jing', fx: { d: 2, m: -1 }, after: '你说青崖的名声在山上，不在山下的嘴里。执事叹了口气，把请帖收了回去。' },
    ],
  },
};
function nyTopics(s, meta, pool) {
  const y = s.yearSum || {}, v = s.v;
  const net = Object.values(seasonFlow(s, meta)).reduce((a, b) => a + b, 0);
  return {
    people: v.p < PANIC_BELOW + 8 ? 5 : (s.pFall || 0) >= 2 || y.dp <= -3 ? 3 : y.dp < 0 ? 1.5 : 0.4,
    money: v.l < 15 ? 5 : net < 0 ? 2 : v.l < 40 ? 1 : 0.3,
    mind: v.d < 30 ? 4 : v.d < 45 ? 1.5 : 0.3,
    fame: v.m < RECRUIT ? 3.5 : v.m < 45 ? 1.2 : 0.3,
    out: pool.length ? 2.5 : -1, // 外头的事（写好的开年帖）没有急事时优先；只出议事帖那版全知飞升掉到 3%
  };
}
function newYearCard(s, cards, meta, rng) {
  const pool = cards.filter((c) => c.newyear && !c.part && eligible(c, s, meta) && !s.recent.includes(c.id));
  // 交接期的开年帖（req.year 写了 [起, 止]）：先出，不等
  const soon = pool.filter((c) => yearEnd(c) != null);
  if (soon.length) { s.nyTopic = 'out'; s.nyTopics = ['out', ...(s.nyTopics || []).slice(0, 1)]; return pick(soon, rng); }
  // 写好的开年帖和动土帖照原来的比例出（2026-12-18：议事帖顶替写好的开年帖，全知飞升从约 15% 掉到 3%，退回）；
  // 两样都没有的年份，才出按局面换话题的议事帖，不再年年是修屋子
  const ups = Object.keys(BLD).filter((k) => bldLv(meta, k) < bldCap(s) && BUILD_COST[bldLv(meta, k)] <= s.v.l - 6);
  // 这一代的大事要看山门、屋子（2026-12-22）：动土帖多来，要修的那处一定摆上来
  const want = questWants(meta).filter((k) => ups.includes(k));
  const lastY = s.nyBuildAt === absYear(s) - 1;
  const useBuild = ups.length && (!pool.length || rng() < (want.length ? (lastY ? 0.5 : 0.9) : lastY ? 0.15 : 0.45));
  if (useBuild) { s.nyBuildAt = absYear(s); s.nyTopics = ['build', ...(s.nyTopics || []).slice(0, 1)]; return buildCard(s, meta, rng, ups, want); }
  if (pool.length) { s.nyTopics = ['out', ...(s.nyTopics || []).slice(0, 1)]; return pick(pool, rng); }
  const sc = nyTopics(s, meta, pool);
  // 去年说过的今年不说；前年说过的，除非火烧眉毛（4 分以上）也先不说
  const last2 = s.nyTopics || (s.nyTopic ? [s.nyTopic] : []);
  // 议事帖只在门里真有难处时才出（3 分以上）；平常年份空着，和原来一样（2026-12-18：每个空年都出议事帖，全知飞升掉到约 9%）
  const keys = Object.keys(sc).filter((k) => k !== 'out' && sc[k] >= 3 && k !== last2[0] && (k !== last2[1] || sc[k] >= 4));
  if (!keys.length) return null;
  const top = keys.map((k) => [k, sc[k] + rng() * 0.8]).sort((a, b) => b[1] - a[1])[0][0];
  s.nyTopic = top;
  s.nyTopics = [top, last2[0]].filter(Boolean);
  if (top === 'out') return pick(pool, rng);
  const T = NY_TALK[top];
  const say = T.say(s);
  const v = (s.nyTalkN = (s.nyTalkN || 0) + 1) % say.length;
  const [a, b, c] = T.opts.map((o) => ({ ...o, fx: { ...o.fx } }));
  return {
    id: 'ny_talk', who: '执事 · 开年议事', newyear: true, hook: T.hook, brief: T.brief,
    text: `正月初五，${stewName(s)}把今年的账摊在你案上。${nyLine(s)}${say[v]}`,
    heart: '执事心里早有主意，只是这种事，他得听掌门一句话。',
    left: a, right: b, more: [c],
  };
}
export { NY_BUILD_OPEN };
// 动土帖：由 newYearCard 照原来的比例挑出（写好的开年帖和动土二选一），文字与议事帖分开
function buildCard(s, meta, rng, ups, want = []) {
  const mixed = ups.slice().sort(() => rng() - 0.5);
  const first = want.length ? want[Math.floor(rng() * want.length)] : null;
  const pickK = (first ? [first, ...mixed.filter((k) => k !== first)] : mixed).slice(0, 3);
  const opt = (k, i) => {
    const lv = bldLv(meta, k);
    const cost = BUILD_COST[lv];
    return { label: `修${BLD[k].name}（${['一', '二', '三'][lv]}层）`, kind: 'money', dao: ['ying', 'ren', 'yin'][i] || 'ying', up: k, fx: { l: -cost }, after: BUILD_AFTER[k][lv] + `（${BLD[k].desc}。）` };
  };
  const os = pickK.map(opt);
  const lines = pickK.map((k) => `${BLD[k].name}${bldLv(meta, k) ? '眼下是' + ['', '一', '二', '三'][bldLv(meta, k)] + '层' : '还没修'}`).join('，');
  const no = { label: '今年不动土', kind: 'money', dao: 'jing', fx: { l: 2 }, after: '钱留在库里。弟子们有些失望，可这一年的饭碗是满的。' };
  // 开头一句按年份轮着用，和上回出的那句不同（meta.nyBuildV 记上回那句；旧存档没有，当没出过）
  let bv = absYear(s) % NY_BUILD_OPEN.length;
  if (bv === meta.nyBuildV) bv = (bv + 1) % NY_BUILD_OPEN.length;
  meta.nyBuildV = bv;
  return {
    id: 'ny_build', who: '工匠 · 动土', newyear: true, hook: '今年动不动土', brief: '开春议修屋子',
    text: `${NY_BUILD_OPEN[bv]}${stewName(s)}把屋子的情形报了一遍：${lines}。库里的钱只够动一处，动了哪处，这一年门里就围着哪处转。也可以一处都不动，钱留着过日子。`,
    heart: NY_BUILD_HEART[absYear(s) % NY_BUILD_HEART.length], // 心声 5 句、开头 17 句各按年份轮，两个数互质，搭配八十多年不重
    left: os[0], right: os[1] || no,
    more: [...os.slice(2), ...(os[1] ? [no] : [])],
  };
}

// 一季的案头
// 见底时点名出的帖子（新写的在 more/low.json）：同一样东西 LOW_GAP 年里最多一张，没出过的、隔得最久的先来。
// 年年都给的话，普通玩家几乎饿不死（四代内散门 72% → 55%）
export const LOW_GAP = 8;
export const LOW = {
  l: ['poor', 'low_l_work', 'xc_d_broke', 'low_l_credit', 'n3_v_poor_sword', 'g3_south_tea', 'g4_fall_bell', 'lt_mihang_qi'],
  m: ['n3_v_fame_low', 'low_m_mud', 's1_scorn1', 'scorn', 'n6_m_lo_stone'],
  d: ['low_d_night', 'n6_d_lo_monk', 'n3_v_dao_low'],
};
function lowCard(s, cards, meta, k) {
  const at = (c) => s.lastAt?.[c.id] ?? -99;
  return cards.filter((c) => LOW[k].includes(c.id) && absYear(s) - at(c) > 1 && eligible(c, s, meta)).sort((a, b) => at(a) - at(b) || LOW[k].indexOf(a.id) - LOW[k].indexOf(b.id))[0] || null;
}

export function openDesk(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.phase = 'desk';
  s.card = null;
  s.last = null;
  s.choreDGain = 0;
  s.deskIdx = null;
  s.cost = 0;
  s.ledger = [];
  s.retreatPending = null;
  s.seasonBefore = snap(s);
  s.choreIdx = null;
  s.chainN = 0;
  roster(s, meta, heirs);
  checkSteward(s, meta, heirs);
  fixMeta(meta);
  fixRun(s);
  s.xianbi = pickXianbi(s, meta);
  const items = [];
  const has = (c) => items.some((it) => it.card?.id === c.id);
  const add = (c) => {
    if (!c || has(c)) return;
    if (isBig(c)) s.lastBig = absYear(s);
    if (c.id !== 'ask' && prevCard(s, meta, c)) bumpPrev(s);
    items.push({ k: 'story', card: c.id === 'ask' ? c : dress(s, meta, c), done: null });
  };
  // 主线帖、大目标帖（heart.js）：摆上来就占掉一张随机要事的位置
  let heartN = 0;
  const addHeart = (c, extra) => { if (!c || has(c)) return; s.lastBig = absYear(s); items.push({ k: 'story', card: { ...dress(s, meta, c), ...extra }, done: null }); heartN += 1; };
  questSnap(s, meta, heirs);
  // 大目标到期那年开春：三场最先打，打完才轮到闭关的事（那一帖挪到夏天）
  const fight = questDue(s, meta);
  if (fight) addHeart(nextQuest(s, meta, heirs, cards, rng));
  if (s.season === 0 && s.nyCard) { const c = s.nyCard; if (!fight) items.push({ k: 'story', card: reOn(s, c) ? reFill(s, meta, c, { ...c }) : c, done: null, ny: true }); s.nyCard = null; }
  while ((s.backlog || []).length && items.length < 3) add(s.backlog.shift());
  if (s.season === 0) s.askLate = false;
  if ((s.season === 0 || s.askLate) && s.x >= 100 && !founderLocked(s)) { if (fight) s.askLate = true; else { add(askCard(s)); s.askLate = false; } }
  // 新掌门头一季：案头只放开局那张要事和三件庶务
  let cut = false;
  if (s.turn === 0 && s.season === 0 && !s.bio.length) { const c = draw(s, cards, rng, meta); if (c.first) { add(c); cut = s.firstCut !== false; } }
  if (s.world && s.season < 3) {
    const list = cards.filter((c) => c.world === s.world && c.step === s.season && !c.part && eligible(c, s, meta));
    if (list.length) add(pick(list, rng, (c) => (c.req ? 4 : 1)));
  }
  if (!cut && !fight) {
    const q = nextQuest(s, meta, heirs, cards, rng);
    if (q) addHeart(q);
    // 一季最多一张主线帖；大目标开口那一季先不插别的
    const a = q && questOf(q.id)?.step === 'start' ? null : nextArc(s, meta, heirs, cards);
    if (a) addHeart(a.c, { arc: arcTag(s, a.id, a.step, heirs) });
  }
  // 见了底：下一季案头必有一张能补回来的帖子（原来全凭抽，盲玩新手眼看着散，2026-12-22）
  const lowK = cut || fight ? null : ZERO_KEYS.find((k) => s.zero?.[k] && s.v[k] <= 0 && absYear(s) - (s.lowAt?.[k] ?? -99) > LOW_GAP);
  const low = lowK && lowCard(s, cards, meta, lowK);
  if (low) { add(low); (s.lowAt ||= {})[lowK] = absYear(s); }
  // 太久没大事：这一季多一张要事，先从大事里挑
  const dryMore = !cut && dryYears(s) >= DRY_MORE;
  let want = cut || fight ? 0 : 1 + (rng() < 0.45 ? 1 : 0) + (dryMore ? 1 : 0);
  // 摆了主线帖、大目标帖，就少摆随机的要事；没摆的季节照旧
  if (heartN) want = Math.max(items.length, want);
  for (let k = 0; k < 6 && items.length < want + (items.length && !heartN ? 1 : 0) && items.length < (dryMore ? 4 : 3); k++) {
    const daily = dailyPool(s, cards, meta).filter((c) => !has(c));
    const bigFirst = dryMore && k === 0;
    const c = !bigFirst && daily.length && rng() < (s.season === 0 ? 0.5 : 0.3) ? pick(daily, rng) : draw(s, cards, rng, meta, items.map((it) => it.card.id), bigFirst ? { big: true } : null);
    if (c && !c.first) add(c);
    if (items.length >= want) break;
  }
  for (const ch of (s.dueNext || []).splice(0)) items.push({ k: 'chore', ch, done: null });
  // 庶务减半：一季的事照旧那么多，案头只摆两三件有分量的，剩下的合成一行归执事（s.small）
  const n = cut ? 3 : Math.max(3, 6 + Math.floor(rng() * 3) - items.length);
  const escN = items.filter((it) => it.k === 'chore').length;
  const show = Math.max(1, (cut || rng() >= DESK_THIRD ? DESK_CHORES[0] : DESK_CHORES[1]) - escN);
  const { shown, small } = pickChores(s, meta, heirs, rng, chores, Math.max(n, show), show);
  s.small = small.length ? { n: small.length, list: small, done: null } : null;
  const pre = stewPow(s) >= 55 ? Math.min(0.5, (stewPow(s) - 45) / 80) : 0;
  for (const ch of shown) {
    const it = { k: 'chore', ch, done: null };
    if (pre && !ch.due && !ch.isEsc && !ch.id.startsWith('recruit') && rng() < pre) {
      const o = stewardPick(s, ch.opts);
      it.done = { by: 'steward', pre: true, label: o.label, res: o.res, moved: runChore(s, ch, o, meta, heirs) };
      addFeng(meta, o.dao, 1);
    }
    items.push(it);
  }
  s.desk = items;
  return s;
}

// 弟子主线上线以前的存档（meta.arc 没有）：以前批过的主线旧帖补算心愿；案头、积压里还没批的，换成带心愿的新版
export function fixOldArcs(s, meta, cards, heirs) {
  for (const id of Object.keys(ARCS)) arcState(meta, id, cards);
  if (!s) return;
  const C = new Map(cards.map((c) => [c.id, c]));
  const fresh = (c) => (c && arcOf(c.id) && C.has(c.id) ? { ...dress(s, meta, C.get(c.id)), arc: arcTag(s, arcOf(c.id), 'beat', heirs) } : c);
  for (const it of s.desk || []) if (it.k === 'story' && !it.done) it.card = fresh(it.card);
  if (s.card) s.card = fresh(s.card);
  s.backlog = (s.backlog || []).map((c) => (arcOf(c.id) && C.get(c.id)) || c);
}

// 要事摆上案头前：填 {prev}，标上缘起、旧事重提；前任出过的卡写了 again 就换那段正文
// pre：这张卡已经先记过出过了（执事接着批的连场），传 { was: 之前那次的年份 } 来判断 re
function dress(s, meta, c, pre = null) {
  if (questOf(c.id)) c = dressQuest(s, meta, c);
  let card = fillPrev(meta, c);
  const old = c.world !== undefined ? (s.worldAgain ? { label: '', by: '', g: 0, world: true } : null) : oldOf(s, meta, c);
  const org = originOf(s, meta, c);
  const again = !!(old && c.again && RE_KEYS.some((k) => c.again[k]));
  const re = !again && reOn(s, c, pre);
  if (!old && !org && !re) return card;
  card = { ...card };
  if (org) card.origin = org;
  if (old) {
    card.old = old;
    if (c.again) for (const k of RE_KEYS) if (c.again[k]) card[k] = fillPrev(meta, c.again[k]);
  }
  if (re) reFill(s, meta, c, card, pre);
  return card;
}
// 要事重出换说法（2026-12-19 防文字重复）：卡上写 re: { text, hook, brief, heart }（任写几项）。
// 这张卡这一脉里出过（s.lastAt 有它：批过或交给执事过，跨代带着，旧存档本来就有），这回又出、
// 又没换成旧事重提的 again，就用 re 里写了的几项盖掉原文。re 也可写几种 [{…}, {…}]：
// 第二回出用第一种，第三回第二种……轮完再从第一种来（不回原文：re 都是按“又来了”写的）。
// 第几回记在 s.reN[卡]（这张卡这一脉里重出过几回，markUsed 记，跨代带着）
const RE_KEYS = ['text', 'hook', 'brief', 'heart'];
const reOn = (s, c, pre = null) => !!(c && c.re && typeof c.re === 'object' && (pre ? pre.was : s.lastAt?.[c.id]) != null);
const reList = (c) => (Array.isArray(c.re) ? c.re : [c.re]).filter((r) => r && typeof r === 'object');
function reFill(s, meta, c, card, pre = null) {
  const list = reList(c);
  if (!list.length) return card;
  const n = Math.max(0, (s.reN?.[c.id] || 0) - (pre ? 1 : 0)); // 连场那张已先记过这一回
  const r = list[n % list.length];
  for (const k of RE_KEYS) if (r[k]) card[k] = fillPrev(meta, r[k]);
  card.isRe = true;
  return card;
}

const ARC_CHORE_W = 8; // 主角的庶务：合条件就多半会来
const NAMED_AGE = 50; // 写年轻弟子的庶务，不落到五十岁以上的人头上
const choreOnceOf = (t) => !!(t.once || (t.back && typeof t.back === 'object' && t.back.from));
// 庶务的几种写法：0 是原文，1..n 是 alt[0..n-1]。alt 可带 when（s 季节、need 数值、gen 至少第几代、gensMax、feng 门风）
// meta、ros 给了，再看这种写法自己的 prev / disSex / disYears（写在 alt 里或 when 里）
export function choreVers(s, feng, t, meta = null, ros = null) {
  const out = [0];
  (t.alt || []).forEach((a, i) => {
    const w = a.when || {};
    if (w.s && !w.s.includes(s.season)) return;
    if (w.gen && s.gen < w.gen) return;
    if (w.gensMax && s.gen > w.gensMax) return;
    if (w.feng && w.feng !== feng) return;
    if (Object.entries(w.need || {}).some(([k, r]) => !cmp(s.v[k], r))) return;
    if (meta && ros && (a.prev || a.disSex || a.disYears || w.prev || w.disSex || w.disYears)) {
      const m = { ...t, ...a, prev: w.prev || a.prev || t.prev, disSex: w.disSex || a.disSex || t.disSex, disYears: w.disYears || a.disYears || t.disYears };
      if (!choreFits(s, meta, m, ros)) return;
    }
    out.push(i + 1);
  });
  return out;
}
// 庶务的人选条件（2026-12-18 写手C）：
//   prev: ['old', …]  前任结局（meta.lastEnd）在表里才出；第一代没有前任，不出。同要事的 req.prev
//   disSex: 'm' / 'f'  {dis} 只抽这个性别的弟子（heirs[id].she）
//   disYears: N        {dis} 只抽入门满 N 年的（meta.dis[id].since；旧存档没记的当老弟子）
// 抽不到人，这件庶务就不出；makeChore 也只从 disPool 里抽
// 第一代没有 lastEnd：前任是开局那位老掌门（已故），写 'first' 的庶务第一代也出
const prevOk = (t, meta) => !t.prev || [].concat(t.prev).includes((meta?.gens || 0) > 0 ? meta.lastEnd : 'first');
const wantDis = (t) => !!(t.dis || t.disSex || t.disYears);
function disPool(s, t, ros) {
  if (!t.disSex && !t.disYears) return ros;
  const now = absYear(s);
  return ros.filter((d) => (!t.disSex || (t.disSex === 'f') === !!d.she) && (!t.disYears || d.since == null || now - d.since >= t.disYears));
}
// t.arc = { id, min, side, is }：主角弟子自己的庶务，那个人还在门里才出（2026-12-22）。
//   min：主线走到第几张以后、还没圆满；side：'a' 如愿、'b' 没如愿；is：只在这几种结局之后（写结局的名字）
// 人不在山上住了：阿蘅嫁到了镇上，沈砚去守了后山。他们自己的庶务不来，门散那天也没有他们那一段
const awayNow = (s, id) => Object.entries(CARRY_WHO).some(([f, who]) => who === id && s.flags[f]);
function arcFits(s, meta, t, ros) {
  const a = t.arc;
  if (!a) return true;
  if (!ros.some((d) => d.id === a.id) || awayNow(s, a.id)) return false;
  const st = arcStage(s, meta, a.id);
  if (a.is) return a.is.includes(st.end);
  if (a.side) return st.side === a.side;
  return !st.end && st.seen >= (a.min || 2);
}
// upAgo：上回破境（或接任）过了几年才来——“这些年他没来要”不能写在破境当年
const sinceUp = (s) => s.turn - ((s.bio || []).filter((b) => b.rise).pop()?.t ?? -99);
const choreFits = (s, meta, t, ros) => (!t.upAgo || sinceUp(s) >= t.upAgo) && prevOk(t, meta) && arcFits(s, meta, t, ros) && (!wantDis(t) || disPool(s, t, ros).length > 0);
// 换一种写法：alt 里写了的字段盖掉原文，没写的沿用原文（opts 要么整组换，要么沿用）
// alt 里的 once 只管这一种写法（见 onceK），不能盖到整件庶务的 once 上
export function choreAlt(t, v) {
  const { when, once, ...a } = t.alt[v - 1];
  return { ...t, ...a };
}
// 按写法只出一回（2026-12-19 防文字重复）：
//   庶务顶层 onceVer: true —— 原文和每条 alt 一脉里各最多出一回，都出过了这件就不再出；
//   alt 里 once: true —— 只这一种写法一脉里最多出一回。
// 记在 meta.choreVer[id]（出过的写法）里：轮完一圈清零时，这几种写法留着不清（一脉 = meta 传下去，跨代不清零）
export const onceK = (t, k) => !!(t.onceVer || (k > 0 && t.alt?.[k - 1]?.once));
const hasOnceK = (t) => !!(t.onceVer || t.alt?.some((a) => a?.once));
// 讲前任的事（遗物、手札、旧账、坟头）：庶务和要事合起来一年最多 PREV_YEAR 件、一季最多一件庶务（2026-12-18 第二代测试：头几年接连七八件）
export const PREV_YEAR = 2;
const PREV_RE = /\{prev\}|前任|老掌门/;
const prevChore = (t) => t.id.startsWith('g2c_') || PREV_RE.test(`${t.text}${t.scene || ''}${t.pool ? JSON.stringify(t.pool) : ''}`);
const prevCard = (s, meta, c) => !c.act && c.trial === undefined && (!!oldOf(s, meta, c) || PREV_RE.test(`${c.text || ''}${c.brief || ''}`) || (s.gen > 1 && /你师父|师父的|师父留/.test(`${c.text || ''}${c.brief || ''}`)));
const prevN = (s) => (s.prevYr?.y === absYear(s) ? s.prevYr.n : 0);
const prevQ = (s) => s.prevYr?.y === absYear(s) && s.prevYr.q === s.season;
function bumpPrev(s, chore) { const n = prevN(s) + 1; s.prevYr = { y: absYear(s), n, q: chore ? s.season : s.prevYr?.y === absYear(s) ? s.prevYr.q : null }; }
// 2026-12-22 庶务减半（作者批）：每季案头只摆两三件，挑有分量的；其余的小事不摆，季末由执事照例办，合成一行。
export const DESK_CHORES = [2, 3]; // 一季摆几件；头一季两件
export const DESK_THIRD = 0.5; // 摆第三件的机会
export const CHORE_BIG = 2; // 摆出来的庶务，名声、道心（正文没写灵石数目的，灵石也算）的小数加倍
export const CHORE_BIG_MAX = 3; // 三以内的才加倍
export const CHORE_D_MAX = 3; // 一季里亲手批庶务，道心最多长这么多（原 2）
export const SMALL_XP = 0.3; // 一件小事，执事长的经验
export const SMALL_SCALE = 0.5; // 摆上案头的翻倍，小事减半（不减半时每年吃掉 0.6 个弟子、1.8 点名声，第一代散门从 25% 涨到 37%）
// 有分量：急件、回头帖、拜师必摆；会留下记号、记人情账、修屋子、带弟子、门风帖往前排
const choreHeft = (t) => {
  const os = t.opts || [];
  const any = (f) => os.some(f);
  const mag = Math.max(0, ...os.map((o) => Object.values(o.fx || {}).reduce((a, v) => a + Math.abs(v), 0)));
  return (any((o) => o.set || o.seed) ? 3 : 0) + (any((o) => o.up) ? 3 : 0) + (any((o) => o.mark) ? 2.5 : 0) + (any((o) => o.tx || o.aff) ? 1.5 : 0) + (t.feng ? 2.5 : 0) + (t.arc ? 4 : 0) + (t.scene ? 0.5 : 0) + Math.min(3, mag * 0.4);
};
// 无名小事：办了不留尾巴（不记账、不设记号、不带人、不急），也不提前任
const isSmall = (t) => !t.arc && !t.due && !t.back && !t.once && !t.onceVer && !t.feng && !t.lv && !t.dis && !t.disSex && !t.disYears && !t.esc && !(t.opts || []).some((o) => o.set || o.unset || o.seed || o.up || o.mark || o.tx || o.aff);
// 摆出来的那几件，小数加倍（人数不动：正文写着几个人）
export function bigFx(u, o, fx) {
  const gold = /灵石|两银|文钱/.test(`${u.text || ''}${u.scene || ''}${o.label || ''}${o.res || ''}`);
  const out = { ...fx };
  for (const k of ['l', 'm', 'd']) if (out[k] && Math.abs(out[k]) <= CHORE_BIG_MAX && !(k === 'l' && gold)) out[k] *= CHORE_BIG;
  return out;
}
const makeBig = (ch) => { ch.big = true; for (const o of ch.opts) o.fx = bigFx(ch, o, o.fx); return ch; };
// 挑几件庶务，填好人名。show 给了：返回 { shown, small }，shown 摆案头，small 归执事
export function pickChores(s, meta, heirs, rng, chores, n, show = null) {
  const ros = roster(s, meta, heirs);
  const recent = (s.choreRecent ||= []);
  const feng = fengOf(meta);
  fixMeta(meta);
  const ok0 = chores.filter((t) => (!t.s || t.s.includes(s.season)) && (!t.realm || s.realm >= t.realm) && choreFits(s, meta, t, ros)
    && !Object.entries(t.need || {}).some(([k, r]) => !cmp(s.v[k], r))
    && (!t.feng || t.feng === feng)
    && (!t.gen || s.gen >= t.gen) && (!t.gensMax || s.gen <= t.gensMax)
    && (!t.lv || (t.lv <= bldCap(s) && s.v.l > BUILD_COST[t.lv - 1]))
    && (!t.bld || Object.entries(t.bld).every(([k, r]) => cmp(bldLv(meta, k), r) && (!t.lv || bldLv(meta, k) === t.lv - 1))));
  // 像一副牌：没见过的先出（一件事有几种写法 alt，每种写法各算一张）；
  // 全见过了，挑隔得最久没出的那三分之一（作者 2026-12-17：庶务防重复）
  const vers = (meta.choreVer ||= {});
  const last = (meta.choreLast ||= {});
  if (meta.choreSeen?.length) { for (const id of meta.choreSeen) if (!vers[id]) vers[id] = [0]; meta.choreSeen = []; }
  const now0 = absYear(s);
  // 眼下能出的写法：去掉一脉只出一回、已经出过的那几种（onceK）。一次挑庶务里每件只算一回
  const AV = new Map();
  const avail = (t) => {
    let a = AV.get(t);
    if (!a) {
      a = t.alt ? choreVers(s, feng, t, meta, ros) : [0];
      if (hasOnceK(t)) { const u = vers[t.id] || []; a = a.filter((k) => !(onceK(t, k) && u.includes(k))); }
      AV.set(t, a);
    }
    return a;
  };
  // 回头帖不进普通的牌堆，账上有对得上的才出；once 的庶务这一脉只出一回；按写法只出一回的，能出的写法都出过了也不出
  const ok = ok0.filter((t) => !t.back && !(t.once && meta.choreOnce?.[t.id]) && (!hasOnceK(t) || avail(t).length));
  const wt = (t) => (t.arc ? ARC_CHORE_W : t.feng ? 4 : NAMED_OK[t.id] ? 1.6 : t.lv ? 2.5 : t.bld ? 1.5 : t.due ? 0.6 : 1);
  const freshV = (t) => avail(t).some((k) => !(vers[t.id] || []).includes(k));
  const recSet = new Set(recent);
  let fresh = ok.filter((t) => !recSet.has(t.id) && freshV(t));
  if (fresh.length < n) {
    // 先把年份取出来再排（结果同原来的稳定排序一样，只是快）
    const old0 = ok.filter((t) => !recSet.has(t.id));
    const key = old0.map((t) => last[t.id] ?? -1e9);
    const old = old0.map((_, i) => i).sort((a, b) => key[a] - key[b] || a - b).map((i) => old0[i]);
    const inFresh = new Set(fresh);
    fresh = fresh.concat(old.filter((t) => !inFresh.has(t)).slice(0, Math.max(n * 3, Math.ceil(old.length / 3))));
  }
  const pool = (fresh.length >= n ? fresh : ok).slice();
  // 开春总有人来拜师
  const isRec = (t) => t.id === 'recruit' || t.id.startsWith('recruit_');
  const recs = s.season === 0 ? ok.filter(isRec) : [];
  let pin = -1, recSmall = null;
  if (recs.length) {
    // 一大群孩子的那张（recruit，收得最多）只占约六分之一的春天，同原来几件拜师帖平分时一样；
    // 其余春天先来没来过的有名有姓的人（onceVer，一脉一回），都来过了由词库拼的单人帖 recruit_one 补位
    // （2026-12-19：拜师人用完后每春都是大拜师帖，模拟里全知飞升翻了一倍多）
    const big = recs.find((t) => t.id === 'recruit');
    const one = recs.find((t) => t.id === 'recruit_one');
    const named = recs.filter((t) => t !== big && t !== one);
    const unseen = named.filter(freshV);
    const pickOf = (a) => a[Math.floor(rng() * a.length)];
    const r = big && (rng() < REC_BIG || (!named.length && !one)) ? big
      : unseen.length ? pickOf(unseen) : one || (named.length ? pickOf(named) : big);
    for (let k = pool.length - 1; k >= 0; k--) if (isRec(pool[k])) pool.splice(k, 1);
    // 没名没姓的单人拜师：隔一年摆一回，中间那年归进小事，执事照例办（2026-12-22 盲玩：十年里来了八回，三句批语一个样）
    if (show != null && r.id === 'recruit_one' && now0 - (meta.recAt ?? -99) < 2) recSmall = r;
    else { pool.unshift(r); pin = 0; if (r.id === 'recruit_one') meta.recAt = now0; }
  } else for (let k = pool.length - 1; k >= 0; k--) if (isRec(pool[k])) pool.splice(k, 1);
  const out = [];
  // 小事先不挑：只挑 show 件往外摆，多挑几件候选、有分量的先摆
  const want = show == null ? n : Math.min(n, show);
  if (show != null) {
    const cand = [];
    const first = pin >= 0 ? pool.splice(0, 1) : [];
    while (cand.length < Math.max(8, want * 4) && pool.length) {
      let x = rng() * pool.reduce((a, t) => a + wt(t), 0), j = 0;
      for (j = 0; j < pool.length - 1; j++) { x -= wt(pool[j]); if (x < 0) break; }
      cand.push(pool.splice(j, 1)[0]);
    }
    const key = new Map(cand.map((t) => [t, choreHeft(t) + rng() * 4]));
    pool.unshift(...first, ...cand.sort((a, b) => key.get(b) - key.get(a)));
  }
  while (out.length < want && pool.length) {
    let j = 0;
    if (show == null && !(out.length === 0 && pin >= 0)) {
      let x = rng() * pool.reduce((a, t) => a + wt(t), 0);
      for (j = 0; j < pool.length - 1; j++) { x -= wt(pool[j]); if (x < 0) break; }
    }
    const t = pool.splice(j, 1)[0];
    // 挑一种还没出过的写法；都出过了，从头再轮，但不连着出同一种（一脉只出一回的那几种留在记录里，不清）
    const vs = avail(t);
    if (!vs.length) continue;
    let used = vers[t.id] || [];
    let un = vs.filter((k) => !used.includes(k));
    if (!un.length) { const prev = used[used.length - 1]; used = used.filter((k) => onceK(t, k)); un = vs.length > 1 ? vs.filter((k) => k !== prev) : vs; }
    // 前任的事今年够数了：换一种不提前任的写法，没有就先放着（不记作出过，往后还会来）
    const full = prevN(s) >= PREV_YEAR || prevQ(s);
    const isPrev = (k) => prevChore(k ? choreAlt(t, k) : t);
    if (full) { un = un.filter((k) => !isPrev(k)); if (!un.length) continue; }
    const v = un[Math.floor(rng() * un.length)];
    if (isPrev(v)) bumpPrev(s, true);
    vers[t.id] = [...used, v];
    last[t.id] = now0;
    const ch = makeChore(s, meta, v ? choreAlt(t, v) : t, ros, rng);
    if (v) ch.ver = v;
    if (show != null) makeBig(ch);
    out.push(ch);
    recent.unshift(t.id);
  }
  // 回头帖：账上有一笔满了年份的，一季最多出一张
  // 指名回头帖（back.from）讲的是某个人的后事，一脉只出一回（作者 2026-12-17：庶务防重复）
  const bk = pickBack(s, meta, ok0.filter((t) => t.back && !(choreOnceOf(t) && meta.choreOnce?.[t.id])), rng);
  if (bk) {
    const ch = makeChore(s, meta, bk.t, ros, rng, bk.e);
    if (show != null) makeBig(ch);
    const at = Math.min(out.length, pin >= 0 ? 1 : 0);
    out.splice(at, 0, ch);
    // 多出来就挤掉一件普通的；拜师帖、回头帖本身不挤（账已经销了）
    if (out.length > want) for (let j = out.length - 1; j > at; j--) { out.splice(j, 1); break; }
  }
  s.choreRecent = recent.slice(0, 48);
  if (show == null) return out;
  // 小事：不记作出过（没给你看），往后还能摆上来
  const small = [];
  const on = new Set(out.map((c) => c.id));
  const plain = ok.filter((t) => isSmall(t) && !isRec(t) && !on.has(t.id) && !recSet.has(t.id));
  if (recSmall) plain.push(recSmall);
  while (small.length < n - out.length && plain.length) {
    const t = plain.splice(recSmall && !small.length ? plain.length - 1 : Math.floor(rng() * plain.length), 1)[0];
    const u = poolFill(t === recSmall ? meta : null, t, rng);
    const nm = FOLK_PICK(rng, t.folk, meta), fl = (x) => fillPrev(meta, String(x || '').replaceAll('{name}', nm));
    if (JSON.stringify(t).includes('{name}')) nameUsed(meta, nm, now0);
    small.push({ id: t.id, small: true, who: fl(u.who), text: fl(u.text), opts: u.opts.map((o) => ({ label: fl(o.label), dao: o.dao, fx: { ...(Object.keys(o.fx || {}).length ? o.fx : EMPTY_FX[o.dao] || { d: 1 }) } })) });
  }
  return { shown: out, small };
}
// ---------- 人情账 ----------
export const BOOK_MAX = 16; // 账上最多挂这么多笔
export const BOOK_LIFE = 30; // 满这么多年没回来，自动了结
export const NUO_DUE = 15; // 诺满这么多年没兑现，变成怨
export const BACK_ODDS = 0.3; // 一季里有对得上的账，出回头帖的机会
export const BOOK_KINDS = ['恩', '怨', '诺'];
// 弟子做坏事的庶务（偷、打人、赌），{dis} 不抽六个有名的弟子，换成外门的无名弟子
const BAD_DEED = /偷了|偷米|赌坊|打伤|打断了师弟|打了起来|私吞|挪用|贪墨|调戏/;
const ANON = ['二柱', '阿福', '小七', '铁蛋', '狗剩', '六斤', '春生', '冬生', '来福', '三顺', '木根', '阿贵', '阿旺', '大壮', '土根', '阿吉', '小顺', '阿水', '黑子'];
const ANON_F = ['阿秀', '小翠', '二丫', '阿桃', '小莲', '秋菊', '冬梅', '招娣', '彩云', '小菊', '阿月', '阿香', '小芸', '阿芹']; // 写给女弟子的（disSex: 'f'）；没写男女的也从里头抽
export const isBadDeed = (t) => (t.bad !== undefined ? !!t.bad : !!t.dis && BAD_DEED.test(`${t.text || ''}${t.scene || ''}`));
const backSpec = (t) => (typeof t.back === 'string' ? { kind: t.back } : t.back || {});
function backFits(t, e, now) {
  const b = backSpec(t);
  if (b.kind && b.kind !== e.kind) return false;
  if (b.from && !(Array.isArray(b.from) ? b.from : [b.from]).includes(e.id)) return false;
  // fromV：只认那件庶务的某几种写法（一件庶务的几种写法是不同的人，回头帖得是同一个人；旧账没记写法的当原文）
  if (b.fromV != null && ![].concat(b.fromV).includes(e.v ?? 0)) return false;
  const n = now - e.y;
  return n >= (t.min ?? 3) && n <= (t.max ?? BOOK_LIFE);
}
// 这一笔账还等得回来吗：有对得上的回头帖，那张还没出过（指名的一脉只出一回），也没过它的年份
// backWindow 给出能回来的年份窗口（这一脉的年，lo–hi），等不回来给 null；canBack 和交接清单共用
function backWindow(meta, e, now) {
  let lo = Infinity, hi = -Infinity;
  for (const t of CHORES) {
    if (!t.back || (choreOnceOf(t) && meta.choreOnce?.[t.id])) continue;
    const b = backSpec(t);
    if (b.kind && b.kind !== e.kind) continue;
    if (b.from && !(Array.isArray(b.from) ? b.from : [b.from]).includes(e.id)) continue;
    if (b.fromV != null && ![].concat(b.fromV).includes(e.v ?? 0)) continue;
    const mx = e.y + (t.max ?? BOOK_LIFE);
    if (now > mx) continue;
    lo = Math.min(lo, e.y + (t.min ?? 3));
    hi = Math.max(hi, mx);
  }
  if (lo === Infinity) return null;
  // 账自己了结（满 BOOK_LIFE 年）、诺拖成怨（满 NUO_DUE 年）以后，就不按这一笔回来了
  hi = Math.min(hi, e.y + (e.kind === '诺' ? NUO_DUE : BOOK_LIFE) - 1);
  return hi >= Math.max(lo, now) ? { lo, hi } : null;
}
const canBack = (s, meta, e) => !!backWindow(meta, e, absYear(s));
function pickBack(s, meta, backs, rng) {
  const book = meta.book || [];
  if (!backs.length || !book.length || rng() >= BACK_ODDS) return null;
  const now = absYear(s);
  const pairs = [];
  for (const t of backs) for (const e of book) if (backFits(t, e, now)) pairs.push({ t, e, w: backSpec(t).from ? 3 : 1 });
  if (!pairs.length) return null;
  return pick(pairs, rng, (p) => p.w);
}
// 记一笔
function bookAdd(s, meta, e) {
  const book = (meta.book ||= []);
  book.push({ ...e, y: absYear(s), g: s.gen });
  while (book.length > BOOK_MAX) book.shift();
}
// 庶务的随机词库（2026-12-19 防文字重复）：庶务顶层 pool: { 键: [ { 字段: '…', … }, … ] }，
// 正文里写 {键.字段}。每次出帖每个键挑一条，一脉里轮着来、用完一遍才重复（记在 meta.chorePool[id][键]）。
// 换的地方：who、text、scene、heart、of、opts[].label/res/of，急件 esc 里的同样几处。
// 先换词库，再换 {prev}{dis}{name} 等，所以词库字段里也能写 {prev}。alt 写法用的是顶层的 pool
export const POOL_RE = /\{([^{}.\s]+)\.([^{}.\s]+)\}/g;
export function poolFill(meta, t, rng) {
  const P = t.pool;
  if (!P || typeof P !== 'object') return t;
  const mem = meta ? ((meta.chorePool ||= {})[t.id] ||= {}) : {};
  const got = {};
  for (const [k, list] of Object.entries(P)) {
    if (!Array.isArray(list) || !list.length) continue;
    // 抽签袋：这一脉里一条条轮着来，都用过一遍才重新开始，新的一轮不先挑上一回那条
    // （旧存档 mem[k] 是一个数，即上一回那条）
    let used = (Array.isArray(mem[k]) ? mem[k] : mem[k] != null ? [mem[k]] : []).filter((x) => x < list.length);
    let un = list.map((_, j) => j).filter((j) => !used.includes(j));
    if (!un.length) { const last = used[used.length - 1]; used = []; un = list.map((_, j) => j).filter((j) => list.length < 2 || j !== last); }
    const i = un[Math.floor(rng() * un.length)];
    mem[k] = [...used, i];
    got[k] = list[i] || {};
  }
  // 引用了没有的键或字段：换成空（check.mjs 报 ERROR）
  const sub = (x) => x.replace(POOL_RE, (m, k, f) => (got[k] && got[k][f] != null ? String(got[k][f]) : ''));
  const one = (u, keys) => { const o = { ...u }; for (const k of keys) if (typeof o[k] === 'string') o[k] = sub(o[k]); return o; };
  const unit = (u) => { const o = one(u, ['who', 'text', 'scene', 'heart', 'of']); if (Array.isArray(o.opts)) o.opts = o.opts.map((x) => one(x, ['label', 'res', 'of'])); return o; };
  const out = unit(t);
  if (t.esc && typeof t.esc === 'object') out.esc = unit(t.esc);
  delete out.pool; // 没挑中的那几条别再让后面（{dis}、{name} 是冲着谁的）看见
  return out;
}
// 一件庶务：填好人名，接上人情账
function makeChore(s, meta, t, ros, rng, backOf = null) {
  t = poolFill(meta, t, rng);
  const bad = isBadDeed(t);
  // {dis}：写谁都不穿帮的（NAMED_OK）才抽名册上的人；其余的换成没名没姓的弟子（2026-12-22 盲玩：开了三间铺子的甘有余被罚去伙房）。
  // 主角自己的庶务（t.arc）就是那个人
  const hero = t.arc ? ros.find((d) => d.id === t.arc.id) || null : null;
  const ok = NAMED_OK[t.id];
  const pool = hero || !wantDis(t) || bad || !ok ? [] : disPool(s, t, ros).filter((d) => (t.disYears ? true : d.age < NAMED_AGE) && (ok === true || ok(d)));
  const d0 = pool[Math.floor(rng() * pool.length)] || null;
  const anon = t.disSex === 'f' ? ANON_F : t.disSex === 'm' || rng() < 0.6 ? ANON : ANON_F;
  const d = hero || d0 || (wantDis(t) ? { id: null, name: nameFrom(rng, anon, meta), pre: bad ? '外门弟子' : '弟子' } : null);
  const name = FOLK_PICK(rng, t.folk, meta);
  const now = absYear(s);
  const src = JSON.stringify(t);
  if (d?.pre) nameUsed(meta, d.name, now);
  if (src.includes('{name}')) nameUsed(meta, name, now);
  // 没名没姓的弟子：标题和正文头一回提到写“弟子二柱”，往后只写“二柱”
  const fill0 = (x, first = false) => { let k = 0; return String(x || '').replaceAll('{dis}', () => (first && d?.pre && !k++ ? d.pre : '') + (d?.name || '')).replaceAll('{name}', name); };
  // 这件事是冲着谁的：{dis} 那个弟子、{name} 那个人，否则就是递帖的人
  const markWho = backOf ? backOf.who : t.of ? fill0(t.of, true) : /\{dis\}/.test(src) ? (d?.pre || '') + (d?.name || '') : /\{name\}/.test(src) ? name : short(t.who);
  const fill = (x, first = false) => {
    let y = fill0(x, first);
    if (backOf) y = y.replaceAll('{who}', backOf.who).replaceAll('{ago}', cnP(Math.max(1, now - backOf.y))).replaceAll('{label}', backOf.label).replaceAll('{by}', byWord(backOf.g, s.gen, backOf.by));
    return y.includes('{prev') ? fillPrev(meta, y) : y;
  };
  const inst = (u) => ({ id: t.id, dis: d?.id || null, cat: t.cat || 'rule', who: fill(u.who || t.who, true), text: fill(u.text, true), scene: fill(u.scene || u.text, true), heart: u.heart ? fill(u.heart) : '',
    opts: u.opts.map((o) => ({ ...o, fx: { ...(Object.keys(o.fx || {}).length ? o.fx : EMPTY_FX[o.dao] || { d: 1 }) }, label: fill(o.label), res: fill(o.res), ...(o.of ? { of: fill(o.of, true) } : {}) })) });
  const ch = inst(t);
  ch.markWho = markWho;
  if (t.feng) ch.feng = t.feng;
  if (choreOnceOf(t)) ch.once = true;
  if (t.due && t.esc) { ch.due = true; ch.esc = { ...inst(t.esc), id: t.id + '_esc', isEsc: true, markWho }; }
  if (backOf) {
    // 回头帖：把那一笔销掉，卡上写缘起
    meta.book = (meta.book || []).filter((e) => e !== backOf && !(e.y === backOf.y && e.id === backOf.id && e.who === backOf.who && e.kind === backOf.kind));
    ch.back = backOf.kind;
    ch.backOf = backOf;
    ch.origin = { years: Math.max(1, now - backOf.y), label: backOf.label, by: byWord(backOf.g, s.gen, backOf.by), kind: 'back' };
    s.lastBig = now;
    return ch;
  }
  // 顺带一句：这人账上还挂着一笔，正文前面提一句，数值微调。不销账；同一笔三年内只提一回
  const e = markWho && (meta.book || []).find((x) => x.who === markWho && now - (x.aside ?? -99) >= 3);
  if (e && !s.asideAt?.[`${s.turn}.${s.season}`]) {
    const ago = cnP(Math.max(1, now - e.y));
    const by = byWord(e.g, s.gen, e.by);
    const line = e.kind === '恩' ? `${ago}年前${by}帮过${e.who}一回。` : e.kind === '怨' ? `${e.who}还记着${ago}年前的事，那回${by}批的是“${e.label}”。` : `${ago}年前${by}答应过${e.who}的事，还没办。`;
    ch.scene = line + ch.scene;
    ch.aside = { kind: e.kind, line };
    for (const o of ch.opts) {
      if (e.kind === '恩' && o.dao === 'ren') o.fx.m = (o.fx.m || 0) + 1;
      if (e.kind === '怨') o.fx.l = (o.fx.l || 0) - 1;
    }
    e.aside = now;
    (s.asideAt ||= {})[`${s.turn}.${s.season}`] = true;
  }
  return ch;
}
// 年末：满三十年的了结，诺拖久了变成怨
function settleBook(s, meta, log) {
  const now = absYear(s);
  const keep = [];
  for (const e of meta.book || []) {
    if (now - e.y >= BOOK_LIFE) { chron(s, meta, `${e.who}没等到${e.kind === '恩' ? '还这份情' : e.kind === '怨' ? '出这口气' : '那句话兑现'}，这一笔了了`); continue; }
    if (e.kind === '诺' && now - e.y >= NUO_DUE) {
      keep.push({ ...e, kind: '怨', label: e.label, was: '诺' });
      log?.notes.push(`答应${e.who}的事拖了${cnP(now - e.y)}年也没办，${e.who}记恨上了。`);
      chron(s, meta, `答应${e.who}的事没办，诺成了怨`);
      continue;
    }
    keep.push(e);
  }
  meta.book = keep;
}
// 山下人情：给名册看的，最多八笔（诺、怨在前，越久越前）
export function bookList(s, meta, n = 8) {
  const now = absYear(s);
  const rank = { 诺: 0, 怨: 1, 恩: 2 };
  return (meta?.book || []).slice().sort((a, b) => rank[a.kind] - rank[b.kind] || a.y - b.y).slice(0, n)
    .map((e) => ({ who: e.who, kind: e.kind, years: now - e.y, label: e.label, by: byWord(e.g, s.gen, e.by), mine: e.g === s.gen, was: e.was || null }));
}
// 没写数值的批语，按脾气补一点小变化，免得交代里看着什么都没发生
const EMPTY_FX = { jing: { l: 1 }, ren: { p: 1, l: -1 }, ying: { m: 1 }, yin: { d: 1, m: -1 } };
// 山下人名：folk 'f' 抽女名，不写或 'm' 抽男名。只掷一次骰子
// 无名人物的名字轮着用（2026-12-22 盲玩：前一年刚埋了罗根生，下一年他又来递帖）：先用没露过面的，都露过了挑隔得最久的那几个
const NAME_POOL = 5;
function nameFrom(rng, L, meta) {
  const at = meta?.nameAt || {};
  const un = L.filter((n) => at[n] == null);
  const list = un.length ? un : L.slice().sort((a, b) => at[a] - at[b]).slice(0, NAME_POOL);
  return list[Math.floor(rng() * list.length)];
}
const nameUsed = (meta, n, now) => { if (meta && n) (meta.nameAt ||= {})[n] = now; };
const FOLK_PICK = (rng, g, meta = null) => nameFrom(rng, g === 'f' ? FOLK_F : FOLK_M, meta);

// 亲手批一件庶务
export function sealChore(s, i, k, meta, heirs) {
  const it = s.desk[i];
  if (!it || it.k !== 'chore' || it.done) return null;
  const o = it.ch.opts[k];
  s.yearChores = (s.yearChores || 0) + 1;
  const moved = stingy(s, o, runChore(s, it.ch, o, meta, heirs, true));
  if (freeKind(o)) owe(s);
  if (o.dao && s.dao) s.dao[o.dao] += (DAO_W[o.dao] || 1) * 0.4;
  addFeng(meta, o.dao, 1);
  if (it.ch.dis) s.seen[it.ch.dis] = true;
  s.cost += CHORE_COST;
  s.yearSeals = (s.yearSeals || 0) + 1;
  const zw = s.v.p > 0 ? zeroWatch(s) : '';
  it.done = { by: 'you', label: o.label, res: zw ? `${o.res || ''}\n${zw}` : o.res, moved };
  return it.done;
}
// 庶务同理：写了灵石数目的，照写的收付
export const choreFx = (s, ch, o) => scaled(s, o.fx, SAYS_L.test(`${ch?.text || ''}${ch?.scene || ''}${o.label || ''}${o.res || ''}`));
function runChore(s, ch, o, meta, heirs, mine = false) {
  // 执事办的事，长不到也伤不到你的道心
  const { d: dd = 0, ...rest } = choreFx(s, ch, o);
  if (!mine && dd < 0) { s.stewD = (s.stewD || 0) + dd / 8; if (s.stewD <= -1) { rest.d = -1; s.stewD += 1; } }
  // 庶务养道心有个限度：一季里亲手批庶务，道心最多长 CHORE_D_MAX
  const own = choreFx(s, ch, o);
  if (mine && own.d > 0) { const room = Math.max(0, CHORE_D_MAX - (s.choreDGain || 0)); own.d = Math.min(own.d, room); s.choreDGain = (s.choreDGain || 0) + own.d; if (!own.d) delete own.d; }
  // 执事经手的进项，到库里总要打个折扣
  if (!mine && rest.l > 0) rest.l = Math.round(rest.l * 0.75);
  const moved = apply(s, mine ? own : rest);
  pEvAdd(s, o.label, moved.p, mine ? 'you' : 'stew', meta);
  if (ch.dis && o.aff) s.aff[ch.dis] = clamp((s.aff[ch.dis] || 0) + o.aff, -4, 4);
  if (ch.dis && o.tx && meta && heirs) teach(s, meta, heirs, ch.dis, o.tx, s.log?.notes || []);
  if (o.up && meta) buildUp(s, meta, o.up);
  // 庶务的批语也能设记号、埋伏笔（和要事一样）
  if (o.set || o.unset) setFlags(s, o, mine ? 'you' : 'steward');
  if (o.seed && s.seeds) s.seeds[o.seed] = { at: absYear(s), label: o.label, gen: s.gen, who: short(ch.who), by: mine ? 'you' : 'steward' };
  if (meta && ch.once) (meta.choreOnce ||= {})[ch.id.replace(/_esc$/, '')] = true;
  // 人情账：写了 mark 的批语，亲批、执事批都记一笔
  if (meta && o.mark && BOOK_KINDS.includes(o.mark)) bookAdd(s, meta, { who: o.of || ch.markWho || short(ch.who), kind: o.mark, id: ch.id.replace(/_esc$/, ''), v: ch.ver || 0, label: o.label, by: mine ? 'you' : 'steward' });
  if (meta && ch.backOf) {
    meta.bookDone = (meta.bookDone || 0) + 1;
    if (ch.backOf.kind !== '怨') s.bookDone = (s.bookDone || 0) + 1; // 遗命“还清人情”只算恩和诺
    chron(s, meta, `${ch.backOf.who}那笔${ch.backOf.kind}了结：${mine ? '你' : '执事'}批“${o.label}”`);
  }
  return moved;
}
function buildUp(s, meta, k) {
  if (!BLD[k]) return;
  const b = (meta.bld ||= {});
  if ((b[k] || 0) >= 3) return;
  b[k] = (b[k] || 0) + 1;
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${BLD[k].name}修到了${['', '一', '二', '三'][b[k]]}层`, label: '', w: 1.8 });
}
// 执事怎么批（2026-12-20 作者：交给执事不该暗罚，代价要看得见）：
// 照自己的性子挑（STEWARD_ORDER），但只挑中规中矩的——不挑标“险”的、不替你出大钱（花销过五十灵石且过库存一成），
// 得失都大的往后排。所以执事批的不会坏到哪去，也不会好到哪去；大赚、大收人、长名声的批法得你亲手批。
export const STEW_SPEND = 5; // 五十灵石
export const STEW_SPEND_PCT = 0.1;
export const STEW_MILD = 0.35; // 得失每大一点，排后多少（性子差一档是 1）
export const STEW_HOW = `执事代批：只挑稳妥的一句；不花超过五十灵石且超过库存一成的钱；进项七五折，道心不计；交执事的庶务每件至少修为+${HAND_X}。`;
const stewMag = (s, o) => { const f = scaled(s, o.fx || {}); return Math.abs(f.l || 0) / 3 + Math.abs(f.p || 0) + Math.abs(f.m || 0) / 2 + Math.abs(f.d || 0) / 2; };
const stewOk = (s, o) => { if (o.end || o.trial || o.retreat || isRisky(o)) return false; const l = scaled(s, o.fx || {}).l || 0; return !(l < 0 && -l > Math.max(STEW_SPEND, s.v.l * STEW_SPEND_PCT)); };
// 从几句里挑一句；都不合规矩时 strict 返回 null，否则退回花得最少的那句
function stewChoose(s, list, strict = false) {
  const order = STEWARD_ORDER[s.steward?.dao] || STEWARD_ORDER.jing;
  const ok = list.filter((o) => stewOk(s, o));
  if (!ok.length && strict) return null;
  const pool = ok.length ? ok : [...list].sort((a, b) => (scaled(s, b.fx || {}).l || 0) - (scaled(s, a.fx || {}).l || 0)).slice(0, 1);
  let best = pool[0], bs = -1e9;
  for (const o of pool) { const i = order.indexOf(o.dao); const sc = (4 - (i < 0 ? 4 : i)) - STEW_MILD * stewMag(s, o); if (sc > bs) { bs = sc; best = o; } }
  return best;
}
// 执事批庶务
function stewardPick(s, opts) { return stewChoose(s, opts) || opts[0]; }

// 打开一件庶务
export function openChore(s, i) {
  const it = s.desk?.[i];
  if (!it || it.k !== 'chore' || it.done) return null;
  s.choreIdx = i;
  s.revealed = false;
  return it.ch;
}
export function closeChore(s) { s.choreIdx = null; s.revealed = false; }

// 换执事：钱伯，或者名册上的弟子。换人从生手做起；各人攒下的经验记着
export function stewardList(s, meta, heirs) {
  const base = meta.qianGone ? { id: 'zhou', name: '周账房', title: '账房', dao: 'jing', desc: '钱伯带出来的徒弟，算盘打得没师父响。' }
    : { id: 'qian', name: '钱伯', title: '老执事', dao: 'jing', desc: '跟过三代掌门的老账房。' };
  return [base,
    ...roster(s, meta, heirs).map((d) => ({ id: d.id, name: d.name, title: d.title, dao: heirs[d.id]?.dao || 'ren', desc: d.desc }))];
}
export function setSteward(s, meta, heirs, id) {
  const st = s.steward || { ...STEWARD0 };
  if (st.id === id) return st;
  const c = stewardList(s, meta, heirs).find((x) => x.id === id);
  if (!c) return st;
  const xps = (meta.stewardXp ||= {});
  xps[st.id || 'qian'] = st.xp || 0;
  // 撤下一个大权在握的弟子执事，他心里不痛快
  if (stewPow(s) >= 45 && st.id && !['qian', 'zhou'].includes(st.id) && s.aff) s.aff[st.id] = clamp((s.aff[st.id] || 0) - 1, -4, 4);
  s.steward = { id: c.id, name: c.name, dao: c.dao, xp: ['qian', 'zhou'].includes(c.id) ? xps[c.id] || 0 : 0, pow: 0 };
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${c.name}当了执事`, label: '', w: 0.8 });
  return s.steward;
}
// 执事是弟子：走了、死了、接了班，就换回钱伯
export function checkSteward(s, meta, heirs) {
  const st = s.steward;
  if (!st || !st.id) { s.steward = baseSteward(meta); return; }
  if (st.id === 'qian' && meta.qianGone) { s.steward = baseSteward(meta); return; }
  if (['qian', 'zhou'].includes(st.id)) return;
  if (!stewardList(s, meta, heirs).some((x) => x.id === st.id)) s.steward = baseSteward(meta);
}

// 打开一件要事
export function openStory(s, i) {
  const it = s.desk[i];
  if (!it || it.k !== 'story' || it.done) return null;
  s.card = it.card;
  s.deskIdx = i;
  s.revealed = false;
  s.pg = 0;
  return s.card;
}
// 看完要事的结果，回到案头
export function backToDesk(s) {
  s.choreIdx = null;
  s.last = null;
  s.card = null;
  s.deskIdx = null;
  s.phase = 'desk';
}

// 这一季批完：剩下的交执事，算修为，记交代。冬天连这一年一起结。返回结局键或 null
export function endSeason(s, cards, meta, heirs, rng = Math.random, opts = {}) {
  s.choreIdx = null;
  for (const it of s.desk || []) {
    if (it.done) continue;
    if (it.k === 'chore' && it.ch.due && it.ch.esc) {
      it.done = { by: 'steward', label: '压着', res: '执事做不了这个主，只好压着。拖到下一季，事情大了。', moved: {}, held: true };
      (s.dueNext ||= []).push(it.ch.esc);
      continue;
    }
    if (it.k === 'chore') {
      const o = stewardPick(s, it.ch.opts);
      addFeng(meta, o.dao, 1);
      it.done = { by: 'steward', label: o.label, res: o.res, moved: runChore(s, it.ch, o, meta, heirs) };
    } else if (isHeart(it.card.id)) {
      // 主线帖、大目标帖：执事不替你拿主意，下一季再摆上来（没记作出过）
      it.done = { by: 'steward', label: '压着', res: '这件事执事不敢替你拿主意，先压着，等你有空。', moved: {}, held: true };
      continue;
    } else if (it.card.id === 'ask') {
      it.done = { by: 'steward', label: '压着', res: '执事不敢替你定闭关的事，帖子压回了案头。', moved: {} };
    } else {
      // 要紧的事（urgent、echo、江湖大事、开局），执事办也得办；连场的下一张，执事接着批
      const d = delegate(s, it.card, rng, meta, heirs, cards);
      it.done = { by: 'steward', label: d.label || '挡下了', res: d.after, moved: d.moved, failed: d.failed };
      for (const e of d.chain || []) { s.desk.push({ k: 'story', card: dress(s, meta, e.card, { was: e.was }), part: true, done: { by: 'steward', label: e.label || '挡下了', res: e.after, moved: e.moved, failed: e.failed } }); s.steward.xp += 1; }
    }
    s.steward.xp += 1;
  }
  for (const it of s.desk || []) bumpPow(s, it.done?.by === 'you' ? -0.4 : 0.3);
  runSmall(s, meta);
  const gain = deskGain(s, meta);
  // 季末交代里的修为分解：本该修多少、亲批了几件扣了多少
  {
    const full = deskGain({ ...s, cost: 0 }, meta);
    const mine = (s.desk || []).filter((it) => it.done?.by === 'you' && !it.done.pre).length;
    s.xParts = { full, mine, lost: Math.max(0, full - gain), free: freeYear(s) && (s.cost || 0) > 0 };
  }
  s.seasonX = apply(s, { x: gain }).x || 0;
  settleSeason(s, meta);
  s.phase = 'ledger';
  if (s.over) return s.over;
  if (opts.retreat) return null;
  if (s.season === 3) return endYear(s, meta, heirs, rng);
  return checkOver(s);
}
// 没摆上案头的小事：执事照自己的脾气办了，合成一行（净变化）
function runSmall(s, meta) {
  const S = s.small;
  if (!S || S.done) return;
  const C = (s.smallFrac ||= {}), rows = [];
  for (const ch of S.list || []) {
    const o = stewardPick(s, ch.opts);
    addFeng(meta, o.dao, 0.3);
    // 口径同 runChore 里执事代批：进项七五折，道心只算八分之一的坏处
    for (const [k, v] of Object.entries(scaled(s, o.fx))) if (k in s.v) C[k] = (C[k] || 0) + v * SMALL_SCALE * (k === 'd' ? (v < 0 ? 1 / 8 : 0) : k === 'l' && v > 0 ? 0.75 : 1);
    rows.push({ text: ch.text, label: o.label });
    s.steward.xp += SMALL_XP;
  }
  // 几件合起来算净数，不满一点的零头留到下一季
  const fx = {};
  for (const k of Object.keys(C)) { const n = Math.trunc(C[k]); if (n) { fx[k] = n; C[k] -= n; } }
  const moved = apply(s, fx);
  pEvAdd(s, '几件小事', moved.p, 'stew', meta);
  s.small = { n: S.n, list: [], done: { moved, rows } };
}
// 交代看完：下一季，或者下一年
export function nextSeason(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  if (s.season >= 3) return startYear(s, cards, meta, heirs, rng, chores);
  s.season += 1;
  return openDesk(s, cards, meta, heirs, rng, chores);
}

// 闭关：这一季剩下的交执事，之后几年都由执事代管。出关时给一份清单。
export function retreat(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  const ask = s.retreatPending?.years || 1;
  s.retreatPending = null;
  endSeason(s, cards, meta, heirs, rng, { retreat: true });
  const cutBy = questCut(s, meta, ask);
  const years = cutBy ? cutBy.years : ask;
  const R = { years: 0, want: years, base: years, ...(cutBy ? { cutBy: cutBy.name, asked: ask } : {}), from: s.age, before: snap(s), count: 0, lines: [], notes: [], kept: [], later: [] };
  retreatRun(s, R, years, true, cards, meta, heirs, rng, chores);
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `闭关${years}年`, label: '', w: years >= 7 ? 1.5 : 0.6 });
  return s.over || null;
}
// 修为满了、出关那年天时不好：压着修为在石室里再等一年（耗一年寿数），明年再看天（作者 2026-12-17，盲玩说雷厚出关没退路）
export const canWaitSky = (s, meta = null) => !!s.out?.trial && s.realm === REALMS.length - 1 && s.out.sky !== 'jing' && !s.over && !questDue(s, meta);
export function waitSky(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  const R = s.out;
  if (!canWaitSky(s, meta)) return null;
  s.out = null;
  R.want += 1;
  R.waited = (R.waited || 0) + 1;
  retreatRun(s, R, 1, false, cards, meta, heirs, rng, chores);
  return s.over || null;
}
function retreatRun(s, R, years, first, cards, meta, heirs, rng, chores) {
  s.retreating = true;
  for (let y = 0; y < years && !s.over; y++) {
    if (y > 0 || !first) { s.log = freshLog(s); s.season = 0; s.act = null; s.npc = null; s.seen = {}; s.yearSeals = 0; s.yearChores = 0; }
    s.act = 'close';
    for (let q = y === 0 && first ? s.season + 1 : 0; q < 4; q++) {
      s.season = q;
      settleSeason(s, meta);
      for (const ch of pickChores(s, meta, heirs, rng, chores, 5)) { runChore(s, ch, stewardPick(s, ch.opts), meta, heirs); R.count += 1; s.steward.xp += 1; }
      if (rng() < 0.6) {
        const c = draw(s, cards, rng, meta);
        if (!c || c.first) continue;
        if ((c.urgent || c.echo || c.world || c.once) && (s.backlog ||= []).length < 3 && !s.backlog.some((b) => b.id === c.id)) {
          s.backlog.push(c);
          s.recent = [c.id, ...s.recent].slice(0, RECENT);
          R.kept.push(c);
        } else {
          const d = delegate(s, c, rng, meta, heirs, cards);
          for (const e of [{ card: c, ...d }, ...(d.chain || [])]) {
            R.count += 1;
            s.steward.xp += 1;
            R.lines.push(`${e.card.brief || short(e.card.who) + '的事'}：执事批了“${e.label || '挡下了'}”${e.failed ? '，没办好' : ''}。`);
          }
        }
      }
    }
    apply(s, { x: RETREAT_X * realm(s).rate, l: -retreatCost(s) });
    endYear(s, meta, heirs, rng);
    R.notes.push(...s.log.notes);
    if (s.log.big?.length) (R.big ||= []).push(...s.log.big);
    R.later.push(...(s.log.later || []));
    R.years += 1;
    // 四项见底：到期仍是 0 门就散了（执事来报）；刚见底的，执事敲开石室请你出关，还有一年补
    if (isSan(s.over) && s.over !== 'san') { R.later.push(SAN_NOTE[s.over](s)); break; }
    const zl = zeroList(s);
    if (!s.over && zl.length) { R.later.push(`${stewName(s)}敲开了石室的门，请你出关。`, ...zl.map((z) => z.text)); R.called = zl.map((z) => z.k); break; }
  }
  s.retreating = false;
  if (s.over === 'old') s.inStone = true; // 死在石室里：结局页另有一句
  R.after = snap(s);
  R.trial = s.x >= 100 && !s.over && !founderLocked(s);
  R.bonus = retreatBonus(R.base ?? R.want) + (R.trial ? skyFx(s) : 0);
  R.sky = R.trial && s.realm === REALMS.length - 1 ? skyAt(absYear(s), skyOf(s)).id : null;
  s.out = R;
  s.phase = 'out';
}
// 出关以后：修为满了就渡劫，否则回案头过新的一年
export function leaveRetreat(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  const R = s.out;
  s.out = null;
  if (R?.trial) {
    startTrial(s, prepFor(s, meta, heirs, !R.keepPill).p, R.bonus);
    s.phase = 'trial';
    s.card = draw(s, cards, rng, meta);
    s.revealed = false;
    return 'trial';
  }
  startYear(s, cards, meta, heirs, rng, chores);
  return null;
}
const short = (who) => String(who || '').split(' · ')[0];

// 日常帖（act）交给执事：执事替你推了
// 连场（批语写了 next）：执事接着替你批下一张，最多接 CHAIN_MAX 张，结果放在 chain 里
function delegate(s, c, rng, meta, heirs, cards = null, depth = 0) {
  const was = s.lastAt?.[c.id]; // 这回之前上没上过案头：连场的下一张事后才摆上案头，按这个判断要不要换 re
  markUsed(s, c);
  if (c.act) return { label: '今年没空', after: '执事替你回了：掌门今年抽不开身。', moved: {}, was };
  // 原来两句带记号的（故事链），执事只在这两句里挑，免得链子断掉
  const chain = ['left', 'right'].some((k) => c[k]?.set || c[k]?.unset);
  const keys = (chain ? optKeys(c).filter((k) => k === 'left' || k === 'right' || optOf(c, k)?.like) : optKeys(c)).filter((k) => { const o = optOf(c, k); return o && !o.end && !o.trial && !o.retreat && !o.stewOut; });
  // 跟庶务一样只挑中规中矩的（stewChoose）；都不合规矩、帖子又能挡，就挡下
  const pickO = stewChoose(s, keys.map((k) => optOf(c, k)), !!c.skip);
  let side = pickO ? keys.find((k) => optOf(c, k) === pickO) : null;
  if (!side && c.skip) {
    const moved = apply(s, scaled(s, c.skip.fx));
    pEvAdd(s, '挡下了', moved.p, 'stew', meta);
    return { label: '挡下了', after: c.skip.after || '', moved, was };
  }
  side ||= keys.length ? keys[Math.floor(rng() * keys.length)] : 'left';
  const opt = optOf(c, side);
  const failed = !!opt.fail && rng() >= odds(s, opt) - DELEGATE_ODDS * (1 - stewardSkill(s));
  // 执事办事，修为和道心都长不到你身上
  const { x: _x, d: _d, ...fx } = failed ? failFx(s, opt) : okFx(s, c, opt);
  const moved = apply(s, fx);
  pEvAdd(s, opt.label, moved.p, 'stew', meta);
  setFlags(s, opt, 'steward');
  notePick(s, meta, c, side, opt, 'steward');
  aftermath(s, c, opt, meta, heirs);
  addFeng(meta, opt.dao, 1);
  addLater(s, meta, c, opt, failed, 'steward');
  const out = { label: opt.label, after: afterText(failed ? opt.fail.after : opt.after), failed, moved, was };
  const nx = cards && depth < CHAIN_MAX - 1 && !s.over ? findNext(sideOf(opt, failed, 'next'), s, cards, meta) : null;
  if (nx) {
    const d2 = delegate(s, nx, rng, meta, heirs, cards, depth + 1);
    out.chain = [{ card: nx, label: d2.label, after: d2.after, failed: d2.failed, moved: d2.moved, was: d2.was }, ...(d2.chain || [])];
  }
  return out;
}

// 设记号，记下是哪一年、谁批的哪一句（“缘起”用）
function setFlags(s, opt, by) {
  for (const f of [].concat(opt.set || [])) {
    s.flags[f] = true;
    if (s.seeds && f.startsWith('c_')) s.seeds['@' + f] = { at: absYear(s) };
    (s.why ||= {})[f] = { at: absYear(s), label: opt.label, gen: s.gen, by };
  }
  for (const f of [].concat(opt.unset || [])) delete s.flags[f];
}
// 每张要事你选了哪句：这一脉一直带着，后面的卡按这个分支（req.chose）
const NO_PICK = ['ask', 'ny_build', 'ny_talk'];
function notePick(s, meta, c, side, opt, by) {
  if (!meta || c.trial !== undefined || NO_PICK.includes(c.id)) return;
  (meta.picks ||= {})[c.id] = { k: side, ...(opt.like ? { like: opt.like } : {}), label: opt.label, y: absYear(s), g: s.gen, by };
}

// 讲道：弟子长修为
function teach(s, meta, heirs, id, gain, notes) {
  const h = heirs[id];
  const d = meta.dis[id];
  if (!h || !d) return;
  d.x += Math.round(gain * (h.gift || 1) * (d.realm ? 0.6 : 1) * (relicCost(s, 'shouzha') ? SHOUZHA_TEACH : 1));
  if (d.x >= 100 && d.realm < 2) { d.realm += 1; d.x = 0; notes.push(`${h.name}突破了，成了${REALMS[d.realm].name}。`); }
  d.x = Math.min(d.x, 100);
  s.neglect[id] = 0;
}

// 批语埋下的伏笔、弟子的命
function aftermath(s, c, opt, meta, heirs) {
  if (opt.seed && s.seeds) s.seeds[opt.seed] = { at: absYear(s), label: opt.label, gen: s.gen, who: c.who.split(' · ')[0] };
  if (!meta) return;
  for (const [id, n] of Object.entries(opt.dx || {})) {
    const d = meta.dis[id];
    if (d) d.x = clamp(d.x + n, 0, 100);
  }
  for (const [id, f] of Object.entries(opt.fate || {})) {
    const d = meta.dis[id];
    if (!d) continue;
    const name = heirs?.[id]?.name || '';
    if (f === 'dead') { d.dead = true; d.gone = true; s.flags['c_' + id + '_dead'] = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${name}死了`, label: '', w: 2.5 }); }
    else if (f === 'gone') { d.gone = true; d.goneGen = s.gen; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${name}离开了青崖派`, label: '', w: 1.5 }); }
    else if (f === 'back' && !d.dead) { d.gone = false; s.aff[id] = Math.max(s.aff[id] || 0, 0); s.neglect[id] = 0; }
  }
}

// 记进生平：越要紧的事分量越重
const weightOf = (c, opt, failed) => (c.act ? (c.act === 'trial' ? 2 : 0.4) : 1 + (c.first ? 2 : 0) + (c.once ? 1 : 0) + (c.urgent ? 1 : 0) + (c.req ? 0.5 : 0) + (failed ? 0.5 : 0) + (opt.end ? 3 : 0) + (c.echo ? 2 : 0) + (c.world ? 1.5 : 0) + (opt.fate ? 1.5 : 0) + (c.part || c.pages ? 1 : 0));
function remember(s, c, opt, failed) {
  const w = weightOf(c, opt, failed);
  if (c.trial !== undefined) return;
  noteZhuan(s, c, opt, failed, w);
  s.bio.push({ t: s.turn, age: s.age, who: c.who.split(' · ')[0], brief: c.brief || '', label: opt.label, failed, w });
}

// ---------- 批一张帖子 ----------
export function choose(s, side, rng = Math.random, meta = null, heirs = null) {
  const c = s.card;
  const opt = optOf(c, side);
  s.news = null;
  const p0 = opt.fail ? odds(s, opt) : 1;
  const failed = !!opt.fail && rng() >= p0;
  const moved = apply(s, failed ? failFx(s, opt) : okFx(s, c, opt));
  pEvAdd(s, opt.label, moved.p, 'you', meta);
  if (!failed && c.trial === undefined) stingy(s, opt, moved, true);
  if (c.trial === undefined && !c.act && c.id !== 'ask' && freeKind(opt)) owe(s);
  for (const [who, n] of Object.entries(opt.aff || {})) s.aff[who] = clamp((s.aff[who] || 0) + n, -4, 4);
  setFlags(s, opt, 'you');
  notePick(s, meta, c, side, opt, 'you');
  if (opt.dao && s.dao && opt.dao in s.dao) s.dao[opt.dao] += DAO_W[opt.dao] || 1;
  if (c.id !== 'ask') addFeng(meta, opt.dao, 1.5);
  if (opt.stewXp && s.steward) s.steward.xp = Math.max(0, (s.steward.xp || 0) + opt.stewXp);
  if (opt.stewPow) bumpPow(s, opt.stewPow);
  if (opt.stewOut && meta) stewardOut(s, meta);
  if (opt.up && meta) buildUp(s, meta, opt.up);
  if (c.id !== 'ask') markUsed(s, c);
  const npc0 = npcOf(c);
  if (npc0 && s.seen) s.seen[npc0] = true;
  s.card = null;
  s.last = { who: c.who, text: c.text, label: opt.label, after: afterText(failed ? opt.fail.after : opt.after), risky: isRisky(opt), failed, rolled: !!opt.fail, moved, trial: c.trial !== undefined, ...(failed && c.trial === undefined ? { odds: p0, kind: opt.qk ? null : opt.kind || null } : {}), act: c.act || null, go: !!opt.go, next: sideOf(opt, failed, 'next') || null, ...(c.letter ? { letter: c.letter } : {}), ...(c.pages ? { pages: c.pages } : {}) };
  s.lpg = 0;
  if (s.bio && c.id !== 'ask') remember(s, c, opt, failed);
  aftermath(s, c, opt, meta, heirs);
  if (isHeart(c.id)) { const h = heartAfter(s, meta, heirs, c, opt, failed, 'you'); if (h) s.last.heart = h; }
  if (c.trial === undefined && c.id !== 'ask') addLater(s, meta, c, opt, failed, 'you');
  // 案头上的这件要事批完了
  const it = s.deskIdx != null ? s.desk?.[s.deskIdx] : null;
  if (it && !s.trial) {
    it.done = { by: 'you', label: opt.label, res: s.last.after, moved, failed };
    if (!it.part) s.cost += STORY_COST; // 连场接出来的那张不扣修为
    s.yearSeals = (s.yearSeals || 0) + 1;
  }
  if (opt.retreat) s.retreatPending = { years: opt.retreat };
  // 日常帖：这一年真去做了这件事
  if (opt.go && c.act) {
    s.act = c.act;
    if (['close', 'teach', 'manage', 'down'].includes(c.act)) s.lastAct = c.act;
    if (c.act === 'teach' && c.npc && meta && heirs) {
      roster(s, meta, heirs);
      s.npc = c.npc;
      s.lastNpc = c.npc;
      const d0 = meta.dis[c.npc] ? { ...meta.dis[c.npc] } : null;
      if (opt.tx) teach(s, meta, heirs, c.npc, opt.tx, s.log?.notes || []);
      if (d0 && meta.dis[c.npc]) s.last.taught = { id: c.npc, name: heirs[c.npc].name, x0: d0.x, x1: meta.dis[c.npc].x, realm: meta.dis[c.npc].realm };
    }
    if (opt.steady) s.steady = true;
    if (opt.pill && !failed) s.pills = Math.min(PILL_MAX, (s.pills || 0) + opt.pill);
    // 境界越高，炼破境丹的药越贵：卡上的价再加五成×境界
    if (opt.pill && s.realm && (opt.fx?.l || 0) < 0) { const e = apply(s, { l: -Math.round(-opt.fx.l * PILL_REALM * s.realm) }); if (e.l) s.last.moved.l = (s.last.moved.l || 0) + e.l; }
  }

  if (s.trial) {
    // 稳妥的批语也只是把握大些：境界越高越难，准备齐了、闭关久了稳一点
    // 稳路另花库存的一成不到；险路把握低一截，过了道心更稳
    const tp = s.trial.prep || {}, tb = s.trial.bonus || 0;
    if (opt.safe && !failed) { const sc = safeCost(s); if (sc) { const e = apply(s, { l: -sc }); if (e.l) s.last.moved.l = (s.last.moved.l || 0) + e.l; } }
    if (!failed) {
      const p = opt.safe ? stepOdds(s, tp, s.trial.step, tb) : riskOdds(s, tp, s.trial.step, tb);
      if (rng() < p) { s.trial.safe += 1; if (!opt.safe) { const e = apply(s, { d: RISK_D }); if (e.d) s.last.moved.d = (s.last.moved.d || 0) + e.d; s.last.risked = true; } }
      else { s.last.shaken = true; s.last.failed = true; s.last.after = `${s.last.after || ''}\n\n${opt.safe ? '念头是对的，可这一关的劫力太重，你没扛住。' : '这一步走险了，劫力压下来，你没扛住。'}`; }
    }
    s.trial.step += 1;
    // 头两道都过了，成败已定：第三道不再渡（盲玩：过了两道还打第三道、败了盖“败”又飞升，自相矛盾）
    const skip = s.trial.step === 2 && s.trial.safe >= 2;
    if (s.trial.step < 3 && !skip) return null;
    const safe = s.trial.safe;
    s.trial = null;
    delete s.flags.xa_guard;
    delete s.flags.xa_eyed;
    if (safe >= 2) {
      if (s.realm === REALMS.length - 1) {
        if (founderLocked(s)) return null;
        s.last.after = `${s.last.after || ''}\n\n${skip ? '两道劫都过了，第三道雷没再落下来。' : `三道劫过了${safe === 3 ? '三' : '两'}道。`}飞升已成。`;
        return (s.over = 'up');
      }
      s.realm += 1;
      s.x = 0;
      s.sense += SENSE_PER_REALM;
      s.flags['rose' + s.realm] = true;
      delete s.flags.jie_hurt;
      s.news = { type: 'rise', realm: realm(s).name, life: realm(s).life };
      s.last.after = `${s.last.after}\n\n${skip ? '头两道劫都过了，第三道不必再渡。' : `三道劫过了${safe === 3 ? '三' : '两'}道。`}你成了${realm(s).name}，寿元到了${realm(s).life}。${RISE_NOTE[s.realm] || ''}${founderLocked(s) ? '\n\n' + FOUNDER_NOTE : ''}`;
      s.log?.lines.push(['渡劫', `三道劫过了${safe === 3 ? '三' : '两'}道，你成了${realm(s).name}。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `渡劫成了${realm(s).name}`, label: '', w: 3, rise: true });
    } else if (safe === 1) {
      // 同一境界第二次失败：不死，伤得更重（作者 2026-12-16 拍板）
      const again = !!s.flags.jie_hurt;
      const yrs = HURT_YEARS[again ? 1 : 0];
      s.x = again ? 10 : 20;
      s.age += yrs;
      apply(s, { d: again ? -15 : -10 });
      s.news = { type: 'hurt' };
      s.flags.jie_hurt = true;
      s.last.after = `${s.last.after}\n\n三道劫只过了一道。${again ? `又一次。旧伤叠新伤，根基裂得更深，折了${cnP(yrs)}年寿，修为跌回一成。` : '你没死，可伤了根基，折了十年寿，修为跌回了两成。'}`;
      s.log?.lines.push(['渡劫', `三道劫只过了一道，重伤，折寿${cnP(yrs)}年。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '渡劫失败，重伤折寿', label: '', w: 2.5 });
    } else return (s.over = 'jie');
    return null;
  }
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  // 这一句把灵石、名声、道心批到了 0：提醒接在后果后面，一眼看见
  { const zw = s.v.p > 0 ? zeroWatch(s) : ''; if (zw && s.last) s.last.after = `${s.last.after || ''}\n\n${zw}`; }
  return checkOver(s);
}

// 批完一张，进下一件事；这一年的事完了就过冬。返回结局键或 null
// 渡劫中：批完一道，下一道
export function nextTrial(s, cards, meta, rng = Math.random) {
  s.last = null;
  s.card = draw(s, cards, rng, meta);
  s.revealed = false;
  s.pg = 0;
  return s.card;
}

// ---------- 渡劫 ----------
// 准备齐了几样：道心、破境丹、护法（和你亲近的弟子）
export function prepState(s, meta, heirs) {
  const guards = roster(s, meta, heirs).filter((d) => d.tie >= 2);
  return {
    full: s.x >= 100,
    heart: s.v.d >= HEART_OK,
    pill: s.pills > 0,
    guard: guards.length > 0,
    guardName: guards[0]?.name || '',
  };
}
// 出关渡劫前选服不服破境丹（2026-12-20 作者：做成自己选）。
// 服：天雷那关有丹，可丹毒先扣道心，心魔那关按扣过的道心算；不服：丹留着，下回渡劫（比如飞升劫）再用
export function prepFor(s, meta, heirs, eat = true) {
  const p = prepState(s, meta, heirs);
  if (!p.pill) return { p, t: s };
  if (!eat) return { p: { ...p, pill: false, kept: true }, t: s };
  const t = { ...s, v: { ...s.v, d: Math.max(0, s.v.d - PILL_TOX) } };
  return { p: { ...p, heart: t.v.d >= HEART_OK }, t };
}
// 服或不服，三关过两关的把握（出关页、模拟用）
export const eatOdds = (s, meta, heirs, eat, bonus = 0, deck = null) => { const { p, t } = prepFor(s, meta, heirs, eat); return trialChance(t, p, bonus, deck, meta); };
// 现在去渡劫，三关过两关的把握（按稳妥的批语、一般的底数估）
// 每一关选了稳妥的批语，过关的把握
export function stepOdds(s, prep, i, bonus = 0) {
  const ok = [prep.heart, prep.pill, prep.guard][i];
  const base = TRIAL_BASE - TRIAL_HARD * s.realm - (s.realm === REALMS.length - 1 ? ASCEND_HARD : 0) + ((s.relics || []).includes('shouzha') ? SHOUZHA_TRIAL : 0) + bonus + (ok ? PREP_BONUS : -0.06);
  const lean2 = i === 0 ? HEART_LEAN * lean(s.v.d, HEART_MID, 100 - HEART_MID) : i === 2 ? GUARD_LEAN * lean(s.v.p, 40) : 0.08 * lean(s.x, 50);
  // 飞升劫的底线压低：天时不好硬渡，真的过不去（2026-12-18：原底线 0.3，常人赶上雷厚也有两成，拉不开会算和不会算的人）
  return clamp(base + lean2, s.realm === REALMS.length - 1 ? ASCEND_FLOOR : 0.3, 0.96);
}
export const ASCEND_FLOOR = 0.12;
// 现在去渡劫，三关过两关的把握（假定每关都选稳妥的）
// 险路（没标稳妥的批语）的把握：比稳路低 RISK_GAP
export const riskOdds = (s, prep, i, bonus = 0) => clamp(stepOdds(s, prep, i, bonus) - RISK_GAP, 0.05, 0.9);
// 稳路这一关要另花多少（内部单位）
export const safeCost = (s) => Math.round(Math.max(0, s.v.l) * SAFE_COST);
// 第 i 关稳路那句批语本身成的把握（劫卡上的稳路批语多半还要过一道判定，没成这关就不算过）。
// 按这一关可能抽到的劫卡、照 draw 的权重平均；不给 deck 就当 1（只看劫力）
export function safeOptOdds(s, prep, i, bonus = 0, deck = null, meta = {}) {
  if (!deck) return 1;
  const t = { ...s, trial: { step: i, safe: 0, bonus, prep } };
  let list = deck.filter((c) => c.trial === i && !(s.recent || []).includes(c.id) && eligible(c, t, meta, true));
  if (!list.length) list = deck.filter((c) => c.trial === i && !c.realms && !c.req);
  let w = 0, sum = 0;
  for (const c of list) {
    const o = optKeys(c).map((k) => optOf(c, k)).find((x) => x?.safe);
    if (!o) continue;
    const wt = c.realms || c.req ? 4 : 1;
    w += wt;
    sum += wt * odds(t, o);
  }
  return w ? sum / w : 1;
}
// 三关过两关的总把握。给了 deck，每关 = 稳路批语成 × 这一关扛住（和渡劫卡上每关显示的一致）
export function trialChance(s, prep, bonus = 0, deck = null, meta = {}) {
  const [a, b, c] = [0, 1, 2].map((i) => safeOptOdds(s, prep, i, bonus, deck, meta) * stepOdds(s, prep, i, bonus));
  return a * b * c + a * b * (1 - c) + a * (1 - b) * c + (1 - a) * b * c;
}
export function buyPill(s, meta) {
  const c = pillCost(meta, s);
  if (s.v.l < c || (s.pills || 0) >= PILL_MAX) return false;
  apply(s, { l: -c });
  s.pills = (s.pills || 0) + 1;
  return true;
}
export function startTrial(s, prep, bonus = 0) {
  if (prep.pill) { s.pills -= 1; apply(s, { d: -PILL_TOX }); }
  s.lastBig = absYear(s);
  s.trial = { step: 0, safe: 0, bonus, prep: { heart: prep.heart, pill: prep.pill, guard: prep.guard, kept: !!prep.kept } };
  s.trialYear = true;
}

// ---------- 年末的几条规矩（endYear 和顶上的数字说明共用） ----------
export const DAN_DROP = 0.04; // 原0.12：丹房年年白出丹，渡劫几乎回回带丹 // 丹房每层每年出一颗破境丹的机会
const hasRelic = (s, k) => (s.relics || []).includes(k);
// 今年冬天有没有人来拜师：库里得有钱、门里不能冷清（PANIC_BELOW）；名声过 60 每年来，过 30 隔年来
// 观望期（watching）里人少也照样有人来
export function recruitRate(s) {
  if (s.v.l <= 0 || (s.v.p < PANIC_BELOW && !watching(s))) return 0;
  const fm = clamp((s.v.m - REC_M0) / REC_SPAN, 0, REC_MAX);
  const pay = Math.max(1, s.v.p * SALARY * 4 * (1 + s.v.p / 100)); // 一年月例
  return fm * clamp(s.v.l / (REC_PAY_YEARS * pay), REC_GOLD_MIN, REC_GOLD_MAX);
}
export const recruitNow = (s) => recruitRate(s) > 0;
// 每年学成、年老下山的比例：道心低走得多，山门、门规留人
export const turnDMul = (d) => (d < 30 ? TURN_DLOW : d > 70 ? TURN_DHIGH : 1);
export const FOUNDER_TURN = 0.85; // 第一代：老掌门留下的人念旧，走得慢一成半（2026-12-22：新玩家头一局别散得太快）
export const turnoverRate = (s, meta) => TURNOVER * ((s.gen || 1) === 1 ? FOUNDER_TURN : 1) * turnDMul(s.v.d) * (s.v.m < FAME_LOW ? FAME_LOW_TURN : 1) * (1 - 0.15 * bldLv(meta, 'gate')) * (hasRelic(s, 'mengui') ? MENGUI_TURN : 1);
// 一年出岔子的机会：名声太低太高、家底太厚都招事；执事熟、山门、门规、佩剑压事
export const mishapRisk = (s, meta) => (0.12 - (hasRelic(s, 'jian') ? 0.04 : 0) + (s.v.m < 20 ? 0.08 : 0) + (s.v.m > 70 ? 0.1 : 0) + (s.v.l > 150 ? 0.1 : 0) + (s.retreating ? 0.06 : 0)) * (1 - 0.5 * stewardSkill(s)) * (1 - 0.12 * bldLv(meta, 'gate')) - (hasRelic(s, 'mengui') ? 0.06 : 0);
// 家大业大：库里过 HOARD（显示乘十），多出的每年花掉 HOARD_RATE
export const HOARD_RATE = 0.15; // 试过 0.2：常人四代内散 75%
export const hoardLoss = (l) => (l > HOARD ? Math.ceil((l - HOARD) * HOARD_RATE) : 0);
// 名声一年淡一点，往 fameHome 回
export const FAME_BACK = 0.4; // 名声跌到底子 FAME_GAP 点以下：每年回差距的这一成（至少1）
export const FAME_GAP = 4;
export const fameDrift = (s) => { const fh = fameHome(s); return s.v.m > fh ? -1 : s.v.m < fh - FAME_GAP ? Math.max(1, Math.floor((fh - s.v.m) * FAME_BACK)) : 0; };
// 某一类批语，眼下比平常多几成把握（和 odds 里的算法一样）
export const kindLean = (s, k) => (k === 'talk' ? tilt(s.v.m, 50) : k === 'money' ? tilt(s.v.l, 50) : k === 'people' ? tilt(s.v.p, 30) : k === 'mind' ? 0.04 * s.realm + tilt(s.v.d, 50) : k === 'fight' ? 0.08 * s.realm + 0.5 * tilt(s.x, 50) - 0.08 : 0);

// ---------- 顶上的数字：每年怎么变、眼下有什么好处坏处 ----------
// 只是照现在的样子往前推一年，不算你批帖子、随机的岔子。灵石用内部单位（一份十块），显示时再乘十。
const pct = (v) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
// 0.15 → 一成五，0.2 → 两成
const cnRate = (r) => { const t = Math.round(r * 100); const a = Math.floor(t / 10), b = Math.round((t % 10) / 5) * 5 === 5 ? '五' : ''; return `${a === 2 ? '两' : cnNum(a)}成${b}`; };
const ling = (v) => Math.round(v * 10);
// 灵石、名声、道心“降至0”那一行：到了 0 写期限
const zeroLine = (s, k) => {
  const z = s.zero?.[k];
  if (z && s.v[k] <= 0) return `降至0：门派散（已到0，${z.due > s.turn ? '明年' : '今年'}年底前须补回）`;
  return '降至0：年底前未补回，门派散（冬季或闭关中降至0，限次年年底）';
};
export function statInfo(s, meta, heirs = null) {
  const v = s.v;
  const flow = seasonFlow(s, meta);
  const seasonNet = Object.values(flow).reduce((a, b) => a + b, 0);
  // 照这样往后一年，有几季发不出月例（每季走6%弟子、名声−2、道心−1）——各数值面板都算进去（作者 2026-12-17：库空了要看得出影响）
  let shortQ = 0;
  if (seasonNet < 0) for (let k = 1; k <= 4; k++) if (v.l + seasonNet * k < 0) shortQ++;
  const shortP = shortQ ? shortN(v.p) * shortQ : 0;
  const out = {};
  const yu = (k, parts) => { for (const e of legacyNow(s, meta)) if (e.k === k) parts.push({ name: `余泽·${e.name}`, perYear: e.v }); }; // 弟子、大目标留下的好处（2026-12-22）
  // 灵石
  {
    const parts = Object.entries(flow).filter(([, x]) => Math.abs(x) >= 0.05).map(([name, x]) => ({ name, perYear: x * 4 }));
    const lose = hoardLoss(v.l + seasonNet * 4);
    if (lose) parts.push({ name: '家大业大', perYear: -lose });
    const due = oweDue(s);
    if (due) parts.push({ name: '旧人情找上门', perYear: -oweCost({ v: { l: v.l + seasonNet * 4 } }, due) });
    yu('l', parts);
    const left = seasonNet < 0 ? Math.floor(v.l / -seasonNet) : null;
    const mo = kindLean(s, 'money');
    out.l = {
      now: v.l, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        // 作者 2026-12-20：这几行太口语，要正式、简洁。一律“项目：数值”
        `每季收支：月例−${ling(-flow.月例)}，香火+${ling(flow.香火)}${left != null ? `；库存可支撑${left}季` : ''}`,
        `理财、花钱类批语：把握${pct(mo)}（${v.l < 50 ? '库存越少越低' : '库存过五百后随库存升高'}）`,
        `库存超${HOARD * 10}：超出部分每年损耗${cnRate(HOARD_RATE)}${v.l > HOARD ? `，今年约${ling(hoardLoss(v.l))}` : ''}`,
        (s.owe || []).length ? `未付钱的仁厚批语${(s.owe || []).length}笔：到期每笔付${KIND_BASE * 10}灵石加库存${Math.round(KIND_PCT * 100)}%${due ? `，今年到期${due}笔` : ''}` : `仁厚批语未付灵石：${KIND_DELAY[0]}至${KIND_DELAY[1]}年后有人上门讨还`,
        `库存超1500：出岔子机会+10%${v.l > 150 ? '（已触发）' : ''}`,
        v.l <= 0 ? '库存为零：无人拜师；发不出月例，弟子下山' : `发不出月例：每季走${Math.round(SHORT_RATE * 100)}%（约${shortN(v.p)}人），名声−2，道心−1`,
        zeroLine(s, 'l'),
      ],
      how: `批语、修建、炼丹花灵石；香火、灵田进灵石。${STEW_HOW}`,
    };
  }
  // 弟子
  {
    const panic = v.p < PANIC_BELOW && !watching(s);
    const watch = v.p < PANIC_BELOW && watching(s);
    const rec = recruitRate(s);
    const tr = turnoverRate(s, meta);
    const parts = [];
    if (rec) parts.push({ name: '拜师', perYear: rec });
    parts.push({ name: '学成、年老下山', perYear: -v.p * tr });
    if (panic && panicN(s)) parts.push({ name: `人少心慌（不到${PANIC_BELOW}人）`, perYear: -panicN(s) });
    if (shortP) parts.push({ name: `欠发月例${shortQ}季`, perYear: -shortP });
    yu('p', parts);
    const pe = kindLean(s, 'people');
    const keep = Math.round(v.p * KEEP.old);
    out.p = {
      now: v.p, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        `月例：每人每季${(SALARY * (1 + v.p / 100) * (relicCost(s, 'mengui') ? MENGUI_PAY : 1) * 10).toFixed(1)}灵石，合计${ling(-flow.月例)}；人越多单价越高${relicCost(s, 'mengui') ? `（门规×${MENGUI_PAY}）` : ''}`,
        `用人、管人类批语：把握${pct(pe)}（以三十五人为基准）`,
        `年流失：${(tr * 100).toFixed(1)}%（基数${+(TURNOVER * 100).toFixed(1)}%；道心${v.d < 30 ? `低于30×${TURN_DLOW}` : v.d > 70 ? `高于70×${TURN_DHIGH}` : '×1'}${v.m < FAME_LOW ? `，名声低于${FAME_LOW}×${FAME_LOW_TURN}` : ''}${bldLv(meta, 'gate') ? `，山门×${(1 - 0.15 * bldLv(meta, 'gate')).toFixed(2)}` : ''}${hasRelic(s, 'mengui') ? `，门规×${MENGUI_TURN}` : ''}）`,
        `名声基准：${fameHome(s)}（人越多越高）`,
        panic ? `不足${PANIC_BELOW}人：每年再走${Math.round(PANIC_RATE * 100)}%（至少${PANIC_MIN}人），无人拜师（已触发，需尽快收人）`
          : watch ? `不足${PANIC_BELOW}人：新掌门首年暂不触发；明年仍不足，每年再走${Math.round(PANIC_RATE * 100)}%（至少${PANIC_MIN}人），无人拜师`
          : `不足${PANIC_BELOW}人：每年再走${Math.round(PANIC_RATE * 100)}%（至少${PANIC_MIN}人），无人拜师`,
        '降至0：门派当场散',
        `换代：寿终约留${keep}人，非寿终更少`,
        `换代分家：机会约${Math.round(splitOdds(s, heirs ? Math.max(-9, ...roster(s, meta, heirs).map((d) => d.tie)) : 0, false, 'old') * 100)}%，带走${cnP(Math.round(SPLIT_CUT[0] * 10))}至${cnP(Math.round(SPLIT_CUT[1] * 10))}成（亲近弟子、执事接班、门规、库存每人${RICH_PER * 10}灵石以上可降低）`,
      ],
      how: `庶务收人、遣人，要事批语；名声够高有人拜师。${STEW_HOW}`,
    };
  }
  // 名声
  {
    const fh = fameHome(s);
    const dm = fameDrift(s);
    const parts = dm ? [{ name: dm < 0 ? `回落至${fh}` : `回升到${fh - FAME_GAP}以上`, perYear: dm }] : [];
    if (shortQ) parts.push({ name: '欠发月例', perYear: -2 * shortQ });
    yu('m', parts);
    const ta = kindLean(s, 'talk');
    out.m = {
      now: v.m, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      none: parts.length ? '' : `名声${fh - FAME_GAP}至${fh}：不自行涨落`,
      effects: [
        `香火：每季${ling(flow.香火)}灵石（每点名声${(INCENSE * 10).toFixed(2)}${v.m < FAME_LOW ? `；名声低于${FAME_LOW}，减半` : ''}）`,
        v.p < PANIC_BELOW && !watching(s) ? `拜师：不足${PANIC_BELOW}人，名声再高也无人来` : v.l <= 0 ? '拜师：库空，无人来' : `拜师：每年约${recruitRate(s).toFixed(1)}人（名声越高越多，名声${REC_M0 + REC_SPAN}约一人；库存不足两年月例时减少）`,
        `交涉、说情类批语：把握${pct(ta)}`,
        v.m < 20 ? '名声低于20：出岔子机会+8%' : v.m > 70 ? '名声高于70：出岔子机会+10%' : '名声20至70：无额外风险',
        `名声低于${FAME_LOW}：弟子流失×${FAME_LOW_TURN}，香火减半${v.m < FAME_LOW ? '（已触发）' : ''}`,
        zeroLine(s, 'm'),
        `回落：不经营会回到${fh}（弟子越多、境界越高，基准越高）`,
      ],
      how: '要事、庶务批语；达成本代目标+3。',
    };
  }
  // 道心
  {
    const mi = kindLean(s, 'mind');
    const tr = turnDMul(v.d);
    let trial = '';
    if (heirs) {
      const p = prepState(s, meta, heirs);
      const a = stepOdds(s, p, 0);
      const b = stepOdds(s, { ...p, heart: !p.heart }, 0);
      trial = `渡劫心魔关：把握${Math.round(a * 100)}%${p.heart ? `（道心不足${HEART_OK}降至${Math.round(b * 100)}%）` : `（道心达${HEART_OK}可至${Math.round(b * 100)}%）`}`;
    }
    const parts = shortQ ? [{ name: '欠发月例', perYear: -shortQ }] : [];
    yu('d', parts);
    out.d = {
      now: v.d, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      none: parts.length ? '' : '不自行涨落，只随批语变化',
      effects: [
        `修炼速度：×${dMul(s).toFixed(2)}（道心100为×${(D_MUL[0] + D_MUL[1]).toFixed(2)}，0为×${D_MUL[0].toFixed(2)}）`,
        trial || `渡劫心魔关：道心${HEART_OK}以上较稳`,
        `心性、定力类批语：把握${pct(mi)}`,
        `弟子流失：×${tr}（${v.d < 30 ? '道心低于30' : v.d > 70 ? '道心高于70' : '道心30至70'}）`,
        `道心低于${D_LOW}：所有批语把握−${Math.round(D_LOW_ODDS * 100)}%（渡劫除外）${v.d < D_LOW ? '（已触发）' : ''}`,
        zeroLine(s, 'd'),
      ],
      how: '亲手批语影响最大，执事代办影响小；精明省钱的批语略减道心。达成目标+4，渡劫重伤−10。',
    };
  }
  // 修为
  {
    const g = deskGain({ ...s, cost: 0 }, meta) * 4;
    const R = realm(s);
    const left = Math.max(0, 100 - s.x);
    out.x = {
      now: Math.floor(s.x), perYear: g, parts: [{ name: '全交执事（上限）', perYear: g }],
      years: s.x >= 100 ? 0 : g > 0 ? Math.ceil(left / g) : null,
      effects: [
        `修炼速度：${R.name}${R === REALMS[0] ? '为基准' : `为炼气的${Math.round(R.rate / REALMS[0].rate * 100)}%`}；道心×${dMul(s).toFixed(2)}${bldLv(meta, 'cang') ? `，藏经阁×${(1 + 0.12 * bldLv(meta, 'cang')).toFixed(2)}` : ''}${hasRelic(s, 'shouzha') ? `，手札×${SHOUZHA_X}` : ''}`,
        `每季全交执事修${SEASON_X}；亲批庶务每件−${CHORE_COST}、要事每件−${STORY_COST}；交执事的庶务每件至少+${HAND_X}`,
        `闭关一年：修为+${Math.round(RETREAT_X * R.rate * 10) / 10}，花费${retreatCost(s) * 10}灵石`,
        founderLocked(s) ? FOUNDER_NOTE : s.x >= 100 ? '修为圆满：可闭关渡劫' : (R.life - s.age > 0 ? `修为满100可闭关渡劫；寿元余${R.life - s.age}年` : '寿元已尽：撑不过今年'),
        ...(s.realm >= 2 ? [`${skyLine(s)}（只关飞升那道劫；${SKY_CYCLE}年一转，天净两年、云聚两年、雷厚四年、雷稀两年）`] : []),
      ],
      how: '交给执事的事越多修得越多；部分批语加修为。',
    };
  }
  return out;
}
// 背包：破境丹和传家之物
export function bagInfo(s, meta, heirs = null, deck = null) {
  const p = heirs ? prepState(s, meta, heirs) : { heart: s.v.d >= HEART_OK, pill: (s.pills || 0) > 0, guard: false };
  const withP = safeOptOdds(s, { ...p, pill: true }, 1, 0, deck, meta) * stepOdds(s, { ...p, pill: true }, 1);
  const noP = safeOptOdds(s, { ...p, pill: false }, 1, 0, deck, meta) * stepOdds(s, { ...p, pill: false }, 1);
  const tWith = trialChance(s, { ...p, pill: true }, 0, deck, meta);
  const tNo = trialChance(s, { ...p, pill: false }, 0, deck, meta);
  const dn = bldLv(meta, 'dan');
  const pill = {
    n: s.pills || 0, cost: pillCost(meta, s),
    effects: [
      `渡劫时天雷那关服下：这一关把握${Math.round(withP * 100)}%，没有丹${Math.round(noP * 100)}%`,
      `照现在算，三关过两关：有丹约${Math.round(tWith * 100)}%，没丹约${Math.round(tNo * 100)}%`,
      `丹毒：服一颗，道心−${PILL_TOX}（先扣，心魔那关按扣过的算）。出关渡劫前可以选不服，丹留着下回用`,
      `一次渡劫只吃一颗；身上最多揣${PILL_MAX}颗，传给下一代最多${PILL_PASS}颗；境界越高丹越贵（每高一境贵${Math.round(PILL_REALM * 100)}%）`,
      `境界越高，劫越难（每升一境各关−${Math.round(TRIAL_HARD * 100)}%）；稳路每关另花库存的${Math.round(SAFE_COST * 100)}%，险路把握少${Math.round(RISK_GAP * 100)}%`,
      dn ? `丹房${dn}层：每年有${Math.round(DAN_DROP * dn * 100)}%的机会白得一颗，炼丹便宜${Math.round(15 * dn)}%` : '修了丹房，每年有机会白得一颗，炼丹也便宜',
    ],
  };
  const relics = (s.relics || []).filter((k) => RELICS[k]).map((k) => ({ id: k, name: RELICS[k].name, desc: RELICS[k].desc, effects: RELIC_FX[k] || [], bad: relicCost(s, k) ? RELIC_BAD[k] || [] : [], old: !relicCost(s, k) }));
  return { pill, relics };
}
// 传家之物的实际数字（和 odds、mishapRisk、turnoverRate、deskGain、stepOdds 里一致）
const RELIC_FX = {
  jian: ['打斗、比试的批语把握+10%', '每年出岔子的机会−4%'],
  shouzha: [`修炼×${SHOUZHA_X}`, `渡劫每一关把握+${Math.round(SHOUZHA_TRIAL * 100)}%`],
  mengui: [`弟子流失×${MENGUI_TURN}`, '每年出岔子的机会−6%', '没人管时走人的机会减半', '换代时分家的机会−15%'],
};
// 传家之物的代价（和 odds、teach、seasonFlow 里一致）
const RELIC_BAD = {
  jian: [`说和的批语把握−${Math.round(JIAN_TALK * 100)}%`],
  shouzha: [`讲道时弟子长进×${SHOUZHA_TEACH}`],
  mengui: [`月例×${MENGUI_PAY}`],
};
// 换代第 2 步用：每件写好处、代价、适合什么局面
export const relicInfo = (k) => ({ id: k, name: RELICS[k].name, desc: RELICS[k].desc, good: RELIC_FX[k] || [], bad: RELIC_BAD[k] || [], why: RELICS[k].bad, fit: RELICS[k].fit });

// ---------- 年末 ----------
export const stewName = (s) => s.steward?.name || '钱伯';
// 弟子连着两年在掉、一年掉了四个以上、快到人心惶惶线、已经人心惶惶：执事提醒（同一代隔三年以上才再说，快到线、已过线各说一回）
export const WARN_GAP = 3;
// 一年的进出，分开说：走了几人（各为什么）、来了几人，净变多少。数字自洽（2026-12-18 第二代测试：进出混在一句里读不懂）
const P_OUT = { yu: '余泽', turn: '学成或年老下山', short: '发不出月例走了', panic: '人少心慌走了', loose: '没人管走了', mis: '出岔子走了', card: '因事下山' };
const P_IN = { rec: '山下来拜师', yu: '余泽添了', card: '批事收进' };
// 批事走的人，按“谁批的、哪句”合起来，最多的两件点名；名字对不上总数（旧存档年中才开始记）就不点名
const cutLabel = (t) => { const x = String(t || ''); return x.length > 12 ? x.slice(0, 11) + '…' : x; };
function cardOut(log, cOut) {
  const g = new Map();
  let you = 0, stew = 0;
  for (const e of log.pEv || []) {
    if (!e || !(e.n < 0)) continue;
    const k = `${e.by === 'stew' ? 'stew' : 'you'}|${e.label}`;
    g.set(k, (g.get(k) || 0) - e.n);
    if (e.by === 'stew') stew -= e.n; else you -= e.n;
  }
  const all = [...g].map(([k, n]) => ({ by: k.split('|')[0], label: cutLabel(k.slice(k.indexOf('|') + 1)), n })).sort((a, b) => b.n - a.n);
  const firstOf = (by) => all.find((e) => e.by === by) || null;
  if (!cOut || you + stew > cOut) return { top: [], rest: cOut, you, stew, fYou: null, fStew: null };
  const top = all.slice(0, 2);
  return { top, rest: cOut - top.reduce((a, e) => a + e.n, 0), you, stew, fYou: firstOf('you'), fStew: firstOf('stew') };
}
function pFlow(s, log) {
  const pw = log.pw || {}, dp = s.v.p - (log.before?.p ?? s.v.p);
  const out = {}, inn = {};
  for (const [k, n] of Object.entries(pw)) if (n < 0) out[k] = -n; else if (n > 0) inn[k] = n;
  const kOut = Object.values(out).reduce((a, b) => a + b, 0), kIn = Object.values(inn).reduce((a, b) => a + b, 0);
  // 批事、庶务里进出的人：有逐笔记账就用，旧存档没有就按差额算
  let cOut, cIn;
  if (log.pIn != null || log.pOut != null) { cOut = Math.max(0, (log.pOut || 0) - kOut); cIn = Math.max(0, (log.pIn || 0) - kIn); }
  else { const r = dp - (kIn - kOut); cOut = r < 0 ? -r : 0; cIn = r > 0 ? r : 0; }
  if (cOut) out.card = cOut;
  if (cIn) inn.card = cIn;
  const nOut = kOut + cOut, nIn = kIn + cIn;
  // 因事下山的：按逐笔记账点出最多的一两件（谁批的、批了哪句），其余合成“别的事几人”，加起来正好是 cOut
  const ev = cardOut(log, cOut);
  const one = (o) => Object.keys(o).length === 1;
  const item = (k, n, L) => (k === 'card' && L === P_OUT && ev.top.length
    ? [...ev.top.map((e, i) => `${i && e.by === ev.top[0].by ? '' : e.by === 'stew' ? '执事批' : '你批'}「${e.label}」${one(out) && i === 0 ? '走了' : ''}${cnP(e.n)}人`), ...(ev.rest ? [`别的事${cnP(ev.rest)}人`] : [])].join('、')
    : `${L[k]}${cnP(n)}人`);
  const list = (o, L) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => item(k, n, L)).join('、');
  const parts = [];
  // 只有一个原因时不加括号（“走了一人（学成或年老下山一人）”读着重复），直接写“学成或年老下山一人”
  if (nOut) parts.push(one(out) ? list(out, P_OUT) : `走了${cnP(nOut)}人（${list(out, P_OUT)}）`);
  if (nIn) parts.push(one(inn) ? list(inn, P_IN) : `来了${cnP(nIn)}人（${list(inn, P_IN)}）`);
  else if (nOut) parts.push('没有人来');
  const net = nIn - nOut;
  const text = parts.length ? parts.join('，') + (nOut && nIn ? `，${net < 0 ? `净少${cnP(-net)}人` : net > 0 ? `净多${cnP(net)}人` : '进出相抵'}` : '') : '';
  return { out, inn, nOut, nIn, dp: net, text, ev };
}
// 按走人的原因给一两条具体的办法
function peopleTips(s, f, neglect, meta) {
  const tips = [];
  const by = Object.entries(f.out).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  for (const k of by) {
    if (tips.length >= 2) break;
    if (k === 'turn') tips.push(bldLv(meta, 'gate') < 3 ? '学成、年老下山的拦不住，只能多收：名声越高、库里越宽裕，山下来拜师的越多；山门修高一层，也少走些' : '学成、年老下山的拦不住，只能多收新人');
    else if (k === 'short') tips.push('库里发不出月例，人就走：先挑进钱的批语，屋子缓一缓再修');
    else if (k === 'panic') tips.push('人太少了大家心慌，先收人：开春有人来拜师就都收下');
    else if (k === 'loose') tips.push('门里的人要有人管：弟子的事亲手批几件，或换个熟手当执事'); // 只剩旧存档当年的账里还有这一项
    else if (k === 'mis') tips.push('出岔子走人的，执事越熟、山门越高，就越少');
    else if (k === 'card') {
      // 按是谁批的分开说：多半是执事代批的，就提醒执事批的也算账（2026-12-18 盲玩：执事替他扣月例、罚钱，人走了却以为自己什么都没干）
      const e = f.ev || {};
      if ((e.stew || 0) > (e.you || 0)) tips.push(`执事代批的也算你的账，${e.fStew ? `「${e.fStew.label}」这类` : ''}折人的批法是他照脾气挑的：牵涉人的庶务自己批${s.steward?.dao === 'ren' ? '' : '，嫌他手紧就换个厚道些的执事'}`);
      else tips.push(`${e.fYou ? `你批的「${e.fYou.label}」这类` : '批事时那些'}折人的批法，少挑几回`);
    }
  }
  if (!f.nIn && s.v.m < RECRUIT && !tips.some((t) => t.includes('名声'))) tips.push(`名声不到${RECRUIT}，山下很少有人来拜师，挑些长名声的批语`);
  if (s.v.l < 10 && !by.includes('short')) tips.push('库里快见底，月例一断，人走得更快');
  if (s.v.d < 30) tips.push('您道心不稳，门里人心跟着散');
  return tips.slice(0, 2);
}
function peopleWarn(s, log, why, neglect, meta) {
  const f = pFlow(s, log);
  const dp = s.v.p - (log.before?.p ?? s.v.p);
  why.p = f.text;
  s.pFall = dp < 0 ? (s.pFall || 0) + 1 : 0;
  s.yearSum = { dp, p: s.v.p, why: why.p || '', neglect };
  if (s.v.p <= 0) return;
  // 观望期（新掌门头一年）人不到线：今年不算惶惶，先说清明年会怎样、怎么办（不论今年是涨是掉）
  if (watching(s) && s.v.p < PANIC_BELOW) {
    s.warnAt = absYear(s);
    const tips = ['开春来拜师的都收下', ...peopleTips(s, f, neglect, meta).filter((x) => !x.includes('先收人'))].slice(0, 2);
    log.warn = `${stewName(s)}年底来交账：“${f.text ? `这一年${f.text}。` : ''}门里只剩${cnP(s.v.p)}人。您刚接手，大家还在观望，今年没算人心惶惶。到明年年底还不到${cnP(PANIC_BELOW)}人，就要一年走${cnRate(PANIC_RATE)}，也没人来拜师了。”他想了想又说：“${tips.join('；')}。”`;
    log.notes.push(log.warn);
    s.warnP = true;
    return;
  }
  if (dp >= 0) return;
  const near = s.v.p >= PANIC_BELOW && s.v.p < PANIC_BELOW + 8 && !s.warnNear;
  const inPanic = s.v.p < PANIC_BELOW && !s.warnPanic;
  const due = (s.pFall >= 2 || dp <= -4) && absYear(s) - (s.warnAt ?? -99) >= WARN_GAP;
  if (!near && !inPanic && !due) return;
  if (near) s.warnNear = true;
  if (inPanic) s.warnPanic = s.warnNear = true;
  s.warnAt = absYear(s);
  const left = Math.max(1, Math.ceil(s.v.p / -dp));
  const tips = peopleTips(s, f, neglect, meta);
  const yr = `这一年${f.text}。`;
  const head = inPanic ? `${yr}门里只剩${cnP(s.v.p)}人，已经人心惶惶：没人来拜师，一年要走${cnRate(PANIC_RATE)}。再不收人，这一代就守不住了。`
    : near ? `${yr}门里只剩${cnP(s.v.p)}人了。再少过${cnP(PANIC_BELOW)}人就人心惶惶，那时一年走${cnRate(PANIC_RATE)}，拉不回来。`
    : `${yr}照这个走法，再过${cnP(left)}年左右门里就空了。`;
  log.warn = `${stewName(s)}年底来交账，脸色不好：“${head}”他想了想又说：“${tips.join('；')}。”`;
  log.notes.push(log.warn);
  s.warnP = true;
}
export const MISHAPS = [
  { text: '有几个弟子觉得山上没奔头，收拾包袱下山了。', fx: { p: -3 } },
  { text: '库房的锁被撬了，丢了一匣灵石，没查出是谁。', fx: { l: -10 } },
  { text: '两个执事为了一块灵田吵翻了，各拉一帮人，门里冷了好一阵。', fx: { p: -2, d: -2 } },
  { text: '山下传青崖派的闲话，说你们掌门只顾自己修炼。上山的香客少了。', fx: { m: -5 } },
];
// 这一年过完：吃用、香火、拜师、岔子、冷落的弟子，然后长一岁。返回结局键或 null。
export function endYear(s, meta, heirs, rng = Math.random) {
  const log = (s.log ||= { before: snap(s), lines: [], notes: [], why: {} });
  const why = (log.why ||= {});
  // 一年的进出（每季已经结过）
  const F = log.flow || {};
  why.l = Object.entries(F).filter(([, v]) => Math.abs(v) >= 0.05).map(([k, v]) => `${k}${v > 0 ? '进' : '出'}${Math.round(Math.abs(v) * 10)}`).join('，');
  // 拜师的人
  { const r = recruitRate(s); const n = Math.floor(r) + (rng() < r % 1 ? 1 : 0); if (n) pTag(s, 'rec', apply(s, { p: n }).p); }
  // 人总会走：学成下山的、老了回乡的
  { const e = s.v.p * turnoverRate(s, meta); const n = Math.floor(e) + (rng() < e % 1 ? 1 : 0); if (n) pTag(s, 'turn', apply(s, { p: -n }).p); }
  // 人太少，人心惶惶：再走一批
  { const n = panicN(s); if (n) { pTag(s, 'panic', apply(s, { p: -n }).p); log.notes.push(`门里只剩${cnP(s.v.p + n)}个人，冷冷清清，人心惶惶，又有${cnP(n)}个弟子收拾行李下了山。`); } }
  // 名声淡去
  // 名声已经见底、正在限期里：不会自己回升（不然年底一回落就躲过了“名声到 0 门派散”）
  { const dm = fameDrift(s); if (dm && !(dm > 0 && s.zero?.m && s.v.m <= 0)) apply(s, { m: dm }); }
  // 没人理事，就容易出岔子；名声大、家底厚更招人
  // 执事越熟，门里越少出岔子；闭关的年份没人镇着，岔子多些
  if (!s.trialYear && !s.steady) {
    if (rng() < mishapRisk(s, meta)) {
      const m = R(rng, MISHAPS);
      pTag(s, 'mis', apply(s, m.fx).p);
      log.notes.push(m.text);
    }
  }
  // 原来这里有“亲手批得少就走人”两条（looseRisk、CHORE_MIN），2026-12-20 作者定去掉：交给执事不再暗罚
  // 家大业大：库里存过 HOARD，多出的部分每年要花掉 HOARD_RATE（打点、人情、被人惦记）
  if (s.v.l > HOARD) { const lose = hoardLoss(s.v.l); apply(s, { l: -lose }); why.l += `，家大业大花销${lose * 10}`; }
  // 好心的后账到期
  { const n = oweDue(s); if (n) { const c = oweCost(s, n); s.owe = s.owe.filter((t) => t > s.turn); const e = apply(s, { l: -c }); if (e.l) { why.l += `，旧人情${-e.l * 10}`; log.notes.push(n > 1 ? `当年开的口子，又有${cnP(n)}拨人找上门，花了${-e.l * 10}灵石。` : `当年开的口子，又有人找上门，花了${-e.l * 10}灵石。`); } } }
  const dn = bldLv(meta, 'dan');
  if (dn && (s.pills || 0) < PILL_MAX && rng() < DAN_DROP * dn) { s.pills = (s.pills || 0) + 1; log.notes.push('丹房今年出了一颗破境丹。'); }
  bumpPow(s, -1);
  // 门风慢慢淡
  for (const k of Object.keys(meta.feng || {})) meta.feng[k] *= 0.9;
  // 门史：这一年最要紧的一件
  const yb = (s.bio || []).filter((b) => b.t === s.turn).sort((a, b) => b.w - a.w)[0];
  // 来报事的人（执事、钱伯）不写在前头，免得读成是他做的事；交接那件（接掌门令、接任）主语是掌门（2026-12-18）
  if (yb) chron(s, meta, `${yb.who && !chronSelf(s, yb) ? yb.who + '：' : ''}${yb.brief}${yb.label ? `，批“${yb.label}”` : ''}`);
  // 冷落久了的弟子会心寒，心寒透了就下山
  const big = (t) => { log.notes.push(t); (log.big ||= []).push(t); }; // 出关页整段写的几句
  for (const d of roster(s, meta, heirs)) {
    meta.dis[d.id].age += 1;
    if (meta.dis[d.id].age >= REALMS[d.realm].life) {
      meta.dis[d.id].dead = meta.dis[d.id].gone = true;
      s.flags['c_' + d.id + '_dead'] = true;
      big(dieText(d.id) ? `${d.name}寿元尽了，${cn2(meta.dis[d.id].age)}岁。${dieText(d.id)}` : `${d.name}寿元尽了，${cn2(meta.dis[d.id].age)}岁，走得很安静。`);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `送走了${d.name}`, label: '', w: 2 });
      continue;
    }
    if (s.npc === d.id || s.seen?.[d.id]) { s.neglect[d.id] = 0; continue; }
    s.neglect[d.id] = (s.neglect[d.id] || 0) + 1;
    if (s.neglect[d.id] >= 6) {
      s.neglect[d.id] = 0;
      s.aff[d.id] = (s.aff[d.id] || 0) - 1;
      (s.tieDrop ||= {})[d.id] = { t: s.turn, n: 6 };
      if (waitsBye(s, meta, d.id, s.aff[d.id])) log.notes.push(`${d.name}有些日子没跟你说话了，像是有事要讲。`); // 辞行帖下一季就到（heart.js）
      else if (s.aff[d.id] <= -3) { meta.dis[d.id].gone = true; meta.dis[d.id].goneGen = s.gen; big(goneText(d.id) || `${d.name}心寒了，留了封信，下山去了。`); }
      else log.notes.push(`你好些年没管${d.name}了，${d.name}跟你生分了些。`);
    }
  }
  // 余泽：弟子主线、大目标留下来的，每年给一点（heart.js）
  { const L = legacyNow(s, meta); if (L.length) { const fx = {}; for (const e of L) fx[e.k] = (fx[e.k] || 0) + e.v; const e = apply(s, fx); if (e.p) pTag(s, 'yu', e.p); log.legacy = { list: L.map((x) => ({ name: x.name, k: x.k, v: x.v, line: x.line })), moved: e }; if (e.l) why.l += `${why.l ? '，' : ''}余泽进${e.l * 10}`; } }
  // 弟子在掉：执事年底提醒一句，说清为什么掉、去哪里管（2026-12-17 盲玩新手无声散门）。余泽加了人再算
  peopleWarn(s, log, why, false, meta);
  settleBook(s, meta, log);
  settleLater(s, meta, log);
  s.turn += 1;
  s.age += 1;
  // 这一代的目标（前任的遗命也在这里）。turn、age 已加一，记门史、生平用这一年的（t0、a0）
  const t0 = s.turn - 1, a0 = s.age - 1;
  for (const g of s.goals || []) {
    if (g.done || g.failed) continue;
    if (goalMet(s, meta, heirs, g)) {
      g.done = true;
      apply(s, g.gain || { d: 4, m: 3 }); // 交接时写死的得（旧遗命没有，照旧）
      log.notes.push(g.will ? `师父的遗命，做到了：${g.name}。门里的老人都服了。` : `做成了一件事：${g.name}。`);
      s.bio?.push({ t: t0, age: a0, who: '', brief: g.will ? `做到了师父的遗命：${g.name}` : g.name, label: '', w: 2, goal: true });
      if (g.will) chron(s, meta, `遗命“${g.name}”做到了`, 1);
    } else if (g.will && willBroken(s, meta, heirs, g)) {
      g.failed = true;
      // 交接时写死的失（旧遗命没有，照旧按当时人数算）
      // 结果那句按实际扣了多少写（人少时走不满按钮上的数）；老弟子下山不把门走空，至少留一个
      const lose = { ...(g.lose || { p: -Math.max(2, Math.round(s.v.p * 0.06)), d: -2 }) };
      if (lose.p) lose.p = Math.min(0, Math.max(lose.p, 1 - s.v.p));
      const mv = apply(s, lose);
      const n = -(mv.p || 0), dm = -(mv.m || 0);
      log.notes.push(`师父的遗命没守住：${g.name}。${n ? `${cnP(n)}个老弟子不服，下了山。` : ''}${dm ? `山下都说青崖说话不算数，名声掉了${cnNum(dm)}。` : ''}`);
      s.bio?.push({ t: t0, age: a0, who: '', brief: `违了师父的遗命（${g.name}）`, label: '', w: 2 });
      chron(s, meta, `遗命“${g.name}”没守住`, 1);
    }
  }
  log.after = snap(s);
  s.card = null;
  if (checkOver(s, s.turn - 1)) { if (s.over !== 'san') log.notes.push(SAN_NOTE[s.over](s)); return s.over; }
  if (s.age >= realm(s).life) return (s.over = 'old');
  return null;
}

// ---------- 这一代的目标 ----------
export function goalOptions(s, meta, heirs) {
  const R2 = REALMS[s.realm + 1];
  const p = Math.ceil((s.v.p + 12) / 5) * 5;
  const l = Math.ceil((s.v.l + 50) / 10) * 10;
  const m = Math.min(95, Math.ceil((s.v.m + 20) / 5) * 5);
  const list = [];
  if (R2) list.push({ id: 'realm', name: `寿尽前修成${R2.name}`, desc: `你现在是${realm(s).name}，寿元${realm(s).life}`, target: s.realm + 1 });
  else if (!founderLocked(s)) list.push({ id: 'realm', name: '飞升', desc: '青崖派要出一位真仙', target: 4 });
  list.push({ id: 'p', name: `弟子到${p}人`, desc: `现在${s.v.p}人`, target: p });
  list.push({ id: 'l', name: `库里攒到${l * 10}灵石`, desc: `现在${s.v.l * 10}`, target: l });
  list.push({ id: 'm', name: `名声到${m}`, desc: `现在${s.v.m}，${fameWord(s.v.m)}`, target: m });
  if (roster(s, meta, heirs).some((d) => d.realm === 0)) list.push({ id: 'pupil', name: '带出一个筑基的弟子', desc: '讲道能让弟子修为长进', target: 1 });
  return list;
}
function goalMet(s, meta, heirs, g) {
  if (g.will) {
    if (g.kind === 'keep') return s.turn >= g.years && s.v[g.key] >= g.target; // 守到年限那年还在线上就算做到（中间哪年掉下去，willBroken 已经判了没守住）
    if (g.kind === 'book') return (s.bookDone || 0) >= g.target;
    if (g.kind === 'flag') return !s.flags[g.key];
    if (g.key === 'pupil') return roster(s, meta, heirs).some((d) => d.realm >= g.target);
    if (g.key === 'bld') return bldSum(meta) >= g.target;
    return (g.key === 'realm' ? s.realm : s.v[g.key]) >= g.target;
  }
  if (g.id === 'realm') return s.realm >= g.target;
  if (g.id === 'p') return s.v.p >= g.target;
  if (g.id === 'l') return s.v.l >= g.target;
  if (g.id === 'm') return s.v.m >= g.target;
  if (g.id === 'pupil') return roster(s, meta, heirs).some((d) => d.realm >= g.target);
  return false;
}
// 遗命没守住：守的数（keep）哪年年底掉到线下，当年就算没守住（掉下去再涨回来也不算守住）；别的到了年限还没做到
function willBroken(s, meta, heirs, g) {
  if (g.kind === 'keep' && s.v[g.key] < g.target) return true;
  return s.turn >= g.years;
}
// 遗命的目标线：守人数取接任时的七成、守名声取六成，都往下取整到五、至少比接任时少三（五）留余量；人数至少五，名声至少十。
// 库里那条比接任时正好多攒 WILL_L_ADD
export const WILL_KEEP = { p: 0.7, m: 0.5 }; // 名声另有 WILL_M_GAP 封顶（2026-12-19）。人数试过0.85：常人做到率到五成多，但全知没守住翻倍、散门翻倍，退回
export const WILL_L_ADD = 30; // 原 40：钱收紧以后二十年多攒四百只有三成多做到
export const WILL_M_GAP = 7; // 4 时常人做到三成多，7 到四成 // 守名声的线不高过开局名声底子（fameHome）减这么多：名声每年往底子淡，线划在底子以上守不住
const fameHomeOf = (v, realmN = 0) => fameHome({ v, realm: realmN });
function willTarget(k, r, v0, fh = Infinity) {
  if (k === 'p') return Math.max(5, Math.min(v0 - 3, Math.floor(v0 * r / 5) * 5));
  if (k === 'm') return Math.max(10, Math.min(v0 - 5, fh - WILL_M_GAP, Math.floor(v0 * r / 5) * 5));
  return v0 + r; // 原来往上取整到一百，写着“多攒三百”实际要多攒三百多（盲玩 2026-12-20）
}
// 新掌门开局：带比例（rel）的遗命按真实开局家底定目标，重写名字和小字。旧存档里没有 rel 的照旧
export function willAtStart(w, v, realmN = 0) {
  if (!w || w.rel == null || !(w.key in v)) return w;
  const v0 = v[w.key], target = willTarget(w.key, w.rel, v0, fameHomeOf(v, realmN));
  const { rel, ...rest } = w;
  if (w.key === 'p') return { ...rest, target, v0, name: `门里人数别掉到${cnNum(target)}以下`, desc: `十五年里守住。接任时${cnNum(v0)}人` };
  if (w.key === 'm') return { ...rest, target, v0, name: `名声别跌到${cnNum(target)}以下`, desc: `十五年里守住。接任时${cnNum(v0)}` };
  return { ...rest, target, v0, name: `库里攒到${target * 10}灵石`, desc: `二十年内。接任时${v0 * 10}` };
}
// 遗命：临终挑一句，变成下一代的目标。按局面生成三句
export function willOptions(s, meta, cands = []) {
  const out = [];
  const sect = meta.sect || { l: s.v.l, p: s.v.p, m: s.v.m };
  // 只算还等得回来的：有对得上的回头帖、还没出过、没过期（指名回头帖一脉只出一回以后，好些账再也回不来，2026-12-17）
  const owed = (meta.book || []).filter((e) => e.kind !== '怨' && canBack(s, meta, e));
  if (owed.length) { const n = Math.min(2, owed.length); out.push({ id: 'w_book', kind: 'book', key: 'book', target: n, years: 20, name: `还清${n === 2 ? '两' : '一'}笔山下的人情`, desc: `账上还挂着${owed.length === 2 ? '两' : cnP(owed.length)}笔恩和诺。二十年内等人回来，了结${n === 2 ? '两' : '一'}笔` }); }
  if (s.flags.loan) out.push({ id: 'w_loan', kind: 'flag', key: 'loan', target: 0, years: 15, name: '还清当铺刘掌柜的债', desc: '十五年内还清' });
  // 守人数、守名声、攒灵石：交接时只记比例（rel），新掌门开局（newReign）按真实家底算目标、重写字（2026-12-18 盲玩：按钮上“眼下约N”是旧数，
  // 开局要扣接班人特质、交接走人，又加回“什么也不留”追回的人）。目标算法见 willTarget
  if (sect.p >= 10) out.push({ id: 'w_p', kind: 'keep', key: 'p', target: willTarget('p', WILL_KEEP.p, sect.p), rel: WILL_KEEP.p, years: 15, name: `门里人数别掉到${cnNum(WILL_KEEP.p * 10)}成以下`, desc: '十五年里守住。按接任时的家底算' });
  if (sect.m >= 20) out.push({ id: 'w_m', kind: 'keep', key: 'm', target: willTarget('m', WILL_KEEP.m, sect.m), rel: WILL_KEEP.m, years: 15, name: `名声别跌到${cnNum(WILL_KEEP.m * 10)}成以下`, desc: '十五年里守住。按接任时的家底算' });
  // 带出筑基弟子：只在门里还有年轻的炼气弟子时才给（2026-12-18）。原来每代都给，第三代以后名册上常常一个人都没有，
  // 炼气寿数六十，老弟子也等不到四十年——模拟里九成做不到。至少两个（一个可能接了位），年限不超过他们还能活的年数。
  const young = (cands || []).filter((c) => !c.outer && !String(c.id).startsWith('o') && c.realm === 0 && c.age <= PUPIL_AGE).sort((a, b) => a.age - b.age);
  if (young.length >= 2 && !(cands || []).some((c) => !c.outer && c.realm >= 1)) {
    const yrs = Math.min(40, Math.floor((REALMS[0].life - 2 - young[0].age) / 5) * 5);
    const names = young.slice(0, 3).map((c) => c.name).join('、');
    out.push({ id: 'w_pupil', kind: 'reach', key: 'pupil', target: 1, years: yrs, name: '带出一个筑基的弟子', desc: `${cnP(yrs)}年内。眼下${names}还在炼气。炼气寿数六十，要趁早讲道` });
  }
  out.push({ id: 'w_l', kind: 'reach', key: 'l', target: willTarget('l', WILL_L_ADD, sect.l), rel: WILL_L_ADD, years: 20, name: `库里多攒${cnNum(WILL_L_ADD * 10)}灵石`, desc: '二十年内。按接任时的家底算' });
  // 得失按交接时的家底算好写死（2026-12-18）：难的给得多、罚得重
  const go = (r, min) => -Math.max(min, Math.round(sect.p * r));
  const GL = {
    w_p: [{ d: 3, m: 2 }, { p: go(0.08, 2), d: -2 }],
    w_m: [{ d: 3, m: 2 }, { m: -5, d: -2 }],
    w_l: [{ d: 5, m: 4 }, { p: go(0.1, 3), d: -3 }],
    w_pupil: [{ d: 5, m: 6 }, { p: go(0.06, 2), d: -2 }], // 要年年讲道，罚和守人数那条一样
    w_book: [{ m: 6, d: 3 }, { m: -5, d: -2 }],
    w_loan: [{ d: 4, m: 4 }, { p: go(0.06, 2), m: -4 }],
  };
  return out.slice(0, 3).map((w) => ({ ...w, will: true, gain: GL[w.id][0], lose: GL[w.id][1] }));
}
// 遗命的得失，写成一句（交接页按钮、案头小字共用）
const WILL_NM = { d: '道心', m: '名声', l: '灵石', x: '修为' };
const sgn = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
export function willText(w) {
  if (!w?.gain) return '';
  const gain = Object.entries(w.gain).map(([k, v]) => WILL_NM[k] + sgn(v)).join('、');
  const lose = Object.entries(w.lose).map(([k, v]) => (k === 'p' ? `${cnP(-v)}个老弟子下山` : WILL_NM[k] + sgn(v))).join('、');
  return `做到：${gain}｜没守住：${lose}`;
}
export function setGoals(s, goals) {
  s.goals = goals.map((g) => ({ ...g, done: false }));
  s.phase = 'year';
}

// ---------- 传位 ----------
// 遗命：名册上活着、在门里、没心寒到 -3 的弟子全列出；再加一个外门弟子。内门不到两人，外门补到三人。
// 没进名单的写原因。返回的数组带 out（落选和原因）。
export function candidates(s, meta, heirs, outer, rng = Math.random) {
  if (isSan(s.over)) return Object.assign([], { out: [] });
  const ros = roster(s, meta, heirs);
  const she = (id) => (heirs[id]?.she ? '她' : '他');
  const list = ros.filter((d) => d.tie > -3).map((d) => {
    const h = heirs[d.id];
    const drop = s.tieDrop?.[d.id];
    const why = drop && s.turn - drop.t <= 5 ? `这些年你没怎么带${she(d.id)}，生分了些` : '';
    return { id: d.id, dao: h.dao, name: d.name, title: d.title, desc: d.desc, age: d.age, realm: d.realm, x: d.x, fx: { ...h.fx, d: (h.fx.d || 0) + clamp(d.tie * 3, -9, 9) }, aff: d.tie, why: whyHeir(d), drop: why };
  });
  // 当了多年执事、门里都听他的弟子，自然是接班人选
  const st = s.steward;
  for (const d of list) if (st && st.id === d.id && (st.pow || 0) >= 40) {
    d.stew = true;
    d.desc = `当了多年执事，门里都听${d.name}的。` + d.desc;
    d.why = `当了多年执事，门里都听${d.name}的`;
    d.fx = { ...d.fx, p: (d.fx.p || 0) + 4, l: (d.fx.l || 0) + 6 };
  }
  list.sort((a, b) => (b.stew ? 1 : 0) - (a.stew ? 1 : 0) || b.aff - a.aff || b.realm - a.realm || b.x - a.x);
  // 没进名单的：已故、下山、心寒、被逐
  const out = [];
  for (const [id, h] of Object.entries(heirs)) {
    if (id === s.heir.id || (meta.served || []).includes(id)) continue;
    if (h.need && !s.flags[h.need] && !meta.dis?.[id]) continue;
    const d = meta.dis?.[id];
    if (!d) { if (h.not && h.not.some((f) => s.flags[f])) out.push({ id, name: h.name, why: '已经成了亲，不再接门里的事' }); continue; }
    if (d.dead) out.push({ id, name: h.name, why: '已故' });
    else if (d.expelled) out.push({ id, name: h.name, why: '被逐出了门墙' });
    else if (d.gone) out.push({ id, name: h.name, why: (s.aff[id] || 0) <= -3 ? '心寒了，下山去了' : '下山了' });
    else if (h.not && h.not.some((f) => s.flags[f])) out.push({ id, name: h.name, why: '已经成了亲，不再接门里的事' });
    else if ((s.aff[id] || 0) <= -3) out.push({ id, name: h.name, why: '心寒了，不肯接' });
    else if (h.need && !s.flags[h.need]) out.push({ id, name: h.name, why: '已经不在门里了' });
  }
  // 外门弟子：至少一个；内门不到两人，补到三人。简介不和上一代外门候选重复
  const r = (n) => Math.floor(rng() * n);
  const usedDesc = new Set(meta.outerUsed || []);
  let traits = outer.traits.filter((t) => !usedDesc.has(t.desc));
  if (!traits.length) traits = outer.traits.slice();
  const names = new Set(list.map((c) => c.name));
  // 名字别跟本代、前几代掌门撞（盲玩：刚走的叶知微，候选里来个苏知微）；同一份名单里姓也别重
  const given = (n) => String(n || '').slice(1);
  const takenGiven = new Set([s.heir?.name, ...(meta.history || []).map((h) => h.name), ...list.map((c) => c.name)].map(given).filter(Boolean));
  const takenSur = new Set();
  const inner = list.length;
  const nOuter = inner >= 2 ? 1 : 3 - inner;
  const picked = new Set();
  for (let k = 0; k < nOuter; k++) {
    // 同一份名单里两人不用同一句简介（盲玩：顾守拙、顾青梧都是“剑痴”）
    if (!traits.length) traits = outer.traits.filter((x) => !picked.has(x.desc));
    const t = traits.splice(r(traits.length), 1)[0];
    picked.add(t.desc);
    let name = '';
    for (let tries = 0; tries < 40 && (!name || names.has(name) || takenGiven.has(given(name)) || takenSur.has(name[0])); tries++) name = outer.surnames[r(outer.surnames.length)] + outer.given[r(outer.given.length)];
    takenGiven.add(given(name)); takenSur.add(name[0]);
    names.add(name);
    list.push({ id: 'o' + (meta.gens + 1) + (k ? '_' + k : ''), name, title: '外门弟子', desc: t.desc, age: 22 + r(16), realm: 0, x: t.x || 20, fx: t.fx, aff: 0, why: k === 0 && !inner ? OUTER_WHY[0] : t.x ? OUTER_WHY[3] : OUTER_WHY[1 + (k % 2)], outer: true });
  }
  return Object.assign(list, { out });
}
const OUTER_WHY = ['内门没人了，外门里挑出来的', '外门里人缘最好的一个，长老们推上来的', '管过几年外门的杂事，大家都认得', '外门里修为最扎实的一个'];
// 为什么是他：一句话
function whyHeir(d) {
  if (d.tie >= 3) return '最信你，你也最信得过';
  if (d.realm >= 1) return `已经${REALMS[d.realm].name}，修为门里最高的几个之一`;
  if (d.tie >= 2) return '跟你亲近，弟子们也服';
  if (d.x >= 60) return '修为扎实，只差一步筑基';
  if (d.tie < 0) return '跟你有心结，可门里还有人服';
  return '名册上的内门弟子';
}

// 换代要讲的话：开着的故事线（CARRY 里的记号），剧情组可以在 cards.js 里写 CARRY_SAY 覆盖
export const CARRY_SAY0 = {
  loan: '当铺刘掌柜的借据还压在他柜子里，二百灵石，前任的手印',
  refused_ty: '天衍宗使者磕缺口的那只茶盏还在，天衍宗也还记着那句“不必了”',
  vassal: '天衍宗的收贡册子最后一页，盖着前任的印，每年三成',
  ty_war: '和天衍宗打过一仗，后山埋着那年死的人，仇没了',
  ty_won: '天衍宗在青崖山下吃过亏，面上客气，帖子从不写错字',
  fox: '牌坊上那只狐狸每月还来讨一坛酒',
  zu_alive: '老祖在后山洞府里还有一口气，续命草吊着',
  search_zu: '寻老祖的弟子还在外头，信一年来一封',
  lied_xueyi: '血衣客那年，青崖对正道盟说了谎，巡察使的名册上记着',
  gave_xueyi: '血衣客是青崖交出去的，他的人还在找青崖算账',
  kept_genius: '天衍宗出二百灵石要买的那个孩子，青崖没卖',
  deeds: '老掌门床板底下那匣地契，还没人开过',
  heng_wed: '阿蘅嫁到了镇上，教书先生家，逢年还捎东西上山',
  shen_gone: '沈砚去守了后山，下山的路他不走',
};
// 讲某个弟子的那句，新掌门就是他本人时不显示
const CARRY_WHO = { heng_wed: 'heng', shen_gone: 'shen' };
// 交接过场：新掌门跪接掌门令，按前任怎么走的（W8 写）。{heir}{prev}{prevEnd}
export const HANDOVER = {
  old: '{prev}的灵位摆上去那天，香灰落了一桌。钱伯把掌门令放在{heir}手里，说令牌是热的，{prev}攥了一夜。{heir}跪着接了，起身时膝盖上沾着香灰，没拍。',
  jie: '青崖顶上的焦土还冒着烟。掌门令是从焦土里扒出来的，绳子烧断了，{heir}拿自己的发带重新系上。跪接的时候，山顶的风把灰吹进了每个人的眼睛。',
  mo: '禁地的门已经封了。掌门令是在门口找到的，{prev}走进去之前，把它端端正正放在台阶上。{heir}跪下去捡，看见台阶上还有{prev}的一个手印。',
  up: '{prev}飞升那天照下来的光，把青石板晒得发烫。掌门令留在蒲团上，摸上去是温的。{heir}跪接的时候，满山的人都抬头看天，只有钱伯看着{heir}。',
  'r-100': '长老会的桌上供着掌门令，五位长老一字排开。{heir}跪着接了，起身前先回头看了一眼后山，{prev}在那儿下棋。',
  san: '山门外只剩几个没走的人。掌门令是在空了的祖师堂里找到的，压着一张字条，只写了“对不住”。{heir}把字条折好，揣进怀里，跪下去接了令。',
};
export const HANDOVER_ELSE = '{prev}{prevEnd}。掌门令交到{heir}手里的时候，祖师堂里没人说话。{heir}跪着接了，令牌比想的重。';
// 寿元尽在闭关里（meta.history 记了 stone）：令是从石室里取出来的
export const HANDOVER_STONE = '石室的门是钱伯叫人撬开的。掌门令端端正正搁在蒲团边上，{prev}还坐着，背挺得很直。{heir}跪着接了，退出来的时候，把门口那双鞋摆正了。';
// 传位那天前任已经亲手把令给了（main.js 的 handScene 演过）：这里只写接任，不再交第二回（2026-12-22）
export const HANDOVER_TOOK = {
  old: '{prev}的灵位摆上去那天，香灰落了一桌。{heir}把掌门令供在案上，跪下磕了头，才又双手捧起来。钱伯在边上看着，说：“这就算接过了。”{heir}起身时膝盖上沾着香灰，没拍。',
  stone: '石室的门是钱伯叫人撬开的。{prev}还坐着，背挺得很直，灯早干了。{heir}捧着掌门令，在蒲团前头跪了一会儿，退出来的时候，把门口那双鞋摆正了。',
  jie: '青崖顶上的焦土还冒着烟，{prev}没有下来。{heir}捧着掌门令跪在焦土边上，山顶的风把灰吹进了每个人的眼睛，没有人抬手去擦。',
  mo: '禁地的门已经封了。{heir}把掌门令放在门口的台阶上，跪下磕了头，才又捧起来。起身的时候，看见台阶上还有{prev}的一个手印。',
  up: '{prev}飞升那天照下来的光，把青石板晒得发烫。{heir}捧着掌门令，跪在空了的蒲团前头，满山的人都抬头看天，只有钱伯看着{heir}。',
  'r-100': '五位长老一字排开，叫{heir}把掌门令供到桌上，挨个看过。{heir}跪下磕了头，起身前先回头看了一眼后山，{prev}在那儿下棋。',
  else: '{prev}{prevEnd}。{heir}捧着掌门令走进祖师堂，里头没人说话。跪下磕了头，再站起来，令牌比方才沉。',
};
export function handoverScene(meta, heirName, heirId = null, took = false) {
  const stone = !!(meta.history || []).at(-1)?.stone;
  const t = (took ? HANDOVER_TOOK[stone ? 'stone' : meta.lastEnd] || HANDOVER_TOOK.else : stone ? HANDOVER_STONE : HANDOVER[meta.lastEnd] || HANDOVER_ELSE).replaceAll('钱伯', stewardAt(meta, heirId, heirName));
  return t.replaceAll('{heir}', heirName).replaceAll('{prevEnd}', PREV_END[meta.lastEnd] || '走了').replaceAll('{prev}', prevName(meta));
}
// 交接清单：人情账、还开着的故事线、执事、家底
// 人情账的排法（2026-12-18 盲玩：清单只列了三笔怨，遗命说的恩和诺一笔没列）：等得回来的恩和诺在最前（按约莫哪年来排），
// 再是等不回来的恩和诺，怨放最后（等得回来的在前）。最多列 HANDOVER_BOOK 笔，恩和诺等得回来的全列上
export const HANDOVER_BOOK = 5;
export function handoverInfo(meta, say = {}, heirId = null) {
  const S = { ...CARRY_SAY0, ...say };
  const now = meta.clock || 0;
  const win = new Map((meta.book || []).map((e) => [e, backWindow(meta, e, now)]));
  const grp = (e) => (e.kind === '怨' ? (win.get(e) ? 2 : 3) : win.get(e) ? 0 : 1);
  const all = (meta.book || []).slice().sort((a, b) => grp(a) - grp(b) || (win.get(a)?.lo ?? a.y) - (win.get(b)?.lo ?? b.y) || a.y - b.y);
  const P = meta.pending || {};
  const will = P.will === 'w_book' ? 'on' : (P.wills || []).some((w) => w.id === 'w_book') ? 'can' : null;
  const n = Math.max(Math.min(HANDOVER_BOOK, all.length), all.filter((e) => grp(e) === 0).length);
  const book = all.slice(0, n).map((e) => ({ who: e.who, kind: e.kind, years: now - e.y, label: e.label, ...bookNext(meta, e, now, will) }));
  const lines = Object.keys(meta.flags || {}).filter((f) => S[f] && CARRY_WHO[f] !== heirId).map((f) => S[f]);
  return { book, more: Math.max(0, all.length - n), lines, steward: stewardAt(meta, heirId), sect: meta.sect || null };
}
// 交接时管账的人：执事是弟子（又不是新掌门本人）就是他；否则是账房——钱伯，钱伯过世后是钱禄，告老、回乡后是周账房
// （同 main.js 的 T() 换名：c_qian_dead → 钱禄，c_qian_retired / c_qian_home → 周账房）
export function stewardAt(meta, heirId = null, heirName = null) {
  const st = meta.steward || {};
  const f = meta.flags || {};
  if (st.id && !['qian', 'zhou'].includes(st.id) && st.name && st.id !== heirId && st.name !== heirName && !meta.dis?.[st.id]?.gone) return st.name;
  return f.c_qian_dead ? '钱禄' : f.c_qian_retired || f.c_qian_home || meta.qianGone || st.id === 'zhou' ? '周账房' : '钱伯';
}
// 交接清单上每笔账下一代会怎样冒出来（2026-12-18）：照 canBack 同一套窗口算，年份按下一代的第几年说
const BACK_HOW = { 恩: '会上山来还这份情', 怨: '会找上门来', 诺: '会来讨这句话' };
// will：选了“还清人情”的遗命（on）、遗命里有这一条没选（can）、没有（null）。遗命只算回来了结的恩和诺
function bookNext(meta, e, now, will = null) {
  const n = now - e.y;
  const win = backWindow(meta, e, now);
  // 诺拖满 NUO_DUE 年先成怨；恩、怨满 BOOK_LIFE 年自己了结
  const nuo = e.kind === '诺' ? `再拖${cnP(Math.max(1, NUO_DUE - n))}年没兑现，就成了怨` : '';
  const end = `再过${cnP(Math.max(1, BOOK_LIFE - n))}年这一笔就了了`;
  if (!win) {
    const next = e.kind === '怨' ? `${e.who}多半不会再找上门；${end}` : `${e.who}多半不会再来了；${nuo || end}`;
    return { next, will: false };
  }
  const a = Math.max(1, win.lo - now + 1), b = win.hi - now + 1;
  const when = a <= 1 ? '随时可能' : b - a >= 15 ? `约第${cnNum(a)}年起` : `约第${cnNum(a)}到第${cnNum(b)}年`;
  let next = `${e.who}${BACK_HOW[e.kind]}（${when}）`;
  if (nuo) next += `；${nuo}`;
  const ok = e.kind !== '怨';
  if (ok && will === 'on') next += ' · 遗命算这一笔';
  else if (ok && will === 'can') next += ' · 选“还清人情”的遗命，算这一笔';
  return { next, will: ok };
}
// 交接：选定继承人和遗命。落选的内门候选和新掌门从“有心结”起步
export function handover(meta, i, willId = null) {
  const P = meta.pending;
  if (!P) return null;
  const c = P.cands[i];
  if (!c) return null;
  const aff = {};
  for (const x of P.cands) if (x !== c && !x.outer && !String(x.id).startsWith('o')) aff[x.id] = -1;
  const will = (P.wills || []).find((w) => w.id === willId) || null;
  const passed = P.cands.filter((x) => x !== c && !x.outer && !String(x.id).startsWith('o')).map((x) => x.id);
  meta.next = { aff, will, passed, clean: !!P.clean };
  meta.pending = null;
  const z = (meta.zhuan || [])[meta.zhuan.length - 1];
  if (z && z.g === meta.gens && !z.heir) z.heir = c.name;
  return c;
}

// 临终留给下一代的东西（每代留一样，攒着传下去）
export const relicChoices = (meta) => Object.keys(RELICS).filter((k) => !(meta.relics || []).includes(k));
export function leaveRelic(meta, id) {
  if (RELICS[id] && !(meta.relics ||= []).includes(id)) {
    meta.relics.push(id);
    const h = meta.history[meta.history.length - 1];
    if (h) h.left = id;
  }
}
// 什么也不留：把遗物散给要走的老弟子，这次换代走的人追回三成（最多六人）；下一代道心+5
export const noneBack = (meta) => (meta.fallen ? 0 : Math.min(NONE_BACK_MAX, Math.ceil((meta.lost || 0) * NONE_BACK)));
export function leaveNothing(meta) {
  const h = meta.history[meta.history.length - 1];
  if (!meta.pending || meta.pending.clean || (h && h.left)) return 0;
  const n = noneBack(meta);
  if (meta.sect) meta.sect.p += n;
  meta.lost = Math.max(0, (meta.lost || 0) - n);
  meta.pending.clean = true;
  meta.pending.back = n;
  if (h) h.left = 'none';
  return n;
}

// 一代结束：记入族谱，把该传的东西传下去。门散了，这一脉就断了。
export function close(s, meta, cands, rand = Math.random) {
  fixMeta(meta);
  const prev0 = prevName(meta), prevEnd0 = meta.lastEnd ? PREV_END[meta.lastEnd] || '走了' : '坐化了';
  const goals = (s.goals || []).filter((g) => g.done).map((g) => g.name);
  const life = (s.bio || []).slice().sort((a, b) => b.w - a.w).slice(0, 6).sort((a, b) => a.t - b.t || a.age - b.age);
  meta.history.push({ gen: s.gen, name: s.heir.name, years: s.turn, end: s.over, realm: s.realm, age: s.age, goals, dao: topDao(s), life, ...(s.over === 'old' && s.inStone ? { stone: 1 } : {}) });
  meta.gens = meta.history.length;
  // 当过掌门的亲传弟子，往后不再进名册（新弟子 id 不在 NPC 表里时也算：除了开山的 you 和外门 o…）
  if (NPC_IDS.includes(s.heir.id) || (s.heir.id !== 'you' && !String(s.heir.id).startsWith('o'))) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  meta.lastEnd = s.over;
  // 换代是青崖最虚的时候：老掌门怎么走的，决定多少人留下；人太少就撑不起门户
  const keep = KEEP[s.over] ?? 0.7;
  let p2 = Math.max(0, Math.round(s.v.p * keep));
  // 分家：有长老不服，带着自己的人另立门户。门里有和你亲近、压得住的弟子，有执事接班，有门规，就少些
  meta.splitN = 0;
  if (isSan(s.over)) p2 = 0; // 灵石、名声、道心见底散的：人也都走了
  if (!isSan(s.over) && s.over !== 'up' && p2 > 0) {
    const inner = (cands || []).filter((c) => !c.outer && !String(c.id).startsWith('o'));
    const best = inner.length ? Math.max(...inner.map((c) => c.aff ?? 0)) : -9;
    const odds = splitOdds(s, best, inner.some((c) => c.stew));
    meta.splitOdds = odds;
    if (rand() < odds) { const n = Math.round(p2 * (SPLIT_CUT[0] + rand() * (SPLIT_CUT[1] - SPLIT_CUT[0]))); p2 = Math.max(0, p2 - n); meta.splitN = n; }
  }
  meta.sect = { l: Math.round(s.v.l * SECT_L), p: Math.max(1, p2), m: s.v.m, pills: Math.min(PILL_PASS, s.pills || 0), realm: s.realm };
  meta.lost = Math.max(0, s.v.p - p2); // 含分家走的（meta.splitN）
  meta.fallen = isSan(s.over) || p2 < FALL_BELOW; // 分家只带走人，不再直接散门（作者 2026-12-17）
  meta.clock = (meta.clock || 0) + s.turn;
  meta.seeds = { ...(s.seeds || {}) };
  meta.relics = [...(s.relics || [])];
  meta.steward = { ...s.steward };
  meta.history[meta.history.length - 1].relics = [...meta.relics];
  // 去重复、缘起：这一脉带着
  meta.lastAt = { ...(s.lastAt || {}) };
  meta.reN = { ...(s.reN || {}) };
  meta.why = Object.fromEntries(Object.entries(s.why || {}).filter(([f]) => meta.flags[f]));
  meta.outerUsed = [...new Set([...(meta.outerUsed || []), ...(cands || []).filter((c) => c.outer).map((c) => c.desc)])].slice(-9); // 记最近九句：简介扩到十六句，三代内不重复
  const wills = meta.fallen ? [] : willOptions(s, meta, cands);
  // 门散了：还在门里的主角，各写一段那天做了什么（这一代的人在前，最多三个）
  const sanWho = meta.fallen ? Object.keys(ARCS).filter((id) => meta.dis?.[id] && !meta.dis[id].dead && !meta.dis[id].gone && !awayNow(s, id) && !(meta.served || []).includes(id) && sanText(id)).sort((a, b) => (arcInfo(s, meta, b)?.own ? 1 : 0) - (arcInfo(s, meta, a)?.own ? 1 : 0)).slice(0, 3) : [];
  meta.pending = { end: s.over, cands, out: cands?.out || [], wills, step: 0, pick: null, will: null, ...(sanWho.length ? { sanWho } : {}) };
  // 列传：这一代拼成一篇，传位时再填上传给了谁
  meta.zhuan.push(buildZhuan(s, meta, prev0, prevEnd0));
  if (meta.zhuan.length > 60) meta.zhuan.splice(0, meta.zhuan.length - 60);
}
