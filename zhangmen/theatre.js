// 三幕短章。只在打开时请求本章的三幅图，收卷后不保留计时器。
let active;

export function playDrama({ id, title, lines, start }) {
  if (!Array.isArray(lines) || lines.length !== 3 || !Number.isInteger(start) || start < 1) {
    return Promise.resolve('invalid');
  }
  if (active) return active;
  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return Promise.resolve('unsupported');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const opener = document.activeElement;
  dialog.className = 'qy-theatre';
  dialog.dataset.id = id;
  dialog.setAttribute('aria-labelledby', 'qy-drama-title');
  dialog.innerHTML = `
    <header><h2 id="qy-drama-title"></h2>
      <button type="button" class="qd-skip">跳过</button>
    </header>
    <section class="qd-stage" aria-label="画面"></section>
    <div class="qd-progress" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="qd-script" aria-live="polite" aria-atomic="true">
      <span class="qd-count"></span><p></p>
    </div>
    <footer>
      <button type="button" class="qd-prev">上幕</button>
      <button type="button" class="qd-toggle" autofocus>暂停</button>
      <button type="button" class="qd-next">下幕</button>
      <button type="button" class="qd-replay">重播</button>
    </footer>`;
  const get = selector => dialog.querySelector(selector);
  const stage = get('.qd-stage');
  const count = get('.qd-count');
  const caption = get('p');
  const previous = get('.qd-prev');
  const next = get('.qd-next');
  const toggle = get('.qd-toggle');
  const skip = get('.qd-skip');
  const replay = get('.qd-replay');
  const bars = [...dialog.querySelectorAll('.qd-progress i')];
  get('h2').textContent = title || '青崖旧事';

  let page = 0, paused = reduce.matches, finished = false;
  let timer = null, since, remaining;
  const shots = lines.map((_, i) => {
    const image = new Image();
    image.alt = '';
    image.onload = image.onerror = () => {
      if (i === page && dialog.open) schedule();
    };
    image.src = 'art/drama/' + (start + i) + '.webp';
    stage.appendChild(image);
    return image;
  });

  // 暂停、退到后台和等待资源时都不消耗字幕停留时间。
  function freeze() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(0, remaining - (performance.now() - since));
  }
  function schedule() {
    freeze();
    const shot = shots[page];
    stage.classList.toggle('qd-missing', shot.complete && !shot.naturalWidth);
    const waiting = !shot.complete || document.hidden;
    toggle.textContent = finished ? '已完' : paused ? '播放' : '暂停';
    if (finished && document.activeElement === toggle) replay.focus();
    toggle.disabled = finished;
    skip.textContent = finished ? '关闭' : '跳过';
    if (paused || finished || waiting || !dialog.open) return;
    since = performance.now();
    timer = setTimeout(() => {
      timer = null;
      if (page < 2) show(page + 1);
      else { finished = true; schedule(); }
    }, remaining);
  }
  function show(i) {
    freeze();
    page = i;
    finished = false;
    const text = String(lines[i] || '');
    remaining = Math.max(4000, 1500 + text.length * 225);
    shots.forEach((el, k) => el.classList.toggle('qd-current', k === i));
    bars.forEach((el, k) => {
      el.classList.toggle('qd-current', k === i);
      el.classList.toggle('qd-past', k < i);
    });
    count.textContent = ['第一幕','第二幕','第三幕'][i];
    const line = document.createElement('span');
    line.textContent = text;
    caption.textContent = '';
    caption.appendChild(line);
    get('.qd-script').scrollTop = 0;
    previous.disabled = !i;
    next.textContent = i === 2 ? '收卷' : '下幕';
    if (previous.disabled && document.activeElement === previous) toggle.focus();
    schedule();
  }
  function close() { freeze(); dialog.close(page === 2 ? 'end' : 'skip'); }
  previous.onclick = () => { if (page) show(page - 1); };
  next.onclick = () => page === 2 ? close() : show(page + 1);
  toggle.onclick = () => {
    if (finished) return close();
    paused = !paused;
    schedule();
  };
  replay.onclick = () => { paused = false; show(0); };
  skip.onclick = close;

  function preference() {
    if (reduce.matches) { paused = true; schedule(); }
  }
  for (const kind of ['click', 'pointerdown', 'pointerup', 'keyup', 'keypress']) {
    dialog.addEventListener(kind, e => e.stopPropagation());
  }
  dialog.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const i = page + (e.key === 'ArrowLeft' ? -1 : 1);
      if (!e.repeat && i >= 0 && i < 3) show(i);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  document.addEventListener('visibilitychange', schedule);
  if (reduce.addEventListener) reduce.addEventListener('change', preference);
  else reduce.addListener(preference);
  active = new Promise(resolve => {
    dialog.addEventListener('close', () => {
      freeze();
      document.removeEventListener('visibilitychange', schedule);
      if (reduce.removeEventListener) reduce.removeEventListener('change', preference);
      else reduce.removeListener(preference);
      shots.forEach(el => { el.onload = el.onerror = null; });
      dialog.remove();
      if (opener && opener.isConnected) opener.focus({preventScroll: true});
      active = null;
      resolve(dialog.returnValue || 'skip');
    }, {once:true});
  });
  show(0);
  return active;
}
