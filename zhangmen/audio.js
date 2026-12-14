// 声音：全部用浏览器自带的 Web Audio 现场合成，不用音频文件。
// 乐器：古琴（拨弦合成，带吟猱）、箫（带颤音和气声）、磬/钟（非整数倍泛音）、木鱼、堂鼓；环境：风、雨、蝉、虫。
// 曲子：五声音阶上即兴走，每首有自己的调式、速度、乐器和环境声，不会一段一段地循环。
// 用法：audio.unlock() 在第一次点击时调；audio.music('spring')；audio.sfx('seal')；audio.cycle() 切换 全开/只音效/静音。

const KEY = 'zhangmen-sound';
let ctx = null, master, musicBus, sfxBus, verb, verbIn;
let mode = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'all'; // all | sfx | off
let cur = null; // 正在放的曲子 { name, stop() }
let want = null; // 解锁前就请求了的曲子

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
// 五声：宫商角徵羽。D 宫：D E F# A B
const PENTA = [0, 2, 4, 7, 9];
const scale = (root, mode = 0, lo = -12, hi = 24) => {
  // mode 0 宫调式，4 羽调式（同一组音，以羽为主音）
  const out = [];
  for (let o = -3; o <= 3; o++) for (const p of PENTA) { const m = root + o * 12 + p; if (m >= root + lo && m <= root + hi) out.push(m); }
  out.sort((a, b) => a - b);
  const tonic = root + PENTA[mode];
  return { notes: out, tonic };
};
const R = Math.random;
const pick = (a) => a[Math.floor(R() * a.length)];

function makeImpulse(sec = 3.2, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 1.2;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  verb = ctx.createConvolver();
  verb.buffer = makeImpulse();
  verbIn = ctx.createGain();
  verbIn.gain.value = 1;
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.5;
  verbIn.connect(verb).connect(verbOut).connect(master);
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  musicBus.connect(master);
  sfxBus.connect(master);
  applyMode();
}
function applyMode() {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(mode === 'all' ? 1 : 0, t, 0.3);
  sfxBus.gain.setTargetAtTime(mode === 'off' ? 0 : 1.1, t, 0.05);
}
// 声音发到哪：干声 + 一点混响
function out(bus, wet = 0.3) {
  const g = ctx.createGain();
  g.connect(bus);
  if (wet > 0) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(verbIn); }
  return g;
}

