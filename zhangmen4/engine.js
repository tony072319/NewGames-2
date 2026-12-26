// 《掌门》快版规则。从原版 zhangmen/engine.js 改来：家底、弟子、批帖子都照旧，只改快慢和起伏。
// 不碰浏览器，随机数可注入，方便自动模拟。
//
// 一年三季半：
//   春：开年议事，几样里挑一样办（修屋子、收徒、开小灶、走镖、淘宝贝……，见 yishi.js）；
//   夏、秋：案头一件事，有时两件，件件掌门亲手批；也可以闭门谢客，一件不见，练一季功；
//   冬：不批事。逢第三年去州城论剑会排座次（seat.js），赢了挑一样宝贝（bao.js）；然后一页“这一年”。
// 修为满了，开春可以闭关：夏秋两季不管事，入冬前出来渡劫，当年见分晓。
// 四样家底哪一样到了零，年底补不回来，门派就散；末席上接连输两回，除名。
import { CHORES, FOLK_M, FOLK_F } from '../zhangmen/chores.js';
import { NAMED_OK } from '../zhangmen/chores-arc.js';
import { ZHUAN } from '../zhangmen/story/zhuan.js';
import { XIANBI } from '../zhangmen/story/xianbi.js';
import { HANDOVER_K, PREV_END_K, ZHUAN_END_K, PASS_TX, NEXT_FOLK } from './words.js';
import { HEIRS_G2 } from '../zhangmen/dis/g2.js';
import { HEIRS_G3 } from '../zhangmen/dis/g3.js';
import { HEIRS_G4 } from '../zhangmen/dis/g4.js';
import { ARCS, deskNo, earlyYear, arcInfo, arcOf, arcState, arcTag, dieText, sanText, dressQuest, fixHeart, goneText, heartAfter, heartReign, hiddenSet, isHeart, legacyNow, nextArc, nextQuest, questCut, questDue, questOdds, questOf, questSkip, questSnap, questWants, arcStage, waitsBye, worldBlocked } from './heart.js';
import { BAO, baoAny, baoMul, baoSum, rollBao } from './bao.js';
import { WORKS } from './works.js';
import { RICH_FROM, RICH_GAP, RICH_GAP2, RICH_HOT } from './rich.js';
import { bestLine, fight, fixSeat, guestView, KIND_OF_BLD, mySeat, powLine, SEATS, seatDue, seatLeft, setup as seatSetup, shareOf } from './seat.js';
import { KINDS, SECTS } from './sects.js';
import { NIAN } from './nian.js';
import { JING, rollJing, yishiCard, yishiMore, yiSaid } from './yishi.js';
export { ARCS, PILLARS, PREP_PT, QUESTS, pillarNow, arcInfo, gladOf, arcOf, arcTag, isHeart, legacyNow, passText, questCut, questFull, questName, questOdds, questOf, questView, sanText, takeText } from './heart.js';

export const METERS = [
  { key: 'l', name: '灵石' },
  { key: 'p', name: '弟子' },
  { key: 'm', name: '名声' },
  { key: 'd', name: '道心' },
];
export const REALMS = [
  { name: '炼气', life: 60, rate: 1.6 },
  { name: '筑基', life: 64, rate: 1.2 },
  { name: '金丹', life: 67, rate: 0.72 },
  { name: '元婴', life: 71, rate: 0.42 },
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
export const RISKY_MAX = 0.8; // 标“险”的，把握最多八成（2026-12-24：后期标着险的有三成多顶到九成五，等于不险）
export const ODDS_DOWN = 0.2;
export const ODDS_FLOOR = 0.5;
export const GAIN_FREE = 4; // 收益点（灵石/2 + 弟子×2 + 名声 + 道心 + 修为/2，只算加的）超过这个
export const GAIN_ODDS = 0.015; // 每多一点，把握少这么多
export const GAIN_ODDS_MAX = 0.2;
export const RISKY_BELOW = 0.8;
export const FAIL_SCALE = 0.8;
// 门派开销：弟子要吃饭（每 UPKEEP 个弟子一年一份灵石），山下香火看名声。灵石一份显示成十块。
export const UPKEEP = 15;
// 破境那天看见的：一代一套，轮着来（盲玩：第二代结丹那页跟第一代一字不差）
export const RISE_NOTE = ['', [
  '石门推开，廊下站满了人。钱伯手里的灯笼是白天点的，他自己也没发觉。',
  '石门推开，冷风先进来。门槛外头搁着一碗面，早坨了，碗底压着张条子：掌门趁热。',
  '石门推开，日头正照在门槛上。几个小的先哭了，哭完又争着说自己没哭。',
], [
  '雷停以后，后山的松针落了一地。傍晚有人抬着一坛酒上山，问哪一位是青崖的宗师。',
  '雷停以后，山下的狗叫了半夜。第二天一早，镇上的铁匠把幌子摘下来，添了四个字：青崖山下。',
  '雷停以后，你袖子上的火星子还没灭。小弟子端着一盆水站在廊下，不知道该先救火，还是先磕头。',
], [
  '一州的元婴，一只手数得过来。来拜山的人，磕完头才敢开口。',
  '消息走得比人快。你还没走到前山，各家的贺礼已经堆到了门房窗台底下，彭老头正一样一样往本子上记。',
  '你从石室走回前山，一路没有人说话。钱伯拿袖子擦了擦眼睛，说山上风大。',
]];
export const RISE_DIS = 9; // 破境以后给内门弟子讲关窍，各长这么多修为（再乘资质、看境界，同议事的 do.all）
// 好心的后账：亲手批了仁厚的批语、却一样都没付（只加不扣），记一笔；过几年有人找上门
export const KIND_DELAY = [3, 6]; // 几年后到期
export const KIND_BASE = 2; // 每笔先扣这么多（二十灵石）
export const KIND_PCT = 0.05; // 再扣库存的百分之五（原百分之三：越有钱，白拿的好心后账越重）
const freeKind = (o) => o?.dao === 'ren' && !Object.values(o.fx || {}).some((v) => v < 0);
function owe() {} // 快版没有“好心的后账”：批语上写着多少就是多少
export const oweDue = (s, turn = s.turn) => (s.owe || []).filter((t) => t <= turn).length;
export const oweCost = (s, n) => (n ? n * KIND_BASE + Math.ceil(Math.max(0, s.v.l) * KIND_PCT * n) : 0);
export const HOARD = 99999; // 快版不收“家大业大”的钱
// 换代时留下的弟子：寿终正寝最稳（原0.88，2026-12-17 改0.8），入魔、众叛、逼宫最伤；剩不到 FALL_BELOW 人，门就散了
export const KEEP = { up: 1, pass: 1, old: 0.9, jie: 0.85, mo: 0.75, 'r-0': 0.6, 'r-100': 0.75, 'm-0': 0.75, 'l-0': 0.5 };
// 接手的人总有条活路（作者 2026-12-24：灵石全花光了再传代，这一代肯定没有办法）：一份十灵石。
// 库里不够的，老弟子凑；人不够的，早年下山的回来几个；名声太差的，山下人肯再看两年。断炊那年另有一件东西押给了当铺（meta.pawn）
export const HEIR_L = 15;
export const HEIR_P = 10;
export const HEIR_M = 20;
export const PAWN_L = { bao: 20, shop: 20, old: 15 }; // 押出去的：宝贝、铺子各二百，祖师堂的旧物一百五
export const PAWN_BACK = 1.5; // 赎回来的价钱
export const PAWN_OLD = [ // 名字、赎回来那天
  ['祖师堂的铜香炉', '铜香炉抬上山那天，弟子们站在路两边看。炉底还留着半炉旧灰，当铺掌柜说没敢倒。'],
  ['山门上那对铜环', '铜环装回门上，守门的弟子伸手叩了两下。声音跟从前一样，半山腰都听得见。'],
  ['祖师堂的旧供桌', '供桌抬回祖师堂，四只脚正好落在地砖上那四个旧印子里。'],
  ['开山时的那口大铁锅', '铁锅抬回灶房，伙房当晚就炖了一锅萝卜。锅底那块补丁还在，汤一滴没漏。'],
  ['后山两棵老松', '当铺把字据还了回来，两棵老松到底没有砍。树干上画着一圈红漆，你叫弟子拿刀刮掉了。'],
];
export const FALL_BELOW = 1; // 作者 2026-12-17：弟子走光（0 人）门才散。原 25（更早 20、15）
// 换代分家（作者 2026-12-16：常人三四代散门）。老掌门一走就算，算在散门线之前：
// 机会 = 底数 + 走得不好（入魔、被逐、渡劫死）+ 门里没有和你亲的弟子；有亲近弟子（关系2以上）、门规、库里有钱都能压一压。
// 开山祖师走时门人念旧，机会小些。分走的人占 SPLIT_CUT 之间。
// 2026-12-17：分家不再直接散门，改成带走大半人（SPLIT_BASE 0.2→0.4，SPLIT_CUT 三到五成→五到八成），人剩得少，下一代靠“人心惶惶”一路掉到 0。
export const SPLIT_BASE = 0.2;
export const SPLIT_BAD = 0.2;
export const SPLIT_COLD = 0.15;
export const SPLIT_WARM = 0.1;
export const SPLIT_RULE = 0.15; // 门规
export const SPLIT_RICH = 0.15; // 库里每个弟子摊得到 RICH_PER 份（一份十灵石）以上：钱能留人
export const RICH_PER = 2;
export const SPLIT_FOUNDER = 0.25;
export const SPLIT_CUT = [0.2, 0.4];
const BAD_END = ['mo', 'r-0', 'r-100', 'jie'];
export function splitOdds(s, best, end = s.over) {
  if (end === 'pass' || end === 'l-0') return 0; // 自己传位：人都在，没人分家；断炊：人是饿散的，也没人有心思分家
  const rich = s.v.l >= Math.max(1, s.v.p) * RICH_PER;
  return clamp(SPLIT_BASE - (s.gen === 1 ? SPLIT_FOUNDER : 0) + (BAD_END.includes(end) ? SPLIT_BAD : 0) + (best <= 0 ? SPLIT_COLD : 0) - (best >= 2 ? SPLIT_WARM : 0)
    - ((s.relics || []).includes('mengui') ? SPLIT_RULE : 0) - (rich ? SPLIT_RICH : 0), 0, 0.9);
}
export const REC_BIG = 1 / 6; // 开春拜师：一大群孩子那张（recruit）占几成春天（见 pickChores）
// 2026-12-24 作者：“就不要交给钱伯处理。”案头的事件件由掌门亲手批，原来的代批（执事挑批语、换执事、执事的威望）都拿掉了。
// 四项见底。弟子到 0 当场散，这一脉到此为止。
// 灵石、名声、道心到 0 先报警，到期那个年底还是 0，这一代掌门就到头了，传给下一代（作者 2026-12-24：破产就是传代。
// 原来 2026-12-20 是任何一项到 0 门都散）：断炊、众叛、入魔，弟子各走一批。春夏秋到 0，期限是当年年底；冬天、闭关里到 0，期限是第二年年底。
// san-l、san-m、san-d 只有老存档里还有，照旧算散了。
export const ZERO_KEYS = ['l', 'm', 'd'];
export const SAN_OF = { p: 'san', l: 'l-0', m: 'r-0', d: 'mo' };
export const isSan = (o) => o === 'san' || String(o || '').startsWith('san-');
// 四项低了互相牵连（原有：库空发不出月例 → 走人、名声−2、道心−1；名声低 → 没人拜师、香火少；道心低于30 → 流失×1.5、修炼慢）
export const FAME_LOW = 15; // 名声低于这个：弟子嫌门派丢人，流失再×FAME_LOW_TURN；香火只剩一半
export const FAME_LOW_TURN = 1.3;
export const D_LOW = 20; // 道心低于这个：掌门心神不定，批语把握再−D_LOW_ODDS（渡劫不算）
export const D_LOW_ODDS = 0.05;
export const TURNOVER = 0.05; // 每年学成、年老下山的比例
// 人心惶惶（作者 2026-12-17：0 人才散，但人要走得快）：门里少于 PANIC_BELOW 人，每年再走 PANIC_RATE（至少 1 人），也没人来拜师。
// 没有这一条，人少了月例便宜、库里有钱，门会吊在十几个人上不死不活。
export const TURN_DLOW = 1.5; // 道心低于30，流失×这个
export const TURN_DHIGH = 0.7; // 道心高于70，流失×这个
export const MENGUI_TURN = 0.6; // 门规：流失×这个
export const PANIC_BELOW = 8; // 少于这么多人，人心惶惶
export const PANIC_RATE = 0.2; // 原 0.25：2026-12-19 钱收紧、常人少选仁厚以后人掉得多，四代内散到 70% 以上，松一点
export const PANIC_MIN = 1;
// 观望期（2026-12-18 盲玩：二代接手头一年 14→7，按常识批也掉一半）：新掌门在位头 WATCH_YEARS 年，门里还在看新掌门，
// 人心惶惶那条不算、名声够照样有人来拜师。交接时分家、不服走的人已经扣进开局人数，头一年再按惶惶扣一回，等于一件事罚两遍，
// 新手还没摸清门道就垮了。第二年起照常：观望期里要把人收到 PANIC_BELOW 以上。
export const WATCH_YEARS = 1;
export const watching = (s) => (s.turn || 0) < WATCH_YEARS;
export const panicN = (s) => (!watching(s) && s.v.p > 0 && s.v.p < PANIC_BELOW ? Math.min(s.v.p, Math.max(PANIC_MIN, Math.round(s.v.p * PANIC_RATE))) : 0);
// 每季结账：弟子的月例、名声换来的香火、灵田的收成、屋子的修缮
export const SALARY = 0.045; // 每个弟子每季的月例（份，一份十灵石）
// 库里不够也能批，差的记成欠账：库里写负数，往后的进项先还（2026-12-24 盲玩：库里六十，要花一百五的也能批，少的九十没人要，花光了一点不疼）。
// 欠着过季，月例发不出，有人走；外头最多肯赊三百灵石，再多的那句按不下去
export const DEBT_MAX = 30;
export const DEBT_FLOOR = 99; // 句句都要钱、一句都赊不到的帖子，总得批一句：照写的付，账可以再深
export const SHORT_RATE = 0.08; // 发不出月例那一季走掉的比例
export const shortN = (p) => Math.max(1, Math.round(p * SHORT_RATE));
export const INCENSE = 0.045; // 每点名声每季的香火
export const FIELD_IN = 1.5; // 灵田每层每季收成
export const REPAIR = 0.15; // 每层屋子每季的修缮
export const SHOP_IN = 2; // 山下一间铺子每季的进项
export const VEIN_IN = 1; // 鹰嘴涧半条灵脉每季的进项，整条翻倍（盲玩：半条灵脉归了青崖，每年收支里没多一行）
const veinOf = (s) => { const f = s.flags || {}; return f.lm_shut ? 0 : f.c_lm_whole ? (f.c_lm_pay ? 1.5 : 2) : f.c_lm_thin ? 0.5 : f.lm_split || f.c_lm_half || f.c_lm_part ? 1 : 0; };
export const INCENSE_REALM = 0.4; // 掌门境界每高一层，每季多收的香火
export const bldSum = (meta) => Object.values(meta?.bld || {}).reduce((a, b) => a + b, 0);
export const pillCost = (meta, s = null) => Math.round(PILL_COST * (1 + PILL_REALM * (s?.realm ?? meta?.realmNow ?? 0)) * (1 - 0.15 * bldLv(meta, 'dan')) * baoMul(s, 'pillMul'));
export const PILL_REALM = 0.2; // 境界每高一层，破境丹贵两成（炼气220、筑基264、金丹308、元婴352。2026-12-24 五成→两成：一颗丹只添五六个点的把握，不值五百）
export const PILL_PASS = 1;
export const PILL_TOX = 2; // 丹毒：服一颗破境丹渡劫，道心−2（2026-12-19：渡劫回回带丹等于不用选，给用丹一点代价）
export const PILL_MAX = 2; // 身上最多揣两颗；传给下一代最多一颗
// 名声不经营，淡回到这里：门大、境界高，底子就高
// 前任余荫（2026-12-21 数值）：新掌门接任头几年，山下还认前任的名头——香火里的境界加成、名声的底子按前任境界算，每年淡 LEGACY_FADE 层，
// 淡到新掌门自己的境界为止。前任修得越高（会玩的一脉），新掌门接得越稳；不然元婴传给炼气，香火一下少一截、名声往下掉，二三代头几年断炊、没人拜师。
// 自己传位：在位满十年，案头上随时能传（名册最底下）。弟子一个不散，灵石留得多；哪样见了底，交不出手
export const PASS_FROM = 10;
export const PASS_L = 0.75;
export const canPass = (s) => !!s && !s.over && s.phase === 'desk' && !s.card && !s.last && !s.trial && s.turn >= PASS_FROM && !ZERO_KEYS.some((k) => s.zero?.[k]);
export function passOn(s) {
  if (!canPass(s)) return false;
  s.over = 'pass';
  return true;
}
export const SECT_L = 0.5; // 换代时库里留下的比例（2026-12-21 数值第四轮 0.8→1：家底整份传下去，二三代头几年少断炊）
export const LEGACY_FADE = 0.1;
export const legacyRealm = (s) => Math.max(s.realm || 0, (s.legacyR || 0) - (s.turn || 0) * LEGACY_FADE);
export const fameHome = (s) => Math.round(15 + Math.min(s.v.p, 100) / 5 + legacyRealm(s) * 5 + (SEATS - (s.seatN || SEATS)) * 1.6);
// 道心定修为：心不静，修不动
export const D_MUL = [0.5, 0.7]; // 道心0时×0.5，100时×1.2（原0.7–1.15；更早0.6–1.3）。2026-12-17：道心高的修得快一点，低的慢一点
export const dMul = (s) => D_MUL[0] + D_MUL[1] * clamp(s.v.d, 0, 100) / 100;
// 门派越往上走，办什么都贵、也都赚得多：每往前一席多一成
export const wealthMul = (s) => 1 + 0.08 * (SEATS - (s?.seatN || SEATS));
// 今年的年景（避祸双牌：坏年景碰不到青崖）。年底那页看的是明年：今年的过去了，明年的还没定，照平常年算
export const jingOf = (s) => { const J = (s?.phase !== 'ledger' && JING[s?.jing]) || JING.ping; return J.bad && baoAny(s, 'safe') ? JING.ping : J; };
export const SALARY_CROWD = 220; // 人越多每人的月例越贵（2026-12-24 150→220：一百二十人以上的大门派年年倒贴，见底的二十一局有十七局是这么垮的）
export function seasonFlow(s, meta) {
  const J = jingOf(s);
  return {
    香火: (s.v.m * INCENSE + legacyRealm(s) * INCENSE_REALM) * (s.v.m < FAME_LOW ? 0.5 : 1) * (J.inc ?? 1),
    份例: (shareOf(s.seatN || SEATS) / 4) * (J.share ?? 1) * baoMul(s, 'shareMul'),
    灵田: (FIELD_IN + baoSum(s, 'field')) * bldLv(meta, 'field') * (J.field ?? 1),
    铺子: SHOP_IN * (meta?.shop || 0),
    灵脉: VEIN_IN * veinOf(s),
    宝贝: baoSum(s, 'l'),
    月例: -s.v.p * SALARY * (1 + s.v.p / SALARY_CROWD),
    修缮: -REPAIR * bldSum(meta),
  };
}
// 照眼下的样子一季净进多少灵石（花光以后钱伯怎么说、界面怎么写，都看这个数）
export const seasonNet = (s, meta) => Math.round(Object.values(seasonFlow(s, meta)).reduce((a, b) => a + b, 0) * 10);
function settleSeason(s, meta) {
  const f = seasonFlow(s, meta);
  const net = Object.values(f).reduce((a, b) => a + b, 0) + (s.lAcc || 0);
  const whole = Math.trunc(net);
  s.lAcc = net - whole;
  const short = s.v.l + whole < 0;
  const got = apply(s, { l: whole }).l || 0, L = s.log;
  if (L && (!L.flow || L.got != null)) L.got = (L.got || 0) + got; // 这一年四季真进出了多少份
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
  if (s.v.p > 0) zeroWatch(s, null, meta);
}
export const INCOME = (m) => 3 + Math.floor(m / 25);
export const RECRUIT = 27; // 名声低于这个，来拜师的人少（只用在提示文字里；实际人数见 recruitRate）
// 2026-12-20 数值：原来名声过 27 隔年一人、过 60 每年一人、不到 27 一个不来——名声一掉弟子就先崩。
// 改成逐步变：每年来 (名声−REC_M0)/REC_SPAN 人（最多 REC_MAX），再乘“养得起”：库里够 REC_PAY_YEARS 年月例算 1，
// 少了按比例减（最少 REC_GOLD_MIN），多了最多 REC_GOLD_MAX。库空、人心惶惶照旧没人来。
export const REC_M0 = 0;
export const REC_SPAN = 22;
export const REC_MAX = 3.5;
export const REC_PAY_YEARS = 2;
export const REC_GOLD_MIN = 0.3;
export const REC_GOLD_MAX = 1.25;
export const FAME_HOME = 30; // 名声不经营，一年年淡回这里
export const START = { l: 36, p: 24, m: 30, d: 55 };
const CAP = { l: 999, p: 300, m: 100, d: 100 };
const SEASON = ['春', '夏', '秋'];
export const seasonName = (i) => SEASON[i] || '冬';

// ---------- 日常的事 ----------
export const ACTS = { close: '闭关', teach: '讲道', down: '下山', manage: '理事', pill: '炼丹', trial: '渡劫' };
export const PASSIVE = 2; // 不闭关也有的一点修为
export const TEACH_X = 7; // 太平年照旧讲道，弟子长的修为（再乘资质）
export const PILL_COST = 22; // 二百二十灵石一炉
export const BUSY = 0.35; // 一年里事多（春夏秋三张）的机会；有急事必定事多
export const QUIET = 0.5; // 事少的年份里，干脆一晃而过的机会
export const XMULT = 1.7; // 帖子上的修为（闭关）再乘这个（原 1.45；2026-12-21 数值第四轮：修得快些，常人也有机会摸到飞升）
export const QUIET_CLOSE = 12; // 太平年照旧闭关的修为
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
export const WORLD_GAP = [6, 10]; // 江湖大事，隔几年一回
export const WORLD_FIRST = [4, 6]; // 第一件江湖大事在第几年（这一脉从头算）
export const DAO_NAME = { ren: '仁厚', ying: '强硬', jing: '精明', yin: '避世' };
// 渡劫：三道劫各看一样准备。道心够了心魔那关稳，有丹天雷那关稳，有人护法外魔那关稳。
export const TRIAL_BASE = 0.77; // 稳路每关的底数
export const ASCEND_HARD = 0.28; // 飞升劫每关再难这么多（破境添了彩头以后，由两成五提到两成八）
export const TRIAL_HARD = 0.03; // 境界每高一层，每关难这么多
// 2026-12-21 数值第四轮：渡劫每关把握最多八成（原九成七），三关全过最多约五成——飞升要“玩出来”，备得再齐也有风险
export const TRIAL_CAP = 0.8;
export const PREP_BONUS = 0.08; // 2026-12-21 数值第四轮 0.16→0.08（原 0.12）：有上限 TRIAL_CAP 后，备齐的加成收小，免得全知飞升过高，见 design/balance/rules.md 第八节
export const HEART_OK = 50;
// 渡劫的险路：不花灵石，把握比稳路低这么多；过了添寿、道心更稳（2026-12-25 盲玩：“险，六成只多两点道心，没人会选，等于没得选”，原 0.4、只加道心）
export const RISK_GAP = 0.2; // 比同一张劫卡上稳路写着的把握低这么多
export const RISK_D = 2;
export const RISK_NEXT = 0.1; // 走险过了一关，胆气壮了：后头每关的把握多这么多（盲玩：“头两道稳和险差得太明白，闭眼选稳”）
export const RISK_LIFE = 2; // 2026-12-25 量过（plain 四百局六代）：一直走稳飞升八成，在位十年半；把握过四成五就走险，飞升七成八，在位十二年，还省灵石。添三年走险就比走稳强了，没人再走稳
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
export const HURT_YEARS = [3, 6]; // 渡劫重伤折寿：同一境界第一次、第二次

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const year = (s) => s.turn + 1;
export const realm = (s) => REALMS[s.realm];
export const mult = () => 1;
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

export const FIRST_HEIR = { id: 'you', name: '', title: '', age: 50, realm: 0, x: 45, fx: {} };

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
    arc: {}, arcBase: {}, quest: null, questDone: [], questNext: null, legacy: [],
    bao: [], works: [], seat: null, shop: 0, debts: [], tutor: 0, yiLast: [], jingLast: null };
}

