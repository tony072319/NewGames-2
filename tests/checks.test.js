import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkChance, rollCheck, chanceLabel } from '../src/engine/checks.js';

const ctx = { state: { attrs: { wuxing: 6 }, flags: { prep: true } }, meta: { lore: {} } };
const fixed = (n) => ({ int: () => n });
const full = { success: {}, fail: {}, crit: {}, fumble: {} };

test('chance = base + attr*per + bonuses, clamped 5..95', () => {
  assert.equal(checkChance({ attr: 'wuxing', base: 30 }, ctx), 60);
  assert.equal(checkChance({ attr: 'wuxing', base: 30, per: 2, bonus: [{ when: { flag: 'prep' }, add: 15 }] }, ctx), 57);
  assert.equal(checkChance({ attr: 'wuxing', base: 30, bonus: [{ when: { flag: 'nope' }, add: 15 }] }, ctx), 60);
  assert.equal(checkChance({ attr: 'wuxing', base: 90 }, ctx), 95);
  assert.equal(checkChance({ attr: 'wuxing', base: -90 }, ctx), 5);
});
test('chance label rounds to tenths, clamped 1..9', () => {
  assert.equal(chanceLabel(60), '把握：六成');
  assert.equal(chanceLabel(57), '把握：六成');
  assert.equal(chanceLabel(95), '把握：九成');
  assert.equal(chanceLabel(5), '把握：一成');
  assert.equal(chanceLabel(34), '把握：三成');
});
test('roll outcomes with all four defined', () => {
  const c = { attr: 'wuxing', base: 30 };
  assert.equal(rollCheck(c, full, ctx, fixed(6)), 'crit');
  assert.equal(rollCheck(c, full, ctx, fixed(7)), 'success');
  assert.equal(rollCheck(c, full, ctx, fixed(60)), 'success');
  assert.equal(rollCheck(c, full, ctx, fixed(61)), 'fail');
  assert.equal(rollCheck(c, full, ctx, fixed(95)), 'fail');
  assert.equal(rollCheck(c, full, ctx, fixed(96)), 'fumble');
});
test('crit and fumble collapse when not defined', () => {
  const c = { attr: 'wuxing', base: 30 };
  assert.equal(rollCheck(c, { success: {}, fail: {} }, ctx, fixed(1)), 'success');
  assert.equal(rollCheck(c, { success: {}, fail: {} }, ctx, fixed(100)), 'fail');
});
test('rolls d100 inclusive', () => {
  let args; rollCheck({ attr: 'wuxing', base: 30 }, full, ctx, { int: (a, b) => { args = [a, b]; return 50; } });
  assert.deepEqual(args, [1, 100]);
});
