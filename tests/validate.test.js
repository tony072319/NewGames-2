import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from '../tools/validate.js';
import { content as realContent } from './helpers.js';

const zh = (n, ch = '字') => ch.repeat(n);
const out = (effects = []) => ({ text: zh(50), effects });
function valid() {
  const realms = structuredClone(realContent.realms);
  const events = [
    { id: 'fb', kind: 'fallback', limit: 'repeat', text: zh(80, '甲'), options: [{ id: 'on', text: '继续', outcome: out() }] },
    { id: 'bt', kind: 'breakthrough', stage: ['mortal', 'qi', 'foundation', 'core', 'nascent'], limit: 'repeat', text: zh(80, '乙'),
      options: [{ id: 'go', text: '突破', check: { attr: 'gengu', base: 20 }, outcomes: { success: out([{ realm: 'up' }]), fail: out() } }] },
    { id: 'r1', kind: 'random', text: zh(80, '丙'), options: [{ id: 'a', text: '选项', outcome: out([{ flag: 'f1', set: true }, { lore: 'l1' }, { queue: 'c1', after: 1 }]) }] },
    { id: 'c1', kind: 'chain', text: zh(80, '丁'), when: { all: [{ flag: 'f1' }, { lore: 'l1' }] }, options: [{ id: 'a', text: '选项', outcome: out() }] },
  ];
  return {
    startYear: 1000, realms,
    actions: [{ id: 'breakthrough', name: 'b', effects: [] }, { id: 'a1', name: 'a', effects: [] }],
    talents: [{ id: 't1', name: 't', desc: 'd', rarity: 1, effects: [] }],
    origins: [{ id: 'o1', name: 'o', text: 't', effects: [] }],
    names: { surnames: ['陈'], male: ['九'], female: ['蘅'] },
    endings: [{ id: 'e0', name: 'n', priority: 0, text: zh(120) }],
    epitaphs: [{ id: 'p0', priority: 0, text: zh(20) }],
    lexicon: { terms: [{ canon: '炼气', variants: ['练气'] }] },
    npcs: [{ id: 'n1', name: 'n', desc: 'd' }], items: [{ id: 'i1', name: 'i', desc: 'd' }],
    events, eventById: new Map(events.map((e) => [e.id, e])), fallbackEvent: events[0],
  };
}
const rules = (c) => [...new Set(validateContent(c).errors.map((e) => e.rule))].sort();
const broken = (mutate) => { const c = valid(); mutate(c); return rules(c); };
const r1 = (c) => c.events[2];

