import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';

test('same seed same sequence', () => {
  const a = createRng(42), b = createRng(42);
  assert.deepEqual([a.next(), a.next(), a.next()], [b.next(), b.next(), b.next()]);
});
test('resume from state', () => {
  const a = createRng(7); a.next(); a.next();
  const b = createRng(7, a.getState());
  assert.equal(a.next(), b.next());
});
test('int is inclusive and in range', () => {
  const r = createRng(1); const seen = new Set();
  for (let i = 0; i < 500; i++) { const v = r.int(1, 3); assert.ok(v >= 1 && v <= 3); seen.add(v); }
  assert.equal(seen.size, 3);
});
test('weighted respects zero weight and empty', () => {
  const r = createRng(1);
  for (let i = 0; i < 50; i++) assert.equal(r.weighted(['a', 'b'], x => x === 'a' ? 0 : 1), 'b');
  assert.equal(r.weighted([], () => 1), null);
  assert.equal(r.weighted(['a'], () => 0), null);
});
test('pick returns an element', () => {
  const r = createRng(3);
  for (let i = 0; i < 20; i++) assert.ok(['x', 'y'].includes(r.pick(['x', 'y'])));
});
