import { HEIRS_G2 } from './dis/g2.js';
import { HEIRS_G3 } from './dis/g3.js';
import { HEIRS_G4 } from './dis/g4.js';
// 卡牌：who 说话人，text 正文，left/right 两个批语。一张帖子就是一年。
// fx 数值变化：l 灵石 r 人心 m 名望 x 修为。aff 对弟子的亲疏（shen 沈砚 heng 阿蘅 lu 陆青 man 小满）。
// set/unset 记号，req 出现条件，once 只出一次（整个门派历史里只出一次），urgent 条件一满足就出。
// 渡劫卡 trial: 0/1/2 是三道劫，safe: true 的批语算稳妥地过了这一关。
export const CARDS = [
  // ---------- 开局 ----------
  {
    id: 'open', first: true, req: { fresh: true }, who: '钱伯 · 账房',
    text: '老掌门昨夜坐化了。山上只剩三十七个弟子、半仓糙米、一抽屉欠条。他把掌门令推到你面前：“从今往后，青崖派的帖子，都由你来批。”',
    left: { label: '先看账本', fx: { l: 4 } },
    right: { label: '先去给师父上香', fx: { r: 4 } },
  },
  {
    id: 'open2', first: true, req: { gens: 1 }, who: '钱伯 · 账房',
    text: '前任掌门的灵位刚摆上去，香还没烧完。钱伯又把那块掌门令推了过来，手比上回抖得厉害：“青崖派……又得靠你了。”',
    left: { label: '先看账本', fx: { l: 4 } },
    right: { label: '先去上香', fx: { r: 4 } },
  },
  {
    id: 'inherit', req: { gens: 1 }, who: '钱伯 · 账房', weight: 2,
    text: '“前任掌门的账，老朽理了一遍。他欠下的人情、结下的仇，如今都记在您名下了。”',
    left: { label: '人情要还', fx: { l: -8, m: 8 } },
    right: { label: '仇也要记', fx: { m: 5, r: -4 } },
  },
  {
    id: 'grave', req: { gens: 1, prev: ['old', 'l-100', 'm-100'] }, who: '守墓弟子',
    text: '前任掌门的坟头长了草。弟子们来问，清明要不要大祭。',
    left: { label: '大祭', fx: { l: -8, r: 8 } },
    right: { label: '简办', fx: { l: 3, r: -6 } },
  },

  // ---------- 钱 ----------
  {
    id: 'tax', who: '钱伯 · 账房',
    text: '山下七个村子的供奉，已经三年没交了。要不要派几个弟子下山去收一收？',
    left: { label: '算了，都是穷人', fx: { m: 8, l: -4 } },
    right: { label: '派人去收', fx: { l: 12, m: -10 } },
  },
  {
    id: 'debt', who: '刘掌柜 · 当铺', once: true,
    text: '“掌门，老掌门在小号押了一把剑，连本带利一百四十灵石。您看是赎，还是……我就自己处置了？”',
    left: { label: '让他卖', fx: { r: -8, m: -4 } },
    right: { label: '赎回来', fx: { l: -14, r: 6 } },
  },
  {
    id: 'loan', who: '刘掌柜 · 当铺', req: { not: ['loan'] },
    text: '“小号愿借贵派二百灵石，利息嘛，好商量。山上这么多张嘴，总得先吃饱。”',
    re: { text: '刘掌柜又上山了，袖里的小算盘哗啦一响。“隔了这些年，小号又来叨扰。米价又涨了，山上总得吃饭。二百灵石，还是那句话，利息好商量。”', brief: '刘掌柜又上门放贷', heart: '山脚那片地，刘掌柜惦记好些年了。他来得勤，是算准了青崖总有还不上的一年。' },
    left: { label: '不借', fx: { x: 3 } },
    right: { label: '借', fx: { l: 20 }, set: 'loan' },
  },
  {
    id: 'loan_due', who: '刘掌柜 · 当铺', req: { has: ['loan'], year: 8 }, urgent: true,
    text: '刘掌柜带了四个打手站在山门外，笑眯眯的：“掌门，日子到了。连本带利，二百四。父债子还，师债徒还，天经地义。”',
    left: { label: '再宽限几年', fx: { m: -12, r: -4 } },
    right: { label: '还', fx: { l: -24 }, unset: 'loan' },
  },
  {
    id: 'mine', who: '矿洞弟子',
    text: '后山挖出一条细细的灵脉！要全力开采，就得把练功的弟子都调去挖矿。',
    left: { label: '慢慢挖', fx: { l: 6, x: -2 } },
    right: { label: '全力开采', fx: { l: 18, r: -10, x: -4 } },
  },
  {
    id: 'market', who: '胡商',
    text: '西边来的商队想在山门外搭个集市，抽成分您一半。就是人来人往，吵了些。',
    left: { label: '清修之地，不许', fx: { x: 5, l: -3 } },
    right: { label: '准了', fx: { l: 12, x: -7, m: 3 } },
  },
  {
    id: 'drought', who: '钱伯 · 账房',
    text: '今年大旱，灵田只收了三成。账上的窟窿，总得有人来补。',
    left: { label: '削减弟子月例', fx: { r: -12, l: 4 } },
    right: { label: '动老底', fx: { l: -14 } },
  },
  {
    id: 'rich', who: '钱伯 · 账房', req: { v: { l: ['>', 70] } },
    text: '库房堆不下了，有些灵石只能码在廊下。来往的香客都看见了，眼睛发直。',
    left: { label: '分给弟子', fx: { l: -16, r: 12 } },
    right: { label: '修个更大的库房', fx: { l: -6, m: -6 } },
  },
  {
    id: 'poor', who: '钱伯 · 账房', req: { v: { l: ['<', 30] } },
    text: '钱伯把算盘一推：“灶上只剩三天的米。要不，把祖师堂那口铜钟当了？”',
    left: { label: '当', fx: { l: 14, m: -8, x: -4 } },
    right: { label: '我去山下化缘', fx: { l: 6, m: -4, x: 6 } },
  },
  {
    id: 'pilgrims', who: '知客弟子',
    text: '祖师诞，上山烧香的香客排到了半山腰。有人问，能不能花钱请掌门亲手摸个顶，保佑孩子考中秀才。',
    left: { label: '摸顶要收钱', fx: { l: 12, x: -6 } },
    right: { label: '分文不取', fx: { m: 8, l: 3 } },
  },
  {
    id: 'escort', who: '镖局 · 赵镖头',
    text: '“我们有一趟红货要过黑松岭，想借贵派三个弟子护镖。酬金一百五十灵石，就是……那条路上前年死过人。”',
    left: { label: '不接', fx: { r: 3, l: -2 } },
    right: { label: '接', fx: { l: 14, r: -8 } },
  },
  {
    id: 'pills_sell', who: '葛老 · 丹房',
    text: '葛老新炼了一批养气丹，品相一般。山下药铺愿意收，就是要挂“青崖派秘制”的招牌。',
    re: { text: '葛老又出了一炉养气丹，丹盘沿上还沾着炉灰。“品相跟上回差不多。山下那家药铺的伙计闻着味就来了，在丹房门口候着，话还是那句：要挂‘青崖派秘制’的招牌。”', brief: '葛老又出一炉养气丹', heart: '这炉丹葛老比上回多守了两夜火。他嘴上说差不多，心里盼着你夸一句。' },
    left: { label: '留着自己吃', fx: { r: 5, x: 4, l: -2 } },
    right: { label: '卖', fx: { l: 13, m: -5 } },
  },
  {
    id: 'legacy', who: '钱伯 · 账房', once: true,
    text: '整理老掌门遗物，在床板下翻出一个木匣，里面是一叠地契和一封没写完的信，信上只有一句：“若青崖有难——”',
    left: { label: '卖了地契', fx: { l: 18, x: -4 } },
    right: { label: '原样收好', fx: { x: 6, r: 3 }, set: 'deeds' },
  },
  {
    id: 'deeds', who: '王县令', req: { has: ['deeds'], year: 6 }, once: true,
    text: '“掌门，县里要修河堤，正好要经过贵派老掌门留下的那几块地。”王县令搓了搓手，“朝廷按价收，一亩八十。”',
    left: { label: '卖给朝廷', fx: { l: 20, m: 4 }, unset: 'deeds' },
    right: { label: '送给县里修堤', fx: { m: 16, l: -2 }, unset: 'deeds' },
  },

  {
    id: 'harvest', who: '山下的里正',
    text: '秋收了。山下几个村子的人挑着粮食上山，说这些年多亏仙师们护着，没让妖物进村。担子在山门口排成了一溜。',
    left: { label: '照单全收', fx: { l: 12, m: -2 } },
    right: { label: '收一半，退一半', fx: { l: 5, m: 7 } },
  },
  {
    id: 'cave', who: '巡山弟子',
    text: '巡山的弟子在后山崖缝里摸到一个古洞，洞里有前人留下的一匣灵石，还有一具盘坐的骸骨。',
    left: { label: '收进库房', fx: { l: 14, r: -3 } },
    right: { label: '赏给发现的弟子', fx: { l: 4, r: 9 } },
  },

  // ---------- 人 ----------
  {
    id: 'recruit', who: '知客弟子',
    text: '山门外跪着二十几个孩子，都是逃荒来的。收下他们，灶上就多二十张嘴。',
    left: { label: '关门', fx: { r: -6, m: -8, l: 3 } },
    right: { label: '都收下', fx: { r: 12, l: -12, m: 4 } },
  },
  {
    id: 'pill', who: '葛老 · 丹房',
    text: '前些年留下的那炉凝元丹开了，一共九颗。掌门是自己服下，还是分给弟子们？',
    left: { label: '分给弟子', fx: { r: 12, x: -4 } },
    right: { label: '自己服下', fx: { x: 18, r: -10 } },
  },
  {
    id: 'bribe', who: '陆青 · 二弟子', also: ['shen'],
    text: '“掌门，大师兄私下收外门弟子的孝敬，一人一个月五块灵石。这事……您管不管？”',
    left: { label: '装作不知道', fx: { r: -6, m: -3, l: 3 }, aff: { lu: -1, shen: 1 } },
    right: { label: '当众罚沈砚', fx: { r: 8, m: 3 }, aff: { lu: 1, shen: -2 }, set: 'shen_punished' },
  },
  {
    id: 'shen_grudge', who: '沈砚 · 大弟子', req: { has: ['shen_punished'] }, once: true,
    text: '沈砚跪在门外，额头抵着石阶：“弟子知错。只求掌门让我去守后山，离您远一些。”',
    left: { label: '准了', fx: { r: -6, x: 3 }, aff: { shen: -1 }, set: 'shen_gone' },
    right: { label: '留下，将功折罪', fx: { r: 6, x: -4 }, aff: { shen: 2 } },
  },
  {
    id: 'shen_return', who: '沈砚 · 大弟子', req: { has: ['shen_gone'], year: 10 }, once: true,
    text: '沈砚从后山回来了，瘦了一大圈，背后拖着一头被他斩了的雪狼妖。“掌门，后山……干净了。”',
    left: { label: '让他回来当大弟子', fx: { r: 10, m: 6 }, aff: { shen: 3 }, unset: 'shen_gone' },
    right: { label: '赏，但还守后山', fx: { l: -6, r: -4, m: 8 }, aff: { shen: -1 } },
  },
  {
    id: 'shen_travel', who: '沈砚 · 大弟子', req: { year: 5 },
    text: '“弟子想下山历练三年。青崖派离不开人，可我……总得出去看看这天下。”',
    left: { label: '准，早去早回', fx: { r: -6, m: 4 }, aff: { shen: 2 } },
    right: { label: '山上离不开你', fx: { r: 4 }, aff: { shen: -1 } },
  },
  {
    id: 'runaway', who: '守门弟子',
    text: '昨夜有五个弟子卷了铺盖下山了。值夜的说，他们走的时候还冲山门磕了个头。',
    left: { label: '随他们去', fx: { r: -8, l: 3 } },
    right: { label: '追回来', fx: { r: 4, m: -6 } },
  },
  {
    id: 'rain', who: '阿蘅 · 小师妹',
    text: '“掌门，下雨了。大家问今天还练不练剑？”',
    left: { label: '照练', fx: { r: -4, x: 3 }, aff: { heng: -1 } },
    right: { label: '放一天假', fx: { r: 6, x: -2 }, aff: { heng: 1 } },
  },
  {
    id: 'peach', who: '阿蘅 · 小师妹',
    text: '“掌门，后山的桃花开了。你陪我去看一眼吧，就一会儿。”',
    left: { label: '没空', fx: { r: -3 }, aff: { heng: -1 } },
    right: { label: '去', fx: { x: 4, l: -5 }, aff: { heng: 2 } },
  },
  {
    id: 'heng_cake', who: '阿蘅 · 小师妹',
    text: '阿蘅端着一碟歪歪扭扭的点心站在门口：“我学会做桂花糕了！你尝尝——就尝一块。”',
    left: { label: '放着吧，在打坐', fx: { x: 4 }, aff: { heng: -1 } },
    right: { label: '尝', fx: { r: 4, x: -2 }, aff: { heng: 2 } },
  },
  {
    id: 'heng_wed', who: '阿蘅 · 小师妹', req: { year: 12 }, once: true,
    text: '“山下有人来提亲，是镇上教书的先生。”阿蘅低着头，绞着衣角，“掌门……你说我该不该嫁？”',
    left: { label: '嫁吧，好好过日子', fx: { r: 4, m: 4 }, set: 'heng_wed' },
    right: { label: '你走了，青崖派怎么办', fx: { r: -3 }, aff: { heng: 2 } },
  },
  {
    id: 'council', who: '知客弟子', req: { v: { r: ['>', 70] } },
    text: '弟子们私下推举了五位“长老”，联名上书，说掌门一人定事太辛苦，往后大事由长老会商议。',
    left: { label: '驳回', fx: { r: -14, x: 3 } },
    right: { label: '准设长老会', fx: { r: 8, l: -5, m: 3 } },
  },
  {
    id: 'mutiny_hint', who: '阿蘅 · 小师妹', req: { v: { r: ['<', 30] } },
    text: '阿蘅半夜敲你的门，声音压得很低：“掌门，我听见他们在柴房里说……说你不配当掌门。”',
    left: { label: '让他们说', fx: { r: -4, x: 4 }, aff: { heng: 1 } },
    right: { label: '明天加发月例', fx: { r: 12, l: -12 } },
  },
  {
    id: 'heir', who: '沈砚 · 大弟子', req: { year: 15 }, once: true,
    text: '“掌门，弟子斗胆。您该想想身后的事了——万一哪天……青崖派不能又乱一回。”',
    left: { label: '还早', fx: { r: -6, x: 3 }, aff: { shen: -1 } },
    right: { label: '你心里有数就好', fx: { r: 8, m: 3 }, aff: { shen: 3 } },
  },
  {
    id: 'genius', who: '葛老 · 丹房', once: true, also: ['man'],
    text: '新来的孩子里有一个天生灵根，叫小满。天衍宗听说了，出二百灵石买他过去。',
    left: { label: '不卖', fx: { r: 8, l: -4 }, aff: { man: 2 }, set: 'kept_genius' },
    right: { label: '卖', fx: { l: 24, r: -14, m: -8 } },
  },
  {
    id: 'genius2', who: '小满', req: { has: ['kept_genius'], year: 8 }, once: true,
    text: '小满一路跑进来，鞋都掉了一只：“掌门！我筑基了！我是不是青崖派最年轻的筑基？”',
    left: { label: '不许骄傲', fx: { x: 4, r: -3 }, aff: { man: -1 } },
    right: { label: '全派放假三天', fx: { m: 12, r: 8, l: -6 }, aff: { man: 2 } },
  },
  {
    id: 'man_ask', who: '小满', req: { has: ['kept_genius'], year: 4 },
    text: '“掌门，他们都说我是天衍宗不要的孩子，是青崖捡了便宜。”小满眼圈红红的，“是真的吗？”',
    left: { label: '青崖不卖你，不为价钱', fx: { r: -3 }, aff: { man: 2 } },
    right: { label: '别管别人说什么', fx: { x: 3 }, aff: { man: -1 } },
  },
  {
    id: 'lu_duel', who: '陆青 · 二弟子',
    text: '“青松观的大弟子当众说咱们青崖剑法是花架子。弟子请命，去会会他。”',
    left: { label: '不许惹事', fx: { m: -6 }, aff: { lu: -1 } },
    right: { label: '去，别丢人', fx: { m: 10, r: -4 }, aff: { lu: 2 } },
  },
  {
    id: 'lu_sword', who: '陆青 · 二弟子', req: { year: 9 }, once: true,
    text: '“弟子悟出了一式新剑招，想请掌门赐个名字。”陆青说这话时，耳朵有点红。',
    left: { label: '就叫“青崖”', fx: { m: 6 }, aff: { lu: 2 } },
    right: { label: '剑招不必有名', fx: { x: 4 }, aff: { lu: -1 } },
  },
  {
    id: 'hunt', who: '陆青 · 二弟子',
    text: '“后山出了一头千年铁背熊，熊胆值二百灵石。弟子想带几个师弟去猎。”',
    left: { label: '太险，不许', fx: { r: -5 }, aff: { lu: -1 } },
    right: { label: '去吧，小心', fx: { l: 12, r: -4, m: 3 }, aff: { lu: 1 } },
  },

  // ---------- 名 ----------
  {
    id: 'county', who: '王县令',
    text: '县里闹妖，死了三头牛、一个放牛娃。王县令亲自上山，请仙师下山除妖。',
    left: { label: '派弟子去', fx: { m: 10, r: -8 } },
    right: { label: '先谈价钱', fx: { l: 12, m: -6 } },
  },
  {
    id: 'plague', who: '山下郎中',
    text: '镇上起了瘟疫。宗门药库里的药材，大概够救半个镇子。',
    left: { label: '封山自保', fx: { m: -14, r: 5 } },
    right: { label: '开药库', fx: { m: 14, l: -12 } },
  },
  {
    id: 'duel', who: '青松观 · 观主',
    text: '隔壁青松观送来战帖：月圆之夜断崖比剑，输的一家让出山下的集市。',
    left: { label: '不去', fx: { m: -12, x: 3 } },
    right: { label: '去', fx: { m: 14, x: -6, r: 3 } },
  },
  {
    id: 'marriage', who: '青松观 · 观主', also: ['shen'],
    text: '“我家闺女看上了贵派大弟子。两家结个亲，往后这山头，咱们就是一家人。”',
    left: { label: '修道之人，不谈此事', fx: { r: -4, x: 5, m: -3 }, aff: { shen: -1 } },
    right: { label: '好事', fx: { m: 8, r: 5, l: -8 }, aff: { shen: 1 } },
  },
  {
    id: 'bandit', who: '钱伯 · 账房',
    text: '黑风寨的山匪劫了咱们下山采买的马车，还把赶车的弟子打断了一条腿。',
    left: { label: '忍了', fx: { m: -10, r: -4 } },
    right: { label: '平了黑风寨', fx: { m: 10, r: -6, x: -4 } },
  },
  {
    id: 'tournament', who: '正道盟 · 信使',
    text: '正道盟十年一回的论剑大会，请贵派也派人去。去了丢人，不去更丢人。',
    left: { label: '不去', fx: { m: -8 } },
    right: { label: '派人去', fx: { m: 12, l: -6, r: 3 }, aff: { lu: 1 } },
  },
  {
    id: 'storyteller', who: '说书人', req: { v: { m: ['>', 70] } },
    text: '山下的说书先生把您编成了“青崖剑仙”，说您一剑劈开过黄河。听书的人比赶集的还多。',
    left: { label: '让他别说了', fx: { m: -12, x: 3 } },
    right: { label: '赏他一串铜钱', fx: { m: 8, x: -6 } },
  },
  {
    id: 'scorn', who: '路过的散修', req: { v: { m: ['<', 30] } },
    text: '一个散修在山门口吐了口唾沫：“青崖派？早没了吧。这破山门，拿来养猪都嫌漏风。”',
    re: { text: '又有个散修在山门口停了脚，这回没吐唾沫，拿脚尖踢了踢那块漏风的牌坊：“早些年就听人说青崖派要完，怎么还没完？这门，进的风比进的人多。”守门弟子攥着扫帚，回头看你。', brief: '又有散修在山门口骂', heart: '这散修在山下茶棚里听人讲过上回那个吐唾沫的，今天是特意绕路来看笑话的。' },
    left: { label: '教训他', fx: { m: 8, x: -6 } },
    right: { label: '请他喝茶', fx: { m: 4, x: 4, l: -3 } },
  },
  {
    id: 'spy', who: '陆青 · 二弟子',
    text: '“抓到一个探子，身上有天衍宗的腰牌。怎么处置？”',
    left: { label: '放了，给天衍宗个面子', fx: { m: -6, r: -4 }, aff: { lu: -1 } },
    right: { label: '废了他的修为', fx: { m: 8, x: -6 }, aff: { lu: 1 } },
  },
  {
    id: 'zhuji_fame', who: '知客弟子', req: { realm: 1 },
    text: '山下都传开了：青崖派的掌门结成了道基。来拜山的人排到了山脚，有送礼的，也有来试剑的。',
    re: { text: '拜山的人又排到了山脚。知客弟子抱着拜帖进来，在案头码了两摞，手里还攥着一把：“跟上回差不多，送礼的、拜师的都有。还有几个背剑的，说听人讲青崖掌门道基扎实，非要上来试一试。”', brief: '拜山的人又排到山脚', heart: '手里那把没码的，是几家门派的拜帖。说是拜山，其实是来看青崖这些年底子厚了多少。' },
    left: { label: '闭门谢客', fx: { m: -6, x: 5 } },
    right: { label: '开门迎客', fx: { m: 10, l: 6, x: -5 } },
  },
  {
    id: 'jindan_call', who: '正道盟 · 信使', req: { realm: 2 },
    text: '“金丹真人，当入正道盟长老席。盟主请您下月赴会，共商除魔大事。”信使躬身递上一张烫金的帖子。',
    re: { text: '正道盟的信使又上山了，帖子还是烫金的，边角压得一丝不皱。“盟里又要议除魔的事。长老席上青崖那把椅子，盟主说一直给留着。下月开会，请真人务必赏光。”', brief: '正道盟又来请赴会', heart: '这回除魔要各派出人出钱。那把椅子给青崖留着，青崖那一份摊派也就跑不掉。' },
    left: { label: '婉拒', fx: { m: -10, x: 6 } },
    right: { label: '赴会', fx: { m: 14, l: -8, x: -6 } },
  },

  // ---------- 天衍宗线 ----------
  {
    id: 'tianyan', who: '天衍宗 · 使者', once: true,
    text: '“贵派若肯做我天衍宗的附庸，每年进贡三成灵石，从此没人敢动这座山。”使者说话的时候，没看你，看的是你身后的灵田。',
    left: { label: '不必了', fx: { m: 8 }, set: 'refused_ty' },
    right: { label: '签', fx: { l: -12, m: -8, r: -4 }, set: 'vassal' },
  },
  {
    id: 'ty_revenge', who: '天衍宗 · 使者', req: { has: ['refused_ty'], year: 5 }, once: true, urgent: true,
    text: '“当年的事，宗主一直记着。”使者拍了拍腰间的剑，“贵派那条灵脉，我们先代管几年。”',
    left: { label: '交出灵脉', fx: { l: -14, m: -6 } },
    right: { label: '拔剑', fx: { m: 12, r: 4, l: -6 }, aff: { lu: 1 }, set: 'ty_war' },
  },
  {
    id: 'ty_war', who: '守山弟子', req: { has: ['ty_war'], year: 7 }, once: true, urgent: true,
    text: '天衍宗的人围了山。守山弟子满身是血地冲进来：“守不住了！是开护山大阵，还是从密道撤？”大阵一开，三年的灵石全烧进去。',
    left: { label: '从密道撤', fx: { m: -16, r: -8 } },
    right: { label: '开大阵', fx: { l: -22, m: 16, r: 6 }, set: 'ty_won' },
  },
  {
    id: 'ty_tribute', who: '天衍宗 · 使者', req: { has: ['vassal'], year: 4 },
    text: '今年的贡品，天衍宗嫌少，要再加两成。',
    left: { label: '加', fx: { l: -12, r: -4 } },
    right: { label: '撕了盟约', fx: { m: 6, r: 6 }, unset: 'vassal', set: 'refused_ty' },
  },
  {
    id: 'ty_peace', who: '天衍宗 · 新宗主', req: { has: ['ty_won'], gens: 1, prev: ['old', 'jie', 'l-100', 'm-100'] }, once: true,
    text: '天衍宗换了宗主，是个年轻人。他亲自上山，在你前任的灵位前上了三炷香：“上一辈的账，到我们这辈，算了吧？”',
    left: { label: '算了', fx: { m: 8, r: -4 }, unset: ['ty_won', 'ty_war', 'refused_ty'] },
    right: { label: '血债不能算', fx: { r: 8, m: -6 } },
  },

  // ---------- 魔修线 ----------
  {
    id: 'xueyi', who: '浑身是血的人', once: true,
    text: '一个浑身是血的人翻墙进了后山，求你藏他三天。他说事成之后，奉上一袋灵石。',
    left: { label: '赶出去', fx: { m: 4, x: -3 } },
    right: { label: '藏', fx: { l: 14, m: -6 }, set: 'hid_xueyi' },
  },
  {
    id: 'xueyi2', who: '正道盟 · 巡察使', req: { has: ['hid_xueyi'] }, once: true, urgent: true,
    text: '“魔修血衣客，有人看见他进了青崖派后山。”巡察使盯着你的眼睛，“掌门知道些什么？”',
    left: { label: '从没见过', fx: { m: -4, x: -4 }, set: 'lied_xueyi' },
    right: { label: '交出他', fx: { m: 12, x: -6, r: -3 }, set: 'gave_xueyi' },
  },
  {
    id: 'xueyi3', who: '血衣客', req: { has: ['lied_xueyi'], year: 6 }, once: true,
    text: '血衣客又来了，这回没带血。他把一本发黑的册子放在桌上：“我欠青崖派一条命。《血河经》，当利息。”',
    left: { label: '烧了', fx: { x: 4, m: 3 } },
    right: { label: '收下', fx: { x: 22, m: -10 }, set: 'blood_book' },
  },
  {
    id: 'blood_book', who: '你自己', req: { has: ['blood_book'], year: 9 }, once: true,
    text: '《血河经》你只看了三页，修为就涨得比十年苦修还快。可这几夜打坐，经脉里像有东西在爬，眼前总是红的。',
    left: { label: '散去这门功夫', fx: { x: -20 }, unset: 'blood_book' },
    right: { label: '再练下去', fx: { x: 20, r: -8 }, set: 'blood_deep' },
  },
  {
    id: 'blood_deep', who: '你自己', req: { has: ['blood_deep'], year: 12 }, once: true, urgent: true,
    text: '你醒来的时候，手上全是血。不是你的。窗外有人在哭，你不敢开门去看是谁。',
    left: { label: '自废功法', fx: { x: -40, r: -8 }, unset: ['blood_book', 'blood_deep'] },
    right: { label: '……再练一层就好', end: 'mo' },
  },
  {
    id: 'xueyi_grudge', who: '血衣客的徒弟', req: { has: ['gave_xueyi'], gens: 1 }, once: true,
    text: '一个十六七岁的少年站在山门口，腰里别着一把生锈的刀：“当年，青崖派把我师父交了出去。我今天来，只问一句：为什么？”',
    left: { label: '那是正道的规矩', fx: { m: 6, r: -4 } },
    right: { label: '收他为徒', fx: { r: 6, m: -8 }, set: 'c_took_xie' },
  },

  // ---------- 老祖线 ----------
  {
    id: 'lamp', who: '守灯弟子', once: true,
    text: '祖师堂里，老祖的那盏魂灯昨夜忽明忽暗。老祖闭关一百二十年了，谁也不知道他在哪个山洞。',
    left: { label: '派人去找', fx: { r: -4, l: -5 }, set: 'search_zu' },
    right: { label: '先瞒着', fx: { x: -3 } },
  },
  {
    id: 'lamp2', who: '守灯弟子', req: { has: ['search_zu'], year: 4 }, once: true,
    text: '“洞府找到了。老祖还活着，只是油尽灯枯，要一株三百年的续命草，开价二百灵石。”',
    left: { label: '宗门拿不出', fx: { x: -4, r: -4 } },
    right: { label: '砸锅卖铁也买', fx: { l: -20, r: 6 }, set: 'zu_alive' },
  },
  {
    id: 'lamp3', who: '老祖', req: { has: ['zu_alive'], year: 7 }, once: true,
    text: '老祖拄着拐杖出了洞，眯着眼把你从头看到脚：“你这个掌门……还凑合。老夫能传你一口真气，或者替你坐镇山门十年。选一个。”',
    left: { label: '请老祖传功', fx: { x: 35 } },
    right: { label: '请老祖坐镇', fx: { m: 16, r: 4 } },
  },
  {
    id: 'zu_bless', who: '老祖', req: { has: ['zu_alive'], gens: 1 }, once: true,
    text: '老祖又出关了，看见掌门换了人，拐杖在地上戳了两下：“上一个呢？……唉，又走在老夫前头。来，孩子，让老夫看看你的根骨。”',
    left: { label: '请老祖指点', fx: { x: 25 } },
    right: { label: '请老祖去祭一祭前任', fx: { r: 10, m: 4 } },
  },

  // ---------- 狐线 ----------
  {
    id: 'fox', who: '狐女', once: true,
    text: '一个自称狐仙的女子坐在山门牌坊上晃着脚：“我来当你们的护山灵兽，怎么样？每个月一坛酒就行。”',
    left: { label: '妖就是妖', fx: { m: 4, r: -3 } },
    right: { label: '成交', fx: { l: -4, m: -6, r: 8 }, set: 'fox' },
  },
  {
    id: 'fox2', who: '狐女', req: { has: ['fox'], year: 4 },
    text: '“山下那只作乱的狼妖，我替你们赶跑了。”她把空酒坛倒过来晃了晃，“酒呢？这回要两坛。”',
    left: { label: '说好一坛', fx: { r: -6, x: 3 } },
    right: { label: '给三坛', fx: { l: -6, r: 6, m: 4 } },
  },
  {
    id: 'fox_gen', who: '狐女', req: { has: ['fox'], gens: 1, prev: ['old', 'l-100', 'm-100'] }, once: true,
    text: '狐女坐在前任掌门的坟头上喝酒，看见你来，也不起身：“他走的时候，还欠我两坛。你认不认？”',
    left: { label: '认，再加两坛', fx: { l: -6, r: 8 } },
    right: { label: '人走账清', fx: { r: -4, m: 4 }, unset: 'fox' },
  },

  // ---------- 自己 ----------
  {
    id: 'meditate', who: '你自己',
    text: '你已经好久没好好打坐了。每次刚闭上眼，就有人敲门。',
    left: { label: '再等等', fx: { x: -6, l: 4 } },
    right: { label: '闭关一月', fx: { x: 14, r: -6, l: -4 } },
  },
  {
    id: 'demon', who: '心里的声音', req: { v: { x: ['>', 60] } },
    text: '夜深了。有个声音贴着你的耳朵说：“他们都在骗你。钱伯在骗你，弟子们也在骗你。只有修为不会骗你。”',
    left: { label: '这是心魔', fx: { x: 6, r: -2 } },
    right: { label: '……也许吧', fx: { x: 10, r: -10 } },
  },
  {
    id: 'trance', who: '你自己', req: { v: { x: ['>', 40] } },
    text: '最近打坐，你常常一睁眼已是第二天黄昏。有一回，你差点想不起自己是谁。',
    re: { text: '入定入得太深的事，又来了一回。你睁眼时，案头的茶凉透了，门外守着的小弟子靠着门框睡着，手里攥着一截烧完的香。你看着他，半天才叫出他的名字。', brief: '又一回入定忘了时辰', heart: '小弟子说好香烧完你还不醒，他就进来推。香烧了三根，他一回也没敢推。' },
    left: { label: '多下山走走', fx: { x: -8, m: 4 } },
    right: { label: '继续入定', fx: { x: 12, r: -6 } },
  },
  {
    id: 'mother', who: '一封家书', once: true,
    text: '你凡间的老母亲托人捎信，说身子不好了，想再见你一面。来回一趟，要一个多月。',
    left: { label: '掌门不能离山', fx: { x: -8, r: 3 } },
    right: { label: '下山', fx: { x: 6, l: -5, r: -6 } },
  },
  {
    id: 'monk', who: '云游和尚',
    text: '“施主，讨碗水喝。”和尚喝完了水，又看了你半天，“你的眉心，有一缕黑气。”',
    left: { label: '送客', fx: { x: -3 } },
    right: { label: '请大师细说', fx: { x: 8, l: -5 } },
  },
  {
    id: 'library', who: '藏经阁弟子',
    text: '藏经阁漏雨，三本秘籍泡烂了一半。修屋顶的钱，够全派吃一个月。',
    left: { label: '还有抄本，算了', fx: { x: -6 } },
    right: { label: '马上修', fx: { l: -8, x: 5 } },
  },
  {
    id: 'ghost', who: '值夜弟子',
    text: '祖师堂半夜有哭声。值夜的弟子们吓得缩在一块儿，谁都不敢进去。',
    left: { label: '我亲自守夜', fx: { x: 4, r: 6 } },
    right: { label: '请道士来驱鬼', fx: { l: -8, m: -5, r: 3 } },
  },
  {
    id: 'sword', who: '铸剑师',
    text: '一个独眼铸剑师上山，说能用后山的寒铁给掌门打一把好剑。工钱嘛，要一百五十灵石。',
    left: { label: '旧剑还能用', fx: { x: 3 } },
    right: { label: '打', fx: { l: -12, m: 8, x: 3 } },
  },
  {
    id: 'pill_big', who: '葛老 · 丹房',
    text: '“老朽这辈子就差一炉破境丹没炼成过。药材要一百八十灵石，成不成，看天。”',
    left: { label: '不赌', fx: { x: -2 } },
    right: { label: '炼', fx: { l: -16, x: 20 } },
  },

  // ---------- 渡劫（三道劫，各两种） ----------
  {
    id: 'jie_heart', trial: 0, who: '第一劫 · 心魔',
    text: '你一闭眼，就看见了老掌门。他站在空荡荡的山门前，问你：“青崖派，你守住了吗？”',
    left: { label: '守住了', fx: {} },
    right: { label: '……还没有', fx: {}, safe: true },
  },
  {
    id: 'jie_heart2', trial: 0, who: '第一劫 · 心魔',
    text: '幻境里，满山弟子倒在血泊中，凶手背对着你，慢慢转过身来——是你自己的脸。',
    left: { label: '拔剑斩了他', fx: {} },
    right: { label: '坐定，任他过去', fx: {}, safe: true },
  },
  {
    id: 'jie_thunder', trial: 1, who: '第二劫 · 天雷',
    text: '第一道天雷劈下来，后山的老松当场成了焦炭。钱伯在雷声里喊：要不要把库里的灵石全搬出来，布聚灵阵挡雷？',
    left: { label: '布阵', fx: { l: -18 }, safe: true },
    right: { label: '肉身硬扛', fx: {} },
  },
  {
    id: 'jie_thunder2', trial: 1, who: '第二劫 · 天雷',
    text: '雷云压在青崖顶上，一道比一道粗。弟子们自发围成一圈，要替你分担雷劫，谁劝都不走。',
    left: { label: '让他们护法', fx: { r: -14 }, safe: true },
    right: { label: '都给我退下', fx: { r: 4 } },
  },
  {
    id: 'jie_enemy', trial: 2, who: '第三劫 · 外魔',
    text: '正到紧要关头，山门外传来喊杀声——有人趁你渡劫，打上山来了。',
    left: { label: '不管，继续', fx: { m: -14, l: -6 }, safe: true },
    right: { label: '出关迎敌', fx: { m: 8 } },
  },
  {
    id: 'jie_enemy2', trial: 2, who: '第三劫 · 外魔',
    text: '天衍宗的使者送来一颗护心丹，说是贺礼。服下它，这一劫能多几成把握；只是从此以后，青崖派欠天衍宗一个大人情。',
    left: { label: '服下', fx: { m: -12 }, safe: true, set: 'vassal' },
    right: { label: '原物奉还', fx: { m: 6 } },
  },
];

