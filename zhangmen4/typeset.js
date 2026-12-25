// 排版照原版的（../zhangmen/typeset.js），只补三处，前两处管引号，第三处管人名加粗：
// 一、句子当中夹的半句引文不拆成单独一行。
//     例：祖师遗训说“青崖不收富家子”，管外门的长老说……原来会从引号后头断开，下一行以逗号开头。
// 二、一段话里有好几句的，不从当中断开。
//     例：他搓着手，“想请掌门赏个名。山下的娃都叫狗剩铁蛋。”照“某某说：”那样整段排。
// 三、原版的人名、门派名单是扫字扫出来的，有些词会认错：“那块石头”的石头当成了人，“青崖南宗”只粗后三个字。
//     在词当中垫替身，原版就认不出来，排完再拿掉；本来是个长名字的，排完整个加粗。
//     opts.names：这一张帖子来人的名字（对头帖的人原版名单里没有），一样上色。
// 四、名字分三种颜色，回回都上色（2026-12-24 作者：“变粗加黑，跟正文还是颜色比较相近，看不太清楚”）：
//     人 np、门派地方 ns、宝物书册 ni。颜色在 fast.css。
import { typeset as base } from '../zhangmen/typeset.js';
const L = '\uE000', R = '\uE001', C = '\uE002';
// 引号里不是整句（末尾没有句读），引号后面话还没完：先换成替身，排完再换回来
const keep = (t) => t.replace(/“([^“”\n]*[^“”\n。！？!?…，、—～~：:；;])”(?=[，、；：,;:的\u4e00-\u9fa5])/g, `${L}$1${R}`);
// 逗号后头起的话，里头不止一句：逗号先当冒号排，排完再换回逗号
const talk = (t) => t.replace(/，“(?=[^“”\n]*[。！？!?…][^“”\n。！？!?…][^“”\n]*[。！？!?…]”)/g, `${C}：“`);
const PAD = '\uE003', pad = (w) => w.split('').join(PAD);
const WRONG = /崖(?:南宗|立派|正宗|镇[住得不])|走[正侧]门|重抄门|借仙门|县衙派|点衙门|份摊派|已经派|白脑门|十九派|(?:写得|格外|不)周正|游方郎中|过路樵夫|河边猎户/g;
const WHOLE = ['南屏剑派', '胡老七', '邹小六', '刘二牛', '刘二顺', '李二狗', '陈石头',
  // 原版名单里没有、帖子里常露面的（2026-12-24 界面审查：同一页里别人都上了色，就他们没有）
  '璇玑阁', '常顺', '滕七', '傅承祖', '滕阿桨', '佟老大', '冯九', '盛老太爷', '钱守义', '赵满囤', '马彪', '黎晚', '阎德禄', '韩烈', '闻老夫子', '庄七娘', '姚善', '靳师傅', '清和道长', '静如师太'];
const hide = (t, names) => {
  let x = t;
  for (const w of names) x = x.replaceAll(w, pad(w));
  return x.replace(WRONG, pad).replaceAll('钱伯派', `钱伯${PAD}派`).replace(/(弟子|最小的|小)?石头(坐在磨盘)?/g, (m, a, b) => (a || b ? m : pad(m)));
};
// 这个名字是人、是门派地方，还是东西
export const nmKind = (w) => (/^《|丹$|^镇山剑$/.test(w) ? 'ni' : /[宗派观盟谷寺庵帮门庄镇村屯寨岭阁河]$|^山下三村$/.test(w) && !/掌门$|若谷$/.test(w) ? 'ns' : 'np');
export const nm = (w) => `<b class="nm ${nmKind(w)}">${w}</b>`;
const show = (html, names) => {
  let x = html;
  for (const w of names) x = x.replaceAll(pad(w), nm(w));
  return x.replaceAll(PAD, '').replace(/<b class="nm">([^<]*)<\/b>/g, (_, w) => nm(w));
};
const EVERY = { has: () => false, add() {} }; // 原版只给头一回出现的加粗；这里回回都认
export const typeset = (text, kind, opts = {}) => {
  const names = opts.names ? [...WHOLE, ...opts.names] : WHOLE;
  const t = hide(String(text ?? ''), names);
  return show(base(kind === 'letter' || kind === 'book' ? t : talk(keep(t)), kind, { ...opts, seen: EVERY }), names).replaceAll(L, '“').replaceAll(R, '”').replaceAll(`${C}：`, '，');
};
