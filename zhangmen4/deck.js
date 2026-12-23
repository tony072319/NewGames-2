// 快版用的牌：全从原版来，只挑读得快的（一页、正文和后果都不长）。弟子主线、大目标、江湖大事整套留着。
import { CARDS } from '../zhangmen/cards.js';
import { AFTER, EXTRA } from '../zhangmen/content.js';
import { CHORES as ALL } from '../zhangmen/chores.js';
import { MORE } from './cards.js';
import { RIVALS } from './rivals.js';
import { cnNum, isHeart, optKeys, optOf, REALMS, START, withAfter } from './engine.js';

export const TEXT_MAX = 150; // 正文最多这么多字
export const AFTER_MAX = 150; // 后果最多这么多字
// 不出的：论剑大会、评山门（州城论剑会代替了）；比武大会那件江湖大事；别的帖子里写论剑排座的
const OUT = /^q_(lunjian|yipin)/;
const WORLD_OUT = new Set(['dabi']);
const CARD_OUT = new Set(['tournament', 'g2_seat', 'g3_council_seat', 'g4_name_seat', 'n5_zm_seat', 'n5_zm_shirk', 'd3_down_debate',
  'f1_song_good', 'xb_rs_heng2', 'g3_sword_contest', 'n14_seat_rank', 'n10_namerank', 'n13_council', // 写着青崖在盟里排第几：和十二席对不上
  's1_open_m0', 's1_after_m0', // 正道盟围山、写罪状：快版的除名是丢了末席，换成 cards.js 里那张
  's1_mara1', 's1_mara2', 's1_mara3', // 镜子里的人：作者说过不要
  // 写着“就在此刻”的春景、雪景：快版只有夏、秋两季摆案头
  'grave', 'peach', 'n5_tz_mend', 'n6_spring_flood', 'p1_song_grave_sword', 'p5_grain_queue', 'xc_d_seed',
  'e1_sold_child_late', 'f1_xie_back', 'g2_charcoal', 'g3_cold_winter', 'g4_merge2', 'n6_winter_thief', 'n6_winter_rite', 'n6_new_year', 'mo_wine']);
// 只在这一季出（1 夏，2 秋）。成串的故事里写着入冬、冬至、雪夜的，放在秋天
const SEA = { harvest: 2, d3_down_well: 2, f1_shen_cough: 2, g2_guayue: 2, lt_zhixian_yao: 2, n6_hot_crack: 2, n6_autumn_exec: 2, n6_autumn_levy: 2, n12_fj_haggle: 2, lg_chang3b: 2, n4_tab_3a: 2, xc_yao3: 2, st_qian_3: 2, xb_heng5: 2, heng_cake: 2,
  g3_south_tea: 1, n6_cattle_plague: 1, n6_summer_corpse: 1, n6_dragon_boat: 1, p3_fu_order: 1, p5_teller_old: 1 };
