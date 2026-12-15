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

// 字里有什么，就配什么画。前面的先认。
const KEYS = [
  [/老掌门|坐化|咽气|临终|灵堂|出殡|下葬/, ['legacy-1', 'story-1']],
  [/传位|接班|继任|新掌门/, ['legacy-3', 'legacy-6']],
  [/飞升|仙人|天阶|仙阙|云海/, ['secret-36', 'realm-4']],
  [/寺|僧|鬼|魂火|闹鬼/, ['dream-45', 'monk']],
  [/魔|血衣|心魔|走火/, ['dream-46', 'dream-44', 'trial-2']],
  [/天衍|围山|兵|打上门|踢馆|比武|比试/, ['ty_war', 'world-3', 'hall-08']],
  [/雷|劫/, ['realm-3', 'trial-3']],
  [/狐/, ['secret-32', 'fox']],
  [/灵脉|矿/, ['secret-31', 'mine']],
  [/秘境|洞府|残碑|古阵/, ['secret-34', 'realm-1', 'secret-35']],
  [/梦|幻|心境/, ['dream-43', 'dream-47', 'dream-48']],
  [/坟|冢|祭|清明|中元|灵位|头七|上香/, ['hall-11', 'legacy-1', 'hall-4']],
  [/祖师/, ['legacy-4', 'hall-4']],
  [/丹|炉|药材/, ['hall-3', 'story-6', 'build-2']],
  [/藏经|经书|抄书|书/, ['hall-2', 'build-5']],
  [/讲道|早课|晚课|功课|学堂|塾/, ['hall-09', 'story-5', 'hall-1']],
  [/演武|剑|刀|切磋|练功/, ['hall-08', 'lu_sword']],
  [/长老|议事|联名/, ['hall-10', 'council']],
  [/钟|鼓/, ['hall-07']],
  [/信|家书|鸽/, ['memory-37', 'hall-12', 'mother']],
  [/病|伤|药|疫|大夫/, ['home-05', 'memory-41', 'plague']],
  [/喜|嫁|娶|亲事|媒/, ['fate-25', 'heng_wed']],
  [/流民|逃荒|乞|饥/, ['story-3', 'fate-29']],
  [/洪|水淹|决堤/, ['road-22', 'fate-27']],
  [/漏|瓦|屋顶|雨/, ['story-4', 'fate-27', 'season-2']],
  [/旱|田|稻|秋收|粮车/, ['drought', 'town-1', 'build-10', 'harvest']],
  [/桂花糕|糕|点心/, ['memory-38', 'story-2']],
  [/灶|伙房|饭|粥|米|面|斋堂/, ['home-02', 'home-03', 'poor']],
  [/账|欠|债|算盘|月例|工钱/, ['memory-39', 'home-06', 'loan_due']],
  [/灵石|银|钱|当铺|典当/, ['rich', 'memory-39', 'world-1']],
  [/集|市|坊|铺|掌柜|商/, ['world-1', 'town-3', 'market']],
  [/官|县|衙|税|差役|捕/, ['world-3', 'tax', 'road-23']],
  [/镖|驿|商队|远行|下山|游历/, ['road-20', 'road-19', 'world-6', 'shen_travel']],
  [/渡口|船|渔/, ['town-2', 'road-21']],
  [/茶|说书/, ['town-4', 'storyteller']],
  [/收徒|拜师|上山来|入门/, ['world-4', 'growth-1']],
  [/客|帖|来访|拜山/, ['world-5', 'world-2']],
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
  [/营造|修|盖|墙|阶|路|门/, ['build-7', 'build-1', 'growth-2']],
  [/走了|空|散/, ['fate-26', 'fate-28']],
];
const CAT_POOL = {
  money: ['home-06', 'memory-39', 'poor', 'rich', 'world-1', 'harvest'],
  build: ['build-7', 'build-4', 'build-1', 'build-10', 'fate-27', 'growth-2', 'growth-3'],
  people: ['home-01', 'home-02', 'home-03', 'home-04', 'home-05', 'hall-09', 'hall-08'],
  outside: ['fate-30', 'world-1', 'world-5', 'world-6', 'town-1', 'town-2', 'town-3', 'town-4', 'road-20', 'road-21'],
  rule: ['hall-09', 'hall-10', 'hall-07', 'hall-4', 'hall-1', 'legacy-4'],
};
const GENERIC = ['hall-1', 'hall-07', 'hall-09', 'home-03', 'wild-13', 'wild-16', 'world-5', 'hall-10', 'season-1', 'season-3'];

