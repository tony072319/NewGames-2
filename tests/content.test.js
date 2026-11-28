import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../src/platform/loader.js';
import { loadContentNode } from '../tools/load-node.js';

const base = {
  'index.json': { startYear: 1, events: ['e.json'], files: { realms: 'r.json', actions: 'r.json', talents: 'r.json', origins: 'r.json', names: 'n.json', endings: 'r.json', epitaphs: 'r.json', lexicon: 'n.json', npcs: 'r.json', items: 'r.json' } },
  'r.json': [], 'n.json': {},
};
const reader = (files) => async (p) => { if (!(p in files)) throw new Error('missing ' + p); return structuredClone(files[p]); };
const ev = (id, kind) => ({ id, kind, text: 't', options: [] });

test('placeholder pack loads', async () => {
  const c = await loadContentNode();
  assert.equal(c.realms.length, 6);
  assert.equal(c.startYear, 1000);
  assert.equal(c.fallbackEvent.kind, 'fallback');
  assert.equal(c.eventById.get(c.events[0].id), c.events[0]);
  assert.ok(c.talents.length >= 10);
  assert.ok(c.names.surnames.length >= 10);
  assert.ok(Array.isArray(c.lexicon.terms));
});
test('events from several files are merged and kind defaults to random', async () => {
  const c = await loadContent(reader({ ...base, 'index.json': { ...base['index.json'], events: ['e.json', 'f.json'] }, 'e.json': [ev('a', 'fallback')], 'f.json': [{ id: 'b', text: 't', options: [] }] }));
  assert.equal(c.events.length, 2); assert.equal(c.eventById.get('b').kind, 'random');
});
test('duplicate event id rejected', async () => {
  await assert.rejects(loadContent(reader({ ...base, 'e.json': [ev('a', 'fallback'), ev('a', 'random')] })), /duplicate event id: a/);
});
test('exactly one fallback required', async () => {
  await assert.rejects(loadContent(reader({ ...base, 'e.json': [ev('a', 'random')] })), /need exactly one fallback event/);
  await assert.rejects(loadContent(reader({ ...base, 'e.json': [ev('a', 'fallback'), ev('b', 'fallback')] })), /need exactly one fallback event/);
});
