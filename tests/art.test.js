import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setArt, endingArt, breakthroughArt, chapterArt, breakthroughScene, endingScene, mapScenery } from '../src/ui/art.js';
import { endingScreen, celebrateOverlay, bagScreen, journalScreen, mapScreen, peopleScreen } from '../src/ui/screens.js';

const pic = (src) => ({ src, name: '画', credit: '某人' });
const state = { lifeNo: 1, name: '林七', age: 60, chapter: 3 };
const ending = { id: 'e_x', name: '结局', text: '正文', epitaph: '墓志', recap: [], memories: [], inheritables: [] };

test('ending art: own picture, else the chapter picture, else none', () => {
  setArt({ chapters: { 3: pic('img/ch3.jpg') }, endings: { e_x: pic('img/ex.jpg') } });
  assert.equal(endingArt('e_x', 3).src, 'img/ex.jpg');
  assert.equal(endingArt('e_other', 3).src, 'img/ch3.jpg');
  assert.equal(endingArt('e_other', 2), null);
  assert.equal(endingArt('e_other'), null);
  setArt({ endings: { e_x: { src: '' } } });
  assert.equal(endingArt('e_x', 3), null, 'an entry without a src is ignored');
});

test('missing or malformed art keys never throw', () => {
  for (const a of [null, undefined, {}, { endings: null, breakthrough: 'x' }, { endings: 'oops' }]) {
    setArt(a);
    assert.equal(endingArt('e_x', 1), null);
    assert.equal(breakthroughArt(), null);
    assert.equal(chapterArt(1), null);
  }
});

test('ending screen shows the ending picture with its credit, or a drawn scene', () => {
  setArt({ endings: { e_x: pic('img/ex.jpg') } });
  let html = endingScreen({ ending, state, realmName: '筑基' });
  assert.ok(html.includes('src="img/ex.jpg"'));
  assert.ok(html.includes('图：画 · 某人'));
  setArt({});
  html = endingScreen({ ending, state, realmName: '筑基' });
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('scene-3'), 'falls back to the ink scene of the chapter the life ended in');
  assert.ok(endingScene(0).includes('scene-5'));
});

test('breakthrough overlay: picture when there is one, drawn circle when not', () => {
  const c = { realm: '炼气', id: 'qi', age: 16, gain: 20, lifespan: 100 };
  setArt({});
  let html = celebrateOverlay(c);
  assert.ok(html.includes('scene-bt') && html.includes('class="enso"'));
  assert.ok(!html.includes('<img'));
  setArt({ breakthrough: pic('img/bt.jpg') });
  html = celebrateOverlay(c);
  assert.ok(html.includes('src="img/bt.jpg"') && html.includes('scene-bt'), 'drawn scene stays beneath the picture');
  assert.ok(html.includes('图：画 · 某人'));
  assert.ok(breakthroughScene().startsWith('<svg'));
});

test('album pages render as sheets and escape their text', () => {
  const XSS = '<img src=x>';
  const html = [
    bagScreen({ stones: 3, items: [{ name: XSS, desc: XSS }], talents: [], attrs: { gengu: 1, wuxing: 2, xinxing: 3, qiyun: 4, jiashi: 5 }, realm: 'mortal' }),
    journalScreen([{ age: 12, year: 1000, summary: XSS, choice: XSS, major: true }]),
    peopleScreen([{ name: XSS, desc: XSS, rel: 5 }]),
  ].join('');
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('class="leaf') && html.includes('leaf-head'));
  const map = mapScreen({ regions: [{ id: 'a', name: 'A', x: 10, y: 10, known: true, here: true, places: [] }, { id: 'b', name: 'B', x: 50, y: 60, known: false, places: [] }], roads: [['a', 'b']], selected: 'a', places: {} });
  assert.ok(map.includes('class="road') && map.includes('map-scenery'));
  assert.ok(mapScenery().includes('m-hill'));
});