// ---------- 记性：选了哪句、为什么出这张卡 ----------
const CN_D = '零一二三四五六七八九';
export const cnNum = (n) => {
  n = Math.max(0, Math.floor(n));
  if (n < 10) return CN_D[n];
  if (n < 20) return '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 100) return CN_D[Math.floor(n / 10)] + '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 1000) { const r = n % 100; return CN_D[Math.floor(n / 100)] + '百' + (r === 0 ? '' : r < 10 ? '零' + CN_D[r] : r < 20 ? '一' + cnNum(r) : cnNum(r)); }
  if (n < 10000) { const r = n % 1000; return (n < 3000 && n >= 2000 ? '两' : CN_D[Math.floor(n / 1000)]) + '千' + (r === 0 ? '' : r < 100 ? '零' + (r >= 10 && r < 20 ? '一' : '') + cnNum(r) : cnNum(r)); }
  return String(n);
};
// 量词前用“两”（两人、两年、两件），序数和光数仍用 cnNum（第二年、名声二十）
export const cnP = (n) => (Math.floor(n) === 2 ? '两' : cnNum(n));
// 谁批的：你、执事、师父（上一代）、前人（更早）
export const byWord = (g, gen, by) => (g === gen ? (by === 'steward' ? '执事替你' : '你') : g === gen - 1 ? '师父' : '前人');
// 前任怎么走的
export const PREV_END = { pass: '自己让了位，下山去了', old: '寿尽坐化', jie: '渡劫没能过去', mo: '走火入魔', up: '白日飞升', san: '眼看着门散了', 'r-0': '被弟子逐下了山', 'r-100': '被长老会请去了后山', 'l-0': '在断炊那年走了', 'l-100': '死在了库房里', 'm-0': '被正道盟除了名', 'm-100': '赴宴再没回来', 'san-l': '眼看着库里断了炊、门散了', 'san-m': '眼看着名声坏尽、门散了', 'san-d': '道心崩了，门人散尽' };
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
  meta.bao ||= []; meta.works ||= []; meta.debts ||= []; meta.shop ||= 0; meta.tutor ||= 0; meta.yiLast ||= [];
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
  // 旧存档：案头还没批的庶务按现在的数据重填数值（CHORE_BOOK 是 deck.js 那份）（2026-12-20：作者截图“收作杂役”显示弟子+2，是 12-15 改数值以前发下的帖子，存档里还是老数）
  for (const it of s.desk || []) if (it.k === 'chore' && !it.done) refxChore(it.ch);
  for (const ch of s.dueNext || []) refxChore(ch);
  return s;
}
let CHORE_BOOK = CHORES;
export const useChores = (list) => { CHORE_BOOK = list; };
function refxChore(ch) {
  const t = ch?.id && CHORE_BOOK.find((c) => c.id === ch.id.replace(/_esc$/, ''));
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
// 败了的时候，fail 里写了就用 fail 的（next、later 都一样；列传另写，见 noteZhuan）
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
export const ZHUAN_MAX = 5; // 原版八件；收场页上一口气读八件，像把批过的又念一遍
const ZHUAN_W = 10; // 写了 zhuan 句的，优先进传
function noteZhuan(s, c, opt, failed, w) {
  if (!s.zhuan || c.trial !== undefined || NO_PICK.includes(c.id)) return;
  const z = failed && opt.fail ? opt.fail.zhuan : opt.zhuan; // 办砸了，绝不用办成的那句
  if (z) s.zhuan.push({ t: s.turn, a: s.age, w: w + ZHUAN_W, z });
  else if (isBig(c) || opt.zhuan) s.zhuan.push({ t: s.turn, a: s.age, w: w + (opt.zhuan ? ZHUAN_W : 0), brief: c.brief || `${short(c.who)}的事`, label: opt.label, failed: !!failed });
}
const pickT = (arr, n) => (Array.isArray(arr) ? (arr.length ? hashPick(arr, n) : '') : arr || '');
const fillVars = (t, V) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (k in V && k !== 'heir' ? V[k] : m));
// 办砸了、又没有现成句子的大事：不写“门人照办”“事遂定”
const ZHUAN_FAIL = ['{brief}，{name}批“{label}”，没落着好。', '是岁，{brief}，{name}批“{label}”，事不谐。', '{brief}。{name}批了“{label}”，过后自己也说，这一笔没批好。', '又，{brief}。{name}以“{label}”断之，不成。'];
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
  // {age}{years}{p} 原版用阿拉伯数字，快版跟别处一样写成中文数字；{m} 是名声词
  // 传是第三人称：前任没有名字时（显示成“师父”）写“前任掌门”
  const V = { name, age: cnNum(s.age0 ?? s.age - s.turn), years: cnNum(s.turn), prev: !prev || prev === '师父' ? '前任掌门' : prev, prevEnd, p: cnNum(Math.round(meta.sect?.p ?? s.v.p)), m: fameWord(s.v.m), realm: REALMS[s.realm].name };
  const n0 = s.gen * 7 + s.turn;
  // 第一代没有名字：开头写全称，正文和结尾改称“掌门”，免得一篇里七八个“第一代掌门”
  const Vm = founder ? { ...V, name: '掌门' } : V;
  const list = (s.zhuan || []).map((e, i) => ({ ...e, i })).sort((a, b) => b.w - a.w || a.i - b.i).slice(0, ZHUAN_MAX).sort((a, b) => a.t - b.t || a.i - b.i);
  // 渡劫成了新境界：写手在 zhuan.js 里给了 rise 句式就用（{now} 是新境界）
  const rises = Z.rise ? (s.bio || []).filter((b) => b.rise).map((b, i) => ({ t: b.t, i: 1000 + i, rise: b.brief.replace(/^渡劫成了/, '') })) : [];
  const mid = [...list, ...rises].sort((a, b) => a.t - b.t || a.i - b.i).map((e, i) => {
    if (e.rise) return fillVars(pickT(Z.rise, n0 + i), { ...Vm, now: e.rise });
    if (e.z) return fillVars(e.z, Vm);
    return fillVars(pickT(e.failed ? ZHUAN_FAIL : Z.plain, n0 + i), { ...Vm, brief: String(e.brief || '').replaceAll('你', Vm.name), label: e.label }); // 传是第三人称，事由里的“你”换成名字
  }).filter(Boolean);
  const endT = pickT(ZHUAN_END_K[s.over] || Z.close?.[s.over] || ZHUAN_SAN[s.over] || Z.close?.default, n0);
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
export const keepAll = (meta) => baoAny({ bao: meta.bao, works: meta.works }, 'keep'); // 有《门规》旧本：换掌门弟子不散，跟谁不亲也不散
export function newReign(heir = FIRST_HEIR, meta = newMeta(), rand = Math.random) {
  // 门派的家底一代代传下来；道心是掌门自己的
  const v = { ...START, ...(meta.sect ? { l: meta.sect.l, p: meta.sect.p, m: meta.sect.m } : {}), d: START.d };
  // 新掌门不得人心（和前任不亲，或是外头来的），又走一批
  let split = null, take = 0;
  if (meta.sect && heir.id !== 'you') {
    const k = keepAll(meta) ? 1 : heir.aff == null ? TAKEOVER_OUTER : heir.aff <= 0 ? TAKEOVER_COLD : 1;
    const p0 = v.p;
    v.p = Math.max(1, Math.round(v.p * k));
    take = p0 - v.p; // 不服新掌门、接任时走的（takeNote 用）
    // 分家已在老掌门走时（close）算过、扣进了 meta.sect.p；这里只把人数带给案头那句提示
    split = meta.splitN || null;
  }
  for (const [k, dv] of Object.entries(upgradeFx(heir.fx) || {})) if (k in v) v[k] = clamp(v[k] + dv, k === 'p' ? 1 : 0, CAP[k]);
  if (meta.sect && heir.id !== 'you') { v.l = Math.max(v.l, HEIR_L); v.p = Math.max(v.p, HEIR_P); v.m = Math.max(v.m, HEIR_M); take = Math.max(0, Math.min(take, meta.sect.p - v.p)); }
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
  const run = {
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
    bao: [...(meta.bao || [])], // 手里的宝贝，一代代传
    works: [...(meta.works || [])], // 建成的大工程，一代代传
    start: true, // 接位那天，枕头底下三样东西里挑一样
    baoPick: null, // 眼下要挑的宝贝 { why, ids }
    pawned: meta.pawn?.id || null, // 押在当铺里的那件：彩头、坊市里不会又冒出来（bao.js 的 rollBao）
    jing: 'ping', // 今年的年景
    lifePlus: 0, // 续命丹多出来的寿数
    did: [], // 今年办过的几件事
    recap: null, // 上一季闭门谢客、自己过去的一季：写在下一季案头顶上
    contest: null, // 今年论剑会的结果
    line: null, // 论剑会谁打哪一场
    yearView: null,
    shut: false, // 这一季闭门练功
  };
  fixSeat(run, meta, rand);
  meta.seat.lose = 0; // 新掌门头一回输，盟里给个面子
  return run;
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
export const lifeOf = (s) => realm(s).life + (s.lifePlus || 0);
export const lifeLeft = (s) => lifeOf(s) - s.age;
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
  if (Array.isArray(q.year) ? year(s) < (q.year[0] || 1) || year(s) > q.year[1] : q.year && year(s) < (earlyYear(meta, card.id) ?? q.year)) return false;
  if (q.realm && s.realm < q.realm) return false;
  if (q.act && !q.act.includes(s.act)) return false;
  if (q.npc && s.npc !== q.npc) return false;
  if (q.dao && topDao(s) !== q.dao) return false;
  if (q.relic && !(s.relics || []).includes(q.relic)) return false;
  if (q.dis) {
    for (const [id, rules] of Object.entries(q.dis)) {
      const d = meta.dis?.[id];
      if (!d || d.gone || d.dead || id === s.heir.id || (meta.served || []).includes(id) || awayNow(s, id)) return false; // 出嫁的、去守后山的，也算不在山上
      for (const [k, r] of Object.entries(rules)) if (!cmp(k === 'tie' ? s.aff[id] || 0 : d[k], r)) return false;
    }
  }
  if (q.v && !Object.entries(q.v).every(([k, rule]) => cmp(val(s, k), rule))) return false;
  if (q.gens && (meta.gens || 0) < q.gens) return false;
  // gensMax：前面最多几代（只第二代 = { gens: 1, gensMax: 1 }）
  if (q.gensMax != null && (meta.gens || 0) > q.gensMax) return false;
  if (q.stew && !q.stew.includes(s.steward?.id || 'qian')) return false;
  if (q.stewXp && !cmp(s.steward?.xp || 0, q.stewXp)) return false;
  if (q.feng && fengOf(meta) !== q.feng) return false;
  if (q.bld && !Object.entries(q.bld).every(([k, r]) => cmp(bldLv(meta, k), r))) return false;
  if (q.fresh && (meta.gens || 0) > 0) return false;
  // prev：前任怎么死的（结局键）；heir：现任是谁（弟子 id，外门弟子写 outer）
  if (q.prev && !q.prev.includes(meta.lastEnd)) return false;
  if (meta.lastEnd === 'pass' && PASS_TX[card.id] === null) return false; // 讲前任死后的事，他还在世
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
    d = { n: cards.length, main: cards.filter((c) => !c.act && !c.world && !c.newyear && !c.part && !c.rs && !c.rich && !isHeart(c.id)), rival: cards.filter((c) => c.rs), rich: cards.filter((c) => c.rich),
      daily: cards.filter((c) => c.act && c.act !== 'trial' && !c.world && !c.part), trial: {} };
    d.endTeach = new Set(d.daily.filter((c) => c.arcEnd).map((c) => c.npc));
    DECK_MEMO.set(cards, d);
  }
  return d;
}
// 有一句能进三十灵石以上的帖子
const bringsL = (c) => optKeys(c).some((k) => { const o = optOf(c, k); return o && !o.end && (o.fx?.l || 0) >= 3; });
// 库里连最便宜的一句都付不起的帖子，先不来（2026-12-25 盲玩：库里剩四十，来了张四句都要花钱的，等于逼着欠账）。江湖、大事、弟子主线有自己的日子，不归这里管
const tooDear = (s, fxs) => fxs.length > 0 && fxs.every((f) => f.l < 0) && s.v.l + Math.max(...fxs.map((f) => f.l)) < 0;
const dearCard = (s, c) => !c.raw && tooDear(s, optKeys(c).map((k) => optOf(c, k)).filter((o) => o && !o.skip).map((o) => okFx(s, c, o)));
// 第 i 道劫能来哪几张：这一脉没渡过的先来，都渡过了，挑隔得最久的（盲玩：第二代的头一道劫，跟第一代一字不差）
export function trialPool(s, cards, i, meta) {
  const now = cards.filter((c) => c.trial === i && !(s.recent || []).includes(c.id) && eligible(c, s, meta, true));
  const list = now.length ? now : cards.filter((c) => c.trial === i && !c.realms && !c.req), at = (c) => s.lastAt?.[c.id] ?? -1, old = Math.min(...list.map(at));
  return list.filter((c) => at(c) === old);
}
export function draw(s, cards, rng = Math.random, meta = {}, exclude = null, opts = null) {
  if (s.trial) return pick(trialPool(s, cards, s.trial.step, meta), rng, (c) => (c.realms || c.req ? 4 : 1));
  const rec = new Set(s.recent), exc = new Set([...(exclude || []), ...hiddenSet(meta)]);
  // 开局卡只在头一年；第二代起只在头一季（原来整个头一年都先抽开局卡、抽到又不摆，头一年后三季只剩日常帖，接任的事全拖到第二年，2026-12-18）
  const firstOk = s.turn === 0 && !s.season; // 快版：头七、临终交令只在接任那个春天
  const base0 = deckOf(cards).main.filter((c) => !rec.has(c.id) && (!c.sea || c.sea === s.season) && (!c.first || (firstOk && !(s.film && c.id === 's1_open_master'))) && !exc.has(c.id) && eligible(c, s, meta)); // s.film：刚放完开场动画，临终那一段讲过了
  const can = base0.filter((c) => c.first || !dearCard(s, c)), base = can.length ? can : base0;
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
  const from = big && pool.some(isBig) ? pool.filter(isBig) : opts?.money && pool.some(bringsL) ? pool.filter(bringsL) : pool;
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
  const it = s.trial ? null : s.desk?.[s.choreIdx ?? s.deskIdx];
  if (it && !it.done) it.seen = true; // 看过的记在案头：放回去再拿起来还在（盲玩：放回再打开，神识花了，字没了）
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
// 快版：得失都放大，一件事批下去看得见动静。灵石正文写了数目的照写的算；弟子人数照写的算
export const BIG = { l: 1.15, m: 1.7, d: 1.7 };
export const BIG_CHORE = { l: 1.15, m: 1.2, d: 1.3 };
export const LOSS = { l: 1.2, m: 1, d: 1.1 }; // 亏的比赚的再重一点：批错了疼
export function scaled(s, fx, gold = false, big = BIG) {
  const out = {};
  for (const [k, dv] of Object.entries(fx || {})) {
    if (!dv) continue;
    out[k] = k === 'x' ? Math.round(dv * realm(s).rate * XMULT) || Math.sign(dv) : // 取整：写着减几，顶上就正好少几
       k === 'p' || (gold && k === 'l') ? dv
      : Math.round(dv * (big[k] || 1) * (dv < 0 ? LOSS[k] || 1 : 1) * (k === 'l' ? wealthMul(s) : 1) * (dv < 0 && (k === 'm' || k === 'd') ? lowPad(s, k) : 1)) || Math.sign(dv);
  }
  return bend(s, out);
}
// 宝贝改得失：小铜钟（名声涨得多）、白瓷瓶（道心掉得少）
function bend(s, out) {
  const up = baoMul(s, 'mUp'), dn = baoMul(s, 'dDown');
  if (up !== 1 && out.m > 0) out.m = Math.round(out.m * up);
  if (dn !== 1 && out.d < 0) out.d = Math.min(-1, Math.round(out.d * dn));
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
// 长记性：砸了一回，下一件有把握数的事多一成；连砸两回多两成；办成一件就清。写在批语上的数已经加过
export const SORE = 0.1, SORE_MAX = 2;
const soreUp = (s) => SORE * Math.min(SORE_MAX, s.sore || 0);
export const giftOf = (s, opt) => (!opt.fail || s.trial || opt.qk ? 0 : baoSum(s, 'odds', opt.kind) + (isRisky(opt) ? baoSum(s, 'risk') : 0)); // 宝贝给这句批语添的把握
export function odds(s, opt) {
  if (!opt.fail) return 1;
  if (s.trial) return oddsTrial(s, opt);
  if (opt.qk) return questOdds(s, opt.qk, opt.bold);
  const gift = giftOf(s, opt);
  // 开年议事：写着几成就是几成，家底厚薄只动一点
  if (opt.p != null) return Math.round(clamp(opt.p + 0.4 * kindLean(s, opt.kind) + gift + soreUp(s), 0.25, isRisky(opt) ? RISKY_MAX : 0.95) * 100) / 100;
  const b = baseOdds(opt);
  const p = b + kindLean(s, opt.kind) - (opt.kind === 'talk' && relicCost(s, 'jian') ? JIAN_TALK : 0) + (opt.kind === 'fight' && hasRelic(s, 'jian') ? 0.1 : 0) - (s.v.d < D_LOW ? D_LOW_ODDS : 0) + gift + soreUp(s);
  return Math.round(clamp(p, Math.min(ODDS_FLOOR, b), isRisky(opt) ? RISKY_MAX : 0.95) * 100) / 100; // 下限：不低于五成（底数本来就低于五成的，不低于底数）
}
// 标“险”：写手写了低把握的（原底数 0.88 下低于 RISKY_BELOW）；默认底数的批语不算险
export const isRisky = (opt) => !!opt.fail && (!!opt.bold || (opt.fail.odds !== undefined && opt.fail.odds < RISKY_BELOW));
// 人数照正文写的扣，不打折；灵石正文写了数目的也不打折（2026-12-22，原来写着走了五个、实扣四个）
// 正文写了灵石数目的，也不跟着在位年数涨（mult）：写着一百二十，第三十五年也收一百二十
export const SAYS_L = /[零一两二三四五六七八九十百千\d]+(?:多|来|几)?(?:块|颗|枚)?(?:上品|中品|下品|碎)?灵石/;
const GOLD = new WeakMap();
const saysL = (c, opt, bad = false) => {
  if (bad) return !!opt.fail?.gold || SAYS_L.test([].concat(opt.fail?.after || '').join('')); // gold：砸了付的就是正文里写明的那笔钱
  let g = GOLD.get(opt);
  if (g === undefined) {
    const has = (...a) => SAYS_L.test(a.flat(3).filter(Boolean).join(''));
    g = has(c?.text, c?.pages, opt.label, opt.after);
    GOLD.set(opt, g);
  }
  return g;
};
// part：按家底出的（库里的几成），正文写几成就动几成；正的是赚回来
const byPart = (s, fx, part) => { if (part == null) return fx; const l = Math.round(Math.max(0, s.v.l) * part), out = { ...fx }; if (l) out.l = l; else delete out.l; return out; };
export const okFx = (s, c, opt) => byPart(s, opt.raw ? bend(s, { ...opt.fx }) : scaled(s, opt.fx, saysL(c, opt)), opt.part);
const failFx = (s, opt, c = s.card) => {
  if (opt.raw) return bend(s, { ...(opt.fail.fx || {}) });
  const gold = saysL(null, opt, true), raw = opt.fail.fx || {};
  const F = Object.fromEntries(Object.entries(scaled(s, raw, gold)).map(([k, v]) => [k, Math.round(k === 'p' || (k === 'l' && gold) ? v : v * FAIL_SCALE)]));
  // 写手写的是同一笔花销、同样的亏，砸了就不比办成了少付（盲玩：“外魔没过，名声−16，反比过了的−20掉得少，怪”）
  const own = Object.keys(raw).filter((k) => raw[k] < 0 && opt.fx?.[k] < 0 && raw[k] <= opt.fx[k] && !(k === 'l' && gold)); // 正文写明付了多少灵石的，照写的付
  if (own.length) { const ok = okFx(s, c, opt); for (const k of own) if ((F[k] || 0) > (ok[k] || 0)) F[k] = ok[k]; }
  return byPart(s, F, opt.fail.part);
};
// 这一句批下去，会把哪几样批到 0（批语底下提醒用；只看办成了的情形）
export const drains = (s, fx) => ['l', 'p', 'm', 'd'].filter((k) => (fx?.[k] || 0) < 0 && (k === 'l' || s.v[k] > 0) && s.v[k] + fx[k] <= 0);
// 批语后面的小标识：这句会动到哪几样（办成、办砸合着算），动得多的 big。不分涨跌，也不说多少（作者 2026-12-24：只要标识）
export const BIG_MOVE = { l: [8, 0.25], p: [4, 0.08], m: [10, 0], d: [9, 0], x: [9, 0] };
export const tieLv = (a) => clamp(a || 0, -2, 3); // 名册上写得出的那几层：心寒、心结、生分、敬重、亲近、最信
export const isBigMove = (s, k, n) => n >= Math.max(BIG_MOVE[k][0], BIG_MOVE[k][1] * (k === 'x' ? 0 : s.v[k]));
export function touches(s, ...fxs) {
  return Object.keys(BIG_MOVE).map((k) => ({ k, n: Math.max(0, ...fxs.map((f) => Math.abs(f?.[k] || 0))) })).filter((e) => e.n > 0).map((e) => ({ k: e.k, big: isBigMove(s, e.k, e.n) }));
}
// 本来要涨、可已经到顶的那几样（名声、道心、修为满一百）
export const fullKeys = (s, fx, moved = {}) => ['m', 'd', 'x'].filter((k) => (fx?.[k] || 0) > 0 && !(moved?.[k] > 0) && (k === 'x' ? s.x : s.v[k]) >= 100);
export function outcomes(s, side) {
  const opt = optOf(s.card, side);
  return { ok: capUp(s, okFx(s, s.card, opt)), bad: opt.fail ? capUp(s, failFx(s, opt)) : null, odds: odds(s, opt) };
}
// 快涨到顶的，写实际能涨多少：修为圆满以后，批语上不再写修为加几
function capUp(s, fx) {
  const out = { ...fx };
  for (const k of Object.keys(out)) {
    const room = k === 'x' ? 100 - s.x : k in s.v ? CAP[k] - s.v[k] : Infinity;
    if (out[k] > room) { if (room > 0) out[k] = room; else delete out[k]; }
  }
  for (const k of ['p', 'm', 'd', 'x']) { const v = k === 'x' ? Math.floor(s.x) : s.v[k]; if (out[k] < 0 && v + out[k] < 0) { if (v > 0) out[k] = -v; else delete out[k]; } } // 剩得不多的，写真掉得了的数；灵石能欠账，不收
  return out;
}

// 把变化加到身上，返回实际动了多少
function apply(s, fx) {
  const before = { ...s.v, x: s.x };
  for (const [k, dv] of Object.entries(fx)) {
    if (k === 'x') s.x = clamp(s.x + dv, 0, 100);
    else if (k in s.v) s.v[k] = clamp(s.v[k] + dv, k === 'l' ? -DEBT_FLOOR : 0, CAP[k]);
  }
  const moved = {};
  for (const k of Object.keys(s.v)) if (s.v[k] !== before[k]) moved[k] = s.v[k] - before[k];
  { const dx = Math.floor(s.x) - Math.floor(before.x); if (dx) moved.x = dx; } // 顶上的修为不写零头，这里写的数要跟它对得上
  // 一年里人进了多少、走了多少（年终“弟子在走”分开说进出，2026-12-18）
  if (moved.p && s.log) { if (moved.p > 0) s.log.pIn = (s.log.pIn || 0) + moved.p; else s.log.pOut = (s.log.pOut || 0) - moved.p; }
  return moved;
}
// 今年批出去的每一笔灵石（灵石那个小窗里逐笔列；加起来要等于年账上的“批帖子”，sim.mjs 会数）
const billAdd = (s, meta, t, l, by = 'you') => { t = String(t || ''); const e = { q: s.season, t: t.includes('{prev') && meta ? fillPrev(meta, t) : t, l: l || 0, by }; if (l && s.log) (s.log.bill ||= []).push(e); return e; };
// 记下这批人是为什么来、为什么走的（n 带正负）
const pTag = (s, k, n) => { if (n && s.log) (s.log.pw ||= {})[k] = (s.log.pw[k] || 0) + n; };
// 批要事、批庶务让人数变了，逐笔记下（2026-12-18 盲玩：“我什么都没干，人就一直掉”）。
// 给界面用的约定，字段名别改：s.log.pEv = [{ label 批语原文（变量已替换）, n 实际进出人数（带正负）, by 'you' 亲手批 }]（老存档当年的账里还有 'stew'，执事代批的）
// 旧存档 s.log 没有 pEv：读的地方一律按空数组算
const pEvAdd = (s, label, n, by, meta = null) => {
  if (!n || !s.log) return;
  let t = String(label || '');
  if (t.includes('{prev') && meta) t = fillPrev(meta, t);
  (s.log.pEv ||= []).push({ label: t, n, by });
};

// 到期那个年底库里还是空的：先押一样东西，发得出月例，就再撑一年。祖上的规矩，一任掌门只许上一回当铺；欠得太深，押了也不够，还是换掌门
// （盲玩 2026-12-25：“差二十灵石下的台，结局却说能押丹方换二百。早让我押，还了二十就不用走了。”）
export const pawnL = (s, meta) => (BAO[(s.bao || []).slice(-1)[0]] ? PAWN_L.bao : meta?.shop ? PAWN_L.shop : PAWN_L.old);
export const pawnOk = (s, meta) => !!meta && !s.pawnN && s.v.l + pawnL(s, meta) > 0;
function pawnSave(s, meta, log) {
  const z = s.zero?.l;
  if (!z || z.due > s.turn || s.v.l > 0 || s.v.p <= 0 || (s.v.l === 0 && !s.flowShort) || !pawnOk(s, meta)) return null;
  const gone = meta.pawn?.name, P = (meta.pawn = pawnOff(meta, s));
  s.pawned = P.id || null;
  s.pawnN = 1;
  const l = apply(s, { l: P.l }).l || 0;
  delete s.zero.l;
  const i = log.notes.indexOf(z.text);
  if (i >= 0) log.notes.splice(i, 1);
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `把${P.name}押给了当铺`, label: '', w: 2 });
  if (s.yearView) s.yearView.pawn = !!(P.id && (s.bao || []).length); // 手里还有别的宝贝：年底那页上能换一件押
  return { l, t: `到了年底，库里还是空的。你把${P.name}押给当铺，月例才发了出去。祖上的规矩，一任掌门只许上一回当铺。${gone ? `早先押出去的${gone}过了赎期，当铺卖了。` : ''}` };
}
// 换一件押：先按最后得的那件记的账，价钱一样，账不用动
export function swapPawn(s, meta, id) {
  const P = meta.pawn, Y = s.yearView, B = BAO[id];
  if (s.phase !== 'ledger' || !Y?.pawn || !P?.id || !B || !(s.bao || []).includes(id)) return false;
  s.bao = [...s.bao.filter((x) => x !== id), P.id];
  for (const x of Y.bad) if (x.pawn) x.t = x.t.replace(`把${P.name}押给当铺`, `把${B.name}押给当铺`);
  const b = (s.bio || []).slice().reverse().find((x) => x.brief === `把${P.name}押给了当铺`);
  if (b) b.brief = `把${B.name}押给了当铺`;
  meta.pawn = { ...P, id, name: B.name };
  s.pawned = id;
  return true;
}
// ended：刚过完的那一年（年底结算时传 s.turn - 1）；不传就只看弟子、记下哪项到了 0
function checkOver(s, ended = null, meta = null) {
  if (s.v.p <= 0) return (s.over = 'san');
  zeroWatch(s, ended != null ? ended + 1 : null, meta); // 年底结算里才到 0 的，期限是下一个年底
  if (ended != null) for (const k of ZERO_KEYS) {
    const z = s.zero?.[k];
    if (!z || s.v[k] > 0 || z.due > ended) continue;
    // 正好一文不剩，不欠谁的，冬天的月例也发足了：账是平的，再宽一年（盲玩：欠账刚还清，就差一颗灵石，掌门令没了）
    if (k === 'l' && s.v.l === 0 && !s.flowShort) {
      const t = `${stewName(s)}把账本翻了两遍：“不多不少，正好一文不剩。账是平了。明年年底还是空的，${pawnOk(s, meta) ? '就得拿东西上当铺了' : '您这个掌门怕是坐不住了'}。”`, N = s.log?.notes, i = N ? N.indexOf(z.text) : -1;
      if (N) i >= 0 ? (N[i] = t) : N.push(t);
      z.due = ended + 1; z.text = t;
      continue;
    }
    return (s.over = SAN_OF[k]);
  }
  return null;
}
// 灵石、名声、道心到 0：记下期限、出一句提醒；补回来就撤掉。返回这一下新到 0 的提醒（没有就空串）
const ZERO_NAME = { l: '灵石', m: '名声', d: '道心' };
// 春天、夏天见底，限当年年底；秋天、冬天、闭关里见底，限第二年年底：总有一季能批进钱的来补（2026-12-25 盲玩：秋天最后一件见底，补都没得补，年底就换了掌门）
export const zeroDue = (s) => (s.season >= 2 || s.retreating ? s.turn + 1 : s.turn);
// 照眼下的进项，到期限那个年底之前自己补得回来（q：还有几季）
// 到期限那个年底还收得到几季进项。冬天的账一进冬天就结了，后头几屏（论剑会、挑宝贝）没有进项；年底那页（book）说的是下一年
export const zeroQ = (s, due, book = s.phase === 'ledger') => (book ? (due - s.turn + 1) * 4 : (due - s.turn) * 4 + (s.season >= 3 ? 0 : 4 - (s.season || 0) - (['out', 'trial'].includes(s.phase) ? 1 : 0))); // 闭关出来那几屏，秋天的账也结过了
export const zeroCalm = (s, meta, due = zeroDue(s), q = zeroQ(s, due)) => { const net = seasonNet(s, meta); return net >= 10 && s.v.l * 10 + net * q >= 10; };
// book：年底那页上说的，下一个年底是“明年年底”
export function zeroWarnText(s, k, due, book = false, meta = null, n = s.zeroN?.[k] || 0) {
  const when = book || due > s.turn ? '明年年底' : '今年年底';
  const who = stewName(s);
  if (k === 'l') {
    const net = seasonNet(s, meta);
    const head = [`${who}捧着账本来找你：“库里一文不剩了`, `${who}把空钱匣子搁在你案上：“库里又见底了`, `${who}站在门口没进来：“掌门，库里又空了`][Math.min(n, 2)] + (s.v.l < 0 ? `，外头还欠着${cnNum(-s.v.l * 10)}灵石` : '');
    if (zeroCalm(s, meta, due, zeroQ(s, due, book))) return `${head}。好在香火还续得上，一季能进${cnNum(net)}灵石，${s.v.l < 0 ? '先还账，' : ''}先别往外掏了。”`;
    return `${head}${net < 0 ? `，一季还要往外贴${cnNum(-net)}灵石` : ''}。${when}还是空的，${pawnOk(s, meta) ? '就得拿东西上当铺了' : '月例发不出，您这个掌门怕是坐不住了'}。得批几件进钱的。”`;
  }
  if (k === 'm') return `${who}从山下回来，脸色很难看：“山下都在骂青崖，名声坏到底了。${when}还是这样，弟子们要把您请下山去。”`;
  return `${who}在门口站了很久才进来：“掌门，弟子们这些日子都躲着您走。您夜里自己跟自己说话，隔着两道墙都听得见。${when}道心还是这样，怕是要入魔。”`;
}
function zeroWatch(s, dueAt = null, meta = null) {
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
    if (z) { // 冬天里说过的那句，年底人又走了几个、丢了东西，数变了：年底那页重说一遍，跟顶上那行一个数
      const N = s.log?.notes, i = dueAt != null && N ? N.indexOf(z.text) : -1;
      if (i >= 0) N[i] = z.text = zeroWarnText(s, k, z.due, true, meta, (s.zeroN?.[k] || 1) - 1);
      continue;
    }
    const due = dueAt ?? zeroDue(s);
    const text = zeroWarnText(s, k, due, dueAt != null, meta);
    { const N = s.log?.notes, i = N ? N.indexOf(`${ZERO_NAME[k]}见过底，又补回来了。`) : -1; if (i >= 0) N.splice(i, 1); } // 补回来又花光了
    (s.zero ||= {})[k] = { due, at: absYear(s), text };
    (s.zeroN ||= {})[k] = (s.zeroN[k] || 0) + 1;
    s.log?.notes.push(text);
    fresh += (fresh ? '\n' : '') + text;
  }
  return fresh;
}
// 眼下哪几项在 0、期限是哪年年底（给界面：[{ k, name, due, text, left }]，left = 还剩几个年底，0 表示今年年底）
// 到期仍是 0、这一代到头的那一年，年终交代 / 出关页上最后一句
const SAN_NOTE = {
  'l-0': (s) => (s.pawnN ? `${stewName(s)}把账本合上了：“库里是空的，当铺也上过一回了。再拖下去，人要饿坏了。”` : `${stewName(s)}把账本合上了：“外头欠着${cnNum(-s.v.l * 10)}灵石，祖师堂搬空了也不够还。再拖下去，人要饿坏了。”`),
  'r-0': (s) => `${stewName(s)}从山下回来，脸色不对：“集上的人往弟子身上扔菜叶子。他们回来以后，都站在演武场上，剑没有收。”`,
  mo: () => '值夜的弟子说，你昨夜提着剑在院子里走了一夜，喊你也不应。',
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
const snap = (s) => ({ ...s.v, x: s.x, r: s.realm, age: s.age, pills: s.pills });
// 道：批语的倾向攒得最多、至少三回的那一种
// 强硬的批语在日常帖里少，攒一回多算一点，免得这条路几乎走不出来
const DAO_W = { ying: 1.6 };
export function topDao(s) {
  const e = Object.entries(s.dao || {}).sort((a, b) => b[1] - a[1]);
  return e[0] && e[0][1] >= 3 && e[0][1] > (e[1]?.[1] || 0) ? e[0][0] : null;
}

// ---------- 案头 ----------
// 夏、秋两季，案头一件事，有时两件：要事（写好的故事帖，三四种批法）或庶务。摆出来的件件掌门亲手批。
// 闭门谢客：这一季来的事一件不见，修为涨得快，名声掉一点；弟子、大事的帖子过些日子再来，急件会拖大。
// 修为满了要闭关渡劫：大半年不收帖子，只有门里的日常进出。
export const SEASONS = ['春', '夏', '秋', '冬'];
export const SEASON_X = 3; // 一季里自己涨的修为（再乘境界的系数）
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
// 门风：你一年年的批法积出来的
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
// 一季能修多少（藏经阁、道心、宝贝、年景加成）
export const SHUT_X = 7; // 闭门练功那一季
export const deskBase = (s) => (s.shut ? SHUT_X * baoMul(s, 'shutMul') : SEASON_X);
export const deskGain = (s, meta) => deskBase(s) * realm(s).rate * (1 + 0.12 * bldLv(meta, 'cang')) * dMul(s) * baoMul(s, 'xMul') * (jingOf(s).xMul ?? 1);
const baseSteward = (meta) => (meta?.qianGone ? { ...ZHOU, xp: meta.stewardXp?.zhou || 0 } : { ...STEWARD0, xp: meta?.stewardXp?.qian || 0 });
// 账房换人：钱伯告老，周账房接手
export function stewardOut(s, meta) {
  const st = s.steward || {};
  (meta.stewardXp ||= {});
  if (st.id === 'qian') { meta.qianGone = true; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '钱伯告老还乡', label: '', w: 2.5 }); }
  s.steward = baseSteward(meta);
}
// 亲手批了精明省钱的那句：钱进了账，心里也亏了一点
// 扣几点道心（0 不扣）；界面预览也可以用
export const stingyN = () => 0; // 快版没有暗扣的道心
const stingy = (s, opt, moved) => moved;
export const optKeys = (c) => ['left', 'right', ...(c.more || []).map((_, i) => 'm' + i)];
export const optOf = (c, k) => (/^m\d+$/.test(k) ? (c.more || [])[Number(k.slice(1))] : c[k]);

