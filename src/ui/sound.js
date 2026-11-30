// Background music: free tracks in audio/ (see audio/CREDITS.md), played in turn.
// If they cannot be loaded, slow plucked notes made in code take their place.
// Effects are made in code with the Web Audio API.
// Effects: a wood tap for buttons, a chime for results, a gong for breakthroughs, a low bell for death.

const KEY = 'fangu.settings.v1';
const DEFAULTS = { music: 0.5, sfx: 0.6 };
// The short guzheng loop comes back between the longer pieces.
const PLAYLIST = ['audio/wuxia-1.mp3', 'audio/lotus-pond.mp3', 'audio/wuxia-2.mp3', 'audio/wuxia-3.mp3', 'audio/lotus-pond.mp3', 'audio/wuxia-4.mp3'];
// D pentatonic (宫商角徵羽) over two octaves.
const SCALE = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88];

function load(storage) {
  try { return { ...DEFAULTS, ...JSON.parse(storage?.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; }
}

export function createSound(storage = globalThis.localStorage) {
  const settings = load(storage);
  let trackBus = null;
  let ctx = null, musicBus = null, sfxBus = null, timer = null, drone = null;
  let player = null, track = Math.floor(Math.random() * PLAYLIST.length), failed = 0;
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ } };

  function init() {
    if (ctx) return true;
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = ctx.createGain();
    master.connect(ctx.destination);
    // A soft echo gives the plucks some room.
    const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.42;
    const feedback = ctx.createGain(); feedback.gain.value = 0.32;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200;
    delay.connect(feedback); feedback.connect(tone); tone.connect(delay); delay.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master); musicBus.connect(delay);
    // Recorded music goes straight out, not through the echo meant for the plucks.
    trackBus = ctx.createGain(); trackBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    apply();
    return true;
  }

  function apply() {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(settings.music * 0.5, t, 0.1);
    trackBus.gain.setTargetAtTime(settings.music * 0.9, t, 0.1);
    sfxBus.gain.setTargetAtTime(settings.sfx * 0.6, t, 0.05);
    if (settings.music > 0) startMusic(); else stopMusic();
  }

  function pluck(freq, when, bus, { decay = 2.6, level = 0.22, bright = 1 } = {}) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(level, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 6 * bright, when);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.5, when + decay * 0.6);
    for (const [mul, type, amp] of [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq * mul;
      const a = ctx.createGain(); a.gain.value = amp;
      o.connect(a); a.connect(lp); o.start(when); o.stop(when + decay + 0.05);
    }
    lp.connect(g); g.connect(bus);
  }

  function startMusic() {
    if (!ctx) return;
    if (failed < PLAYLIST.length && typeof Audio !== 'undefined') return startTracks();
    startPlucks();
  }

  function startTracks() {
    if (player) { if (player.paused) player.play().catch(() => {}); return; }
    player = new Audio();
    player.preload = 'auto';
    ctx.createMediaElementSource(player).connect(trackBus);
    const next = () => { track = (track + 1) % PLAYLIST.length; player.src = PLAYLIST[track]; player.play().catch(() => {}); };
    player.addEventListener('ended', next);
    player.addEventListener('error', () => {
      failed += 1;
      if (failed >= PLAYLIST.length) { player.pause(); startPlucks(); } else next();
    });
    player.src = PLAYLIST[track];
    player.play().catch(() => {});
  }

  function startPlucks() {
    if (timer || !ctx) return;
    drone = [73.42, 110.0].map((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      g.gain.setTargetAtTime(i ? 0.03 : 0.05, ctx.currentTime, 3);
      o.connect(g); g.connect(musicBus); o.start();
      return { o, g };
    });
    let last = 4;
    const tick = () => {
      // Wander the scale in small steps; now and then a two-note phrase.
      last = Math.max(0, Math.min(SCALE.length - 1, last + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
      const t = ctx.currentTime + 0.05;
      pluck(SCALE[last], t, musicBus, { level: 0.16 + Math.random() * 0.08 });
      if (Math.random() < 0.3) pluck(SCALE[Math.max(0, last - 2)], t + 0.35, musicBus, { level: 0.1 });
      timer = setTimeout(tick, 1800 + Math.random() * 2600);
    };
    timer = setTimeout(tick, 400);
  }

  function stopMusic() {
    player?.pause();
    clearTimeout(timer); timer = null;
    for (const d of drone ?? []) { d.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); d.o.stop(ctx.currentTime + 2); }
    drone = null;
  }

  const EFFECTS = {
    tap: () => pluck(880, ctx.currentTime, sfxBus, { decay: 0.12, level: 0.25, bright: 0.5 }),
    chime: () => { const t = ctx.currentTime; pluck(587.33, t, sfxBus, { decay: 1.2, level: 0.18 }); pluck(880, t + 0.12, sfxBus, { decay: 1.4, level: 0.14 }); },
    gong: () => { const t = ctx.currentTime; for (const [f, l] of [[98, 0.35], [196.5, 0.15], [294, 0.08], [412, 0.05]]) pluck(f, t, sfxBus, { decay: 4.5, level: l, bright: 0.6 }); },
    bell: () => { const t = ctx.currentTime; pluck(73.42, t, sfxBus, { decay: 5, level: 0.4, bright: 0.4 }); pluck(110, t + 0.02, sfxBus, { decay: 4, level: 0.15, bright: 0.4 }); },
  };

  return {
    get settings() { return { ...settings }; },
    // Browsers only allow sound after the player has touched the page.
    wake() { if (init() && ctx.state === 'suspended') ctx.resume(); },
    play(name) { if (!ctx || settings.sfx <= 0) return; try { EFFECTS[name]?.(); } catch { /* ignore */ } },
    set(kind, value) {
      if (!(kind in DEFAULTS)) return;
      settings[kind] = Math.max(0, Math.min(1, Number(value) || 0));
      save(); apply();
    },
  };
}
