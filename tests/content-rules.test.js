// Rules added after the setting bible review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEffects } from '../src/engine/effects.js';
import { pickEvent, dueEvent } from '../src/engine/select.js';
import { ending } from '../src/engine/meta.js';
import { validateContent } from '../tools/validate.js';
import { endingScreen } from '../src/ui/screens.js';
import { makeCtx, miniContent, opt, content } from './helpers.js';

// What a turn brings: anything due first, otherwise what the action finds.
const pick = (ctx, a) => dueEvent(ctx) ?? pickEvent(ctx, a);
const ev = (id, more = {}) => ({ id, text: id, options: [opt()], ...more });

test('breakthrough adds the lifespan difference instead of resetting it', () => {
  const ctx = makeCtx(1);
  ctx.state.lifespan = 75 + 15 - 5;            // talent bonus and an earlier penalty
  applyEffects([{ realm: 'up' }], ctx);
  assert.equal(ctx.state.lifespan, 120 + 15 - 5);
  applyEffects([{ realm: 'up' }], ctx);
  assert.equal(ctx.state.lifespan, 260 + 15 - 5);
});
test('chronicle variants: stage and condition pick the right one for the same year', () => {
  const c = miniContent([
    ev('as_mortal', { kind: 'chronicle', year: 1000, stage: ['mortal'] }),
    ev('as_qi', { kind: 'chronicle', year: 1000, stage: ['qi'] }),
    ev('gated', { kind: 'chronicle', year: 1000, when: { flag: 'x' } }),
  ]);
  const ctx = makeCtx(1, c);
  assert.equal(pick(ctx, 'a1').id, 'as_mortal');
  ctx.state.seen.as_mortal = 1;
  assert.equal(pick(ctx, 'a1').id, 'fb');
  ctx.state.realm = 'qi';
  assert.equal(pick(ctx, 'a1').id, 'as_qi');
});
test('a chronicle event expires after its window', () => {
  const c = miniContent([ev('old', { kind: 'chronicle', year: 1000 }), ev('long', { kind: 'chronicle', year: 1000, until: 1030 })]);
  const ctx = makeCtx(1, c);
  ctx.state.age = 12 + 11;                     // year 1011, default window is 10 years
  assert.equal(pick(ctx, 'a1').id, 'long');
  ctx.state.seen.long = 1;
  assert.equal(pick(ctx, 'a1').id, 'fb');
  ctx.state.age = 12 + 10;
  assert.equal(pick(ctx, 'a1').id, 'old');
});
test('ending collects up to five matching memories by priority', () => {
  const memories = [
    { id: 'a', priority: 1, text: 'low' }, { id: 'b', priority: 9, when: { flag: 'f' }, text: '{名}记得' },
    { id: 'c', priority: 5, when: { flag: 'nope' }, text: 'hidden' },
    ...[2, 3, 4, 6, 7].map((p) => ({ id: 'm' + p, priority: p, text: 'p' + p })),
  ];
  const ctx = makeCtx(1, { ...content, memories });
  ctx.state.flags.f = true; ctx.state.death = 'oldage'; ctx.state.phase = 'dead';
  const e = ending(ctx);
  assert.deepEqual(e.memories, [ctx.state.name + '记得', 'p7', 'p6', 'p4', 'p3']);
  const none = makeCtx(1, { ...content, memories: undefined }); none.state.death = 'oldage';
  assert.deepEqual(ending(none).memories, []);
});
test('ending screen shows the memories, escaped', () => {
  const state = { lifeNo: 1, name: 'n', age: 30 };
  const html = endingScreen({ ending: { name: 'e', text: 't', epitaph: 'p', recap: [], inheritables: [], memories: ['你救过<b>她</b>'] }, state, realmName: 'r' });
  assert.ok(html.includes('你救过&lt;b&gt;她&lt;/b&gt;'));
});
test('validator: memories are checked and endings must be at least 100 chars', () => {
  const base = () => { const c = structuredClone({ ...content, eventById: undefined, fallbackEvent: undefined }); c.eventById = new Map(c.events.map((e) => [e.id, e])); c.fallbackEvent = c.events.find((e) => e.kind === 'fallback'); return c; };
  const rules = (c) => [...new Set(validateContent(c).errors.map((e) => e.rule))].sort();
  assert.deepEqual(rules(base()), []);
  let c = base(); c.memories = [{ id: 'm', when: { flag: 'never_set_anywhere' }, text: '一句话' }]; assert.deepEqual(rules(c), ['unset-flag']);
  c = base(); c.memories = [{ id: 'm', text: '字'.repeat(81) }]; assert.deepEqual(rules(c), ['length']);
  c = base(); c.memories = [{ id: 'm', text: '练气' }]; assert.deepEqual(rules(c), ['lexicon']);
  c = base(); c.endings[0].text = '字'.repeat(99); assert.deepEqual(rules(c), ['length']);
});
test('validator: assumeSet lets a batch read keys that other batches write', () => {
  const c = structuredClone({ ...content, eventById: undefined, fallbackEvent: undefined });
  c.events[0].when = { lore: 'from_elsewhere' };
  assert.ok(validateContent(c).errors.some((e) => e.rule === 'unset-flag'));
  assert.ok(!validateContent(c, { assumeSet: { lore: ['from_elsewhere'], flag: [] } }).errors.some((e) => e.rule === 'unset-flag'));
});