// ---------- 乐器 ----------
// 古琴：Karplus-Strong 拨弦，按音高缓存。playbackRate 做吟猱（揉弦）和上下滑音。
const ksCache = new Map();
function ksBuffer(m, sec = 4) {
  const k = m + ':' + sec;
  if (ksCache.has(k)) return ksCache.get(k);
  const sr = ctx.sampleRate, f = midi(m), N = Math.max(2, Math.round(sr / f));
  const len = Math.floor(sr * sec);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const ring = new Float32Array(N);
  // 激励：低通过的噪声，音色偏木、偏闷
  let prev = 0;
  for (let i = 0; i < N; i++) { const x = R() * 2 - 1; prev = prev * 0.55 + x * 0.45; ring[i] = prev; }
  const damp = m < 50 ? 0.9985 : m < 62 ? 0.9975 : 0.996;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx], b = ring[(idx + 1) % N];
    const v = (a + b) * 0.5 * damp;
    ring[idx] = v;
    d[i] = a;
    idx = (idx + 1) % N;
  }
  // 起音削一点，免得咔哒
  for (let i = 0; i < 64 && i < len; i++) d[i] *= i / 64;
  if (ksCache.size > 80) ksCache.delete(ksCache.keys().next().value);
  ksCache.set(k, buf);
  return buf;
}
function qin(bus, m, t, { vel = 0.5, dur = 3.5, yin = 0, slide = 0, wet = 0.35, bright = 2600 } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = ksBuffer(m, Math.min(5, dur + 0.5));
  if (slide) { src.playbackRate.setValueAtTime(1, t + 0.25); src.playbackRate.linearRampToValueAtTime(Math.pow(2, slide / 12), t + 0.25 + 0.35); }
  if (yin) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 4.5 + R();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(0.006 * yin, t + 0.6);
    lfo.connect(lg).connect(src.playbackRate);
    lfo.start(t); lfo.stop(t + dur);
  }
  const body = ctx.createBiquadFilter();
  body.type = 'peaking'; body.frequency.value = 220; body.Q.value = 1.2; body.gain.value = 5;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = bright;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.setTargetAtTime(0, t + dur * 0.8, dur * 0.12);
  src.connect(body).connect(lp).connect(g).connect(out(bus, wet));
  src.start(t);
  src.stop(t + dur + 0.6);
}
// 箫：正弦为主，慢起，有颤音和一层气声
function xiao(bus, m, t, dur, { vel = 0.16, wet = 0.45 } = {}) {
  const f = midi(m);
  const o = ctx.createOscillator(), o2 = ctx.createOscillator();
  o.type = 'sine'; o2.type = 'triangle';
  o.frequency.value = f; o2.frequency.value = f * 2;
  const vib = ctx.createOscillator(), vg = ctx.createGain();
  vib.frequency.value = 5.2;
  vg.gain.setValueAtTime(0, t);
  vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(dur, 1.2));
  vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
  const g2 = ctx.createGain(); g2.gain.value = 0.12;
  const g = ctx.createGain();
  const att = Math.min(0.35, dur * 0.3);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + att);
  g.gain.setValueAtTime(vel * 0.85, t + dur * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  // 气声
  const n = noiseSrc(dur + 0.1);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 2.5;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.linearRampToValueAtTime(vel * 0.35, t + att * 0.6);
  ng.gain.linearRampToValueAtTime(vel * 0.08, t + att * 2);
  ng.gain.linearRampToValueAtTime(0.0001, t + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 3200;
  const dest = out(bus, wet);
  o.connect(g); o2.connect(g2).connect(g);
  g.connect(lp).connect(dest);
  n.connect(bp).connect(ng).connect(dest);
  for (const x of [o, o2, vib]) { x.start(t); x.stop(t + dur + 0.05); }
  n.start(t); n.stop(t + dur + 0.1);
}
// 磬 / 钟：几层非整数倍泛音，长长地散掉
function bell(bus, m, t, { vel = 0.18, dur = 5, wet = 0.5, ratios = [1, 2.76, 5.4, 8.93], low = false } = {}) {
  const f = midi(m);
  const dest = out(bus, wet);
  ratios.forEach((r, i) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f * r * (1 + (R() - 0.5) * 0.002);
    const g = ctx.createGain();
    const v = vel / (1 + i * (low ? 0.6 : 1.3));
    const d = dur / (1 + i * 0.7);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + d + 0.05);
  });
}
let noiseBuf = null;
function noiseSrc(sec) {
  if (!noiseBuf) {
    const len = ctx.sampleRate * 3;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = R() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = sec > 2.9;
  return s;
}
function noiseHit(bus, t, { dur = 0.2, vel = 0.2, type = 'bandpass', freq = 2000, q = 1, wet = 0.15, attack = 0.003, endFreq = 0 } = {}) {
  const n = noiseSrc(dur + 0.05);
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out(bus, wet));
  n.start(t, R() * 2); n.stop(t + dur + 0.05);
}
function tone(bus, f, t, { dur = 0.15, vel = 0.2, type = 'sine', endF = 0, wet = 0.1, attack = 0.002 } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (endF) o.frequency.exponentialRampToValueAtTime(endF, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out(bus, wet));
  o.start(t); o.stop(t + dur + 0.05);
}
const wood = (bus, t, vel = 0.25, f = 820) => { tone(bus, f, t, { dur: 0.09, vel, endF: f * 0.8 }); noiseHit(bus, t, { dur: 0.03, vel: vel * 0.5, freq: 3000, q: 2 }); };
const drum = (bus, t, vel = 0.5) => { tone(bus, 95, t, { dur: 0.7, vel, endF: 48, wet: 0.35 }); noiseHit(bus, t, { dur: 0.12, vel: vel * 0.3, type: 'lowpass', freq: 600 }); };
function thunder(bus, t, vel = 0.35) {
  noiseHit(bus, t, { dur: 0.25, vel: vel * 0.8, type: 'lowpass', freq: 1800, endFreq: 400, wet: 0.5 });
  noiseHit(bus, t + 0.12, { dur: 3.2, vel, type: 'lowpass', freq: 380, endFreq: 70, attack: 0.25, wet: 0.6 });
}

