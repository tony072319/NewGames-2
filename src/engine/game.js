// Facade over the engine: phases, persistence, export/import.
import { createRng } from './rng.js';
import { REALM_ORDER, ATTR_KEYS } from './conditions.js';
import { drawTalents, newLife } from './setup.js';
import { availableActions } from './select.js';
import * as life from './life.js';
import { newMeta, isValidMeta, ending as endingOf, reincarnate as reincarnateOf } from './meta.js';

export const META_KEY = 'fangu.meta.v1';
export const LIFE_KEY = 'fangu.life.v1';
const LIFE_PHASES = ['action', 'event', 'result', 'dead'];
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function isValidLife(s, content) {
  if (!isObj(s) || !LIFE_PHASES.includes(s.phase) || !REALM_ORDER.includes(s.realm)) return false;
  if (!isObj(s.attrs) || !ATTR_KEYS.every((k) => typeof s.attrs[k] === 'number')) return false;
  if (!['age', 'turn', 'lifespan', 'cultivation', 'stones', 'lifeNo', 'rngState', 'startYear', 'dryStreak'].every((k) => typeof s[k] === 'number')) return false;
  if (![s.items, s.talents, s.queue, s.history].every(Array.isArray)) return false;
  if (![s.flags, s.relations, s.seen].every(isObj)) return false;
  if (typeof s.name !== 'string' || !['m', 'f'].includes(s.gender)) return false;
  if (s.phase === 'event' || s.phase === 'result') {
    if (!isObj(s.current) || !content.eventById.has(s.current.event)) return false;
  }
  if (s.phase === 'dead' && typeof s.death !== 'string') return false;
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

export function createGame({ content, storage, seed }) {
  const safe = (fn, fallback = null) => { try { return fn(); } catch { return fallback; } };
  const read = (key) => safe(() => JSON.parse(storage.get(key)));

  let meta = read(META_KEY);
  if (!isValidMeta(meta)) meta = newMeta();
  let state = read(LIFE_KEY);
  if (!isValidLife(state, content)) { state = null; safe(() => storage.remove(LIFE_KEY)); }
  let rng = state ? createRng(0, state.rngState) : null;
  let drawn = null;
  let phase = state ? state.phase : 'title';

  const ctx = () => ({ state, meta, content, realms: content.realms, rng });
  function persist() {
    if (state) state.rngState = rng.getState();
    safe(() => storage.set(META_KEY, JSON.stringify(meta)));
    if (state) safe(() => storage.set(LIFE_KEY, JSON.stringify(state)));
    else safe(() => storage.remove(LIFE_KEY));
  }
  function step(fn) {
    if (!state) return false;
    const ok = fn(ctx());
    if (ok) { phase = state.phase; persist(); }
    return ok;
  }

  return {
    get phase() { return phase; },
    get meta() { return meta; },
    get state() { return state; },
    get content() { return content; },
    hasSave: () => state !== null,
    resume() { if (state) phase = state.phase; return state !== null; },
    toTitle() { phase = 'title'; drawn = null; },
    startSetup() {
      rng = createRng(seed + meta.lives);
      state = null;
      drawn = drawTalents(content, rng);
      phase = 'setup';
      return [...drawn];
    },
    begin(choice) {
      if (phase !== 'setup') throw new Error('not in setup');
      if (!Array.isArray(choice.talents) || !choice.talents.every((t) => drawn.includes(t))) {
        throw new Error('talents must be 3 of the drawn 10');
      }
      state = newLife(content, meta, rng, choice);
      drawn = null;
      phase = state.phase;
      persist();
    },
    actions: () => (state && phase === 'action' ? availableActions(ctx()) : []),
    act: (id) => phase === 'action' && step((c) => life.act(c, id)),
    view: () => (state && phase === 'event' ? life.eventView(ctx()) : null),
    result: () => (state && phase === 'result' ? { text: state.current.resultText, key: state.current.resultKey } : null),
    choose: (id) => phase === 'event' && step((c) => life.choose(c, id)),
    next: () => phase === 'result' && step((c) => life.next(c)),
    ending: () => (state && phase === 'dead' ? endingOf(ctx()) : null),
    reincarnate(carry) {
      if (phase !== 'dead') throw new Error('not dead');
      reincarnateOf(ctx(), carry);
      state = null; rng = null; phase = 'title';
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
      state = data.life ?? null;
      rng = state ? createRng(0, state.rngState) : null;
      drawn = null;
      phase = state ? state.phase : 'title';
      persist();
      return true;
    },
  };
}
