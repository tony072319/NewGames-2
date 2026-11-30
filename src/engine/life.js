// Turn state machine: action -> event -> result -> (action | dead).
import { evalCond } from './conditions.js';
import { applyEffects } from './effects.js';
import { checkChance, rollDetail, chanceLabel, checkBreakdown } from './checks.js';
import { renderText } from './text.js';
import { LABELS, ATTR_NAMES } from './labels.js';
import { availableActions, pickEvent, realmOf, sameYearChronicle, dueEvent } from './select.js';
import { summarize } from './changes.js';
import { noteMentions } from './mentions.js';
import { recordChoice, noteEchoes, causeOf } from './causes.js';

export const ADULT_AGE = 18;
const CONTINUE = '_continue';
const hasTag = (e, tag) => (e.tags ?? []).includes(tag);

function outcomesOf(option) {
  return option.check ? Object.values(option.outcomes) : [option.outcome];
}
export function isRisky(option) {
  return Boolean(option.risk) || outcomesOf(option).some((o) => (o?.effects ?? []).some((e) => 'die' in e));
}

// How a later scene names its cause: a choice at some age, or what you were born with.
const brief = (m) => (m ? { age: m.age, text: m.text, say: m.born ? `你的${m.text}` : `你 ${m.age} 岁时「${m.text}」` } : null);

function mentionsLore(c) {
  if (!c || typeof c !== 'object') return false;
  return 'lore' in c || ['all', 'any'].some((k) => (c[k] ?? []).some(mentionsLore)) || mentionsLore(c.not);
}

const RECENT_MAX = 6;
// The people in the last few scenes: their stories are the ones to carry on.
function rememberPeople(state, event) {
  state.recent = [...(event.about ?? []), ...(state.recent ?? [])].filter((x, i, a) => a.indexOf(x) === i).slice(0, RECENT_MAX);
}

// Start of a turn: anything that has come due happens first; then the player chooses.
export function startTurn(ctx) {
  const { state } = ctx;
  const event = dueEvent(ctx);
  state.current = null;
  state.offered = null;
  if (!event) { state.phase = 'action'; return; }
  enter(ctx, event);
  rememberPeople(state, event);
  state.current = { event: event.id, prelude: true, ...(event.kind === 'chronicle' ? { chronicleYear: event.year } : {}) };
  state.phase = 'event';
}

function currentEvent(ctx) { return ctx.content.eventById.get(ctx.state.current.event); }
function visibleOptions(ctx, event) { return event.options.filter((o) => evalCond(o.when, ctx)); }

export function act(ctx, actionId) {
  const { state, meta } = ctx;
  if (state.phase !== 'action') return false;
  const action = availableActions(ctx).find((a) => a.id === actionId);
  if (!action) return false;
  const before = structuredClone(state);
  const metaBefore = structuredClone(meta);
  applyEffects(action.effects, ctx);
  const actionChanges = summarize(before, state, metaBefore, meta, ctx.content);
  const event = pickEvent(ctx, actionId);
  state.seen[event.id] = (state.seen[event.id] ?? 0) + 1;
  meta.everSeen[event.id] = true;
  meta.codex.events[event.id] = true;
  const lucky = hasTag(event, '机缘') || hasTag(event, '大机缘');
  state.dryStreak = lucky ? 0 : state.dryStreak + 1;
  if (hasTag(event, '大机缘')) state.bigLuck = true;
  const found = noteMentions(ctx, event.text);
  if (found.places.length) state.here = found.places[0];
  noteEchoes(ctx, event);
  // A chronicle or a follow-up can cut in front of what the player set out to do.
  rememberPeople(state, event);
  state.current = { event: event.id, actionChanges, action: actionId };
  state.phase = 'event';
  return true;
}

function enter(ctx, event) {
  const { state, meta } = ctx;
  state.seen[event.id] = (state.seen[event.id] ?? 0) + 1;
  meta.everSeen[event.id] = true;
  meta.codex.events[event.id] = true;
  const found = noteMentions(ctx, event.text);
  if (found.places.length) state.here = found.places[0];
  noteEchoes(ctx, event);
}

