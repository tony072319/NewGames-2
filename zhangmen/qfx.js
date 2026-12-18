// 只观察渲染完成的数值，不推算、不写回任何游戏状态。
const installations = new WeakMap();

export function installFX(root = document.getElementById('app')) {
  if (!root) return () => {};
  if (installations.has(root)) return installations.get(root);
  if (typeof matchMedia !== 'function' || typeof MutationObserver !== 'function') return () => {};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const play = root.querySelector('#play');
  const values = root.querySelector('#vals');
  const seasons = root.querySelector('#when');
  const progress = root.querySelector('#xbar');
  const animations = new Set();
  let last;
  function animate(el, frames, duration) {
    if (!el?.animate) return;
    const action = el.animate(frames, { duration, easing: 'ease-out' });
    animations.add(action);
    action.onfinish = action.oncancel = () => animations.delete(action);
  }
  function cancel() {
    for (const action of animations) action.cancel();
    animations.clear();
  }
  function update() {
    const active = !motion.matches && !document.hidden && play && !play.hidden;
    if (!active) {
      last = null;
      cancel();
      return;
    }
    const season = seasons?.querySelector('.sz.on');
    const next = {
      when: season?.textContent,
      width: parseFloat(progress?.style.width),
      totals: new Map(),
    };
    // drawTop 在同一回合也会重画，数值未变时不重复播。
    for (const button of values?.querySelectorAll('[data-stat]') || []) {
      const key = button.dataset.stat;
      const amount = Number(button.querySelector('b')?.textContent);
      next.totals.set(key, amount);
      const delta = amount - last?.totals.get(key);
      if (!delta) continue;
      const icon = button.querySelector('.vi');
      if (delta > 0) {
        animate(icon, [{ transform:'translateY(0)' }, { transform:'translateY(-4px) rotate(6deg)', offset:.35 }, { transform:'none' }], 350);
      } else {
        animate(icon, [{ transform:'none', opacity:1 }, { transform:'translateY(3px) scale(.86)', opacity:.56, offset:.38 }, { transform:'none', opacity:1 }], 370);
      }
    }
    if (last && next.when !== last.when) {
      animate(season, [{ transform:'scale(1.22) rotate(-9deg)', opacity:.5 }, { transform:'none', opacity:1 }], 300);
    }
    if (next.width > last?.width) {
      animate(root.querySelector('#ricon'), [{ transform:'none' }, { transform:'scale(1.16)', offset:.5 }, { transform:'none' }], 470);
    }
    last = next;
  }
  const observer = new MutationObserver(update);
  if (play) observer.observe(play, { attributes:true, attributeFilter:['hidden'] });
  if (values) observer.observe(values, { childList:true });
  if (seasons) observer.observe(seasons, { childList:true });
  if (progress) observer.observe(progress, { attributes:true, attributeFilter:['style'] });
  if (motion.addEventListener) motion.addEventListener('change', update);
  else motion.addListener?.(update);
  document.addEventListener('visibilitychange', update);
  root.classList.add('qy-fx');
  update();

  function dispose() {
    observer.disconnect();
    if (motion.removeEventListener) motion.removeEventListener('change', update);
    else motion.removeListener?.(update);
    document.removeEventListener('visibilitychange', update);
    cancel();
    root.classList.remove('qy-fx');
    installations.delete(root);
  }
  installations.set(root, dispose);
  return dispose;
}
