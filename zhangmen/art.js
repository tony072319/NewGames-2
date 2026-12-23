import { special } from './scroll.js';
// 画：作者用 ChatGPT 画的素材（ChatGPT掌门美术素材/），压成 webp 放在 art/ 里。
// 这里只管“哪张帖子配哪张画”。生成脚本：tools/make-art.py
const A = (k) => `art/${k}.webp`;

// 有专门画的帖子
const OWN = new Set(('heng_wed mutiny_hint peach shen_grudge shen_return shen_travel injury jie_enemy jie_heart jie_heart2 jie_thunder jie_thunder2 ' +
  'fox fox_gen lamp lamp2 lamp3 monk genius genius2 lu_sword man_ask rain runaway demon ghost meditate mother pill_big trance ' +
  'loan_due market pills_sell plague scorn storyteller drought harvest mine poor rich tax council heir tianyan ty_peace ty_war ty_war_b').split(' '));
const ALIAS = { open: 'story-1', open2: 'legacy-6', inherit: 'home-06' };

// 名字 → 立绘
export const FACE = { 钱伯: 'qian', 钱禄: 'qian', 周账房: 'zhou', 阿蘅: 'heng', 陆青: 'lu', 小满: 'man', 沈砚: 'shen', 松月: 'song', 谢孤: 'xie' };

