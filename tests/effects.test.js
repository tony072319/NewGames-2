import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEffects } from '../src/engine/effects.js';

const realms = [
  { id: 'mortal', lifespan: 75 }, { id: 'qi', lifespan: 120 }, { id: 'foundation', lifespan: 250 },
  { id: 'core', lifespan: 500 }, { id: 'nascent', lifespan: 1000 }, { id: 'spirit', lifespan: 2000 },
];
const mk = () => ({
  state: {
    attrs: { gengu: 3, wuxing: 5, xinxing: 4, qiyun: 2, jiashi: 1 }, age: 20, turn: 4, stones: 10,
    cultivation: 50, lifespan: 75, realm: 'mortal', flags: {}, items: [], talents: [], relations: {},
    queue: [], pendingDeath: null,
  },
  meta: { lore: {}, codex: { events: {}, endings: {}, talents: {}, npcs: {}, items: {} } },
  realms,
});

test('attr add and floor at 0', () => {
  const c = mk();
  applyEffects([{ attr: 'wuxing', add: 2 }], c); assert.equal(c.state.attrs.wuxing, 7);
  applyEffects([{ attr: 'wuxing', add: -99 }], c); assert.equal(c.state.attrs.wuxing, 0);
});
test('stat add with floors', () => {
  const c = mk();
  applyEffects([{ stat: 'stones', add: 5 }, { stat: 'cultivation', add: 10 }, { stat: 'lifespan', add: -5 }, { stat: 'age', add: 2 }], c);
  assert.deepEqual([c.state.stones, c.state.cultivation, c.state.lifespan, c.state.age], [15, 60, 70, 22]);
  applyEffects([{ stat: 'stones', add: -99 }, { stat: 'cultivation', add: -999 }], c);
  assert.equal(c.state.stones, 0); assert.equal(c.state.cultivation, 0);
  applyEffects([{ stat: 'lifespan', add: -999 }], c); assert.ok(c.state.lifespan < c.state.age);
});
test('flags set and add', () => {
  const c = mk();
  applyEffects([{ flag: 'x', set: true }, { flag: 'n', add: 1 }, { flag: 'n', add: 2 }, { flag: 'v', set: 5 }], c);
  assert.deepEqual(c.state.flags, { x: true, n: 3, v: 5 });
});
test('lore and codex go to meta', () => {
  const c = mk();
  applyEffects([{ lore: 'k' }, { codex: 'npcs', id: 'old_man' }], c);
  assert.equal(c.meta.lore.k, true); assert.equal(c.meta.codex.npcs.old_man, true);
});
test('items and talents give/take without duplicates', () => {
  const c = mk();
  applyEffects([{ item: 'a', give: true }, { item: 'a', give: true }, { talent: 't', give: true }, { talent: 't', give: true }], c);
  assert.deepEqual(c.state.items, ['a']); assert.deepEqual(c.state.talents, ['t']);
  applyEffects([{ item: 'a', take: true }, { item: 'zzz', take: true }], c);
  assert.deepEqual(c.state.items, []);
});
test('relations clamp to -100..100', () => {
  const c = mk();
  applyEffects([{ rel: 'a', add: 10 }], c); assert.equal(c.state.relations.a, 10);
  applyEffects([{ rel: 'a', add: 500 }], c); assert.equal(c.state.relations.a, 100);
  applyEffects([{ rel: 'a', add: -500 }], c); assert.equal(c.state.relations.a, -100);
});
test('queue schedules relative to current turn', () => {
  const c = mk();
  applyEffects([{ queue: 'ev_x', after: 3 }], c);
  assert.deepEqual(c.state.queue.at(-1), { event: 'ev_x', due: 7 });
});
test('realm up resets cultivation and sets lifespan', () => {
  const c = mk();
  applyEffects([{ realm: 'up' }], c);
  assert.equal(c.state.realm, 'qi'); assert.equal(c.state.cultivation, 0); assert.equal(c.state.lifespan, 120);
});
test('realm up at the top is a no-op', () => {
  const c = mk(); c.state.realm = 'spirit'; c.state.lifespan = 2000; c.state.cultivation = 9;
  applyEffects([{ realm: 'up' }], c);
  assert.equal(c.state.realm, 'spirit'); assert.equal(c.state.cultivation, 9); assert.equal(c.state.lifespan, 2000);
});
test('die sets pendingDeath only', () => {
  const c = mk();
  applyEffects([{ die: 'slain' }], c); assert.equal(c.state.pendingDeath, 'slain');
});
test('unknown effect throws; empty is fine', () => {
  const c = mk();
  assert.throws(() => applyEffects([{ bogus: 1 }], c), /unknown effect: bogus/);
  applyEffects(undefined, c); applyEffects([], c);
});
