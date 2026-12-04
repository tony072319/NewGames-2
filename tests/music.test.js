import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { pickMood } from '../src/ui/sound.js';

const root = new URL('../', import.meta.url);
const music = JSON.parse(readFileSync(new URL('content/music.json', root), 'utf8'));
const credits = readFileSync(new URL('audio/CREDITS.md', root), 'utf8');
const places = JSON.parse(readFileSync(new URL('content/places.json', root), 'utf8'));

test('music: every pool has 1-3 pieces, and every piece exists and is credited', () => {
  for (const [mood, list] of Object.entries(music.moods)) {
    assert.ok(Array.isArray(list) && list.length >= 1 && list.length <= 3, `${mood} has ${list.length} pieces`);
    for (const f of list) {
      assert.ok(existsSync(new URL(f, root)), `${f} is missing`);
      assert.ok(statSync(new URL(f, root)).size <= 6 * 1024 * 1024, `${f} is over 6 MB`);
      assert.ok(credits.includes(f.replace('audio/', '')), `${f} is not in audio/CREDITS.md`);
    }
  }
});

test('music: places, chapters and endings only name moods that exist', () => {
  const named = [...Object.values(music.places), ...Object.values(music.chapters), ...Object.values(music.endings ?? {}), music.dead, music.default];
  for (const m of named) assert.ok(music.moods[m], `unknown mood ${m}`);
  for (const ch of music.chapterFirst ?? []) assert.ok(music.chapters[ch], `chapterFirst ${ch} has no mood`);
  const ids = new Set((places.places ?? places).map((p) => p.id));
  for (const id of Object.keys(music.places)) assert.ok(ids.has(id), `unknown place ${id}`);
});

test('music: chapter one plays the youth piece wherever the player is', () => {
  assert.equal(pickMood(music, { phase: 'action', chapter: 1, here: 'p0', year: 1030 }), 'youth');
  assert.equal(pickMood(music, { phase: 'action', chapter: 1, here: 'p1', year: 1030 }), 'youth');
  assert.equal(pickMood(music, { phase: 'action', chapter: 1, here: 'p1', year: 1001, age: 13 }), 'youth');
  // Past 14 the chapter-one piece stops, even while later chapters are unwritten and the number stays 1.
  assert.equal(pickMood(music, { phase: 'action', chapter: 1, here: 'p1', year: 1010, age: 20 }), music.places.p1);
  assert.equal(pickMood(music, { phase: 'action', chapter: 1, here: 'p5', year: 1010, age: 20 }), 'sect');
  // Later chapters still follow the place.
  assert.equal(pickMood(music, { phase: 'action', chapter: 2, here: 'p0', year: 1040 }), 'town');
  assert.equal(pickMood(music, { phase: 'action', chapter: 4, here: 'p0', year: 1046 }), 'calamity');
  assert.equal(pickMood(music, { phase: 'action', chapter: 3, here: 'p0', year: 1240 }), 'end');
  assert.equal(pickMood(music, { phase: 'dead', ending: 'e_world_end' }), 'end');
  assert.equal(pickMood(music, {}), music.default);
});
