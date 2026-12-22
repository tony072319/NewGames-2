// 主角弟子的庶务（2026-12-22）：小帖子也认得他们走到哪一步。格式同 chores.js，多一个 arc（见 engine.js 的 arcFits）。
// 每代一个文件：chores-h1.js 沈砚、阿蘅、陆青 …… chores-h4.js 晏铮、俞小鹊、裴若水。
import { H1_CHORES } from './chores-h1.js';
import { H2_CHORES } from './chores-h2.js';
import { H3_CHORES } from './chores-h3.js';
import { H4_CHORES } from './chores-h4.js';
export const ARC_CHORES = [...H1_CHORES, ...H2_CHORES, ...H3_CHORES, ...H4_CHORES];

// 庶务里的 {dis}：这张表里的才会抽到名册上的人（事情放在谁身上都不穿帮）；不在表里的一律写成没名没姓的弟子。
// 值写成函数的，那个人还得合条件
export const NAMED_OK = {
  dis_ask: true, dis_down: true, dis_pill: true, dis_teach: true, dis_quarrel: true, dis_sick: true,
  mo_dis_sword: true, mo_dis_night: true, mo_dis_cat: true, mo_dis_reward: true, mo_dis_broke: true, due_fever: true,
  n2_dis_dream: true, n4c_dis_waist: true, n7_tradefavor: true, n7_lostbadge: true, n7_twoarts: true,
  n8_dis_bloodcough: true, n8_dis_twenty: true, n8_dis_eggs: true, n8_dis_whyfate: true,
  n10_duel_flute: true, n10_yamen_witness: true, n10_exchange_qingsong: true, n10_lost_drunk: true, n12_due_lost: true,
  n13_dis_beg: (d) => d.realm < 1, n13_dis_pill: (d) => d.realm < 1, n13_dis_jealous: true,
  n14_spy_found: true, n14_faction_wait: true, n14_disciple_white: true,
};
