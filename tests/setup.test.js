import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';
import { drawTalents, newLife } from '../src/engine/setup.js';
import { newMeta } from '../src/engine/meta.js';
import { loadContentNode } from '../tools/load-node.js';

const content = await loadContentNode();
const attrs = { gengu: 4, wuxing: 6, xinxing: 4, qiyun: 3, jiashi: 3 };
const mkChoice = (seed = 1) => ({ gender: 'f', talents: drawTalents(content, createRng(seed)).slice(0, 3), attrs: { ...attrs } });

test('newMeta shape', () => {
  assert.deepEqual(newMeta(), { version: 1, lives: 0, lore: {}, everSeen: {}, carry: null,
    codex: { events: {}, endings: {}, talents: {}, npcs: {}, items: {} } });
});
test('draws 10 distinct existing talents, deterministically', () => {
  const d = drawTalents(content, createRng(1));
  assert.equal(d.length, 10); assert.equal(new Set(d).size, 10);
  for (const id of d) assert.ok(content.talents.some((t) => t.id === id));
  assert.deepEqual(drawTalents(content, createRng(1)), d);
});
test('rarity weighting: rarity-4 is drawn first far less often than rarity-1', () => {
  const first = {}; 
  for (let s = 0; s < 600; s++) { const id = drawTalents(content, createRng(s))[0]; const r = content.talents.find((t) => t.id === id).rarity; first[r] = (first[r] || 0) + 1; }
  assert.ok((first[4] || 0) < first[1] / 10);
});
test('new life starting values', () => {
  const s = newLife(content, newMeta(), createRng(1), mkChoice());
  assert.equal(s.lifeNo, 1); assert.equal(s.age, 12); assert.equal(s.turn, 0); assert.equal(s.realm, 'mortal');
  assert.equal(s.phase, 'action'); assert.equal(s.startYear, 1000); assert.equal(s.gender, 'f');
  assert.ok(s.name.length >= 2); assert.ok(content.origins.some((o) => o.id === s.origin));
  assert.equal(s.talents.length, 3); assert.deepEqual(s.queue, []); assert.deepEqual(s.history, []);
  assert.equal(s.pendingDeath, null); assert.equal(s.current, null); assert.equal(s.death, null);
  assert.equal(s.dryStreak, 0); assert.equal(s.bigLuck, false);
  assert.ok(s.lifespan >= 75);
});
test('deterministic for same seed and choice', () => {
  assert.deepEqual(newLife(content, newMeta(), createRng(1), mkChoice()), newLife(content, newMeta(), createRng(1), mkChoice()));
});
test('talent effects are applied on top of allocated attrs', () => {
  const c = { gender: 'm', talents: ['t_sturdy', 't_bookish', 't_lame'], attrs: { ...attrs } };
  const s = newLife(content, newMeta(), createRng(2), c);
  assert.equal(s.attrs.gengu, 4 + 2 - 2); assert.equal(s.attrs.wuxing, 8);
});
test('talents picked are recorded in the codex', () => {
  const m = newMeta(); const c = mkChoice();
  newLife(content, m, createRng(1), c);
  for (const id of c.talents) assert.equal(m.codex.talents[id], true);
});
test('origin respects conditions', () => {
  const low = { gender: 'm', talents: ['t_sturdy', 't_bookish', 't_calm'], attrs: { gengu: 8, wuxing: 6, xinxing: 6, qiyun: 0, jiashi: 0 } };
  for (let s = 0; s < 30; s++) assert.equal(newLife(content, newMeta(), createRng(s), low).origin, 'farmer');
});
test('validation errors', () => {
  const c = mkChoice();
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, attrs: { ...attrs, gengu: 5 } }), /attrs must total 20/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, attrs: { gengu: 11, wuxing: 9, xinxing: 0, qiyun: 0, jiashi: 0 } }), /attr out of range/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, attrs: { gengu: 10, wuxing: 10.5, xinxing: -0.5, qiyun: 0, jiashi: 0 } }), /attr out of range/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, talents: c.talents.slice(0, 2) }), /talents must be 3/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, talents: [c.talents[0], c.talents[0], c.talents[1]] }), /talents must be 3/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, talents: ['nope', c.talents[0], c.talents[1]] }), /talents must be 3/);
  assert.throws(() => newLife(content, newMeta(), createRng(1), { ...c, gender: 'x' }), /bad gender/);
});
test('carry is granted once and cleared', () => {
  const m = newMeta(); m.lives = 1; m.carry = { type: 'item', id: content.items[0].id };
  const s = newLife(content, m, createRng(1), mkChoice());
  assert.ok(s.items.includes(content.items[0].id)); assert.equal(m.carry, null); assert.equal(s.lifeNo, 2);
  const m2 = newMeta(); m2.carry = { type: 'talent', id: 't_heaven_root' };
  const s2 = newLife(content, m2, createRng(1), { gender: 'm', talents: ['t_sturdy', 't_bookish', 't_calm'], attrs: { ...attrs } });
  assert.ok(s2.talents.includes('t_heaven_root')); assert.equal(s2.attrs.gengu, 4 + 2 + 4);
});