// 修为满了：钱伯来问闭不闭关
const ASK = {
  id: 'ask', who: '钱伯 · 后山石室', hook: '修为满了', brief: '闭关渡劫', raw: true,
  text: '修为满了，再往上就是破境的关口。“入夏进去，入冬前出来。这半年不收帖子，有人上门，我就说掌门在后山。”',
  left: { label: '闭关渡劫', retreat: 1, dao: 'ying', fx: {}, raw: true, after: '你进了石室。门在身后合上，外头的鸟叫一下子远了。' },
  right: { label: '先不闭，明年再问', dao: 'ren', fx: {}, raw: true, after: '你把这个念头压了下去。修为是满了，可寿数不等人。' },
};
const ASK_MORE = [
  { text: '石室门口的青苔刮干净了，蒲团换了新的，门轴也上过油。“修为满了，就差这一关。放不下门里，再等一年也使得。”' },
  { text: '几个弟子扫石阶，扫到石室门口停了手，回头看你。“掌门修为满了，门里都知道了。”钱伯说，“您说进，他们就等着。”' },
  { text: '钱伯把石室的铜钥匙放在你案上，系钥匙的红绳褪得发白。“进去从里头锁上，我在外头只管送水送饭。”' },
  { text: '雨下了三天，钱伯打着伞上来，袖口湿了半截。“掌门，修为满了。石室我去看过，墙不返潮，炭盆也备下了。”' },
];
// 掌门说过“备齐了再来问”：有一样变好了、温养满了、过了三年，或者寿元只剩三年，才再来
export const ASK_GAP = 3;
const askReady = (s, meta, heirs) => { const p = prepState(s, meta, heirs); return { heart: p.heart, pill: p.pill || s.v.l >= pillCost(meta, s), guard: p.guard }; };
// 江湖上正有大事：进了石室，后两步就没人管了，隔年开春再问（顶上和修为小窗写明，免得白等）
export const askWait = (s) => s.x >= 100 && !founderLocked(s) && !!s.world && lifeLeft(s) > 1;
function askNow(s, meta, heirs) {
  if (s.x < 100 || founderLocked(s)) return false;
  if (askWait(s)) return false;
  const h = s.askHold;
  if (!h) return true;
  const p = askReady(s, meta, heirs);
  if (s.turn - h.y < ASK_GAP && lifeLeft(s) > ASK_GAP && (s.askNo >= 2 || (!((s.warm || 0) >= WARM_MAX && !h.warm) && !['heart', 'pill', 'guard'].some((k) => p[k] && !h[k])))) return false; // 说了“过几年再问”的，满三年才来
  s.askHold = null;
  return true;
}
// 帖子上的话按翻开时候的家底写（前头的开年议事花了钱、进了钱，摆上来的时候还不知道）；库里撑不住的，先说账，不说石室
function askText(s, meta, n) {
  const left = lifeLeft(s), yrs = baoAny(s, 'noHurt') ? 0 : HURT_YEARS[s.flags?.jie_hurt ? 1 : 0];
  // 寿元没几年了：说清楚折不折得起，不劝人再等（盲玩：六十三岁，寿六十四，钱伯还说“再等一年也使得”）
  const deep = yrs > 0 && yrs >= left - 1; // 折完只剩今年这一年的，也等于折不起；箱里有回春丹不折寿的，不说
  const f = Object.values(seasonFlow(s, meta)).reduce((a, b) => a + b, 0); let low = false, v = s.v.l, acc = s.lAcc || 0;
  for (let q = 0; q < 3; q++) { const w = Math.trunc(f + acc); acc += f - w; v += w; if (v < 0) low = true; } // 春夏秋三季的账，照 settleSeason 一季一季走，有一季发不出月例就说
  const owe = `库里${deep ? '也' : ''}${s.v.l < 0 ? '还欠着账' : '撑不到入冬'}，您一进去，月例发不出，要走人的。`;
  if (left <= ASK_GAP || deep) {
    const y = `寿元剩${cnP(Math.max(1, left))}年了。${deep ? `这关没过，折${cnP(yrs)}年寿，您折不起。` : '往后怕是等不来第二回。'}`;
    return low ? `钱伯先看了一眼墙上的黄历，又把账本翻开。“掌门，${y}${deep ? '' : '可'}${owe}您拿主意。”` : `石室的门轴上过了油，蒲团也换了新的。钱伯先看了一眼墙上的黄历。“掌门，${y}进不进，您拿主意。”`;
  }
  return low ? `修为满了，石室也收拾好了。钱伯没提这个，先把账本翻开。“${owe}”` : n ? ASK_MORE[(n - 1) % ASK_MORE.length].text : ASK.text;
}
function askCard(s, meta, heirs, again = null) { // again：翻开的时候重写一遍（开春先办的事会动寿元、灵石），不算又问了一回
  const n = again ?? ((s.reN ||= {}).__ask || 0);
  if (again === null) s.reN.__ask = n + 1;
  const c = { ...ASK, n, text: askText(s, meta, n) };
  const p = askReady(s, meta, heirs);
  const left = lifeLeft(s);
  if (left <= 1) { c.right = { ...ASK.right, label: '不闭了，把后事交代好', after: '你把石室的钥匙还给钱伯，叫人把弟子都喊到廊下。茶添了两回，话才说完。' }; return c; }
  if (s.askNo >= 1 && left > ASK_GAP + 1) c.right = { ...ASK.right, label: '先不闭，过几年再问', hold: 1, after: '钱伯把石室的钥匙收回袖子里：“那我不年年来问了。您哪天想进去，叫我一声。”' };
  else if (!(p.heart && p.pill && p.guard) && left > ASK_GAP + 1) c.more = [{ label: '先不闭，备齐了再问', hold: 1, dao: 'jing', fx: {}, raw: true, after: '钱伯在账本背面画了三个圈，底下写上字：一个心，一个丹，一个人。“哪个圈涂满了，我再来敲您的门。”' }];
  return c;
}
export const retreatBonus = () => 0;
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
export const skySay = (s) => { const k = skyAt(absYear(s), skyOf(s)); return `飞升看天，今年${k.name}，${k.fx > 0 ? '好过些' : k.fx < 0 ? '难过些' : '不加不减'}`; };
export const skyLine = (s) => { const k = skyAt(absYear(s), skyOf(s)); return `今年天象·${k.name}：${k.say}`; };