// ---------- 环境声（循环的噪声，慢慢起伏） ----------
function ambience(bus, kind, nodes) {
  const t = ctx.currentTime;
  const add = (x) => (nodes.push(x), x);
  if (kind === 'wind' || kind === 'rain') {
    const n = add(noiseSrc(10));
    const f = ctx.createBiquadFilter();
    f.type = kind === 'wind' ? 'bandpass' : 'highpass';
    f.frequency.value = kind === 'wind' ? 500 : 3500;
    f.Q.value = kind === 'wind' ? 0.8 : 0.3;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(kind === 'wind' ? 0.05 : 0.025, t + 3);
    const lfo = add(ctx.createOscillator()), lg = ctx.createGain();
    lfo.frequency.value = 0.07 + R() * 0.05;
    lg.gain.value = kind === 'wind' ? 300 : 0.012;
    lfo.connect(lg).connect(kind === 'wind' ? f.frequency : g.gain);
    n.connect(f).connect(g).connect(out(bus, 0.2));
    n.start(t); lfo.start(t);
  }
}
// 蝉 / 虫鸣：一阵一阵的短促高音
function insect(bus, t, kind) {
  if (kind === 'cicada') {
    const o = ctx.createOscillator(), am = ctx.createOscillator(), ag = ctx.createGain(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 4200 + R() * 600;
    am.frequency.value = 38 + R() * 10; ag.gain.value = 0.5;
    g.gain.value = 0.5;
    am.connect(ag).connect(g.gain);
    const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 5000; lp.Q.value = 3;
    const env = ctx.createGain(); const d = 1.5 + R() * 2.5;
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(0.012, t + 0.6); env.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(lp).connect(env).connect(out(bus, 0.2));
    o.start(t); am.start(t); o.stop(t + d); am.stop(t + d);
  } else {
    const f = 3800 + R() * 900;
    for (let i = 0; i < 3; i++) tone(bus, f, t + i * 0.11, { dur: 0.06, vel: 0.02, wet: 0.3 });
  }
}
const bird = (bus, t) => { const f = 2400 + R() * 1200; tone(bus, f, t, { dur: 0.12, vel: 0.025, endF: f * 1.5, wet: 0.4 }); tone(bus, f * 1.2, t + 0.16, { dur: 0.1, vel: 0.02, endF: f * 0.9, wet: 0.4 }); };

// ---------- 曲子 ----------
// 每首：root 主音、mode 宫/羽、bpm、lead 主奏（qin/xiao/bell）、bass 低音琴、bellEvery、amb 环境、bugs 虫鸟、density 疏密
const TRACKS = {
  title: { root: 62, mode: 0, bpm: 52, lead: 'qin', bass: true, density: 0.55, amb: ['wind'] },
  spring: { root: 62, mode: 0, bpm: 60, lead: 'xiao', bass: true, density: 0.6, amb: [], bugs: 'bird' },
  summer: { root: 64, mode: 0, bpm: 66, lead: 'qin', bass: true, density: 0.7, amb: [], bugs: 'cicada' },
  autumn: { root: 62, mode: 4, bpm: 54, lead: 'xiao', bass: true, density: 0.45, amb: ['wind'], bugs: 'cricket' },
  winter: { root: 60, mode: 4, bpm: 48, lead: 'qin', bass: false, bellEvery: 6, density: 0.35, amb: ['wind'] },
  retreat: { root: 57, mode: 4, bpm: 40, lead: 'bell', drone: true, density: 0.25, amb: ['rain'] },
  trial: { root: 57, mode: 4, bpm: 72, lead: 'qin', drums: true, thunder: true, density: 0.5, amb: ['wind'] },
  end: { root: 62, mode: 4, bpm: 44, lead: 'qin', bass: true, density: 0.35, amb: ['wind'], fall: true },
  win: { root: 67, mode: 0, bpm: 50, lead: 'bell', bellHigh: true, density: 0.5, amb: [] },
};

function startTrack(name) {
  const T = TRACKS[name];
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
  bus.connect(musicBus);
  const nodes = [];
  for (const a of T.amb || []) ambience(bus, a, nodes);
  if (T.drone) {
    for (const [m, v] of [[T.root - 24, 0.05], [T.root - 17, 0.03]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(m);
      const g = ctx.createGain(); g.gain.value = v;
      o.connect(g).connect(out(bus, 0.4)); o.start(); nodes.push(o);
    }
  }
  const { notes, tonic } = scale(T.root, T.mode, -5, 17);
  const beat = 60 / T.bpm;
  let pos = notes.indexOf(tonic) >= 0 ? notes.indexOf(tonic) : 3;
  let next = ctx.currentTime + 0.4;
  let bar = 0, phrase = 0, stopped = false;
  // 一个乐句：走几步，落回主音或徵音，然后留白
  function phraseNotes() {
    const len = 3 + Math.floor(R() * 4);
    const out = [];
    for (let i = 0; i < len; i++) {
      const step = pick([-2, -1, -1, 1, 1, 2, 0, -3, 3]);
      pos = Math.max(0, Math.min(notes.length - 1, pos + step));
      if (T.fall && i > 1 && R() < 0.5) pos = Math.max(0, pos - 1);
      const last = i === len - 1;
      if (last) { const home = notes.reduce((b, n, k) => (n % 12 === tonic % 12 && Math.abs(k - pos) < Math.abs(b - pos) ? k : b), pos); pos = home; }
      const d = last ? pick([3, 4]) : pick([0.5, 1, 1, 1, 1.5, 2]);
      out.push({ m: notes[pos], d });
    }
    return out;
  }
  let queue = [];
  function tick() {
    if (stopped) return;
    while (next < ctx.currentTime + 0.3) {
      if (!queue.length) {
        // 留白
        if (phrase > 0 && R() > T.density) { next += beat * pick([2, 3, 4]); }
        queue = phraseNotes();
        phrase++;
      }
      const n = queue.shift();
      const dur = n.d * beat;
      if (T.lead === 'xiao') xiao(bus, n.m, next, dur * 1.05, { vel: 0.13 });
      else if (T.lead === 'bell') bell(bus, n.m + (T.bellHigh ? 12 : 0), next, { vel: 0.1, dur: 4 });
      else qin(bus, n.m, next, { vel: 0.38, dur: Math.max(1.6, dur * 1.6), yin: n.d >= 2 ? 1 : 0, slide: n.d >= 3 && R() < 0.3 ? pick([-2, 2]) : 0 });
      // 偶尔加一个装饰音
      if (T.lead === 'qin' && n.d >= 1 && R() < 0.15) qin(bus, n.m + 12, next + beat * 0.5, { vel: 0.12, dur: 1.5, bright: 3600 });
      // 低音：每两拍一下主音或五度
      const beatsHere = Math.max(1, Math.round(n.d));
      for (let b = 0; b < beatsHere; b++) {
        const tb = next + b * beat;
        if (T.bass && bar % 2 === 0 && R() < 0.8) qin(bus, pick([tonic - 24, tonic - 24, tonic - 17]), tb, { vel: 0.26, dur: 3, bright: 1200, wet: 0.3 });
        if (T.drums && bar % 2 === 0) drum(bus, tb, bar % 8 === 0 ? 0.45 : 0.25);
        if (T.bellEvery && bar % T.bellEvery === 0 && R() < 0.7) bell(bus, tonic - 12, tb, { vel: 0.06, dur: 5, low: true });
        if (T.bugs && R() < (T.bugs === 'cicada' ? 0.12 : 0.1)) (T.bugs === 'bird' ? bird : insect)(bus, tb + R() * beat, T.bugs);
        if (T.thunder && R() < 0.03) thunder(bus, tb, 0.18);
        bar++;
      }
      next += dur;
    }
    timer = setTimeout(tick, 80);
  }
  let timer = setTimeout(tick, 0);
  return {
    name,
    stop() {
      stopped = true;
      clearTimeout(timer);
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 1.8);
      setTimeout(() => { for (const x of nodes) { try { x.stop(); } catch (_) {} } bus.disconnect(); }, 2600);
    },
  };
}

// ---------- 交互音效 ----------
const D_SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81];
let armStep = 0;
const SFX = {
  tap: (t) => wood(sfxBus, t, 0.14, 900),
  open: (t) => { noiseHit(sfxBus, t, { dur: 0.12, vel: 0.08, freq: 3000, q: 0.7 }); noiseHit(sfxBus, t + 0.07, { dur: 0.18, vel: 0.06, freq: 2200, q: 0.6 }); },
  page: (t) => { noiseHit(sfxBus, t, { dur: 0.22, vel: 0.07, freq: 1800, q: 0.5, endFreq: 4500 }); },
  back: (t) => { noiseHit(sfxBus, t, { dur: 0.15, vel: 0.06, freq: 2600, q: 0.6, endFreq: 1400 }); },
  arm: (t) => { armStep = (armStep + 1 + Math.floor(R() * 2)) % 5; qin(sfxBus, D_SCALE[2 + armStep], t, { vel: 0.3, dur: 1.6, wet: 0.25 }); },
  seal: (t) => { tone(sfxBus, 130, t, { dur: 0.25, vel: 0.5, endF: 55 }); noiseHit(sfxBus, t, { dur: 0.06, vel: 0.25, type: 'lowpass', freq: 900 }); wood(sfxBus, t + 0.01, 0.12, 420); },
  good: (t) => { qin(sfxBus, 69, t, { vel: 0.28, dur: 2 }); qin(sfxBus, 74, t + 0.14, { vel: 0.3, dur: 2.4, yin: 1 }); },
  plain: (t) => { qin(sfxBus, 62, t, { vel: 0.22, dur: 2 }); },
  fail: (t) => { qin(sfxBus, 57, t, { vel: 0.34, dur: 2.6, slide: -2, bright: 1600 }); qin(sfxBus, 45, t + 0.05, { vel: 0.22, dur: 2.6, bright: 900 }); },
  sense: (t) => { [81, 86, 88, 93].forEach((m, i) => bell(sfxBus, m, t + i * 0.07, { vel: 0.035, dur: 1.8, wet: 0.6 })); },
  season: (t) => { bell(sfxBus, 74, t, { vel: 0.12, dur: 4 }); },
  year: (t) => { bell(sfxBus, 50, t, { vel: 0.22, dur: 6, low: true, ratios: [1, 2.0, 2.97, 4.2, 5.4] }); },
  thunder: (t) => thunder(sfxBus, t, 0.3),
  rise: (t) => { [62, 66, 69, 74, 78, 81].forEach((m, i) => bell(sfxBus, m, t + i * 0.16, { vel: 0.09, dur: 4 })); },
  pill: (t) => { noiseHit(sfxBus, t, { dur: 0.6, vel: 0.08, type: 'lowpass', freq: 500, endFreq: 1400, attack: 0.2 }); bell(sfxBus, 79, t + 0.4, { vel: 0.07, dur: 2.5 }); },
  retreat: (t) => { tone(sfxBus, 70, t, { dur: 1.2, vel: 0.3, endF: 45, wet: 0.5 }); noiseHit(sfxBus, t, { dur: 0.4, vel: 0.12, type: 'lowpass', freq: 300 }); },
  death: (t) => { bell(sfxBus, 45, t, { vel: 0.25, dur: 8, low: true, ratios: [1, 2.0, 2.97, 4.2] }); },
};

// ---------- 对外 ----------
export const audio = {
  unlock() {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (want && (!cur || cur.name !== want)) { const w = want; want = null; this.music(w); }
  },
  music(name) {
    if (!TRACKS[name]) return;
    if (!ctx || ctx.state !== 'running') { want = name; if (ctx) ctx.resume().then(() => this.unlock()).catch(() => {}); return; }
    if (cur?.name === name) return;
    cur?.stop();
    cur = startTrack(name);
  },
  sfx(name) {
    if (!ctx || mode === 'off' || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* 声音出错不影响游戏 */ }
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
