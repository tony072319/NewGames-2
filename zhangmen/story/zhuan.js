// 掌门列传的句式。引擎拼：开头 + 这一代各大事的 zhuan 句（按年）+ 结尾。
// 可用：{name}掌门名 {age}接任岁数 {years}在位年数 {prev}前任 {heir}传给谁 {p}弟子数 {m}名声词 {realm}境界
export const ZHUAN = {
  open: ['{name}，{age}岁接掌青崖。'],
  plain: ['这一年，{brief}；{name}批了“{label}”。'], // 没写 zhuan 的大事兜底
  close: { default: ['在位{years}年，传位{heir}。'] }, // 按结局键（寿尽、飞升、入魔……）分，default 兜底
  none: ['在位{years}年，无大事可记。'],
};