function freshLog(s) { return { before: snap(s), lines: [], notes: [], why: {} }; }

// 新的一年：开春先看年景，再议事；到期的大事、江湖大事、闭关都排在春天，一张接一张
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
  s.did = [];
  s.recap = null;
  s.fall = null;
  s.calmY = s.calm = false;
  s.contest = null;
  { const Y = s.yearView; s.rough = !!Y && ((Y.bad || []).length > 0 || Y.after.p - Y.before.p <= -4 || Y.after.l - Y.before.l <= -15); }
  s.yearView = null;
  s.yiRest = null;
  s.yiN = 0;
  s.shut = false;
  fixMeta(meta);
  fixRun(s);
  fixSeat(s, meta, rng);
  s.jing = s.gen === 1 && s.turn === 0 ? 'ping' : rollJing(s, meta, rng);
  // 神识：每年开春回一次
  const senseCap = SENSE_START + s.realm * SENSE_PER_REALM + baoSum(s, 'sense');
  if (s.turn > 0 && s.sense < senseCap) s.sense = Math.min(senseCap, s.sense + 1 + baoSum(s, 'sense'));
  // 江湖大事：到了年份，这一年春夏秋各一件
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
    if (s.world === 'mijing' && s.jing === 'mijing') s.jing = 'ping'; // 一年里不开两处秘境（盲玩：刚卖了雾隐岛的名额，开年又请去望霞岭）
  }
  return openSpring(s, cards, meta, heirs, rng);
}

export const BUILD_AFTER = {
  dan: ['柴房边垒起一间砖屋，泥炉换了铜炉。看炉的弟子把药名一样样贴在墙上。', '丹房添了药房和铜鼎，炉火日夜不熄，山腰上飘着药香。', '丹炉搬进了后山的石殿，风吹不着，雨淋不着，外派的人闻着味就来打听。'],
  cang: ['旧屋里钉起一排书架，樟木箱里的经卷总算见了光。', '书架加了两层，又盖了半间阁楼，弟子们抢着来抄经。', '三层经楼落成，顶层是静室。你在里面坐了一夜，比在石室里还清明。'],
  gate: ['山门前立起石门，添了门房。外人上山，总算有人先拦一拦。', '百级石阶修到山腰，牌楼上刻着青崖二字，远远就看得见。', '护山大阵布成那天，山门外起了一层薄雾，生人走进来就转回原处。'],
  field: ['荒坡开出五亩梯田，头一季的灵稻长得稀，可总归是自家的。', '石渠引来了山泉，又开了五亩，秋收时伙房的米缸第一回装满。', '田边埋下聚灵石，一年三熟，钱伯算账时手都在抖。'],
};
export const BUILD_COST = [16, 36, 70]; // 一百六、三百六、七百灵石
// 境界越高，屋子能修得越高：炼气只能修一层，筑基两层，金丹以上三层
export const bldCap = (s) => Math.min(3, (s.realm || 0) + 1);

// 见底时点名出的帖子：同一样东西 LOW_GAP 年里最多一张，没出过的、隔得最久的先来
export const LOW_GAP = 6;
export const LOW = {
  l: ['poor', 'low_l_work', 'xc_d_broke', 'low_l_credit', 'n3_v_poor_sword', 'g3_south_tea', 'g4_fall_bell', 'lt_mihang_qi'],
  m: ['n3_v_fame_low', 'low_m_mud', 's1_scorn1', 'scorn', 'n6_m_lo_stone'],
  d: ['low_d_night', 'n6_d_lo_monk', 'n3_v_dao_low'],
};
function lowCard(s, cards, meta, k) {
  const at = (c) => s.lastAt?.[c.id] ?? -99;
  return cards.filter((c) => LOW[k].includes(c.id) && absYear(s) - at(c) > 1 && eligible(c, s, meta)).sort((a, b) => at(a) - at(b) || LOW[k].indexOf(a.id) - LOW[k].indexOf(b.id))[0] || null;
}

// 换季：案头清空
function resetDesk(s, meta, heirs) {
  s.phase = 'desk';
  s.card = null;
  s.last = null;
  s.choreDGain = 0;
  s.deskIdx = null;
  s.choreIdx = null;
  s.chainN = 0;
  s.small = null;
  s.shut = false;
  s.desk = [];
  s.seasonBefore = snap(s);
  roster(s, meta, heirs);
  checkSteward(s, meta);
  fixMeta(meta);
  fixRun(s);
  s.xianbi = pickXianbi(s, meta);
}
const deskAdd = (s, meta, items) => (c, extra = null) => {
  if (!c || items.some((it) => it.card?.id === c.id)) return false;
  if (isBig(c)) s.lastBig = absYear(s);
  if (!c.raw && prevCard(s, meta, c)) bumpPrev(s);
  items.push({ k: 'story', card: c.raw ? c : { ...dress(s, meta, c), ...(extra || {}) }, done: null });
  return true;
};
const worldNow = (s, cards, meta, rng) => {
  const list = s.world && s.season < 3 ? cards.filter((c) => c.world === s.world && c.step === s.season && !c.part && eligible(c, s, meta)) : [];
  return list.length ? pick(list, rng, (c) => (c.req ? 4 : 1)) : null;
};

// 库里宽裕了，隔几年来一张（rich.js）：没来过的先来，都来过了挑隔得最久的
function richCard(s, cards, meta, rng) {
  if (s.v.l < RICH_FROM || absYear(s) - (meta.richAt ?? -99) < (s.v.l >= RICH_HOT ? RICH_GAP2 : RICH_GAP)) return null;
  const at = (c) => s.lastAt?.[c.id] ?? -99, list = deckOf(cards).rich.filter((c) => (!c.sea || c.sea === s.season) && eligible(c, s, meta) && !cooled(c, s)), lo = Math.min(...list.map(at));
  return list.length ? pick(list.filter((c) => at(c) === lo), rng) : null;
}

// 开年议事前头还排着别的事：先占着位子，轮到它再按那时候的家底摆（盲玩：三夜打完库里空了，四样里三样付不起）
const yishiWait = (s) => ({ id: 'yishi', raw: true, wait: true, who: `${stewName(s)} · 开年议事`, newyear: true, hook: '今年办哪一样', brief: '开年议事', text: '', left: { label: '', raw: true, fx: {} }, right: { label: '', raw: true, fx: {} } });
const NOT_SPRING = ['arc_ruo_3']; // 写着葫芦结了的，开春不来
// 开春：不摆案头，一张接一张
function openSpring(s, cards, meta, heirs, rng) {
  resetDesk(s, meta, heirs);
  const add = deskAdd(s, meta, s.desk);
  questSnap(s, meta, heirs);
  const first = s.turn === 0 && !s.bio.length;
  // 大目标到期：三场最先打
  if (questDue(s, meta)) { const c = nextQuest(s, meta, heirs, cards, rng); if (c) { s.lastBig = absYear(s); add(c); } }
  if (first) { const c = draw(s, cards, rng, meta); if (c?.first) add(c); }
  add(worldNow(s, cards, meta, rng));
  // 弟子的末一回开春单独来，不占夏秋的案头
  // 拖过两年的那条线，开春没有别的事，也来一回（闭关、大事的年份夏秋都没空）
  if (!first) { const a = nextArc(s, meta, heirs, cards), late = !s.desk.length && a?.kind === 1 && a.i > 0 && a.late >= 2 && !NOT_SPRING.includes(a.c.id); if (a && (a.step === 'end' || late) && (!a.c.sea || a.c.sea.includes(0)) ) add(a.c, { arc: arcTag(s, a.id, a.step, heirs) }); }
  if (!first || !s.desk.length) add(s.desk.length ? yishiWait(s) : yishiCard(s, meta, heirs, rng)); // 接任的帖子八年里都出过了，就开年议事，案头不能空
  if (askNow(s, meta, heirs)) add(askCard(s, meta, heirs));
  openNext(s, meta, heirs, rng);
  return s;
}
// 春天排着的下一张；没有了返回 false
function openNext(s, meta, heirs, rng) {
  if (s.x < 100 && s.desk) s.desk = s.desk.filter((it) => it.done || it.card?.id !== 'ask'); // 这一春前头的事伤了修为：还差一点，不问闭关了
  const i = (s.desk || []).findIndex((it) => !it.done);
  if (i < 0) return false;
  if (s.desk[i].card?.wait) s.desk[i].card = yishiCard(s, meta, heirs, rng);
  s.phase = 'desk';
  openStory(s, i, meta, heirs);
  return true;
}

// 对头帖（rivals.js）：rs 'pre' 争座以前对家先找上门，'won' 赢了以后的下文，'lost' 输了以后的下文；
// rv 是哪一家，不写就是哪家都行（正文里的 {rival} 换成那家的名字）。一回论剑会前头一张、后头一张
export function rivalCard(s, meta, cards, rng = Math.random) {
  const S = meta.seat;
  if (!S || s.season < 1 || s.season > 2) return null;
  const list = (rs, id) => { const all = deckOf(cards).rival.filter((c) => c.rs === rs && (!c.rv || c.rv === id) && eligible(c, s, meta) && !cooled(c, s) && !dearCard(s, c)); const own = all.filter((c) => c.rv); return (own.length ? own : all).filter((c) => !c.sea || c.sea.includes(s.season)); }; // 配图是荷塘、红叶的，等到那一季再来
  const put = (rs, id, cause) => { const L0 = list(rs, id), Q = L0.filter((c) => c.req?.chose), L = Q.length ? Q : L0; if (!L.length) return null; // 接得上你那句批语的先来
    const at = (c) => s.lastAt?.[c.id] ?? -99, lo = Math.min(...L.map(at)), T = L.filter((c) => at(c) === lo), c = T[Math.floor(rng() * T.length)]; return { c: JSON.parse(JSON.stringify(c).replaceAll('{rival}', SECTS[id].name)), cause }; };
  const H = S.hist[S.hist.length - 1], now = absYear(s);
  if (H?.rid && S.tailN !== S.n && now - H.y === 1) {
    const ok = H.wins >= 2, r = put(ok ? 'won' : 'lost', H.rid, `去年冬天论剑会，${ok ? `赢了${H.rival}` : `输给了${H.rival}`}`);
    if (r) return { ...r, done: () => { S.tailN = S.n; } };
  }
  const left = seatLeft(s, meta);
  if (S.preN !== S.n && (left === 0 || (left === 1 && s.season === 2))) {
    const me = mySeat(meta), r = put('pre', S.rival, `${left ? '明年' : '今年'}冬天论剑会，${me === 1 ? `${SECTS[S.rival].name}要来争你的头一席` : `要跟${SECTS[S.rival].name}争第${cnNum(me - 1)}席`}`);
    if (r) return { ...r, done: () => { S.preN = S.n; } };
  }
  return null;
}

