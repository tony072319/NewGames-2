// 对头帖：要跟哪家争座，那家先找上门（rs: 'pre'）；赢了、输了以后还有下文（'won'、'lost'）。
// rv 是哪一家（sects.js 的键），不写就是哪家都行，正文里的 {rival} 换成那家的名字。
// do 是批完另外的动静：foe 对面三个人战力各加减，buff 自己上场的人各加减，guest 客卿白来。出场的规矩在 engine.js 的 rivalCard。
import { RV1 } from './rv1.js';
import { RV2 } from './rv2.js';
import { RV3 } from './rv3.js';
import { SEASONAL } from '../zhangmen/art.js';
export const RIVALS = [...RV1, ...RV2, ...RV3].map((c) => (SEASONAL[c.pic] ? { ...c, sea: SEASONAL[c.pic] } : c));