export function eventView(ctx) {
  const { state } = ctx;
  const event = currentEvent(ctx);
  const body = renderText(event.text, state);
  // Paragraphs that only appear because of an earlier life (前世) or an earlier choice (前因).
  const echoes = (event.loreText ?? []).filter((l) => evalCond(l.when, ctx))
    .map((l) => ({ text: renderText(l.text, state), past: mentionsLore(l.when), cause: mentionsLore(l.when) ? null : brief(causeOf(state, l.when)) }));
  const parts = [body, ...echoes.map((x) => x.text)];
  const options = visibleOptions(ctx, event).map((o) => ({
    id: o.id,
    text: renderText(o.text, state),
    risk: isRisky(o),
    lore: Boolean(o.lore),
    chanceLabel: o.check ? `${chanceLabel(checkChance(o.check, ctx))} · 看${ATTR_NAMES[o.check.attr] ?? ''}` : null,
    breakdown: o.check ? checkBreakdown(o.check, ctx) : null,
    cause: o.when && !o.lore ? brief(causeOf(state, o.when)) : null,
  }));
  if (options.length === 0) options.push({ id: CONTINUE, text: LABELS.continue, risk: false, lore: false, chanceLabel: null });
  const cause = event.kind === 'chain' ? brief(state.marks?.['queue:' + event.id]) : null;
  return { text: parts.join('\n'), body, echoes, options, cause };
}

export function choose(ctx, optionId) {
  const { state, rng } = ctx;
  if (state.phase !== 'event') return false;
  const visible = visibleOptions(ctx, currentEvent(ctx));
  let key = 'done';
  let outcome = { text: '', effects: [] };
  if (visible.length === 0) {
    if (optionId !== CONTINUE) return false;
  } else {
    const option = visible.find((o) => o.id === optionId);
    if (!option) return false;
    if (option.check) {
      const d = rollDetail(option.check, option.outcomes, ctx, rng);
      key = d.key;
      outcome = option.outcomes[key];
      state.current.check = { attr: option.check.attr, key, roll: d.roll, chance: d.chance, mods: checkBreakdown(option.check, ctx).mods };
    } else {
      outcome = option.outcome;
    }
  }
  const before = structuredClone(state);
  const metaBefore = structuredClone(ctx.meta);
  applyEffects(outcome.effects, ctx);
  noteMentions(ctx, outcome.text);
  const chosen = visible.find((o) => o.id === optionId);
  state.current.hints = recordChoice(ctx, chosen, outcome.effects);
  state.current.changes = summarize(before, state, metaBefore, ctx.meta, ctx.content);
  state.current.then = outcome.then && ctx.content.eventById.has(outcome.then) ? outcome.then : null;
  state.current.option = optionId;
  state.current.resultKey = key;
  state.current.resultText = renderText(outcome.text, state);
  state.history.push({ turn: state.turn, age: state.age, event: state.current.event, option: optionId, result: key, ...(state.current.action ? { action: state.current.action } : {}) });
  state.phase = 'result';
  return true;
}

export function next(ctx) {
  const { state } = ctx;
  if (state.phase !== 'result') return false;
  // A scene continues in the same moment: no time passes between its beats.
  const year = state.current.chronicleYear;
  if (state.current.then && !state.pendingDeath) {
    const event = ctx.content.eventById.get(state.current.then);
    enter(ctx, event);
    state.current = { event: event.id, prelude: state.current.prelude, ...(year != null ? { chronicleYear: year } : {}) };
    state.phase = 'event';
    return true;
  }
  const twin = year != null && !state.pendingDeath ? sameYearChronicle(ctx, year) : null;
  if (twin) {
    enter(ctx, twin);
    state.current = { event: twin.id, prelude: state.current.prelude, chronicleYear: year };
    state.phase = 'event';
    return true;
  }
  // What came looking for you has passed; now you choose what to do with this stretch of time.
  if (state.current.prelude && !state.pendingDeath) {
    startTurn(ctx);
    return true;
  }
  state.turn += 1;
  state.age += state.age < ADULT_AGE ? 1 : realmOf(ctx).yearsPerTurn;
  const cause = state.pendingDeath ?? (state.age >= state.lifespan ? 'oldage' : null);
  if (cause) {
    state.death = cause;
    state.phase = 'dead';
  } else {
    startTurn(ctx);
  }
  return true;
}
