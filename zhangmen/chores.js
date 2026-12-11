// 庶务：案头一行字的小事，点一下就批。不批的交给执事，执事照自己的脾气办（钱伯精明，挑 jing 那句）。
// 字段：id；who 谁递的；text 一行事由；s 只在这几季出（0 春 1 夏 2 秋 3 冬，不写就四季都有）；
// dis 要一个名册里的弟子（{dis} 换成他的名字）；need 出现条件（l/p/m/d 的 ['>' 或 '<', 数]）；
// opts 两三句批语：label、fx（灵石 l 一份显示成十块；弟子 p；名声 m；道心 d；修为 x）、dao、res 结果、
//   aff 给 {dis} 的亲疏、tx 给 {dis} 的修为。
// {name} 换成山下随便一个人名。
export const FOLK = ['张三', '李二', '王老汉', '赵寡妇', '孙铁匠', '周货郎', '吴猎户', '郑婆婆', '刘木匠', '陈秀才', '马屠户', '杨大娘'];

export const CHORES = [
  // ---- 钱粮 ----
  { id: 'rent', who: '钱伯', s: [0, 2], text: '佃户{name}家今年的租子欠着二十灵石',
    opts: [
      { label: '免了', fx: { l: -2, m: 1 }, dao: 'ren', res: '{name}家送来一篮鸡蛋，在山门口磕了个头。' },
      { label: '记账，明年一起还', fx: {}, dao: 'jing', res: '账本上又添了一笔。{name}家答应明年还。' },
      { label: '派人去催', fx: { l: 2, m: -1 }, dao: 'ying', res: '租子催回来了。山下说青崖派的人脸冷。' },
    ] },
  { id: 'harvest', who: '钱伯', s: [2], text: '灵田收了，今年收成比去年好一成',
    opts: [
      { label: '照价卖了', fx: { l: 3 }, dao: 'jing', res: '卖得一个好价钱，库里宽了些。' },
      { label: '分给弟子们打牙祭', fx: { l: 1, p: 1, d: 1 }, dao: 'ren', res: '饭堂里热闹了三天，有个外门弟子说这是他吃过最好的一顿。' },
      { label: '存进地窖防荒年', fx: { l: 2 }, dao: 'yin', res: '地窖满了半间。钱伯说这下睡得踏实。' },
    ] },
  { id: 'debt_ask', who: '钱伯', text: '山下{name}来借十灵石，说孩子病了',
    opts: [
      { label: '借', fx: { l: -1, m: 1 }, dao: 'ren', res: '钱借出去了。{name}说秋后一定还。' },
      { label: '借，要按手印', fx: { l: -1 }, dao: 'jing', res: '{name}按了手印，脸涨得通红。' },
      { label: '不借', fx: { m: -1 }, dao: 'yin', res: '{name}在山门口站了好一会儿才走。' },
    ] },
  { id: 'merchant', who: '周货郎', text: '货郎想在山门外摆摊，愿意每月交些摊钱',
    opts: [
      { label: '准，收摊钱', fx: { l: 2 }, dao: 'jing', res: '摊子摆起来了，弟子们下了课都去转一圈。' },
      { label: '准，不收钱', fx: { m: 1, p: 1 }, dao: 'ren', res: '货郎逢人便说青崖派厚道。' },
      { label: '山门清静，不准', fx: { d: 1 }, dao: 'yin', res: '山门外还是只有风声。' },
    ] },
  { id: 'storeroom', who: '钱伯', text: '库房盘账，对不上三灵石',
    opts: [
      { label: '查到底', fx: { l: 0, p: -1, d: -1 }, dao: 'ying', res: '查出是个杂役顺的。人赶走了，门里有点人心惶惶。' },
      { label: '算了，记成损耗', fx: { l: 0 }, dao: 'yin', res: '账平了。钱伯嘀咕了一整天。' },
      { label: '换一把新锁', fx: { l: -1 }, dao: 'jing', res: '新锁装上了，以后再没少过。' },
    ] },
  { id: 'medicine', who: '丹房', text: '回春丹只剩四颗，开炉再炼一炉',
    opts: [
      { label: '炼', fx: { l: -3, p: 1 }, dao: 'ren', res: '炼成六颗。夏天有弟子中暑，正好用上。' },
      { label: '买现成的，便宜些', fx: { l: -2 }, dao: 'jing', res: '买回来的丹药成色差些，凑合能用。' },
      { label: '先不炼', fx: { d: -1 }, dao: 'yin', res: '丹房的药柜空了一格。' },
    ] },
  { id: 'gift_in', who: '青松观', s: [3], text: '青松观送来年礼：两坛灵酒、一匣茶',
    opts: [
      { label: '照样回一份礼', fx: { l: -1, m: 1 }, dao: 'ren', res: '回了一匣丹药。两家又近了一层。' },
      { label: '收下，回封信道谢', fx: {}, dao: 'jing', res: '信写得客客气气，礼一文没花。' },
      { label: '原样退回去', fx: { m: -1, d: 1 }, dao: 'yin', res: '青松观的人愣了愣，把礼又抬下了山。' },
    ] },
  { id: 'coal', who: '钱伯', s: [3], text: '入冬了，弟子房里的炭不够',
    opts: [
      { label: '多买些，烧暖和', fx: { l: -2, p: 1 }, dao: 'ren', res: '弟子房里暖烘烘的，没人冻病。' },
      { label: '按人头配，省着烧', fx: { l: -1 }, dao: 'jing', res: '炭够用，就是夜里冷了点。' },
      { label: '让他们打坐御寒', fx: { d: 1, p: -1 }, dao: 'ying', res: '有人练出了些火候，也有个外门弟子冻得下了山。' },
    ] },
  { id: 'clothes', who: '钱伯', s: [3], text: '弟子的冬衣旧了，补还是做新的',
    opts: [
      { label: '做新的', fx: { l: -2, m: 1 }, dao: 'ren', res: '一色的青衣，下山时人人多看两眼。' },
      { label: '补一补，再穿一年', fx: {}, dao: 'jing', res: '补丁打得整齐，看着也不寒碜。' },
    ] },
  { id: 'sell_herb', who: '药圃', s: [1, 2], text: '后山的灵芝熟了，山下药铺来问价',
    opts: [
      { label: '卖给药铺', fx: { l: 2 }, dao: 'jing', res: '卖了个好价。药铺掌柜说明年还要。' },
      { label: '留着自家炼丹', fx: { x: 1 }, dao: 'yin', res: '灵芝晒干收进了丹房。' },
      { label: '送给山下医馆', fx: { m: 2 }, dao: 'ren', res: '医馆门口挂了块匾，写着“青崖仁心”。' },
    ] },

  // ---- 修缮 ----
  { id: 'floor', who: '演武场', text: '演武场的石板裂了三块',
    opts: [
      { label: '换新的', fx: { l: -2 }, dao: 'ren', res: '新石板铺上了，弟子们练剑踩着踏实。' },
      { label: '先凑合用', fx: {}, dao: 'jing', res: '裂缝边插了根竹竿，提醒人绕着走。' },
      { label: '让犯错的弟子去修', fx: { l: -1, d: 1 }, dao: 'ying', res: '几个罚抄门规的弟子去搬石头，修得歪歪扭扭。' },
    ] },
  { id: 'roof', who: '藏经阁', s: [0, 1], text: '雨季要到了，藏经阁的屋顶漏雨',
    opts: [
      { label: '请匠人来修', fx: { l: -3 }, dao: 'ren', res: '屋顶修好了，一本书也没淋湿。' },
      { label: '弟子们自己补', fx: { l: -1 }, dao: 'jing', res: '补得不算好看，但不漏了。' },
      { label: '把书搬到偏殿', fx: { d: -1 }, dao: 'yin', res: '书搬走了，藏经阁空了一夏天。' },
    ] },
  { id: 'gate', who: '山门', text: '山门前的石阶被雨冲坏了几级',
    opts: [
      { label: '修，顺便拓宽', fx: { l: -3, m: 1 }, dao: 'ying', res: '石阶又宽又齐，香客都说气派。' },
      { label: '只修坏的那几级', fx: { l: -1 }, dao: 'jing', res: '新旧石阶颜色不一样，看得出补过。' },
    ] },
  { id: 'well', who: '伙房', s: [1], text: '天旱，伙房那口井快见底了',
    opts: [
      { label: '派人往深里挖', fx: { l: -2 }, dao: 'ying', res: '挖下去三丈，出了甜水。' },
      { label: '去山下挑水', fx: { p: -1 }, dao: 'jing', res: '挑了一夏天的水，有个弟子挑烦了走了。' },
      { label: '求个雨试试', fx: { d: -1 }, dao: 'yin', res: '没求下来。后来自己下了。' },
    ] },
  { id: 'fire_watch', who: '巡山', s: [2, 3], text: '秋燥，后山要不要派人守夜防火',
    opts: [
      { label: '派人轮流守', fx: { p: 0, d: 1 }, dao: 'ren', res: '守了一个秋天，相安无事。' },
      { label: '不必，往年都没事', fx: {}, dao: 'jing', res: '今年也没事。' },
    ] },

  // ---- 弟子 ----
  { id: 'recruit', who: '外门', s: [0], pin: true, text: '今春有九个孩子来拜师',
    opts: [
      { label: '全收', fx: { p: 4, l: -2 }, dao: 'ren', res: '九个都留下了，饭堂添了一张桌子。' },
      { label: '收五个根骨好的', fx: { p: 2 }, dao: 'jing', res: '挑了五个。没选上的那几个，有一个哭着不肯走。' },
      { label: '只收两个，宁缺毋滥', fx: { p: 1, d: 1 }, dao: 'yin', res: '两个都是好苗子。' },
    ] },
  { id: 'recruit2', who: '外门', s: [2], need: { m: ['>', 50] }, text: '有个大户人家送儿子来，带了厚礼',
    opts: [
      { label: '礼收下，人也收', fx: { l: 4, p: 1, d: -1 }, dao: 'jing', res: '少爷住进了单间，几个老弟子看他不顺眼。' },
      { label: '人收下，礼退回', fx: { p: 1, m: 1 }, dao: 'ren', res: '那家老爷连说了三声“难得”。' },
      { label: '根骨不行，不收', fx: { m: -1 }, dao: 'ying', res: '那家人走的时候脸色很难看。' },
    ] },
  { id: 'leave', who: '外门', text: '有个外门弟子说家里老娘病了，想下山',
    opts: [
      { label: '准，还给些盘缠', fx: { l: -1, p: -1, m: 1 }, dao: 'ren', res: '他走的时候给每个师兄磕了头。' },
      { label: '准，盘缠自理', fx: { p: -1 }, dao: 'jing', res: '他背着个小包袱走了。' },
      { label: '修行要紧，不准', fx: { d: -1 }, dao: 'ying', res: '他留下了，练功时总走神。' },
    ] },
  { id: 'fight', who: '戒律堂', text: '两个弟子为抢练功房打了一架',
    opts: [
      { label: '各罚抄门规十遍', fx: { d: 1 }, dao: 'ying', res: '两人抄完门规，见了面还是不说话。' },
      { label: '把他俩关一间屋里', fx: { p: 0 }, dao: 'jing', res: '关了三天，出来时勾肩搭背。' },
      { label: '多开一间练功房', fx: { l: -2, p: 1 }, dao: 'ren', res: '再没人为这个打架了。' },
    ] },
  { id: 'late', who: '戒律堂', text: '早课迟到的越来越多',
    opts: [
      { label: '迟到的扫三天茅房', fx: { d: 1, p: -1 }, dao: 'ying', res: '没人再迟到。有个弟子嫌丢人，走了。' },
      { label: '早课挪晚半个时辰', fx: { p: 1 }, dao: 'ren', res: '人都到齐了，就是晨钟敲得有点尴尬。' },
      { label: '随他们', fx: { d: -1 }, dao: 'yin', res: '早课上的人一天比一天少。' },
    ] },
  { id: 'dis_ask', who: '内门', dis: true, text: '{dis}想上藏经阁二层，看里头的功法',
    opts: [
      { label: '准', fx: {}, aff: 1, tx: 4, dao: 'ren', res: '{dis}在二层待了一整个月，出来时眼睛都亮了。' },
      { label: '修为不到，再等两年', fx: { d: 1 }, aff: -1, dao: 'ying', res: '{dis}没说什么，回去接着练了。' },
    ] },
  { id: 'dis_down', who: '内门', dis: true, text: '{dis}请下山历练三个月',
    opts: [
      { label: '准', fx: { m: 1 }, tx: 5, dao: 'ying', res: '三个月后{dis}回山，修为长了一截，还带回一身伤。' },
      { label: '带上两个师弟一起去', fx: { l: -1, m: 1 }, tx: 3, aff: 1, dao: 'ren', res: '三人平平安安回来了，路上还替人赶走了一窝山匪。' },
      { label: '山下乱，不准', fx: {}, aff: -1, dao: 'yin', res: '{dis}在后山练剑，劈断了一棵树。' },
    ] },
  { id: 'dis_pill', who: '内门', dis: true, need: { l: ['>', 5] }, text: '{dis}卡在瓶颈上，想讨一颗凝气丹',
    opts: [
      { label: '给', fx: { l: -2 }, tx: 8, aff: 1, dao: 'ren', res: '{dis}吃了丹，闭关七天，出来时破了瓶颈。' },
      { label: '靠自己磨', fx: {}, tx: 2, dao: 'ying', res: '{dis}磨了一季，没磨过去。' },
      { label: '拿杂役的活来换', fx: { l: -2 }, tx: 8, dao: 'jing', res: '{dis}扫了一季的院子，换来了那颗丹。' },
    ] },
  { id: 'dis_teach', who: '内门', dis: true, text: '{dis}问能不能替你给外门弟子讲一堂课',
    opts: [
      { label: '让{dis}讲', fx: { p: 1 }, tx: 2, aff: 1, dao: 'ren', res: '{dis}讲得磕磕巴巴，外门弟子却听得很认真。' },
      { label: '你亲自讲', fx: { d: 1 }, dao: 'ying', res: '你讲了一下午，{dis}在最后一排记了满满三页。' },
    ] },
  { id: 'dis_quarrel', who: '戒律堂', dis: true, text: '{dis}和一个师兄起了口角，说那师兄偷练了禁术',
    opts: [
      { label: '查', fx: { d: 1, p: -1 }, aff: 1, dao: 'ying', res: '真查出来了。那个师兄被逐下山，{dis}一连几天都睡不好。' },
      { label: '各打五十大板', fx: {}, aff: -1, dao: 'jing', res: '两边都不服气，事情不了了之。' },
      { label: '没凭没据，别乱说', fx: {}, aff: -1, dao: 'yin', res: '{dis}再也没提过这件事。' },
    ] },
  { id: 'dis_sick', who: '内门', dis: true, text: '{dis}染了风寒，咳了半个月',
    opts: [
      { label: '你亲自去看', fx: { d: 1 }, aff: 1, dao: 'ren', res: '你坐在床边陪了一会儿。{dis}好了以后，练功格外卖力。' },
      { label: '让丹房送药', fx: { l: -1 }, dao: 'jing', res: '药送到了，{dis}吃了三天就好了。' },
    ] },
  { id: 'cook', who: '伙房', text: '伙房的老厨子说年纪大了，想回乡',
    opts: [
      { label: '给一笔养老钱', fx: { l: -2, m: 1 }, dao: 'ren', res: '老厨子走的那天，做了最后一锅红烧肉。' },
      { label: '再请一个便宜的', fx: { p: -1 }, dao: 'jing', res: '新厨子做的饭，弟子们吃得直皱眉。' },
      { label: '让他带个徒弟再走', fx: {}, dao: 'yin', res: '老厨子又多待了一年，教出个手艺不错的小伙子。' },
    ] },

  // ---- 外头的人 ----
  { id: 'beggar', who: '山门', text: '山门口来了个讨饭的老道，说讨一碗斋饭',
    opts: [
      { label: '请进来吃顿饱的', fx: { l: -1, m: 1 }, dao: 'ren', res: '老道吃了三碗，抹抹嘴走了，留下一句“好人有好报”。' },
      { label: '给碗饭，别让进门', fx: {}, dao: 'jing', res: '老道在山门口蹲着吃完，把碗放在石阶上。' },
      { label: '赶走', fx: { m: -1 }, dao: 'ying', res: '老道笑了笑，转身下山了。' },
    ] },
  { id: 'villager_beast', who: '山下', s: [1, 2], text: '{name}说村里闹野猪，糟蹋了半亩地',
    opts: [
      { label: '派两个弟子去打', fx: { m: 2 }, dao: 'ying', res: '野猪打死了，村里摆了一桌请弟子吃饭。' },
      { label: '收些谢礼再去', fx: { l: 1, m: 1 }, dao: 'jing', res: '野猪赶跑了，村里凑了几灵石当谢礼。' },
      { label: '修行之人不管这些', fx: { m: -2 }, dao: 'yin', res: '村里人自己挖了陷阱，伤了两个人才逮住。' },
    ] },
  { id: 'scholar', who: '陈秀才', text: '山下的秀才想借藏经阁的书抄几本',
    opts: [
      { label: '借', fx: { m: 1 }, dao: 'ren', res: '秀才抄了一个月，临走送来一幅字。' },
      { label: '收些笔墨钱', fx: { l: 1 }, dao: 'jing', res: '秀才掏空了钱袋，抄得格外仔细。' },
      { label: '门派典籍，不外借', fx: { d: 1 }, dao: 'yin', res: '秀才叹了口气，下山去了。' },
    ] },
  { id: 'wedding', who: '山下', s: [0, 2], text: '{name}家办喜事，请青崖派去个人坐坐',
    opts: [
      { label: '你亲自去', fx: { m: 2, d: -1 }, dao: 'ren', res: '你喝了三杯，新郎官激动得说不出话。' },
      { label: '派执事送份礼', fx: { l: -1, m: 1 }, dao: 'jing', res: '礼到了，人没到，{name}家也觉得有面子。' },
      { label: '推了', fx: {}, dao: 'yin', res: '那家人也没再请过。' },
    ] },
  { id: 'rival_visit', who: '知客', text: '路过的散修想在山上借住几晚',
    opts: [
      { label: '住吧', fx: { m: 1 }, dao: 'ren', res: '散修住了五晚，临走指点了弟子几招。' },
      { label: '收些房钱', fx: { l: 1 }, dao: 'jing', res: '散修付了钱，住得心安理得。' },
      { label: '来路不明，不留', fx: { d: 1 }, dao: 'ying', res: '散修骂了一句，下山去了。' },
    ] },
  { id: 'magistrate', who: '县衙', s: [2], text: '县衙来问今年的山林税',
    opts: [
      { label: '照数交', fx: { l: -2 }, dao: 'yin', res: '税交了，县衙的人客客气气走了。' },
      { label: '送点礼，少交些', fx: { l: -1 }, dao: 'jing', res: '税少了一半，礼也花了一半。' },
      { label: '修仙门派不交俗税', fx: { m: -1, d: 1 }, dao: 'ying', res: '县衙的人没再来，可县里贴了张告示，说青崖派目无王法。' },
    ] },
  { id: 'peddler_book', who: '周货郎', text: '货郎说收了本破功法，问青崖要不要',
    opts: [
      { label: '买下看看', fx: { l: -1, x: 1 }, dao: 'jing', res: '是本残卷，倒有两页说的是真东西。' },
      { label: '不要', fx: {}, dao: 'yin', res: '货郎说那就卖给天衍宗去。' },
    ] },
  { id: 'disaster_aid', who: '山下', s: [1], text: '山下发大水，冲了几户人家',
    opts: [
      { label: '开库房放粮', fx: { l: -3, m: 3 }, dao: 'ren', res: '弟子们背着米下山，一连忙了十天。' },
      { label: '借粮，秋后还', fx: { l: -1, m: 1 }, dao: 'jing', res: '粮借出去了，秋后还回来七成。' },
      { label: '派弟子去帮着修堤', fx: { p: -1, m: 2 }, dao: 'ying', res: '堤修好了，有个弟子被冲走，没找着。' },
    ] },
  { id: 'temple_fair', who: '山下', s: [0], text: '山下办庙会，问青崖派要不要摆个丹药摊',
    opts: [
      { label: '摆，赚些香火钱', fx: { l: 2, d: -1 }, dao: 'jing', res: '摊子生意不错，你在山上都听见吆喝声。' },
      { label: '摆，丹药白送', fx: { l: -1, m: 2 }, dao: 'ren', res: '摊子前排了长队。' },
      { label: '不去凑热闹', fx: { d: 1 }, dao: 'yin', res: '庙会散了，山上还是那么安静。' },
    ] },

  // ---- 门里的规矩 ----
  { id: 'rule_food', who: '戒律堂', text: '有人提议门里戒荤',
    opts: [
      { label: '戒', fx: { d: 2, p: -1 }, dao: 'yin', res: '饭堂清汤寡水，几个年轻弟子偷偷下山吃肉。' },
      { label: '不戒', fx: {}, dao: 'ren', res: '红烧肉照吃。' },
      { label: '初一十五戒', fx: { d: 1 }, dao: 'jing', res: '两头都没得罪。' },
    ] },
  { id: 'lamp', who: '钱伯', text: '夜里练功的弟子多，灯油耗得快',
    opts: [
      { label: '灯油管够', fx: { l: -2, x: 0 }, dao: 'ren', res: '练功房里通宵亮着。' },
      { label: '过了亥时熄灯', fx: {}, dao: 'jing', res: '亥时一到，满山漆黑。' },
      { label: '让他们自己凑钱', fx: { p: -1 }, dao: 'ying', res: '有钱的弟子点灯，没钱的去月光底下练。' },
    ] },
  { id: 'bell', who: '钟楼', text: '晨钟的钟绳断了',
    opts: [
      { label: '换根新的', fx: { l: -1 }, dao: 'ren', res: '钟声照常响。' },
      { label: '接上凑合用', fx: {}, dao: 'jing', res: '接头处毛毛糙糙，敲钟的弟子手上磨了泡。' },
    ] },
  { id: 'records', who: '藏经阁', text: '门派的谱牒好些年没续了',
    opts: [
      { label: '请人重抄一遍', fx: { l: -1, d: 1 }, dao: 'ren', res: '谱牒抄好了，前几代掌门的名字都描了金。' },
      { label: '你自己抽空续', fx: { d: 2, x: -1 }, dao: 'yin', res: '你写了几个晚上，写到第一代掌门时停了好久。' },
      { label: '不急', fx: {}, dao: 'jing', res: '谱牒还在箱底压着。' },
    ] },
  { id: 'tournament', who: '演武场', s: [2], text: '门里小比，头名要不要给奖',
    opts: [
      { label: '给一颗凝气丹', fx: { l: -2, x: 0, p: 1 }, dao: 'ying', res: '小比打得热火朝天，头名是个外门弟子。' },
      { label: '给一面锦旗就够', fx: { l: 0 }, dao: 'jing', res: '锦旗挂在头名的床头，他天天擦。' },
      { label: '不比了，伤和气', fx: { d: 1, p: -1 }, dao: 'yin', res: '没人受伤，也没人再提小比。' },
    ] },
  { id: 'meditate', who: '你自己', text: '这季事多，你夜里还要不要打坐',
    opts: [
      { label: '照打', fx: { x: 1, d: -1 }, dao: 'ying', res: '修为涨了一点，白天直打哈欠。' },
      { label: '睡个好觉', fx: { d: 1 }, dao: 'yin', res: '睡足了，批帖子都快了些。' },
    ] },
];
