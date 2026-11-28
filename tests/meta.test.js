import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ending, reincarnate } from '../src/engine/meta.js';
import { evalCond } from '../src/engine/conditions.js';
import { act, choose, next } from '../src/engine/life.js';
import { newLife } from '../src/engine/setup.js';
import { createRng } from '../src/engine/rng.js';
import { makeCtx, miniContent, opt, plainChoice, content } from './helpers.js';

function dead(cause, mutate) {
  const ctx = makeCtx(1);
  mutate?.(ctx.state);
  ctx.state.death = cause; ctx.state.phase = 'dead';
  return ctx;
}

test('ending matches the death cause, highest priority wins', () => {
  assert.equal(ending(dead('oldage')).id, 'e_oldage_mortal');
  assert.equal(ending(dead('oldage', (s) => { s.realm = 'qi'; })).id, 'e_oldage');
  assert.equal(ending(dead('slain')).id, 'e_slain');
  assert.equal(ending(dead('breakthrough')).id, 'e_breakthrough');
});
test('unknown cause falls back to the default ending', () => {
  const e = ending(dead('something_new'));
  assert.equal(e.id, 'e_default'); assert.ok(e.name && e.text);
});
test('epitaph chosen by priority', () => {
  assert.equal(ending(dead('oldage')).epitaph, content.epitaphs.find((p) => p.id === 'p_default').text);
  assert.equal(ending(dead('oldage', (s) => { s.realm = 'foundation'; })).epitaph, content.epitaphs.find((p) => p.id === 'p_foundation').text);
});
test('recap lists age and chosen option text, capped at 12 keeping first and last', () => {
  const c = miniContent([{ id: 'e', limit: 'repeat', text: 't', options: [{ id: 'o1', text: '走这条路', outcome: { text: 'r', effects: [] } }] }]);
  const ctx = makeCtx(1, c); ctx.state.lifespan = 400;
  for (let i = 0; i < 30; i++) { act(ctx, 'a1'); choose(ctx, 'o1'); next(ctx); }
  ctx.state.death = 'oldage'; ctx.state.phase = 'dead';
  const r = ending(ctx).recap;
  assert.equal(r.length, 12);
  assert.deepEqual(r[0], { age: 12, text: '走这条路' });
  assert.equal(r.at(-1).age, ctx.state.history.at(-1).age);
  for (let i = 1; i < r.length; i++) assert.ok(r[i].age > r[i - 1].age);
});
test('short recap is returned whole; continue entries use the continue label', () => {
  const c = miniContent([{ id: 'e', limit: 'repeat', text: 't', options: [{ id: 'x', text: 'x', when: { flag: 'no' }, outcome: { text: 'r', effects: [] } }] }]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, '_continue'); next(ctx);
  ctx.state.death = 'oldage';
  assert.deepEqual(ending(ctx).recap, [{ age: 12, text: '继续' }]);
});
test('inheritables are this life\'s talents and items with names', () => {
  const ctx = dead('oldage', (s) => { s.items.push('jade_slip'); });
  const inh = ending(ctx).inheritables;
  assert.deepEqual(inh.filter((i) => i.type === 'item'), [{ type: 'item', id: 'jade_slip', name: '残缺玉简' }]);
  assert.deepEqual(inh.filter((i) => i.type === 'talent').map((i) => i.id), ['t_sturdy', 't_bookish', 't_calm']);
  assert.equal(inh[0].name, '筋骨结实');
});
test('reincarnate updates meta', () => {
  const ctx = dead('slain', (s) => { s.items.push('jade_slip'); });
  reincarnate(ctx, { type: 'item', id: 'jade_slip' });
  assert.equal(ctx.meta.lives, 1); assert.equal(ctx.meta.codex.endings.e_slain, true);
  assert.deepEqual(ctx.meta.carry, { type: 'item', id: 'jade_slip' });
  const c2 = dead('slain'); reincarnate(c2, null);
  assert.equal(c2.meta.carry, null); assert.equal(c2.meta.lives, 1);
});
test('reincarnate rejects things not held, and refuses while alive', () => {
  const ctx = dead('slain');
  assert.throws(() => reincarnate(ctx, { type: 'item', id: 'jade_slip' }), /not inheritable/);
  assert.equal(ctx.meta.lives, 0);
  const alive = makeCtx(1);
  assert.throws(() => reincarnate(alive, null), /not dead/);
});
test('lore learned in one life is visible in the next', () => {
  const c = miniContent([{ id: 'e', text: 't', options: [opt('o1', [{ lore: 'k' }, { die: 'slain' }])] }]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, 'o1'); next(ctx);
  reincarnate(ctx, null);
  const s2 = newLife(c, ctx.meta, createRng(2), plainChoice());
  assert.equal(s2.lifeNo, 2);
  assert.equal(evalCond({ lore: 'k' }, { state: s2, meta: ctx.meta }), true);
  assert.equal(s2.seen.e, undefined);
});
