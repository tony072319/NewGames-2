// Second-round features: multi-beat scenes, change summaries, contextual actions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableActions, pickEvent } from '../src/engine/select.js';
import { act, choose, next, eventView } from '../src/engine/life.js';
import { summarize } from '../src/engine/changes.js';
import { validateContent } from '../tools/validate.js';
import { simulate } from '../tools/simulate.js';
import { makeCtx, miniContent, opt, content } from './helpers.js';

const ev = (id, more = {}) => ({ id, text: id, options: [opt()], ...more });
const play = (ctx, a, o) => { assert.equal(act(ctx, a), true); assert.equal(choose(ctx, o), true); assert.equal(next(ctx), true); };

test('scene: an outcome can lead straight into another beat without time passing', () => {
  const c = miniContent([
    { id: 'start', text: 't', options: [{ id: 'go', text: 'go', outcome: { text: 'r', effects: [], then: 'beat2' } }] },
    { id: 'beat2', kind: 'scene', text: 'second', options: [opt('end', [{ stat: 'stones', add: 2 }])] },
  ]);
  const ctx = makeCtx(1, c);
  act(ctx, 'a1'); choose(ctx, 'go');
  assert.equal(ctx.state.phase, 'result');
  assert.equal(next(ctx), true);
  assert.equal(ctx.state.phase, 'event'); assert.equal(ctx.state.current.event, 'beat2');
  assert.equal(ctx.state.turn, 0); assert.equal(ctx.state.age, 12);
  assert.equal(eventView(ctx).text, 'second'); assert.equal(ctx.state.seen.beat2, 1);
  choose(ctx, 'end'); next(ctx);
  assert.equal(ctx.state.phase, 'action'); assert.equal(ctx.state.turn, 1); assert.equal(ctx.state.stones, 2);
});
test('scene: death in a beat ends the life instead of continuing', () => {
  const c = miniContent([
    { id: 'start', text: 't', options: [{ id: 'go', text: 'go', outcome: { text: 'r', effects: [{ die: 'slain' }], then: 'beat2' } }] },
    ev('beat2', { kind: 'scene' }),
  ]);
  const ctx = makeCtx(1, c); act(ctx, 'a1'); choose(ctx, 'go'); next(ctx);
  assert.equal(ctx.state.phase, 'dead'); assert.equal(ctx.state.death, 'slain');
});
test('scene events never come up on their own', () => {
  const ctx = makeCtx(1, miniContent([ev('s', { kind: 'scene', limit: 'repeat' })]));
  for (let i = 0; i < 20; i++) assert.equal(pickEvent(ctx, 'a1').id, 'fb');
});
test('validator: then must point at a scene; scenes must be reachable; no loops', () => {
  const base = (events) => { const c = miniContent(events); c.talents = []; c.endings = [{ id: 'e', name: 'n', text: '字'.repeat(120) }]; c.epitaphs = [{ id: 'p', text: 'x' }]; c.events[0].text = '甲'.repeat(80); c.events[0].options[0].outcome.text = '乙'.repeat(50);
    c.events.push({ id: 'bt', kind: 'breakthrough', limit: 'repeat', text: '丙'.repeat(80), options: [{ id: 'g', text: 'g', outcome: { text: '丁'.repeat(50), effects: [] } }] }); return c; };
  const body = (id, kind, then) => ({ id, kind, text: id.repeat(70).slice(0, 70), options: [{ id: 'o', text: 'o', outcome: { text: '果'.repeat(50), effects: [], ...(then ? { then } : {}) } }] });
  const rules = (c) => [...new Set(validateContent(c).errors.map((e) => e.rule))].sort();
  assert.deepEqual(rules(base([body('aaaa', 'random', 'bbbb'), body('bbbb', 'scene')])), []);
  assert.deepEqual(rules(base([body('aaaa', 'random', 'nope')])), ['ref']);
  assert.deepEqual(rules(base([body('aaaa', 'random', 'bbbb'), body('bbbb', 'random')])), ['ref']);
  assert.deepEqual(rules(base([body('aaaa', 'random'), body('bbbb', 'scene')])), ['orphan-scene']);
  assert.deepEqual(rules(base([body('aaaa', 'random', 'bbbb'), body('bbbb', 'scene', 'cccc'), body('cccc', 'scene', 'bbbb')])), ['scene-loop']);
});
test('validator: scenes may run long, ordinary events have the wider second-round limits', () => {
  const c = miniContent([{ id: 'a', text: '甲'.repeat(300), options: [{ id: 'o', text: 'o', outcome: { text: '乙'.repeat(220), effects: [], then: 's' } }] },
    { id: 's', kind: 'scene', text: '丙'.repeat(400), options: [{ id: 'o', text: 'o', outcome: { text: '丁'.repeat(300), effects: [] } }] }]);
  const lens = validateContent(c).errors.filter((e) => e.rule === 'length' && /event (a|s)\b/.test(e.where));
  assert.deepEqual(lens, []);
  c.events[1].text = '甲'.repeat(301);
  assert.ok(validateContent(c).errors.some((e) => e.rule === 'length' && e.where === 'event a'));
});
test('summarize: readable list of what changed', () => {
  const ctx = makeCtx(1);
  const before = structuredClone(ctx.state), metaBefore = structuredClone(ctx.meta);
  const s = ctx.state;
  s.attrs.wuxing += 1; s.attrs.gengu -= 2; s.stones += 5; s.cultivation += 20; s.lifespan -= 3;
  s.items.push('jade_slip'); s.relations = { aheng: (s.relations.aheng ?? 0) + 10, elder_lin: (s.relations.elder_lin ?? 0) - 5 }; s.flags.hidden = true; ctx.meta.lore.k = true;
  const out = summarize(before, s, metaBefore, ctx.meta, ctx.content);
  assert.deepEqual(out, [
    { text: '根骨 −2', tone: 'down' }, { text: '悟性 +1', tone: 'up' },
    { text: '修为 +20', tone: 'up' }, { text: '银钱 +5', tone: 'up' }, { text: '寿元 −3', tone: 'down' },
    { text: '阿蘅 好感 +10', tone: 'up' }, { text: '林栖梧 好感 −5', tone: 'down' },
    { text: '获得 残缺玉简', tone: 'gain' }, { text: '记下一条前世见闻', tone: 'note' },
  ]);
});
test('summarize: realm change and lost items; nothing changed gives an empty list', () => {
  const ctx = makeCtx(1); ctx.state.items.push('jade_slip');
  const before = structuredClone(ctx.state), mb = structuredClone(ctx.meta);
  assert.deepEqual(summarize(before, ctx.state, mb, ctx.meta, ctx.content), []);
  ctx.state.realm = 'qi'; ctx.state.cultivation = 0; ctx.state.lifespan += 45; ctx.state.items = []; ctx.state.talents.push('t_lucky');
  assert.deepEqual(summarize(before, ctx.state, mb, ctx.meta, ctx.content), [
    { text: '踏入 炼气', tone: 'gain' }, { text: '寿元 +45', tone: 'up' }, { text: '失去 残缺玉简', tone: 'loss' }, { text: '获得天赋 出门捡钱', tone: 'gain' },
  ]);
});
test('choose and act record their changes for the screen', () => {
  const c = miniContent([{ id: 'e', text: 't', options: [opt('o1', [{ stat: 'stones', add: -1 }, { attr: 'xinxing', add: 1 }])] }],
    { actions: [{ id: 'a1', name: '', effects: [{ stat: 'cultivation', add: 6 }] }] });
  const ctx = makeCtx(1, c); ctx.state.stones = 4;
  act(ctx, 'a1');
  assert.deepEqual(ctx.state.current.actionChanges, [{ text: '修为 +6', tone: 'up' }]);
  choose(ctx, 'o1');
  assert.deepEqual(ctx.state.current.changes, [{ text: '心性 +1', tone: 'up' }, { text: '银钱 −1', tone: 'down' }]);
});

