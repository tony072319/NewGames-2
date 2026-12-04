// Facade over the engine: phases, persistence, export/import.
import { createRng } from './rng.js';
import { REALM_ORDER, ATTR_KEYS } from './conditions.js';
import { drawTalents, newLife } from './setup.js';
import { availableActions } from './select.js';
import { noteMentions } from './mentions.js';
import * as life from './life.js';
import { newMeta, isValidMeta, ending as endingOf, reincarnate as reincarnateOf } from './meta.js';

export const META_KEY = 'fangu.meta.v1';
export const LIFE_KEY = 'fangu.life.v1';
const LIFE_PHASES = ['action', 'event', 'result', 'dead'];
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const num = Number.isFinite;
const str = (v) => typeof v === 'string';
const mapOf = (o, ok) => isObj(o) && Object.values(o).every(ok);

function isValidLife(s, content) {
  if (!isObj(s) || !LIFE_PHASES.includes(s.phase) || !REALM_ORDER.includes(s.realm)) return false;
  if (!isObj(s.attrs) || !ATTR_KEYS.every((k) => num(s.attrs[k]))) return false;
  if (!['age', 'turn', 'lifespan', 'cultivation', 'stones', 'lifeNo', 'rngState', 'startYear', 'dryStreak'].every((k) => num(s[k]))) return false;
  if (!str(s.name) || s.name.length > 20 || !['m', 'f'].includes(s.gender)) return false;
  if (!(s.origin === null || str(s.origin)) || typeof s.bigLuck !== 'boolean') return false;
  if (![s.items, s.talents, s.queue, s.history].every(Array.isArray)) return false;
  if (!s.items.every(str) || !s.talents.every(str)) return false;
  if (!s.queue.every((q) => isObj(q) && str(q.event) && num(q.due))) return false;
  if (!s.history.every((h) => isObj(h) && num(h.turn) && num(h.age) && str(h.event) && str(h.option) && str(h.result))) return false;
  if (s.met != null && !mapOf(s.met, (v) => v === true)) return false;
  if (s.places != null && !mapOf(s.places, (v) => v === true)) return false;
  if (s.here != null && !str(s.here)) return false;
  if (s.goal != null && !str(s.goal)) return false;
  if (s.chapter != null && !num(s.chapter)) return false;
  if (s.marks != null && !mapOf(s.marks, (m) => isObj(m) && num(m.age) && str(m.text))) return false;
  if (!mapOf(s.flags, (v) => typeof v === 'boolean' || num(v))) return false;
  if (!mapOf(s.relations, num) || !mapOf(s.seen, num)) return false;
  if (!(s.pendingDeath == null || str(s.pendingDeath)) || !(s.death == null || str(s.death))) return false;
  if (s.current != null && !(isObj(s.current) && str(s.current.event))) return false;
  if (s.phase === 'event' || s.phase === 'result') {
    if (!s.current || !content.eventById.has(s.current.event)) return false;
    if (s.phase === 'result' && !str(s.current.resultText)) return false;
  }
  if (s.phase === 'dead' && !str(s.death)) return false;
  return true;
}

function encode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function decode(text) {
  const bin = atob(String(text).trim());
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
}

// Saves from before people and places were tracked: rebuild both from what this life has seen.
function backfill(s, content) {
  if (s.met && s.places) return;
  s.met = {}; s.places = { p0: true };
  const c = { state: s, content };
  for (const id of Object.keys(s.seen)) noteMentions(c, content.eventById.get(id)?.text);
}