// 夏、秋：案头一件事，有时两件，件件亲手批（2026-12-24）
export const SECOND_P = 0.3; // 这一季还有第二件的机会
export const CHORE_P = [0.25, 0.5]; // 没有要紧事时，头一件、第二件是庶务的机会
export const DAILY_P = [0.15, 0.2]; // 是带弟子、下山这类日常的机会
// 有的一季没有要紧事，自己就过去了：你闭门练功，门里照常进出。一年最多一季；头一年没有
export const CALM_P = 0.4;
export const CALM_FROM = 8; // 在位久了：没有弟子、大事、江湖、对头、见底、急件，就一定自己过去
const calmOk = (s) => s.turn > 0 && !s.calmY && !ZERO_KEYS.some((k) => s.zero?.[k]);
export function openDesk(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  resetDesk(s, meta, heirs);
  const items = s.desk, add = deskAdd(s, meta, items), has = (c) => items.some((it) => it.card?.id === c.id);
  let max = rng() < SECOND_P ? 2 : 1; const full = () => items.length >= max; // 等不得的（江湖大事、大目标、见了底、拖大了的急件）可以多挤进一件
  const quiet = () => { s.calmY = s.calm = true; return s; };
  questSnap(s, meta, heirs);
  add(worldNow(s, cards, meta, rng));
  // 弟子主线、大目标（heart.js）
  const q = nextQuest(s, meta, heirs, cards, rng);
  if (q) { s.lastBig = absYear(s); add(q); }
  // 见了底：案头必有一张能补回来的帖子
  if (items.length < 2) {
    const k = ZERO_KEYS.find((z) => s.zero?.[z] && s.v[z] <= 0 && absYear(s) - (s.lowAt?.[z] ?? -99) > LOW_GAP);
    if (k && add(lowCard(s, cards, meta, k))) (s.lowAt ||= {})[k] = absYear(s);
  }
  while (items.length < 2 && (s.dueNext || []).length) items.push({ k: 'chore', ch: s.dueNext.shift(), done: null });
  // 弟子那条线开了头、又拖过一年的，往前提：先于对头帖，不叫安静的一季盖过去；拖过两年的，大事那几季也挤得进（盲玩：陆青的心愿十五年就够了，等到二十年末一回没来，憋屈）。夏秋一年最多提一回
  if (s.arcPushY !== absYear(s) && items.length < 2 && !(q && questOf(q.id)?.step === 'start')) {
    const a = nextArc(s, meta, heirs, cards);
    if (a && a.kind === 1 && a.i > 0 && a.late >= (full() ? 2 : 1) && add(a.c, { arc: arcTag(s, a.id, a.step, heirs) })) { s.arcPushY = absYear(s); s.lastBig = absYear(s); max = items.length; }
  }
  if (!full()) { const r = rivalCard(s, meta, cards, rng); if (r && add(r.c, { cause: r.cause, rival: true })) { r.done(); s.lastBig = absYear(s); } }
  if (!items.length && calmOk(s) && rng() < CALM_P) return quiet();
  const rich = () => { if (full()) return; const c = richCard(s, cards, meta, rng); if (c && add(c)) meta.richAt = absYear(s); };
  if (s.v.l >= RICH_HOT) rich(); // 库里真宽了，排在弟子的事前头；刚过线的，等案头有空
  if (!full() && !(q && questOf(q.id)?.step === 'start') && !items.some((it) => it.arc)) {
    const a = nextArc(s, meta, heirs, cards);
    if (a) { s.lastBig = absYear(s); add(a.c, { arc: arcTag(s, a.id, a.step, heirs) }); }
  }
  while (!full() && (s.backlog || []).length) add(s.backlog.shift());
  rich();
  if (!items.length && calmOk(s) && s.turn >= CALM_FROM) return quiet();
  const story = () => { for (let k = 0; k < 6; k++) { const c = draw(s, cards, rng, meta, items.filter((it) => it.card).map((it) => it.card.id), s.zero?.l && s.v.l <= 0 && !items.some((it) => it.card && bringsL(it.card)) ? { money: true } : dryYears(s) >= DRY_MORE && k === 0 ? { big: true } : null); if (c && (!c.first || (s.turn === 0 && !s.season)) && add(c)) return true; } return false; };
  const chore = () => { const { shown } = pickChores(s, meta, heirs, rng, chores, 1, 1); if (!shown.length) return false; items.push({ k: 'chore', ch: shown[0], done: null }); return true; };
  const daily = () => { const list = dailyPool(s, cards, meta).filter((c) => !has(c)); return list.length > 0 && add(pick(list, rng)); };
  for (let k = 0; k < 2 && !full(); k++) { const i = items.length ? 1 : 0, r = rng(); (r < CHORE_P[i] && chore()) || (r < CHORE_P[i] + DAILY_P[i] && daily()) || story() || chore(); }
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
// pre：这张卡已经先记过出过了，传 { was: 之前那次的年份 } 来判断 re
// 前任自己传位下山的，换掉说他死了的几句（words.js 的 PASS_TX）
const asPass = (meta, c) => (meta?.lastEnd === 'pass' && PASS_TX[c.id] ? JSON.parse(PASS_TX[c.id].reduce((t, [a, b]) => t.replaceAll(a, b), JSON.stringify(c))) : c);
const newFolk = (s, c) => {
  const M = s.worldAgain && c.world && NEXT_FOLK[c.world];
  if (!M) return c;
  const { again, ...rest } = c, x = JSON.parse(JSON.stringify(rest).replace(new RegExp(Object.keys(M).join('|'), 'g'), (n) => M[n]));
  return again ? { ...x, again } : x;
};
function dress(s, meta, c, pre = null) {
  c = newFolk(s, asPass(meta, c));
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
// 这张卡这一脉里出过（s.lastAt 有它：批过，跨代带着，旧存档本来就有），这回又出、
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
// 2026-12-22 庶务减半（作者批）：每季案头只摆两三件，挑有分量的；其余的小事不摆。
export const DESK_CHORES = [2, 3]; // 一季摆几件；头一季两件
export const DESK_THIRD = 0.5; // 摆第三件的机会
export const CHORE_BIG = 2; // 摆出来的庶务，名声、道心（正文没写灵石数目的，灵石也算）的小数加倍
export const CHORE_BIG_MAX = 3; // 三以内的才加倍
export const CHORE_D_MAX = 6; // 一季里亲手批庶务，道心最多长这么多（原 2）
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
// 挑几件庶务，填好人名。show 给了：返回 { shown, small }，shown 摆案头，small 不摆
export function pickChores(s, meta, heirs, rng, chores, n, show = null) {
  const ros = roster(s, meta, heirs);
  const recent = (s.choreRecent ||= []);
  const feng = fengOf(meta);
  fixMeta(meta);
  const ok0 = chores.filter((t) => (!t.s || t.s.includes(s.season)) && (!t.sea || t.sea === s.season) && (!t.realm || s.realm >= t.realm) && choreFits(s, meta, t, ros)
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
  const ok1 = ok0.filter((t) => !t.back && !(t.once && meta.choreOnce?.[t.id]) && (!hasOnceK(t) || avail(t).length));
  const ok2 = ok1.filter((t) => !tooDear(s, (t.opts || []).map((o) => choreFx(s, t, o)))), ok = ok2.length >= n ? ok2 : ok1;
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
    // 没名没姓的单人拜师：隔一年摆一回，中间那年归进小事（2026-12-22 盲玩：十年里来了八回，三句批语一个样）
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
const ANON_F = ['小翠', '二丫', '小莲', '秋菊', '冬梅', '招娣', '彩云', '小菊', '小芸', '麦穗', '枣花', '小葵', '翠竹', '红杏']; // 写给女弟子的（disSex: 'f'）；没写男女的也从里头抽。不用“阿”字打头的：跟阿蘅分不开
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
export const EMPTY_FX = { jing: { d: 1 }, ren: { d: 1 }, ying: { m: 1 }, yin: { d: 1, m: -1 } }; // 2026-12-24：原来精明灵石+1、仁厚弟子+1灵石−1，跟正文对不上（钟绳打个结凑合用，倒进了三十灵石）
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
  const who = it.ch.dis, t0 = who ? tieLv(s.aff[who]) : 0;
  const moved = stingy(s, o, runChore(s, it.ch, o, meta, heirs)), mv = who ? tieLv(s.aff[who]) - t0 : 0;
  if (freeKind(o)) owe(s);
  if (o.dao && s.dao) s.dao[o.dao] += (DAO_W[o.dao] || 1) * 0.4;
  addFeng(meta, o.dao, 1);
  if (it.ch.dis) s.seen[it.ch.dis] = true;
  s.yearSeals = (s.yearSeals || 0) + 1;
  const zw = s.v.p > 0 ? zeroWatch(s, null, meta) : '';
  it.done = { by: 'you', label: o.label, res: zw ? `${o.res || ''}\n${zw}` : o.res, moved, ...(mv ? { ties: { [who]: mv } } : {}) };
  (s.did ||= []).push({ q: s.season, title: short(it.ch.who) || it.ch.text, label: o.label, moved });
  return it.done;
}
// 庶务同理：写了灵石数目的，照写的收付
export const choreFx = (s, ch, o) => scaled(s, o.fx, SAYS_L.test(`${ch?.text || ''}${ch?.scene || ''}${o.label || ''}${o.res || ''}`), BIG_CHORE);
function runChore(s, ch, o, meta, heirs) {
  // 庶务养道心有个限度：一季里批庶务，道心最多长 CHORE_D_MAX
  const own = choreFx(s, ch, o);
  if (own.d > 0) { const room = Math.max(0, CHORE_D_MAX - (s.choreDGain || 0)); own.d = Math.min(own.d, room); s.choreDGain = (s.choreDGain || 0) + own.d; if (!own.d) delete own.d; }
  const moved = apply(s, own);
  billAdd(s, meta, o.label, moved.l);
  pEvAdd(s, o.label, moved.p, 'you', meta);
  if (ch.dis && o.aff) { s.aff[ch.dis] = clamp((s.aff[ch.dis] || 0) + o.aff, -4, 4); if (o.aff < 0) (s.affWhy ||= {})[ch.dis] = { y: s.turn, q: o.label }; }
  if (ch.dis && o.tx && meta && heirs) teach(s, meta, heirs, ch.dis, o.tx, s.log?.notes || []);
  if (o.up && meta) buildUp(s, meta, o.up);
  // 庶务的批语也能设记号、埋伏笔（和要事一样）
  if (o.set || o.unset) setFlags(s, o, 'you');
  if (o.seed && s.seeds) s.seeds[o.seed] = { at: absYear(s), label: o.label, gen: s.gen, who: short(ch.who), by: 'you' };
  if (meta && ch.once) (meta.choreOnce ||= {})[ch.id.replace(/_esc$/, '')] = true;
  // 人情账：写了 mark 的批语记一笔
  if (meta && o.mark && BOOK_KINDS.includes(o.mark)) bookAdd(s, meta, { who: o.of || ch.markWho || short(ch.who), kind: o.mark, id: ch.id.replace(/_esc$/, ''), v: ch.ver || 0, label: o.label, by: 'you' });
  if (meta && ch.backOf) {
    meta.bookDone = (meta.bookDone || 0) + 1;
    if (ch.backOf.kind !== '怨') s.bookDone = (s.bookDone || 0) + 1; // 遗命“还清人情”只算恩和诺
    chron(s, meta, `${ch.backOf.who}那笔${ch.backOf.kind}了结：你批“${o.label}”`);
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
// 打开一件庶务
export function openChore(s, i) {
  const it = s.desk?.[i];
  if (!it || it.k !== 'chore' || it.done) return null;
  s.choreIdx = i;
  s.revealed = !!it.seen;
  return it.ch;
}
export function closeChore(s) { s.choreIdx = null; s.revealed = false; }

// 管账的人：钱伯，告老以后是周账房。老存档里弟子当着执事的，换回账房
function checkSteward(s, meta) {
  // 2026-12-24 上一版的错：批了“卖地契、卖铜钟”这类，钱伯跟着告老了。不是你送他回乡的，请回来
  if (meta.qianGone && !s.flags?.c_qian_home && !meta.flags?.c_qian_home) {
    meta.qianGone = false;
    (meta.stewardXp ||= {}).qian = Math.max(meta.stewardXp.qian || 0, absYear(s) * STEW_XP * 2);
    s.steward = baseSteward(meta);
    s.bio = (s.bio || []).filter((b) => b.brief !== '钱伯告老还乡');
    meta.chron = (meta.chron || []).filter((x) => x.t !== '钱伯告老还乡');
  }
  const id = s.steward?.id;
  if (!['qian', 'zhou'].includes(id) || (id === 'qian' && meta.qianGone)) s.steward = baseSteward(meta);
}

// 打开一件要事
export function openStory(s, i, meta = null, heirs = null) {
  const it = s.desk[i];
  if (!it || it.k !== 'story' || it.done) return null;
  if (meta && heirs && it.card?.id === 'ask') { const c = askCard(s, meta, heirs, it.card.n || 0); delete it.card.more; Object.assign(it.card, c); }
  s.card = it.card;
  s.deskIdx = i;
  s.revealed = !!it.seen;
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

// 看完后果往下走：开春排着的下一张 → 挑宝贝 → 换季 → 入冬 → 论剑会 → 过年。返回结局键或 null
export function goOn(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.choreIdx = null;
  s.last = null;
  s.card = null;
  s.deskIdx = null;
  if (s.over) return s.over;
  if (s.baoPick) { s.phase = 'bao'; return null; }
  if (s.retreatPending) return shutYear(s, cards, meta, heirs, rng);
  // 开年议事：库里还有钱，能加价再办一样
  if (s.season === 0 && s.yiRest) { const c = yishiMore(s); if (c) s.desk.splice(s.desk.findIndex((it) => !it.done) < 0 ? s.desk.length : s.desk.findIndex((it) => !it.done), 0, { k: 'story', card: c, done: null }); }
  // 开年刚炼成了丹、养好了道心：说过“备齐了再来问”的，当场就来问
  if (s.season === 0 && s.askHold && !s.start && !s.desk.some((it) => it.card?.id === 'ask') && askNow(s, meta, heirs)) deskAdd(s, meta, s.desk)(askCard(s, meta, heirs));
  if (s.season === 0 && openNext(s, meta, heirs, rng)) return null;
  // 接位那天：枕头底下三样东西里挑一样
  if (s.start) { s.start = false; askBao(s, 'start', rng, true); s.phase = 'bao'; return null; }
  if (s.season >= 3) return wrapYear(s, cards, meta, heirs, rng);
  if (s.trialYear) return winter(s, cards, meta, heirs, rng);
  if (s.season > 0 && openRest(s, cards, meta, heirs)) return null; // 夏、秋：案头还有一件，接着批
  return nextQuarter(s, cards, meta, heirs, rng, chores);
}
// 开年议事：钱还够再办一样，可是不议了，直接往下走
export function yiDone(s, cards, meta, heirs, rng = Math.random, chores = CHORES) { s.yiRest = null; return goOn(s, cards, meta, heirs, rng, chores); }
// 案头剩下的那件还作不作数：头一件把他送走了、嫁了、没了，就不再摆他
export const stands = (s, it, cards, meta, heirs) => {
  if (it.k === 'chore') return !it.ch.dis || roster(s, meta, heirs).some((d) => d.id === it.ch.dis);
  if (waits(it) || it.card.world !== undefined || it.card.rival) return true;
  const raw = cards.find((c) => c.id === it.card.id);
  return !raw || eligible(raw, s, meta);
};
// 案头剩下的那件，直接打开
function openRest(s, cards, meta, heirs) {
  for (const it of s.desk || []) if (!it.done && !stands(s, it, cards, meta, heirs)) it.done = { by: 'no', label: '没来', res: '', moved: {} };
  const i = (s.desk || []).findIndex((it) => !it.done);
  if (i < 0) return false;
  s.phase = 'desk';
  if (s.desk[i].k === 'chore') openChore(s, i); else openStory(s, i, meta, heirs);
  return true;
}
// 闭门谢客：夏、秋这一季来的事一件不见，练一季功（修为满了就是温养）。已经批过一件的，这一季就不能关门了
export const SHUT_FAME = 2; // 推掉一件，名声掉多少（弟子、大事的帖子不算，过些日子再来；急件也不算，会拖大）
export const canShut = (s) => s.season > 0 && s.season < 3 && !(s.desk || []).some((it) => it.done || it.card?.world);
const waits = (it) => (it.k === 'chore' ? !!(it.ch.due && it.ch.esc) : isHeart(it.card.id) || !!it.card.raw);
export const shutFame = (s) => (baoAny(s, 'shutOk') ? 0 : SHUT_FAME * (s.desk || []).filter((it) => !it.done && !waits(it)).length);
export function shutDoor(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  s.shut = true;
  return nextQuarter(s, cards, meta, heirs, rng, chores);
}
export function nextQuarter(s, cards, meta, heirs, rng = Math.random, chores = CHORES) {
  if (endSeason(s, cards, meta, heirs, rng)) return s.over;
  if (s.season >= 2) return winter(s, cards, meta, heirs, rng);
  s.season += 1;
  openDesk(s, cards, meta, heirs, rng, chores);
  if (!s.calm) return s.over || null;
  // 没有要紧事的一季：上一季要是闭了门（was），跟着一起写在下一张案头上
  const was = s.recap;
  s.calm = false;
  s.shut = true;
  if (endSeason(s, cards, meta, heirs, rng)) return s.over;
  s.recap = { ...s.recap, calm: true, was };
  if (s.season >= 2) return winter(s, cards, meta, heirs, rng);
  s.season += 1;
  openDesk(s, cards, meta, heirs, rng, chores);
  return s.over || null;
}
// 入冬：不批事。轮到论剑会就去州城，不然直接过年
function winter(s, cards, meta, heirs, rng) {
  resetDesk(s, meta, heirs);
  s.fall = s.recap?.q === 2 ? s.recap : null; // 秋天闭门、没有要紧事：写在年底那一页
  s.season = 3;
  if (endSeason(s, cards, meta, heirs, rng)) return s.over;
  if (seatDue(s, meta)) { s.line = bestLine(s, meta, heirs); s.phase = 'bi'; return null; }
  return wrapYear(s, cards, meta, heirs, rng);
}
// 请客卿：当场付钱，只管这一回
export function hireGuest(s, meta, heirs = null) {
  const g = guestView(s, meta);
  if (!g || g.hired || s.v.l < g.price) return false;
  billAdd(s, meta, `请客卿${g.name}`, apply(s, { l: -g.price }).l);
  meta.seat.guest.hired = true;
  if (heirs) s.line = bestLine(s, meta, heirs); // 花钱请来的，连他一起重新排好
  return true;
}
// 付得起吗：写明价钱的批语（开年议事、大工程），库里不够就按不下去；别的批语可以欠，欠过 DEBT_MAX 才按不下去
export const canPay = (s, o, c = s.card) => { const l = (o?.raw ? o.fx?.l : okFx(s, c, o || {}).l) || 0; return l >= 0 || s.v.l + l >= (o.raw ? 0 : -DEBT_MAX); };
// 一张帖子里按得下去的几句；一句都付不起的，全放开（总得批一句）。渡劫的不拦
export function payable(s, c = s.card) {
  const ks = optKeys(c).filter((k) => optOf(c, k)), ok = s.trial ? ks : ks.filter((k) => canPay(s, optOf(c, k), c));
  return ok.length ? ok : ks;
}
export function chorePay(s, ch) {
  const ks = ch.opts.map((_, i) => i), ok = ks.filter((i) => { const l = choreFx(s, ch, ch.opts[i]).l || 0; return l >= 0 || s.v.l + l >= -DEBT_MAX; });
  return ok.length ? ok : ks;
}
// 论剑会：照排好的人开打
export function fightNow(s, meta, heirs, rng = Math.random) {
  const C = (s.contest = fight(s, meta, heirs, s.line, rng));
  C.moved = apply(s, bend(s, { ...C.gain }));
  billAdd(s, meta, '论剑会的彩头', C.moved.l);
  pEvAdd(s, '论剑会', C.moved.p, 'you', meta);
  const seat = C.to === C.from ? `守住了第${cnNum(C.to)}席` : C.to < C.from ? `坐到了第${cnNum(C.to)}席` : `退到了第${cnNum(C.to)}席`;
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `论剑会${C.ok ? '赢' : '输'}了${C.rival}，${C.dead ? '丢了末席' : seat}`, label: '', w: C.ok ? 2.6 : 1.6 });
  s.lastBig = absYear(s);
  s.phase = 'bir';
  return C;
}
// 看完输赢：除名、挑宝贝，或者过年
export function afterFight(s, cards, meta, heirs, rng = Math.random) {
  const C = s.contest;
  if (C?.dead) { s.phase = 'over'; return (s.over = 'm-0'); } // 除名：这一任当场就完，不过年
  if (C?.ok && !C.bao) { C.bao = true; askBao(s, 'win', rng); s.phase = 'bao'; return null; }
  return wrapYear(s, cards, meta, heirs, rng);
}
function wrapYear(s, cards, meta, heirs, rng) {
  endYear(s, meta, heirs, rng);
  s.phase = 'ledger';
  return s.over || null;
}

// ---------- 宝贝 ----------
export function askBao(s, why, rng, start = false) {
  const ids = rollBao(s, rng, 3, start, why === 'rise');
  s.baoPick = ids.length ? { why, ids } : null;
  return s.baoPick;
}
// 挑定一样。当场用掉的现在就见效，别的收进箱子。返回一句说明
export const BAO_MAX = 6; // 箱子里只放得下六样，满了要换一样出去
export const baoFull = (s, id) => !BAO[id]?.once && (s.bao || []).length >= BAO_MAX;
// 赎回来的那件不要了，转手卖掉（按当初押的价）
export function sellBack(s) {
  const P = s.baoPick;
  s.baoPick = null;
  if (!P?.back) return '';
  const e = apply(s, { l: P.back });
  billAdd(s, null, `${BAO[P.ids[0]].name}转手卖了`, e.l);
  return (s.flash = `${BAO[P.ids[0]].name}转手卖了：灵石+${(e.l || 0) * 10}。`);
}
export function takeBao(s, meta, heirs, id, drop = null) {
  const b = BAO[id];
  s.baoPick = null;
  if (b && baoFull(s, id)) { if (!s.bao.includes(drop)) return ''; s.bao = s.bao.filter((x) => x !== drop); }
  if (!b) return '';
  s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `得了${b.name}`, label: '', w: 0.9 });
  let say = '';
  if (b.once) {
    const N = b.now || {}, H = roster(s, meta, heirs);
    if (N.life) { s.lifePlus = (s.lifePlus || 0) + N.life; say = `寿元多了${cnP(N.life)}年`; }
    if (N.x) { const e = apply(s, { x: N.x }); say = `修为+${Math.round(e.x || 0)}`; }
    if (N.pill) { s.pills = Math.min(PILL_MAX, (s.pills || 0) + N.pill); say = '破境丹收好了'; }
    if (N.all) say = H.map((d) => growDis(meta, heirs, d.id, N.all)).filter(Boolean).join('；') || '门里没有内门弟子，灵芝分给了外门';
    if (N.rise) { const d = H.filter((x) => x.realm === 0).sort((a, c) => c.x - a.x)[0]; say = d ? growDis(meta, heirs, d.id, 100 - d.x) : '内门没有炼气的弟子，丹收进了丹房'; if (!d) s.pills = Math.min(PILL_MAX, (s.pills || 0) + 1); }
  } else (s.bao ||= []).push(id);
  s.flash = say ? `${b.name}：${say}。` : '';
  return s.flash;
}
// 弟子长修为：满一百升一境，最高金丹。返回一句话
export const DIS_CAP = 2;
export function growDis(meta, heirs, id, n) {
  const d = meta.dis?.[id], h = heirs[id];
  if (!d || !h) return '';
  const x0 = d.x, r0 = d.realm;
  d.x += n;
  if (d.x >= 100 && d.realm < DIS_CAP) { d.realm += 1; d.x = Math.min(60, d.x - 100); }
  d.x = clamp(Math.round(d.x * 10) / 10, 0, 100);
  return d.realm > r0 ? `${h.name}成了${REALMS[d.realm].name}` : Math.round(d.x - x0) ? `${h.name}修为${d.x > x0 ? '+' : '−'}${Math.abs(Math.round(d.x - x0))}` : '';
}
// 这句批语会不会动下回论剑会：写在批语底下，批之前就看得见
export const BUFF_MAX = 16;
const sg = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
export const doReal = (meta, D) => { const S = meta?.seat; if (!S || !(D?.buff || D?.foe)) return D; const f = (a, d) => clamp((a || 0) + d, -BUFF_MAX, BUFF_MAX) - (a || 0); return { ...D, ...(D.buff ? { buff: f(S.buff, D.buff) } : {}), ...(D.foe ? { foe: f(S.foeMod, D.foe) } : {}) }; }; // 封了顶的，只算真动的那些
export const doNote = (D) => [D?.buff ? `下回论剑会，上场的人战力各${sg(D.buff)}` : '', D?.foe ? `下回论剑会，对面三人战力各${sg(D.foe)}` : '', D?.guest ? '客卿白来助拳，不收钱' : ''].filter(Boolean).join('，');
// 开年议事批完另外办的事（yishi.js 的 do）。返回几句说明
function doOffer(s, meta, heirs, D, rng) {
  const out = [];
  if (D.dis) out.push(growDis(meta, heirs, D.dis, D.x));
  if (D.all) for (const d of roster(s, meta, heirs)) out.push(growDis(meta, heirs, d.id, Math.round(D.all * d.gift * DIS_RATE[d.realm] / DIS_RATE[0])));
  if (D.tie) { for (const d of roster(s, meta, heirs)) s.aff[d.id] = clamp((s.aff[d.id] || 0) + D.tie, -4, 4); out.push('内门弟子都跟你近了一层'); }
  if (D.pill) { s.pills = Math.min(PILL_MAX, (s.pills || 0) + D.pill); out.push('破境丹+1'); }
  // 论剑会前头的铺垫：自己这边涨多少、对面压下去多少，累着算，打完清零
  { const R = doReal(meta, D);
    if (D.buff && meta.seat) { meta.seat.buff = (meta.seat.buff || 0) + R.buff; out.push(R.buff ? doNote({ buff: R.buff }) : D.buff > 0 ? '下回论剑会，自己人练到头了，再练不涨' : '下回论剑会，自己人已经乱到底了，没有再掉'); }
    if (D.foe && meta.seat) { meta.seat.foeMod = (meta.seat.foeMod || 0) + R.foe; out.push(R.foe ? doNote({ foe: R.foe }) : D.foe < 0 ? '下回论剑会，对面压到底了，再压不动' : '下回论剑会，对面已经铆足了劲，没有再涨'); } }
  if (D.guest && meta.seat?.guest) { meta.seat.guest.hired = true; out.push(`${guestView(s, meta).n}答应来助拳，不收钱`); }
  if (D.shop) { meta.shop = (meta.shop || 0) + D.shop; out.push(`往后每季+${SHOP_IN * 10}灵石`); }
  if (D.tutor) { meta.tutor = absYear(s) + D.tutor; out.push(`${cnP(D.tutor)}年里弟子修为涨得快六成`); }
  if (D.work) { (s.works ||= []).push(D.work); meta.works = [...s.works]; s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `建成了${WORKS[D.work].name}`, label: '', w: 2.2 }); out.push(`${WORKS[D.work].name}：${WORKS[D.work].desc}`); }
  if (D.debt) (meta.debts ||= []).push({ due: absYear(s) + D.debt.y, l: D.debt.l });
  if (D.redeem && meta.pawn) {
    const P = meta.pawn;
    const full = P.id && (s.bao || []).length >= BAO_MAX;
    if (full) s.baoPick = { why: 'shu', ids: [P.id], back: P.l }; // 箱子满了：下一屏挑一样换出去
    else if (P.id) (s.bao ||= []).push(P.id);
    s.pawned = null;
    if (P.shop) meta.shop = (meta.shop || 0) + 1;
    out.push(full ? `${P.name}赎回来了，箱子里放不下，得换一样出去` : P.id ? `${P.name}回到了箱子里：${BAO[P.id].desc}` : P.shop ? `往后每季+${SHOP_IN * 10}灵石` : `${P.name}赎回来了`);
    meta.pawn = null;
  }
  if (D.rekind) { seatSetup(s, meta, rng, true); out.push(`下回论剑会，${meta.seat.kinds.map((k) => KINDS[k].name).join('、')}`); }
  if (D.bao) askBao(s, D.bao, rng);
  return out.filter(Boolean);
}

