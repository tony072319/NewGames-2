// 宝贝：每代接位时从枕头底下挑一样，论剑会赢了再挑一样，坊市、秘境里也有。一直传下去。
// 效果全写在字段里，engine.js / seat.js 按字段算（baoSum 加起来，baoMul 乘起来）。
// desc 是钱伯嘴里说的（数目写汉字），sh 是小窗里写的（短，数目用阿拉伯数字，check.mjs 对着字段查）。
// pic 用原版的器物图 art/<目录>/<号>.webp；once 是当场用掉的，now 是当场的效果。
import { WORKS } from './works.js';
export const BAO = {
  // ---- 过日子 ----
  cheng: { name: '小药秤', pic: 'tokens/6', desc: '每季多进二十灵石', sh: '每季+20灵石', l: 2 },
  daozhong: { name: '一包灵稻种', pic: 'tokens/2', desc: '灵田每层每季多收十五灵石', sh: '灵田每层每季+15灵石', field: 1.5 },
  yaoshi: { name: '外门铜钥', pic: 'relic/chang', desc: '来拜师的人多一倍', sh: '来拜师的人多一倍', recMul: 2 },
  jiu: { name: '葡萄叶封的酒', pic: 'tokens/3', desc: '年底下山的弟子少一半', sh: '年底下山的弟子少一半', turnMul: 0.5 },
  wadang: { name: '旧瓦当', pic: 'tokens/7', desc: '修屋子便宜三成', sh: '修屋子便宜30%', bldMul: 0.7 },
  zhong: { name: '小铜钟', pic: 'tokens/5', desc: '涨名声时多涨四成，名声不会自己淡', sh: '名声不会自己淡，涨的时候+40%', mUp: 1.4, noFade: true },
  chazhan: { name: '缺口茶盏', pic: 'tokens/1', desc: '跟外头打交道的批语，把握多一成半', sh: '跟外头打交道的批语，把握+15%', odds: { talk: 0.15 } },
  ciping: { name: '白瓷瓶', pic: 'tokens/4', desc: '掉道心时少掉一半', sh: '掉道心时少掉一半', dDown: 0.5 },
  xingpai: { name: '星纹玉牌', pic: 'tokens/13', desc: '按席次分的份例多一半', sh: '按席次分的份例+50%', shareMul: 1.5 },
  tongjing: { name: '篆纹铜镜', pic: 'arms/4', desc: '神识每年多回两次', sh: '神识每年多2次', sense: 2 },
  shuangpai: { name: '避祸双牌', pic: 'tokens/8', desc: '坏年景碰不到青崖，门里不出岔子', sh: '不怕坏年景，门里不出岔子', safe: true },
  yaopai: { name: '管事腰牌', pic: 'tokens/12', desc: '闭门谢客，名声不掉，修为多涨一半', sh: '闭门谢客不掉名声，修为多涨50%', shutOk: true, shutMul: 1.5 },
  luopan: { name: '探脉罗盘', pic: 'arms/5', desc: '开年议事多一样可挑', sh: '开年议事多一样可挑', offer: 1 },
  menguiben: { name: '《门规》旧本', pic: 'books/9', desc: '换掌门时，一个弟子也不走', sh: '换掌门时，弟子一个不走', keep: true },
  // ---- 修行 ----
  tuna: { name: '《青崖吐纳》', pic: 'books/2', desc: '你的修为涨得快三成', sh: '你的修为涨得快30%', xMul: 1.3 },
  zishen: { name: '一匣紫参', pic: 'meds/8', desc: '弟子的修为涨得快四成', sh: '弟子修为涨得快40%', disMul: 1.4 },
  shouji: { name: '前人手札', pic: 'books/6', desc: '带弟子修行，长进多一倍', sh: '带弟子修行，长进多一倍', teachMul: 2 },
  huxin: { name: '护心丹', pic: 'meds/2', desc: '渡劫每一关，把握多一成', sh: '渡劫每关把握+10%', trial: 0.1 },
  huichun: { name: '回春丹', pic: 'meds/5', desc: '渡劫伤了根基，不折寿', sh: '渡劫伤了根基，不折寿', noHurt: true },
  danfang: { name: '破境丹方', pic: 'books/3', desc: '炼破境丹便宜一半', sh: '炼破境丹便宜一半', pillMul: 0.5 },
  xuming: { name: '续命丹', pic: 'meds/4', desc: '当场服下，多活八年', sh: '当场服下，多活8年', now: { life: 8 }, once: true },
  yangqi: { name: '一碗养气丹', pic: 'meds/6', desc: '当场服下，修为涨四成', sh: '当场服下，修为+40', now: { x: 40 }, once: true },
  zhuji: { name: '筑基丹', pic: 'meds/3', desc: '修为最高的炼气弟子服下，当场筑基', sh: '修为最高的炼气弟子，当场筑基', now: { rise: 1 }, once: true },
  lingzhi: { name: '紫灵芝', pic: 'meds/9', desc: '内门弟子一人一份，修为各涨两成半', sh: '内门弟子，修为各+25', now: { all: 25 }, once: true },
  pojing: { name: '破境丹', pic: 'meds/1', desc: '收着，渡劫天雷那关服', sh: '收着，渡劫天雷那关服', now: { pill: 1 }, once: true },
  // ---- 论剑会 ----
  jianpu: { name: '《回风剑谱》', pic: 'books/1', desc: '比剑那一场，战力多十八', sh: '比剑战力+18', pow: { jian: 18 } },
  zhentu: { name: '瓦背阵图', pic: 'books/7', desc: '破阵那一场，战力多十八', sh: '破阵战力+18', pow: { zhen: 18 } },
  dance: { name: '老丹册', pic: 'books/4', desc: '斗丹那一场，战力多十八', sh: '斗丹战力+18', pow: { dan: 18 } },
  canjuan: { name: '焦边残卷', pic: 'books/5', desc: '斗法那一场，战力多十八', sh: '斗法战力+18', pow: { fa: 18 } },
  niangan: { name: '断碾杆', pic: 'relic/teng', desc: '比拳那一场，战力多十八', sh: '比拳战力+18', pow: { quan: 18 } },
  jiaojian: { name: '蛟纹剑', pic: 'arms/7', desc: '你自己上场，战力多十五', sh: '你上场，战力+15', pow: { me: 15 } },
  jiansui: { name: '半截剑穗', pic: 'arms/8', desc: '弟子上场，战力多八', sh: '弟子上场，战力+8', pow: { dis: 8 } },
  duanjian: { name: '锦盒断剑', pic: 'arms/6', desc: '论剑会上，对面三个人战力各少七', sh: '论剑会，对面三人战力−7', rival: 7 },
  tongqian: { name: '末席铜钱', pic: 'relic/ji', desc: '论剑会上，先输的那一场重比一回', sh: '论剑会，先输的那场重比一回', redo: true },
  baihepai: { name: '白鹤玉佩', pic: 'tokens/11', desc: '论剑会赢了，彩头和名声翻倍', sh: '论剑会赢了，彩头和名声翻倍', spoil: 2 },
  // ---- 胆子 ----
  shuangdao: { name: '红缠双刀', pic: 'arms/3', desc: '打斗的批语，把握多两成', sh: '打斗的批语，把握+20%', odds: { fight: 0.2 } },
  wuqiao: { name: '无鞘刀', pic: 'arms/9', desc: '写着“险”的批语，把握多一成半', sh: '写着“险”的批语，把握+15%', risk: 0.15 },
  yujian: { name: '秘境玉简', pic: 'books/8', desc: '去秘境，把握多三成', sh: '去秘境，把握+30%', mijing: 0.3 },
};
export const BAO_KEYS = Object.keys(BAO);
const own = (s) => [...(s?.bao || []).map((id) => BAO[id]), ...(s?.works || []).map((id) => WORKS[id])].filter(Boolean);
export const hasBao = (s, id) => (s?.bao || []).includes(id);
export const baoSum = (s, k, sub = null) => own(s).reduce((a, b) => a + ((sub ? b[k]?.[sub] : b[k]) || 0), 0);
export const baoMul = (s, k) => own(s).reduce((a, b) => a * (b[k] ?? 1), 1);
export const baoAny = (s, k) => own(s).some((b) => b[k]);
const WAR = (id) => { const b = BAO[id]; return !!(b.pow || b.rival || b.redo || b.spoil); };
// 摸三样：手里有的不再出；一回三样里，论剑会用的最多两样，当场用掉的最多一样
export function rollBao(s, rng, n = 3, start = false, calm = false) { // calm：破境得的，不出论剑会用的
  const now = new Set([...(s.bao || []), s.pawned].filter(Boolean)); // 押在当铺里的那件也不出
  const pool = BAO_KEYS.filter((id) => !now.has(id) && !(start && BAO[id].once) && !(calm && WAR(id)));
  const out = [];
  while (out.length < n && pool.length) {
    const id = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (WAR(id) && out.filter(WAR).length >= 2) continue;
    if (BAO[id].pow && out.some((x) => BAO[x].pow)) continue; // 加战力的只出一样：两样都是战力，等于没得挑（盲玩：断碾杆、蛟纹剑差不多）
    if (BAO[id].once && out.some((x) => BAO[x].once)) continue;
    out.push(id);
  }
  return out;
}
