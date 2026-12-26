// 快版用的牌：全从原版来，只挑读得快的（一页、正文和后果都不长）。弟子主线、大目标、江湖大事整套留着。
import { CARDS } from '../zhangmen/cards.js';
import { AFTER, EXTRA } from '../zhangmen/content.js';
import { CHORES as ALL } from '../zhangmen/chores.js';
import { MORE } from './cards.js';
import { RIVALS } from './rivals.js';
import { RICH, richen, richSay } from './rich.js';
import { SHORT } from './short.js';
import { JIE_TX } from './jie.js';
import { cnNum, EMPTY_FX, isHeart, optKeys, optOf, REALMS, SAYS_L, START, useChores, withAfter } from './engine.js';
import { LATER_OFF, ZHUAN_BAD } from './words.js';

export const TEXT_MAX = 150; // 正文最多这么多字
export const AFTER_MAX = 150; // 后果最多这么多字
// 不出的：论剑大会、评山门（州城论剑会代替了）；比武大会那件江湖大事；别的帖子里写论剑排座的
const OUT = /^q_(lunjian|yipin)/;
const WORLD_OUT = new Set(['dabi']);
const CARD_OUT = new Set(['tournament', 'g2_seat', 'g3_council_seat', 'g4_name_seat', 'n5_zm_seat', 'n5_zm_shirk', 'd3_down_debate',
  'f1_song_good', 'xb_rs_heng2', 'g3_sword_contest', 'n14_seat_rank', 'n10_namerank', 'n13_council', // 写着青崖在盟里排第几：和十二席对不上
  'h1_prev_mo', // 跟入魔以后头一张（s1_open_mo）说的是同一扇门，两张的说法对不上
  's1_open_m0', 's1_after_m0', // 正道盟围山、写罪状：快版的除名是丢了末席，换成 cards.js 里那张
  's1_mara1', 's1_mara2', 's1_mara3', // 镜子里的人：作者说过不要
  // 讲“别人替你批帖子”的：作者 2026-12-24 说案头的事不要交给别人办（大执事先批一道、闭关前交给钱伯、闭关时谁拍板）
  's1_pup1', 's1_pup2', 's1_pup3', 'xa_pre_affairs', 'n13_closed_door',
  // 写着“就在此刻”的春景、雪景：快版只有夏、秋两季摆案头
  'grave', 'peach', 'n5_tz_mend', 'n6_spring_flood', 'p1_song_grave_sword', 'p5_grain_queue', 'xc_d_seed',
  'e1_sold_child_late', 'f1_xie_back', 'g2_charcoal', 'g3_cold_winter', 'g4_merge2', 'n6_winter_thief', 'n6_winter_rite', 'n6_new_year', 'mo_wine']);
// 只在这一季出（1 夏，2 秋）。成串的故事里写着入冬、冬至、雪夜的，放在秋天
const SEA = { harvest: 2, d3_down_well: 2, f1_shen_cough: 2, g2_guayue: 2, lt_zhixian_yao: 2, n6_hot_crack: 2, n6_autumn_exec: 2, n6_autumn_levy: 2, n12_fj_haggle: 2, lg_chang3b: 2, n4_tab_3a: 2, xc_yao3: 2, st_qian_3: 2, xb_heng5: 2, heng_cake: 2,
  xa_r2_ask: 2, xc_yao1: 2, g3_new_blood: 2, // 盲玩：夏天跪了一夜“冻得嘴唇发紫”
  g3_south_tea: 1, xc_zai2: 1, n6_cattle_plague: 1, n6_summer_corpse: 1, n6_dragon_boat: 1, p3_fu_order: 1, p5_teller_old: 1 };
