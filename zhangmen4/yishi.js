// 年景和开年议事：每年开春只有这一张帖子，挑一样办。数目就是写着的数目，不再折算。
// 规则函数从 engine.js 拿（互相引用，顶层不碰）。
import { BLD, BUILD_COST, bldCap, bldLv, BUILD_AFTER, cnNum, cnP, DIS_RATE, PILL_MAX, pillCost, realm, REALMS, roster, stewName, wealthMul, PAWN_BACK, BAO_MAX } from './engine.js';
import { BAO, baoMul, baoSum } from './bao.js';
import { questWants } from './heart.js';
import { rivalName, mySeat, KIND_OF_BLD } from './seat.js';
import { WORK_KEYS, WORK_NEAR, workMul, WORKS } from './works.js';

// ---------- 年景 ----------
// xMul 修为，inc 香火，field 灵田，rec 拜师，share 份例，pill 丹价，mis 出岔子；end 年底那一下（no 是修了哪处屋子就躲得过）
const CALM = ['黄历上写着“诸事平平”。', '山下的老农抓了把土闻了闻，说跟去年一个味。', '今年没有闰月，也没有日食，集上的货郎照旧逢五来。', '黄历翻到头一页，写的是“宜扫除”。', '河里的冰化得不早不晚，摆渡的初八就出了船。', '雪化了，山道上又有人走。今年没听说什么大事。'];
export const JING = {
  ping: { name: '平年', w: 5, line: ['黄历上说今年不旱不涝，山下的媒婆先忙起来了。', '山下算命的说今年没什么好说的，只收了一文钱。', ...CALM], calm: CALM, busy: ['黄历翻到头一页，写的是“宜扫除”。', '山下的集照旧逢五开，卖菜的又挑着担子上山来了。', '山下的麦子照旧返青，隔着一道岭，什么也看不出来。', '摆渡的初八照旧出了船，问起山上的事，只问了一句。'], note: '' }, // busy：这一春已经打过大事（盲玩：血河宗刚打完，开年写“诸事平平”，出戏）； calm：去年刚遭了难，只说平实的（盲玩：刚走了一半人，开年还在说媒婆）
  lingchao: { name: '灵潮', w: 1.4, good: 1, line: ['后山的石壁一夜返了潮，是灵气涨上来了。', '今早打坐的都坐过了饭点，灵气厚得像米汤。', '枯了三年的老藤一夜抽了芽，灵气涨到山门口了。', '后山的泉眼冒着白气，挑水的弟子说，喝一口能顶半天饭。', '夜里石阶上有一层亮光，扫地的弟子不敢下脚。'], note: '今年你和弟子的修为都涨得快一半', xMul: 1.5 },
  feng: { name: '丰年', w: 1.2, good: 1, line: ['去年冬天雪厚，山下的麦子已经没过脚脖子。', '立春那天下了场透雨，老农说，仓里该腾地方了。', '一锄头下去全是蚯蚓，山下人都在补粮袋。', '山下种田的老汉添了头牛，说今年用得着。', '老鼠都胖了一圈。看粮仓的老汉说，这是要丰收。'], note: '今年香火多五成，灵田收成翻倍', inc: 1.5, field: 2 },
  shuo: { name: '拜师的多', w: 1, good: 1, line: ['说书的把青崖编进了书，天天有孩子来张望。', '天还没亮，山门口就蹲了一排背铺盖的。', '镇上的孩子玩打仗，今年都抢着当青崖的人。', '山门口的雪地上全是小脚印，来了又回去，回去又来。', '有个老汉领着三个孙子来问，三个一起收，能不能便宜些。'], note: '今年来拜师的多两倍', rec: 3 },
  mengfu: { name: '盟里宽裕', w: 0.9, good: 1, line: ['正道盟新开了一处矿，各家的份例都加了。', '盟里送份例的车来了两辆，头一辆就压坏了路。', '盟里捎话来，叫各家今年换一口大箱子装份例。', '盟里管账的换了新袍子，见谁都先笑。', '盟里来的信封得厚，拆开还夹着一张礼单。'], note: '今年份例翻倍', share: 2 },
  mijing: { name: '秘境开了', w: 1.2, good: 1, line: ['望霞岭裂开一道缝，夜里往外冒光。', '望霞岭的秘境开了，有只羊走进去，又走出来了。', '望霞岭的石门开了，采药的说里头今年没起雾。', '望霞岭上空有一群鸟绕着飞，三天没有落下来。', '望霞岭裂了条缝，牧童往里扔了块石头，听见水声。'], note: '今年去秘境，把握多一成半', mijing: 0.15, give: 'mijing' },
  ji: { name: '坊市大集', w: 1, good: 1, line: ['州城坊市十年一回的大集，初十就开。', '坊市的摊子摆出城门二里地，见人就喊半价。', '州城开大集，两个摊主为抢客，当街降起了价。', '州城的大集开了，客栈里三个人挤一张床。', '坊市的旧货堆到了街上，十文钱能挑一只碗。'], note: '今年去坊市淘宝贝，便宜一半', ji: 0.5, give: 'fangshi' },
  han: { name: '大旱', w: 1.1, bad: 1, line: ['开春没落一滴雨，山下的井打上来是泥。', '河水退到了桥墩脚，山下已经抬着龙王求雨了。', '井绳接了两截才够着水，老农还没敢下种。', '河床露出来一块碑，上头刻着：见我者哭。', '燕子今年没来做窝，山下的塘晒得裂了口子。'], note: '今年香火少一半，灵田没有收成', inc: 0.5, field: 0 },
  bing: { name: '兵乱', w: 0.9, bad: 1, line: ['北边在打仗，官道上全是往南走的人。', '北边打了败仗，山门口天天有人放下刀求收留。', '官道上过了三天兵，后头跟着一路找饭吃的人。', '山下的铁匠不打锄头了，日夜赶着打枪头。', '北边来的人说，过河的时候，船家收的是冬衣。'], note: '今年来拜师的多一倍，门里也容易出岔子', rec: 2, mis: 0.2 },
  yi: { name: '时疫', w: 0.9, bad: 1, line: ['几个村子挂了艾草，郎中的马一天没停过。', '镇上的药铺排起长队，退热的药已经卖空了。', '山下三个村子封了路，路口都撒了一道石灰。', '棺材铺的木料卖光了，掌柜自己也咳起来。', '村口的狗叫了一夜，天亮郎中的灯还没有灭。'], note: '年底要病倒一成多弟子，修了丹房就没事', ok: '门里有丹房，年底病不到咱们', end: 'yi', no: 'dan' },
  zei: { name: '贼多', w: 0.9, bad: 1, line: ['黑风寨换了寨主，山道上一个月劫了七回。', '镇上铁匠铺的门锁，年前就卖光了。', '镇上一夜丢了九只鸡一口锅，贼连锅盖都没落下。', '货郎上山来，担子轻了一半，说是半路叫人借走的。', '镇上人家的院墙，今年都插上了碎瓷片。'], note: '年底库里要丢近两成灵石，修了山门就没事', ok: '山门修过了，贼进不来', end: 'zei', no: 'gate' },
  kui: { name: '盟里亏空', w: 0.8, bad: 1, line: ['盟里的账房卷了钱跑了，各家份例都打折。', '盟里送份例的人来了，放下箱子就跑，怕你掂。', '盟里来信说今年手头紧，信纸用的是旧账背面。', '盟里来人借宿，临走把茶叶也包了一包。', '盟里今年只来了一头驴，驴背上空着一半。'], note: '今年份例减半', share: 0.5 },
};
export function rollJing(s, meta, rng) {
  const ids = Object.keys(JING).filter((k) => k === 'ping' || (k !== meta.jingLast && k !== meta.jingLast2));
  let x = rng() * ids.reduce((a, k) => a + JING[k].w, 0);
  let id = 'ping';
  for (const k of ids) { x -= JING[k].w; if (x < 0) { id = k; break; } }
  meta.jingLast2 = meta.jingLast; meta.jingLast = id;
  return id;
}

