import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableActions, pickEvent } from '../src/engine/select.js';
import { makeCtx, miniContent, opt } from './helpers.js';

const ev = (id, more = {}) => ({ id, text: id, options: [opt()], ...more });

test('chronicle beats queue beats random', () => {
  const c = miniContent([ev('r'), ev('q', { kind: 'chain' }), ev('ch', { kind: 'chronicle', year: 1000 })]);
  const ctx = makeCtx(1, c);
  ctx.state.queue.push({ event: 'q', due: 0 });
  assert.equal(pickEvent(ctx, 'a1').id, 'ch');
  ctx.state.seen.ch = 1;
  assert.equal(pickEvent(ctx, 'a1').id, 'q');
  assert.deepEqual(ctx.state.queue, []);
  assert.equal(pickEvent(ctx, 'a1').id, 'r');
});
test('chronicle waits for its year; earliest first', () => {
  const c = miniContent([ev('late', { kind: 'chronicle', year: 1005 }), ev('early', { kind: 'chronicle', year: 1002 })]);
  const ctx = makeCtx(1, c);
  assert.equal(pickEvent(ctx, 'a1').id, 'fb');
  ctx.state.age = 18;
  assert.equal(pickEvent(ctx, 'a1').id, 'early');
});
test('queue item not yet due stays queued', () => {
  const c = miniContent([ev('q', { kind: 'chain' })]);
  const ctx = makeCtx(1, c);
  ctx.state.queue.push({ event: 'q', due: 3 });
  assert.equal(pickEvent(ctx, 'a1').id, 'fb');
  assert.equal(ctx.state.queue.length, 1);
});
test('limit life and ever', () => {
  const c = miniContent([ev('once'), ev('ever', { limit: 'ever' })]);
  const ctx = makeCtx(1, c);
  ctx.state.seen.once = 1; ctx.meta.everSeen.ever = true;
  for (let i = 0; i < 20; i++) assert.equal(pickEvent(ctx, 'a1').id, 'fb');
  delete ctx.state.seen.once;
  assert.equal(pickEvent(ctx, 'a1').id, 'once');
});
test('repeat events can recur; ever events ignore per-life seen', () => {
  const c = miniContent([ev('rep', { limit: 'repeat' })]);
  const ctx = makeCtx(1, c); ctx.state.seen.rep = 5;
  assert.equal(pickEvent(ctx, 'a1').id, 'rep');
});
test('filters by stage, action and condition', () => {
  const c = miniContent([ev('qi_only', { stage: ['qi'] }), ev('a2_only', { actions: ['a2'] }), ev('cond', { when: { flag: 'x' } })]);
  const ctx = makeCtx(1, c);
  assert.equal(pickEvent(ctx, 'a1').id, 'fb');
  assert.equal(pickEvent(ctx, 'a2').id, 'a2_only');
  ctx.state.flags.x = true; ctx.state.seen.a2_only = 1;
  assert.equal(pickEvent(ctx, 'a1').id, 'cond');
  ctx.state.seen.cond = 1; ctx.state.realm = 'qi';
  assert.equal(pickEvent(ctx, 'a1').id, 'qi_only');
});
test('chain and breakthrough events never come up at random', () => {
  const c = miniContent([ev('chain', { kind: 'chain', limit: 'repeat' }), ev('bt', { kind: 'breakthrough', stage: ['mortal'], limit: 'repeat' })]);
  const ctx = makeCtx(1, c);
  for (let i = 0; i < 20; i++) assert.equal(pickEvent(ctx, 'a1').id, 'fb');
  assert.equal(pickEvent(ctx, 'breakthrough').id, 'bt');
});
test('dry streak boosts 机缘 events', () => {
  const c = miniContent([ev('plain', { limit: 'repeat' }), ev('luck', { limit: 'repeat', tags: ['机缘'] })]);
  const ctx = makeCtx(1, c);
  const share = () => { let n = 0; for (let i = 0; i < 2000; i++) if (pickEvent(ctx, 'a1').id === 'luck') n++; return n / 2000; };
  const normal = share();
  ctx.state.dryStreak = 4;
  const boosted = share();
  assert.ok(normal > 0.4 && normal < 0.6, `normal ${normal}`);
  assert.ok(boosted > 0.6, `boosted ${boosted}`);
});
test('late life without big luck boosts 大机缘 events', () => {
  const c = miniContent([ev('plain', { limit: 'repeat' }), ev('big', { limit: 'repeat', tags: ['大机缘'] })]);
  const ctx = makeCtx(1, c); ctx.state.turn = 15;
  let n = 0; for (let i = 0; i < 2000; i++) if (pickEvent(ctx, 'a1').id === 'big') n++;
  assert.ok(n / 2000 > 0.8);
  ctx.state.bigLuck = true; n = 0;
  for (let i = 0; i < 2000; i++) if (pickEvent(ctx, 'a1').id === 'big') n++;
  assert.ok(n / 2000 < 0.6);
});
test('available actions: conditions, priority order, max 4, breakthrough gating', () => {
  const c = miniContent([], { actions: [
    { id: 'breakthrough', name: 'b', priority: 100, effects: [] },
    { id: 'p1', name: '', priority: 1, effects: [] }, { id: 'p5', name: '', priority: 5, effects: [] },
    { id: 'p3', name: '', priority: 3, effects: [] }, { id: 'p4', name: '', priority: 4, effects: [] },
    { id: 'p2', name: '', priority: 2, effects: [] }, { id: 'gated', name: '', priority: 50, when: { flag: 'g' }, effects: [] },
  ] });
  const ctx = makeCtx(1, c);
  assert.deepEqual(availableActions(ctx).map((a) => a.id), ['p5', 'p4', 'p3', 'p2']);
  ctx.state.flags.g = true;
  assert.deepEqual(availableActions(ctx).map((a) => a.id), ['gated', 'p5', 'p4', 'p3']);
  ctx.state.cultivation = 100;
  assert.equal(availableActions(ctx)[0].id, 'breakthrough');
  ctx.state.cultivation = 99;
  assert.ok(!availableActions(ctx).some((a) => a.id === 'breakthrough'));
  ctx.state.realm = 'spirit'; ctx.state.cultivation = 99999;
  assert.ok(!availableActions(ctx).some((a) => a.id === 'breakthrough'));
});
