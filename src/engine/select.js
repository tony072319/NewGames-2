import { evalCond, worldYear } from './conditions.js';

export const MAX_ACTIONS = 4;
export const DRY_STREAK = 4;
export const BIG_LUCK_TURN = 15;
export const CHRONICLE_WINDOW = 10;
export const REPEAT_PENALTY = 0.3;
export const PREFER_BOOST = 8;
const hasTag = (e, tag) => (e.tags ?? []).includes(tag);

export function realmOf(ctx) { return ctx.content.realms.find((r) => r.id === ctx.state.realm); }

const ready = (ctx) => { const need = realmOf(ctx).need; return need != null && ctx.state.cultivation >= need; };
const baseOf = (action) => action.base ?? action.id;

// Chooses this turn's actions: breakthrough when ready, otherwise a rotating
// selection of what the situation allows, always with a way to cultivate.
function offerActions(ctx) {
  const { state, content, rng } = ctx;
  const last = state.lastOffered ?? [];
  // What the player has been doing stays on offer, so carrying on is one tap.
  const must = content.actions.filter((a) => (a.id === 'breakthrough' && ready(ctx)) ||
    (a.id === state.stance && a.id !== 'breakthrough' && evalCond(a.when, ctx)));
  const pool = content.actions.filter((a) => a.id !== 'breakthrough' && !must.includes(a) && evalCond(a.when, ctx));
  const weight = (a) => (a.weight ?? 10) * (last.includes(a.id) ? REPEAT_PENALTY : 1);
  const picks = [];
  const room = MAX_ACTIONS - must.length;
  const rest = [...pool];
  while (picks.length < room && rest.length) {
    const a = rng.weighted(rest, weight) ?? rest[0];
    picks.push(a);
    rest.splice(rest.indexOf(a), 1);
  }
  const sits = pool.filter((a) => baseOf(a) === 'cultivate');
  if (sits.length && !picks.some((a) => baseOf(a) === 'cultivate')) {
    picks[picks.length - 1] = rng.weighted(sits, weight) ?? sits[0];
  }
  const order = (a) => content.actions.indexOf(a);
  state.offered = [...must, ...picks.sort((x, y) => order(x) - order(y))].map((a) => a.id);
  state.lastOffered = state.offered;
}

export function availableActions(ctx) {
  const { state, content } = ctx;
  if (!state.offered) offerActions(ctx);
  return state.offered.map((id) => content.actions.find((a) => a.id === id)).filter(Boolean);
}

function preferred(e, prefer) {
  if (!prefer) return false;
  return (prefer.npc && (e.about ?? []).includes(prefer.npc)) || (prefer.prefix && e.id.startsWith(prefer.prefix)) ||
    (prefer.tag && hasTag(e, prefer.tag)) || false;
}

const inStage = (e, realm) => !e.stage || e.stage.includes(realm);
// An event set in a particular place only happens when the action takes you there.
const fitsPlace = (e, action) => !e.at || Boolean(action?.at?.some((p) => e.at.includes(p)));

function allowedByLimit(e, ctx) {
  const limit = e.limit ?? 'life';
  if (limit === 'repeat') return true;
  if (limit === 'ever') return !ctx.meta.everSeen[e.id];
  return !ctx.state.seen[e.id];
}

function weightOf(e, state) {
  let w = e.weight ?? 10;
  if (state.dryStreak >= DRY_STREAK && (hasTag(e, '机缘') || hasTag(e, '大机缘'))) w *= 3;
  if (state.turn >= BIG_LUCK_TURN && !state.bigLuck && hasTag(e, '大机缘')) w *= 10;
  // A repeatable everyday event wears thin: each time it has happened this life halves its chance.
  if ((e.limit ?? 'life') === 'repeat') w *= 0.5 ** (state.seen[e.id] ?? 0);
  return w;
}

