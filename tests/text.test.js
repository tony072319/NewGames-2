import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderText } from '../src/engine/text.js';
import { LABELS, ATTR_NAMES } from '../src/engine/labels.js';

test('name and gender placeholders', () => {
  assert.equal(renderText('{名}，{g:师弟|师妹}请留步。', { name: '陈九', gender: 'f' }), '陈九，师妹请留步。');
  assert.equal(renderText('{名}，{g:师弟|师妹}请留步。', { name: '陈九', gender: 'm' }), '陈九，师弟请留步。');
  assert.equal(renderText('{g:公子|姑娘}{g:他|她}', { name: 'x', gender: 'f' }), '姑娘她');
});
test('plain text and unknown braces untouched', () => {
  assert.equal(renderText('没有占位', { name: '陈九', gender: 'm' }), '没有占位');
  assert.equal(renderText('{别的}', { name: '陈九', gender: 'm' }), '{别的}');
  assert.equal(renderText(undefined, { name: '陈九', gender: 'm' }), '');
});
test('labels', () => {
  assert.equal(LABELS.risk, '【险】'); assert.equal(LABELS.lore, '〔前世〕');
  assert.deepEqual(ATTR_NAMES, { gengu: '根骨', wuxing: '悟性', xinxing: '心性', qiyun: '气运', jiashi: '家世' });
});
