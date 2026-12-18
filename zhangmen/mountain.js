// 状态仅供画面使用，不写回门派数值。
export function gateState(run,meta) {
  if (run.desk?.some(it=>!it.done && ['lg_wen4a','lg_wen4b'].includes(it.card?.id))) return 5;
  const past=meta.history || [];
  // 缟素：前任亡故（寿尽、渡劫未过、死在库房、赴宴未归；第一代是老掌门），且只在新掌门头一年的冬季（gate/6 是大雪图）
  if (!run.turn && run.season===3 && (!past.length || ['old','jie','l-100','m-100'].includes(past[past.length-1].end))) return 6;
  if (run.v.p<=10 || run.v.l<=5) return 4;
  const lv=meta.bld?.gate || 0;
  return lv>=3 ? 3 : lv ? 2 : 1;
}
export function mountain(run,meta) {
  const id=gateState(run,meta);
  const caption=['','草创','新筑','云阙','萧条','夜袭','缟素'][id];
  const season=run.season;
  const weather=['花','雨','叶','雪'][season];
  return `<button type="button" class="mt-gate mt-s${season}" data-mountain="${id}" data-dan="${meta.bld?.dan || 0}" data-cang="${meta.bld?.cang || 0}" data-gate="${meta.bld?.gate || 0}" data-field="${meta.bld?.field || 0}" aria-label="展画 · 青崖山门 · ${caption}">
    <img alt="" src="art/gate/${id}.webp">
    <span class="mt-mist"></span>
    ${Array.from({length:12},(_,i)=>`<i aria-hidden="true" style="left:${(i*37)%102}%;animation-delay:-${i*0.63}s"></i>`).join('')}
    <b>青崖山门　·　${caption}</b><small>${id===6 ? "白幡" : ["春","夏","秋","冬"][season]+weather}　↗</small>
  </button>`;
}
