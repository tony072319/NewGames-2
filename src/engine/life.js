// Turn state machine: action -> event -> result -> (action | dead).
import { evalCond, worldYear } from './conditions.js';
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
export const HEAVY_LIFESPAN = -10;
// Risky: a way to die, or to lose ten years or more of life.
export function isRisky(option) {
  return Boolean(option.risk) || outcomesOf(option).some((o) => (o?.effects ?? []).some((e) =>
    'die' in e || (e.stat === 'lifespan' && e.add <= HEAVY_LIFESPAN)));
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
export const SECT_FALLS = 1047;
export function startTurn(ctx) {
  const { state } = ctx;
  // After the winter-solstice night of 1046 there is no 青云门 to belong to, unless the
  // traitor's family was saved and the night never came.
  if (worldYear(state) >= SECT_FALLS && state.flags.sect_disciple && !state.flags.left_sect && !state.flags.f_family_saved) {
    state.flags.left_sect = true;
    state.flags.sect_fallen = true;
  }
  const event = dueEvent(ctx);
  state.current = null;
  state.offered = null;
  if (!event) { state.phase = 'action'; return; }
  enter(ctx, event);
  rememberPeople(state, event);
  state.current = { event: event.id, prelude: true, major: isMajor(ctx, event), ...(event.kind === 'chronicle' ? { chronicleYear: event.year } : {}) };
  markChapter(state, event);
  state.phase = 'event';
}

// An event that opens a chapter puts the chapter's title above it, once per life.
function markChapter(state, event) {
  if (event.chapter && (state.chapter ?? 0) < event.chapter) {
    state.chapter = event.chapter;
    state.current.chapterStart = event.chapter;
  }
}

function currentEvent(ctx) { return ctx.content.eventById.get(ctx.state.current.event); }
function visibleOptions(ctx, event) { return event.options.filter((o) => evalCond(o.when, ctx)); }

// The player picks how to spend the coming years. Everyday events then play out by
// themselves (a line each in the log) until something that matters needs a decision.
export function act(ctx, actionId) {
  const { state } = ctx;
  if (state.phase !== 'action') return false;
  const action = availableActions(ctx).find((a) => a.id === actionId);
  if (!action) return false;
  doAct(ctx, action);
  return true;
}

// The way the game is played: pick a pursuit, let everyday events run, stop where it matters.
export function pursue(ctx, actionId) {
  const { state } = ctx;
  if (state.phase !== 'action') return false;
  state.stance = actionId;
  state.autoLog = [];
  if (!act(ctx, actionId)) return false;
  settle(ctx, { keepActing: true });
  return true;
}

// After the player has read a result and moved on: anything everyday that came due plays out.
export function proceed(ctx) {
  const { state } = ctx;
  state.autoLog = [];
  if (!next(ctx)) return false;
  settle(ctx, { keepActing: false });
  return true;
}

function doAct(ctx, action) {
  const { state, meta } = ctx;
  const before = structuredClone(state);
  const metaBefore = structuredClone(meta);
  applyEffects(action.effects, ctx);
  const actionChanges = summarize(before, state, metaBefore, meta, ctx.content);
  const event = pickEvent(ctx, action.id);
  state.seen[event.id] = (state.seen[event.id] ?? 0) + 1;
  meta.everSeen[event.id] = true;
  meta.codex.events[event.id] = true;
  const lucky = hasTag(event, '机缘') || hasTag(event, '大机缘');
  state.dryStreak = lucky ? 0 : state.dryStreak + 1;
  if (hasTag(event, '大机缘')) state.bigLuck = true;
  const found = noteMentions(ctx, event.text);
  if (found.places.length) state.here = found.places[0];
  noteEchoes(ctx, event);
  rememberPeople(state, event);
  state.recentEvents = [event.id, ...(state.recentEvents ?? [])].slice(0, 4);
  state.current = { event: event.id, actionChanges, action: action.id, major: isMajor(ctx, event) };
  markChapter(state, event);
  state.phase = 'event';
}

export const AUTO_MAX = 6;
// Which events stop the clock for the player: the year's big events, breakthroughs,
// great chances, a past life's knowledge to use, and the follow-ups of the player's own choices.
export function isMajor(ctx, event) {
  if (event.stop === true) return true;
  if (event.stop === false) return false;
  if (event.kind === 'chronicle' || event.kind === 'breakthrough' || hasTag(event, '大机缘')) return true;
  if (event.kind === 'chain') { const m = ctx.state.marks?.['queue:' + event.id]; return Boolean(m && !m.auto); }
  return visibleOptions(ctx, event).some((o) => o.lore);
}

// Everyday choices made for the player: any of the ones that do not risk your life.
function autoOption(ctx, event) {
  const options = visibleOptions(ctx, event);
  if (!options.length) return CONTINUE;
  const safe = options.filter((o) => !isRisky(o));
  const pool = safe.length ? safe : options;
  return (ctx.rng.pick(pool) ?? pool[0]).id;
}

// "阿蘅 好感 +5" and "阿蘅 好感 +7" from two scenes of one story read as "阿蘅 好感 +12".
export function mergeChanges(list) {
  const out = [], sums = new Map();
  for (const c of list) {
    const m = String(c.text).match(/^(.*) ([+−])(\d+)$/);
    if (!m) { out.push(c); continue; }
    const n = (m[2] === '+' ? 1 : -1) * Number(m[3]);
    if (sums.has(m[1])) sums.get(m[1]).n += n;
    else { const slot = { label: m[1], n }; sums.set(m[1], slot); out.push(slot); }
  }
  return out.filter((c) => !('label' in c) || c.n !== 0)
    .map((c) => ('label' in c ? { text: `${c.label} ${c.n > 0 ? '+' : '−'}${Math.abs(c.n)}`, tone: c.n > 0 ? 'up' : 'down' } : c));
}

const firstSentence = (t) => (String(t ?? '').replace(/\s+/g, '').match(/^[^。！？]*[。！？]?/) ?? [''])[0];

// Play out everyday events by themselves; stop at anything that needs the player.
function settle(ctx, { keepActing }) {
  const { state, content } = ctx;
  state.autoLog ??= [];
  for (let guard = 0; guard < 300; guard++) {
    if (state.phase === 'dead') return;
    if (state.phase === 'event') {
      if (state.current.major) return;
      const event = currentEvent(ctx);
      const optionId = autoOption(ctx, event);
      const option = visibleOptions(ctx, event).find((o) => o.id === optionId);
      choose(ctx, optionId, { auto: true });
      // The whole beat is kept, so the log line can open into the full story.
      const beat = { text: renderText(event.text, state), option: option ? renderText(option.text, state) : '', result: state.current.resultText,
        check: state.current.check ? { attr: state.current.check.attr, key: state.current.check.key } : null };
      const entry = { age: state.age, beats: [beat], scene: firstSentence(renderText(event.text, state)).slice(0, 40),
        option: option ? renderText(option.text, state) : '', result: firstSentence(state.current.resultText).slice(0, 60),
        check: state.current.check ? { attr: state.current.check.attr, key: state.current.check.key } : null,
        changes: state.current.changes ?? [] };
      const last = state.autoLog[state.autoLog.length - 1];
      if (event.kind === 'scene' && last) { last.changes = mergeChanges([...last.changes, ...entry.changes]); last.beats = [...(last.beats ?? []), beat]; }
      else state.autoLog.push(entry);
      next(ctx);
      continue;
    }
    if (state.phase !== 'action') return;
    // Carry on with the same pursuit, unless it is time to look up.
    if (!keepActing || state.autoLog.length >= AUTO_MAX) return;
    const stance = content.actions.find((a) => a.id === state.stance);
    const need = realmOf(ctx).need;
    if (!stance || (need != null && state.cultivation >= need) || !evalCond(stance.when, ctx)) return;
    doAct(ctx, stance);
  }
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
  // A paragraph that depends on circumstance rather than on a choice or a past life is just story.
  const plain = echoes.filter((x) => !x.past && !x.cause).map((x) => x.text);
  const marked = echoes.filter((x) => x.past || x.cause);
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
  return { text: parts.join('\n'), body: [body, ...plain].join('\n'), echoes: marked, options, cause };
}

export function choose(ctx, optionId, { auto = false } = {}) {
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
  state.current.hints = recordChoice(ctx, chosen, outcome.effects, { auto });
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
    state.current = { event: event.id, prelude: state.current.prelude, major: state.current.major, ...(year != null ? { chronicleYear: year } : {}) };
    markChapter(state, event);
    state.phase = 'event';
    return true;
  }
  const twin = year != null && !state.pendingDeath ? sameYearChronicle(ctx, year) : null;
  if (twin) {
    enter(ctx, twin);
    state.current = { event: twin.id, prelude: state.current.prelude, chronicleYear: year, major: isMajor(ctx, twin) };
    markChapter(state, twin);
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

// A new life may open on everyday business that came due: let it play out.
export function settleAfterStart(ctx) { settle(ctx, { keepActing: false }); }