// 压着的事不老占案头：弟子的帖子头一回压，隔一年再来，再压隔三年、五年；大事的帖子压过两回，就不再等你（开头那张算知道了，准备那张算错过）
export const HOLD_ARC = [2, 6, 10];
// 这一季过完：算修为，结账。闭了门的，来的事一件件回掉。交代（s.recap）放在下一季案头顶上一行
export function endSeason(s, cards, meta, heirs, rng = Math.random) {
  s.choreIdx = null;
  const shut = !!s.shut, lose = shutFame(s), held = [], lapse = [];
  let no = 0;
  for (const it of s.desk || []) {
    if (it.done) continue;
    const off = (label, res, h = false) => { it.done = { by: 'no', label, res, moved: {}, held: h }; };
    const name = it.k === 'chore' ? short(it.ch.who) || it.ch.text : it.card.arc?.name || it.card.brief || it.card.hook || short(it.card.who);
    if (!waits(it)) { no += 1; off('没见', '你关着门，来人在门外站了一会儿，回去了。'); if (it.card) s.recent = [it.card.id, ...s.recent].slice(0, RECENT); continue; }
    if (it.k === 'chore') { off('压着', '急件，拖到下一季，事情大了。', true); (s.dueNext ||= []).push(it.ch.esc); held.push(name); continue; }
    // 弟子的主线帖、大目标的帖子：以后再摆上来（没记作出过）。弟子的帖子隔一季再来，别两季接着摆同一张
    const who = arcOf(it.card.id), Q = questOf(it.card.id), M = Q && meta.quest?.id === Q.id ? meta.quest : null;
    const n = ((s.heldN ||= {})[it.card.id] = (s.heldN[it.card.id] || 0) + 1);
    if (who) (s.arcSkip ||= {})[who] = deskNo(s) + HOLD_ARC[Math.min(n, HOLD_ARC.length) - 1];
    if (n >= 2 && M && Q.step === 'start') { M.told = true; off('定下了', '这件事你压过两回，人家把日子写在纸上，塞进了门缝。'); lapse.push(`${name}：两回没见，日子定下了`); }
    else if (n >= 2 && M && Q.step === 'prep') { M.p = Math.max(M.p, Q.i + 1); off('没顾上', '这件事压过两回，时候过了。'); lapse.push(`${name}：两回没见，来不及准备了`); }
    else { off('压着', '先压着，过些日子再来。', true); held.push(name); }
  }
  const m = no ? apply(s, { m: -lose }).m || 0 : 0;
  if (s.season > 0 && s.season < 3) s.steward.xp = (s.steward.xp || 0) + STEW_XP;
  const full = s.x >= 100 && !founderLocked(s) && (s.warm || 0) < WARM_MAX, warm = shut && full;
  if (full) s.warm = Math.min(WARM_MAX, (s.warm || 0) + (shut ? 1 : WARM_IDLE));
  s.seasonX = apply(s, { x: deskGain(s, meta) }).x || 0;
  const l0 = s.v.l;
  settleSeason(s, meta);
  s.recap = { q: s.season, no, m, held, lapse, x: s.seasonX, l: s.v.l - l0, shut, warm, short: s.flowShort || 0 };
  s.shut = false;
  return s.over || checkOver(s, null, meta);
}

// 闭关：夏秋两季不收帖子，只有门里的日常进出，入冬前出来渡劫
function shutYear(s, cards, meta, heirs, rng) {
  s.retreatPending = null;
  s.askHold = null;
  const R = { years: 1, from: s.age, before: snap(s) };
  if (endSeason(s, cards, meta, heirs, rng)) return s.over;
  s.retreating = true;
  s.act = 'close';
  for (const q of [1, 2]) {
    s.season = q;
    s.desk = [];
    s.steward.xp = (s.steward.xp || 0) + STEW_XP;
    settleSeason(s, meta);
    if (checkOver(s, null, meta)) break;
  }
  s.retreating = false;
  if (s.over) return s.over;
  R.after = snap(s);
  R.trial = s.x >= 100 && !founderLocked(s);
  R.bonus = R.trial ? skyFx(s) : 0;
  R.sky = R.trial && s.realm === REALMS.length - 1 ? skyAt(absYear(s), skyOf(s)).id : null;
  s.out = R;
  s.trialYear = true;
  s.desk = [];
  s.phase = 'out';
  return null;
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
  return winter(s, cards, meta, heirs, rng);
}
const short = (who) => String(who || '').split(' · ')[0];
const STEW_XP = 1.5; // 钱伯一季老一点：他自己那条线（st_qian_*）看这个数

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
const NO_PICK = ['ask', 'yishi'];
function notePick(s, meta, c, side, opt, by) {
  if (!meta || c.trial !== undefined || NO_PICK.includes(c.id)) return;
  (meta.picks ||= {})[c.id] = { k: side, ...(opt.like ? { like: opt.like } : {}), label: opt.label, y: absYear(s), g: s.gen, by };
}

