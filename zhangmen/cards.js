// 卡牌：who 说话人，text 正文，left/right 两个选择。
// fx 数值变化：l 灵石 r 人心 m 名望 d 道心。set/unset 记号，req 出现条件，once 只出一次。
export const CARDS = [
  // ---------- 开局 ----------
  {
    id: 'open', first: true, once: true, req: { fresh: true }, who: '钱伯 · 账房',
    text: '老掌门昨夜坐化了。山上只剩三十七个弟子、半仓糙米、一抽屉欠条。他把掌门令推到你面前：“往左往右，都是一个选择。从今往后，青崖派听你的。”',
    left: { label: '先看账本', fx: { l: 4 } },
    right: { label: '先去给师父上香', fx: { r: 4 } },
  },
  {
    id: 'open2', first: true, once: true, req: { gens: 1 }, who: '钱伯 · 账房',
    text: '前任掌门的灵位刚摆上去，香还没烧完。钱伯又把那块掌门令推了过来，手比上回抖得厉害：“青崖派……又得靠你了。”',
    left: { label: '先看账本', fx: { l: 4 } },
    right: { label: '先去上香', fx: { r: 4 } },
  },

  // ---------- 钱 ----------
  {
    id: 'tax', who: '钱伯 · 账房',
    text: '山下七个村子的供奉，已经三年没交了。要不要派几个弟子下山去收一收？',
    left: { label: '算了，都是穷人', fx: { m: 8, l: -4 } },
    right: { label: '派人去收', fx: { l: 12, m: -10 } },
  },
  {
    id: 'debt', who: '刘掌柜 · 当铺',
    text: '“掌门，老掌门在小号这儿押了一把剑，连本带利一百二十灵石。您看是赎，还是……我就自己处置了？”',
    left: { label: '让他卖', fx: { r: -8, m: -4 } },
    right: { label: '赎回来', fx: { l: -14, r: 6 } },
  },
  {
    id: 'loan', who: '刘掌柜 · 当铺', req: { not: ['loan'] },
    text: '“小号愿借贵派三百灵石，利息嘛，好商量。山上这么多张嘴，总得先吃饱。”',
    left: { label: '不借', fx: { d: 3 } },
    right: { label: '借', fx: { l: 20 }, set: 'loan' },
  },
  {
    id: 'loan_due', who: '刘掌柜 · 当铺', req: { has: ['loan'], year: 3 }, urgent: true,
    text: '刘掌柜带了四个打手站在山门外，笑眯眯的：“掌门，日子到了。连本带利，四百。”',
    left: { label: '再宽限一年', fx: { m: -12, r: -4 } },
    right: { label: '还', fx: { l: -24 }, unset: 'loan', set: 'loan_paid' },
  },
  {
    id: 'mine', who: '矿洞弟子',
    text: '后山挖出一条细细的灵脉！要全力开采，就得把练功的弟子都调去挖矿。',
    left: { label: '慢慢挖', fx: { l: 6, d: -2 } },
    right: { label: '全力开采', fx: { l: 18, r: -10, d: -4 } },
  },
  {
    id: 'market', who: '胡商',
    text: '西边来的商队想在山门外搭个集市，抽成分您一半。就是人来人往，吵了些。',
    left: { label: '清修之地，不许', fx: { d: 5, l: -3 } },
    right: { label: '准了', fx: { l: 12, d: -7, m: 3 } },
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
    left: { label: '当', fx: { l: 14, m: -8, d: -4 } },
    right: { label: '我去山下化缘', fx: { l: 6, m: -4, d: 6 } },
  },

  // ---------- 人 ----------
  {
    id: 'recruit', who: '沈砚 · 大弟子',
    text: '山门外跪着二十几个孩子，都是逃荒来的。收下他们，灶上就多二十张嘴。',
    left: { label: '关门', fx: { r: -6, m: -8, l: 3 } },
    right: { label: '都收下', fx: { r: 12, l: -12, m: 4 } },
  },
  {
    id: 'pill', who: '葛老 · 丹房',
    text: '老掌门留下的那炉凝元丹开了，一共九颗。掌门是自己服下，还是分给弟子们？',
    left: { label: '分给弟子', fx: { r: 12, d: -8 } },
    right: { label: '自己服下', fx: { d: 14, r: -10 } },
  },
  {
    id: 'bribe', who: '陆青 · 二弟子',
    text: '“掌门，大师兄私下收外门弟子的孝敬，一人一个月五块灵石。这事……您管不管？”',
    left: { label: '装作不知道', fx: { r: -6, m: -3, l: 3 } },
    right: { label: '当众罚沈砚', fx: { r: 8, m: 3 }, set: 'shen_punished' },
  },
  {
    id: 'shen_grudge', who: '沈砚 · 大弟子', req: { has: ['shen_punished'] }, once: true,
    text: '沈砚跪在门外，额头抵着石阶：“弟子知错。只求掌门让我去守后山，离您远一些。”',
    left: { label: '准了', fx: { r: -6, d: 3 }, set: 'shen_gone' },
    right: { label: '留下，将功折罪', fx: { r: 6, d: -4 }, set: 'shen_stays' },
  },
  {
    id: 'shen_return', who: '沈砚 · 大弟子', req: { has: ['shen_gone'], year: 4 }, once: true,
    text: '沈砚从后山回来了，瘦了一大圈，背后拖着一头被他斩了的雪狼妖。“掌门，后山……干净了。”',
    left: { label: '让他回来当大弟子', fx: { r: 10, m: 6 }, unset: 'shen_gone' },
    right: { label: '赏，但还守后山', fx: { l: -6, r: -4, m: 8 } },
  },
  {
    id: 'runaway', who: '守门弟子',
    text: '昨夜有五个弟子卷了铺盖下山了。值夜的说，他们走的时候还冲山门磕了个头。',
    left: { label: '随他们去', fx: { r: -8, l: 3 } },
    right: { label: '追回来', fx: { r: 4, m: -6 } },
  },
  {
    id: 'rain', who: '阿蘅 · 小师妹',
    text: '“师兄，下雨了。大家问今天还练不练剑？”',
    left: { label: '照练', fx: { r: -4, d: 3 } },
    right: { label: '放一天假', fx: { r: 6, d: -2 } },
  },
  {
    id: 'peach', who: '阿蘅 · 小师妹',
    text: '“掌门师兄，后山的桃花开了。你陪我去看一眼吧，就一会儿。”',
    left: { label: '没空', fx: { r: -4, d: -3 } },
    right: { label: '去', fx: { d: 8, l: -5 } },
  },
  {
    id: 'council', who: '沈砚 · 大弟子', req: { v: { r: ['>', 70] } },
    text: '弟子们私下推举了五位“长老”，联名上书，说掌门一人定事太辛苦，往后大事由长老会商议。',
    left: { label: '驳回', fx: { r: -14, d: 3 } },
    right: { label: '准设长老会', fx: { r: 8, l: -5, m: 3 } },
  },
  {
    id: 'mutiny_hint', who: '阿蘅 · 小师妹', req: { v: { r: ['<', 30] } },
    text: '阿蘅半夜敲你的门，声音压得很低：“师兄，我听见他们在柴房里说……说你不配当掌门。”',
    left: { label: '让他们说', fx: { r: -4, d: 4 } },
    right: { label: '明天加发月例', fx: { r: 12, l: -12 } },
  },
  {
    id: 'heir', who: '沈砚 · 大弟子', req: { year: 6, not: ['heir'] },
    text: '“掌门，弟子斗胆。您该定下继承人了——万一哪天……青崖派不能又乱一回。”',
    left: { label: '还早', fx: { r: -8, d: 3 } },
    right: { label: '就你了', fx: { r: 10, m: 3 }, set: 'heir' },
  },
  {
    id: 'genius', who: '葛老 · 丹房',
    text: '新来的孩子里有一个天生灵根，叫小满。天衍宗听说了，出一千灵石买他过去。',
    once: true,
    left: { label: '不卖', fx: { r: 8, l: -4 }, set: 'kept_genius' },
    right: { label: '卖', fx: { l: 24, r: -14, m: -8 } },
  },
  {
    id: 'genius2', who: '小满', req: { has: ['kept_genius'], year: 4 }, once: true,
    text: '小满一路跑进来，鞋都掉了一只：“掌门！我筑基了！我是不是青崖派最年轻的筑基？”',
    left: { label: '不许骄傲', fx: { d: 4, r: -3 } },
    right: { label: '全派放假三天', fx: { m: 12, r: 8, l: -6 } },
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
    left: { label: '不去', fx: { m: -12, d: 3 } },
    right: { label: '去', fx: { m: 14, d: -8, r: 3 } },
  },
  {
    id: 'marriage', who: '青松观 · 观主',
    text: '“我家闺女看上了贵派大弟子。两家结个亲，往后这山头，咱们就是一家人。”',
    left: { label: '修道之人，不谈此事', fx: { r: -4, d: 5, m: -3 } },
    right: { label: '好事', fx: { m: 8, r: 5, l: -8 } },
  },
  {
    id: 'bandit', who: '钱伯 · 账房',
    text: '黑风寨的山匪劫了咱们下山采买的马车，还把赶车的弟子打断了一条腿。',
    left: { label: '忍了', fx: { m: -10, r: -4 } },
    right: { label: '平了黑风寨', fx: { m: 10, r: -6, d: -4 } },
  },
  {
    id: 'tournament', who: '正道盟 · 信使',
    text: '正道盟十年一回的论剑大会，请贵派也派人去。去了丢人，不去更丢人。',
    left: { label: '不去', fx: { m: -8 } },
    right: { label: '派人去', fx: { m: 12, l: -6, r: 3 } },
  },
  {
    id: 'storyteller', who: '说书人', req: { v: { m: ['>', 70] } },
    text: '山下的说书先生把您编成了“青崖剑仙”，说您一剑劈开过黄河。听书的人比赶集的还多。',
    left: { label: '让他别说了', fx: { m: -12, d: 3 } },
    right: { label: '赏他二两银子', fx: { m: 8, d: -6 } },
  },
  {
    id: 'scorn', who: '路过的散修', req: { v: { m: ['<', 30] } },
    text: '一个散修在山门口吐了口唾沫：“青崖派？早没了吧。这破山门，拿来养猪都嫌漏风。”',
    left: { label: '教训他', fx: { m: 8, d: -6 } },
    right: { label: '请他喝茶', fx: { m: 4, d: 4, l: -3 } },
  },
  {
    id: 'spy', who: '陆青 · 二弟子',
    text: '“抓到一个探子，身上有天衍宗的腰牌。怎么处置？”',
    left: { label: '放了，给天衍宗个面子', fx: { m: -6, r: -4 } },
    right: { label: '废了他的修为', fx: { m: 8, d: -8 }, set: 'hurt_spy' },
  },

  // ---------- 天衍宗线 ----------
  {
    id: 'tianyan', who: '天衍宗 · 使者', once: true,
    text: '“贵派若肯做我天衍宗的附庸，每年进贡三成灵石，从此没人敢动这座山。”使者说话的时候，没看你，看的是你身后的灵田。',
    left: { label: '不必了', fx: { m: 8 }, set: 'refused_ty' },
    right: { label: '签', fx: { l: -12, m: -8, r: -4 }, set: 'vassal' },
  },
  {
    id: 'ty_revenge', who: '天衍宗 · 使者', req: { has: ['refused_ty'], year: 2 }, once: true, urgent: true,
    text: '“上回的事，宗主很不高兴。”使者拍了拍腰间的剑，“贵派那条灵脉，我们先代管几年。”',
    left: { label: '交出灵脉', fx: { l: -14, m: -6 } },
    right: { label: '拔剑', fx: { m: 12, r: 4, l: -6, d: -4 }, set: 'ty_war' },
  },
  {
    id: 'ty_war', who: '陆青 · 二弟子', req: { has: ['ty_war'], year: 3 }, once: true, urgent: true,
    text: '天衍宗的人围了山。陆青满身是血地冲进来：“守不住了！是开护山大阵，还是从密道撤？”大阵一开，三年的灵石全烧进去。',
    left: { label: '从密道撤', fx: { m: -16, r: -8 } },
    right: { label: '开大阵', fx: { l: -22, m: 16, r: 6 }, set: 'ty_won' },
  },
  {
    id: 'ty_tribute', who: '天衍宗 · 使者', req: { has: ['vassal'], year: 2 },
    text: '今年的贡品，天衍宗嫌少，要再加两成。',
    left: { label: '加', fx: { l: -12, r: -4 } },
    right: { label: '撕了盟约', fx: { m: 6, r: 6 }, unset: 'vassal', set: 'refused_ty' },
  },

  // ---------- 魔修线 ----------
  {
    id: 'xueyi', who: '浑身是血的人', once: true,
    text: '一个浑身是血的人翻墙进了后山，求你藏他三天。他说事成之后，奉上一袋灵石。',
    left: { label: '赶出去', fx: { m: 4, d: -3 } },
    right: { label: '藏', fx: { l: 14, m: -6 }, set: 'hid_xueyi' },
  },
  {
    id: 'xueyi2', who: '正道盟 · 巡察使', req: { has: ['hid_xueyi'] }, once: true, urgent: true,
    text: '“魔修血衣客，有人看见他进了青崖派后山。”巡察使盯着你的眼睛，“掌门知道些什么？”',
    left: { label: '从没见过', fx: { m: -4, d: -8 }, set: 'lied_xueyi' },
    right: { label: '交出他', fx: { m: 12, d: -6, r: -3 }, set: 'gave_xueyi' },
  },
  {
    id: 'xueyi3', who: '血衣客', req: { has: ['lied_xueyi'], year: 3 }, once: true,
    text: '血衣客又来了，这回没带血。他把一本发黑的册子放在桌上：“我欠你一条命。《血河经》，当利息。”',
    left: { label: '烧了', fx: { d: 8, m: 3 } },
    right: { label: '收下', fx: { d: 16, m: -10 }, set: 'blood_book' },
  },
  {
    id: 'blood_book', who: '你自己', req: { has: ['blood_book'], year: 4 }, once: true,
    text: '《血河经》你只看了三页。这几夜打坐，经脉里像有东西在爬，眼前总是红的。',
    left: { label: '散去这门功夫', fx: { d: -14 } },
    right: { label: '再练下去', fx: { d: 14, r: -8 } },
  },

  // ---------- 老祖线 ----------
  {
    id: 'lamp', who: '守灯弟子', once: true,
    text: '祖师堂里，老祖的那盏魂灯昨夜忽明忽暗。老祖闭关一百二十年了，谁也不知道他在哪个山洞。',
    left: { label: '派人去找', fx: { r: -4, l: -5 }, set: 'search_zu' },
    right: { label: '先瞒着', fx: { d: -5 } },
  },
  {
    id: 'lamp2', who: '沈砚 · 大弟子', req: { has: ['search_zu'], year: 2 }, once: true,
    text: '“洞府找到了。老祖还活着，只是油尽灯枯，要一株三百年的续命草，开价五百灵石。”',
    left: { label: '宗门拿不出', fx: { d: -8, r: -4 } },
    right: { label: '砸锅卖铁也买', fx: { l: -20, r: 6 }, set: 'zu_alive' },
  },
  {
    id: 'lamp3', who: '老祖', req: { has: ['zu_alive'], year: 3 }, once: true,
    text: '老祖拄着拐杖出了洞，眯着眼把你从头看到脚：“你这个掌门……还凑合。老夫能教你一招，或者替你坐镇山门十年。选一个。”',
    left: { label: '请老祖指点', fx: { d: 16 } },
    right: { label: '请老祖坐镇', fx: { m: 16, r: 4 } },
  },

  // ---------- 狐线 ----------
  {
    id: 'fox', who: '狐女', once: true,
    text: '一个自称狐仙的女子坐在山门牌坊上晃着脚：“我来当你们的护山灵兽，怎么样？每个月一坛酒就行。”',
    left: { label: '妖就是妖', fx: { m: 4, r: -3 } },
    right: { label: '成交', fx: { l: -4, m: -6, r: 8 }, set: 'fox' },
  },
  {
    id: 'fox2', who: '狐女', req: { has: ['fox'], year: 2 },
    text: '“山下那只作乱的狼妖，我替你赶跑了。”她把空酒坛倒过来晃了晃，“酒呢？这回要两坛。”',
    left: { label: '说好一坛', fx: { r: -6, d: 3 } },
    right: { label: '给三坛', fx: { l: -6, r: 6, m: 4 } },
  },

  // ---------- 自己 ----------
  {
    id: 'meditate', who: '你自己',
    text: '你已经三个月没好好打坐了。每次刚闭上眼，就有人敲门。',
    left: { label: '再等等', fx: { d: -10, l: 4 } },
    right: { label: '闭关十天', fx: { d: 12, r: -5, l: -4 } },
  },
  {
    id: 'demon', who: '心里的声音', req: { v: { d: ['<', 30] } },
    text: '夜深了。有个声音贴着你的耳朵说：“他们都在骗你。钱伯在骗你，沈砚在骗你，阿蘅也是。”',
    left: { label: '这是心魔', fx: { d: 8, r: -2 } },
    right: { label: '……也许吧', fx: { d: -8, r: -8 } },
  },
  {
    id: 'trance', who: '你自己', req: { v: { d: ['>', 70] } },
    text: '最近打坐，你常常一睁眼已是第二天黄昏。有一回，你差点想不起自己叫什么。',
    left: { label: '多下山走走', fx: { d: -12, m: 4 } },
    right: { label: '继续入定', fx: { d: 10, r: -5 } },
  },
  {
    id: 'mother', who: '一封家书',
    text: '你凡间的老母亲托人捎信，说身子不好了，想再见你一面。来回一趟，要一个多月。',
    left: { label: '掌门不能离山', fx: { d: -10, r: 3 } },
    right: { label: '下山', fx: { d: 10, l: -5, r: -6 } },
  },
  {
    id: 'monk', who: '云游和尚',
    text: '“施主，讨碗水喝。”和尚喝完了水，又看了你半天，“你的眉心，有一缕黑气。”',
    left: { label: '送客', fx: { d: -3 } },
    right: { label: '请大师细说', fx: { d: 8, l: -5 } },
  },
  {
    id: 'library', who: '藏经阁弟子',
    text: '藏经阁漏雨，三本秘籍泡烂了一半。修屋顶的钱，够全派吃一个月。',
    left: { label: '还有抄本，算了', fx: { d: -6 } },
    right: { label: '马上修', fx: { l: -8, d: 5 } },
  },
  {
    id: 'ghost', who: '值夜弟子',
    text: '祖师堂半夜有哭声。值夜的弟子们吓得缩在一块儿，谁都不敢进去。',
    left: { label: '我亲自守夜', fx: { d: 4, r: 6, l: 0 } },
    right: { label: '请道士来驱鬼', fx: { l: -8, m: -5, r: 3 } },
  },
  {
    id: 'sword', who: '铸剑师',
    text: '一个独眼铸剑师上山，说能用后山的寒铁给掌门打一把好剑。工钱嘛，要一百灵石。',
    left: { label: '旧剑还能用', fx: { d: 3 } },
    right: { label: '打', fx: { l: -12, m: 8, d: 3 } },
  },
  // ---------- 进项（都有代价） ----------
  {
    id: 'pilgrims', who: '知客弟子',
    text: '今天是祖师诞，上山烧香的香客排到了半山腰。有人问，能不能花钱请掌门亲手摸个顶，保佑孩子考中秀才。',
    left: { label: '摸顶要收钱', fx: { l: 12, d: -6 } },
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
    left: { label: '留着自己吃', fx: { r: 5, d: 3, l: -2 } },
    right: { label: '卖', fx: { l: 13, m: -5 } },
  },
  {
    id: 'legacy', who: '钱伯 · 账房',
    text: '整理老掌门遗物，在床板下翻出一个木匣，里面是一叠地契和一封没写完的信，信上只有一句：“若青崖有难——”',
    once: true,
    left: { label: '卖了地契', fx: { l: 18, d: -4 } },
    right: { label: '原样收好', fx: { d: 6, r: 3 }, set: 'deeds' },
  },
  {
    id: 'deeds', who: '王县令', req: { has: ['deeds'], year: 3 }, once: true,
    text: '“掌门，县里要修河堤，正好要经过贵派老掌门留下的那几块地。”王县令搓了搓手，“朝廷按价收，一亩八十。”',
    left: { label: '卖给朝廷', fx: { l: 20, m: 4 } },
    right: { label: '送给县里修堤', fx: { m: 16, l: -2 } },
  },
  {
    id: 'hunt', who: '陆青 · 二弟子',
    text: '“后山出了一头千年铁背熊，熊胆值二百灵石。弟子想带几个师弟去猎。”',
    left: { label: '太险，不许', fx: { r: -5, d: 2 } },
    right: { label: '去吧，小心', fx: { l: 12, r: -4, m: 3 } },
  },
];

