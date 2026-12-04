import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCtx, miniContent } from './helpers.js';
import { startTurn, choose, next } from '../src/engine/life.js';
import { applyEffects } from '../src/engine/effects.js';

test('goal effect sets and clears the 眼下 line', () => {
  const ctx = makeCtx();
  assert.equal(ctx.state.goal, null);
  applyEffects([{ goal: '两年后镇口测灵根' }], ctx);
  assert.equal(ctx.state.goal, '两年后镇口测灵根');
  applyEffects([{ goal: '' }], ctx);
  assert.equal(ctx.state.goal, null);
});

test('an event that opens a chapter marks it once, and its scene does not repeat the heading', () => {
  const c = miniContent([
    { id: 'c1_open', kind: 'chronicle', year: 1000, chapter: 1, text: 't', options: [{ id: 'a', text: 'a', outcome: { text: 'r', effects: [{ goal: 'g' }], then: 'c1_next' } }] },
    { id: 'c1_next', kind: 'scene', chapter: 1, text: 't', options: [{ id: 'b', text: 'b', outcome: { text: 'r', effects: [] } }] },
  ], { chapters: [{ n: 1, title: '少年' }] });
  const ctx = makeCtx(1, c);
  startTurn(ctx);
  assert.equal(ctx.state.current.event, 'c1_open');
  assert.equal(ctx.state.current.chapterStart, 1);
  assert.equal(ctx.state.chapter, 1);
  choose(ctx, 'a');
  assert.equal(ctx.state.goal, 'g');
  next(ctx);
  assert.equal(ctx.state.current.event, 'c1_next');
  assert.equal(ctx.state.current.chapterStart, undefined);
});

test('a chapter with its own pool draws everyday events only from it', async () => {
  const { pickEvent } = await import('../src/engine/select.js');
  const ev = (id) => ({ id, text: 't', options: [{ id: 'o', text: 'o', outcome: { text: 'r', effects: [] } }] });
  const c = miniContent([ev('old_a'), ev('old_b'), ev('c1_x')], { chapters: [{ n: 1, title: '少年', pool: 'c1_', until: 1001 }] });
  const ctx = makeCtx(3, c);
  ctx.state.chapter = 1;
  for (let i = 0; i < 20; i++) assert.equal(pickEvent(ctx, 'a1').id, 'c1_x');
  ctx.state.age = 14; // 1002: the chapter is over
  const seen = new Set(Array.from({ length: 40 }, () => pickEvent(ctx, 'a1').id));
  assert.ok(seen.has('old_a') || seen.has('old_b'));
});

test('a quoted choice is not double-quoted when a later scene names it', async () => {
  const { recordChoice } = await import('../src/engine/causes.js');
  const ctx = makeCtx();
  recordChoice(ctx, { id: 'x', text: '「上回你也是这么说的」' }, [{ flag: 'zz', set: true }]);
  assert.equal(ctx.state.marks['flag:zz'].text, '上回你也是这么说的');
});