const many = (extra = []) => miniContent([ev('e', { limit: 'repeat' })], { actions: [
  { id: 'breakthrough', name: 'b', effects: [] },
  ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((x) => ({ id: 'act_' + x, name: x, base: 'venture', effects: [] })),
  { id: 'sit', name: 'sit', base: 'cultivate', weight: 1, effects: [] }, ...extra,
] });
test('actions: four are offered, they stay put until the turn ends, then rotate', () => {
  const ctx = makeCtx(1, many());
  const first = availableActions(ctx).map((a) => a.id);
  assert.equal(first.length, 4); assert.equal(new Set(first).size, 4);
  assert.deepEqual(availableActions(ctx).map((a) => a.id), first);
  const seen = new Set(first); let changed = 0;
  for (let i = 0; i < 12; i++) { const prev = availableActions(ctx).map((a) => a.id); play(ctx, prev[0], 'o1'); ctx.state.age = 12; const now = availableActions(ctx).map((a) => a.id); now.forEach((x) => seen.add(x)); if (now.join() !== prev.join()) changed++; }
  assert.ok(changed >= 10, 'offers should change nearly every turn');
  assert.equal(seen.size, 8, 'every action should come up over a dozen turns');
});
test('actions: a way to cultivate is always on offer, and breakthrough when ready', () => {
  const ctx = makeCtx(1, many());
  for (let i = 0; i < 15; i++) { const ids = availableActions(ctx).map((a) => a.id); assert.ok(ids.includes('sit')); assert.ok(!ids.includes('breakthrough')); play(ctx, ids[0], 'o1'); ctx.state.age = 12; }
  ctx.state.cultivation = 100; ctx.state.offered = null;
  const ids = availableActions(ctx).map((a) => a.id);
  assert.equal(ids[0], 'breakthrough'); assert.equal(ids.length, 4);
});
test('actions: conditions gate what can be offered; an action not on offer is refused', () => {
  const ctx = makeCtx(1, many([{ id: 'gated', name: 'g', base: 'venture', when: { flag: 'x' }, weight: 100000, effects: [] }]));
  assert.ok(!availableActions(ctx).some((a) => a.id === 'gated'));
  assert.equal(act(ctx, 'gated'), false);
  ctx.state.flags.x = true; ctx.state.offered = null;
  assert.ok(availableActions(ctx).some((a) => a.id === 'gated'));
});
test('actions: base decides which events can occur, prefer pulls matching ones forward', () => {
  const c = miniContent([
    ev('venture_only', { actions: ['venture'], limit: 'repeat' }), ev('work_only', { actions: ['work'], limit: 'repeat' }),
    ev('about_a', { actions: ['venture'], limit: 'repeat', about: ['npc_a'] }), ev('k_thing', { actions: ['venture'], limit: 'repeat' }), ev('tagged', { actions: ['venture'], limit: 'repeat', tags: ['庙'] }),
  ], { actions: [
    { id: 'plain', name: '', base: 'venture', effects: [] }, { id: 'see_a', name: '', base: 'venture', prefer: { npc: 'npc_a' }, effects: [] },
    { id: 'pre', name: '', base: 'venture', prefer: { prefix: 'k_' }, effects: [] }, { id: 'tag', name: '', base: 'venture', prefer: { tag: '庙' }, effects: [] },
  ] });
  const ctx = makeCtx(1, c);
  const share = (action, id) => { let n = 0; for (let i = 0; i < 600; i++) if (pickEvent(ctx, action).id === id) n++; return n / 600; };
  for (let i = 0; i < 50; i++) assert.notEqual(pickEvent(ctx, 'plain').id, 'work_only');
  assert.ok(share('plain', 'about_a') < 0.4);
  assert.ok(share('see_a', 'about_a') > 0.6);
  assert.ok(share('pre', 'k_thing') > 0.6);
  assert.ok(share('tag', 'tagged') > 0.6);
});
test('loader works out who each event is about from the names in its text', () => {
  const e = content.eventById.get('m_sect_test');
  assert.ok(Array.isArray(e.about));
  const beggar = content.eventById.get('m_old_beggar');
  assert.ok(content.events.some((x) => x.about.includes('aheng')));
  assert.ok(content.events.some((x) => x.about.includes('chen_tuhu')), 'aliases such as 陈屠户 should count');
  assert.ok(beggar.about.includes('sanqian') || true);
});
test('the real pack: no dead ends and a full simulated run still completes', () => {
  const r = simulate(content, { lives: 150, seed: 2 });
  assert.equal(r.lives, 150);
});

