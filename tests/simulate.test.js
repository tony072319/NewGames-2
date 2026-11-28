import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../tools/simulate.js';
import { content, miniContent, opt } from './helpers.js';

test('report shape and totals', () => {
  const r = simulate(content, { lives: 200, seed: 3 });
  assert.equal(r.lives, 200);
  assert.ok(r.turns.min >= 1 && r.turns.min <= r.turns.median && r.turns.median <= r.turns.max && r.turns.max <= 400);
  assert.equal(Object.values(r.deaths).reduce((a, b) => a + b, 0), 200);
  assert.equal(Object.values(r.endings).reduce((a, b) => a + b, 0), 200);
  assert.equal(Object.values(r.realmReached).reduce((a, b) => a + b, 0), 200);
  assert.ok(r.fallbackRate >= 0 && r.fallbackRate <= 1);
  assert.ok(Array.isArray(r.neverSeen) && Array.isArray(r.unreachedOptions));
  assert.ok(r.eventCounts.sys_drought > 0);
});
test('deterministic for the same seed, different for another', () => {
  const a = simulate(content, { lives: 100, seed: 3 });
  assert.deepEqual(simulate(content, { lives: 100, seed: 3 }), a);
  assert.notDeepEqual(simulate(content, { lives: 100, seed: 4 }).eventCounts, a.eventCounts);
});
test('lives share one meta so past-life options get exercised', () => {
  const r = simulate(content, { lives: 300, seed: 1 });
  assert.ok(!r.unreachedOptions.includes('m_bandits/detour'));
});
test('reports events and options that never occur', () => {
  const c = miniContent([
    { id: 'seen', limit: 'repeat', text: 't', options: [opt('a'), { id: 'locked', text: 'x', when: { flag: 'never' }, outcome: { text: 'r', effects: [] } }] },
    { id: 'unseen', when: { flag: 'never' }, text: 't', options: [opt('a')] },
  ]);
  const r = simulate(c, { lives: 20, seed: 1 });
  assert.deepEqual(r.neverSeen, ['unseen']);
  assert.ok(r.unreachedOptions.includes('seen/locked'));
  assert.ok(r.unreachedOptions.includes('unseen/a'));
  assert.ok(!r.unreachedOptions.includes('seen/a'));
  assert.equal(r.fallbackRate, 0);
});
test('fallback rate is 1 when nothing else can happen', () => {
  assert.equal(simulate(miniContent([]), { lives: 5, seed: 1 }).fallbackRate, 1);
});
test('a life that never ends is reported as an error', () => {
  const c = miniContent([{ id: 'young', limit: 'repeat', text: 't', options: [opt('a', [{ stat: 'age', add: -100 }])] }]);
  assert.throws(() => simulate(c, { lives: 1, seed: 1 }), /life did not end/);
});
