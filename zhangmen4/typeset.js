// 排版照原版的（../zhangmen/typeset.js），只补一处：句子当中夹的半句引文不拆成单独一行。
// 例：祖师遗训说“青崖不收富家子”，管外门的长老说……原来会从引号后头断开，下一行以逗号开头。
import { typeset as base } from '../zhangmen/typeset.js';
const L = '\uE000', R = '\uE001';
// 引号里不是整句（末尾没有句读），引号后面话还没完：先换成替身，排完再换回来
const keep = (t) => String(t ?? '').replace(/“([^“”\n]*[^“”\n。！？!?…，、—～~：:；;])”(?=[，、；：,;:的\u4e00-\u9fa5])/g, `${L}$1${R}`);
export const typeset = (text, kind, opts) => base(kind === 'letter' || kind === 'book' ? text : keep(text), kind, opts).replaceAll(L, '“').replaceAll(R, '”');