// 可能接班的弟子。gift 资质（讲道时修为长得快慢），fx 是接任时的开局偏向，need 需要的记号，not 有这个记号就不能接班。
export const HEIRS = {
  shen: { dao: 'ren', gift: 1, name: '沈砚', title: '大弟子', desc: '老成持重，弟子们服他；就是不会算账。', age: 34, realm: 0, x: 35, fx: { p: 4, l: -10, d: 6 } },
  heng: { dao: 'ren', gift: 1, name: '阿蘅', title: '小师妹', desc: '心软爱笑，满山的人都疼她；江湖上没人听过她的名字。', age: 22, realm: 0, x: 15, fx: { p: 6, m: -8, d: 10 }, not: ['heng_wed'], she: true },
  lu: { dao: 'ying', gift: 1.3, name: '陆青', title: '二弟子', desc: '剑快，脾气也快。名声在外，人缘一般。', age: 29, realm: 0, x: 45, fx: { m: 8, p: -4, d: -4 } },
  xie: { dao: 'ying', gift: 1.3, name: '谢孤', title: '魔修之徒', desc: '血衣客留下的孩子，刀比话快。弟子们怕他，也敬他。', age: 24, realm: 0, x: 50, fx: { m: -10, d: -10, l: 10 }, need: 'c_took_xie' },
  song: { dao: 'jing', gift: 1, name: '松月', title: '青松观之女', desc: '青松观观主的独女，带着半个青松观投了青崖。外人服她，自家弟子未必。', age: 26, realm: 0, x: 40, fx: { m: 10, p: 8 }, need: 'c_songyue', she: true },
  man: { dao: 'yin', gift: 1.6, name: '小满', title: '天生灵根', desc: '年纪轻轻已经筑基，可师兄师姐们都不太服他。', age: 17, realm: 1, x: 5, fx: { p: -4, m: 5, d: -5 }, need: 'kept_genius' },
};