// 八种死法。键：数值-0 或 数值-100
export const ENDINGS = {
  'l-0': {
    title: '断炊',
    text: '最后一袋米吃完的那天，弟子们没有闹。他们只是一个一个来跟你磕头，然后下山去了。你把掌门令挂在空荡荡的灶房门口，第二天也走了。青崖派没有灭门——它只是饿死了。',
  },
  'l-100': {
    title: '怀璧',
    text: '青崖派富得流油的消息传遍了三州。那一夜来了七个蒙面人，没有一个是你认识的。天亮时，库房空了，祖师堂烧了，你倒在那堆你攒了一辈子的灵石中间。',
  },
  'r-0': {
    title: '众叛',
    text: '是陆青先拔的剑。然后是沈砚，然后是你叫得出名字的每一个人。他们把你押出山门，没有动手，只是关上了门。门里有人在哭——你听出来，是阿蘅。',
  },
  'r-100': {
    title: '逼宫',
    text: '弟子们太爱戴你了，也太爱戴那个“替你分忧”的长老会了。某天早上你醒来，发现掌门令已经供在了长老会的桌上。他们请你去后山"颐养天年"。那一年，你还不到四十岁。',
  },
  'm-0': {
    title: '除名',
    text: '正道盟的檄文贴满了十二个县：青崖派勾结妖邪、欺压乡里。没人去查是真是假。围山那天来了三百人，你认出了其中好几张喝过你茶的脸。',
  },
  'm-100': {
    title: '树大',
    text: '天下人都知道青崖剑仙了，天衍宗也知道了，正道盟也知道了。他们请你去赴一场“论道宴”。酒很好，你喝了三杯。第四杯还没端起来，你就再也站不起来了。',
  },
  'd-0': {
    title: '入魔',
    text: '你不记得那一夜做过什么。只记得天亮的时候，满院子都是剑痕，阿蘅抱着胳膊缩在墙角，看你的眼神像看一头野兽。你自己走进了后山的禁地，再没出来。',
  },
  'd-100': {
    title: '坐化',
    text: '那天你打坐，忽然就懂了。山是山，水是水，青崖派也不过是一阵风。你笑了一下，然后就没有再睁开眼。弟子们在你的蒲团前哭了三天——你顿悟了，可他们没有掌门了。',
  },
};
