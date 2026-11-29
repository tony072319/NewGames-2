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
  const must = content.actions.filter((a) => a.id === 'breakthrough' && ready(ctx));
  const pool = content.actions.filter((a) => a.id !== 'breakthrough' && evalCond(a.when, ctx));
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
  return w;
}

export function pickEvent(ctx, actionId) {
  const { state, content, rng } = ctx;
  if (actionId === 'breakthrough') {
    const bt = content.events.find((e) => e.kind === 'breakthrough' && inStage(e, state.realm));
    if (bt) return bt;
  }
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

  const action = content.actions.find((a) => a.id === actionId);
  const base = action ? baseOf(action) : actionId;
  const candidates = content.events.filter((e) => e.kind === 'random' && inStage(e, state.realm) &&
    (!e.actions || e.actions.includes(base)) && fitsPlace(e, action) && allowedByLimit(e, ctx) && evalCond(e.when, ctx));
  return rng.weighted(candidates, (e) => weightOf(e, state) * (preferred(e, action?.prefer) ? PREFER_BOOST : 1)) ?? content.fallbackEvent;
}

// Another chronicle set in the same year, still waiting: it happens the same day, not years later.
export function sameYearChronicle(ctx, year) {
  const { state, content } = ctx;
  return content.events.find((e) => e.kind === 'chronicle' && e.year === year && !state.seen[e.id] &&
    inStage(e, state.realm) && evalCond(e.when, ctx)) ?? null;
}
