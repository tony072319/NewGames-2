import { evalCond, worldYear } from './conditions.js';

export const MAX_ACTIONS = 4;
export const DRY_STREAK = 4;
export const BIG_LUCK_TURN = 15;
export const CHRONICLE_WINDOW = 10;
const hasTag = (e, tag) => (e.tags ?? []).includes(tag);

export function realmOf(ctx) { return ctx.content.realms.find((r) => r.id === ctx.state.realm); }

export function availableActions(ctx) {
  const { state, content } = ctx;
  const need = realmOf(ctx).need;
  return content.actions
    .filter((a) => (a.id === 'breakthrough' ? need != null && state.cultivation >= need : evalCond(a.when, ctx)))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
    .slice(0, MAX_ACTIONS);
}

const inStage = (e, realm) => !e.stage || e.stage.includes(realm);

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

  const candidates = content.events.filter((e) => e.kind === 'random' && inStage(e, state.realm) &&
    (!e.actions || e.actions.includes(actionId)) && allowedByLimit(e, ctx) && evalCond(e.when, ctx));
  return rng.weighted(candidates, (e) => weightOf(e, state)) ?? content.fallbackEvent;
}
