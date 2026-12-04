// Round three of the interface: the two-tier status panel and the reading page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { turnScreen, paragraphs } from '../src/ui/screens.js';

const state = { lifeNo: 2, name: '林七', age: 14, lifespan: 90, stones: 3, cultivation: 10, need: 100, realm: 'mortal', startYear: 1000, attrs: { gengu: 5, wuxing: 4, xinxing: 7, qiyun: 4, jiashi: 3 }, goal: '今天，镇口测灵根' };
const event = (options, extra = {}) => turnScreen({ phase: 'event', state, realmName: '凡人', view: { text: '冬至前三天，天还黑着。\n“婶子，掌柜的要的是地契。”', options }, ...extra });

test('status panel: every value is still there, attributes and purse as six cells', () => {
  const html = event([]);
  for (const s of ['第二世', '林七', '玄黄历 1002 年', '14', '凡人初入', '寿元约余 <b>76</b> 载', '10 / 100', '银钱', '今天，镇口测灵根']) assert.ok(html.includes(s), s);
  assert.equal((html.match(/class="st-cell/g) ?? []).length, 6);
});

test('status panel: a value that moved is marked with its change, others are not', () => {
  const html = event([], { bumps: { xinxing: 1, stones: -3 } });
  assert.ok(/st-cell bump up"><span>心性<\/span><b>7<\/b><i class="delta"[^>]*>\+1<\/i>/.test(html));
  assert.ok(/st-cell stones bump down"><span>银钱<\/span><b>3<\/b><i class="delta"[^>]*>−3<\/i>/.test(html));
  assert.equal((html.match(/class="delta"/g) ?? []).length, 2);
  assert.ok(!event([]).includes('bump'));
});

test('choices: stems, odds as ten ticks with the tenths, the formula kept, 〔前世〕 and causes marked', () => {
  const html = event([
    { id: 'a', text: '挡在门口', chanceLabel: '把握：七成 · 看心性', breakdown: { chance: 65, base: 30, attr: 'xinxing', value: 7, per: 5, mods: [] } },
    { id: 'b', text: '算账', lore: true },
    { id: 'c', text: '去找陈叔', cause: { say: '你 12 岁时「帮过他」' } },
  ]);
  assert.ok(html.includes('>甲<') && html.includes('>乙<') && html.includes('>丙<'));
  assert.equal((html.match(/<i class="on"><\/i>/g) ?? []).length, 7);
  assert.ok(html.includes('把握七成') && html.includes('ticks hi') && html.includes('成功线 65'));
  assert.ok(html.includes('past-choice') && html.includes('〔前世〕'));
  assert.ok(html.includes('because-tag') && html.includes('你 12 岁时「帮过他」'));
});

test('reading page: the opening paragraph gets a large first character, speech is set as dialogue', () => {
  const html = event([]);
  assert.ok(html.includes('<p class="lede">冬至前三天'));
  assert.ok(/<p class="speech"><span class="say">“婶子/.test(html));
  assert.deepEqual(paragraphs('甲。\n乙。'), ['甲。', '乙。']);
});