// 第二代以后进门的新弟子（2026-12-18）：第一代的弟子炼气寿数六十，熬不过一任掌门，后几代名册会空。
// 每代头几年来几个拜师的，收下才进名册（need: c_dis_<id>）。写在 dis/g2.js、g3.js、g4.js。
Object.assign(HEIRS, HEIRS_G2, HEIRS_G3, HEIRS_G4);

// 没有合适的亲传弟子时，从外门弟子里挑
export const OUTER = {
  // 2026-12-20 盲玩：外门候选两代复用同一句简介、同一代两人同一句、跟刚走的掌门撞名（苏知微 / 叶知微）。名字、简介都扩了，挑的时候去重（见 engine candidates）
  surnames: '周林温顾宋叶秦许韩苏杜程孟江罗贺严邵',
  given: ['秋白', '小禾', '长庚', '知微', '守拙', '听雨', '砚舟', '青梧', '一苇', '不语', '怀瑾', '明远', '若谷', '清和', '慎之', '南星', '照野', '知秋', '望舒', '长风'],
  traits: [
    { desc: '精于算计，管过三年账房。', fx: { l: 12, m: -6 } },
    { desc: '剑痴，一天只说三句话。', fx: { p: -3, d: 8 }, x: 45 },
    { desc: '老好人，谁的忙都帮。', fx: { p: 4, l: -8 } },
    { desc: '世家出身，家里送了一车灵石上山。', fx: { l: 14, p: -3, m: 4 } },
    { desc: '在山下当过镖师，手上有功夫，脾气也冲。', fx: { m: 5, p: -2, d: -3 }, x: 35 },
    { desc: '伙房里掌了十年勺，外门没有谁没吃过这口饭。', fx: { p: 5, l: -4, m: -3 } },
    { desc: '外门里识字最多，抄经抄坏了眼睛。', fx: { d: 6, l: -5 }, x: 40 },
    { desc: '跑过几年山下的买卖，认得半个府城的人。', fx: { l: 8, m: 5, d: -6 } },
    { desc: '门规倒背如流，最守规矩，也最没人愿意跟着。', fx: { d: 5, m: 3, p: -4 } },
    { desc: '跟着丹房打过下手，外门谁病了都先去找。', fx: { p: 4, d: 3, l: -6 } },
    { desc: '少年时闯过祸，被家里送上山，如今收了心。', fx: { d: 6, p: 2, m: -4 } },
    { desc: '打理后山灵田多年，话少，手稳。', fx: { l: 8, p: 2, m: -5 } },
    { desc: '说话好听，山下来客都愿意跟这人打交道。', fx: { m: 8, d: -4, l: -2 } },
    { desc: '修为平平，可外门有事都先去问一声。', fx: { p: 6, m: -3, l: -3 } },
    { desc: '宁可饿着也要买书，屋里堆满了旧卷。', fx: { d: 4, m: 2, l: -6 }, x: 40 },
    { desc: '年纪不大，主意很大，长老们又爱又怕。', fx: { m: 4, d: 3, p: -3 } },
  ],
};