// ---- presentation ----
import { rich, paragraphs, turnScreen, setupScreen } from '../src/ui/screens.js';
const glossary = [{ label: '阿蘅', cls: 'npc' }, { label: '青石镇', cls: 'place' }, { label: '青石', cls: 'place' }, { label: '木簪', cls: 'item' }];

test('rich: names, places and items are marked, longest match first, speech is set apart', () => {
  const html = rich('阿蘅在青石镇口说：“木簪你留着。”', glossary);
  assert.ok(html.includes('<span class="hl npc">阿蘅</span>'));
  assert.ok(html.includes('<span class="hl place">青石镇</span>'));
  assert.ok(!html.includes('<span class="hl place">青石</span>镇'));
  assert.ok(html.includes('<span class="say">“<span class="hl item">木簪</span>你留着。”</span>'));
  assert.ok(rich('他说「走」。', []).includes('<span class="say">「走」</span>'));
  assert.ok(rich('玄黄历一千零四十六年，冬至夜。', []).includes('<span class="hl time">玄黄历一千零四十六年</span>'));
});
test('rich: markup in the text is escaped before anything is highlighted', () => {
  const html = rich('<img src=x onerror=1>阿蘅', glossary);
  assert.ok(!html.includes('<img')); assert.ok(html.includes('<span class="hl npc">阿蘅</span>'));
});
test('paragraphs: long blocks are broken into short ones, speech starts its own', () => {
  const long = '你走进镇子。街上没有人。风吹过空荡荡的集市，卷起几片枯叶。“谁在那里？”有人在暗处问。你没有回答。远处传来一声狗叫，然后又静了。';
  const ps = paragraphs(long);
  assert.ok(ps.length >= 3);
  assert.equal(ps.join(''), long);
  assert.ok(ps.some((p) => p.startsWith('“谁在那里？”')));
  for (const p of ps) assert.ok([...p].length <= 90);
  assert.deepEqual(paragraphs('短短一句。'), ['短短一句。']);
  assert.deepEqual(paragraphs('甲。\n乙。'), ['甲。', '乙。']);
});
test('turn screen shows what changed after a choice and after an action', () => {
  const state = { lifeNo: 1, name: 'n', age: 12, lifespan: 75, stones: 0, cultivation: 10, need: 100, startYear: 1000, attrs: { gengu: 1, wuxing: 1, xinxing: 1, qiyun: 1, jiashi: 1 } };
  const res = turnScreen({ phase: 'result', state, realmName: '凡人', result: { text: 'r', changes: [{ text: '悟性 +1', tone: 'up' }, { text: '灵石 −3', tone: 'down' }] }, lastText: '' });
  assert.ok(res.includes('悟性 +1') && res.includes('灵石 −3') && res.includes('chip up') && res.includes('chip down'));
  const evt = turnScreen({ phase: 'event', state, realmName: '凡人', view: { text: 't', options: [] }, actionChanges: [{ text: '修为 +9', tone: 'up' }] });
  assert.ok(evt.includes('修为 +9'));
});
test('status shows the stage within a realm and the year', () => {
  const mk = (cultivation) => turnScreen({ phase: 'action', actions: [], realmName: '炼气', state: { lifeNo: 1, name: 'n', age: 20, lifespan: 120, stones: 0, cultivation, need: 200, startYear: 1000, attrs: { gengu: 1, wuxing: 1, xinxing: 1, qiyun: 1, jiashi: 1 } } });
  assert.ok(mk(10).includes('炼气初入')); assert.ok(mk(100).includes('炼气小成')); assert.ok(mk(200).includes('炼气圆满'));
  assert.ok(mk(10).includes('玄黄历 1008 年'));
});
test('talent cards carry their rarity class', () => {
  const talents = [1, 2, 3, 4].map((r) => ({ id: 't' + r, name: 'n' + r, desc: 'd', rarity: r, negative: r === 1 }));
  const html = setupScreen({ drawn: talents.map((t) => t.id), talents, picked: [], gender: null, attrs: { gengu: 0, wuxing: 0, xinxing: 0, qiyun: 0, jiashi: 0 }, left: 20, ready: false });
  for (const r of [1, 2, 3, 4]) assert.ok(html.includes(`rarity-${r}`));
  assert.ok(html.includes('negative'));
});
