// 排版照原版的（../zhangmen/typeset.js），只补两处，都是管引号的：
// 一、句子当中夹的半句引文不拆成单独一行。
//     例：祖师遗训说“青崖不收富家子”，管外门的长老说……原来会从引号后头断开，下一行以逗号开头。
// 二、一段话里有好几句的，不从当中断开。
//     例：他搓着手，“想请掌门赏个名。山下的娃都叫狗剩铁蛋。”照“某某说：”那样整段排。
import { typeset as base } from '../zhangmen/typeset.js';
const L = '\uE000', R = '\uE001', C = '\uE002';
// 引号里不是整句（末尾没有句读），引号后面话还没完：先换成替身，排完再换回来
const keep = (t) => t.replace(/“([^“”\n]*[^“”\n。！？!?…，、—～~：:；;])”(?=[，、；：,;:的\u4e00-\u9fa5])/g, `${L}$1${R}`);
// 逗号后头起的话，里头不止一句：逗号先当冒号排，排完再换回逗号
const talk = (t) => t.replace(/，“(?=[^“”\n]*[。！？!?…][^“”\n。！？!?…][^“”\n]*[。！？!?…]”)/g, `${C}：“`);
export const typeset = (text, kind, opts) => {
  const t = String(text ?? '');
  return base(kind === 'letter' || kind === 'book' ? t : talk(keep(t)), kind, opts).replaceAll(L, '“').replaceAll(R, '”').replaceAll(`${C}：`, '，');
};
