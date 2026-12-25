// 开场：上代掌门怎么走的，你怎么接手。几幅旧画，镜头慢慢走，底下一两行字。
// 自己往下放；点一下就到下一幕，右上角能跳过。看过一回，再开局不自动放，标题页上能再看。
import { art } from '../zhangmen/art.js';
import { audio } from '../zhangmen/audio.js';

// 一幕：art 画；cam 镜头从哪儿走到哪儿，[横%, 竖%, 放大几倍]，写的是画上哪一点摆在正中，出了边自动贴边；
// fx 飘的东西（snow 雪、rain 雨、leaf 枫叶、petal 桃花、ember 火星、candle 烛火、mist 雾、dawn 天光）；jolt 画面一震；cut 怎么换过来（不写是水墨晕开，dark 先黑一下，doors 两扇门推开）；
// sfx 一声；music 换曲子；hold 停几毫秒（不写就按字数算）；lines 一两行字，“开头的是人说的话，写成 ['字', 秒] 就等几秒再出；
// spots 雪地上一点一点的红：[横%, 竖%, 大小]，落在画上；snuff 第几秒蜡烛灭
export const SHOTS = [
  { art: 'end-1', cam: [[38, 54, 1.5], [41, 46, 1.02]], fx: 'leaf', cut: 'dark', sfx: 'season', lines: ['你师父是青崖派的掌门，', ['咳了一秋的血。', 2]] },
  { art: 'road-23', cam: [[74, 46, 1.04], [42, 56, 1.12]], fx: 'snow', cut: 'dark', sfx: 'year', music: 'trial', lines: ['入冬，州城开论剑会，', ['他还是下了山。', 2]] },
  { art: 'hall-10', cam: [[50, 50, 1.02], [92, 58, 1.2]], fx: 'candle', sfx: 'tap', lines: ['十二家争椅子，青崖回回往后挪。', ['最末一把连输两回，就除名。', 2.6]] },
  { art: 'scroll/w1_dabi2a', cam: [[53, 36, 1.15], [16, 72, 1.35]], cut: 'dark', jolt: true, sfx: 'fail', lines: ['弟子打不动了，师父咳着上的台，', ['剑是现借的。', 3.4]] },
  { art: 'scroll/w1_dabi2b', cam: [[16, 40, 1.35], [18, 56, 1.15]], sfx: 'good', lines: ['椅子还在，是最末一把。'] },
  { art: 'seasons-4', cam: [[74, 84, 1.5], [68, 48, 1.12]], fx: 'snow', cut: 'dark', music: 'end', spots: [[72, 90, 1.5], [70.5, 83, 1.1], [73.5, 77, 1.4], [71, 71, 1], [74, 66, 1.1], [73, 61, 0.8]], lines: [['人是抬上山的。', 3]] },
  { art: 'gate/1', cam: [[36, 60, 1.35], [50, 52, 1.04]], fx: 'petal', cut: 'dark', sfx: 'season', lines: ['他挨到开春，山上只剩二十四个弟子，', ['半仓糙米，一抽屉欠条。', 2.4]] },
  { art: 'legacy-3', cam: [[28, 40, 1.05], [66, 52, 1.2]], fx: 'candle', cut: 'dark', snuff: 3.6, lines: ['“账，钱伯知道。人，你自己看。”', ['说完，就没再睁眼。', 3.4]] },
  { art: 'title-1', cam: [[62, 60, 1.3], [50, 50, 1]], fx: 'candle', cut: 'doors', lines: ['你五十岁，接了掌门令。', ['下一回论剑会在两年后，你去。', 2.4]] },
];
export const TAKE = '接掌门令';

const SEEN = 'qykuai.op';
export const opSeen = () => { try { return !!localStorage.getItem(SEEN); } catch { return false; } };
const seen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* 记不了就算了，下回再放一遍 */ } };
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const linesOf = (s) => (s.lines || []).map((l, n) => (Array.isArray(l) ? { t: l[0], d: l[1] } : { t: l, d: 0.7 + n * 1.1 }));
// 一幕放多久：等最后一行写出来，再留念完的工夫
const holdOf = (s) => { if (s.hold) return s.hold; const L = linesOf(s), z = L[L.length - 1]; return z ? Math.max(3400, (z.d + 1.1) * 1000 + 500 + 115 * z.t.length) : 3200; };

