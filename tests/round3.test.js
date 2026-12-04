// Third round: names, people and places met, place-bound events, rarity tiers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { content, miniContent, opt, makeCtx } from './helpers.js';
import { createRng } from '../src/engine/rng.js';
import { newMeta } from '../src/engine/meta.js';
import { newLife, cleanName, drawTalents } from '../src/engine/setup.js';
import { act, choose } from '../src/engine/life.js';
import { pickEvent } from '../src/engine/select.js';
import { evalCond } from '../src/engine/conditions.js';
import { mentions } from '../src/engine/mentions.js';

const choice = (extra = {}) => ({ gender: 'm', talents: ['t_sturdy', 't_bookish', 't_calm'], attrs: { gengu: 4, wuxing: 4, xinxing: 4, qiyun: 4, jiashi: 4 }, ...extra });

test('a typed name is used; markup is stripped; bad names are refused', () => {
  assert.equal(newLife(content, newMeta(), createRng(1), choice({ name: ' 林 <b>七 ' })).name, '林b七');
  assert.equal(cleanName(''), null);
  assert.equal(cleanName('一二三四五六七'), null);
  assert.throws(() => newLife(content, newMeta(), createRng(1), choice({ name: '   ' })), /bad name/);
});

test('typing a name does not change what else the life rolls', () => {
  const a = newLife(content, newMeta(), createRng(7), choice());
  const b = newLife(content, newMeta(), createRng(7), choice({ name: '张三' }));
  assert.equal(a.origin, b.origin);
});

test('mentions finds people by name or alias, and places', () => {
  const m = mentions(content, '周秀才在青石镇的私塾里，阿蘅从后山回来。');
  assert.ok(m.npcs.includes('zhou_xiucai') && m.npcs.includes('aheng'));
  assert.ok(m.places.includes('p0') && m.places.includes('p2'));
});

test('people named in an event become met, and the met condition sees them', () => {
  const c = miniContent([{ id: 'e', text: '陈屠户抬头看了你一眼。', options: [opt()] }], { npcs: content.npcs, places: content.places });
  const ctx = makeCtx(1, c);
  assert.equal(evalCond({ met: 'chen_tuhu' }, ctx), false);
  act(ctx, 'a1');
  assert.equal(evalCond({ met: 'chen_tuhu' }, ctx), true);
});

test('an event set somewhere only comes from an action that goes there', () => {
  const c = miniContent([
    { id: 'school', text: 't', at: ['school'], options: [opt()] },
    { id: 'any', text: 't', options: [opt()] },
  ]);
  c.actions = [{ id: 'farm', name: 'f', at: ['field'] }, { id: 'study', name: 's', at: ['school'] }];
  const ctx = makeCtx(1, c);
  for (let i = 0; i < 30; i++) assert.notEqual(pickEvent(ctx, 'farm').id, 'school');
  const seen = new Set(); for (let i = 0; i < 30; i++) seen.add(pickEvent(ctx, 'study').id);
  assert.ok(seen.has('school'));
});

test('every talent has a rarity from 1 to 5 and the top tiers are well stocked', () => {
  for (const t of content.talents) assert.ok([1, 2, 3, 4, 5].includes(t.rarity), t.id);
  assert.ok(content.talents.filter((t) => t.rarity >= 3).length >= 20);
  let high = 0;
  for (let s = 0; s < 200; s++) if (drawTalents(content, createRng(s)).some((id) => content.talents.find((t) => t.id === id).rarity >= 4)) high++;
  assert.ok(high > 100, `a draw of ten should usually show a rare talent (${high}/200)`);
});

test('the history remembers which action a turn began with', () => {
  const c = miniContent([{ id: 'e', text: 't', options: [opt()] }]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, 'o1');
  assert.equal(ctx.state.history[0].action, 'a1');
});

test('conditional paragraphs come back as echoes, marked by whether a past life or a choice caused them', async () => {
  const { eventView } = await import('../src/engine/life.js');
  const c = miniContent([{ id: 'e', text: '正文。', loreText: [
    { when: { flag: 'helped' }, text: '他记得你帮过他。' },
    { when: { lore: 'k' }, text: '你上辈子见过他。' },
    { when: { flag: 'never' }, text: '不会出现。' },
  ], options: [opt()] }]);
  const ctx = makeCtx(1, c);
  ctx.state.flags.helped = true; ctx.meta.lore.k = true;
  act(ctx, 'a1');
  const v = eventView(ctx);
  // No recorded choice behind the flag: the paragraph is plain story, not a boxed 前情.
  assert.equal(v.body, '正文。\n他记得你帮过他。');
  assert.deepEqual(v.echoes, [{ text: '你上辈子见过他。', past: true, cause: null }]);
  assert.equal(v.text, '正文。\n他记得你帮过他。\n你上辈子见过他。');
});