// 字里有什么，就配什么画。前面的先认。（只看帖子的字，说话人的名字不算：钱伯、周账房不能决定画什么）
const KEYS = [
  [/老掌门|坐化|咽气|临终|灵堂|出殡|下葬/, ['legacy-1', 'story-1']],
  [/传位|接班|继任|新掌门/, ['legacy-3', 'legacy-6']],
  [/飞升|仙人|天阶|仙阙|云海/, ['secret-36', 'realm-4']],
  [/寺|僧|鬼|魂火|闹鬼/, ['dream-45', 'monk']],
  [/魔|血衣|血|心魔|走火/, ['dream-46', 'dream-44', 'trial-2']],
  [/山匪|匪|劫道|劫了|劫掠|劫镖|打劫/, ['fate-29']],
  [/天衍|围山|兵|打上门|踢馆|比武|比试/, ['ty_war', 'world-3', 'hall-08']],
  [/雷|渡劫|天劫|劫雷/, ['realm-3', 'trial-3']],
  [/狐/, ['secret-32', 'fox']],
  [/灵脉|矿/, ['secret-31', 'mine']],
  [/秘境|洞府|残碑|古阵/, ['secret-34', 'realm-1', 'secret-35']],
  [/梦|幻|心境/, ['dream-43', 'dream-47', 'dream-48']],
  [/大雪|下雪|落雪|雪夜|积雪|冻住|结冰|冰封|寒冬|入冬|冬天/, ['wild-17', 'season-4', 'seasons-4']],
  [/坟|冢|祭|清明|中元|灵位|头七|上香/, ['hall-11', 'legacy-1', 'hall-4']],
  [/祖师/, ['legacy-4', 'hall-4']],
  [/炼丹|丹炉|丹房|丹药|丹方|药材|炉/, ['hall-3', 'story-6', 'build-2']],
  [/说书/, ['town-4', 'storyteller']],
  [/藏经|经书|抄书|书册|书房|(?<![说战])书(?![信吏生])/, ['hall-2', 'build-5']],
  [/讲道|早课|晚课|功课|学堂|塾/, ['hall-09', 'story-5', 'hall-1']],
  [/演武|剑|刀|切磋|练功/, ['hall-08', 'lu_sword']],
  [/长老|议事|联名/, ['hall-10', 'council']],
  [/钟|鼓/, ['hall-07']],
  [/书信|家书|来信|寄信|送信|信使|信鸽|鸽|信件|一封信/, ['memory-37', 'hall-12', 'mother']],
  [/病|伤|药|疫|大夫/, ['home-05', 'memory-41', 'plague']],
  [/喜事|喜酒|喜帖|婚|成亲|出嫁|嫁|娶|亲事|媒/, ['fate-25']],
  [/流民|逃荒|乞|饥/, ['story-3', 'fate-29']],
  [/洪|水淹|决堤/, ['road-22', 'fate-27']],
  [/漏|瓦|屋顶|雨/, ['story-4', 'fate-27', 'season-2']],
  [/旱|灵田|田地|农田|田埂|耕|犁|种田|稻|秋收|粮车/, ['drought', 'town-1', 'build-10', 'harvest']],
  [/桂花糕|糕|点心/, ['memory-38', 'story-2']],
  [/灶|伙房|饭|粥|米|面条|面粉|斋堂/, ['home-02', 'home-03', 'poor']],
  [/账|欠|债|算盘|月例|工钱/, ['memory-39', 'home-06', 'loan_due']],
  [/灵石|银|钱|当铺|典当/, ['rich', 'memory-39', 'world-1']],
  [/集市|市集|赶集|坊市|店铺|铺子|商人|商号|掌柜|货郎/, ['world-1', 'town-3', 'market']],
  [/官|县|衙|税|差役|捕/, ['world-3', 'tax', 'road-23']],
  [/镖|驿|商队|远行|下山|游历/, ['road-20', 'road-19', 'world-6', 'shen_travel']],
  [/渡口|船|渔/, ['town-2', 'road-21']],
  [/茶/, ['town-4', 'storyteller']],
  [/收徒|拜师|上山来|入门/, ['world-4', 'growth-1']],
  [/来客|客人|来访|拜山|拜帖|名帖/, ['world-5', 'world-2']],
  [/衣|晒|被褥|鞋/, ['home-04', 'memory-40']],
  [/通铺|睡|夜里|半夜/, ['home-01', 'mutiny_hint']],
  [/遗|旧物|匣/, ['memory-42', 'fate-26']],
  [/雪|冬/, ['wild-17', 'season-4']],
  [/桃|秋千/, ['wild-14', 'peach']],
  [/荷|鱼|池/, ['wild-15']],
  [/竹/, ['wild-13']],
  [/枫|索桥|桥/, ['wild-18']],
  [/桂/, ['wild-16']],
  [/树|许愿/, ['secret-33']],
  [/营造|修缮|修葺|翻修|加盖|盖房|盖屋|砌墙|修墙|筑墙|围墙|塌墙|修台阶|铺石阶|修路|修桥|门楼|山门匾|匾额|牌坊/, ['build-7', 'build-1', 'growth-2']],
  [/走了|空|散/, ['fate-26', 'fate-28']],
];
const CAT_POOL = {
  money: ['home-06', 'memory-39', 'poor', 'rich', 'world-1', 'harvest'],
  build: ['build-7', 'build-4', 'build-1', 'build-10', 'fate-27', 'growth-2', 'growth-3'],
  people: ['home-01', 'home-02', 'home-03', 'home-04', 'home-05', 'hall-09', 'hall-08'],
  outside: ['fate-30', 'world-1', 'world-5', 'world-6', 'town-1', 'town-2', 'town-3', 'town-4', 'road-20', 'road-21'],
  rule: ['hall-09', 'hall-10', 'hall-07', 'hall-4', 'hall-1', 'legacy-4'],
};
const GENERIC = ['hall-1', 'hall-07', 'hall-09', 'home-03', 'wild-13', 'hall-10', 'world-5', 'season-1', 'season-2', 'season-3', 'season-4'];