// 飘的东西：都画在一张画布上，一幕只有一样
const R = Math.random;
const FX = {
  snow: { n: 80, make: (W, H) => ({ x: R() * W, y: R() * H, z: 0.35 + R() * 0.65, p: R() * 6.3 }),
    step(o, dt, t, W, H) { o.y += (24 + 60 * o.z) * dt; o.x += (Math.sin(t / 1500 + o.p) * 16 - 14) * o.z * dt; if (o.y > H + 4) { o.y = -4; o.x = R() * W; } if (o.x < -4) o.x = W + 4; },
    draw(g, o) { g.fillStyle = `rgba(246,249,252,${0.22 + 0.6 * o.z})`; g.beginPath(); g.arc(o.x, o.y, 0.7 + 1.9 * o.z, 0, 6.3); g.fill(); } },
  rain: { n: 110, make: (W, H) => ({ x: R() * W * 1.2, y: R() * H, z: 0.4 + R() * 0.6 }),
    step(o, dt, t, W, H) { o.y += (520 + 420 * o.z) * dt; o.x -= (70 + 60 * o.z) * dt; if (o.y > H + 20) { o.y = -20; o.x = R() * W * 1.2; } },
    draw(g, o) { g.strokeStyle = `rgba(200,216,226,${0.1 + 0.24 * o.z})`; g.lineWidth = 0.6 + 0.6 * o.z; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + 2.4 * o.z, o.y - 17 * o.z); g.stroke(); } },
  ember: { n: 34, make: (W, H) => ({ x: R() * W, y: H * (0.3 + R() * 0.8), z: 0.3 + R() * 0.7, p: R() * 6.3 }),
    step(o, dt, t, W, H) { o.y -= (14 + 40 * o.z) * dt; o.x += (Math.sin(t / 900 + o.p) * 12 + 9) * dt; if (o.y < -6) { o.y = H + 6; o.x = R() * W; } },
    draw(g, o, t) { g.fillStyle = `rgba(255,${150 + 70 * o.z | 0},80,${(0.25 + 0.5 * o.z) * (0.6 + 0.4 * Math.sin(t / 260 + o.p))})`; g.beginPath(); g.arc(o.x, o.y, 0.6 + 1.3 * o.z, 0, 6.3); g.fill(); } },
};
// 叶子、花瓣：一边落一边翻
const fall = (n, big, colors) => ({ n, make: (W, H) => ({ x: R() * W * 1.2, y: R() * H, z: 0.45 + R() * 0.55, p: R() * 6.3, w: 0.8 + R() * 1.4, c: colors[Math.floor(R() * colors.length)] }),
  step(o, dt, t, W, H) { o.y += (22 + 42 * o.z) * dt; o.x += (Math.sin(t / 1100 + o.p) * 30 - 24) * o.z * dt; if (o.y > H + 12) { o.y = -12; o.x = R() * W * 1.2; } if (o.x < -12) o.x = W + 12; },
  draw(g, o, t) { const a = t / 900 * o.w + o.p; g.save(); g.translate(o.x, o.y); g.rotate(a); g.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(a * 1.3))); g.fillStyle = `rgba(${o.c},${0.35 + 0.55 * o.z})`; g.beginPath(); g.ellipse(0, 0, big * o.z, big * 0.52 * o.z, 0, 0, 6.3); g.fill(); g.restore(); } });
FX.leaf = fall(20, 6.5, ['206,92,38', '184,62,30', '222,138,52']);
FX.petal = fall(46, 6, ['250,196,204', '255,222,222', '240,164,178']);
FX.dawn = { ...FX.ember, n: 22 };

let live = null; // 正在放的那一场
// 提前把画取回来，放的时候不等
let warmed = false;
export function warmOpening() {
  if (warmed) return; warmed = true;
  const q = [...new Set(SHOTS.map((s) => s.art))]; let i = 0;
  const next = () => { if (i >= q.length) return; const im = new Image(); im.onload = im.onerror = next; im.src = art(q[i++]); };
  next();
}

