// Regression tests for the whole-branch review findings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { memoryStorage } from '../src/platform/storage.js';
import { endingScreen, turnScreen, reincarnateScreen } from '../src/ui/screens.js';
import { content, plainChoice, miniContent, opt, playToAction } from './helpers.js';

const enc = (obj) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj))));
function started(seed = 5, storage = memoryStorage(), c = content) {
  const g = createGame({ content: c, storage, seed }); const d = g.startSetup();
  g.begin({ ...plainChoice(), talents: d.slice(0, 3) }); playToAction(g); return g;
}
function exported(mutate) {
  const g = started(); g.act(g.actions()[0].id); g.choose(g.view().options[0].id);
  const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(g.exportSave()), (c) => c.charCodeAt(0))));
  mutate(data.life, data.meta);
  return enc(data);
}
const XSS = '<img src=x onerror=alert(1)>';

test('C1/C2: imports with malformed nested data are refused', () => {
  const cases = [
    (l) => { l.history = [null]; },
    (l) => { l.history = [{ age: XSS, turn: 0, event: 'e', option: 'o', result: 'done' }]; },
    (l) => { l.history = [{ age: 12, turn: 0, event: 5, option: 'o', result: 'done' }]; },
    (l) => { l.queue = [null]; },
    (l) => { l.queue = [{ event: 'x', due: 'soon' }]; },
    (l) => { l.items = [1]; },
    (l) => { l.talents = [{}]; },
    (l) => { l.name = XSS.repeat(20); },
    (l) => { l.age = '12'; },
    (l) => { l.current.resultText = 5; },
    (l) => { l.flags = { a: { nested: true } }; },
    (l) => { l.relations = { a: 'x' }; },
    (l) => { l.seen = { a: 'x' }; },
    (l) => { l.origin = 5; },
    (l, m) => { m.carry = { type: 'item', id: 5 }; },
    (l, m) => { m.lore = { k: 'yes' }; },
  ];
  for (const [i, mutate] of cases.entries()) {
    const g = started(9); const keep = structuredClone(g.state);
    assert.equal(g.importSave(exported(mutate)), false, `case ${i} should be refused`);
    assert.deepEqual(g.state, keep);
  }
  assert.equal(started(9).importSave(exported(() => {})), true);
});
test('C2: the same malformed data in storage is dropped at boot', () => {
  const st = memoryStorage(); const g = started(5, st);
  const raw = JSON.parse(st.get('fangu.life.v1')); raw.history = [null]; raw.phase = 'dead'; raw.death = 'oldage';
  st.set('fangu.life.v1', JSON.stringify(raw));
  const g2 = createGame({ content, storage: st, seed: 5 });
  assert.equal(g2.phase, 'title'); assert.equal(g2.hasSave(), false);
});
test('C1: screens escape every interpolated value', () => {
  const state = { lifeNo: XSS, name: XSS, age: XSS, lifespan: 80, stones: XSS, cultivation: XSS, need: XSS,
    attrs: { gengu: XSS, wuxing: 1, xinxing: 1, qiyun: 1, jiashi: 1 } };
  const ending = { name: XSS, text: XSS, epitaph: XSS, recap: [{ age: XSS, text: XSS }], inheritables: [{ type: XSS, id: XSS, name: XSS }] };
  const html = [
    endingScreen({ ending, state, realmName: XSS }),
    reincarnateScreen({ ending }),
    turnScreen({ phase: 'action', state, realmName: XSS, intro: XSS, actions: [{ id: XSS, name: XSS, desc: XSS }] }),
    turnScreen({ phase: 'event', state, realmName: XSS, view: { text: XSS, options: [{ id: XSS, text: XSS, chanceLabel: XSS, risk: true, lore: true }] } }),
    turnScreen({ phase: 'result', state, realmName: XSS, result: { text: XSS }, lastText: XSS }),
  ].join('');
  assert.ok(!html.includes('<img'), 'raw markup leaked into the page');
});
test('I1: opening setup and backing out keeps the life in progress', () => {
  const st = memoryStorage(); const g = started(5, st); const keep = structuredClone(g.state);
  g.toTitle(); g.startSetup();
  assert.equal(g.phase, 'setup');
  g.toTitle();
  assert.equal(g.hasSave(), true); assert.deepEqual(g.state, keep);
  assert.ok(g.exportSave() !== createGame({ content, storage: memoryStorage(), seed: 1 }).exportSave());
  assert.equal(g.resume(), true); assert.equal(g.phase, 'action');
  assert.equal(g.act(g.actions()[0].id), true);
});
test('I1: beginning a new life replaces the old one', () => {
  const g = started(5); g.toTitle();
  const d = g.startSetup(); g.begin({ ...plainChoice(), gender: 'm', talents: d.slice(0, 3) }); playToAction(g);
  assert.equal(g.state.gender, 'm'); assert.equal(g.state.turn, 0); assert.equal(g.phase, 'action');
});
test('I2: an engine error leaves state untouched and reports failure', () => {
  const c = miniContent([{ id: 'bad', when: { bogus: 1 }, text: 't', options: [opt()] }],
    { actions: [{ id: 'a1', name: '', priority: 1, effects: [{ stat: 'stones', add: 7 }] }] });
  const st = memoryStorage(); const g = started(5, st, c);
  const keep = structuredClone(g.state), saved = st.get('fangu.life.v1');
  assert.equal(g.act('a1'), false);
  assert.deepEqual(g.state, keep); assert.equal(g.phase, 'action'); assert.equal(st.get('fangu.life.v1'), saved);
  const c2 = miniContent([{ id: 'e', stop: true, text: 't', options: [opt('o1', [{ stat: 'stones', add: 3 }, { lore: 'k' }, { bogus: 1 }])] }]);
  const g2 = started(5, memoryStorage(), c2); g2.act('a1');
  const keep2 = structuredClone(g2.state);
  assert.equal(g2.choose('o1'), false);
  assert.deepEqual(g2.state, keep2); assert.equal(g2.phase, 'event'); assert.equal(g2.meta.lore.k, undefined);
});
test('I3: reloading or abandoning does not reroll the talent draw', () => {
  const st = memoryStorage();
  const first = createGame({ content, storage: st, seed: 111 }).startSetup();
  assert.deepEqual(createGame({ content, storage: st, seed: 222 }).startSetup(), first);
  const g = createGame({ content, storage: st, seed: 333 });
  const d = g.startSetup(); g.begin({ ...plainChoice(), talents: d.slice(0, 3) }); playToAction(g);
  g.toTitle();
  assert.deepEqual(g.startSetup(), first);
  const other = createGame({ content, storage: memoryStorage(), seed: 444 }).startSetup();
  assert.notDeepEqual(other, first);
});
test('I3: the draw changes after reincarnation', () => {
  const c = miniContent([{ id: 'e', limit: 'repeat', text: 't', options: [opt('o1', [{ die: 'slain' }])] }]);
  const g = createGame({ content: c, storage: memoryStorage(), seed: 5 });
  const d1 = g.startSetup(); g.begin({ ...plainChoice(), talents: d1.slice(0, 3) }); playToAction(g);
  g.act('a1'); g.choose('o1'); g.next(); g.reincarnate(null);
  assert.notDeepEqual(g.startSetup(), d1);
});