test('starting over wipes every life, past-life memories and the codex', async () => {
  const { createGame } = await import('../src/engine/game.js');
  const { memoryStorage } = await import('../src/platform/storage.js');
  const storage = memoryStorage();
  const g = createGame({ content, storage, seed: 3 });
  const d = g.startSetup(); g.begin({ gender: 'f', talents: d.slice(0, 3), attrs: { gengu: 4, wuxing: 4, xinxing: 4, qiyun: 4, jiashi: 4 } });
  g.meta.lore.k = true; g.meta.lives = 4;
  g.resetAll();
  assert.equal(g.phase, 'title'); assert.equal(g.hasSave(), false);
  assert.equal(g.meta.lives, 0); assert.deepEqual(g.meta.lore, {});
  const again = createGame({ content, storage, seed: 9 });
  assert.equal(again.meta.lives, 0); assert.equal(again.hasSave(), false);
});

test('{亲:…|…} picks the wording for a life with or without parents', async () => {
  const { renderText } = await import('../src/engine/text.js');
  const t = '{亲:你爹在地里|你一个人}干活。';
  assert.equal(renderText(t, { name: 'x', gender: 'm', flags: {} }), '你爹在地里干活。');
  assert.equal(renderText(t, { name: 'x', gender: 'm', flags: { no_parents: true } }), '你一个人干活。');
});

test('a foundling or an orphan talent has no parents', () => {
  const orphan = newLife(content, newMeta(), createRng(1), { ...choice(), talents: ['t_orphan', 't_sturdy', 't_calm'] });
  assert.equal(orphan.flags.no_parents, true);
});

test('a checked choice records which attribute was tested and how it went', () => {
  const c = miniContent([{ id: 'e', text: 't', options: [{ id: 'c', text: 'c', check: { attr: 'xinxing', base: 200 }, outcomes: { success: { text: 'ok', effects: [] }, fail: { text: 'no', effects: [] } } }] }]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, 'c');
  const k = ctx.state.current.check;
  assert.equal(k.attr, 'xinxing'); assert.equal(k.key, 'success');
  assert.ok(k.roll >= 1 && k.roll <= 100); assert.equal(k.chance, 95);
});

test('what comes due happens at the start of a turn, before the player chooses', async () => {
  const { next, startTurn } = await import('../src/engine/life.js');
  const c = miniContent([{ id: 'r', text: 't', options: [opt()] }, { id: 'f', kind: 'chain', text: 't', options: [opt()] }]);
  const ctx = makeCtx(1, c);
  ctx.state.queue.push({ event: 'f', due: 1 });
  act(ctx, 'a1'); assert.equal(ctx.state.current.event, 'r');
  choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.phase, 'event'); assert.equal(ctx.state.current.event, 'f'); assert.equal(ctx.state.current.prelude, true);
  const turn = ctx.state.turn;
  choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.phase, 'action'); assert.equal(ctx.state.turn, turn);
  assert.equal(typeof startTurn, 'function');
});

test('the people of the last scenes make their next scene more likely', async () => {
  const { pickEvent } = await import('../src/engine/select.js');
  const c = miniContent([
    { id: 'hers', text: 't', about: ['aheng'], limit: 'repeat', options: [opt()] },
    { id: 'other', text: 't', about: ['zhou_xiucai'], limit: 'repeat', options: [opt()] },
  ]);
  const ctx = makeCtx(3, c);
  ctx.state.recent = ['aheng'];
  let hers = 0; for (let i = 0; i < 400; i++) if (pickEvent(ctx, 'a1').id === 'hers') hers++;
  assert.ok(hers > 240, `expected the continuing story to dominate, got ${hers}/400`);
});

// The rewrite (2026-12): every life is the same child of the same farm family, so the other
// origins and the orphan talent are retired: kept for old saves, never drawn.
test('retired origins and talents are never drawn', () => {
  for (let s = 1; s < 30; s++) {
    const life = newLife(content, newMeta(), createRng(s), choice());
    assert.equal(life.origin, 'farmer');
    assert.ok(!drawTalents(content, createRng(s)).includes('t_orphan'));
  }
});

test('a sect disciple living on the mountain is not offered town errands', async () => {
  const { availableActions } = await import('../src/engine/select.js');
  const ctx = makeCtx(5);
  ctx.state.flags.sect_disciple = true;
  for (let i = 0; i < 20; i++) {
    ctx.state.offered = null;
    for (const a of availableActions(ctx)) assert.ok(!['m_butcher', 'm_farm', 'm_school', 'm_market'].includes(a.id), a.id);
  }
});