const len = (x) => (Array.isArray(x) ? x.join('') : x || '').length;
const longest = (c) => Math.max(0, ...optKeys(c).map((k) => optOf(c, k)).filter(Boolean).flatMap((o) => [len(o.after), len(o.fail?.after)]));
const STEW_RE = /^st_(dis|pow)_/; // 弟子当执事、执事大权在握：没有换执事这回事了
function keep(c) {
  if (OUT.test(c.id) || STEW_RE.test(c.id) || CARD_OUT.has(c.id) || c.newyear || WORLD_OUT.has(c.world)) return false;
  if (c.act && !['teach', 'down', 'manage', 'trial'].includes(c.act)) return false; // 闭关、炼丹在开年议事里
  if (isHeart(c.id) || c.world !== undefined || c.trial !== undefined || c.first || c.part) return true;
  return !c.pages && len(c.text) <= TEXT_MAX && longest(c) <= AFTER_MAX;
}
// 开局写着“三十七个弟子”，快版从二十四个起
const N0 = cnNum(START.p);
// 寿元改短了（engine.js 的 REALMS）：写着岁数的跟着改
const FIX = {
  n4c_sell_self: [['脸冻得发紫', '脸上没一点血色']],
  n4c_water_hire: [['有个孩子在溪边冻得直哆嗦，盆里还剩半盆', '有个孩子蹲得腿直打晃，盆里还剩半盆']],
  // 2026-12-25 弟子主线从头到尾通读、盲玩报的：出嫁那张她多大都读得通；陆青他爹不在了也读得通；掉修为的缘由
  xa_d_channel: [['三年后他还在炼气三层，却说', '后来他还在炼气三层，却说']],
  heng_wed: [['把一个姑娘家的好日子耽误了', '耽误了人家的好日子'], ['扣着人家姑娘不放', '扣着人不放']],
  p2_lu_passed: [['每月领了就送下山去，送到打铁的那条街上。给谁', '每月领了就送下山去。给谁']],
  xb_shen1: [['钱伯其实知道钱的去处，那孩子的娘下葬时他也在。', '钱伯其实知道钱的去处：外门有个孩子死了娘，下葬那天他也在。']],
  xb_heng1: [['你跟着阿蘅下了一趟山。破庙漏风', '你跟着阿蘅下了一趟山，好几天没练功。破庙漏风']],
  w1_mijing0: [['另一个的名字，你让人刻上了祖师堂的石壁。', '养好伤，他也下了山。另一个的名字，你让人刻上了祖师堂的石壁。']],
  d2_t_heng2: [['阿蘅这回没提剑，捧着一本翻烂了的《百草经》：', '阿蘅捧着一本翻烂了的《百草经》来找你：'], ['你领着她在后山认了一年的草，', '你领着她在后山认草，'], ['秋天演武场有弟子划破了手', '演武场上有弟子划破了手']],
  g4zheng_t1: [['先跟着外门练根基', '先随外门练根基']],
  lg_wen2a: [['灵石有更要紧的用处', '灵石另有急用']],
  n6_r1_heir: [['富户求亲传名分', '富户来给儿子求亲传名分']],
  g2ruan_s1: [['"label":"我陪你走一趟","dao":"yin","kind":"people"', '"label":"我陪你走一趟","dao":"yin","kind":"mind"']], // 你一个人陪着去，跟弟子多不多不相干
  p1_qian_grave_home: [['"label":"我陪你走一趟","dao":"ren","kind":"people"', '"label":"我陪你走一趟","dao":"ren","kind":"mind"']],
  lg_teng8: [['"label":"亲自下山送葬","dao":"ren","kind":"people"', '"label":"亲自下山送葬","dao":"ren","kind":"mind"']],
  xa_d_notes: [['"label":"我陪老弟子从头练","dao":"ren","kind":"people"', '"label":"我陪老弟子从头练","dao":"ren","kind":"mind"']],
  ty_tribute: [['"id":"ty_tribute"', '"id":"ty_tribute","weight":14']], // 认了附庸，催贡的得很快就来
  g2_ty_tribute: [['"id":"g2_ty_tribute"', '"id":"g2_ty_tribute","weight":14']],
  s1_open_debtors: [['后头那几张，有两张是钱伯认不出的假字', '后头那几张，有三张墨还是新的'], ['只还了本，利钱都说情免了。', '只还了本，利钱都说情免了，头七里收的奠仪还有剩。']], // 神识跟后果对上；守孝怎么反倒进钱，写明白
  q_yue_win: [['去渡口接那两个人回来', '接他那两个师兄弟回来']], // 说清楚接谁
  // 案头的事件件自己批、闭关不收帖子以后，还写着“交给执事批”的几张
  w1_mijing0: [['你把门里的事交给执事，挑了', '你跟钱伯交代了一声，挑了']],
  d3_down_debts: [['库里的灵石，撑不过开春了', '欠条再不去讨，就成废纸了']], // 库里有钱的年份也会来，签条别说撑不过去
  drought: [['大旱歉收，账上亏空', '大旱歉收，租子收不上']],
  p10_w_jd1b: [['外头裹一层灵石', '外头裹一层油纸']],
  p8_end_15: [['当月就闭了关。门里的事交给执事。', '当月就闭了关，谁来也不见。']],
  p8_end_3: [['那三件帖子你一件没批，交给了他们。', '那三件帖子你一件没批，还压在案头。'], ['帖子第二天一早由执事批了。', '第二天一早，你靠在床头把那三件帖子批了。'], ['没敢让你看，后来是执事重批的。', '没敢让你看。第二天你自己问起，又撑着重批了一遍。']],
  s2_mj1: [['你把门里的事交给钱伯，自己钻进了那道裂缝。', '你跟钱伯说了一声，自己钻进了那道裂缝。']],
  n6_r3_star: [['门里的事托给了执事，你每年回来看一眼。', '帖子一封封送到荒山上来，你批了再送回去。']],
  n3_v_dao_low: [['你把门里的事交给执事，闭了半年关。', '你闭了半年关，谁来也不见。']],
  p8_first_man_kept: [['钱伯只好替你一件件理。', '你熬了三夜才批完。']],
  n6_d_lo_monk: [['你把门里的事托给执事，跟和尚去了', '你跟和尚去了']],
  n6_traitor: [['不见他，让执事去办', '不见他，让钱伯去办']],
  n3_woodcutter: [['送柴的樵夫{name}摔断了腿', '送柴的樵夫老佟摔断了腿']], // 正文里写死了是老佟
  h3_nian_m1: [['她说刚进山门，就有个背錾子匣的姑娘迎上来，盯着她看了半天', '她说刚进山门，邬念就背着錾子匣迎上来，盯着她看了半天']], // 点进帖子就看不见标题了，正文里要有名字
  mo_old_outer: [['逢{prev}忌日', '逢{prev}生辰']], // 前任也可能是自己传位下山的
  n11_widow_yard: [['逢{prev}忌日', '逢{prev}生辰']],
  g2_enemy: [['"label":"问他另一半要多少"', '"label":"另一半，花钱买下"']], // 批的时候就写明要花钱
  s1_open_l0: [['山上只剩十来个没走的弟子，蹲在院子里啃树皮', '没走的弟子蹲在院子里啃树皮'], ['还是顾那十来个孩子', '还是顾没走的那些孩子'], ['你揣着前任留下的一只玉扳指下了山，在当铺换了二十石糙米，灶房的烟囱当天就冒了烟。只是那只扳指前任戴了一辈子，当铺伙计逢人便说，青崖新掌门师父尸骨未寒，就把遗物拿来当了', '你把祖师堂供着的一对铜烛台揣下山当了，买回二十石糙米，剩下的交给钱伯入账，灶房的烟囱当天就冒了烟。只是那对烛台供了一百多年，当铺伙计逢人便说，青崖的老掌门前脚走，新掌门后脚就来当东西了'], ['在袖子上擦了擦：“米没了', '在袖子上擦了擦，又把缸底那包灵石推到你面前：“就剩这点本钱了。米没了']],
  s1_after_mo: [['禁地口那面石墙，昨夜被人从里面敲了三下', '禁地口有一面石墙，是你接任以后垒的。昨夜，墙被人从里面敲了三下']],
  open: [['三十七个弟子', `${N0}个弟子`], ['院里只站了三十来个人', '院里只站了二十来个人']],
  p1_qian_book: [['“掌门闭关，老朽代批二十七件，错两件。”', '“掌门闭关，老朽看家，办错两件。”'], ['指着那“错两件”说', '指着那“办错两件”说']],
  s1_after_old: [['灵田、库房、丹房、知客各管一摊，小帖子他们批，大事再送来。你的案头薄了一半。', '灵田、库房、丹房、知客各管一摊，来龙去脉问清楚了，再送到你案头。你的案头整齐多了。']],
  // 没人护法也会遇上这两道，不说“护法的弟子”
  q_xuehe_p2: [['入盟行，先交份子钱', '按可以，各家先贴补']], // 灵石是收进来的，原来那句像是青崖掏钱
  jie_heart: [['护法的弟子', '巡山的弟子']],
  jie_thunder2: [['三个弟子被抬下山顶', '两个弟子被抬下山顶']],
  xa_j0_heart: [['护法的弟子', '巡山的弟子']],
  xa_j2_heart: [['您结了婴，能活三百多年。我们呢？', '您结了婴，又能多活几年。我们呢？']],
  xa_r3_history: [['你成了元婴，往后能活三百多年。藏经阁', '你成了元婴，走路没有声音了。藏经阁'], ['掌门，往后的事，您都看得见。', '掌门，往后的事，您比我们看得远。']],
  xa_j1_outer: [['雷还没散，正道盟的巡察使就到了山门口', '雷还没散，丹刚有个影子，正道盟的巡察使就到了山门口'], ['他要你当面出来验，不然，这颗金丹，正道盟只当没有。', '他要你这就出来，当面验根脚。不然，丹结成了，盟里也只当没有。']], // 盲玩：丹还没成，怎么就来验“这颗金丹”
  xa_d_life1: [['筑基寿七十五', `筑基寿${cnNum(REALMS[1].life)}`]],
  n13_lifespan: [['再过二三十年', '再过十来年'], ['寿元多了十几年', `寿元多了${cnNum(REALMS[1].life - REALMS[0].life)}年`], ['寿元又长了十几年', `寿元又长了${cnNum(REALMS[1].life - REALMS[0].life)}年`]],
  // 纪长川这条线原来在论剑会上开头：改成州城庙会的擂台，不跟三年一回的论剑会混
  lg_ji1: [['论剑会上结识', '庙会上结识'], ['州城开论剑会，各派按名次排座。青崖排在最末一席。同坐末席的，是隔河栖云剑派的掌门纪长川，跟你同一年接的位。主事的传下话来：末席两家，只许出一个人上台打擂。', '州城庙会搭了擂台，青崖分在末桌。同桌的是隔河栖云剑派的掌门纪长川，跟你同一年接的位。主事的传话：末桌两家，只许一个人上台。']],
  lg_ji3a: [['论剑会那年', '庙会那年']],
  lg_ji5c: [['论剑会上碰见，纪长川坐首席，你坐次席，中间隔着三个人', '庙会上碰见，纪长川坐东头，你坐西头，中间隔着三桌人']],
  lg_ji7: [['末席只许上一个', '这桌只许上一个'], ['论剑会，又是末席', '庙会，又拼一桌'], ['州城又开论剑会', '州城庙会又搭了擂台'], ['同一席', '同一桌'], ['这一席', '这一桌'], ['这么一席', '这么一桌'], ['论剑会上', '州城庙会上'], ['同席', '同桌'], ['末席谁也', '末桌谁也'], ['挤一席', '挤一桌'], ['那一席', '那一桌']],
  arc_lu_b: [['州城的论剑会', '州城的擂台']],
  f1_heng_realm: [['那年青崖在盟里的位次，降了一等', '那年盟里发帖子，独独漏了青崖']],
  h1_heng_nobody: [['去论剑会上露个面', '去州城擂台上露个面'], ['那年论剑会，你上台', '那年州城摆擂，你上台'], ['论剑会上你', '擂台上你']],
  lt_tianyan_hui: [['论剑会', '论道会']],
  xb_lu4: [['论剑会上', '擂台上']],
  xc_d_contest: [['第二年论剑大会上', '第二年州城的少年擂上']],
  st_dis_shen_2: [['在论剑会上', '在州城擂台上']],
  // 正文写的数跟实得的对不上的（2026-12-24 核数）：灵石
  e1_cultivator_gift: [['匣子里是三十多块灵石和一张兽皮地图', '匣子里是一百四十块灵石和一张兽皮地图']],
  xc_d_mirror: [['他伸出三根手指，“三百灵石，镜子归你', '他张开一只手，翻了三回，“一百五十灵石，镜子归你'], ['他伸出三根手指，“价钱没涨，三百灵石', '他张开一只手，翻了三回，“价钱没涨，一百五十灵石'], ['他伸出三根手指，手指有点抖，“三百灵石', '他张开一只手，翻了三回，翻得有点慢，“一百五十灵石']],
  xc_gov1: [['一人一张，一张十块灵石', '一人一张。青崖这一门，合收一百五十灵石'], ['按人头领度牒', '交钱领度牒']],
  xa_d_scroll: [['二十灵石买下，你参了一个月', '三十灵石买下，你参了一个月']],
  xb_qian1: [['月底对不上二十灵石', '年底一盘库，对不上八十灵石']],
  xb_shen4: [['隔天还是让钱伯送去一百四，才', '隔天钱伯上下跑了三趟，磨到一百四十灵石，才']],
  n14_branch_toll: [['库里少了一百五十块。', '库里少了一百五十块灵石。']],
  n4_loan_2a: [['“当年的钱，我来还了，十倍。”', '“当年的钱，我来还了，翻一番。”'], ['他把多出来的那份送去山下义仓，只收了本钱', '他把多出来的那份送去山下义仓，只收回当年的本钱']],
  // 人数
  n3_petition: [['领头的被逐出了山门', '领头的三个被逐出了山门'], ['领头的被逐，外门一夜之间走了十几个，都是跟他同乡的', '领头的三个被逐，外门一夜之间又走了三个，都是跟他们同乡的']],
  s1_plot1: [['那夜就走了七个', '那夜就走了五个']],
  g3_factions_bai: [['白二郎带着十几个人下了山，你让钱伯给每人', '白二郎带着五个人下了山，剩下的舍不得走。你让钱伯给走的每人'], ['半年后，那十几个人在州城开了武馆', '半年后，那几个人在州城开了武馆']],
  n3_v_factions: [['西院走了七八个新弟子，东院也有几个老弟子说要去别派', '西院走了四个新弟子，东院也有几个老弟子说要去别派']],
  e1_scholar_cold: [['青崖有七八个弟子没考过', '青崖有三个弟子没考过']],
  mutiny_hint: [['真有三个人站了出来。他们把话说完，当天就收拾东西下了山，还带走了两个小的', '真有两个人站了出来。他们把话说完，当天就收拾东西下了山，还带走了一个小的']],
  s2_song_first: [['一下子走了五六个', '一下子走了四个']],
  n3_v_crowd_gate: [['那年青崖多了七八十个人，伙房一天做五顿饭', '草棚里挤过七八十个人，伙房一天做五顿饭，熬到入冬还剩八个']],
  xb_lu1: [['"fx":{"m":-2},"kind":"people","set":"xb_lu1","aff":{"lu":-1}', '"fx":{"m":-2,"d":2},"kind":"people","set":"xb_lu1","aff":{"lu":-1}'], ['把碗往桌上一放就走。被他伤的那个师弟手好了以后，倒是头一个又去找他对练的。', '把碗往桌上一放就走。这事传下了山，说青崖的剑先伤自己人。那个师弟手好了，倒是头一个又去找他对练。']],
  w1_tianzai0: [['旱了两年，入夏又起了瘟疫', '旱了两年，开春又起了瘟疫']], // 江湖大事一季一步：春、夏、秋
  w1_tianzai2b: [['开春，瘟疫退了，雨也下透了', '入秋，瘟疫退了，雨也下透了'], ['干了一整个春天', '干了一整个秋天'], ['秋后，供奉又一担一担送上山来了', '第二年，供奉又一担一担送上山来了']],
  w1_tianzai2a: [['疫后孤儿去留', '疫后剩下四十多个孤儿'], ['入冬，瘟疫退了', '入秋，瘟疫退了'], ['"fx":{"p":6,"l":-8,"d":-2}', '"fx":{"p":6,"m":-6,"d":-2}'], ['"fx":{"p":2,"l":-8,"m":-4}', '"fx":{"p":2,"m":-9}'], ['拉着手不肯放，最后还是分开了。', '拉着手不肯放，最后还是分开了。里正在边上看着，没说谢。'], ['四十多个孩子上了名册，灶房多支了两口大锅', '四十多个孩子，大些的十四个上了名册，小的先寄在灶房养着，灶房多支了两口大锅'], ['头一年他们只会哭', '头一年小的只会哭'], ['留下的二十来个，干活很卖力', '留下的有六个，干活很卖力']],
  w1_lingmai2b: [['有三个没救过来，葬在了后山', '九个都没救过来，葬在了后山']],
  n3_v_merge: [['清风派的十几个弟子搬上了青崖', '清风派肯跟来的七个弟子搬上了青崖']],
  // 写着每季、每年收，其实只收一回的
  n1_mill: [['租，租子要二十灵石', '租，头两季先交二十灵石'], ['咬着牙答应了，每季二十灵石送上山', '咬着牙答应了，头两季的租子二十灵石，当天就送上山'], ['每季十灵石的租子按时送到。', '头一季的十灵石租子按时送到。']],
  n3_boundary: [['让他按年交地租', '让他补一年地租'], ['拉长着脸签了租契，每年交二十灵石地租', '拉长着脸，补了二十灵石地租'], ['拉着脸签了契，羊一头一年交多少钱', '拉着脸，按羊头交了一回草钱']],
  feng_jing_poach: [['借出去，按年收租', '借出去一年，先收租钱'], ['去了天衍宗，每年送回三十灵石的租钱', '去了天衍宗一年，租钱三十灵石先送上了山'], ['去了钱庄，每年送回一笔租钱', '去了钱庄，头一笔租钱当月就送上了山']],
  mo_latrine: [['有一个挑完当天就下了山', '挑完的人一连几天没人肯挨着他坐']],
  mo_matchmaker: [['钱伯开口要了一份礼。员外嫌青崖卖徒弟，亲事拖着拖着就黄了。', '钱伯开口要了一份礼，员外给了，脸色却不好看。亲事拖着拖着就黄了，礼也没好意思要回去。']],
  n1_guests: [['收了半年刚好回本', '收了半年，回了本，还有点富余']],
  n4c_feng_ying_vassal: [['收下，按年进贡', '收下头一年的贡'], ['小门派每年秋天送一车山货上来，折二十灵石。他们的掌门每回都跪着递单子', '小门派那年秋天送了一车山货上来，折二十灵石。他们的掌门跪着递单子']],
  p4_ty_lease: [['往后每年秋天，一车灵石从后山那边送过来', '那年秋天，一车灵石从后山那边送过来']],
  // 第二遍（一句句对过）：价钱写小了的（原版把“一份”写成一灵石，实扣的是十灵石）、说一半实收不到一半的
  sword: [['一百五十灵石', '一百六十灵石']],
  escort: [['酬金只拿到一半，赵镖头一路脸色难看', '酬金没拿着，反赔了二十灵石，赵镖头一路脸色难看']],
  hunt: [['熊胆卖了个好价钱，库房多了一笔进项。', '熊胆卖了二百灵石，赏钱和药钱去了六十。'], ['熊胆卖了好价，没伤一个人，只是陆青', '熊胆让竹子扎破了，只卖出一百灵石。人一个没伤，只是陆青']],
  d1_cm_iou: [['借了青崖派三十灵石', '借了青崖派八十灵石'], ['嘴里念着连本带利八十灵石', '嘴里念着八十灵石'], ['钱伯只收回了本钱', '钱伯只收回了个零头']],
  e1_iou_son: [['那三十灵石，得有人替他还上', '那八十灵石，得有人替他还上'], ['三年后账扣完了，他没走', '三年后账扣了一半，你让钱伯把剩下的销了。他没走']],
  xa_pre_pill: [['你把剩下的半颗买了，价钱也砍了。', '剩下的半颗，他咬死要一百四十灵石，你买了。']],
  mo_zongzi: [['一人两个要四灵石；只放红枣，一灵石就够', '一人两个，要二十灵石；只放红枣，十灵石就够']],
  mo_tea: [['明前茶一斤给五灵石', '明前茶一斤给两灵石'], ['称走了十二斤', '称走了十斤']],
  n1_purse: [['钱袋里有七灵石', '钱袋里有十灵石'], ['小豆子把钱袋送了去，孙家留他吃了顿饭', '小豆子把钱袋送了去，还替他家垫了药钱，孙家留他吃了顿饭'], ['翻了账本说是西村林家打的。', '翻了账本说是西村林家打的，链子也给接好了，收了工钱。']],
  n3_lostcoin: [['小豆子揣着一块灵石去镇上打灯油', '小豆子揣着十块灵石去镇上打灯油']],
  n3_overpaid: [['孟三斤一路嘟囔着送了回去。', '孟三斤一路嘟囔着送了回去，还搭了一盒点心。']],
  n3_bigpot: [['出价三灵石', '出价二十灵石']],
  n3_candytab: [['欠了一灵石还多', '欠了十灵石还多']],
  n3_fishpond: [['鱼苗钱不过一灵石', '鱼苗钱不过十灵石']],
  n3_liusick: [['一副药要一灵石', '一副药要十灵石']],
  n3_incense: [['一小炉要两灵石，听说点上能睡到天亮', '点一季要二十灵石，听说能睡到天亮']],
  n3_gilt: [['重新描金要三灵石', '重新描金要三十灵石']],
  n3_gold: [['贴一层金箔，要四灵石', '贴一层金箔，要三十灵石'], ['匠人给祖师像刷了一层新漆。', '匠人给祖师像刷了一层新漆，比贴金省了十灵石。'], ['补了几片青瓦，雨天不漏了。', '补了几片青瓦，雨天不漏了，比换琉璃瓦省了十灵石。']],
  n4c_salt: [['每月借道走一趟货，一趟给三灵石', '每月借道走一趟货，一季给二十灵石']],
  n5_dupbooks: [['一箱破旧抄本卖了出去，书商挑三拣四压了价。', '两箱破旧抄本卖了出去，书商挑三拣四，一块也没多给。']],
  n5_herbcontract: [['包给他，再抬两成价', '包给他，价钱抬一倍']],
  n5_chestnut: [['能卖五六块灵石', '能卖二十来块灵石']],
  n5_caravanstore: [['愿出五块灵石', '愿出十块灵石'], ['收，要他先付十块', '收，要他先付二十块']],
  n5_fakeginseng: [['只花了五块灵石', '只花了二十块灵石']],
  n5_favorcall: [['钱伯把那页账折了个角，放下了。', '钱伯把那页账折了个角，放下了，转身去米铺赊了一担米。']],
  n5_floodcargo: [['少说值三十块灵石', '少说值二十块灵石']],
  n5_qingmingpaper: [['买纸钱香烛要花一块灵石', '买纸钱香烛要花十块灵石'], ['坟头露了出来，光秃秃的。', '坟头露了出来，光秃秃的，账上省下十灵石。']],
  n5_richfood: [['光肉钱一个月就要三块灵石', '光肉钱一个月就要十块灵石']],
  n5_spiritstone: [['一块要两块灵石', '一块要十灵石']],
  n5_stallfee: [['摊子挪到了坊市的偏角，摊位钱还是一块。', '摊子挪到了坊市的偏角，一年省下十来块摊位钱。']],
  n5_windfall: [['木行收一根要给一块灵石', '木行收一根给三块灵石']],
  n8_meng_honest: [['账上多出三灵石', '账上多出十灵石']],
  n10_alliance_dues: [['外加三块灵石', '外加十块灵石']],
  n10_escort_hire: [['镖局开价六块灵石', '镖局开价二十块灵石']],
  n10_market_duty: [['不值的出一块灵石', '不值的出十块灵石']],
  n10_shelter_debt: [['青崖替他还了债，他在山上劈了一年柴。', '青崖先替他还了十块，余下的立了字据，他在山上劈了一年柴。']],
  n12_fn_box: [['原样锁回去，那袋灵石里的二十块入了账。', '原样锁回去，又从那袋里取了二十块灵石入账。']],
  n13_patron: [['韩家的供奉减了一半', '韩家的供奉减了一大半'], ['供奉只送了一半', '供奉只送来三十块灵石']],
  n13_seal: [['是个落第的书生。钱追回来一半。', '是个落第的书生，钱早花光了。']],
  xa_pre_guard: [['快了，就这一两年。', '您这修为到火候了，渡劫是早晚的事。'], ['渡劫的时候，门外总得', '门外总得'], ['挑人只看谁会说话。', '挑人只看谁会说话。守门的事，就这么散了。']],
  // 头一回渡劫就冒出个葛老：先说清是哪儿的人（盲玩：天雷里突然冒出来，头一回听说）
  q_xuehe_p1: [['要去守山道，从院门口一直排到伙房。刘婶掂了掂勺，每人多给了半勺。', '要去守山道。钱伯开了库房，一人发了一双厚鞋。']],
  n4c_ghost_marry: [['入夏三个月没下雨', '三个月没下雨']],
  n12_fj_masons: [['开春要运一车石灰上山刷墙', '要运一车石灰上山刷墙']],
  xc_zai2: [['那年夏天，后山的石屋住满了人', '没过多久，后山的石屋就住满了人']],
  n11_goose_gate: [['伙房养的那只大白鹅，入夏以后不知怎么占了山门。', '伙房养的那只大白鹅，不知怎么占了山门。']],
  xa_j0_thunder: [['葛老隔着院墙喊', '丹房的葛老隔着院墙喊']], xa_j1_thunder: [['葛老在门外急得跺脚', '丹房的葛老在门外急得跺脚']],
  g4ruo_join: [['收下，云水观那边我去说', '收下，观里我去说']],
  n13_tax: [['数目里有十块是书吏自己加的', '数目里有二十块是书吏自己加的'], ['书吏多报了十块', '书吏多报了二十块'], ['数目少了十块', '数目少了二十块'], ['册子上青崖的山头少画了一半。税是少了，往后', '册子上只画了山门那一小块，税就免了。往后']],
  // 骗局，没有赢的可能：不写“赌一把”
  n12_fj_seaship: [['入一股，赌一把', '入一股']],
};
// 改过的数：帖子 → 哪一句 → 换上的那几样（fx 整个换；fail 里写了的换，写 null 就是不会办砸）。庶务的换写法写成 '1.o0'，拖成急件的写成 'esc.o1'
const G = { fail: { gold: true } }; // 砸了付的就是正文写明的那笔，不放大
const NUM = {
  pill_big: { right: { fail: { gold: true } }, m0: { fail: { gold: true } }, m1: { fail: { gold: true } } }, // 炸炉：药材钱加修墙，照写的数赔（盲玩：“先炼一小炉”炸了要一百六，整炉才一百八）
  w1_lingmai1a: { left: { fx: { l: 8, m: -6, d: -1 } } }, w1_lingmai1b: { left: { fx: { l: 7, m: -4, d: -1 } } }, w1_lingmai2a: { right: { fx: { l: 18, m: -8, d: -6, p: -3 } } }, w1_lingmai2b: { left: { fx: { l: 16, p: -9, m: 4, d: -4 } } }, // 灵脉往后每季都有进项
  q_xuehe_mid: { left: { fx: { m: 5, l: -8, p: 2 } } }, // 红绳上多出来的两个，也跟着上了山
  // 写明了价钱，砸了却多扣的
  xa_pre_pill: { left: G, m0: G, m1: { fail: { fx: { m: -6 } } } }, d3_road_stall: { left: G }, n6_stolen_manual: { left: G, right: G }, arc_gan_4: { m0: G }, p8_first_heng_loan: { right: G },
  g4ruo_s1: { m0: G }, d3_road_inspector: { m0: G }, xa_d_scroll: { left: G, right: G }, xb_shen4: { left: G, right: G, m1: G },
  xa_hurt_salve: { left: { fx: { l: -24, x: 8 }, fail: { fx: { l: -24, x: -4 }, gold: true } } }, // 八十一盒，三盒
  xb_man3: { left: { fail: { fx: { l: -20, m: -2, p: 1 }, gold: true } } }, // 二百灵石
  xb_lu2: { m0: { fx: { l: 9, m: -2 } } }, // 三百的三成
  // 末一回这几句，话读下来不算如愿：走了四个、册子没并、剑断了人没等到、真话叫书商删了（heart.js 的 gladOf）
  arc_shen_a: { right: { sad: true }, m0: { sad: true } }, arc_lu_a: { right: { sad: true } }, arc_liang_a: { right: { sad: true } },
  heng_wed: { left: { legacy: { name: '镇上的学堂', k: 'p', v: 1, years: 20, line: '镇上那间学堂里，每年总有一个孩子要上山来。', glad: true } } }, // 两间学堂并成一间，正是她想要的（gladOf：批了就算如愿）
  xc_d_mirror: { left: { fx: { l: 15 }, fail: { fx: { l: -15 }, gold: true } } },
  // 写着走两个扣一个的
  due_fever: { 'esc.o1': { fx: { l: 2, p: -2, d: -1 } } }, due_grain: { o2: { fx: { d: 1, p: -2 } } }, n3_bulk: { o0: { fx: { l: 2, p: -2 } } }, n6_dummy: { o0: { fx: { l: 1, p: -2 } } },
  n7_embezzle_rumor: { o1: { fx: { d: 1, p: -2 } } }, n9_lion: { o2: { fx: { d: 1, p: -2 } } }, due_flood: { 'esc.o1': { fx: { l: 2, p: -3 } } }, due_well: { 'esc.o1': { fx: { p: -4, d: -1 } } },
  n4c_sworn: { '1.o0': { fx: { p: 2, d: -1 } } }, n13_outer_flood: { o2: { fx: { l: 10, m: -3, p: 2 } } },
  // 一张里头没人该选的那句（花钱消灾的：花得少一点，稳办成）
  bandit: { m0: { fx: { l: -4, d: -2 }, fail: null } }, ty_tribute: { left: { fx: { l: -9, d: -2 }, fail: null } }, ty_revenge: { left: { fx: { l: -9, m: -5, d: -2 }, fail: null } },
  rich: { right: { fx: { l: -8, m: -2, d: 2 } } }, xc_d_lax: { right: { fx: { l: -6, d: 3 } } }, g2_room: { m0: { fx: { d: 3 } } },
  s1_pup3: { m0: { fx: { p: -2, x: -2, d: -1 } } }, n4_loan_2a: { left: { fx: { l: 16, m: 2, d: -2 } }, right: { fx: { l: 8, d: 4, m: -3 } }, m0: { fx: { l: 8, m: 4 } } },
  sword: { right: { fx: { l: -16, m: 5, x: 3 } }, m0: { fx: { l: -8, x: 2, m: 2 }, fail: { fx: { l: -8, m: -3 }, gold: true } } }, // 工钱减半，就是一半
  n3_incense: { o0: { fx: { x: 1, d: -1 } } }, // 坐到天亮，不会多出灵石
  n1_guests: { o1: { fx: { l: 1, m: -1 } } }, lamp: { o0: { fx: { l: -2, x: 1 } }, '1.o0': { fx: { l: -2, p: 1 } }, '2.o0': { fx: { l: -2, p: 1 } } },
  // 正文写着真收了钱的（没写数的庶务批语不再凭空进灵石，engine.js 的 EMPTY_FX）
  mo_latrine: { o1: { fx: { l: 1, d: -1 } } }, mo_tianyan_pass: { o2: { fx: { l: 1, m: -1 } }, '1.o2': { fx: { l: 1, m: -1 } } }, mo_matchmaker: { o1: { fx: { l: 1, m: -1 } }, '1.o1': { fx: { l: 1, m: -1 } } },
  mo_visit: { o1: { fx: { l: 1 } } }, mo_old_outer: { o1: { fx: { l: 1 } }, '1.o1': { fx: { l: 1 } }, '2.o1': { fx: { l: 1 } } }, mo_dis_broke: { o1: { fx: { l: 1 } } }, mo_termite: { o1: { fx: { l: 1 } } },
  mo_rest: { o1: { fx: { l: 1 } }, '1.o1': { fx: { l: 1 } } }, gift_in: { o1: { fx: { l: 1 } } },
  // 躲不开的帖子（弟子、大事、江湖大事），每句都要花钱的，留一句不花钱：正文里本来就没写花钱
  xc_d_temple: { m0: { fx: { m: 4, x: -4 }, fail: { fx: { m: -4, x: -2 } } } },
  arc_heng_5: { right: { fx: { m: 6, d: -5 } } }, p10_w_jd1b: { left: { fx: { x: -3, m: 3 } } }, q_dihuo_1: { m1: { fx: { m: -3 } } }, q_yue_p1: { right: { fx: { d: -3 } } },
};
// 补的记号：帖子 → 哪一句（.fail 是砸了那边，前头带减号的是拿掉）；NOT 是有了这个记号就不出
// 砸了跟成了结果相反的，后文也得换一头（2026-12-25 挨张对过：孩子全被带走了，几十年后却还“在贵派是什么人”）
const VEIN_OFF = '-c_lm_whole -c_lm_half -c_lm_part -c_lm_thin -c_lm_feud -c_lm_pay -lm_split';
const VEIN_NEW = VEIN_OFF.replace(' -lm_split', ''), VEIN_ALL = '-c_lm_half -c_lm_part -c_lm_thin -c_lm_pay -lm_split'; // 整条到手：先前那半条并进来
const TAG = { s1_open_r0: { right: 'r0_out', 'm0.fail': 'r0_out' }, xa_pre_guard: { right: 'xa_guardy', 'right.fail': '-xa_guardy' }, w1_zhengmo2b: { 'm1.fail': '-c_zm_kids c_zm_gave' }, s2_tyn_none: { 'm0.fail': '-c_tyn_side c_tyn_out' }, xueyi: { 'm1.fail': '-gave_xueyi' },
  // 灵脉每季的进项跟着帖子走：封了就没了，分出去一半就减半（engine.js 的 veinOf）
  w1_lingmai2a: { right: VEIN_ALL, m1: 'lm_shut', 'm1.fail': '-lm_shut' },
  // 灌了、卖了、判给了别人，前几代留下的那几份灵脉也就没了；重新分一半的，只剩这一半（隔几代江湖大事会再来一回）
  w1_lingmai1a: { left: VEIN_NEW }, w1_lingmai1b: { left: VEIN_NEW, 'right.fail': VEIN_OFF },
  w1_lingmai2b: { left: VEIN_ALL, right: VEIN_OFF, m0: VEIN_OFF, 'm0.fail': VEIN_OFF }, n5_lm_half: { right: 'c_lm_thin', 'left.fail': 'c_lm_thin', m1: VEIN_OFF },
  n5_lm_whole: { right: VEIN_OFF, m0: VEIN_OFF }, n5_lm_feud: { right: '-c_lm_whole c_lm_part', 'left.fail': '-c_lm_whole c_lm_part', m0: 'c_lm_pay', 'm0.fail': '-c_lm_pay' } };
