import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evalCond, REALM_ORDER } from '../src/engine/conditions.js';

const ctx = {
  state: {
    attrs: { wuxing: 6 }, age: 17, turn: 5, stones: 3, cultivation: 0, lifespan: 75, lifeNo: 2,
    startYear: 1000, realm: 'qi', flags: { debt: 2, met: true }, items: ['jade'], talents: ['t1'],
    origin: 'farmer', gender: 'f', relations: { old_man: 25 },
  },
  meta: { lore: { trap: true } },
};
const t = (c, x = ctx) => evalCond(c, x);

test('empty or missing condition is true', () => {
  assert.equal(t(undefined), true); assert.equal(t(null), true); assert.equal(t({}), true);
});
test('combinators', () => {
  assert.equal(t({ all: [{ attr: 'wuxing', gte: 6 }, { not: { flag: 'nope' } }] }), true);
  assert.equal(t({ all: [{ attr: 'wuxing', gte: 6 }, { flag: 'nope' }] }), false);
  assert.equal(t({ any: [{ flag: 'nope' }, { lore: 'trap' }] }), true);
  assert.equal(t({ any: [{ flag: 'nope' }, { lore: 'nope' }] }), false);
});
test('attr and stat comparisons', () => {
  assert.equal(t({ attr: 'wuxing', gte: 7 }), false);
  assert.equal(t({ attr: 'wuxing', lte: 6 }), true);
  assert.equal(t({ attr: 'wuxing', eq: 6 }), true);
  assert.equal(t({ stat: 'age', lte: 30 }), true);
  assert.equal(t({ stat: 'stones', gte: 4 }), false);
  assert.equal(t({ stat: 'lifeNo', gte: 2 }), true);
  assert.equal(t({ stat: 'year', eq: 1005 }), true);
  assert.equal(t({ stat: 'year', eq: 1006 }), false);
});
test('realm', () => {
  assert.deepEqual(REALM_ORDER, ['mortal', 'qi', 'foundation', 'core', 'nascent', 'spirit']);
  assert.equal(t({ realm: 'qi' }), true); assert.equal(t({ realm: 'mortal' }), false);
  assert.equal(t({ realmGte: 'mortal' }), true); assert.equal(t({ realmGte: 'qi' }), true);
  assert.equal(t({ realmGte: 'foundation' }), false);
});
test('flags, lore, holdings, identity', () => {
  assert.equal(t({ flag: 'met' }), true); assert.equal(t({ flag: 'nope' }), false);
  assert.equal(t({ flag: 'debt', gte: 2 }), true); assert.equal(t({ flag: 'debt', gte: 3 }), false);
  assert.equal(t({ flag: 'nope', gte: 1 }), false);
  assert.equal(t({ lore: 'trap' }), true); assert.equal(t({ lore: 'x' }), false);
  assert.equal(t({ item: 'jade' }), true); assert.equal(t({ item: 'x' }), false);
  assert.equal(t({ talent: 't1' }), true); assert.equal(t({ talent: 'x' }), false);
  assert.equal(t({ origin: 'farmer' }), true); assert.equal(t({ origin: 'x' }), false);
  assert.equal(t({ gender: 'f' }), true); assert.equal(t({ gender: 'm' }), false);
});
test('relations default to 0', () => {
  assert.equal(t({ rel: 'old_man', gte: 20 }), true);
  assert.equal(t({ rel: 'nobody', gte: 1 }), false);
  assert.equal(t({ rel: 'nobody', lte: 0 }), true);
});
test('death cause', () => {
  assert.equal(t({ death: 'oldage' }, { ...ctx, death: 'oldage' }), true);
  assert.equal(t({ death: 'oldage' }, { ...ctx, death: 'slain' }), false);
  assert.equal(t({ death: 'oldage' }), false);
});
test('unknown condition throws', () => {
  assert.throws(() => t({ bogus: 1 }), /unknown condition: bogus/);
});
