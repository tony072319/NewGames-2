// The only fixed UI wording the engine itself produces.
export const LABELS = { risk: '【险】', lore: '〔前世〕', chance: '把握：', continue: '继续' };
export const ATTR_NAMES = { gengu: '根骨', wuxing: '悟性', xinxing: '心性', qiyun: '气运', jiashi: '家世' };
export const TENTHS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
export const CHANGE_LABELS = { realm: '踏入', cultivation: '修为', stones: '灵石', money: '银钱', lifespan: '寿元', rel: '好感', gain: '获得', loss: '失去', talent: '获得天赋', lore: '记下一条前世见闻' };
// What each attribute is for, shown when the player hands out points and in the bag.
export const ATTR_HELP = {
  gengu: { short: '身子骨，力气和耐力。', checks: '打架斗狠、翻山越岭、扛重物、硬闯关口、挨了打撑不撑得住；凡人引气入体（冲炼气）全看它。' },
  wuxing: { short: '悟性，脑子转得快不快。', checks: '读书学法、看穿骗局、认药辨物、追查线索、算计人心；修行时顿悟与否也看它。' },
  xinxing: { short: '心性，定力和胆气。', checks: '忍住不出手、当面对峙、拒绝诱惑、熬过饥寒、守住秘密；筑基、结丹两道大关全看它。' },
  qiyun: { short: '气运，老天给不给脸。', checks: '赌一把、碰运气、找东西、逃命时往哪个方向跑；气运高，开局更可能生在好人家。' },
  jiashi: { short: '家世，家底和人面。', checks: '开局的出身和钱；同人讲价、托人说情、让旁人买你的账。' },
};
export const CHECK_RULE = '做事成败像掷一颗百面骰：掷出 1–100，不超过"成功线"就成。成功线 = 基础 + 属性×5 + 各种加成，所以属性每高 1 点，成功率就高 5%。掷出成功线十分之一以内是大成功，96 以上是大失败。';
export const RESULT_NAMES = { crit: '大成功', success: '成功', fail: '失败', fumble: '大失败' };
// Before cultivating, a person's money is coin and silver, not spirit stones.
export const moneyName = (realm) => (realm === 'mortal' ? '银钱' : '灵石');