const len = (x) => (Array.isArray(x) ? x.join('') : x || '').length;
const longest = (c) => Math.max(0, ...optKeys(c).map((k) => optOf(c, k)).filter(Boolean).flatMap((o) => [len(o.after), len(o.fail?.after)]));
function keep(c) {
  if (OUT.test(c.id) || CARD_OUT.has(c.id) || c.newyear || WORLD_OUT.has(c.world)) return false;
  if (c.act && !['teach', 'down', 'manage', 'trial'].includes(c.act)) return false; // 闭关、炼丹在开年议事里
  if (isHeart(c.id) || c.world !== undefined || c.trial !== undefined || c.first || c.part) return true;
  return !c.pages && len(c.text) <= TEXT_MAX && longest(c) <= AFTER_MAX;
}
// 开局写着“三十七个弟子”，快版从二十四个起
const N0 = cnNum(START.p);
// 寿元改短了（engine.js 的 REALMS）：写着岁数的跟着改
const FIX = {
  mo_old_outer: [['逢{prev}忌日', '逢{prev}生辰']], // 前任也可能是自己传位下山的
  n11_widow_yard: [['逢{prev}忌日', '逢{prev}生辰']],
  g2_enemy: [['"label":"问他另一半要多少"', '"label":"另一半，花钱买下"']], // 批的时候就写明要花钱
  open: [['三十七个弟子', `${N0}个弟子`]],
  // 没人护法也会遇上这两道，不说“护法的弟子”
  jie_heart: [['护法的弟子', '巡山的弟子']],
  xa_j0_heart: [['护法的弟子', '巡山的弟子']],
  xa_d_life1: [['筑基寿七十五', `筑基寿${cnNum(REALMS[1].life)}`]],
  n13_lifespan: [['再过二三十年', '再过十来年'], ['寿元多了十几年', `寿元多了${cnNum(REALMS[1].life - REALMS[0].life)}年`], ['寿元又长了十几年', `寿元又长了${cnNum(REALMS[1].life - REALMS[0].life)}年`]],
  // 纪长川这条线原来在论剑会上开头：改成州城庙会的擂台，不跟三年一回的论剑会混
  lg_ji1: [['论剑会上结识', '庙会上结识'], ['州城开论剑会，各派按名次排座。青崖排在最末一席。同坐末席的，是隔河栖云剑派的掌门纪长川，跟你同一年接的位。主事的传下话来：末席两家，只许出一个人上台打擂。', '州城庙会搭了擂台，青崖分在末桌。同桌的是隔河栖云剑派的掌门纪长川，跟你同一年接的位。主事的传话：末桌两家，只许一个人上台。']],
  lg_ji3a: [['论剑会那年', '庙会那年']],
  lg_ji5c: [['论剑会上碰见，纪长川坐首席，你坐次席，中间隔着三个人', '庙会上碰见，纪长川坐东头，你坐西头，中间隔着三桌人']],
  lg_ji7: [['末席只许上一个', '这桌只许上一个'], ['论剑会，又是末席', '庙会，又是末桌'], ['州城又开论剑会', '州城庙会又搭了擂台'], ['同一席', '同一桌'], ['这一席', '这一桌'], ['这么一席', '这么一桌'], ['论剑会上', '州城庙会上'], ['同席', '同桌'], ['末席谁也', '末桌谁也'], ['挤一席', '挤一桌'], ['那一席', '那一桌']],
  arc_lu_b: [['州城的论剑会', '州城的擂台']],
  f1_heng_realm: [['那年青崖在盟里的位次，降了一等', '那年盟里发帖子，独独漏了青崖']],
  h1_heng_nobody: [['去论剑会上露个面', '去州城擂台上露个面'], ['那年论剑会，你上台', '那年州城摆擂，你上台'], ['论剑会上你', '擂台上你']],
  lt_tianyan_hui: [['论剑会', '论道会']],
  xb_lu4: [['论剑会上', '擂台上']],
  xc_d_contest: [['第二年论剑大会上', '第二年州城的少年擂上']],
  st_dis_shen_2: [['在论剑会上', '在州城擂台上']],
};
const fix = (c0) => {
  const c = SEA[c0.id] ? { ...c0, sea: SEA[c0.id] } : c0;
  if (!FIX[c.id]) return c;
  return JSON.parse(FIX[c.id].reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error(`${c.id} 里没有“${a}”`); return t.replaceAll(a, b); }, JSON.stringify(c)));
};
// 快：后果分两页的，合起来不长就并成一页；开头三页的帖子抽掉当中那页
const JOIN_MAX = 100; // 再长就要滚了，还是分两页
const join = (x) => (Array.isArray(x) && len(x) <= JOIN_MAX ? x.join('\n') : x);
const flatOpt = (o) => (o ? { ...o, after: join(o.after), ...(o.fail ? { fail: { ...o.fail, after: join(o.fail.after) } } : {}) } : o);
const flat = (c) => ({ ...c, left: flatOpt(c.left), right: flatOpt(c.right), ...(c.more ? { more: c.more.map(flatOpt) } : {}), ...(c.first && c.pages?.length > 1 ? { pages: c.pages.slice(1) } : {}) });
export const DECK = [...withAfter([...CARDS, ...EXTRA], AFTER).filter(keep).map(fix).map(flat), ...MORE, ...RIVALS];
// 庶务：修屋子的（开年议事里修）、开春拜师的不要
export const CHORES = ALL.filter((t) => !t.lv && !CARD_OUT.has(t.id) && !t.id.startsWith('recruit') && !(t.opts || []).some((o) => o.up)).map(fix);
