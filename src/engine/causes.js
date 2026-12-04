// Butterfly effects made visible: remember which choice left each mark,
// say so when a later scene reads it, and hint when a choice will matter.
import { evalCond } from './conditions.js';
import { renderText } from './text.js';

const indexCache = new WeakMap();

// Every flag and relation that some condition somewhere reads.
function readIndex(content) {
  let idx = indexCache.get(content);
  if (idx) return idx;
  idx = new Set();
  const walk = (c) => {
    if (!c || typeof c !== 'object') return;
    for (const k of ['all', 'any']) (c[k] ?? []).forEach(walk);
    walk(c.not);
    if (typeof c.flag === 'string') idx.add('flag:' + c.flag);
    if (typeof c.rel === 'string') idx.add('rel:' + c.rel);
  };
  for (const e of content.events ?? []) {
    walk(e.when);
    for (const l of e.loreText ?? []) walk(l.when);
    for (const o of e.options ?? []) { walk(o.when); for (const b of o.check?.bonus ?? []) walk(b.when); }
  }
  for (const list of [content.actions, content.endings, content.memories, content.epitaphs]) for (const x of list ?? []) walk(x.when);
  indexCache.set(content, idx);
  return idx;
}

// The marks a condition depends on (not past-life memories: those belong to 前世).
function keysOf(c, out = []) {
  if (!c || typeof c !== 'object') return out;
  for (const k of ['all', 'any']) (c[k] ?? []).forEach((x) => keysOf(x, out));
  if (c.not) return out;
  if (typeof c.flag === 'string') out.push('flag:' + c.flag);
  if (typeof c.rel === 'string') out.push('rel:' + c.rel);
  return out;
}

export function causeOf(state, when) {
  for (const k of keysOf(when)) { const m = state.marks?.[k]; if (m) return m; }
  return null;
}

// After a choice: remember it as the source of every mark it left, and say what will come of it.
// The note quotes the choice in 「」, so a choice already in quotes loses its own pair.
const bare = (t) => t.replace(/^[「“"](.*)[」”"]$/s, '$1');

export function recordChoice(ctx, option, effects, { auto = false } = {}) {
  const { state, content } = ctx;
  if (!option) return [];
  state.marks ??= {};
  const src = { age: state.age, turn: state.turn, text: bare(renderText(option.text, state)), h: state.history.length, ...(auto ? { auto: true } : {}) };
  const read = readIndex(content);
  const hints = [];
  const npcName = (id) => content.npcs?.find((n) => n.id === id)?.name;
  for (const e of effects ?? []) {
    if ('flag' in e && (e.set === undefined || e.set)) {
      state.marks['flag:' + e.flag] = src;
      if (read.has('flag:' + e.flag)) hints.push('这个选择，日后会有回响。');
    } else if ('rel' in e) {
      state.marks['rel:' + e.rel] = src;
      const who = npcName(e.rel);
      if (who && Math.abs(e.add) >= 5) hints.push(`${who}会记住这件事。`);
    } else if ('queue' in e) {
      state.marks['queue:' + e.queue] = src;
      hints.push('这件事，还没完。');
    }
  }
  return [...new Set(hints)].slice(0, 2);
}

// Entering a scene: note which earlier choices it echoes, for the journal.
export function noteEchoes(ctx, event) {
  const { state } = ctx;
  if (!state.marks) return;
  const touch = (m) => { if (m) m.echoed = true; };
  if (event.kind === 'chain') touch(state.marks['queue:' + event.id]);
  for (const l of event.loreText ?? []) if (evalCond(l.when, ctx)) touch(causeOf(state, l.when));
  for (const o of event.options ?? []) if (o.when && evalCond(o.when, ctx)) touch(causeOf(state, o.when));
}
