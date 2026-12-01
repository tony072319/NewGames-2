import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { memoryStorage } from '../src/platform/storage.js';
import { content, plainChoice, miniContent, opt, playToAction } from './helpers.js';

const fresh = (seed = 5, storage = memoryStorage(), c = content) => createGame({ content: c, storage, seed });
function started(seed = 5, storage = memoryStorage(), c = content) {
  const g = fresh(seed, storage, c); const d = g.startSetup(); g.begin({ ...plainChoice(), talents: d.slice(0, 3) }); playToAction(g); return g;
}
const killer = () => miniContent([{ id: 'e', limit: 'repeat', text: 't', options: [opt('o1', [{ die: 'slain' }, { lore: 'k' }])] }]);

test('phases from title through a turn', () => {
  const g = fresh();
  assert.equal(g.phase, 'title'); assert.equal(g.hasSave(), false);
  const drawn = g.startSetup();
  assert.equal(drawn.length, 10); assert.equal(g.phase, 'setup');
  g.begin({ ...plainChoice(), talents: drawn.slice(0, 3) }); playToAction(g);
  assert.equal(g.phase, 'action'); assert.equal(g.hasSave(), true);
  assert.equal(g.act(g.actions()[0].id), true); assert.equal(g.phase, 'event');
  assert.equal(g.choose(g.view().options[0].id), true); assert.equal(g.phase, 'result');
  assert.equal(g.next(), true);
  while (g.phase === 'event') { g.choose(g.view().options[0].id); g.next(); }   // later beats of the same scene
  assert.ok(['action', 'dead'].includes(g.phase));
});
test('calls in the wrong phase are harmless', () => {
  const g = fresh();
  assert.equal(g.act('cultivate'), false); assert.equal(g.choose('x'), false); assert.equal(g.next(), false);
  assert.deepEqual(g.actions(), []); assert.equal(g.view(), null); assert.equal(g.ending(), null);
  assert.equal(g.phase, 'title');
});
test('begin rejects talents that were not among the drawn ten', () => {
  const g = fresh(); const drawn = g.startSetup();
  const outsider = content.talents.map((t) => t.id).find((id) => !drawn.includes(id));
  assert.throws(() => g.begin({ ...plainChoice(), talents: [outsider, drawn[0], drawn[1]] }), /talents must be 3 of the drawn 10/);
  assert.equal(g.phase, 'setup');
});
test('reload mid-event resumes the same event and the same outcome', () => {
  const st = memoryStorage();
  const g1 = started(5, st); g1.act(g1.actions()[0].id);
  const view1 = g1.view();
  const g2 = fresh(5, st);
  assert.equal(g2.hasSave(), true); assert.equal(g2.phase, 'event');
  assert.deepEqual(g2.view(), view1);
  g1.choose(view1.options.at(-1).id); g2.choose(view1.options.at(-1).id);
  assert.deepEqual(g2.state, g1.state);
});
test('reload during setup returns to the title', () => {
  const st = memoryStorage(); const g = fresh(5, st); g.startSetup();
  assert.equal(fresh(5, st).phase, 'title');
});
test('corrupt or outdated saves are discarded', () => {
  const bad = memoryStorage(); bad.set('fangu.meta.v1', '{oops'); bad.set('fangu.life.v1', 'null');
  const g = fresh(1, bad);
  assert.equal(g.phase, 'title'); assert.equal(g.hasSave(), false); assert.equal(g.meta.lives, 0);
  assert.equal(bad.get('fangu.life.v1'), null);
  const old = memoryStorage(); old.set('fangu.meta.v1', JSON.stringify({ version: 0, lives: 9 }));
  assert.deepEqual(fresh(1, old).meta.lives, 0);
  const partial = memoryStorage(); partial.set('fangu.meta.v1', JSON.stringify({ version: 1, lives: 2 }));
  assert.equal(fresh(1, partial).meta.lives, 0);
  const life = memoryStorage(); life.set('fangu.life.v1', JSON.stringify({ phase: 'event' }));
  assert.equal(fresh(1, life).phase, 'title');
  const ghost = memoryStorage(); const g5 = started(5, ghost); g5.act(g5.actions()[0].id);
  const raw = JSON.parse(ghost.get('fangu.life.v1')); raw.current.event = 'deleted_event';
  ghost.set('fangu.life.v1', JSON.stringify(raw));
  assert.equal(fresh(5, ghost).phase, 'title');
});
test('a storage that throws does not break play', () => {
  const broken = { get() { throw new Error('denied'); }, set() { throw new Error('quota'); }, remove() { throw new Error('denied'); } };
  const g = started(5, broken);
  assert.equal(g.act(g.actions()[0].id), true);
});
test('death, ending, reincarnation and the next life', () => {
  const st = memoryStorage(); const c = killer();
  const g = started(5, st, c);
  g.act('a1'); g.choose('o1'); g.next();
  assert.equal(g.phase, 'dead');
  assert.equal(fresh(5, st, c).phase, 'dead');
  const e = g.ending(); assert.equal(e.id, 'e_slain');
  g.reincarnate(e.inheritables[0]);
  assert.equal(g.phase, 'title'); assert.equal(g.hasSave(), false); assert.equal(g.meta.lives, 1);
  assert.equal(st.get('fangu.life.v1'), null);
  assert.equal(JSON.parse(st.get('fangu.meta.v1')).lore.k, true);
  { const d = g.startSetup(); g.begin({ ...plainChoice(), talents: d.slice(0, 3) }); playToAction(g); }
  assert.equal(g.state.lifeNo, 2); assert.ok(g.state.talents.includes(e.inheritables[0].id));
});
test('each life uses a different seed', () => {
  const c = killer(); const g = started(5, memoryStorage(), c); const name1 = g.state.name;
  const names = new Set([name1]);
  for (let i = 0; i < 6; i++) { g.act('a1'); g.choose('o1'); g.next(); g.reincarnate(null); const d = g.startSetup(); g.begin({ ...plainChoice(), talents: d.slice(0, 3) }); playToAction(g); names.add(g.state.name); }
  assert.ok(names.size > 2);
});
test('export and import round-trip; garbage import is refused and changes nothing', () => {
  const g1 = started(5); g1.act(g1.actions()[0].id);
  const text = g1.exportSave();
  const g4 = fresh(9);
  assert.equal(g4.importSave(text), true);
  assert.deepEqual(g4.state, g1.state); assert.deepEqual(g4.meta, g1.meta); assert.equal(g4.phase, 'event');
  assert.deepEqual(g4.view(), g1.view());
  const keepS = structuredClone(g4.state), keepM = structuredClone(g4.meta);
  for (const junk of ['%%%not a save%%%', '', 'aGVsbG8=', btoa(JSON.stringify({ meta: { version: 1 } })), btoa('null')]) {
    assert.equal(g4.importSave(junk), false);
    assert.deepEqual(g4.state, keepS); assert.deepEqual(g4.meta, keepM);
  }
});
test('export without a life in progress carries only meta', () => {
  const g = fresh(); g.meta.lives = 3;
  const g2 = started(1);
  assert.equal(g2.importSave(g.exportSave()), true);
  assert.equal(g2.meta.lives, 3); assert.equal(g2.phase, 'title'); assert.equal(g2.hasSave(), false);
});