// done：放完或跳过以后做什么。take：最后那颗按钮上的字
export function playOpening(done, take = TAKE) {
  if (live) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, box = document.createElement('section');
  box.id = 'opening'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '开场');
  box.innerHTML = `<div class="op-stage"></div><canvas class="op-fx" aria-hidden="true"></canvas><div class="op-veil" aria-hidden="true"></div>
    <h2 class="op-name" hidden>掌门</h2><div class="op-low"><div class="op-cap" aria-live="polite"></div><div class="op-take" hidden><button type="button" class="go">${esc(take)}</button></div></div>
    ${calm ? '<p class="op-hint">点一下，往下看</p>' : ''}<div class="op-dots" aria-hidden="true">${SHOTS.map(() => '<i></i>').join('')}</div><button type="button" class="op-skip">跳过</button>`;
  const back = [...document.querySelectorAll('#app > *:not(#snd)')].filter((e) => !e.inert);
  back.forEach((e) => { e.inert = true; });
  document.body.append(box);
  const $ = (q) => box.querySelector(q), stage = $('.op-stage'), cap = $('.op-cap'), cv = $('.op-fx'), g = cv.getContext('2d');
  const L = live = { i: -1, seq: 0, timer: 0, raf: 0, fx: null, bits: [], full: 0, ready: 0 };

  // 画布
  let W = 0, H = 0, t0 = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size();
  // 转屏了，画按新的框重摆（手机上地址栏伸缩那点高低不算）
  const turned = () => { const w = W, h = H; size(); if (L.now && (Math.abs(W - w) > 40 || Math.abs(H - h) > h * 0.25)) { L.now[0].getAnimations?.().forEach((a) => a.cancel()); roll(...L.now, 1); } };
  const setFx = (name) => { const f = calm ? null : FX[name]; box.dataset.fx = name || ''; if (L.fx === f) return; L.fx = f; L.bits = f ? Array.from({ length: Math.round(f.n * Math.min(2, Math.max(1, W / 480))) }, () => f.make(W, H)) : []; };
  const frame = (t) => {
    if (live !== L) return;
    const dt = Math.min(0.05, (t - t0) / 1000 || 0); t0 = t;
    g.clearRect(0, 0, W, H);
    if (L.fx) for (const o of L.bits) { L.fx.step(o, dt, t, W, H); L.fx.draw(g, o, t); }
    L.raf = requestAnimationFrame(frame);
  };
  if (!calm) L.raf = requestAnimationFrame(frame);

  // 镜头：画铺满框以后再放大 k 倍，把 (ax, ay) 那一点挪到框正中，不露边
  function roll(pic, img, box0, s, ms) {
    const bw = box0.clientWidth, bh = box0.clientHeight, r = (img.naturalWidth || 2) / (img.naturalHeight || 1), w = Math.max(bw, bh * r), h = w / r;
    pic.style.width = `${w}px`; pic.style.height = `${h}px`;
    const at = ([ax, ay, k = 1]) => { const f = (a, z, b) => Math.min(0, Math.max(b - z * k, b / 2 - (a / 100) * z * k)); return `translate3d(${f(ax, w, bw)}px,${f(ay, h, bh)}px,0) scale(${k})`; };
    const [a, b = a] = s.cam || [[50, 50, 1.02], [50, 50, 1.12]];
    pic.style.transform = at(b);
    if (!calm && pic.animate) pic.animate([{ transform: at(a) }, { transform: at(b) }], { duration: ms, easing: 'cubic-bezier(.3,.05,.5,1)', fill: 'both' });
  }

  async function show(i) {
    const s = SHOTS[i], my = ++L.seq, last = i === SHOTS.length - 1, lastD = (linesOf(s).slice(-1)[0] || { d: 0 }).d, dark = s.cut === 'dark' && i > 0 && !calm;
    clearTimeout(L.timer); L.i = i; L.ready = Infinity;
    const img = new Image(); img.alt = ''; img.src = art(s.art);
    if (dark) { cap.innerHTML = ''; box.classList.add('dark'); } // 先黑一下，再亮起来
    await Promise.all([Promise.race([img.decode?.().catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]), dark ? new Promise((ok) => setTimeout(ok, 520)) : 0]);
    if (live !== L || my !== L.seq) return;
    const el = document.createElement('div'), T = linesOf(s), hold = holdOf(s);
    el.className = `op-shot ${dark || i === 0 ? 'by-dark' : s.cut === 'doors' ? 'by-doors' : 'by-ink'}${s.snuff ? ' snuff' : ''}${s.jolt ? ' jolt' : ''}`; if (s.snuff) el.style.setProperty('--sn', `${s.snuff}s`);
    el.innerHTML = `<img class="op-back" alt=""><div class="op-frame"><div class="op-pic">${(s.spots || []).map(([x, y, z], n) => `<i style="left:${x}%;top:${y}%;--z:${z || 1};--d:${(1 + n * 0.5).toFixed(1)}s"></i>`).join('')}</div></div>`;
    const pic = el.querySelector('.op-pic'); pic.prepend(img); el.querySelector('.op-back').src = art(s.art); stage.append(el); // 衬底也用 <img>：打包以后只有 <img> 取得到包里的图
    // 画是横是竖要等图到了才知道；网慢、图晚到的，到了再摆一遍
    const shape = () => { const tall = img.naturalHeight > img.naturalWidth; el.classList.toggle('tall', tall); el.classList.toggle('wide', !tall); box.classList.toggle('sky', last && tall); };
    shape(); L.now = [pic, img, el.querySelector('.op-frame'), s]; roll(...L.now, hold + 2500);
    if (!img.naturalWidth) img.onload = () => { if (live !== L || my !== L.seq) return; shape(); pic.getAnimations?.().forEach((a) => a.cancel()); roll(...L.now, hold); };
    for (const old of [...stage.children]) if (old !== el) setTimeout(() => old.remove(), calm || dark ? 0 : 1700);
    box.classList.remove('dark', 'all');
    setFx(s.fx);
    if (s.music) audio.music(s.music);
    if (s.sfx) audio.sfx(s.sfx);
    cap.innerHTML = T.map(({ t, d }) => `<p class="${t[0] === '“' ? 'say' : ''}" style="--d:${d}s">${esc(t)}</p>`).join('');
    box.querySelectorAll('.op-dots i').forEach((d, n) => d.classList.toggle('on', n <= i));
    box.classList.toggle('last', last); box.classList.toggle('snuffed', !!s.snuff); box.style.setProperty('--sn', `${s.snuff || 0}s`); box.style.setProperty('--dt', `${lastD + 1.3}s`);
    $('.op-take').hidden = $('.op-name').hidden = !last; $('.op-skip').hidden = last;
    L.ready = performance.now() + 200; // 画还没亮出来，点了不算，免得连点把一幕整个跳过去
    L.full = calm || !T.length ? 0 : performance.now() + (lastD + (last ? 2.2 : 0.6)) * 1000; // 末一幕要等题名和按钮都出来
    if (last) seen(); else if (!calm && !document.hidden) { clearTimeout(L.timer); L.timer = setTimeout(next, hold); } // 切出去了就先停着，回来再接着放
  }
  function next() { if (live === L && L.i < SHOTS.length - 1) show(L.i + 1); }
  // 字还没写完，点一下先写完；写完了再点就往下
  function poke() {
    if (performance.now() < L.ready) return;
    const last = L.i === SHOTS.length - 1;
    if (performance.now() < L.full) {
      if (box.classList.contains('all')) return;
      box.classList.add('all'); L.full = last ? performance.now() + 500 : 0; // 末一幕的按钮刚冒出来，留半秒，免得连点误按
      if (!last) { clearTimeout(L.timer); L.timer = setTimeout(next, 3000); }
      return;
    }
    if (!last) { audio.sfx('page'); next(); }
  }
  function finish() {
    if (live !== L) return;
    seen(); clearTimeout(L.timer); cancelAnimationFrame(L.raf); live = null;
    removeEventListener('keydown', keys, true); removeEventListener('resize', turned); document.removeEventListener('visibilitychange', hide);
    back.forEach((e) => { e.inert = false; });
    box.classList.add('bye'); setTimeout(() => box.remove(), calm ? 0 : 700);
    done?.();
  }
  const keys = (e) => {
    if (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation(); audio.unlock();
    if (e.key === 'Escape') { e.preventDefault(); finish(); return; }
    if (![' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key) || e.target.closest?.('button')) return; // 停在按钮上，回车就是按它
    e.preventDefault(); if (!e.repeat) { if (L.i === SHOTS.length - 1 && performance.now() >= L.full) finish(); else poke(); }
  };
  // 切出去再回来，从这一幕接着放
  const hide = () => { clearTimeout(L.timer); if (!document.hidden && !calm && L.i < SHOTS.length - 1) L.timer = setTimeout(next, 2500); };
  addEventListener('keydown', keys, true); addEventListener('resize', turned); document.addEventListener('visibilitychange', hide);
  box.addEventListener('click', (e) => {
    if (e.target.closest('.op-skip')) { audio.sfx('back'); return finish(); }
    if (e.target.closest('.op-take button') && performance.now() >= L.full) { audio.sfx('seal'); return finish(); }
    poke();
  });
  box.focus({ preventScroll: true });
  show(0);
}