test('two chronicles of the same year happen the same day', async () => {
  const { next, startTurn } = await import('../src/engine/life.js');
  const c = miniContent([
    { id: 'c1', kind: 'chronicle', year: 1000, text: 't', options: [opt()] },
    { id: 'c2', kind: 'chronicle', year: 1000, text: 't', options: [opt()] },
  ]);
  const ctx = makeCtx(1, c);
  startTurn(ctx); assert.equal(ctx.state.current.event, 'c1');
  choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.phase, 'event'); assert.equal(ctx.state.current.event, 'c2'); assert.equal(ctx.state.turn, 0);
  choose(ctx, 'o1'); next(ctx);
  assert.equal(ctx.state.phase, 'action'); assert.equal(ctx.state.turn, 0);
});

test('a later paragraph names the choice that caused it, and the choice hinted it would matter', async () => {
  const { eventView, next } = await import('../src/engine/life.js');
  const c = miniContent([
    { id: 'a', text: 't', limit: 'ever', options: [{ id: 'give', text: '把饼给他', outcome: { text: 'r', effects: [{ flag: 'gave', set: true }, { queue: 'b', after: 1 }] } }] },
    { id: 'b', kind: 'chain', text: 't', loreText: [{ when: { flag: 'gave' }, text: '他记得那块饼。' }], options: [opt()] },
  ]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, 'give');
  assert.ok(ctx.state.current.hints.includes('这个选择，日后会有回响。'));
  assert.ok(ctx.state.current.hints.includes('这件事，还没完。'));
  next(ctx);
  assert.equal(ctx.state.current.event, 'b');
  const v = eventView(ctx);
  assert.equal(v.echoes[0].cause.say, '你 12 岁时「把饼给他」');
  assert.equal(v.cause.say, '你 12 岁时「把饼给他」');
  assert.equal(ctx.state.marks['flag:gave'].echoed, true);
});

test('a check can be explained: attribute, base, and the named bonuses that apply', async () => {
  const { checkBreakdown } = await import('../src/engine/checks.js');
  const ctx = makeCtx(1);
  ctx.state.attrs.gengu = 6; ctx.state.items.push('copper_charm');
  const b = checkBreakdown({ attr: 'gengu', base: 20, bonus: [{ when: { item: 'copper_charm' }, add: 10 }, { when: { flag: 'nope' }, add: 30 }] }, ctx);
  assert.deepEqual(b, { attr: 'gengu', value: 6, per: 5, base: 20, mods: [{ label: '铜钱护符', add: 10 }], chance: 60 });
});

test('an everyday event rarely comes straight back after itself', async () => {
  const { pickEvent } = await import('../src/engine/select.js');
  const c = miniContent([
    { id: 'pawn', text: 't', limit: 'repeat', options: [opt()] },
    { id: 'other', text: 't', limit: 'repeat', options: [opt()] },
  ]);
  const ctx = makeCtx(4, c);
  ctx.state.recentEvents = ['pawn'];
  let again = 0; for (let i = 0; i < 400; i++) if (pickEvent(ctx, 'a1').id === 'pawn') again++;
  assert.ok(again < 80, `expected a just-seen event to be rare, got ${again}/400`);
});

test('after 1046 a disciple has no sect left, unless the massacre was prevented', async () => {
  const { startTurn } = await import('../src/engine/life.js');
  const ctx = makeCtx(2);
  ctx.state.flags.sect_disciple = true;
  ctx.state.age = 12 + 47;
  startTurn(ctx);
  assert.equal(ctx.state.flags.left_sect, true);
  const saved = makeCtx(2);
  saved.state.flags.sect_disciple = true; saved.state.flags.f_family_saved = true;
  saved.state.age = 12 + 47;
  startTurn(saved);
  assert.equal(saved.state.flags.left_sect, undefined);
});

test('changes from several scenes of one story add up per item', async () => {
  const { mergeChanges } = await import('../src/engine/life.js');
  assert.deepEqual(mergeChanges([{ text: '阿蘅 好感 +5', tone: 'up' }, { text: '修为 +50', tone: 'up' }, { text: '阿蘅 好感 +7', tone: 'up' }, { text: '获得 木簪', tone: 'gain' }]),
    [{ text: '阿蘅 好感 +12', tone: 'up' }, { text: '修为 +50', tone: 'up' }, { text: '获得 木簪', tone: 'gain' }]);
});

test('breaking through, silver trades ten to one for spirit stones', async () => {
  const { applyEffects } = await import('../src/engine/effects.js');
  const ctx = makeCtx(1);
  ctx.state.stones = 37;
  applyEffects([{ realm: 'up' }], ctx);
  assert.equal(ctx.state.realm, 'qi'); assert.equal(ctx.state.stones, 3);
});