// 死法：数值见底或满溢，再加老死、渡劫失败、入魔，和唯一的好结局飞升。
export const ENDINGS = {
  'l-0': {
    title: '断炊',
    text: '最后一袋米吃完的那天，弟子们没有闹。他们只是一个一个来跟你磕头，然后下山去了。你把掌门令挂在空荡荡的灶房门口，坐了一夜。青崖派没有灭门——它只是饿死了。',
  },
  'l-100': {
    title: '怀璧',
    text: '青崖派富得流油的消息传遍了三州。那一夜来了七个蒙面人，没有一个是你认识的。天亮时，库房空了，祖师堂烧了，你倒在那堆你攒了一辈子的灵石中间。',
  },
  'r-0': {
    title: '众叛',
    text: '是平日里最听话的那个弟子先拔的剑。然后是第二个，第三个，你叫得出名字的每一个人。他们把你押出山门，没有动手，只是关上了门。门里有人在哭。',
  },
  'r-100': {
    title: '逼宫',
    text: '弟子们太爱戴你了，也太爱戴那个“替你分忧”的长老会了。某天早上你醒来，发现掌门令已经供在了长老会的桌上。他们请你去后山“颐养天年”。',
  },
  'm-0': {
    title: '除名',
    text: '正道盟的檄文贴满了十二个县：青崖派勾结妖邪、欺压乡里。没人去查是真是假。围山那天来了三百人，你认出了其中好几张喝过你茶的脸。',
  },
  'm-100': {
    title: '树大',
    text: '天下人都知道青崖派了，天衍宗知道了，正道盟也知道了。他们请你去赴一场“论道宴”。酒很好，你喝了三杯。第四杯还没端起来，你就再也站不起来了。',
  },
  san: {
    title: '门散',
    text: '没有人打上山来。只是今年走两个，明年走三个，最后一个弟子来给你磕头的那天，灶房里已经很久没冒烟了。你把掌门令挂在空荡荡的祖师堂里。青崖派没有灭门，它只是散了。这一脉，到你为止。',
  },
  // 2026-12-20 四项见底各算一种散门（引擎 SAN_OF）。占位短句，剧情部再润色
  'san-l': {
    title: '断炊',
    text: '库里空了一整年。\n月例发不出，弟子们一拨一拨来磕头，下了山。\n最后一个走的替山门上了锁。这一脉，到你为止。',
  },
  'san-m': {
    title: '无名',
    text: '山下没有人再认青崖这块牌子。\n香客不来，拜师的不来，弟子出门不敢说自己是哪一派的。\n后来他们也走了。这一脉，到你为止。',
  },
  'san-d': {
    title: '心散',
    text: '你自己也说不清那些年是怎么过的。\n弟子们见了你就低头，夜里收拾了东西，一个一个走了。\n祖师堂的灯没人添油，灭了。这一脉，到你为止。',
  },
  old: {
    title: '寿尽',
    text: '那年冬天，你在廊下晒太阳，晒着晒着就睡着了。弟子来叫你吃饭，叫了三声，没人应。这一辈子，你没能飞升，可也没让青崖派倒下。',
    stone: '石室的门，再没从里头推开过。弟子在门外叫了三声，没人应。灯是哪天灭的，谁也说不准。这一辈子，你没能飞升，可也没让青崖派倒下。', // 寿元尽在闭关里
  },
  jie: {
    title: '道消',
    text: '第三道雷落下来的时候，你听见有人在喊你的名字。你想回头看看是谁，可是来不及了。雷云散了，青崖顶上只剩一个焦黑的蒲团。',
  },
  mo: {
    title: '入魔',
    text: '你不记得那一夜做过什么。只记得天亮的时候，满院子都是剑痕，弟子们缩在墙角，看你的眼神像看一头野兽。你自己走进了后山的禁地，再没出来。',
  },
  up: {
    title: '飞升',
    text: '最后一道劫云散开时，天上落下来一道光，正好照在你身上。你低头看了一眼青崖派——灵田、灶房、祖师堂、站在院子里仰头看你的弟子们。然后你就走了。青崖派出了一位真仙，这件事，山下的人说了五百年。',
  },
};

