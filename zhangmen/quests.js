// 每代一个大目标（2026-12-22，设计见 design/plan-heart.md 第三节）。帖子正文在 more/q-<id>.json。
// gens：前面至少有几代才会来；gen1：第一代能不能遇上；repeat：都来过一遍以后还能再来（帖子写了 again/re）；
// avoid：跟哪件江湖大事撞题，二选一；after：这件江湖大事来过了，头一回的就不开；wait：没了结、或者上回输了，这件江湖大事先不来；hide：这件大事定下以后不再出的旧帖子；hideEnd：打成这个结果以后不再出的；
// rounds：到期那年三场，[帖子id, 看哪一样]；ends：过两场以上 win、一场 mid、一场没过 lose。
export const QUESTS = {
  lunjian: {
    name: '论剑大会', short: '论剑', gens: 0, repeat: true, avoid: ['dabi'], after: ['mengzhu'], wait: ['mengzhu'], hide: ['tournament'],
    start: 'q_lunjian_0', prep: ['q_lunjian_p1', 'q_lunjian_p2'],
    rounds: [['q_lunjian_1', 'dis'], ['q_lunjian_2', 'me'], ['q_lunjian_3', 'm']],
    ends: { win: 'q_lunjian_win', mid: 'q_lunjian_mid', lose: 'q_lunjian_lose' },
  },
  xuehe: {
    name: '血河宗上门', short: '血河宗', gens: 0, avoid: ['zhengmo'], hide: ['lt_xuehe_fang', 'lt_xuehe_deng'],
    start: 'q_xuehe_0', prep: ['q_xuehe_p1', 'q_xuehe_p2'],
    rounds: [['q_xuehe_1', 'p'], ['q_xuehe_2', 'gate'], ['q_xuehe_3', 'm']],
    ends: { win: 'q_xuehe_win', mid: 'q_xuehe_mid', lose: 'q_xuehe_lose' },
  },
  dihuo: {
    name: '后山地火', short: '地火', gens: 0, avoid: ['lingmai'], hide: [],
    start: 'q_dihuo_0', prep: ['q_dihuo_p1', 'q_dihuo_p2'],
    rounds: [['q_dihuo_1', 'l'], ['q_dihuo_2', 'p'], ['q_dihuo_3', 'me']],
    ends: { win: 'q_dihuo_win', mid: 'q_dihuo_mid', lose: 'q_dihuo_lose' },
  },
  yipin: {
    name: '正道盟评山门', short: '评山门', gens: 0, repeat: true, avoid: [], after: ['mengzhu'], wait: ['mengzhu'], hide: [], w: 0.5,
    start: 'q_yipin_0', prep: ['q_yipin_p1', 'q_yipin_p2'],
    rounds: [['q_yipin_1', 'dis'], ['q_yipin_2', 'bld'], ['q_yipin_3', 'm']],
    ends: { win: 'q_yipin_win', mid: 'q_yipin_mid', lose: 'q_yipin_lose' },
  },
  yue: {
    name: '前任的剑约', short: '剑约', gens: 1, avoid: [], hide: ['g2_enemy'], w: 2, // g2_enemy 也是独臂人来讨前任的账
    start: 'q_yue_0', prep: ['q_yue_p1', 'q_yue_p2'],
    rounds: [['q_yue_1', 'dis'], ['q_yue_2', 'me'], ['q_yue_3', 'd']],
    ends: { win: 'q_yue_win', mid: 'q_yue_mid', lose: 'q_yue_lose' },
  },
  zhengtong: {
    name: '南宗争祖师牌', short: '争牌位', gens: 1, avoid: [], hide: [], w: 2,
    hideEnd: { mid: ['xb_zu1a', 'xb_zu1b', 'xb_zu8a', 'n4_tab_3a', 'g3_hall'], lose: ['xb_zu1a', 'xb_zu1b', 'xb_zu8a', 'n4_tab_3a', 'g3_hall'] }, // 牌位没了，不再出祖师堂牌位的旧帖
    start: 'q_zhengtong_0', prep: ['q_zhengtong_p1', 'q_zhengtong_p2'],
    rounds: [['q_zhengtong_1', 'tie'], ['q_zhengtong_2', 'p'], ['q_zhengtong_3', 'm']],
    ends: { win: 'q_zhengtong_win', mid: 'q_zhengtong_mid', lose: 'q_zhengtong_lose' },
  },
};
// 三样准备怎么算：把握 = 五成 +（眼下的数 − mid）÷ span + 准备点。mid 按普通玩家那时候的家底定（PIL=1 node simulate.mjs 能看分布）；
// grow：me 按到期那年在位第几年、bld 按第几代，mid 每年（每代）往上加多少，growMax 封顶，免得越往后越白送。tip 给玩家看：看什么、怎么涨
export const PILLARS = {
  dis: { name: '高徒', mid: 58, span: 120, tip: '看门里修为最高的两个弟子，平均每多12点，把握+10%。讲道带谁，谁就长。内门没人，就从外门里挑。' },
  me: { name: '掌门', mid: 113, span: 280, grow: 8, growMax: 366, tip: '看你自己的修为，每多28点，把握+10%；破一个境界，当下再加10%。' },
  m: { name: '名声', mid: 50, span: 75, tip: '看青崖的名声，每多8点，把握+10%。' },
  p: { name: '人手', mid: 44, span: 70, tip: '看门里有多少弟子，每多7人，把握+10%。' },
  l: { name: '灵石', mid: 62, span: 110, tip: '看库里有多少灵石，每多110，把握+10%。' },
  gate: { name: '山门', mid: 1.6, span: 5, max: 3, tip: '看山门修到第几层，每修一层，把握+20%。开年动土时能修。' },
  bld: { name: '屋子', mid: 3.5, span: 10, grow: 2, growMax: 10, max: 12, tip: '看丹房、藏经阁、山门、灵田一共修了几层，每多一层，把握+10%。开年动土时能修。' },
  d: { name: '道心', mid: 68, span: 90, tip: '看你的道心，每多9点，把握+10%。' },
  tie: { name: '人心', mid: 2.5, span: 14, tip: '看有名有姓的弟子跟你有多亲。冷落谁，谁就往下掉。' },
};