// 讲道：弟子长修为
export const TEACH_MUL = 1.6;
function teach(s, meta, heirs, id, gain, notes) {
  const h = heirs[id];
  const d = meta.dis[id];
  if (!h || !d) return;
  const r0 = d.realm;
  growDis(meta, heirs, id, Math.round(gain * TEACH_MUL * (h.gift || 1) * (d.realm ? 0.7 : 1) * baoMul(s, 'teachMul')));
  if (d.realm > r0) notes.push(`${h.name}突破了，成了${REALMS[d.realm].name}。`);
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
  const pT = s.trial ? (opt.safe ? stepOdds : riskOdds)(s, s.trial.prep || {}, s.trial.step, s.trial.bonus || 0) : 1; // 渡劫这一关扛住的把握，照落印前纸上写的算
  const T = c.trial !== undefined ? s.trial : null, own = !!opt.fail && rng() >= p0; // own：批语本身没办成
  const pass = T ? !own && rng() < pT : null; // 渡劫：批语办成了，劫力也扛得住，才算过
  const failed = T ? !pass : own, bad = failed && !!opt.fail;
  if (opt.fail && c.trial === undefined && !opt.qk) s.sore = failed ? Math.min(SORE_MAX, (s.sore || 0) + 1) : 0;
  if (c.id === 'ask') s.askNo = opt.retreat ? 0 : (s.askNo || 0) + 1;
  if (opt.hold) s.askHold = { y: s.turn, warm: (s.warm || 0) >= WARM_MAX, ...askReady(s, meta, heirs) };
  const moved = apply(s, bad ? failFx(s, opt, c) : okFx(s, c, opt)), bill = billAdd(s, meta, opt.label, moved.l);
  const more = (e) => { if (!e.l) return; s.last.moved.l = (s.last.moved.l || 0) + e.l; if (bill.l) bill.l += e.l; else billAdd(s, meta, opt.label, e.l); }; // 批语以外又花的（药价、稳路的钱）
  pEvAdd(s, opt.label, moved.p, 'you', meta);
  if (!failed && c.trial === undefined) stingy(s, opt, moved, true);
  if (c.trial === undefined && !c.act && c.id !== 'ask' && freeKind(opt)) owe(s);
  const vein0 = veinOf(s), tieMv = {}; // tieMv：谁跟你近了几层、远了几层（后果页写出来；不看界面上写不出的那几层）
  for (const [who, n] of Object.entries((failed && opt.fail?.aff) || opt.aff || {})) { const a0 = s.aff[who] || 0; s.aff[who] = clamp(a0 + n, -4, 4); const mv = tieLv(s.aff[who]) - tieLv(a0); if (mv) tieMv[who] = mv; if (n < 0) (s.affWhy ||= {})[who] = { y: s.turn, q: opt.label }; }
  setFlags(s, opt, 'you');
  if (failed && opt.fail) setFlags(s, { ...opt.fail, label: opt.label }, 'you'); // 办砸了的记号：fail.set 添上，fail.unset 拿掉
  notePick(s, meta, c, side, opt, 'you');
  if (opt.d1 && s.qs?.d1 && meta?.dis?.[s.qs.d1.id]) { const D = meta.dis[s.qs.d1.id]; D.deeds = [...(D.deeds || []), { y: absYear(s), g: s.gen, brief: c.brief || '', label: opt.label }].slice(-3); }
  if (opt.dao && s.dao && opt.dao in s.dao) s.dao[opt.dao] += DAO_W[opt.dao] || 1;
  if (c.id !== 'ask') addFeng(meta, opt.dao, 1.5);
  if (opt.stewXp && s.steward) s.steward.xp = Math.max(0, (s.steward.xp || 0) + opt.stewXp);
  if (opt.stewOut && meta) stewardOut(s, meta);
  if (opt.up && meta) buildUp(s, meta, opt.up);
  if (!c.raw) markUsed(s, c);
  const npc0 = npcOf(c);
  if (npc0 && s.seen) s.seen[npc0] = true;
  s.card = null;
  s.last = { who: c.who, text: c.text, label: opt.label, after: afterText(T ? (pass ? opt.win || opt.after : opt.fail?.after || opt.lose || opt.after) : failed ? opt.fail.after : opt.after), risky: isRisky(opt), failed, rolled: !!opt.fail || !!T, moved, ...((L) => (L.length ? { full: L } : {}))(fullKeys(s, bad ? opt.fail?.fx : opt.fx, moved)), ...(Object.keys(tieMv).length ? { ties: tieMv } : {}), trial: c.trial !== undefined, ...(T ? { no: T.step, pass } : {}), ...(failed && c.trial === undefined ? { odds: p0, kind: opt.qk ? null : opt.kind || null, ...(opt.qk ? {} : { sore: s.sore }) } : {}), act: c.act || null, go: !!opt.go, next: sideOf(opt, failed, 'next') || null, ...(c.letter ? { letter: c.letter } : {}), ...(c.pages ? { pages: c.pages } : {}) };
  s.lpg = 0;
  if (s.bio && !c.raw) remember(s, c, opt, failed);
  aftermath(s, c, opt, meta, heirs);
  if (isHeart(c.id)) { const h = heartAfter(s, meta, heirs, c, opt, failed, 'you'); if (h) s.last.heart = h;
    if (h?.legacy?.now) { const g = apply(s, h.legacy.now); if (g.l) billAdd(s, meta, `余泽 · ${h.legacy.name}`, g.l); if (g.p) pEvAdd(s, `余泽 · ${h.legacy.name}`, g.p, 'you', meta); h.legacy.got = g; } }
  if (c.trial === undefined && !c.raw) addLater(s, meta, c, opt, failed, 'you');
  if (c.id === 'yishi') { yiSaid(meta, opt.yi, failed ? opt.fail.after : opt.after); s.yiN = (s.yiN || 0) + 1; s.yiRest = opt.yi === 'save' ? null : optKeys(c).map((k) => optOf(c, k)).filter((o) => o && o !== opt && o.yi !== 'save'); }
  // 开年议事：批完另外办的事（弟子长修为、开铺子、淘宝贝……）
  { const D = bad ? opt.fail.do : opt.do; if (D && meta) { if ((D.buff || D.foe) && meta.seat?.kinds) s.last.odd = powLine(s, meta, heirs).odds; const did = doOffer(s, meta, heirs, D, rng); if (did.length) s.last.did = did; } } // odd：铺垫之前论剑会有几成把握，后果页拿来比
  { const dv = Math.round((veinOf(s) - vein0) * VEIN_IN * 10); if (dv) s.last.did = [...(s.last.did || []), `往后每季${dv > 0 ? '+' : '−'}${Math.abs(dv)}灵石`]; }
  if (c.trial === undefined && c.id !== 'ask') (s.did ||= []).push({ q: s.season, title: c.brief || c.hook || short(c.who), label: opt.label, moved, failed });
  // 案头上的这件要事批完了
  const it = s.deskIdx != null ? s.desk?.[s.deskIdx] : null;
  if (it && !s.trial) {
    it.done = { by: 'you', label: opt.label, res: s.last.after, moved, failed };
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
    if (opt.pill && s.realm && (opt.fx?.l || 0) < 0) more(apply(s, { l: -Math.round(-opt.fx.l * PILL_REALM * s.realm) }));
  }

  if (s.trial) {
    // 稳妥的批语也只是把握大些：境界越高越难，准备齐了、闭关久了稳一点
    // 稳路另花库存的一成不到；险路把握低一截，过了道心更稳
    if (opt.safe) { const sc = safeCost(s); if (sc) more(apply(s, { l: -sc })); }
    if (pass) { s.trial.safe += 1; if (!opt.safe) { const e = apply(s, { d: RISK_D }); if (e.d) s.last.moved.d = (s.last.moved.d || 0) + e.d; s.lifePlus = (s.lifePlus || 0) + RISK_LIFE; s.last.life = RISK_LIFE; if (s.trial.step < 2 && s.trial.safe < 2) { const ups = nerveUps(s); if (Math.max(0, ...ups) >= 3) s.last.nerve = Math.min(...ups) >= 8 ? 10 : 5; s.trial.bonus = (s.trial.bonus || 0) + RISK_NEXT; } } }
    s.trial.step += 1;
    // 头两道都过了，成败已定：第三道不再渡（盲玩：过了两道还打第三道、败了盖“败”又飞升，自相矛盾）
    const skip = s.trial.step === 2 && s.trial.safe >= 2;
    if (s.trial.step < 3 && !skip) return null;
    const safe = s.trial.safe;
    const was = { realm: s.realm, x: s.x, sense: s.sense, lifePlus: s.lifePlus || 0, d: s.v.d }; // 结果写在第二页，翻到以前顶栏照这个画
    s.trial = null;
    s.warm = 0;
    delete s.flags.xa_guard;
    delete s.flags.xa_guardy;
    delete s.flags.xa_eyed;
    if (safe >= 2) {
      if (s.realm === REALMS.length - 1) {
        if (founderLocked(s)) return null;
        s.last.after = `${s.last.after || ''}\n\n${skip ? '两道劫都过了，第三道雷没再落下来。' : `三道劫过了${safe === 3 ? '三' : '两'}道。`}飞升已成。`;
        return (s.over = 'up');
      }
      s.last.was = was;
      const capOf = () => SENSE_START + s.realm * SENSE_PER_REALM + baoSum(s, 'sense'), g0 = { life: lifeOf(s), sense: capOf(), lv: bldCap(s) };
      s.realm += 1;
      s.x = 0;
      s.sense += SENSE_PER_REALM;
      s.flags['rose' + s.realm] = true;
      delete s.flags.jie_hurt;
      const dis = meta && heirs ? roster(s, meta, heirs).map((d) => growDis(meta, heirs, d.id, Math.round(RISE_DIS * d.gift * DIS_RATE[d.realm] / DIS_RATE[0]))).filter(Boolean) : [];
      s.news = { type: 'rise', realm: realm(s).name, life: lifeOf(s), gain: { life: [g0.life, lifeOf(s)], sense: [g0.sense, capOf()], lv: [g0.lv, bldCap(s)], dis } };
      askBao(s, 'rise', rng); // 破境的彩头
      // 界面照着列：得了什么（盲玩：破一回境，看不出得了什么）
      s.last.after = `${s.last.after}${PAGE}${skip ? '头两道劫都过了，第三道不必再渡。' : `三道劫过了${safe === 3 ? '三' : '两'}道。`}你成了${realm(s).name}。\n\n${RISE_NOTE[s.realm] ? RISE_NOTE[s.realm][(s.gen - 1) % 3] : ''}${founderLocked(s) ? '\n\n' + FOUNDER_NOTE : ''}`;

      s.log?.lines.push(['渡劫', `三道劫过了${safe === 3 ? '三' : '两'}道，你成了${realm(s).name}。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `渡劫成了${realm(s).name}`, label: '', w: 3, rise: true });
    } else if (safe === 1) {
      // 同一境界第二次失败：不死，伤得更重（作者 2026-12-16 拍板）
      const again = !!s.flags.jie_hurt;
      const yrs = baoAny(s, 'noHurt') ? 0 : HURT_YEARS[again ? 1 : 0];
      s.last.was = was;
      s.x = again ? 25 : 40;
      s.lifePlus = (s.lifePlus || 0) - yrs;
      const dm = apply(s, bend(s, { d: again ? -15 : -10 })).d || 0; // 箱里有白瓷瓶的只掉一半：页面写实扣的
      s.news = { type: 'hurt', yrs, d: -dm };
      s.flags.jie_hurt = true;
      s.last.after = `${s.last.after}${PAGE}三道劫只过了一道。${again ? `又一次。旧伤叠新伤，根基裂得更深，${yrs ? `折了${cnP(yrs)}年寿，` : '好在有回春丹，寿数没伤着，'}修为跌回两成半。` : `你没死，可伤了根基，${yrs ? `折了${cnP(yrs)}年寿，` : '好在有回春丹，寿数没伤着，'}修为跌回了四成。`}`;
      s.log?.lines.push(['渡劫', `三道劫只过了一道，重伤${yrs ? `，折寿${cnP(yrs)}年` : ''}。`]);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: '渡劫失败，重伤折寿', label: '', w: 2.5 });
    } else return (s.over = 'jie');
    return null;
  }
  const end = failed ? opt.fail.end : opt.end;
  if (end) return (s.over = end);
  // 这一句把灵石、名声、道心批到了 0：提醒接在后果后面，一眼看见
  { const zw = s.v.p > 0 ? zeroWatch(s, null, meta) : ''; if (zw && s.last) s.last.after = `${s.last.after || ''}\n\n${zw}`; }
  return checkOver(s, null, meta);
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
  const guards = roster(s, meta, heirs).filter((d) => d.tie >= 2).sort((a, b) => b.realm - a.realm || b.x - a.x);
  return {
    full: s.x >= 100,
    heart: s.v.d >= HEART_OK,
    pill: s.pills > 0,
    guard: !!(s.flags?.xa_guard || s.flags?.xa_guardy) || guards.length > 0,
    guardName: s.flags?.xa_guard ? '葛老' : s.flags?.xa_guardy ? '四个年轻弟子' : guards[0]?.name || '', // 花钱请了葛老守门的，护法就是葛老（盲玩：请了葛老，闭关页上写的却是阮迟）
  };
}
// 出关渡劫前选服不服破境丹（2026-12-20 作者：做成自己选）。
// 服：天雷那关有丹，可丹毒先扣道心，心魔那关按扣过的道心算；不服：丹留着，下回渡劫（比如飞升劫）再用
export function prepFor(s, meta, heirs, eat = true) {
  const p = prepState(s, meta, heirs);
  if (!p.pill) return { p, t: s };
  if (!eat) return { p: { ...p, pill: false, kept: true }, t: s };
  const t = { ...s, v: { ...s.v, d: Math.max(0, s.v.d + bend(s, { d: -PILL_TOX }).d) } };
  return { p: { ...p, heart: t.v.d >= HEART_OK }, t };
}
// 服或不服，三关过两关的把握（出关页、模拟用）
export const eatOdds = (s, meta, heirs, eat, bonus = 0, deck = null) => { const { p, t } = prepFor(s, meta, heirs, eat); return trialChance(t, p, bonus, deck, meta); };
// 现在去渡劫，三关过两关的把握（按稳妥的批语、一般的底数估）
// 每一关选了稳妥的批语，过关的把握
export const WARM = 0.02, WARM_MAX = 5, WARM_IDLE = 0.5; // 修为圆满还没闭关的，真气自己养着：平日一季算半回，闭门一季算一回。一回渡劫每关多两分把握，最多五回
export function stepOdds(s, prep, i, bonus = 0) {
  const ok = [prep.heart, prep.pill, prep.guard][i];
  const base = TRIAL_BASE - TRIAL_HARD * s.realm - (s.realm === REALMS.length - 1 ? ASCEND_HARD : 0) + baoSum(s, 'trial') + bonus + WARM * (s.warm || 0) + (ok ? PREP_BONUS : -0.06);
  const lean2 = i === 0 ? HEART_LEAN * lean(s.v.d, HEART_MID, 100 - HEART_MID) : i === 2 ? GUARD_LEAN * lean(s.v.p, 40) : 0.08 * lean(s.x, 50);
  // 温养过几季，每关把握各多一点
  // 飞升劫的底线压低：天时不好硬渡，真的过不去（2026-12-18：原底线 0.3，常人赶上雷厚也有两成，拉不开会算和不会算的人）
  return clamp(base + lean2, s.realm === REALMS.length - 1 ? ASCEND_FLOOR : 0.3, 0.96);
}
export const ASCEND_FLOOR = 0.12;
// 现在去渡劫，三关过两关的把握（假定每关都选稳妥的）
// 险路（没标稳妥的批语）的把握：比同一张帖子上的稳路低 RISK_GAP。稳路那句自己还要过一道的，连那一道一起算（原来只比劫力，那几张上险路只低半成）
const safeOwn = (s, c) => { const o = c && s.trial ? optKeys(c).map((k) => optOf(c, k)).find((x) => x?.safe) : null; return o?.fail ? odds(s, o) : 1; };
export const riskOdds = (s, prep, i, bonus = 0, c = s.card) => { const p = stepOdds(s, prep, i, bonus) * safeOwn(s, c); return clamp(p - RISK_GAP, Math.min(0.05, p / 2), 0.9); };
// 走险过了这一关，后头几关的把握真能多出多少：已经到顶的，不说“多一成”
export const nerveUps = (s) => { const T = s.trial, b = T?.bonus || 0, L = []; for (let i = (T?.step ?? 3) + 1; i < 3; i++) L.push(Math.round((stepOdds(s, T.prep || {}, i, b + RISK_NEXT) - stepOdds(s, T.prep || {}, i, b)) * 100)); return L; }; // 后头几关各多几分
// 稳路这一关要另花多少（内部单位）
export const safeCost = (s) => Math.round(Math.max(0, s.v.l) * SAFE_COST);
// 第 i 关稳路那句批语本身成的把握（劫卡上的稳路批语多半还要过一道判定，没成这关就不算过）。
// 按这一关可能抽到的劫卡、照 draw 的权重平均；不给 deck 就当 1（只看劫力）
export function safeOptOdds(s, prep, i, bonus = 0, deck = null, meta = {}) {
  if (!deck) return 1;
  const t = { ...s, trial: { step: i, safe: 0, bonus, prep } };
  const list = trialPool(t, deck, i, meta);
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
  billAdd(s, meta, '炼一颗破境丹', apply(s, { l: -c }).l);
  s.pills = (s.pills || 0) + 1;
  return true;
}
export function startTrial(s, prep, bonus = 0) {
  if (prep.pill) { s.pills -= 1; apply(s, bend(s, { d: -PILL_TOX })); }
  s.lastBig = absYear(s);
  s.trial = { step: 0, safe: 0, bonus, prep: { heart: prep.heart, pill: prep.pill, guard: prep.guard, kept: !!prep.kept } };
  s.trialYear = true;
}

// ---------- 年末的几条规矩（endYear 和顶上的数字说明共用） ----------
export const DAN_DROP = 0.1; // 丹房每层每年白得一颗破境丹的机会
const hasRelic = (s, k) => (s.relics || []).includes(k);
// 今年冬天有没有人来拜师：库里得有钱、门里不能冷清（PANIC_BELOW）；名声过 60 每年来，过 30 隔年来
// 观望期（watching）里人少也照样有人来
export function recruitRate(s) {
  if (s.v.l <= 0 || (s.v.p < PANIC_BELOW && !watching(s))) return 0;
  return clamp((s.v.m - REC_M0) / REC_SPAN, 0, REC_MAX) * (jingOf(s).rec ?? 1) * baoMul(s, 'recMul');
}
export const recruitNow = (s) => recruitRate(s) > 0;
// 拜师、下山算出来带零头。零头留到明年再算，不掷：顶上写每年几个，年底就是几个（盲玩 2026-12-25：写着每年+1，年底一算反倒少一个）
const pRest = (s) => s.pRest || { rec: 0.5, turn: 0.5 };
export const recruitPlan = (s) => Math.floor(recruitRate(s) + pRest(s).rec + 1e-9);
export const turnPlan = (s, meta) => Math.min(s.v.p, Math.floor(s.v.p * turnoverRate(s, meta) + pRest(s).turn + 1e-9));
// 每年学成、年老下山的比例：道心低走得多，山门、门规留人
export const turnDMul = (d) => (d < 30 ? TURN_DLOW : d > 70 ? TURN_DHIGH : 1);
export const FOUNDER_TURN = 0.85; // 第一代：老掌门留下的人念旧，走得慢一成半（2026-12-22：新玩家头一局别散得太快）
export const turnoverRate = (s, meta) => TURNOVER * turnDMul(s.v.d) * (s.v.m < FAME_LOW ? FAME_LOW_TURN : 1) * (1 - 0.15 * bldLv(meta, 'gate')) * baoMul(s, 'turnMul');
// 一年出岔子的机会：名声太低、席次高都招事；山门压事
// 事不过三：连着两年出过坏事，第三年放过去（2026-12-25 盲玩：“连着三年都是坏事，没得防”；原来十局里有一局头一代就碰上）
export const mishapRisk = (s, meta) => (baoAny(s, 'safe') || (s.misRun || 0) >= 2 ? 0 : clamp(0.15 + 0.014 * (SEATS - (s.seatN || SEATS)) + (jingOf(s).mis || 0) + (s.v.m < 20 ? 0.08 : 0) - 0.05 * bldLv(meta, 'gate'), 0, 0.6));
// 家大业大：库里过 HOARD（显示乘十），多出的每年花掉 HOARD_RATE
export const HOARD_RATE = 0.15; // 试过 0.2：常人四代内散 75%
export const hoardLoss = (l) => (l > HOARD ? Math.ceil((l - HOARD) * HOARD_RATE) : 0);
// 名声一年淡一点，往 fameHome 回
export const FAME_BACK = 0.3; // 名声跌到底子 FAME_GAP 点以下：每年回差距的这一成（至少1）
export const FAME_FADE = 0.12; // 名声高过底子的，每年淡掉高出部分的这一成（至少1）
export const FAME_GAP = 4;
export const fameDrift = (s) => { const fh = fameHome(s); return s.v.m > fh ? (baoAny(s, 'noFade') ? 0 : -Math.max(1, Math.round((s.v.m - fh) * FAME_FADE))) : s.v.m < fh - FAME_GAP ? Math.max(1, Math.floor((fh - s.v.m) * FAME_BACK)) : 0; };
// 某一类批语，眼下比平常多几成把握（和 odds 里的算法一样）
export const kindLean = (s, k) => (k === 'talk' ? tilt(s.v.m, 50) : k === 'money' ? tilt(s.v.l, 45) : k === 'people' ? tilt(s.v.p, 30) : k === 'mind' ? 0.04 * s.realm + tilt(s.v.d, 50) : k === 'fight' ? 0.08 * s.realm + 0.5 * tilt(s.x, 50) - 0.08 : 0);

// ---------- 顶上的数字：每年怎么变、眼下有什么好处坏处 ----------
// 只是照现在的样子往前推一年，不算你批帖子、随机的岔子。灵石用内部单位（一份十块），显示时再乘十。
const pct = (v) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
// 0.15 → 一成五，0.2 → 两成
const cnRate = (r) => { const t = Math.round(r * 100); const a = Math.floor(t / 10), b = Math.round((t % 10) / 5) * 5 === 5 ? '五' : ''; return `${a === 2 ? '两' : cnNum(a)}成${b}`; };
const ling = (v) => Math.round(v * 10);
// 灵石、名声、道心“降至0”那一行：到了 0 写期限
const zeroLine = (s, k, meta) => {
  const z = s.zero?.[k];
  if (z && s.v[k] <= 0 && s.phase === 'ledger' && s.over) return SAN_OF[k] === s.over ? `到了年底没${s.v[k] < 0 ? '还清' : '补回'}：换掌门` : '';
  if (z && s.v[k] <= 0) return ''; // 小窗头一行写着期限
  return k === 'l' && pawnOk(s, meta) ? '到了零又补不回来，先押一样东西，只有这一回。再到零就换掌门' : '到了零又补不回来，就要换掌门';
};
export const YI_RATE = 0.12, ZEI_RATE = 0.18; // 时疫年、闹贼年，没有丹房、山门的，年底少这么多
export function statInfo(s, meta, heirs = null) {
  const v = s.v;
  const flow = seasonFlow(s, meta);
  const net = Object.values(flow).reduce((a, b) => a + b, 0);
  const out = {};
  const yu = (k, parts) => { for (const e of legacyNow(s, meta)) if (e.k === k) parts.push({ name: `余泽 · ${e.name}`, perYear: e.v }); };
  // 危险的话离得近了才写（灵石 150、弟子 16、名声 25、道心 25 上下），平日的小窗只留两三句（作者 2026-12-24：字太多了）
  const low = (k, n, t) => (v[k] <= n ? t : '');
  const J = jingOf(s), bend = (t, k) => { const x = Math.round(kindLean(s, k) * 100); return Math.abs(x) >= 3 ? `${t}，把握${pct(x / 100)}` : ''; };
  {
    const parts = Object.entries(flow).filter(([, x]) => Math.abs(x) >= 0.05).map(([name, x]) => ({ name, perYear: x * 4 }));
    if (J.end === 'zei' && !bldLv(meta, 'gate') && v.l > 0) parts.push({ name: '年底失窃', perYear: -Math.round(v.l * ZEI_RATE) }); // 开春就定了的，算进去
    yu('l', parts);
    out.l = {
      now: v.l, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        net < 0 && v.l > 0 ? `照这样，还能撑${cnP(Math.floor(v.l / -net))}季` : '',
        low('l', 15, '发不出月例，当季就有人走'),
        bend('花钱办的事', 'money'),
        low('l', 15, zeroLine(s, 'l', meta)),
      ],
      how: '论剑会席次越高，份例越多。',
    };
  }
  {
    const rec = recruitPlan(s), gone = turnPlan(s, meta), parts = [];
    if (rec) parts.push({ name: '拜师', perYear: rec });
    if (gone) parts.push({ name: '学成、年老下山', perYear: -gone });
    if (panicN(s)) parts.push({ name: `人心惶惶（不到${PANIC_BELOW}人）`, perYear: -panicN(s) });
    if (J.end === 'yi' && !bldLv(meta, 'dan') && v.p > 0) parts.push({ name: '时疫', perYear: -Math.max(1, Math.round(v.p * YI_RATE)) });
    yu('p', parts);
    out.p = {
      now: v.p, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts,
      effects: [
        `每季要发${ling(-flow.月例)}灵石月例`,
        v.p < 100 ? '每多五个人，名声的底子高一点' : '',
        low('p', 16, `不足${cnNum(PANIC_BELOW)}人，没有人肯来拜师；走光了，门派当场散`),
        bend('叫弟子去办的事', 'people'),
      ],
      how: '名声越高，来拜师的越多。',
    };
  }
  {
    const fh = fameHome(s), dm = fameDrift(s), parts = dm ? [{ name: dm < 0 ? `日久淡忘，到${fh}止` : `慢慢回升，到${fh - FAME_GAP}止`, perYear: dm }] : [];
    yu('m', parts);
    out.m = {
      now: v.m, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts, none: parts.length ? '' : '今年不涨不落',
      effects: [
        `香火每季${ling(flow.香火)}灵石，${recruitPlan(s) ? `${s.phase === 'ledger' ? '明年' : '今年'}会来${cnP(recruitPlan(s))}个拜师的` : '没什么人来拜师'}`,
        low('m', 30, `低过${FAME_LOW}，香火少一半，人走得快`),
        bend('跟外头打交道的事', 'talk'),
        low('m', 25, zeroLine(s, 'm', meta)),
      ],
      how: '开坛讲道、赢论剑会，名声涨得多。',
    };
  }
  {
    const parts = [];
    yu('d', parts);
    out.d = {
      now: v.d, perYear: parts.reduce((a, b) => a + b.perYear, 0), parts, none: parts.length ? '' : '不自行涨落，只随批语变化',
      effects: [
        `到${HEART_OK}，渡劫心魔那关才稳${v.d >= HEART_OK ? '，眼下够了' : ''}`,
        low('d', 45, `低过30，弟子走得多；低过${D_LOW}，批什么都少半成把握`),
        bend('静心、守心的事', 'mind'),
        low('d', 25, zeroLine(s, 'd', meta)),
      ],
      how: '静坐、修桥、看病，道心涨得多。',
    };
  }
  {
    const full = s.x >= 100;
    const g = deskGain({ ...s, shut: false }, meta), g2 = deskGain({ ...s, shut: true }, meta), left = Math.max(0, 100 - s.x);
    out.x = {
      now: Math.floor(s.x), perYear: full ? 0 : g * 4, parts: full ? [] : [{ name: '平日修炼', perYear: g * 4 }], none: full ? '已经圆满，不再往上涨' : '',
      years: s.x >= 100 ? 0 : g > 0 ? Math.ceil(left / (g * 4)) : null,
      effects: full ? [
        ...(founderLocked(s) ? [] : [prepSay(s, meta), `每过一季，渡劫把握+${Math.round(WARM * WARM_IDLE * 100)}%，闭门+${Math.round(WARM * 100)}%，最多+${Math.round(WARM * WARM_MAX * 100)}%`]),
        ...(s.realm >= REALMS.length - 1 ? [skySay(s)] : []),
      ] : [
        `一季涨${rec1(g)}，闭门谢客那季涨${rec1(g2)}`,
        `满100，开春可以闭关渡劫。寿元还剩${cnP(Math.max(0, lifeLeft(s)))}年`,
        ...(s.x >= 60 && !founderLocked(s) ? [prepSay(s, meta)] : []),
        ...(s.realm >= REALMS.length - 1 ? [skySay(s)] : []),
      ].concat(((n, M, K) => (n <= 0 ? `神识用完了，开春回${cnP(K)}次，最多${cnP(M)}次` : n >= M ? `神识剩${cnP(n)}次，满了` : `神识剩${cnP(n)}次，最多${cnP(M)}次，开春回${cnP(K)}次`))(s.sense, SENSE_START + s.realm * SENSE_PER_REALM + baoSum(s, 'sense'), 1 + baoSum(s, 'sense'))),
      how: full ? '' : '道心高、修了藏经阁，涨得快。',
    };
  }
  return out;
}
const rec1 = (x) => (Math.round(x * 10) / 10).toString();
// 渡劫前能备的三样：快满了就在修为小窗里写出来，免得开春钱花完了才知道（盲玩）
const prepSay = (s, meta) => `渡劫先备三样：道心到${HEART_OK}，${(s.pills || 0) > 0 ? '破境丹有了' : `破境丹一颗，现炼${pillCost(meta, s) * 10}灵石`}，跟你亲近的弟子护法`;
// 背包：破境丹和传家之物
export function bagInfo(s, meta, heirs = null, deck = null) {
  const p = heirs ? prepState(s, meta, heirs) : { heart: s.v.d >= HEART_OK, pill: (s.pills || 0) > 0, guard: false };
  const withP = safeOptOdds(s, { ...p, pill: true }, 1, 0, deck, meta) * stepOdds(s, { ...p, pill: true }, 1);
  const noP = safeOptOdds(s, { ...p, pill: false }, 1, 0, deck, meta) * stepOdds(s, { ...p, pill: false }, 1);
  const pill = {
    n: s.pills || 0, cost: pillCost(meta, s),
    effects: [
      `渡劫时天雷那关服下：把握${Math.round(withP * 100)}%，没有丹${Math.round(noP * 100)}%`,
      `丹毒：服一颗，道心−${PILL_TOX}；渡劫前可以选不服`,
      `身上最多揣${PILL_MAX}颗；境界越高丹越贵`,
    ],
  };
  return { pill, relics: [], bao: (s.bao || []).filter((k) => BAO[k]).map((k) => ({ id: k, name: BAO[k].name, desc: BAO[k].desc, pic: BAO[k].pic })) };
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
// 弟子连着两年在掉、一年掉了四个以上、快到人心惶惶线、已经人心惶惶：钱伯提醒（同一代隔三年以上才再说，快到线、已过线各说一回）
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
    ? [...ev.top.map((e, i) => `${i && e.by === ev.top[0].by ? '' : e.by === 'stew' ? '执事批' : '你批'}“${e.label}”${one(out) && i === 0 ? '走了' : ''}${cnP(e.n)}人`), ...(ev.rest ? [`别的事${cnP(ev.rest)}人`] : [])].join('、')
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
    else if (k === 'loose') tips.push('门里的人要有人管：弟子的事多批几件'); // 只剩旧存档当年的账里还有这一项
    else if (k === 'mis') tips.push('出岔子走人的，山门修得越高就越少');
    else if (k === 'card') {
      const e = f.ev || {};
      tips.push(`${e.fYou ? `你批的“${e.fYou.label}”这类` : '批事时那些'}折人的批法，少挑几回`);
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
  { text: '两个执事为了一块灵田吵翻了，各拉一帮人，门里冷了好一阵。', fx: { p: -2, d: -4 } },
  { text: '有个卖假药的自称青崖弟子，骗了三个村子。人抓着了，上山的香客还是少了。', fx: { m: -6 } },
  { text: '伙房夜里走了水，烧掉半间柴房，熏黑了一面墙。', fx: { l: -7 } },
  { text: '外门两拨人在后山打了一架，断了一条胳膊，三个人没脸待下去。', fx: { p: -3, d: -2 } },
  { text: '山洪冲下来，梯田塌了一角，石头滚到了山门口。', fx: { l: -8 } },
  { text: '一个外门弟子在镇上赊了酒，打的是青崖的名号。', fx: { l: -4, m: -4 } },
];
// 这一年过完：拜师、下山、年景、岔子、弟子长进、欠账，然后长一岁。返回结局键或 null。
// 给“这一年”那页用的账都记在 s.yearView
export const DIS_RATE = [8, 5, 3.2]; // 弟子一年长的修为（再乘资质）：炼气、筑基、金丹
// 年终小景（nian.js）：过年那一页最后一句，照门里现在的样子挑。条件越具体越先挑；十五年里不重样
export function nianLine(s, meta, rng) {
  const seen = (meta.nianSeen ||= []);
  const fit = (n) => eligible(n, s, meta) && (!n.bao || (s.bao || []).includes(n.bao)) && (!n.work || (s.works || []).includes(n.work)) && (!n.jing || (s.jing === n.jing && jingOf(s) === JING[n.jing]))
    && (n.shop == null || (meta.shop || 0) >= n.shop) && (!n.seat || cmp(s.seatN || SEATS, n.seat)) && (n.bi == null || (!!s.contest && !!s.contest.ok === n.bi)) && (!n.first || (s.gen === 1 && s.turn === 0));
  const pool = NIAN.map((n, i) => ({ n, i })).filter((x) => !seen.includes(x.i) && fit(x.n));
  if (!pool.length) return '';
  const w = ({ n }) => (n.first ? 90 : n.bi != null ? 4 : n.jing ? 3 : n.bao || n.work || n.shop != null ? 1.6 : n.req || n.seat ? 1.4 : 0.6);
  let x = rng() * pool.reduce((a, p) => a + w(p), 0), got = pool[pool.length - 1];
  for (const p of pool) { x -= w(p); if (x < 0) { got = p; break; } }
  seen.push(got.i); if (seen.length > 15) seen.shift();
  return got.n.t;
}
export const disGrow = (s, meta, d) => DIS_RATE[d.realm] * d.gift * (jingOf(s).xMul ?? 1) * baoMul(s, 'disMul') * ((meta.tutor || 0) > absYear(s) ? 1.6 : 1);
export function endYear(s, meta, heirs, rng = Math.random) {
  const log = (s.log ||= { before: snap(s), lines: [], notes: [], why: {} });
  const why = (log.why ||= {});
  const J = jingOf(s);
  const Y = (s.yearView = { year: s.turn + 1, abs: absYear(s), age: s.age, jing: s.jing, flow: {}, did: s.did || [], pin: 0, pout: 0, fame: 0, grow: [], bad: [], good: [], contest: s.contest ? { ok: s.contest.ok, from: s.contest.from, to: s.contest.to, rival: s.contest.rival } : null });
  Y.flow = Object.fromEntries(Object.entries(log.flow || {}).filter(([, v]) => Math.abs(v) >= 0.05).map(([k, v]) => [k, Math.round(v * 10)]));
  // 库里见底，月例没发足：账上写实发的。每季不满一份的零头也归在月例里，“批事”才正好是批出来的数
  if (log.got != null) { let off = log.got * 10 - Object.values(Y.flow).reduce((a, b) => a + b, 0); for (const k of ['月例', '修缮', '香火']) if (off && Y.flow[k]) { const to = k === '香火' ? Math.max(0, Y.flow[k] + off) : Math.min(0, Y.flow[k] + off); off -= to - Y.flow[k]; if (to) Y.flow[k] = to; else delete Y.flow[k]; } }
  const odd = (k, l) => { if (l) Y.flow[k] = (Y.flow[k] || 0) + Math.round(l * 10); };
  // 拜师的人；人总会走：学成下山的、老了回乡的。两笔都照顶上写的数（recruitPlan、turnPlan），零头留到明年
  { const c = pRest(s), a = recruitPlan(s), b = turnPlan(s, meta);
    s.pRest = { rec: Math.min(1, recruitRate(s) + c.rec - a), turn: Math.min(1, s.v.p * turnoverRate(s, meta) + c.turn - b) };
    if (a) { const k = apply(s, { p: a }).p || 0; pTag(s, 'rec', k); Y.pin = k; }
    if (b) { const k = apply(s, { p: -b }).p || 0; pTag(s, 'turn', k); Y.pout = -k; } }
  // 人太少，人心惶惶：再走一批
  { const n = panicN(s); if (n) { pTag(s, 'panic', apply(s, { p: -n }).p); Y.bad.push(`门里只剩${cnP(s.v.p + n)}个人，冷冷清清，又有${cnP(n)}个弟子收拾行李下了山。`); } }
  // 名声往底子上靠；已经见底、正在限期里的，不会自己回升
  { const dm = fameDrift(s); if (dm && !(dm > 0 && s.zero?.m && s.v.m <= 0)) Y.fame = apply(s, { m: dm }).m || 0; }
  // 坏年景年底那一下
  if (J.end) {
    if (bldLv(meta, J.no) > 0) Y.good.push(J.end === 'yi' ? '时疫传到山门口，丹房连熬了一个月的药，门里一个也没病倒。' : '贼摸到山门口，看见石门和守夜的灯，绕着走了。');
    else if (J.end === 'yi') { const n = Math.max(1, Math.round(s.v.p * YI_RATE)); const e = apply(s, { p: -n }).p || 0; pTag(s, 'mis', e); Y.bad.push(`时疫上了山，没有丹房，药要去镇上排队买。${cnP(-e)}个弟子没熬过冬天。`); }
    else { const n = Math.round(Math.max(0, s.v.l) * ZEI_RATE); if (n) { apply(s, { l: -n }); odd('失窃', -n); } Y.bad.push(n ? `腊月里进了贼，没有山门拦着，库里丢了${n * 10}灵石。` : '腊月里进了贼，库里空空，贼走的时候把门带上了。'); }
  }
  // 岔子：山门越高越少
  if (!s.trialYear && !s.steady && rng() < mishapRisk(s, meta)) {
    const mis = (meta.misSeen ||= []), m = R(rng, MISHAPS.filter((x) => !mis.includes(x.text.slice(0, 6)))); // 最近五回出过的先不出（盲玩：山洪塌田一字不差出了三回）
    mis.push(m.text.slice(0, 6)); if (mis.length > 5) mis.shift();
    const e = apply(s, bend(s, { ...m.fx, ...(m.fx.l ? { l: Math.round(m.fx.l * wealthMul(s)) } : {}) }));
    pTag(s, 'mis', e.p);
    odd('岔子', e.l);
    Y.bad.push({ t: m.text, moved: e });
  }
  s.misRun = Y.bad.length ? (s.misRun || 0) + 1 : 0;
  // 借出去的钱到期
  for (const d of (meta.debts || []).filter((x) => x.due <= absYear(s))) { odd('药铺还钱', apply(s, { l: d.l }).l); Y.good.push(`药铺掌柜上山还钱，连本带利${d.l * 10}灵石，一文不少。`); }
  meta.debts = (meta.debts || []).filter((x) => x.due > absYear(s));
  const dn = bldLv(meta, 'dan');
  if (dn && (s.pills || 0) < PILL_MAX && rng() < DAN_DROP * dn) { s.pills = (s.pills || 0) + 1; Y.good.push('丹房今年出了一颗破境丹。'); }
  // 门风慢慢淡
  for (const k of Object.keys(meta.feng || {})) meta.feng[k] *= 0.9;
  // 门史：这一年最要紧的一件
  const yb = (s.bio || []).filter((b) => b.t === s.turn).sort((a, b) => b.w - a.w)[0];
  if (yb) chron(s, meta, `${yb.who && !chronSelf(s, yb) ? yb.who + '：' : ''}${yb.brief}${yb.label ? `，批“${yb.label}”` : ''}`);
  // 内门弟子：长一岁，长修为
  for (const d of roster(s, meta, heirs)) {
    const D = meta.dis[d.id];
    D.age += 1;
    if (D.age >= REALMS[d.realm].life) {
      D.dead = D.gone = true;
      s.flags['c_' + d.id + '_dead'] = true;
      const say = dieText(d.id) ? `${d.name}寿元尽了，${cnNum(D.age)}岁。${dieText(d.id)}` : `${d.name}寿元尽了，${cnNum(D.age)}岁，走得很安静。`;
      log.notes.push(say); (log.big ||= []).push(say);
      s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `送走了${d.name}`, label: '', w: 2 });
      continue;
    }
    if (d.realm >= DIS_CAP && d.x >= 100) continue;
    growDis(meta, heirs, d.id, disGrow(s, meta, d));
    Y.grow.push({ id: d.id, name: d.name, x0: d.x, r0: d.realm, x: D.x, r: D.realm });
    if (D.realm > d.realm) s.bio?.push({ t: s.turn, age: s.age, who: '', brief: `${d.name}成了${REALMS[D.realm].name}`, label: '', w: 1.8 });
    if (waitsBye(s, meta, d.id, s.aff[d.id])) log.notes.push(`${d.name}有些日子没跟你说话了，像是有事要讲。`); // 辞行帖下一季就到（heart.js）
    else if ((s.aff[d.id] || 0) <= -3) { D.gone = true; D.goneGen = s.gen; log.notes.push(goneText(d.id) || `${d.name}心寒了，留了封信，下山去了。`); }
  }
  // 余泽：弟子主线、大目标留下来的，每年给一点（heart.js）
  { const L = legacyNow(s, meta); if (L.length) { const fx = {}; for (const e of L) fx[e.k] = (fx[e.k] || 0) + e.v; const e = apply(s, fx); if (e.p) pTag(s, 'yu', e.p); odd('余泽', e.l); log.legacy = { list: L.map((x) => ({ name: x.name, k: x.k, v: x.v, line: x.line })), moved: e }; Y.legacy = log.legacy.list; } }
  peopleWarn(s, log, why, false, meta);
  settleBook(s, meta, log);
  settleLater(s, meta, log);
  { const P = pawnSave(s, meta, log); if (P) { odd('当铺', P.l); Y.bad.push({ t: P.t, moved: { l: P.l }, pawn: 1 }); } }
  Y.nian = nianLine(s, meta, rng);
  s.turn += 1;
  s.age += 1;
  log.after = snap(s);
  Y.before = log.before;
  Y.after = log.after;
  // 剩下的就是这一年批事进出的（盖房、开铺、请客卿都算），全写上，合计才对得上
  { const rest = (log.after.l - log.before.l) * 10 - Object.values(Y.flow).reduce((a, b) => a + b, 0); if (Math.round(rest)) Y.flow['批事'] = Math.round(rest); }
  s.card = null;
  if (checkOver(s, s.turn - 1, meta)) {
    if (s.over !== 'san') {
      const w = s.zero?.[ZERO_KEYS.find((k) => SAN_OF[k] === s.over)]?.text; // 已经到头了，那句“今年年底前补回来”就不用再念
      log.notes = log.notes.filter((t) => t !== w);
      log.notes.push(SAN_NOTE[s.over](s));
    }
  } else if (s.age >= lifeOf(s)) s.over = 'old';
  Y.notes = log.notes.slice();
  Y.later = (log.later || []).slice();
  s.did = [];
  s.recap = null;
  return s.over || null;
}

// ---------- 这一代的目标 ----------
export function goalOptions(s, meta, heirs) {
  const R2 = REALMS[s.realm + 1];
  const p = Math.ceil((s.v.p + 12) / 5) * 5;
  const l = Math.ceil((s.v.l + 50) / 10) * 10;
  const m = Math.min(95, Math.ceil((s.v.m + 20) / 5) * 5);
  const list = [];
  if (R2) list.push({ id: 'realm', name: `寿尽前修成${R2.name}`, desc: `你现在是${realm(s).name}，寿元${lifeOf(s)}`, target: s.realm + 1 });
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
// 快版不出遗命：换代越快越好
export function willOptions() { return []; }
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
  const lvl = (d) => d.realm * 1000 + d.x, top = Math.max(0, ...ros.map(lvl));
  const list = ros.filter((d) => d.tie > -3).map((d) => {
    const h = heirs[d.id];
    const drop = s.tieDrop?.[d.id];
    const why = drop && s.turn - drop.t <= 5 ? `这些年你没怎么带${she(d.id)}，生分了些` : '';
    return { id: d.id, dao: h.dao, name: d.name, title: d.title, desc: d.desc, age: d.age, realm: d.realm, x: d.x, fx: { ...h.fx, d: (h.fx.d || 0) + clamp(d.tie * 3, -9, 9) }, aff: d.tie, why: whyHeir(d, lvl(d) >= top), drop: why };
  });
  list.sort((a, b) => b.aff - a.aff || b.realm - a.realm || b.x - a.x);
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
function whyHeir(d, top) {
  if (d.tie >= 3) return '最信你，你也最信得过';
  if (d.realm >= 1) return top ? '修为在门里拔尖' : `修为到了${REALMS[d.realm].name}，镇得住场面`;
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
  pass: '{prev}走的那天没有惊动人，只在案上留了一张单子，写着哪间屋子漏雨、哪个弟子怕黑。{heir}站在空屋子里，把单子从头看到尾，折好，收进怀里。',
  old: '{prev}的灵位摆上去那天，香灰落了一桌。{heir}把掌门令供在案上，跪下磕了头，才又双手捧起来。钱伯在边上看着，说：“这就算接过了。”{heir}起身时膝盖上沾着香灰，没拍。',
  stone: '石室的门是钱伯叫人撬开的。{prev}还坐着，背挺得很直，灯早干了。{heir}捧着掌门令，在蒲团前头跪了一会儿，退出来的时候，把门口那双鞋摆正了。',
  jie: '青崖顶上的焦土还冒着烟，{prev}没有下来。{heir}捧着掌门令跪在焦土边上，山顶的风把灰吹进了每个人的眼睛，没有人抬手去擦。',
  mo: '{prev}进禁地那天没有回头。{heir}把掌门令放在石缝外的一块石头上，跪下磕了头，才又捧起来。起身的时候，看见石头上还有{prev}的一个手印。',
  up: '{prev}飞升那天照下来的光，把青石板晒得发烫。{heir}捧着掌门令，跪在空了的蒲团前头，满山的人都抬头看天，只有钱伯看着{heir}。',
};
export function handoverScene(meta, heirName, heirId = null, took = false) {
  const stone = !!(meta.history || []).slice(-1)[0]?.stone;
  const t = ((took && HANDOVER_TOOK[stone ? 'stone' : meta.lastEnd]) || (stone ? HANDOVER_STONE : HANDOVER_K[meta.lastEnd] || HANDOVER[meta.lastEnd] || HANDOVER_ELSE)).replaceAll('钱伯', stewardAt(meta, heirId, heirName));
  return t.replaceAll('{heir}', heirName).replaceAll('{prevEnd}', PREV_END_K[meta.lastEnd] || PREV_END[meta.lastEnd] || '走了').replaceAll('{prev}', prevName(meta));
}
// 交接清单：人情账、还开着的故事线、账房、家底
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
// 交接时管账的人：钱伯，钱伯过世后是钱禄，告老、回乡后是周账房
// （同 main.js 的 T() 换名：c_qian_dead → 钱禄，c_qian_retired / c_qian_home → 周账房）
export function stewardAt(meta, heirId = null, heirName = null) {
  const st = meta.steward || {};
  const f = meta.flags || {};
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

// 断炊那年押给当铺的：最后得的那件宝贝；没有宝贝押铺子；都没有，押祖师堂的旧物。以后开年议事能赎（yishi.js 的 shu）
// bag：在位的时候押手里的（s），交了令以后押家底里的（meta）
function pawnOff(meta, bag = meta) {
  const id = (bag.bao || []).slice(-1)[0];
  if (id && BAO[id]) { bag.bao = bag.bao.slice(0, -1); return { id, name: BAO[id].name, l: PAWN_L.bao }; }
  if (meta.shop) { meta.shop -= 1; return { shop: 1, name: '山下的一间铺子', l: PAWN_L.shop }; }
  const n = meta.pawnN = (meta.pawnN || 0) + 1;
  const [name, back] = PAWN_OLD[(n - 1) % PAWN_OLD.length];
  return { name, back, l: PAWN_L.old };
}
// 一代结束：记入族谱，把该传的东西传下去。门散了，这一脉就断了。
export function close(s, meta, cands, rand = Math.random) {
  fixMeta(meta);
  const prev0 = prevName(meta), prevEnd0 = meta.lastEnd ? PREV_END[meta.lastEnd] || '走了' : '坐化了';
  const goals = (s.goals || []).filter((g) => g.done).map((g) => g.name);
  const life = (s.bio || []).slice().sort((a, b) => b.w - a.w).slice(0, 6).sort((a, b) => a.t - b.t || a.age - b.age);
  meta.history.push({ seat: s.seatN || SEATS, gen: s.gen, name: s.heir.name, years: s.turn, end: s.over, realm: s.realm, age: s.age, goals, dao: topDao(s), life, ...(s.over === 'old' && s.inStone ? { stone: 1 } : {}) });
  meta.gens = meta.history.length;
  // 当过掌门的亲传弟子，往后不再进名册（新弟子 id 不在 NPC 表里时也算：除了开山的 you 和外门 o…）
  if (NPC_IDS.includes(s.heir.id) || (s.heir.id !== 'you' && !String(s.heir.id).startsWith('o'))) meta.served.push(s.heir.id);
  meta.used = { ...s.used };
  meta.flags = Object.fromEntries(Object.keys(s.flags).filter((f) => CARRY.includes(f) || f.startsWith('c_')).map((f) => [f, true]));
  if (s.flags.lm_split && !s.flags.c_lm_half && !s.flags.c_lm_whole) meta.flags.c_lm_part = true;
  meta.lastEnd = s.over;
  // 换代是青崖最虚的时候：老掌门怎么走的，决定多少人留下；人太少就撑不起门户
  const keep = KEEP[s.over] ?? 0.7;
  let p2 = Math.max(0, Math.round(s.v.p * keep));
  // 分家：有长老不服，带着自己的人另立门户。门里有和你亲近、压得住的弟子，有门规，就少些
  meta.splitN = 0;
  if (isSan(s.over)) p2 = 0; // 门散了：人也都走了
  if (!isSan(s.over) && s.over !== 'up' && p2 > 0) {
    const inner = (cands || []).filter((c) => !c.outer && !String(c.id).startsWith('o'));
    const best = inner.length ? Math.max(...inner.map((c) => c.aff ?? 0)) : -9;
    const odds = splitOdds(s, best);
    meta.splitOdds = odds;
    if (rand() < odds) { const n = Math.round(p2 * (SPLIT_CUT[0] + rand() * (SPLIT_CUT[1] - SPLIT_CUT[0]))); p2 = Math.max(0, p2 - n); meta.splitN = n; }
  }
  meta.sect = { l: Math.round(Math.max(0, s.v.l) * (s.over === 'pass' ? PASS_L : SECT_L)), p: Math.max(1, p2), m: s.v.m, pills: Math.min(PILL_PASS, s.pills || 0), realm: s.realm };
  meta.lost = Math.max(0, s.v.p - p2); // 含分家走的（meta.splitN）
  meta.fallen = isSan(s.over); // 只有弟子走光才散；人剩得少，下面有保底（作者 2026-12-24）
  meta.clock = (meta.clock || 0) + s.turn;
  meta.seeds = { ...(s.seeds || {}) };
  meta.relics = [...(s.relics || [])];
  meta.bao = [...(s.bao || [])];
  if (baoAny(s, 'keep') && !isSan(s.over)) { p2 = Math.max(p2, s.v.p); meta.sect.p = Math.max(1, p2); meta.lost = 0; meta.splitN = 0; meta.fallen = false; }
  // 活路：断炊押掉一样东西；库里、人、名声不够的补到底数。补了什么记在 meta.aid，下一页写明白
  meta.aid = null;
  if (!meta.fallen) {
    const aid = {};
    if (s.over === 'l-0') { if (meta.pawn) aid.gone = meta.pawn.name; meta.pawn = pawnOff(meta); meta.sect.l = Math.max(meta.sect.l, meta.pawn.l); aid.pawn = meta.pawn.name; if (s.pawnN) aid.again = 1; }
    else if (meta.sect.l < HEIR_L) { aid.l = 1; aid.left = meta.sect.l; meta.sect.l = HEIR_L; }
    if (s.v.l < 0) aid.debt = -s.v.l;
    if (meta.sect.p < HEIR_P) { aid.p = HEIR_P - meta.sect.p; meta.sect.p = HEIR_P; }
    if (meta.sect.m < HEIR_M) { meta.sect.m = HEIR_M; aid.m = 1; }
    if (Object.keys(aid).length) meta.aid = aid;
  }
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