export function createGame({ content, storage, seed }) {
  const safe = (fn, fallback = null) => { try { return fn(); } catch { return fallback; } };
  const read = (key) => safe(() => JSON.parse(storage.get(key)));

  let meta = read(META_KEY);
  if (!isValidMeta(meta)) meta = newMeta();
  let state = read(LIFE_KEY);
  if (!isValidLife(state, content)) { state = null; safe(() => storage.remove(LIFE_KEY)); }
  if (state) backfill(state, content);
  let rng = state ? createRng(0, state.rngState) : null;
  let setupRng = null;
  let drawn = null;
  let phase = state ? state.phase : 'title';
  // The seed is fixed per save, so reloading or backing out cannot reroll a talent draw.
  const pinSeed = () => { if (!Number.isInteger(meta.seed)) meta.seed = seed >>> 0; };
  pinSeed();

  const ctx = () => ({ state, meta, content, realms: content.realms, rng });
  function persist() {
    if (state) state.rngState = rng.getState();
    safe(() => storage.set(META_KEY, JSON.stringify(meta)));
    if (state) safe(() => storage.set(LIFE_KEY, JSON.stringify(state)));
    else safe(() => storage.remove(LIFE_KEY));
  }
  // Runs one engine step; any error rolls memory back to how it was.
  function step(fn) {
    if (!state) return false;
    const before = { state: structuredClone(state), meta: structuredClone(meta), rng: rng.getState() };
    let ok = false;
    try { ok = fn(ctx()); } catch { ok = false; }
    if (ok) { phase = state.phase; persist(); return true; }
    state = before.state; meta = before.meta; rng = createRng(0, before.rng);
    return false;
  }

  return {
    get phase() { return phase; },
    get meta() { return meta; },
    get state() { return state; },
    get content() { return content; },
    hasSave: () => state !== null,
    resume() { if (state) phase = state.phase; return state !== null; },
    toTitle() { phase = 'title'; drawn = null; setupRng = null; },
    startSetup() {
      setupRng = createRng(meta.seed + meta.lives);
      drawn = drawTalents(content, setupRng);
      phase = 'setup';
      safe(() => storage.set(META_KEY, JSON.stringify(meta)));
      return [...drawn];
    },
    begin(choice) {
      if (phase !== 'setup') throw new Error('not in setup');
      if (!Array.isArray(choice.talents) || !choice.talents.every((t) => drawn.includes(t))) {
        throw new Error('talents must be 3 of the drawn 10');
      }
      state = newLife(content, meta, setupRng, choice);
      rng = setupRng; setupRng = null; drawn = null;
      life.startTurn(ctx());
      life.settleAfterStart(ctx());
      phase = state.phase;
      persist();
    },
    actions: () => (state && phase === 'action' ? availableActions(ctx()) : []),
    act: (id) => phase === 'action' && step((c) => life.pursue(c, id)),
    view: () => (state && phase === 'event' ? life.eventView(ctx()) : null),
    // Unfinished business: follow-ups still waiting, and the choice that set each going.
    pending: () => (state ? state.queue.map((q) => state.marks?.['queue:' + q.event]).filter(Boolean).map((m) => ({ age: m.age, text: m.text })) : []),
    result: () => (state && phase === 'result' ? { text: state.current.resultText, key: state.current.resultKey, check: state.current.check ?? null, hints: state.current.hints ?? [], changes: state.current.changes ?? [] } : null),
    choose: (id) => phase === 'event' && step((c) => life.choose(c, id)),
    next: () => phase === 'result' && step((c) => life.proceed(c)),
    autoLog: () => state?.autoLog ?? [],
    ending: () => (state && phase === 'dead' ? endingOf(ctx()) : null),
    reincarnate(carry) {
      if (phase !== 'dead') throw new Error('not dead');
      reincarnateOf(ctx(), carry);
      state = null; rng = null; phase = 'title';
      persist();
    },
    // Start over completely: every past life, all memories from past lives and the codex are wiped.
    resetAll() {
      meta = newMeta(); pinSeed();
      state = null; rng = null; drawn = null; setupRng = null; phase = 'title';
      persist();
    },
    exportSave() {
      if (state) state.rngState = rng.getState();
      return encode({ meta, life: state });
    },
    importSave(text) {
      const data = safe(() => decode(text));
      if (!isObj(data) || !isValidMeta(data.meta)) return false;
      if (data.life !== null && data.life !== undefined && !isValidLife(data.life, content)) return false;
      meta = data.meta;
      pinSeed();
      state = data.life ?? null;
      if (state) backfill(state, content);
      rng = state ? createRng(0, state.rngState) : null;
      drawn = null; setupRng = null;
      phase = state ? state.phase : 'title';
      persist();
      return true;
    },
  };
}