const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// 画里带季节的，只在那个季节用（0 春 1 夏 2 秋 3 冬）。帖子字里点明了季节的，按字里的季节算。
export const SEASONAL = {
  'world-2': [3], 'world-4': [3], 'wild-17': [3], 'road-23': [3], 'end-2': [3], lamp3: [3], shen_return: [3], shen_travel: [3], 'season-4': [3], 'seasons-4': [3], 'world-5': [3],
  'season-1': [0], 'seasons-1': [0], 'wild-14': [0], peach: [0], 'fate-25': [0],
  'season-2': [1], 'seasons-2': [1], 'wild-15': [1],
  'season-3': [2], 'seasons-3': [2], 'wild-16': [2], 'wild-18': [2], harvest: [2], 'town-1': [2], 'town-4': [2],
  drought: [0, 1, 2],
};
export const WINTER = new Set(Object.keys(SEASONAL).filter((k) => SEASONAL[k].length === 1 && SEASONAL[k][0] === 3));
const SEASON_WORDS = [[3, /大雪|下雪|落雪|雪夜|积雪|冬天|入冬|寒冬|腊月|冻住/], [0, /开春|春耕|春天|春雨|立春|入春/], [1, /夏天|盛夏|入夏|酷暑|夏雨|暑气/], [2, /秋收|秋天|入秋|秋风|中秋|深秋|秋雨/]];
export const textSeason = (t) => { for (const [n, re] of SEASON_WORDS) if (re.test(t)) return n; return null; };
let SEASON = 0;
let ES = 0; // 这张帖子实际按哪一季配画
export const setArtSeason = (n) => { SEASON = n || 0; ES = SEASON; };
const okIn = (k) => !SEASONAL[k] || SEASONAL[k].includes(ES);
const pick = (arr, id) => { const a = arr.filter(okIn); return a.length ? a[hash(id) % a.length] : null; };
const byWords = (t, id) => { for (const [re, ks] of KEYS) if (re.test(t)) { const k = pick(ks, id); if (k) return k; } return null; };
// 说话人的名字不参与配画
const bare = (who) => { let w = String(who || ''); for (const n of Object.keys(FACE)) w = w.split(n).join(''); return w; };
const textOf = (who, text) => `${bare(who)} ${text}`;
const trialPlates = new Set(['jie_heart','jie_heart2','jie_thunder','jie_thunder2','jie_enemy','jie_enemy2']);
export const legacyArt = key => A('legacy/' + key);
const disciples = new Set(['shen','heng','lu','xie','song','man']);
export function discipleArt(d) {
  if (!disciples.has(d.id)) return faceOf(d.name, d.age >= 55 ? 3 : null);
  return legacyArt(d.id + (d.age >= 55 ? 2 : d.age >= 35 ? 1 : 0));
}
export const departureArt = (fallen,lost) => legacyArt(fallen ? 'fallen' : lost > 0 ? 'exodus' : 'united');
const trialArt = (c) => {
  if (trialPlates.has(c.id)) return 'legacy/' + c.id;
  const t = String(c.text || '');
  if (c.trial === 0) {
    if (c.id === 'jie_heart2' || /血|灵位|碎丹/.test(t)) return 'jie_heart2';
    if (c.id === 'jie_heart' || /老掌门|历代|前任|祖师/.test(t)) return 'jie_heart';
    return pick(['jie_heart', 'realm-2', 'trial-2'], c.id);
  }
  if (c.trial === 1) {
    if (c.id === 'jie_thunder' || /老松|劈在|落下来的时候/.test(t)) return 'jie_thunder';
    if (c.id === 'jie_thunder2' || /云|围成一圈/.test(t)) return 'jie_thunder2';
    return pick(['jie_thunder', 'jie_thunder2', 'trial-3'], c.id);
  }
  if (c.id === 'jie_enemy' || /村里人|里正|锄头|水桶/.test(t)) return 'jie_enemy';
  if (/脚已经离了地|飞升|光照/.test(t)) return 'realm-4';
  return 'trial-4';
};