// ---------- 开年议事 ----------
const pickOf = (a, rng) => a[Math.floor(rng() * a.length)];
// 同一件事别两回说一样的话：最近说过的先不说。记在 meta.yiSaid，议事的后果批了才记（按末尾十个字认，前头有人名、人数）
const sayNew = (a, rng, m, id) => { const L = m.yiSaid?.[id] || [], un = a.filter((t) => !L.includes(t.slice(-10))), b = un.length ? un : a.filter((t) => t.slice(-10) !== L[L.length - 1]); return pickOf(b.length ? b : a, rng); };
export const yiSaid = (m, id, t) => { if (id && typeof t === 'string') (m.yiSaid ||= {})[id] = [...(m.yiSaid[id] || []), t.slice(-10)].slice(-6); return t; };
// 后果里的天时跟年景别打架：大旱年不写下雨发水，贼多的年份不写“贼没来”
const UNFIT = { han: /雨|大水|溪水|潮气/, zei: /贼没来/ };
const fit = (s, a) => { const r = UNFIT[s.jing], b = r ? a.filter((t) => !r.test(t)) : a; return b.length ? b : a; };
const LV = ['', '一', '二', '三'];
const cost = (s, n) => Math.max(1, Math.round(n * wealthMul(s))); // 门派大了，办什么都贵，也都赚得多
const xAt = (s, n) => Math.max(1, Math.round((n * realm(s).rate) / REALMS[0].rate)); // 掌门的修为：境界越高涨得越慢
const disX = (d, n) => Math.round((n * d.gift * DIS_RATE[d.realm]) / DIS_RATE[0]);
const bldNote = (k, lv) => ({
  dan: `丹房${LV[lv]}层：斗丹战力加六，炼丹便宜，每年有机会白得一颗丹`,
  cang: `藏经阁${LV[lv]}层：斗法战力加六，修为涨得快一成二`,
  gate: `山门${LV[lv]}层：破阵战力加六，少走人，少出岔子`,
  field: `灵田${LV[lv]}层：每季多收十五灵石`,
}[k]);
// 执事报价（main.js 的 quoteOf 念）：{c} 换成眼下的价钱
const bldSay = { dan: '修好了，炼丹便宜，斗丹也硬气些。', cang: '书多了，门里上下修为都涨得快。', gate: '山门修结实了，少走人，少出岔子，破阵也硬气些。', field: '往后每季多收十五灵石。' };
// 大工程现在什么价
export const workCost = (s, k) => Math.round(WORKS[k].cost * workMul((s.works || []).length) * baoMul(s, 'bldMul'));
export const worksLeft = (s) => WORK_KEYS.filter((k) => !(s.works || []).includes(k));
const workNear = (s) => worksLeft(s).filter((k) => s.v.l >= workCost(s, k) * WORK_NEAR);
// 不花钱的那几样（free）：库里紧的年份多摆几样，平日只偶尔混进来
const freeW = (s) => (s.v.l < 20 ? 0.9 : 0.12);
// 摆过的隔几年才回来（盲玩：到第八九年已经不看字了）：去年摆过的几乎不来，前年的少来，大前年的来一半
const YI_BACK = [0, 0.08, 0.25, 0.5];
const yiDamp = (m, id, now, w) => { const g = now - (m.yiAgo?.[id] ?? -99); return g >= YI_BACK.length ? 1 : w >= 20 ? (g <= 1 ? 0.25 : 1) : YI_BACK[Math.max(1, g)]; }; // w 过二十的是眼下最要紧的（没人了收徒、钱够了赎当、盖大工程），只压一年
// 每样：w 轻重，when 能不能来，make 做成一句批语。do 是批完另外办的事（engine.js 的 doOffer）
const OFFERS = [
  {
    id: 'shu', w: (s, m) => (s.v.l >= Math.round(m.pawn.l * PAWN_BACK) ? 40 : 5), // 断炊那年押出去的东西（engine.js 的 pawnOff）：钱够赎的年份，几乎一定摆上来
    when: (s, m) => !!m.pawn && !(m.pawn.id && (s.bao || []).includes(m.pawn.id)),
    make: (s, m) => { const P = m.pawn; return { label: `把${P.name}赎回来`, kind: 'money', dao: 'ren', fx: { l: -Math.round(P.l * PAWN_BACK), d: 6, m: P.id || P.shop ? 2 : 6 }, do: { redeem: 1 }, note: P.id ? BAO[P.id].desc : '', say: `{c}灵石，连本带利。${P.id ? `${BAO[P.id].desc}。${(s.bao || []).length >= BAO_MAX ? '箱子满了，得换一样出来。' : ''}` : P.shop ? '往后每季多进二十灵石。' : '是祖上留下的，赎回来，上下看着都踏实。'}`,
      after: P.shop ? '铺子的门板换过新的，招牌还压在后院柴堆底下。你把招牌翻出来，擦干净，挂了回去。' : P.id ? `当铺掌柜从柜台底下捧出来，说一直没舍得卖。${P.name}上头落了一层灰，你拿袖子擦干净了。` : P.back || `${P.name}赎回来那天，弟子们站在路两边看。`, pic: P.shop ? 'market' : 'memory-39' }; },
  },
  ...['dan', 'cang', 'gate', 'field'].map((k) => ({
    id: 'b_' + k, bld: true,
    w: (s, m) => ((m.seat?.kinds || []).includes(KIND_OF_BLD[k]) ? 2.4 : 1.4) * (questWants(m).includes(k) ? 3 : 1), // 大事正等着看这处屋子的，多摆几回
    when: (s, m) => bldLv(m, k) < bldCap(s),
    make: (s, m) => { const lv = bldLv(m, k), c = Math.round(BUILD_COST[lv] * baoMul(s, 'bldMul')); return { label: `修${BLD[k].name}`, kind: 'money', dao: 'ren', up: k, fx: { l: -c }, note: bldNote(k, lv + 1), say: `{c}灵石。${bldSay[k]}`, after: BUILD_AFTER[k][lv] }; },
  })),
  {
    id: 'work', w: (s) => (worksLeft(s).some((k) => s.v.l >= workCost(s, k)) ? 20 : 3), // 钱够盖一样大工程的年份，几乎一定摆上来：攒下的钱有去处
    when: (s) => workNear(s).length > 0,
    make: (s, m, H, rng) => { const k = pickOf(workNear(s), rng), W = WORKS[k]; return { label: `大工程：建${W.name}`, kind: 'money', dao: 'ren', work: k, fx: { l: -workCost(s, k) }, do: { work: k }, note: W.desc, say: `{c}灵石，是桩大工程。建成以后，${W.desc}。`, pic: W.pic, after: W.after }; },
  },
  {
    id: 'shoutu', w: (s) => (s.v.p < 12 ? 40 : 2.2), // 门里没几个人的年份，几乎一定摆上来：换掌门以后剩十个人，得有地方收
    make: (s, m, H, rng) => { const n = 5 + Math.floor(rng() * 3); return { label: '开山门，收一批徒弟', kind: 'people', dao: 'ren', fx: { l: -cost(s, 6), p: n }, say: `{c}灵石，管铺盖和头一个月的饭。约莫能收${cnP(n)}个。`, after: sayNew([
      `山门开了三天，收下${cnP(n)}个。有个孩子把家里的鸡也抱了来，说是束脩。`,
      `教习挨个摸根骨，摸到第${cnNum(n + 9)}个手就酸了。留下${cnP(n)}个，当晚饭堂多摆了一张桌子。`,
      `${cnP(n)}个新来的站成一排，草鞋都是新编的。最小的那个站着站着睡着了。`], rng, m, 'shoutu') }; },
  },
  {
    id: 'xiaozao', w: () => 2.4, when: (s, m, H) => H.length > 0,
    make: (s, m, H, rng) => { const d = pickOf(H.filter((x) => x.realm < 2 || x.x < 100).slice(0, 5), rng) || H[0]; return { label: `给${d.name}开小灶`, kind: 'people', dao: 'ren', fx: { l: -cost(s, 5) }, do: { dis: d.id, x: disX(d, 24) }, note: `${d.name}修为+${disX(d, 24)}`, say: `{c}灵石，药浴和荤菜都在里头。${d.name}的修为能往前赶一截。`, after: sayNew([
      `你把${d.name}叫到后院，关上门教了一个月。出来的时候，${d.she ? '她' : '他'}瘦了一圈，眼睛亮得很。`,
      `药浴、灵石、独一份的荤菜。同门看着眼热，${d.name}也不躲，端着碗坐到了他们中间。`], rng, m, 'xiaozao') }; },
  },
  {
    id: 'yanwu', w: () => 1.8, when: (s, m, H) => H.length >= 2,
    make: (s, m, H, rng) => ({ label: '全门演武，练一个月', kind: 'people', dao: 'ying', fx: { l: -cost(s, 5) }, do: { all: 9 }, note: '内门弟子个个长修为', say: '{c}灵石，多半是米钱。练满一个月，内门个个长修为。', after: sayNew([
      '一个月里演武场的地皮踩下去两寸。伙房说，米缸也下去了两寸。',
      '天不亮就敲锣。头三天骂声一片，到了月底，没等锣响人就齐了。'], rng, m, 'yanwu') }),
  },
  {
    id: 'biao', w: () => 1.8,
    make: (s, m, H, rng) => ({ label: '接一趟远镖', kind: 'fight', dao: 'ying', bold: true, p: ['zei', 'bing'].includes(s.jing) ? 0.6 : 0.72, fx: { l: cost(s, ['zei', 'bing'].includes(s.jing) ? 19 : 14) }, say: ['zei', 'bing'].includes(s.jing) ? '今年路上不太平，镖价也高。跑成了进{c}灵石，丢了镖，要折三个弟子。' : '跑成了进{c}灵石。路上有贼，丢了镖，要折三个弟子。', fail: { fx: { p: -3 }, after: sayNew([
      '镖在黑松岭丢了。回来的人说，对面有四十多个，三个弟子没走出林子。',
      '贼在河滩上截住了车，货抢走了大半。三个弟子觉得没脸回来，托人捎了句话，就散了。'], rng, m, 'biao') }, after: sayNew([
      '二十天的路走了十五天。货主点完箱子，多给了一封，说下回还找青崖。',
      '路上遇了两拨人，头一拨看见旗子就让开了，跟第二拨打了一架。货一件没少。'], rng, m, 'biao') }),
  },
  {
    id: 'jiangdao', w: () => 1.6, when: (s) => s.jing !== 'yi', // 闹时疫、村子封着路，不聚众
    make: (s, m, H, rng) => ({ label: '开坛讲道，请四邻来听', kind: 'talk', dao: 'jing', fx: { l: -cost(s, 5), m: 9 }, say: '{c}灵石，搭棚子，备茶水。来听的人多，名声传得远。', after: sayNew(fit(s, [
      '讲道那天山门口停满了车马。你讲得不算好，来的人回去都说青崖气派。',
      '下了半日雨，听的人没走，一人顶一张荷叶。你索性把下半日的也讲了。']), rng, m, 'jiangdao') }),
  },
  {
    id: 'yizhen', w: () => 1.4,
    make: (s, m, H, rng) => ({ label: '下山修桥，看病不收钱', kind: 'people', dao: 'ren', fx: { l: -cost(s, 8), m: 6, d: 7 }, say: '{c}灵石，桥料和药钱。山下人念青崖的好，您心里也踏实。', after: sayNew([
      '桥修在老渡口，桥头刻了“青崖”两个小字。过桥的人走着走着就记住了。',
      '看病的队排到了镇口。有个老太太看完病不走，坐在边上，帮你们把药一包一包系好。'], rng, m, 'yizhen') }),
  },
  {
    id: 'jingzuo', w: () => 1.4,
    make: (s, m, H, rng) => ({ label: '掌门闭门静坐一个月', kind: 'mind', dao: 'yin', fx: { x: xAt(s, 14), d: 5, m: -3 }, say: '不花钱。只是一个月不见客，外头要有闲话。', after: sayNew([
      '一个月没见人。出来那天院子里的梅花已经谢了，你在石阶上站了一会儿，听见自己心跳得很慢。',
      '石室里只有一盏灯。灯油添了七回，第八回你没有添，坐在黑里，反倒看得清楚。'], rng, m, 'jingzuo') }),
  },
  {
    id: 'dan', w: (s) => (s.x > 55 ? 2.6 : 1), when: (s) => (s.pills || 0) < PILL_MAX,
    make: (s, m, H, rng) => ({ label: '开炉炼一颗破境丹', kind: 'money', dao: 'jing', bold: true, p: 0.75, fx: { l: -Math.round(pillCost(m, s) * 0.7) }, do: { pill: 1 }, note: '破境丹一颗，渡劫用', say: '药材{c}灵石。炼不成，药材钱不退。', fail: { fx: { l: -Math.round(pillCost(m, s) * 0.7) }, after: sayNew(fit(s, [
      '守到第九天，炉底响了一声。揭开盖子，里头一层黑灰。看炉的弟子拿手指蘸了蘸，尝了一口，说是火大了。',
      '第七天夜里下了场雨，炉膛里进了潮气。开炉的时候，丹滚出来了，拿手一捏，成了粉。']), rng, m, 'dan') }, after: sayNew([
      '第九天夜里开的炉，满院子药香。丹只成了一颗，指甲盖大小，搁在掌心里是热的。',
      '开炉那天，伙房的猫蹲在丹房门口不肯走。丹成了一颗，青里透着白，葛老拿绸子包了三层才交给你。',
      '一炉药材下去，出来一颗丹，圆得像拿尺子量过。看炉的弟子熬红了眼，抱着扇子就睡着了。'], rng, m, 'dan') }),
  },
  {
    id: 'fangshi', w: (s) => (s.jing === 'ji' ? 9 : 1.7),
    make: (s, m, H, rng) => ({ label: '去坊市，淘一件宝贝', kind: 'money', dao: 'jing', fx: { l: -Math.round(cost(s, 26) * (s.jing === 'ji' ? 0.5 : 1)) }, do: { bao: 'shi' }, note: '三样里挑一样', say: `带{c}灵石去，三样里头能挑一样回来。${(s.bao || []).length >= BAO_MAX ? '箱子满了，得换一样出来。' : ''}`, after: sayNew([
      '坊市从东街摆到西街。你走了三个来回，在三个摊子跟前停过脚。',
      '坊市摆到街尾，墙根蹲着个卖旧货的。旁人他都不理，只冲你点了点头。'], rng, m, 'fangshi') }),
  },
  {
    id: 'mijing', w: (s) => (s.world === 'mijing' ? 0 : s.jing === 'mijing' ? 9 : 1.1),
    make: (s, m, H, rng) => ({ label: '带人进秘境', kind: 'fight', dao: 'ying', bold: true, p: Math.min(0.92, 0.55 + 0.06 * s.realm + baoSum(s, 'mijing') + (s.jing === 'mijing' ? 0.15 : 0)), fx: { x: xAt(s, 8) }, do: { bao: 'mijing' }, note: '找着了，宝贝三样里挑一样', say: `找着了，宝贝三样里挑一样${(s.bao || []).length >= BAO_MAX ? '，箱子满了，得换一样出来' : ''}。里头的路会动，进去的人未必都回得来。`, fail: { fx: { p: -4, d: -3, x: -xAt(s, 10) }, after: sayNew([
      '里头的路会动。进去二十个人，出来十六个。你在洞口等到天亮，等到露水把鞋打湿，没有再出来的。',
      '石门关得比说好的早，有四个弟子没赶出来。你最后一个挤出来，袖子夹在门缝里，扯断了。'], rng, m, 'mijing') }, after: sayNew([
      '走了三天三夜，走到一间石室。灯还亮着，案上摆着三样东西，像是有人刚走。',
      '秘境里没有风。你们在一棵枯树底下挖出一只匣子，里头分三格，锁一碰就开了。'], rng, m, 'mijing') }),
  },
  {
    id: 'kanlian', w: (s, m) => (m.seat && m.seat.next - ((s.clock0 || 0) + s.turn) <= 1 ? 2.6 : 0.8), when: (s, m) => !(m.seat?.buff > 0),
    make: (s, m, H, rng) => { const r = rivalName(m); return pickOf([
      { label: `派人去看${r}练功`, kind: 'people', dao: 'jing', fx: { l: -cost(s, 5) }, do: { buff: 7 }, note: '下回论剑会，上场的人战力各加七', say: '{c}灵石。把对面的招式看熟了，下回论剑会，上场的人心里有数。', after: sayNew([
      `派去的人扮成卖炭的，在${r}山门外蹲了半个月。回来把看见的招式比划到第三遍，大伙儿都看明白了。`,
      `派去的人装成挑夫，混进去挑了十天水。回来肩膀磨破了，${r}的步法倒走得比人家还熟。`], rng, m, 'kanlian') },
      { label: '请老拳师来喂招', kind: 'people', dao: 'ying', fx: { l: -cost(s, 6) }, do: { buff: 7 }, note: '下回论剑会，上场的人战力各加七', say: '{c}灵石，包吃包住。挨过他的打，下回论剑会上场就不怵了。', after: sayNew([
      '老拳师七十了，站着都打晃。跟他对过招的没有一个站着下来。他临走说，论剑会上照着今天挨打的样子打回去就行。',
      '老拳师打人从来不喊停。头一天抬下去六个，第十天只抬下去一个。他收拾包袱说，行了，可以去了。'], rng, m, 'kanlian') }], rng); },
  },
  {
    id: 'puzi', w: () => 1.5, when: (s, m) => (m.shop || 0) < 3,
    make: (s, m, H, rng) => ({ label: `在山下开${['一间铺子', '第二间铺子', '第三间铺子'][m.shop || 0]}`, kind: 'money', dao: 'jing', fx: { l: -cost(s, 20 + 8 * (m.shop || 0)) }, do: { shop: 1 }, note: '往后每季多进二十灵石', say: '{c}灵石。往后每季进账二十灵石。', after: ['铺子开在镇口，卖伤药和草鞋。头一个月，草鞋卖得比伤药好。', '第二间铺子卖豆腐。磨豆腐的是个外门弟子，说推磨也算练功。', '第三间铺子开到了州城，门脸只有一扇窗那么宽。开张那天，隔壁送了一挂鞭炮。'][m.shop || 0] }),
  },
  {
    id: 'xiansheng', w: () => 1.3, when: (s, m, H) => H.length > 0 && !(m.tutor > (s.clock0 || 0) + s.turn),
    make: (s, m, H, rng) => ({ label: '请一位教习常住三年', kind: 'money', dao: 'ren', fx: { l: -cost(s, 11) }, do: { tutor: 3 }, note: '三年里，弟子修为涨得快六成', say: '{c}灵石，住三年。有人盯着，弟子修为涨得快六成。', after: sayNew([
      '教习姓古，六十岁，一条胳膊。他把弟子叫到院里站成一排，走过去，挨个把肩膀往下按了一寸。',
      '教习是个瘦小的老太太，姓宁。头一堂课只教站，站到日头偏西，她自己还站着，弟子坐倒了一片。',
      '教习姓胡，爱打瞌睡。弟子练错一招，他眼也不睁，扔过来一粒炒豆子，正打在错的那只手上。'], rng, m, 'xiansheng') }),
  },
  {
    id: 'fangzhang', w: () => 1.2, when: (s, m) => !(m.debts || []).length,
    make: (s, m, H, rng) => { const c = cost(s, 15), g = Math.round(c * 1.9); return { label: '借一笔钱给药铺', kind: 'money', dao: 'jing', fx: { l: -c }, do: { debt: { y: 3, l: g } }, note: `三年后连本带利还${cnNum(g * 10)}灵石`, say: `借出去{c}灵石，三年后连本带利还${cnNum(g * 10)}。`, after: sayNew([
      '药铺掌柜写了借据，按了手印，又多按了一个，说头一个按浅了。',
      '掌柜把借据念了两遍，念到利钱那一行，咳嗽了一声。手印还是按了，又请你喝了碗药茶，苦得很。',
      '借据一式两份。掌柜把自己那份压在神龛底下，说天天上香都看得见，忘不了。'], rng, m, 'fangzhang') }; },
  },
  {
    id: 'jianli', free: true, w: freeW, when: (s) => s.v.p > 18,
    make: (s, m, H, rng) => ({ label: '年底的赏钱不发了', kind: 'money', dao: 'jing', fx: { l: cost(s, 8), p: -2 }, say: '能省下{c}灵石。赏钱没了，总有两个要走。', after: sayNew([
      '告示贴在饭堂门口。没有人闹，过了十五，有两个铺盖卷不见了。',
      '有人把空红包剪成窗花，贴在饭堂的窗上，剪得还挺好看。开春点名，少了两个人。',
      '年夜饭多添了一道菜，算是赔礼。菜吃光了，人还是走了两个。',
      `${stewName(s)}念完告示，低头喝汤，一直喝到碗底。饭堂里静了半顿饭的工夫。过完年，两个外门弟子没有回来。`], rng, m, 'jianli') }),
  },
  {
    id: 'dang', free: true, w: freeW, when: (s) => s.v.d > 20,
    make: (s, m, H, rng) => ({ label: '当掉几件旧法器', kind: 'money', dao: 'yin', fx: { l: cost(s, 10), d: -5 }, say: '能当{c}灵石。祖上传下来的东西，当了，您心里要堵几天。', after: sayNew([
      '朝奉把东西凑到窗口看了半天，给的价不高。东西是祖上传下来的，你签字的时候手停了一下。',
      '一柄断剑，两只缺口的铜炉，装了半麻袋。当铺按斤称，秤砣挂上去的时候，你把脸转开了。',
      '当票写了三张，朝奉的字潦草，有一件写成了“破铜一块”。你看了一眼，没有叫他改。',
      '弟子抬着箱子从后门出去，怕人看见。回来的时候箱子空了，还是两个人抬。'], rng, m, 'dang') }),
  },
  {
    id: 'baijiu', w: (s, m, H) => (H.some((d) => d.tie < 0) || (s.x >= 85 && !H.some((d) => d.tie >= 2)) ? 3.6 : 1.1), when: (s, m, H) => H.length >= 2,
    make: (s, m, H, rng) => ({ label: '摆几桌酒，跟弟子坐坐', kind: 'people', dao: 'ren', fx: { l: -cost(s, 4), d: 3 }, do: { tie: 1 }, note: '内门弟子都跟你近一层', say: '{c}灵石的酒菜。坐下来喝一顿，内门弟子跟您就近一层。', after: sayNew([
      `酒过三巡，${H[0]?.name || '有人'}站起来敬你，话到嘴边忘了，端着碗站了半天，自己先笑了。`,
      `头一桌没人敢动筷子。你脱了外袍，捋起袖子给他们分鱼，分到${H[0]?.name || '末一个'}碗里的是鱼头，屋里就热闹起来了。`,
      `酒是刘婶自己酿的，后劲大。${H[0]?.name || '有个弟子'}喝到第三碗，把你前年批错的一张帖子背了出来。没人敢笑，你先笑了。`], rng, m, 'baijiu') }),
  },
  {
    id: 'liumin', w: (s) => (s.jing === 'bing' || s.jing === 'han' ? 4 : 0.5),
    make: (s, m, H, rng) => ({ label: '收留一村逃荒的人', kind: 'people', dao: 'ren', fx: { l: -cost(s, 9), p: 8, m: 4 }, say: '{c}灵石，安顿一村人。约莫能留下八个。', after: sayNew([
      '一村人住进了柴房和马棚。开春以后走了一半，留下八个，说这山上的粥是稠的。',
      '来了四十多口，推着一口铁锅。住到麦子黄，多半回了老家，锅没带走。留下的八个，头一件事是把锅支了起来。',
      '有个老汉挨间屋子看房梁正不正，看完说住得。住到入夏，村里人陆续走了，后来留下八个，都跟他一个姓。'], rng, m, 'liumin') }),
  },
  {
    id: 'taojiao', w: (s, m) => (mySeat(m) > 1 ? 1 : 0),
    make: (s, m, H, rng) => { const r = rivalName(m); return { label: `去${r}门口讨教一场`, kind: 'fight', dao: 'ying', bold: true, p: 0.55, fx: { m: 9, x: xAt(s, 6) }, say: '不花钱。打赢了名声大涨，打输了，州城要笑咱们一年。', fail: { fx: { m: -8 }, after: sayNew([
      `${r}开了侧门，出来一个扫地的。你输给了扫地的。这话第二天就传到了州城。`,
      `${r}的人说等一等，先去吃了晌午饭。吃完出来，七招就把你打发了。州城的茶馆，把这一段讲了一整年。`], rng, m, 'taojiao') }, after: sayNew([
      `${r}的人排成两行看着。打完了，没有一个人说话，开门的那个把两扇门都推开了。`,
      `打到第四十招，${r}的掌门自己搬了把椅子，坐到檐下看。看完他说，下回别打招呼，来就是了。`], rng, m, 'taojiao') }; },
  },
  {
    id: 'huanqian', w: (s, m) => (m.seat ? 0.7 : 0),
    make: (s, m, H, rng) => ({ label: '给盟里送份礼，换个比法', kind: 'talk', dao: 'jing', fx: { l: -cost(s, 5) }, do: { rekind: 1 }, note: '下回论剑会比哪三样，重新抽', say: '{c}灵石的礼。下回论剑会比哪三样，重新抽。', after: sayNew([
      '管签筒的老执事收了礼，把签筒重新摇了一遍。他说手滑了。',
      '老执事掂了掂礼盒，起身去续茶。茶续完，签筒倒了，签撒了一地，只好重新抽。',
      '礼送到的第二天，盟里来信，说上回的签有一根受了潮，不作数，已经另抽了三根。'], rng, m, 'huanqian') }),
  },
  // ---- 2026-12-25 添的十二样（盲玩：“翻来覆去就是当旧法器、远镖、省着过，到第八九年我已经不看字了”）。free：不花钱的，轮着当最后一样 ----
  {
    id: 'zhuzi', free: true, w: freeW, when: () => true,
    make: (s, m, H, rng) => ({ label: '砍一片竹子，卖给竹行', kind: 'money', dao: 'jing', fx: { l: cost(s, 9), m: -5 }, say: '能卖{c}灵石。前坡要秃一块，从镇上抬头就看得见。', after: sayNew(fit(s, [
      '竹行的人砍了三天，竹梢拖了一山道。从镇上抬头看，青崖半腰秃出一块黄土。',
      '竹子捆成排，顺着溪水放下山。镇上的孩子追着看，大人站在桥头，说青崖如今连坡都卖了。',
      '砍到最后一根，底下有窝刚睁眼的竹鼠。师傅放下刀，绕了过去。坡上就剩那一根，孤零零的。']), rng, m, 'zhuzi') }),
  },
  {
    id: 'zuoguan', free: true, w: freeW, when: (s) => s.x >= 12,
    make: (s, m, H, rng) => ({ label: '掌门下山，坐馆教书', kind: 'mind', dao: 'ren', fx: { l: cost(s, 7), x: -xAt(s, 9) }, say: '教一个春天，束脩有{c}灵石。您自己的功夫要搁下一阵。', after: sayNew([
      '二十一个孩子，头一个月认得了三百字，也学会了学你咳嗽。散学那天，束脩里多了两只鸡，捆着脚，还在叫。',
      '镇上的先生回乡奔丧，你替他坐了三个月。临走时包袱沉了些，打开一看，七个煮鸡蛋，都磕破了壳。',
      '你多教了他们一套最浅的拳。入夏镇上夜里喊捉贼，头一个翻墙出去的，是那个总写错自己名字的。'], rng, m, 'zuoguan') }),
  },
  {
    id: 'zuyuan', free: true, w: freeW, when: (s) => s.v.d > 20,
    make: (s, m, H, rng) => ({ label: '东厢租给过路的商队', kind: 'money', dao: 'jing', fx: { l: cost(s, 7), d: -4 }, say: '租子收{c}灵石。骡马拴在廊下，夜里别想清静。', after: sayNew([
      '商队住了四十天，走之前把院子扫得干干净净。廊柱上留了一行炭笔字，写的是骡子的名字。',
      '骡子半夜叫，早课念岔了好几回。商队走后，拴牲口的那片草，长得比别处都高。',
      '掌柜的爱唱，一唱唱到半夜。他们走了，山上静下来，你倒有两晚没睡着。'], rng, m, 'zuyuan') }),
  },
  {
    id: 'shouye', free: true, w: freeW, when: (s) => s.x >= 12,
    make: (s, m, H, rng) => ({ label: '替山下的村子守夜', kind: 'people', dao: 'ren', fx: { l: cost(s, 4), m: 3, x: -xAt(s, 9) }, say: '村里凑了{c}灵石。夜里要您带着人巡，打坐的工夫就少了。', after: sayNew(fit(s, [
      '守了一个春天，贼没来。村里的狗跟弟子混熟了，见了灰布袍就摇尾巴。',
      '头一夜就捉住两个偷鸡的，都是本村人，谁也没说破。第二天早上，鸡自己回了窝。',
      '天亮换班，家家门口都搁着一碗热粥。守到入夏，弟子们倒胖了一圈。']), rng, m, 'shouye') }),
  },
  {
    id: 'chaojing', free: true, w: freeW, when: () => true,
    make: (s, m, H, rng) => ({ label: '抄一百卷经，卖给庙里', kind: 'mind', dao: 'yin', fx: { l: cost(s, 6), d: 2, m: -5 }, say: '能换{c}灵石。抄经静心，就是掌门卖字，传出去不大体面。', after: sayNew([
      '抄到第六十卷，指头上起了茧。方丈一卷一卷看过，说字比上一家的端正。',
      '弟子们轮着研墨，屋里一股墨味。有个小的偷偷抄了一卷混在里头，庙里也收下了。',
      '茶馆里拿这事说笑，说青崖的剑不灵，改卖字了。庙里的小和尚天天念的，倒是你抄的那一卷。'], rng, m, 'chaojing') }),
  },
  {
    id: 'paiwei', free: true, w: freeW, when: (s) => s.v.d > 20,
    make: (s, m, H, rng) => ({ label: '给大户供一块长生牌', kind: 'money', dao: 'jing', fx: { l: cost(s, 9), d: -5 }, say: '人家肯出{c}灵石，要摆进祖师堂。您上香的时候，怕是别扭。', after: sayNew([
      '长生牌摆在祖师堂最边上。上早香的弟子绕着它走，它跟前的香灰总比别处薄。',
      `大户自己上山看了一趟，嫌位置偏。${stewName(s)}说那儿朝南，冬天暖和。他听了很高兴，又多上了三炷香。`,
      '牌子比祖师的还大一圈，只好锯掉边。木匠锯的时候，弟子们都站在门口看，谁也没说话。'], rng, m, 'paiwei') }),
  },
  {
    id: 'guaming', free: true, w: freeW, when: () => true,
    make: (s, m, H, rng) => ({ label: '收几个挂名的弟子', kind: 'talk', dao: 'jing', fx: { l: cost(s, 10), m: -4, d: -2 }, say: '三家大户出{c}灵石，只在名册上挂个名，人不上山。外头要说闲话，您心里也不踏实。', after: sayNew([
      '三个名字写进名册，人一个也没来。早课点到他们，底下总有人拖着长腔替他们答。',
      '三家的孩子逢人就说自己是青崖弟子。有一个当街耍了一套剑，把自己的帽子削了下来。',
      '入夏，有个挂名的孩子自己走上山来，脚上磨了两个泡。他在演武场边看了一天，天黑前叫家里接走了。'], rng, m, 'guaming') }),
  },
  {
    id: 'hejiu', w: (s, m) => (m.seat && m.seat.next - ((s.clock0 || 0) + s.turn) <= 1 ? 2.2 : 0.6), when: (s, m) => !!m.seat && !(m.seat.foeMod < 0),
    make: (s, m, H, rng) => { const r = rivalName(m); return { label: `请${r}的人喝顿酒`, kind: 'talk', dao: 'jing', fx: { l: -cost(s, 4), d: -2 }, do: { foe: -6 }, note: '下回论剑会，对面三人战力各减六', say: '{c}灵石的好酒。要上台的那几位都贪杯，喝开了，招式就藏不住。只是不大光彩。', after: sayNew([
      `喝到后半夜，${r}的几位把看家的招式比划了一遍。第二天酒醒，谁也想不起来自己说过什么。`,
      '头一坛喝完，他们还端着。第三坛喝完，有一位把剑解下来，非要教你怎么握。',
      '酒钱花了不少。回来的路上你把看见的招式默了一遍，默到第七招，把鞋走丢了一只。'], rng, m, 'hejiu') }; },
  },
  {
    id: 'jianpu', w: () => 1.3,
    make: (s, m, H, rng) => ({ label: '收一箱旧剑谱', kind: 'money', dao: 'jing', bold: true, p: 0.65, fx: { l: -cost(s, 6), x: xAt(s, 22) }, say: '{c}灵石一箱，不许先翻。碰上一本真的就值了，全是假的，钱也不退。', fail: { fx: { l: -cost(s, 6) }, after: sayNew([
      '翻到底也没有一本真的。最末一本教人腌萝卜，伙房照着腌了一缸，都说好吃。',
      '十九本，字迹是同一个人的，连错字都一样。你把箱子留下了，木头还算结实。'], rng, m, 'jianpu') }, after: sayNew([
      '箱子翻到底，夹着半本真的。你照着练了一个月，有只麻雀落在你袖子上，半天没飞。',
      '有一本封皮上写着《养猪经》，翻开是一套步法。你在院里走了半个月，磨穿了两双鞋底。',
      '翻了三夜，有一本缺了封皮，字迹跟旁的都不一样。你照着比划，比到第九式，桌上的灯灭了，手离灯还有三尺。'], rng, m, 'jianpu') }),
  },
  {
    id: 'denghui', w: () => 1.3, when: (s) => !['yi', 'bing'].includes(s.jing),
    make: (s, m, H, rng) => ({ label: '办一场灯会', kind: 'people', dao: 'ren', fx: { l: -cost(s, 6), m: 5, d: 5 }, say: '{c}灵石，扎灯、买油、请戏班。山下人都来，热热闹闹过个元宵。', after: sayNew(fit(s, [
      '灯从山门一路挂到镇口。有个走丢的孩子，顺着灯自己找回了家。',
      '戏唱到一半下起小雨，看戏的没散，戏台上的也没停。唱完了，台上台下都湿透了，互相作了个揖。',
      '灯谜挂了一百条，猜中的得一个馒头。头一名是伙房的大婶，她把馒头端回去，说这一笼本来就是她蒸的。']), rng, m, 'denghui') }),
  },
  {
    id: 'xunren', w: (s) => (s.v.p < 12 ? 8 : s.v.p < 16 ? 2.6 : 1.1),
    make: (s, m, H, rng) => ({ label: '打发人找回走散的弟子', kind: 'people', dao: 'ren', fx: { l: -cost(s, 5), p: 3, d: 3 }, say: '{c}灵石的盘缠。早年走散的，兴许能劝回三个。', after: sayNew([
      '找回来三个。有一个在镇上卖豆腐，听完话收了摊子就走，剩下半板豆腐，一路吃上了山。',
      '三个人分三天回来的，都在山门外先坐了半日。门房挨个给倒了碗茶，没问这些年的事。',
      '回来了三个，旧铺位还空着，被褥也还在。当晚有人说梦话，喊的是早课的口令。'], rng, m, 'xunren') }),
  },
  {
    id: 'lilian', w: () => 1.4, when: (s, m, H) => H.length >= 2 && s.v.p > 12,
    make: (s, m, H, rng) => ({ label: '放弟子下山历练', kind: 'fight', dao: 'ying', bold: true, p: 0.72, fx: {}, do: { all: 12 }, note: '内门弟子个个长修为', say: '不花钱。平安回来，个个功夫见长。路上出了事，要少三个人，功夫也白练。', fail: { fx: { p: -3 }, after: sayNew(fit(s, [
      '回来的比出去的少三个。一个成了亲，一个开了面馆，还有一个，谁也说不上来去了哪儿。',
      '走到半路遇上发大水，队伍散了。陆陆续续回来，点来点去，还是少三个。']), rng, m, 'lilian') }, after: sayNew([
      '走了四个月，回来都晒黑了。有一个会补锅了，有一个会说三地的土话，剑倒是都快了一截。',
      '回来那天，门口站了一排生脸，走近了才认出来。他们把路上攒的干粮倒在桌上，硬得能敲钟。',
      '回来的时候一人背着一捆柴，说是山下大娘硬塞的，替她修了半个月的屋顶。上演武场走了一趟，脚底下比去时稳。'], rng, m, 'lilian') }),
  },
];
// 省着过：多五十灵石，少三点名声（门里冷清，四邻少提青崖）
const SAVE = [
  (st) => `钱留在库里。${st}那天吃了两碗饭。`,
  () => '过年的灯笼收起来，明年还挂。库里的钱，数起来有了响声。',
  () => '一年没有动土，也没有出远门。账本翻到年底，红字少了一行。',
  (st) => `库房换了两把锁。${st}收着一把钥匙，另一把放在你案上。`,
  () => '新袍子没有做，旧的翻了个面接着穿。站在人堆里，倒也看不出来。',
  () => '伙房的油灯熄得早了。弟子们摸黑洗碗，摔了两只，算下来还是省。',
  () => '山门口的石狮子缺了半只耳朵。工匠报了价，你留他吃了顿饭，让他先回去。',
  () => '添置的单子写了三页，你划掉两页半，剩下的半页买了盐。',
  () => '漏雨的地方摆了一只木桶。天晴了去倒，够浇一畦菜。',
  (st) => `今年化缘的来了七拨，每拨都给，每拨都给得少。${st}站在门口，一把一把地数铜钱。`,
];
const OPEN = [
  (st) => `正月初五，${st}把账本和黄历一起抱进来。`,
  (st) => `年过完了，${st}翻开新账本的头一页。`,
  (st) => `开春头一天理事，${st}换了一本新账本。`,
  (st) => `灯笼还没摘，${st}已经在案前站了一会儿。`,
  (st) => `鸡叫头遍，${st}就抱着账本来了。`,
  (st) => `${st}把算盘搁在案上，珠子拨得一颗不剩。`,
  (st) => `初八开印，${st}先把去年的账本收进了柜子。`,
  (st) => `院里的雪扫净了，${st}夹着账本，端了只火盆进来。`,
  (st) => `伙房的粥刚开锅，${st}已经把今年的事理成了一张单子。`,
  (st) => `门联的糨糊还没干，${st}已经把库房的钥匙摆上了案。`,
  (st) => `初六有风，${st}进门先拿砚台压住了单子。`,
  (st) => `爆竹的红纸还没扫完，${st}在门槛上磕了磕鞋底。`,
  (st) => `今年头一场理事，茶比往年沏得浓。${st}推过来一碗。`,
  (st) => `过年剩的半盘花生挪到了一边，${st}摊开单子。`,
  (st) => `你刚坐下，${st}已经念到了第二行。`,
  (st) => `窗纸新糊过，屋里亮堂，${st}的单子一眼看得到底。`,
  (st) => `元宵还没到，${st}先把这一年的事排了出来。`,
  (st) => `年前的账昨夜才合上，${st}的眼睛还是红的。`,
];
// 这一春前头刚办过一件大事：接着那件往下说（盲玩：三夜刚打完，开口还是“开春头一天理事”）
const OPEN_BUSY = [
  (st) => `前头的事刚放下，${st}抱着账本进来了。`,
  (st) => `${st}等你喝完一盏热茶，才把新账本摊开。`,
  (st) => `今年的账晚了几天才开，${st}拿袖子擦了擦算盘。`,
  (st) => `${st}在门外站了一会儿，等人都散了，才抱着账本进来。`,
  (st) => `院子里的人还没走净，${st}把门掩上，摊开单子。`,
];
export function yishiCard(s, meta, heirs, rng) {
  const H = roster(s, meta, heirs).sort((a, b) => b.realm - a.realm || b.x - a.x);
  const now = (s.clock0 || 0) + s.turn;
  const pool = OFFERS.filter((o) => !o.when || o.when(s, meta, H)).map((o) => { const w = o.w(s, meta, H); return { o, w: w * yiDamp(meta, o.id, now, w) }; }).filter((x) => x.w > 0);
  const n = 3 + baoSum(s, 'offer');
  const can = (o) => (o.fx?.l || 0) >= 0 || (o.fx?.l || 0) + s.v.l >= 0; // 能进钱的、不花钱的，欠着账也办得成
  const got = [];
  // 年景里说了今年哪样好办、修了哪处屋子就没事，这一样一定摆上来，付不起也摆着，看得见差多少（盲玩：坊市大集那年没摆淘宝贝）
  { const Y = JING[s.jing] || {}, must = Y.give || (Y.no && !bldLv(meta, Y.no) ? 'b_' + Y.no : ''), i = must ? pool.findIndex((x) => x.o.id === must) : -1;
    if (i >= 0) { const { o } = pool.splice(i, 1)[0]; got.push({ o, opt: { ...o.make(s, meta, H, rng), raw: true, yi: o.id } }); } }
  while (got.length < n && pool.length) {
    let x = rng() * pool.reduce((a, b) => a + b.w, 0), i = 0;
    for (; i < pool.length - 1; i++) { x -= pool[i].w; if (x < 0) break; }
    const { o } = pool.splice(i, 1)[0];
    if (o.bld && got.filter((g) => g.o.bld).length >= 2) continue;
    const made = o.make(s, meta, H, rng);
    if (!can(made) && (pool.length || got.length >= 2)) continue; // 付不起的不摆（盲玩：年年有一条灰的，点不下去）
    got.push({ o, opt: { ...made, raw: true, yi: o.id } });
  }
  meta.yiLast = got.map((g) => g.o.id);
  // 最后一样不花钱：省着过、不发赏钱、当几件旧法器，轮着来，别年年同一句（盲玩：年年白捡五十灵石，最没意思）
  const save = { label: '今年省着过', after: sayNew(fit(s, SAVE.map((f) => f(stewName(s)))), rng, meta, 'save'), kind: 'money', dao: 'jing', fx: { l: cost(s, 5), m: -3 }, say: '能省下{c}灵石。灯笼不换，酒席不摆，名声要淡一些。', raw: true, yi: 'save' };
  const byId = (id) => OFFERS.find((o) => o.id === id);
  const frees = ['save', ...OFFERS.filter((o) => o.free && !got.some((g) => g.o === o) && o.when(s, meta, H)).map((o) => o.id)].map((id) => ({ id, w: yiDamp(meta, id, now, 1) }));
  let free = 'save';
  if (s.gen > 1 || s.turn > 1) { let x = rng() * frees.reduce((a, b) => a + b.w, 0); for (const f of frees) { free = f.id; x -= f.w; if (x < 0) break; } }
  meta.yiAgo ||= {}; for (const id of [...got.map((g) => g.o.id), free]) meta.yiAgo[id] = now;
  const mk = (id) => (id === 'save' ? save : { ...byId(id).make(s, meta, H, rng), raw: true, yi: id });
  const os = [...got.map((g) => g.opt), mk(free)];
  // 库里空了，也至少有两样办得起（盲玩：打完血河宗那年，四样里三样灵石不够）
  for (const f of frees) { if (os.filter(can).length >= 2) break; if (f.id === free) continue; os.push(mk(f.id)); meta.yiAgo[f.id] = now; }
  const J = JING[s.jing] || JING.ping, busy = (s.desk || []).some((it) => it.done);
  return {
    id: 'yishi', raw: true, who: `${stewName(s)} · 开年议事`, newyear: true, hook: '今年办哪一样', brief: '开年议事',
    // 摆上来五样往上，签条占了半屏：只说年景，不写钱伯怎么进门
    text: `${((o) => (os.length > 4 ? '' : o))(yiSaid(meta, busy ? 'openb' : 'open', sayNew((busy ? OPEN_BUSY : OPEN).map((f) => f(stewName(s))), rng, meta, busy ? 'openb' : 'open')))}${yiSaid(meta, 'j_' + s.jing, sayNew([].concat((busy && J.busy) || (s.rough && J.calm) || J.line), rng, meta, 'j_' + s.jing))}`,
    left: os[0], right: os[1], more: os.slice(2),
  };
}