// What has come due by itself this turn: the year's chronicle, or a follow-up whose time has come.
// These happen at the start of a turn, before the player chooses what to do.
export function dueEvent(ctx) {
  const { state, content } = ctx;
  const year = worldYear(state);
  const chronicle = content.events
    .filter((e) => e.kind === 'chronicle' && e.year <= year && year <= (e.until ?? e.year + CHRONICLE_WINDOW) &&
      !state.seen[e.id] && inStage(e, state.realm) && evalCond(e.when, ctx))
    .sort((a, b) => a.year - b.year)[0];
  if (chronicle) return chronicle;
  const due = state.queue.filter((q) => q.due <= state.turn && content.eventById.has(q.event))
    .sort((a, b) => a.due - b.due)[0];
  if (due) {
    state.queue.splice(state.queue.indexOf(due), 1);
    return content.eventById.get(due.event);
  }
  return null;
}

export const PLACE_BOOST = 2;
export const RECENT_REPEAT = 0.1;
export const ANYWHERE_DAMP = 0.4;
export const THREAD_BOOST = 3;
export const THREAD_TURNS = 4;
const readsOf = new WeakMap();
// The marks an event's own condition reads.
function marksRead(e) {
  if (readsOf.has(e)) return readsOf.get(e);
  const out = [];
  const walk = (c) => {
    if (!c || typeof c !== 'object') return;
    for (const k of ['all', 'any']) (c[k] ?? []).forEach(walk);
    walk(c.not);
    if (typeof c.flag === 'string') out.push('flag:' + c.flag);
    if (typeof c.rel === 'string') out.push('rel:' + c.rel);
  };
  walk(e.when);
  readsOf.set(e, out);
  return out;
}

// Keep a story going: people met in the last few scenes, and choices made lately,
// make the events that follow them up more likely than a stranger's.
function threadWeight(e, state) {
  let w = 1;
  const recent = state.recent ?? [];
  if ((e.about ?? []).some((id) => recent.includes(id))) w *= THREAD_BOOST;
  const fresh = (k) => { const m = state.marks?.[k]; return m && m.turn != null && state.turn - m.turn <= THREAD_TURNS; };
  if (marksRead(e).some(fresh)) w *= THREAD_BOOST;
  return w;
}

export function pickEvent(ctx, actionId) {
  const { state, content, rng } = ctx;
  if (actionId === 'breakthrough') {
    const bt = content.events.find((e) => e.kind === 'breakthrough' && inStage(e, state.realm));
    if (bt) return bt;
  }
  const action = content.actions.find((a) => a.id === actionId);
  const base = action ? baseOf(action) : actionId;
  const candidates = content.events.filter((e) => e.kind === 'random' && inStage(e, state.realm) &&
    (!e.actions || e.actions.includes(base)) && fitsPlace(e, action) && allowedByLimit(e, ctx) && evalCond(e.when, ctx));
  // While a rewritten chapter is playing, its everyday events come from its own pool only,
  // so stories written for another stretch of life cannot cut in.
  const chapter = (content.chapters ?? []).find((c) => c.n === state.chapter);
  if (chapter?.pool && (chapter.until == null || worldYear(state) <= chapter.until)) {
    const own = candidates.filter((e) => e.id.startsWith(chapter.pool));
    candidates.length = 0;
    candidates.push(...own);
  }
  const placeFit = (e) => (e.at && action?.at ? PLACE_BOOST : (!e.at && !e.actions && action?.at ? ANYWHERE_DAMP : 1));
  // The same everyday event right after itself reads like a stuck record.
  const recentPenalty = (e) => ((state.recentEvents ?? []).includes(e.id) ? RECENT_REPEAT : 1);
  return rng.weighted(candidates, (e) => weightOf(e, state) * placeFit(e) * threadWeight(e, state) * recentPenalty(e) *
    (preferred(e, action?.prefer) ? PREFER_BOOST : 1)) ?? content.fallbackEvent;
}

// Another chronicle set in the same year, still waiting: it happens the same day, not years later.
export function sameYearChronicle(ctx, year) {
  const { state, content } = ctx;
  return content.events.find((e) => e.kind === 'chronicle' && e.year === year && !state.seen[e.id] &&
    inStage(e, state.realm) && evalCond(e.when, ctx)) ?? null;
}
