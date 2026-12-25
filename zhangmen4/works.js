// 大工程：每脉每样只建一回，建成了一直有用，换代也不丢。库里有余钱以后的去处。
// 效果字段和宝贝同一套（bao.js 的 baoSum / baoMul / baoAny 一起算）。cost 是份（一份十灵石），每建成一样，下一样贵三成。
export const WORKS = {
  yanwu: { name: '演武场', cost: 70, pic: 'hall-08', desc: '论剑会上，弟子战力各多七', sh: '论剑会，弟子战力各+7', pow: { dis: 7 }, after: '青石铺了半亩，木人桩立了八根。头一天早课，有个弟子叫弹回来的木胳膊打青了脸，第二天他是头一个到的。' },
  juling: { name: '聚灵阵', cost: 90, pic: 'dream-45', desc: '你的修为涨得快二成半', sh: '你的修为涨得快25%', xMul: 1.25, after: '七十二块青石埋进后山。最后一块放下去的时候，草叶尖上亮起一点一点的光，像落了一地萤火虫，天亮了也没有散。' },
  yixue: { name: '山门义学', cost: 65, pic: 'hall-09', desc: '来拜师的多五成，弟子修为涨得快二成半', sh: '来拜师的+50%，弟子修为快25%', recMul: 1.5, disMul: 1.25, after: '教室盖在山门外头，不收钱，管一顿饭。头一天来了十一个孩子，第十天坐不下了，后头的站着听。' },
  dazhong: { name: '镇山大钟', cost: 60, pic: 'hall-07', desc: '名声不会自己淡，涨名声时多涨三成', sh: '名声不会自己淡，涨的时候+30%', noFade: true, mUp: 1.3, after: '钟重三千斤，四十个人抬了两天。挂上去敲的头一下，山下镇子里的狗全都不叫了。' },
  yaoyuan: { name: '后山药园', cost: 75, pic: 'hall/5', desc: '每季多进二十灵石，破境丹便宜三成', sh: '每季+20灵石，破境丹便宜30%', l: 2, pillMul: 0.7, after: '园子分了九畦，头一畦种当归。管园子的弟子在每一畦前头插了木牌，字写得比药苗还大。' },
  feige: { name: '飞鸽楼', cost: 55, pic: 'hall-12', desc: '神识每年多回一次，开年议事多一样可挑', sh: '神识每年多1次，议事多一样可挑', sense: 1, offer: 1, after: '楼里养了四十只鸽子。州城早上贴的告示，下午就到了你案上，边角还沾着一根绒毛。' },
  suoyun: { name: '锁云台', cost: 85, pic: 'dream-44', desc: '渡劫每一关，把握多一成', sh: '渡劫每关把握+10%', trial: 0.1, after: '台子凿在对面的孤峰上，过去要踩一条铁索。云从脚底下过，风声像有人在底下说话。你走了一个来回，手心里全是汗。' },
  xiyuan: { name: '待客西院', cost: 45, pic: 'wild-16', desc: '论剑会请客卿，价钱减半', sh: '论剑会请客卿，价钱减半', guestMul: 0.5, after: '西院有张藤榻，一棵老桂树。头一个住进来的是个过路的道士，住了四天，走的时候把院子扫了。' },
};
export const WORK_KEYS = Object.keys(WORKS);
export const WORK_UP = 1.3; // 每建成一样，下一样贵三成
export const WORK_FIRST = 0.65; // 头一样便宜：头一代攒得出来（原来一百局里只有十二局盖得起，“看得见够不着”）
export const WORK_REST = 0.85; // 往后几样的底价打个折，免得第二样一下贵一倍
export const workMul = (n) => (n ? WORK_REST * WORK_UP ** n : WORK_FIRST);
export const WORK_NEAR = 0.6; // 库里够价钱的这一成，才拿出来议
