// 声音：放 sound/ 里现成的录音和曲子（来源和授权见 sound/CREDITS.md）。
// 用法：audio.unlock() 在第一次点击时调；audio.music('spring')；audio.sfx('seal')；audio.cycle() 切换 全开/只音效/静音。
// 手机上浏览器要等第一次点击才肯出声；文件加载失败就安静跳过，不影响游戏。

const KEY = 'zhangmen-sound';
const BASE = new URL('./sound/', import.meta.url).href;
const MUSIC = ['title', 'spring', 'summer', 'autumn', 'winter', 'retreat', 'trial', 'end', 'win'];
const SFX = ['tap', 'open', 'page', 'back', 'arm', 'seal', 'good', 'plain', 'fail', 'sense', 'season', 'year', 'thunder', 'rise', 'pill', 'retreat', 'death'];
const MUSIC_VOL = 0.6; // 曲子比音效轻一点
const SFX_VOL = 0.9;
const SWITCH = 1.5; // 换曲时淡入淡出秒数
const LOOP_XF = 3; // 一首放完接回开头时的交叠秒数

let ctx = null, master, musicBus, sfxBus;
let mode = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'all'; // all | sfx | off
let want = null; // 想放的曲子名
let cur = null; // 正在放的 { name, gain, srcs, timer }
const sfxBuf = new Map(); // name -> AudioBuffer
const musicBuf = new Map(); // name -> Promise<AudioBuffer|null>，最多留三首，省手机内存

function load(url) {
  return fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((data) => new Promise((ok, no) => { const p = ctx.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); }))
    .catch(() => null);
}

function init() {
  if (ctx) return;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return;
  try { ctx = new AC(); } catch (_) { ctx = null; return; }
  master = ctx.createGain();
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  musicBus.connect(master);
  sfxBus.connect(master);
  musicBus.gain.value = mode === 'all' ? MUSIC_VOL : 0;
  sfxBus.gain.value = mode === 'off' ? 0 : SFX_VOL;
  // 音效都很小，一次全取来，点的时候立刻能响
  for (const n of SFX) load(BASE + 'sfx/' + n + '.mp3').then((b) => { if (b) sfxBuf.set(n, b); });
}

function applyMode() {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(mode === 'all' ? MUSIC_VOL : 0, t, 0.3);
  sfxBus.gain.setTargetAtTime(mode === 'off' ? 0 : SFX_VOL, t, 0.05);
  if (mode === 'all') playWanted();
  else if (cur) { const c = cur; cur = null; setTimeout(() => stopTrack(c, 0), 1200); }
}

function getMusic(name) {
  if (!musicBuf.has(name)) {
    musicBuf.set(name, load(BASE + 'music/' + name + '.mp3'));
    while (musicBuf.size > 3) { const k = [...musicBuf.keys()].find((x) => x !== name && x !== cur?.name); if (!k) break; musicBuf.delete(k); }
  }
  return musicBuf.get(name);
}

// 一首曲子：放一遍，快完时再从头起一遍，两遍交叠着接上，听不出断口
function startTrack(name, buf) {
  const gain = ctx.createGain();
  gain.connect(musicBus);
  const t0 = ctx.currentTime + 0.05;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(1, t0 + SWITCH);
  const tr = { name, gain, srcs: [], timer: 0 };
  const once = (at, fadeIn) => {
    const g = ctx.createGain();
    g.connect(gain);
    if (fadeIn) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fadeIn); }
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(g);
    s.start(at);
    tr.srcs.push(s);
    s.onended = () => { tr.srcs = tr.srcs.filter((x) => x !== s); try { g.disconnect(); } catch (_) {} };
    const next = at + buf.duration - LOOP_XF;
    tr.timer = setTimeout(() => { if (cur === tr) once(Math.max(next, ctx.currentTime + 0.05), LOOP_XF * 0.6); }, Math.max(0, (next - ctx.currentTime - 1.5) * 1000));
  };
  once(t0, 0);
  return tr;
}

function stopTrack(tr, fade = SWITCH) {
  if (!tr || !ctx) return;
  clearTimeout(tr.timer);
  const t = ctx.currentTime;
  try {
    tr.gain.gain.cancelScheduledValues(t);
    tr.gain.gain.setValueAtTime(tr.gain.gain.value, t);
    tr.gain.gain.linearRampToValueAtTime(0, t + fade + 0.01);
  } catch (_) {}
  for (const s of tr.srcs) { try { s.stop(t + fade + 0.05); } catch (_) {} }
  setTimeout(() => { try { tr.gain.disconnect(); } catch (_) {} }, (fade + 0.3) * 1000);
}

function playWanted() {
  if (!ctx || ctx.state !== 'running' || mode !== 'all' || !want) return;
  if (cur?.name === want) return;
  const name = want;
  getMusic(name).then((buf) => {
    if (!buf || want !== name || mode !== 'all' || cur?.name === name) return;
    stopTrack(cur);
    cur = startTrack(name, buf);
  });
}

// iOS 认 touchend / click 才算“用户点了”，这里自己再挂一层，保证第一次点就能出声
if (typeof document !== 'undefined') {
  const u = () => audio.unlock();
  for (const ev of ['touchend', 'click', 'pointerdown', 'keydown']) document.addEventListener(ev, u, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
}

// ---------- 对外 ----------
export const audio = {
  unlock() {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().then(playWanted).catch(() => {});
    else playWanted();
  },
  music(name) {
    if (!MUSIC.includes(name)) return;
    want = name;
    playWanted();
  },
  sfx(name) {
    if (!ctx || mode === 'off') return;
    const b = sfxBuf.get(name);
    if (!b) return;
    try {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(sfxBus);
      s.start(ctx.currentTime + 0.005);
    } catch (_) { /* 声音出错不影响游戏 */ }
  },
  cycle() {
    mode = mode === 'all' ? 'sfx' : mode === 'sfx' ? 'off' : 'all';
    try { localStorage.setItem(KEY, mode); } catch (_) {}
    applyMode();
    return mode;
  },
  get mode() { return mode; },
  // 测试用：录音时接出总输出
  _tap() { init(); const d = ctx.createMediaStreamDestination(); master.connect(d); return d.stream; },
};
