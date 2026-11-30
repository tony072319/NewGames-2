import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableActions } from '../src/engine/select.js';
import { act, eventView, choose, next } from '../src/engine/life.js';
import { makeCtx, miniContent, opt } from './helpers.js';

const one = (event, extra) => makeCtx(1, miniContent([event], extra));

test('full turn on the placeholder pack with wrong-phase calls ignored', () => {
  const ctx = makeCtx(3);
  assert.equal(choose(ctx, 'x'), false);
  assert.equal(next(ctx), false);
  const a = availableActions(ctx); assert.ok(a.length >= 1 && a.length <= 4);
  assert.equal(act(ctx, 'no_such_action'), false);
  assert.equal(ctx.state.phase, 'action');
  assert.equal(act(ctx, a[0].id), true); assert.equal(ctx.state.phase, 'event');
  assert.equal(act(ctx, a[0].id), false);
  assert.equal(next(ctx), false);
  const v = eventView(ctx); assert.ok(v.text.length > 0 && v.options.length >= 1);
  const before = structuredClone(ctx.state);
  assert.equal(choose(ctx, 'no_such_option'), false); assert.deepEqual(ctx.state, before);
  assert.equal(choose(ctx, v.options[0].id), true); assert.equal(ctx.state.phase, 'result');
  assert.ok(ctx.state.current.resultText.length > 0);
  assert.equal(ctx.state.history.length, 1);
  const snap = structuredClone(ctx.state);
  assert.equal(choose(ctx, v.options[0].id), false); assert.deepEqual(ctx.state, snap);
  assert.equal(act(ctx, a[0].id), false); assert.deepEqual(ctx.state, snap);
  assert.equal(next(ctx), true);
  while (ctx.state.phase === 'event') { choose(ctx, eventView(ctx).options[0].id); next(ctx); }   // later beats of the same scene
  if (ctx.state.phase === 'dead') return;
  assert.equal(ctx.state.turn, 1); assert.equal(ctx.state.age, 13); assert.equal(ctx.state.phase, 'action');
  assert.equal(ctx.state.current, null);
});
test('act applies action effects and records the event as seen', () => {
  const ctx = one({ id: 'e', text: 't', options: [opt()] }, { actions: [{ id: 'a1', name: '', priority: 1, effects: [{ stat: 'stones', add: 7 }] }] });
  act(ctx, 'a1');
  assert.equal(ctx.state.stones, 7); assert.equal(ctx.state.seen.e, 1);
  assert.equal(ctx.meta.everSeen.e, true); assert.equal(ctx.meta.codex.events.e, true);
  assert.equal(ctx.state.current.event, 'e');
});
test('an action not currently available is refused', () => {
  const ctx = one({ id: 'e', text: 't', options: [opt()] });
  assert.equal(act(ctx, 'breakthrough'), false); assert.equal(ctx.state.phase, 'action');
});
test('dry streak and big luck bookkeeping', () => {
  const ctx = makeCtx(1, miniContent([{ id: 'plain', limit: 'repeat', text: 't', options: [opt()] }]));
  act(ctx, 'a1'); assert.equal(ctx.state.dryStreak, 1);
  const c2 = makeCtx(1, miniContent([{ id: 'luck', tags: ['大机缘'], text: 't', options: [opt()] }]));
  c2.state.dryStreak = 3; act(c2, 'a1');
  assert.equal(c2.state.dryStreak, 0); assert.equal(c2.state.bigLuck, true);
});
test('view: text templating, lore text, option filtering and markers', () => {
  const ctx = one({ id: 'e', text: '{名}来了。', loreText: [{ when: { lore: 'k' }, text: '你记得。' }], options: [
    { id: 'safe', text: 'safe', outcome: { text: 'r', effects: [] } },
    { id: 'risky', text: 'risky', check: { attr: 'gengu', base: 20 }, outcomes: { success: { text: 's', effects: [] }, fail: { text: 'f', effects: [] }, fumble: { text: 'd', effects: [{ die: 'slain' }] } } },
    { id: 'flagged', text: 'flagged', risk: true, outcome: { text: 'r', effects: [] } },
    { id: 'past', text: 'past', when: { lore: 'k' }, lore: true, outcome: { text: 'r', effects: [] } },
  ] });
  act(ctx, 'a1');
  let v = eventView(ctx);
  assert.equal(v.text, ctx.state.name + '来了。');
  assert.deepEqual(v.options.map((o) => o.id), ['safe', 'risky', 'flagged']);
  assert.deepEqual(v.options[0], { id: 'safe', text: 'safe', risk: false, lore: false, chanceLabel: null, breakdown: null, cause: null });
  assert.equal(v.options[1].risk, true); assert.match(v.options[1].chanceLabel, /^把握：.成 · 看根骨$/);
  assert.equal(v.options[2].risk, true);
  ctx.meta.lore.k = true;
  v = eventView(ctx);
  assert.equal(v.text, ctx.state.name + '来了。\n你记得。');
  assert.equal(v.options[3].lore, true);
});
test('event whose options are all hidden offers a no-op continue', () => {
  const ctx = one({ id: 'e', text: 't', options: [{ id: 'x', text: 'x', when: { flag: 'nope' }, outcome: { text: 'r', effects: [{ stat: 'stones', add: 9 }] } }] });
  act(ctx, 'a1');
  const v = eventView(ctx);
  assert.deepEqual(v.options.map((o) => o.id), ['_continue']);
  assert.equal(choose(ctx, 'x'), false);
  assert.equal(choose(ctx, '_continue'), true);
  assert.equal(ctx.state.phase, 'result'); assert.equal(ctx.state.stones, 0);
});
test('check outcomes: result key recorded, crit/fumble collapse when absent', () => {
  const ctx = one({ id: 'e', text: 't', options: [{ id: 'c', text: 'c', check: { attr: 'gengu', base: 20 }, outcomes: { success: { text: 'won', effects: [{ flag: 'w', set: true }] }, fail: { text: 'lost', effects: [] } } }] });
  act(ctx, 'a1');
  ctx.rng = { ...ctx.rng, int: () => 1 };
  choose(ctx, 'c');
  assert.equal(ctx.state.current.resultKey, 'success'); assert.equal(ctx.state.current.resultText, 'won');
  assert.equal(ctx.state.flags.w, true);
  assert.deepEqual(ctx.state.history[0], { turn: 0, age: 12, event: 'e', option: 'c', result: 'success', action: 'a1' });
});
test('death by old age at lifespan', () => {
  const ctx = one({ id: 'e', text: 't', options: [opt()] });
  ctx.state.lifespan = 13;
  act(ctx, 'a1'); choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.phase, 'dead'); assert.equal(ctx.state.death, 'oldage');
  assert.equal(act(ctx, 'a1'), false);
});
test('lifespan cut to at or below age kills at end of turn', () => {
  const ctx = one({ id: 'e', text: 't', options: [opt('o1', [{ stat: 'lifespan', add: -999 }])] });
  act(ctx, 'a1'); choose(ctx, 'o1');
  assert.equal(ctx.state.phase, 'result');
  next(ctx);
  assert.equal(ctx.state.phase, 'dead'); assert.equal(ctx.state.death, 'oldage');
});
test('die effect takes priority over old age', () => {
  const ctx = one({ id: 'e', text: 't', options: [opt('o1', [{ die: 'slain' }, { stat: 'lifespan', add: -999 }])] });
  act(ctx, 'a1'); choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.death, 'slain'); assert.equal(ctx.state.phase, 'dead');
});
test('years per turn: 1 while under 18, then by realm', () => {
  const ctx = one({ id: 'e', limit: 'repeat', text: 't', options: [opt()] });
  ctx.state.age = 17;
  act(ctx, 'a1'); choose(ctx, 'o1'); next(ctx); assert.equal(ctx.state.age, 18);
  act(ctx, "a1"); choose(ctx, "o1"); next(ctx); assert.equal(ctx.state.age, 20);
});
test('breakthrough flow raises the realm', () => {
  const ctx = one({ id: 'bt', kind: 'breakthrough', stage: ['mortal'], limit: 'repeat', text: 't', options: [opt('go', [{ realm: 'up' }])] });
  ctx.state.cultivation = 100;
  assert.equal(act(ctx, 'breakthrough'), true);
  assert.equal(ctx.state.current.event, 'bt');
  choose(ctx, 'go'); next(ctx);
  assert.equal(ctx.state.realm, 'qi'); assert.equal(ctx.state.lifespan, 120);
});