// 要事帖的画
export function cardArt(c) {
  if (!c) return null;
  const illustration = special(c);
  if (illustration) return illustration.src;
  const txt = `${c.who} ${c.text}`;
  ES = textSeason(txt) ?? SEASON;
  if (c.trial !== undefined) return A(trialArt(c));
  if (c.id === 'ask') return A('trial-1');
  const base = String(c.id).replace(/[_-]?\d+[a-z]?$/, '');
  const own = OWN.has(c.id) ? c.id : OWN.has(base) ? base : null;
  if (own && okIn(own)) return A(own);
  if (ALIAS[c.id]) return A(ALIAS[c.id]);
  if (c.act) return A({ close: 'trial-1', teach: 'story-5', down: 'act-3', manage: 'home-06', pill: 'story-6', trial: 'trial-3' }[c.act] || 'hall-1');
  if (c.world) return A(pick(['world-2', 'ty_war_b', 'road-24'], c.id) || 'ty_war_b');
  return A(byWords(textOf(c.who, c.text), c.id) || pick(GENERIC, c.id));
}
// 庶务帖的画
const BLD_ART = { dan: 1, cang: 4, gate: 7, field: 10 };
export function choreArt(ch) {
  if (!ch) return null;
  ES = textSeason(`${ch.text} ${ch.scene || ''}`) ?? SEASON;
  // 营造帖：按要修的建筑和层数配图（bld 是 { 建筑: 条件 }，lv 是要修到几层）
  const m = /^bld_(dan|cang|gate|field)([123])$/.exec(ch.id || '');
  const bk = ch.bld && typeof ch.bld === 'object' ? Object.keys(ch.bld)[0] : m && m[1];
  if (BLD_ART[bk] && (ch.lv || m)) return A(`build-${BLD_ART[bk] + Math.max(0, Math.min(2, (ch.lv || +m[2]) - 1))}`);
  return A(byWords(textOf(ch.who, ch.text), ch.id) || pick(CAT_POOL[ch.cat] || GENERIC, ch.id) || pick(GENERIC, ch.id));
}
// 帖子说话的人有立绘的话
const SAD = /坐化|死|走了|哭|泪|病重|咽气|灵位|丧|没了/;
const MAD = /骂|打起来|闹|吵|怒|偷|欺/;
// 没给脸色时，看帖子里说的是什么
export const moodOfText = (t) => (SAD.test(t) ? 2 : MAD.test(t) ? 1 : null);
export function faceOf(who, mood = null) {
  const name = String(who || '').split(' · ')[0].trim();
  for (const [n, k] of Object.entries(FACE)) if (name.includes(n)) return A(mood == null ? `cast-${k}` : `${k}-${mood}`);
  return null;
}
// 结果的脸色：好事笑，坏事悲，砸了怒
export const moodOf = (moved, failed) => {
  if (failed) return 1;
  const s = Object.entries(moved || {}).reduce((a, [k, v]) => a + (k === 'x' ? 0 : Math.sign(v)), 0);
  return s > 0 ? 0 : s < 0 ? 2 : null;
};
export const SEASON_ART = ['seasons-1', 'seasons-2', 'seasons-3', 'seasons-4'].map(A);
export const CAT_ICON = { money: A('act-9'), build: A('act-10'), people: A('act-11'), outside: A('act-12'), rule: A('act-13') };
export const VAL_ICON = { l: A('base-1'), p: A('base-2'), m: A('base-3'), d: A('base-4') };
export const REALM_ICON = [A('dao-1'), A('dao-2'), A('dao-3'), A('dao-4'), A('dao-4')];
export const END_ART = Object.fromEntries(
  ['up','mo','san','jie','old','r-0','r-100','m-0','m-100','l-0','l-100'].map(k=>[k,legacyArt(k)])
);
export const endArt = (k) => END_ART[k] || A(k?.startsWith('r-') ? 'council' : k?.startsWith('l-0') ? 'poor' : k?.startsWith('l-') ? 'rich' : 'end-1');
export const art = A;

// 其余小图标
export const SEASON_ICON = ['base-13', 'base-14', 'base-15', 'base-16'].map(A);
export const DAO_ICON = { ren: A('dao-5'), ying: A('dao-6'), jing: A('dao-7'), yin: A('dao-8') };
export const ACT_ICON = { close: A('act-1'), teach: A('act-2'), down: A('act-3'), manage: A('act-4'), pill: A('act-5'), trial: A('act-6') };
export const BLD_ICON = { dan: A('base-9'), cang: A('base-10'), gate: A('build-7'), field: A('base-11') };
// 门派的样子：弟子多少、屋子修了几层
export const growthArt = (people, bldSum) => legacyArt('growth' + Math.max(0, Math.min(5, Math.floor(people / 25 + bldSum / 2))));