const NOT = { s1_after_r0: ['r0_out'] };
const spot = (c, k) => (k[0] === 'm' ? c.more?.[+k.slice(1)] : k[0] === 'o' ? c.opts?.[+k.slice(1)] : c[k]);
const mark = (c0) => {
  if (!TAG[c0.id] && !NOT[c0.id]) return c0;
  const c = JSON.parse(JSON.stringify(c0));
  for (const [path, f] of Object.entries(TAG[c.id] || {})) { const [k, z] = path.split('.'), o = spot(c, k), t = z ? o?.fail : o; if (!t) throw new Error(`${c.id} 里没有 ${path}`); for (const w of f.split(' ')) { const [key, id] = w[0] === '-' ? ['unset', w.slice(1)] : ['set', w]; t[key] = [...[].concat(t[key] || []), id]; } }
  if (NOT[c.id]) c.req = { ...c.req, not: [...(c.req?.not || []), ...NOT[c.id]] };
  return c;
};
const renum = (c0) => {
  if (!NUM[c0.id]) return c0;
  const c = JSON.parse(JSON.stringify(c0));
  for (const [path, v] of Object.entries(NUM[c.id])) {
    if (/o\d$/.test(path) !== !!c.opts) continue; // 帖子和庶务有同名的（lamp）
    const [u, k] = path.includes('.') ? path.split('.') : ['', path];
    const o = spot(!u ? c : u === 'esc' ? c.esc : c.alt?.[+u - 1] || {}, k);
    if (!o || (v.fail && !o.fail)) throw new Error(`${c.id} 里没有 ${path}`);
    if (v.fx) o.fx = v.fx;
    if (v.fail === null) delete o.fail; else if (v.fail) Object.assign(o.fail, v.fail);
    if (v.legacy) o.legacy = v.legacy;
    if (v.sad) o.sad = true;
  }
  return c;
};
// 精明的批语：道心少扣一点（−2 到 −4 各减一）。原来一路精明的，二十八回倒有二十八回是道心见底
const lighter = (f) => (f?.d <= -2 ? { ...f, d: f.d + 1 } : f);
const jingOpt = (o) => (o?.dao === 'jing' && !o.raw ? { ...o, fx: lighter(o.fx), ...(o.fail ? { fail: { ...o.fail, fx: lighter(o.fail.fx) } } : {}) } : o);
const ease = (c) => (c.trial !== undefined ? c : { ...c, left: jingOpt(c.left), right: jingOpt(c.right), ...(c.more ? { more: c.more.map(jingOpt) } : {}) });
// 庶务里样样不如旁边那句的，按性子补一点：精明少花一份，避世、仁厚心里踏实，强硬有个名声。有下文的（mark、tx、seed）不算
const FXK = ['l', 'p', 'm', 'd', 'x'];
const fxOf = (o) => (Object.keys(o.fx || {}).length ? o.fx : EMPTY_FX[o.dao] || { d: 1 });
const under = (a, b) => { if (a.mark || a.tx || a.seed || b.mark || b.tx || b.seed) return false; const A = { ...fxOf(a), a: a.aff || 0 }, B = { ...fxOf(b), a: b.aff || 0 }, K = [...FXK, 'a']; return K.every((k) => (B[k] || 0) >= (A[k] || 0)) && K.some((k) => (B[k] || 0) > (A[k] || 0)); };
const evenOpts = (u, t) => {
  const os = u.opts.map((o) => ({ ...o }));
  for (const o of os) for (let i = 0; i < 3 && os.some((b) => b !== o && under(o, b)); i++) {
    const f = { ...fxOf(o) }, said = SAYS_L.test(`${u.text || t.text || ''}${u.scene || t.scene || ''}${o.label || ''}${o.res || ''}`);
    const k = o.dao === 'jing' && f.l < -1 && !said && !i ? 'l' : o.dao === 'ying' ? (i ? 'd' : 'm') : i ? 'm' : 'd';
    f[k] = (f[k] || 0) + 1; if (!f[k]) delete f[k];
    o.fx = Object.keys(f).length ? f : { l: 0 };
  }
  return os;
};
export const evenChore = (t) => ({ ...t, opts: evenOpts(t, t), ...(t.alt ? { alt: t.alt.map((a) => (a.opts ? { ...a, opts: evenOpts(a, t) } : a)) } : {}), ...(t.esc?.opts ? { esc: { ...t.esc, opts: evenOpts(t.esc, t) } } : {}) });
// 隔代重来的那几句（again、re）也删短些：只删，不添。2026-12-25
const LATE = {
  xc_d_fake: [["捕快抹了把汗，“贵派的名号，在山下真好使。”年轻人跪着", "年轻人跪着"], ["这回上山的不止捕快和犯人，后头还跟着个披麻的汉子，一路没吭声。捕快把人往前一推：“又是挂着青崖名号画符的", "捕快又押了个人上山，后头跟着个披麻的汉子，一路没吭声。“又是挂着青崖名号画符的"]],
  xc_d_guests: [["，筐沿上还插着几张。有请题匾的", "。有请题匾的"], ["他把筐放下，先灌了半碗凉茶，才哑着嗓子说：", "他哑着嗓子说："], ["样样都有，有一家还附了块空匾，木头是上好的楠木。", "样样都有。"]],
  d3_road_cultivator: [["拿袖子按着，血把半边道袍泡透了。", "拿袖子按着。"]],
  d3_road_child: [["庙门歪了半扇，供桌腿上刻满了歪歪扭扭的道道，像是有人等人时一道一道划的。", "供桌腿上刻满了歪歪扭扭的道道，是有人等人时划的。"]],
  s1_heir_outer: [["可你的名字在名册上还写在外门那一页，内门的执事们", "内门的执事们"]],
  d2_t_heng1: [["师兄没说什么，她先红了脸，当晚把袖子缝好了送回去", "她当晚把袖子缝好了送回去"], ["第三式刺了一上午，草人左边的袖子扎成了一绺一绺，胸口一个眼儿也没有。", "第三式刺了一上午，草人胸口一个眼儿也没有。"]],
  d1_cm_iou: [["钱伯拿砚台压住借据一角，压了半天才开口：“这一笔", "钱伯看了半天：“这一笔"]],
  xc_d_lecture: [["书院的山长又上山了。轿子停在山门外，他自己走完最后一段石阶，扶着门框喘了好一阵。", "书院的山长又上山了，扶着门框喘了好一阵。"]],
  xc_d_statue: [["跟在后头，一路给脚夫递水。到了山门口，他擦着汗说：", "跟在后头，擦着汗说："]],
  xa_r1_ears: [["你忘了？”你还听得出，两人的筷子都停了。", "你忘了？”"]],
  p4_w_sc0: [["来报信的里正换了人，是当年跟着跪在山门口的一个后生，如今胡子也花白了。", "来报信的里正，是当年跪在山门口的那个后生，胡子也花白了。"]],
  p10_w_zy0: [["来请的是他的徒弟，已经蓄了须，拂尘柄在掌心敲了敲", "来请的是他的徒弟，拂尘柄在掌心敲了敲"]],
  p10_w_jd0: [["白家商号的少掌柜，袖子里一样揣着算盘。", "白家商号的少掌柜。"]],
  xc_d_mirror: [["见你来了，他收了镜子，弯腰行了个西边的礼：", "见你来了，他收了镜子："], ["让他们轮着照，照得一个个龇牙咧嘴。", "让他们轮着照。"], ["他从包袱里捧出那面铜镜，镜面磨得比从前还亮：", "他从包袱里捧出那面铜镜："], ["又来了，骆驼换了一头，毛色发白。他从驼峰中间", "又来了。他从驼峰中间"]],
  g4_name_duel: [["，剑鞘拿麻布裹着，只露出一截红穗子。他拱手说", "。他拱手说"]],
  p4_fist_shut: [["马换了一匹黑的，他鬓角白了，嗓门还是那么大：", "他鬓角白了，嗓门还是那么大："], ["青崖上下，没一个人下石阶", "没一个人敢下石阶"]],
  arc_heng_t: [["说这话的时候，她脑袋还歪着", "她脑袋还歪着"], ["我一坐下，就去听门响，夜里起来看了好几回，都没人。", "我一坐下，就去听门响。"]],
  s1_after_old: [["，纸黄得发脆，是更早一位掌门留的。", "，是更早一位掌门留的。"], ["又在箱底翻出一叠手札，字从工整写到歪斜。他捧来时，底下", "又在箱底翻出一叠手札，底下"]],
  s1_fame1: [["往后同进同退，南边正要贵派这样的名门。", "往后同进同退。"]],
  g4_name_cure: [["弟子们面面相觑，管账的翻遍了书，回来还是那句话：", "管账的翻遍了书，还是那句话："]],
  g4_rule_kneel: [["赶上连日下雪，她膝下的雪化了又冻，嘴唇发紫。", "赶上下雪，她膝下的雪化了又冻。"]],
  xa_d_qi: [["，案头的砚台翻了，墨淌了一地。", "。"]],
  xa_d_core: [["他袖子撕了道口子，自己拿布缠着。妖丹剖出来", "妖丹剖出来"], ["葛老拄着拐出来，看着他们剖开肚子，取出一颗鸽蛋大的妖丹", "剖开肚子，取出一颗鸽蛋大的妖丹"]],
  d2_t_lu2: [["，抬着桶，裤腿湿到膝盖，说想跟他学剑", "，抬着桶，说想跟他学剑"]],
  xa_d_channel: [["年纪不小了，手掌上全是挑水磨出来的茧。", "年纪不小了。"]],
  xc_d_match: [["布庄跟青崖这门亲，看来是躲不开了。", ""]],
  xc_d_herb: [["，是师兄弟拿竹竿够上来的，脚踝肿得像个馒头。", "，脚踝肿得像个馒头。"]],
};
// 正文删短以后，神识、后果里还提着删掉的东西（v20/orphan.mjs 筛出来的）
const TAIL = {
  // 2026-12-25 人数跟门里对不上的不写数（v20/headcount.mjs）；山匪在黑松岭，狼在老林子
  xb_shen4: [['他身后站了二十几个外门弟子', '他身后站了一排外门弟子']],
  w1_tianzai2b: [['你派了三十个弟子下山', '你派了一队弟子下山']],
  w1_lingmai0: [['你派了二十个弟子去涧边', '你派了一队弟子去涧边']],
  n3_petition: [['外门四十来个弟子跪满了前院', '外门弟子跪满了前院']],
  p10_w_yw1b: [['你派了二十个弟子去药王谷', '你派了一队弟子去药王谷']],
  arc_luo_b: [['带着三十支火把去找', '打着火把去找']],
  low_l_work: [['去黑松岭打狼', '去老林子打狼'], ['十来个人进了岭子', '十来个人进了林子']],
  xb_heng2: [['破庙那几个的柴', '破庙里那些孩子的柴'], ['破庙那几个孩子', '破庙里的孩子']],
  g2luo_s1: [['那人当年在落霞宗山门口推过她一把。她记了这些年。', '落霞宗没要她那天，那人在山门口推过她一把。她一直记着。']],
  xc_d_guests: [["楠木空匾是钱庄送的，掌柜塞了知客弟子一个红封，要他把匾摆在最上头。", "压在最上头那张是钱庄的。掌柜塞了知客弟子一个红封，要他这么摆。"]],
  xa_d_core: [["胳膊上那一道是山魈抓的，伤口有点发黑。他没给葛老看", "巡山弟子胳膊上叫山魈抓了一道，伤口有点发黑。他没给葛老看"]],
  open: [["眼前全是那一抽屉欠条", "眼前全是没批的帖子"]],
  g4_relic_notes: [["每个抄本第三十七页都不一样", "每个抄本上，那句话都不一样"]],
  arc_ruo_bye: [["第二天她把被子抱了回去，", "第二天她把交上去的被子抱了回来，"]],
  // 原文自己的小毛病：接手的人是头一回当掌门；欠着账也写“厚起来”；来的只有五个；青崖穿灰的
  open2: [["又得靠你了", "往后得靠你了"]],
  q_xuehe_win: [["青崖的家底是那年厚起来的。", "归了青崖的库。"]],
  q_xuehe_p2: [["隔着岭救不了，都搬来", "隔着岭救不了，能打的过来"]],
  lg_ji2: [["青崖弟子的白衣", "青崖弟子的灰袍"]],
};
for (const L of [LATE, TAIL]) for (const [id, list] of Object.entries(L)) (FIX[id] ||= []).push(...list);
// 这四件江湖大事，原版没写“又来了”的说法：隔几代重来，头一张换这几句
const AGAIN = {
  w1_zhengmo0: '血河宗又出世了，北边一座城一夜没了灯火。来的巡察使换了个年轻的，把征召令拍在案上：“盟里翻了旧册子，上一回青崖是记在册上的。这回照旧，各派出弟子十人，随盟军北上。不出人的，出灵石。”',
  w1_lingmai0: '鹰嘴涧又塌了一回，露出来的石纹比上回还长，摸上去一样是温的。“旧界桩全埋在土里了。”巡山弟子说，“青松观、天衍宗今早都去插了新桩，插得比上回还往里。”',
  w1_tianzai0: '又旱了两年，开春瘟疫也跟着来了。山下七个村子，一个月死了几十口。里正带着村民跪在山门外，有人抱着发烫的孩子。“老辈人说，那年也是跪在这儿。求仙师开开门，让病人上山躲一躲。”',
  w1_mijing0: '东海雾隐岛的雾又散了。上一回秘境合得急，门没关严，盟里说还能再开四十九天。信使放下两枚玉牌：“进去的，有人出来就成了金丹，也有人连骨头都找不回。盟里照旧不许私卖名额，天衍宗照旧放了话，出高价收。”',
};
const fix = (c0) => {
  const c1 = SEA[c0.id] ? { ...c0, sea: SEA[c0.id] } : c0;
  const c = AGAIN[c1.id] ? { ...c1, again: { text: AGAIN[c1.id] } } : c1;
  if (!FIX[c.id]) return c;
  return JSON.parse(FIX[c.id].reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error(`${c.id} 里没有“${a}”`); return t.replaceAll(a, b); }, JSON.stringify(c)));
};
// 快：后果分两页的，合起来不长就并成一页；开头三页的帖子抽掉当中那页
const JOIN_MAX = 100; // 再长就要滚了，还是分两页
const join = (x) => (Array.isArray(x) && len(x) <= JOIN_MAX ? x.join('\n') : x);
const flatOpt = (o) => (o ? { ...o, after: join(o.after), ...(o.fail ? { fail: { ...o.fail, after: join(o.fail.after) } } : {}) } : o);
// 开场动画（opening.js）放完接的头一张帖子：接着往下讲，开场讲过的不再讲一遍。没看开场、跳过开场的，单看也懂。s1_open_debtors 本来就接得上，没动。刚放完开场的那一局不抽 s1_open_master（engine.js 的 draw，s.film）
const FIRST = {
  meditate: { heart: '敲门的事，一半用不着问你，只是大家习惯了先找掌门，从没人想过替你挡一挡。' }, // 庶务里有一件同名的，不写在 FIX 里
  open: { pic: 'story-1', text: '老掌门走后第二天，灵堂到天黑才搭好。你打了个盹，掌门令当啷掉在地上。钱伯拾起来，擦了擦，递还给你：“沉吧？老掌门也掉过好几回。”他又抱来账本和帖子：“往后你来批。”' },
  s1_open_master: { pic: 'legacy-3', pages: null, text: '老掌门闭着眼，嘴唇又动了动。你凑过去听：“后山……别让他们挖。”他的手慢慢松开，掌门令留在你手心里。值夜的弟子退到门口，又站住：“掌门，钟敲不敲？”他叫的是你。' },
};
const first = (c) => { if (!FIRST[c.id]) return c; const o = { ...c, ...FIRST[c.id] }; if (!o.pages) delete o.pages; return o; };
const jie = (c) => { const t = JIE_TX[c.id]; return t ? { ...c, left: { ...c.left, ...t.left }, right: { ...c.right, ...t.right } } : c; };
const dot = (c) => (c.heart && !/[。！？…”]$/.test(c.heart) ? { ...c, heart: c.heart + '。' } : c); // 神识那句少了句号的补上
const flat = (c) => ({ ...c, left: flatOpt(c.left), right: flatOpt(c.right), ...(c.more ? { more: c.more.map(flatOpt) } : {}), ...(c.first && c.pages?.length > 1 ? { pages: c.pages.slice(1) } : {}) });
// 减字（作者 2026-12-24：“本来节奏最快，那么多字的话看得很难受”）：最常碰到、手机上一屏装不下的那批，删短的字写在 short.js，故事和数目不变
const short = (c0) => {
  if (!SHORT[c0.id]) return c0;
  const c = JSON.parse(JSON.stringify(c0));
  for (const [path, t] of Object.entries(SHORT[c.id])) {
    if (path === 'text') { c.text = t; continue; }
    if (path === 'pages') { if (!c.pages) throw new Error(`short.js：${c.id} 本来不分页`); if (t.length) c.pages = t; else delete c.pages; continue; }
    const [k, z] = path.split('.'), o = spot(c, k), at = z ? o?.fail : o;
    if (!at?.after) throw new Error(`short.js：${c.id} 里没有 ${path}`);
    at.after = t;
  }
  return c;
};
// 办砸了，人也冷了：批语本来写着跟你近几层，砸了照这里算（盲玩 2026-12-25：写着“人也更冷”，底下却是“跟你近了两层”）。没列的，砸了少近一层
const COLD = {
  arc_ruan_3: { left: 0 }, arc_gan_bye: { left: -1 }, arc_luo_bye: { m1: -1 }, arc_sui_bye: { left: -1 }, arc_liang_bye: { left: 0 }, arc_liang_3: { m0: 0 }, arc_que_bye: { left: 0, m1: -1 }, arc_zheng_bye: { left: 0, m1: 0 }, arc_ruo_bye: { left: 0, m1: 0 },
  xb_shen1: { m0: 0 }, xb_shen3: { left: 0, m0: 0 }, xb_heng1: { m0: -1 }, xb_heng4: { left: 0 }, xb_heng5: { left: 0 }, xb_lu1: { m0: -1 }, xb_lu2: { left: -1, m1: 0 }, xb_man1: { m0: -1 }, xb_man2: { m0: 0 }, xb_man3: { m0: -1, m1: -1 },
  f1_shen_leave: { left: -1, m0: -1 }, f1_heng_lure: { left: -1 }, f1_heng_name: { left: 0 }, f1_lu_hurt: { m1: -1 }, f1_lu_poach: { m1: 0 }, f1_xie_blood: { m0: 0 }, f1_song_leave: { left: 0 }, f1_song_wed: { left: -1 }, f1_man_poach: { right: -1, m0: -1 }, f1_man_name: { right: 0 }, f1_man_core: { right: -1 },
  s2_xie1: { left: 0, m0: 0 }, s2_qs2: { left: 0 }, s2_qs3: { left: -1, m0: 0 }, s2_qs4: { m0: 0 }, s2_qs5: { left: 0 }, heng_wed: { right: 0 }, p1_song_grave_spar: { left: 0 }, p2_lu_passed: { m0: 0 }, g4que_s1: { right: 0 },
};
const less = (o) => { if (!o?.fail || o.fail.aff || !o.aff || typeof o.aff !== 'object' || !Object.values(o.aff).some((n) => n > 0)) return; o.fail.aff = Object.fromEntries(Object.entries(o.aff).map(([w, n]) => [w, n > 0 ? n - 1 : n]).filter(([, n]) => n)); };
const cold = (c0) => {
  const c = [c0.left, c0.right, ...(c0.more || [])].some((o) => o?.fail && o.aff && !o.fail.aff) ? JSON.parse(JSON.stringify(c0)) : c0;
  if (c !== c0) for (const o of [c.left, c.right, ...(c.more || [])]) less(o);
  if (!COLD[c.id]) return c;
  const o = JSON.parse(JSON.stringify(c));
  for (const [k, n] of Object.entries(COLD[c.id])) { const p = spot(o, k); if (!p?.fail || !p.aff) throw new Error(`COLD：${c.id}.${k} 没有砸了的写法，或者本来就不动情分`); p.fail.aff = Object.fromEntries(Object.keys(p.aff).map((w) => [w, n])); }
  return o;
};
// 后果写的是往后几个月：“那年冬天”说的就是今年，写成“这年冬天”（盲玩 2026-12-25：秋天批的，翻过来写“那年冬天”，下一屏才入冬）
const SOON = (t) => (typeof t !== 'string' ? t : t.replace(/(?<![的好去])那年([冬秋])天/g, '这年$1天').replace(/(?<![的好去])那年夏天/g, '第二年夏天')); // 夏天、秋天都会批到，说“入夏以后”就错了
const soonIn = (o) => { if (!o) return o; const n = { ...o }; for (const k of ['after', 'win', 'lose', 'res']) if (n[k]) n[k] = Array.isArray(n[k]) ? n[k].map(SOON) : SOON(n[k]); if (n.fail) n.fail = soonIn(n.fail); return n; };
const soon = (c) => ({ ...c, ...(c.left ? { left: soonIn(c.left) } : {}), ...(c.right ? { right: soonIn(c.right) } : {}), ...(c.more ? { more: c.more.map(soonIn) } : {}), ...(c.opts ? { opts: c.opts.map(soonIn) } : {}) });
// 门房葛老头：丹房有位葛老，两个人的名字差一个字，新玩家当成一个人了。快版里门房改姓彭
const door = (c) => { const t = JSON.stringify(c); return t.includes('葛老头') ? JSON.parse(t.replaceAll('葛老头', '彭老头')) : c; };
export const WHOLE = [...withAfter([...CARDS, ...EXTRA], AFTER).filter(keep).map(fix).map(door).map(renum).map(mark).map(flat).map(first).map(jie).map(dot).map(richen), ...MORE, ...RICH, ...RIVALS]; // 没减字的，给检查用
// 渡劫：稳路那句自己也要过一道，七成上下，看道心。老版来的六张没有这一道，比别的劫卡好过一成半，抽到哪张全凭运气（2026-12-25 量的）。护心丹那张帖子上明说多几成把握，给八成五
const evenTrial = (c) => {
  if (c.trial === undefined) return c;
  const f = (o) => (!o?.safe || o.fail ? o : { ...o, fail: { odds: c.id === 'jie_enemy2' ? 0.85 : 0.7, fx: { ...o.fx }, gold: 1, after: o.lose || o.after } });
  return { ...c, left: f(c.left), right: f(c.right), ...(c.more ? { more: c.more.map(f) } : {}) };
};
// 办砸了的列传句、不该再来的回响（words.js）
const BAD_AT = {}; for (const k of [...Object.keys(ZHUAN_BAD), ...LATER_OFF]) { const [id, key] = k.split(':'); (BAD_AT[id] ||= new Set()).add(key); }
const sour = (c) => {
  if (!BAD_AT[c.id]) return c;
  const o = JSON.parse(JSON.stringify(c));
  for (const k of BAD_AT[c.id]) { const p = spot(o, k), at = `${c.id}:${k}`; if (!p?.fail) throw new Error(`ZHUAN_BAD、LATER_OFF：${at} 没有砸了的写法`); if (ZHUAN_BAD[at]) p.fail.zhuan = ZHUAN_BAD[at]; if (LATER_OFF.includes(at)) p.fail.later = null; }
  return o;
};
export const DECK = WHOLE.map(short).map(ease).map(cold).map(soon).map(evenTrial).map(sour).map(richSay);
// 庶务：修屋子的（开年议事里修）、开春拜师的不要
export const CHORES = ALL.filter((t) => !t.lv && !CARD_OUT.has(t.id) && !t.id.startsWith('recruit') && !(t.opts || []).some((o) => o.up)).map(fix).map(door).map(renum).map(evenChore).map(soon);
useChores(CHORES);
