// Background music: free tracks in audio/ (see audio/CREDITS.md), grouped by mood in
// content/music.json. The game names a mood (town, sect, calamity...) with setMood; the
// same mood keeps the music going, a new one cross-fades to a piece from its pool.
// If music.json cannot be read, the tracks below play in turn as before; if no track can
// be loaded, slow plucked notes made in code take their place.
// Effects are made in code with the Web Audio API.
// Effects: a wood tap for buttons, a chime for results, a gong for breakthroughs, a low bell for death.

const KEY = 'fangu.settings.v1';
const DEFAULTS = { music: 0.5, sfx: 0.6 };
const MUSIC_URL = 'content/music.json';
const FADE = 1.5; // seconds for a cross-fade between moods
// Used only when music.json is missing: the short guzheng loop comes back between the longer pieces.
const PLAYLIST = ['audio/wuxia-1.mp3', 'audio/lotus-pond.mp3', 'audio/wuxia-2.mp3', 'audio/wuxia-3.mp3', 'audio/lotus-pond.mp3', 'audio/wuxia-4.mp3'];
const FALLBACK = { moods: { all: PLAYLIST }, places: {}, chapters: {}, default: 'all' };
// D pentatonic (宫商角徵羽) over two octaves.
const SCALE = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88];

// Which mood fits where the player is. Death and the end of the world come first, then a
// chapter that colours everything (the night of the massacre), then the place, then the chapter.
// A chapter's music stops at the age in chapterEnds (later chapters may not be written yet,
// so the chapter number alone can stay at 1 for a whole life).
export function pickMood(config, { phase, ending, year, chapter, here, age } = {}) {
  const c = config ?? {};
  if (phase === 'dead') return c.endings?.[ending] ?? c.dead ?? c.default;
  if (c.endYear != null && year >= c.endYear && c.moods?.end) return 'end';
  let ch = chapter != null ? String(chapter) : null;
  if (ch && age != null && c.chapterEnds?.[ch] != null && age > c.chapterEnds[ch]) ch = null;
  if (ch && (c.chapterFirst ?? []).includes(ch) && c.chapters?.[ch]) return c.chapters[ch];
  return c.places?.[here] ?? (ch && c.chapters?.[ch]) ?? c.default;
}

function load(storage) {
  try { return { ...DEFAULTS, ...JSON.parse(storage?.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; }
}

export function createSound(storage = globalThis.localStorage) {
  const settings = load(storage);
  let trackBus = null;
  let ctx = null, musicBus = null, sfxBus = null, timer = null, drone = null;
  // Music plan: null while music.json is still loading.
  let config = null, mood = null, lastWhere = null;
  const turn = {}; // next index to play in each mood's pool
  const broken = new Set(); // files that failed to load
  // Two players so one can fade out while the other fades in.
  let decks = null, active = 0;
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ } };

  const ready = (typeof fetch === 'function'
    ? fetch(MUSIC_URL).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    : Promise.reject(new Error('no fetch')))
    .then((c) => (c && c.moods && Object.values(c.moods).some((l) => Array.isArray(l) && l.length) ? c : FALLBACK))
    .catch(() => FALLBACK)
    .then((c) => {
      config = c;
      if (lastWhere) mood = pickMood(config, lastWhere);
      if (!mood || !config.moods[mood]) mood = config.default in config.moods ? config.default : Object.keys(config.moods)[0];
      if (ctx && settings.music > 0) startMusic();
      return c;
    });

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
    if (typeof Audio === 'undefined') return startPlucks();
    if (!config) return; // music.json still loading; ready() starts the music
    if (allBroken()) return startPlucks();
    startTracks();
  }

  const allFiles = () => [...new Set(Object.values(config.moods).flat())];
  const allBroken = () => allFiles().every((f) => broken.has(f));

  // The next playable piece of a mood, taking the pool in turn (starting at a random place).
  function nextFile(m) {
    const pool = (config.moods[m] ?? []).filter((f) => !broken.has(f));
    const list = pool.length ? pool : allFiles().filter((f) => !broken.has(f));
    if (!list.length) return null;
    if (!(m in turn)) turn[m] = Math.floor(Math.random() * list.length);
    const f = list[turn[m] % list.length];
    turn[m] = (turn[m] + 1) % list.length;
    return f;
  }

  function makeDecks() {
    decks = [0, 1].map((i) => {
      const el = new Audio();
      el.preload = 'auto';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain);
      gain.connect(trackBus);
      const deck = { el, gain, file: null, stopAt: null };
      el.addEventListener('ended', () => { if (decks[active] === deck) playOn(); });
      el.addEventListener('error', () => {
        if (!deck.file) return;
        broken.add(deck.file);
        if (decks[active] !== deck) return;
        if (allBroken()) { stopTracks(); startPlucks(); } else playOn();
      });
      return deck;
    });
  }

  // Bring a piece in on the other deck and let the current one fade away.
  function fadeTo(file, seconds = FADE) {
    if (!file) return;
    const from = decks[active], to = decks[1 - active];
    active = 1 - active;
    const t = ctx.currentTime;
    clearTimeout(to.stopAt);
    to.file = file;
    to.el.src = file;
    to.gain.gain.cancelScheduledValues(t);
    to.gain.gain.setValueAtTime(seconds ? 0 : 1, t);
    if (seconds) to.gain.gain.linearRampToValueAtTime(1, t + seconds);
    to.el.play().catch(() => {});
    if (from.file && !from.el.paused) {
      from.gain.gain.cancelScheduledValues(t);
      from.gain.gain.setValueAtTime(from.gain.gain.value, t);
      from.gain.gain.linearRampToValueAtTime(0, t + Math.max(seconds, 0.05));
      clearTimeout(from.stopAt);
      from.stopAt = setTimeout(() => { if (decks[1 - active] === from) from.el.pause(); }, (Math.max(seconds, 0.05) + 0.1) * 1000);
    }
  }

  // A piece ended (or failed): the next one of the same mood follows on.
  function playOn() {
    const file = nextFile(mood);
    const deck = decks[active];
    if (!file) return;
    if (file === deck.file && !broken.has(file)) { deck.el.currentTime = 0; deck.el.play().catch(() => {}); return; }
    fadeTo(file, 0);
  }

  function startTracks() {
    if (!decks) makeDecks();
    const deck = decks[active];
    if (deck.file) { if (deck.el.paused) deck.el.play().catch(() => {}); return; }
    fadeTo(nextFile(mood), FADE);
  }

  function stopTracks() {
    for (const d of decks ?? []) { clearTimeout(d.stopAt); d.el.pause(); }
  }

  // Change the music's mood. The same mood (or a piece that also belongs to the new mood)
  // keeps playing; anything else cross-fades.
  function setMood(next) {
    if (!next || next === mood) return;
    if (config && !config.moods[next]) return;
    mood = next;
    if (!config || !ctx || !decks || settings.music <= 0) return;
    const deck = decks[active];
    if (deck.file && (config.moods[mood] ?? []).includes(deck.file) && !deck.el.paused) return;
    fadeTo(nextFile(mood), FADE);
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
    stopTracks();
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
    get mood() { return mood; },
    // Resolves with the music plan once content/music.json is read (or the built-in list).
    ready,
    setMood,
    // The mood for where the player is: { phase, ending, year, chapter, here }.
    moodFor(where) { lastWhere = where; return pickMood(config, where); },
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