test('the minimal valid pack and the placeholder pack are clean', () => {
  assert.deepEqual(validateContent(valid()).errors, []);
  const real = validateContent(realContent);
  assert.deepEqual(real.errors, []);
});
test('issues carry rule, where and message', () => {
  const c = valid(); delete r1(c).text;
  const e = validateContent(c).errors[0];
  assert.equal(e.rule, 'schema'); assert.match(e.where, /r1/); assert.ok(e.message.length > 0);
});
test('schema', () => {
  assert.deepEqual(broken((c) => { delete r1(c).text; }), ['schema']);
  assert.deepEqual(broken((c) => { c.events[0].options = []; }), ['schema']);
  assert.deepEqual(broken((c) => { delete c.events[0].options[0].outcome; }), ['schema']);
  assert.deepEqual(broken((c) => { delete c.events[1].options[0].outcomes.fail; }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).kind = 'weird'; }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).limit = 'weird'; }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).when = { bogus: 1 }; }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).options[0].outcome.effects.push({ bogus: 1 }); }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).kind = 'chronicle'; }), ['schema']);
  assert.deepEqual(broken((c) => { r1(c).options.push({ ...structuredClone(r1(c).options[0]) }); }), ['schema']);
});
test('ref', () => {
  const eff = (e) => (c) => { r1(c).options[0].outcome.effects.push(e); };
  assert.deepEqual(broken(eff({ queue: 'nope', after: 1 })), ['ref']);
  assert.deepEqual(broken(eff({ item: 'nope', give: true })), ['ref']);
  assert.deepEqual(broken(eff({ talent: 'nope', give: true })), ['ref']);
  assert.deepEqual(broken(eff({ rel: 'nope', add: 1 })), ['ref']);
  assert.deepEqual(broken(eff({ attr: 'nope', add: 1 })), ['ref']);
  assert.deepEqual(broken(eff({ stat: 'nope', add: 1 })), ['ref']);
  assert.deepEqual(broken(eff({ codex: 'npcs', id: 'nope' })), ['ref']);
  assert.deepEqual(broken((c) => { r1(c).when = { item: 'nope' }; }), ['ref']);
  assert.deepEqual(broken((c) => { r1(c).when = { realmGte: 'nope' }; }), ['ref']);
  assert.deepEqual(broken((c) => { r1(c).stage = ['nope']; }), ['ref']);
  assert.deepEqual(broken((c) => { r1(c).actions = ['nope']; }), ['ref']);
  assert.deepEqual(broken((c) => { c.events[1].options[0].check.attr = 'nope'; }), ['ref']);
});
test('length', () => {
  assert.deepEqual(broken((c) => { r1(c).text = zh(59); }), ['length']);
  assert.deepEqual(broken((c) => { r1(c).text = zh(301); }), ['length']);
  assert.deepEqual(broken((c) => { r1(c).options[0].text = zh(21); }), ['length']);
  assert.deepEqual(broken((c) => { r1(c).options[0].outcome.text = zh(39); }), ['length']);
  assert.deepEqual(broken((c) => { r1(c).options[0].outcome.text = zh(221); }), ['length']);
  assert.deepEqual(broken((c) => { c.endings[0].text = zh(401); }), ['length']);
  assert.deepEqual(broken((c) => { c.events[1].text = zh(400, '乙'); c.events[1].options[0].outcomes.fail.text = zh(400); }), []);
  assert.deepEqual(broken((c) => { c.events[1].text = zh(401, '乙'); }), ['length']);
});
test('placeholders do not count toward length', () => {
  assert.deepEqual(broken((c) => { r1(c).text = zh(295, '丙') + '{g:师弟师弟师弟|师妹师妹师妹}{名}'; }), []);
});
test('lexicon', () => {
  assert.deepEqual(broken((c) => { r1(c).text = zh(70, '丙') + '练气'; }), ['lexicon']);
  assert.deepEqual(broken((c) => { c.talents[0].desc = '练气'; }), ['lexicon']);
});
test('unset-flag', () => {
  assert.deepEqual(broken((c) => { r1(c).when = { flag: 'never_set' }; }), ['unset-flag']);
  assert.deepEqual(broken((c) => { r1(c).options[0].when = { lore: 'never_set' }; }), ['unset-flag']);
  assert.deepEqual(broken((c) => { c.events[1].options[0].check.bonus = [{ when: { flag: 'never_set' }, add: 5 }]; }), ['unset-flag']);
});
test('orphan-chain', () => {
  assert.deepEqual(broken((c) => { r1(c).options[0].outcome.effects = [{ flag: 'f1', set: true }, { lore: 'l1' }]; }), ['orphan-chain']);
});
test('fallbacks', () => {
  assert.deepEqual(broken((c) => { c.endings[0].when = { death: 'x' }; }), ['fallbacks']);
  assert.deepEqual(broken((c) => { c.epitaphs[0].when = { realm: 'qi' }; }), ['fallbacks']);
  assert.deepEqual(broken((c) => { c.events[1].stage = ['mortal']; }), ['fallbacks']);
});
test('duplicate is a warning, not an error', () => {
  const c = valid(); r1(c).text = c.events[3].text;
  const r = validateContent(c);
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.rule === 'duplicate'));
  assert.equal(validateContent(valid()).warnings.filter((w) => w.rule === 'duplicate').length, 0);
});