// 库里还有钱：剩下几样里再办一样，价钱加一半，第三样加一倍。最多添两回
export const YI_UP = [1, 1.5, 2];
export const YI_MORE = [
  '算盘又拨了一遍：“库里还有余钱，能再办一样。只是要临时调人手，价钱得',
  '没有合上账本：“还能再办一样。工匠和车马都排满了，要插队，价钱得',
];
export function yishiMore(s) {
  const n = s.yiN || 1, rest = s.yiRest || [];
  s.yiRest = null;
  if (n >= YI_UP.length) return null;
  const k = YI_UP[n] / YI_UP[n - 1];
  const list = rest.filter((o) => (o.fx?.l || 0) < 0 && !o.do?.debt && !o.do?.redeem) // 借出去的钱收回来的不加，再办一样就不摆了；赎当的价钱是死的，也不摆
    .map((o) => ({ ...o, fx: { ...o.fx, l: Math.round(o.fx.l * k) }, ...(o.fail ? { fail: { ...o.fail, fx: o.fail.fx?.l < 0 ? { ...o.fail.fx, l: Math.round(o.fail.fx.l * k) } : o.fail.fx } } : {}) })).filter((o) => o.fx.l + s.v.l > 0);
  if (!list.length) return null;
  const no = { label: '就办这些', kind: 'money', dao: 'yin', fx: {}, raw: true, yi: 'save', skip: true, after: '账本合上了。' };
  const os = [...list, no];
  return { id: 'yishi', raw: true, extra: n, who: `${stewName(s)} · 开年议事`, newyear: true, hook: '还能再办一样', brief: '开年议事', text: `${stewName(s)}${YI_MORE[n - 1]}${n === 1 ? '加一半' : '加一倍'}。”`, left: os[0], right: os[1], more: os.slice(2) };
}