const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// 画里有雪的，只在冬天用（帖子本身说到雪、冬天的除外）
const WINTER = new Set(['world-2', 'world-4', 'wild-17', 'road-23', 'end-2', 'lamp3', 'shen_return', 'shen_travel', 'season-4', 'seasons-4']);
let SEASON = 0;
export const setArtSeason = (n) => { SEASON = n || 0; };
const pick = (arr, id) => { const a = SEASON === 3 ? arr : arr.filter((k) => !WINTER.has(k)); const use = a.length ? a : arr; return use[hash(id) % use.length]; };
const byWords = (t, id) => { for (const [re, ks] of KEYS) if (re.test(t)) return pick(ks, id); return null; };

// 要事帖的画
export function cardArt(c) {
  if (!c) return null;
  if (c.trial !== undefined) return A(['realm-2', 'realm-3', 'trial-4'][c.trial] || 'trial-3');
  if (c.id === 'ask') return A('trial-1');
  if (OWN.has(c.id)) return A(c.id === 'injury' ? 'injury' : c.id);
  if (ALIAS[c.id]) return A(ALIAS[c.id]);
  const base = String(c.id).replace(/[_-]?\d+[a-z]?$/, '');
  if (OWN.has(base)) return A(base);
  if (c.act) return A({ close: 'trial-1', teach: 'story-5', down: 'act-3', manage: 'home-06', pill: 'story-6', trial: 'trial-3' }[c.act] || 'hall-1');
  if (c.world) return A(pick(['world-2', 'ty_war_b', 'road-24'], c.id));
  return A(byWords(`${c.who} ${c.text}`, c.id) || pick(GENERIC, c.id));
}
// 庶务帖的画
export function choreArt(ch) {
  if (!ch) return null;
  if (ch.bld) return A({ dan: 'build-', cang: 'build-', gate: 'build-', field: 'build-' }[ch.bld] + ({ dan: 1, cang: 4, gate: 7, field: 10 }[ch.bld] + Math.min(2, ch.lv || 0)));
  return A(byWords(`${ch.who} ${ch.text}`, ch.id) || pick(CAT_POOL[ch.cat] || GENERIC, ch.id));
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
export const END_ART = { up: A('end-4'), mo: A('end-3'), san: A('end-2'), jie: A('trial-3'), old: A('end-1') };
export const endArt = (k) => END_ART[k] || A(k?.startsWith('r-') ? 'council' : k?.startsWith('l-0') ? 'poor' : k?.startsWith('l-') ? 'rich' : 'end-1');
export const art = A;

// 其余小图标
export const SEASON_ICON = ['base-13', 'base-14', 'base-15', 'base-16'].map(A);
export const DAO_ICON = { ren: A('dao-5'), ying: A('dao-6'), jing: A('dao-7'), yin: A('dao-8') };
export const ACT_ICON = { close: A('act-1'), teach: A('act-2'), down: A('act-3'), manage: A('act-4'), pill: A('act-5'), trial: A('act-6') };
export const BLD_ICON = { dan: A('base-9'), cang: A('base-10'), gate: A('build-7'), field: A('base-11') };
// 门派的样子：弟子多少、屋子修了几层
export const growthArt = (people, bldSum) => A('growth-' + Math.max(0, Math.min(5, Math.floor(people / 25 + bldSum / 2))));
