// Boots the game, maps engine phases to screens, routes clicks back to the engine.
import { createGame } from '../engine/game.js';
import { ATTR_KEYS } from '../engine/conditions.js';
import { ATTR_POINTS, ATTR_MAX, PICK_COUNT, cleanName } from '../engine/setup.js';
import { renderText } from '../engine/text.js';
import { browserStorage, memoryStorage } from '../platform/storage.js';
import { loadContent } from '../platform/loader.js';
import * as screens from './screens.js';
import { createSound } from './sound.js';
import { drawPoster } from './poster.js';
import { setArt, endingArt } from './art.js';
import { VERSION } from '../version.js';

const app = document.getElementById('app');
let game;
const sound = createSound();
const freshUi = () => ({ menu: false, confirm: null, celebrate: null, poster: null, sub: null, panel: null, exportText: '', importFailed: false, confirmAbandon: false, setup: null, lastText: '', lastOption: '', intro: '', region: null });
let ui = freshUi();
const TABS = ['bag', 'journal', 'people', 'map'];

// Redrawing the same view (adding a point, picking a talent) keeps the scroll position;
// only a new view starts at the top.
let lastKey = '';
let shownAt = 0;
function show(screen, html, key = screen) {
  const y = window.scrollY;
  app.dataset.screen = screen;
  const menu = game && screen !== 'error' ? (screen === 'turn' ? '' : screens.menuButton()) + (ui.menu ? screens.menuPanel({
    ...sound.settings, confirm: ui.confirm,
    inLife: game.hasSave() && game.phase !== 'title' && game.phase !== 'setup',
    canWipe: game.meta.lives > 0 || game.hasSave(),
  }) : '') : '';
  const over = ui.celebrate ? screens.celebrateOverlay(ui.celebrate) : ui.poster ? screens.posterOverlay(ui.poster) : '';
  // A new view comes in like ink soaking into paper; a redraw of the same view does not.
  app.classList.toggle('ink-in', key !== lastKey);
  app.innerHTML = html + menu + over;
  if (key !== lastKey) { window.scrollTo(0, 0); shownAt = performance.now(); } else window.scrollTo(0, y);
  lastKey = key;
  rollDice();
}

// The dice tumble for a moment before landing on the real roll.
function rollDice() {
  const el = app.querySelector('.dice[data-roll]');
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const final = el.dataset.roll;
  let n = 0;
  el.classList.add('rolling');
  const t = setInterval(() => {
    el.textContent = String(1 + Math.floor(Math.random() * 100));
    if (++n >= 12) { clearInterval(t); el.textContent = final; el.classList.remove('rolling'); }
  }, 55);
}

// What the status panel showed last time, so a value that moved can glow for a moment.
let lastStatus = null;
function statusBumps(state) {
  const now = { life: state.lifeNo, realm: state.realm, lifespan: state.lifespan, cultivation: state.cultivation, stones: state.stones, ...state.attrs };
  const was = lastStatus;
  lastStatus = now;
  if (!was || was.life !== now.life) return {};
  const out = {};
  for (const k of [...ATTR_KEYS, 'stones', 'lifespan']) if (now[k] !== was[k]) out[k] = now[k] - was[k];
  if (now.realm !== was.realm) out.realm = 1;
  else if (now.cultivation !== was.cultivation) out.cultivation = now.cultivation - was.cultivation;
  return out;
}

function realmName() {
  return game.content.realms.find((r) => r.id === game.state.realm)?.name ?? '';
}

function randomName(gender) {
  const n = game.content.names;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return pick(n.surnames) + pick(gender === 'f' ? n.female : n.male);
}

const byId = (list, id) => (list ?? []).find((x) => x.id === id);

function journalOf() {
  const { content, state } = game;
  const echoed = new Set(Object.values(state.marks ?? {}).filter((m) => m.echoed).map((m) => m.h));
  const entries = state.history.map((h, i) => {
    const e = content.eventById.get(h.event);
    const option = e?.options.find((o) => o.id === h.option);
    const first = (renderText(e?.text ?? '', state).split('\n')[0].match(/^[^。！？]*[。！？]?/) ?? [''])[0];
    return {
      age: h.age, year: state.startYear + h.age - 12,
      action: h.action ? byId(content.actions, h.action)?.name : null,
      summary: [...first].length > 40 ? [...first].slice(0, 40).join('') + '……' : first,
      choice: option ? renderText(option.text, state) : '',
      beat: e?.kind === 'scene', echoed: echoed.has(i),
      major: e && (['chronicle', 'chain'].includes(e.kind) || (e.tags ?? []).some((t) => t === '机缘' || t === '大机缘')),
    };
  });
  return entries.reverse();
}

function peopleOf() {
  const { content, state } = game;
  return content.npcs.filter((n) => state.met?.[n.id]).map((n) => ({
    name: n.name, alias: (n.aliases ?? [])[0], desc: n.desc, rel: state.relations[n.id] ?? 0,
  }));
}

function bagOf() {
  const { content, state } = game;
  return {
    stones: state.stones, attrs: state.attrs, realm: state.realm,
    items: state.items.map((id) => byId(content.items, id)).filter(Boolean),
    talents: state.talents.map((id) => byId(content.talents, id)).filter(Boolean),
  };
}

function mapOf() {
  const { content, state } = game;
  const { regions, roads } = content.regions;
  const known = state.places ?? {};
  const here = regions.find((r) => r.places.includes(state.here ?? 'p0'))?.id;
  return {
    roads,
    regions: regions.map((r) => ({ ...r, known: r.places.some((p) => known[p]), here: r.id === here })),
    selected: ui.region ?? here,
    places: Object.fromEntries(content.places.map((p) => [p.id, { ...p, known: Boolean(known[p.id]) }])),
  };
}

function render() {
  const { content, meta, state, phase } = game;
  // The music follows the story's mood: where you are, which chapter, how a life ended.
  sound.setMood?.(sound.moodFor?.({
    phase,
    ending: phase === 'dead' ? game.ending()?.id : null,
    year: state ? state.startYear + (state.age - 12) : null,
    chapter: state?.chapter,
    here: state?.here,
    age: state?.age,
  }));
  if (ui.sub === 'codex') {
    const pick = (list, got) => list.filter((x) => got[x.id]);
    return show('codex', screens.codexScreen({
      lives: meta.lives, loreCount: Object.keys(meta.lore).length,
      seenEvents: content.events.filter((e) => e.kind !== 'fallback' && meta.codex.events[e.id]).length,
      totalEvents: content.events.filter((e) => e.kind !== 'fallback').length,
      endings: { got: pick(content.endings, meta.codex.endings).map((e) => ({ name: e.name })), total: content.endings.length },
      talents: { got: pick(content.talents, meta.codex.talents), total: content.talents.length },
      npcs: pick(content.npcs, meta.codex.npcs), items: pick(content.items, meta.codex.items),
    }));
  }
  if (phase === 'title') {
    return show('title', screens.titleScreen({ lives: meta.lives, hasSave: game.hasSave(), panel: ui.panel, exportText: ui.exportText, importFailed: ui.importFailed, confirmAbandon: ui.confirmAbandon }));
  }
  if (phase === 'setup') {
    const s = ui.setup;
    const left = ATTR_POINTS - ATTR_KEYS.reduce((n, k) => n + s.attrs[k], 0);
    const nameOk = Boolean(cleanName(s.name));
    return show('setup', screens.setupScreen({ ...s, nameOk, talents: content.talents, left, ready: Boolean(s.gender) && nameOk && s.picked.length === PICK_COUNT && left === 0 }));
  }
  if (phase === 'dead') {
    const ending = game.ending();
    if (ui.sub === 'reincarnate') return show('reincarnate', screens.reincarnateScreen({ ending }));
    return show('ending', screens.endingScreen({ ending, state, realmName: realmName() }));
  }
  const need = content.realms.find((r) => r.id === state.realm)?.need;
  const top = { state: { ...state, need }, realmName: realmName(), tab: ui.sub, bumps: statusBumps(state) };
  if (TABS.includes(ui.sub)) {
    const views = { bag: () => screens.bagScreen(bagOf()), journal: () => screens.journalScreen(journalOf()), people: () => screens.peopleScreen(peopleOf()), map: () => screens.mapScreen(mapOf()) };
    return show('turn', screens.withNav(top, views[ui.sub]()), `tab-${ui.sub}`);
  }
  const act = state.current?.action ? byId(content.actions, state.current.action) : null;
  const ev = state.current ? game.content.eventById.get(state.current.event) : null;
  const prelude = phase === 'event' && Boolean(state.current?.prelude) && ev?.kind !== 'scene';
  // What you set out to do, as the first line of the scene it led to.
  const lead = phase === 'event' && act && ev?.kind !== 'scene' ? act.lead : null;
  // The years that ran by themselves get a page of their own, so a major event never
  // shares the screen with them, and nothing seems to cut in on the player's own choice.
  const logKey = `${state.turn}-${state.current?.event ?? ''}`;
  if (phase === 'event' && game.autoLog().length && ui.logSeen !== logKey) {
    return show('turn', screens.withNav(top, screens.yearsScreen(game.autoLog())), `years-${logKey}`);
  }
  const where = state.here ?? 'p0';
  const screenKey = `turn-${state.turn}-${phase}-${state.current?.event ?? ''}`;
  const showBanner = phase === 'event' && (ui.bannerFor !== where || ui.bannerKey === screenKey);
  if (showBanner) { ui.bannerFor = where; ui.bannerKey = screenKey; }
  show('turn', screens.turnScreen({
    ...top, phase, intro: ui.intro,
    actions: game.actions(), view: game.view(), result: game.result(), lastText: ui.lastText, lastOption: ui.lastOption,
    // The place's picture shows once on arriving somewhere new, not above every scene there.
    place: showBanner ? content.places.find((p) => p.id === where) : null,
    chapterCard: phase === 'event' && state.current?.chapterStart ? (content.chapters ?? []).find((c) => c.n === state.current.chapterStart) : null,
    actionChanges: state.current?.actionChanges, lead, prelude, preludeKind: ev?.kind, pending: phase === 'action' ? game.pending() : [], autoLog: game.autoLog(), stance: state.stance,
  }), `turn-${state.turn}-${phase}-${state.current?.event ?? ''}`);
}

// A save that cannot be drawn must never strand the player: fall back to the title.
function safeRender() {
  try { render(); } catch {
    ui = freshUi();
    game.toTitle();
    render();
  }
}

const handlers = {
  'menu-open'() { ui.menu = true; ui.confirm = null; },
  'menu-close'() { ui.menu = false; ui.confirm = null; },
  'menu-cancel'() { ui.confirm = null; },
  'menu-title'() { ui = freshUi(); game.toTitle(); },
  'menu-restart'() { ui.confirm = 'restart'; },
  'menu-restart-yes'() { ui = freshUi(); game.toTitle(); handlers['new-life'](); },
  'menu-wipe'() { ui.confirm = 'wipe'; },
  'menu-wipe-yes'() { ui = freshUi(); game.resetAll(); },
  'celebrate-close'() { ui.celebrate = null; },
  'poster-close'() { ui.poster = null; },
  'poster'() {
    const e = game.ending(), st = game.state;
    ui.poster = { pending: true };
    drawPoster({
      lifeNo: screens.zhNum(st.lifeNo), name: st.name, age: st.age, version: VERSION,
      realm: game.content.realms.find((r) => r.id === st.realm)?.name ?? '',
      origin: game.content.origins.find((o) => o.id === st.origin)?.name ?? '',
      ending: e.name, epitaph: e.epitaph,
      memories: (e.memories ?? []).length ? e.memories : e.recap.slice(-4).map((r) => `${r.age} 岁，${r.text}`),
      // The same picture as the ending page; the poster draws without it if it will not load.
      art: endingArt(e.id, st.chapter || 5),
    }).then((canvas) => { ui.poster = { url: canvas.toDataURL('image/jpeg', 0.9), name: `凡骨-第${st.lifeNo}世-${st.name}.jpg` }; safeRender(); })
      .catch(() => { ui.poster = null; safeRender(); });
  },
  'abandon'() { ui.confirmAbandon = true; },
  'new-life'() { ui.confirmAbandon = false; ui.setup = { drawn: game.startSetup(), picked: [], gender: null, name: '', attrs: Object.fromEntries(ATTR_KEYS.map((k) => [k, 0])) }; ui.panel = null; },
  'continue'() { ui.confirmAbandon = false; ui.sub = null; game.resume(); },
  'to-title'() { ui.sub = null; game.toTitle(); },
  'codex'() { ui.sub = 'codex'; },
  'back'() { if (ui.sub) ui.sub = null; else game.toTitle(); },
  'tab'(el) { const t = el.dataset.tab; ui.sub = ui.sub === t || t === 'story' ? null : t; ui.region = null; },
  'region'(el) { ui.region = el.dataset.id; },
  'export'() { ui.panel = ui.panel === 'export' ? null : 'export'; ui.exportText = game.exportSave(); },
  'import'() { ui.panel = ui.panel === 'import' ? null : 'import'; ui.importFailed = false; },
  'copy-export'() { navigator.clipboard?.writeText(ui.exportText).catch(() => {}); },
  'import-confirm'() {
    const ok = game.importSave(app.querySelector('[data-field="import"]').value);
    ui.importFailed = !ok;
    if (ok) { ui.panel = null; ui.lastText = ''; ui.intro = ''; game.toTitle(); }
  },
  'gender-m'() { ui.setup.gender = 'm'; if (!ui.setup.name) ui.setup.name = randomName('m'); },
  'gender-f'() { ui.setup.gender = 'f'; if (!ui.setup.name) ui.setup.name = randomName('f'); },
  'reroll-name'() { ui.setup.name = randomName(ui.setup.gender); },
  'talent'(el) {
    const p = ui.setup.picked, id = el.dataset.id;
    if (p.includes(id)) p.splice(p.indexOf(id), 1);
    else if (p.length < PICK_COUNT) p.push(id);
  },
  'attr-plus'(el) {
    const a = ui.setup.attrs, k = el.dataset.attr;
    const left = ATTR_POINTS - ATTR_KEYS.reduce((n, x) => n + a[x], 0);
    if (left > 0 && a[k] < ATTR_MAX) a[k] += 1;
  },
  'attr-minus'(el) { const a = ui.setup.attrs, k = el.dataset.attr; if (a[k] > 0) a[k] -= 1; },
  'begin'() {
    const s = ui.setup;
    game.begin({ gender: s.gender, name: cleanName(s.name), talents: [...s.picked], attrs: { ...s.attrs } });
    const origin = game.content.origins.find((o) => o.id === game.state.origin);
    ui.intro = origin?.text ?? ''; ui.lastText = ''; ui.setup = null;
  },
  'act'(el) { if (game.act(el.dataset.id)) ui.intro = ''; },
  'option'(el) {
    ui.intro = '';
    const view = game.view();
    if (game.choose(el.dataset.id)) { ui.lastText = view?.text ?? ''; ui.lastOption = view?.options.find((o) => o.id === el.dataset.id)?.text ?? ''; }
  },
  'log-next'() { const st = game.state; ui.logSeen = `${st.turn}-${st.current?.event ?? ''}`; },
  'next'() { if (game.next()) { ui.lastText = ''; ui.lastOption = ''; } },
  'to-reincarnate'() { ui.sub = 'reincarnate'; },
  'carry'(el) { game.reincarnate({ type: el.dataset.type, id: el.dataset.id }); ui.sub = null; },
  'carry-none'() { game.reincarnate(null); ui.sub = null; },
};

// Taps that land within a moment of a new view are the tail of a double tap on the old one.
const SETTLE_MS = 250;
app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled || !game) return;
  if (performance.now() - shownAt < SETTLE_MS) return;
  sound.wake();
  const before = { realm: game.state?.realm, phase: game.phase, lifespan: game.state?.lifespan };
  try { handlers[el.dataset.action]?.(el); } catch { /* engine refused; redraw current state */ }
  // A breakthrough gets a moment of its own.
  if (game.state && before.realm && game.state.realm !== before.realm && game.phase !== 'dead') {
    const realm = game.content.realms.find((r) => r.id === game.state.realm);
    ui.celebrate = { realm: realm?.name ?? '', id: realm?.id, age: game.state.age, gain: game.state.lifespan - before.lifespan, lifespan: game.state.lifespan };
  }
  safeRender();
  const action = el.dataset.action;
  if (game.phase === 'dead' && before.phase !== 'dead') sound.play('bell');
  else if (game.state && before.realm && game.state.realm !== before.realm) sound.play('gong');
  else if (action === 'option') sound.play('chime');
  else sound.play('tap');
});
// A picture that will not load gives way to the ink scene drawn beneath it.
app.addEventListener('error', (ev) => {
  if (ev.target?.tagName !== 'IMG') return;
  ev.target.closest('.art')?.classList.add('failed');
  ev.target.closest('.chapter-card, .ending-head, .celebrate-inner')?.classList.add('art-failed');
}, true);
// Typing the name must not redraw the page (that would drop the keyboard).
app.addEventListener('input', (ev) => {
  const field = ev.target.dataset.field;
  if (field === 'vol-music' || field === 'vol-sfx') {
    sound.wake();
    sound.set(field === 'vol-music' ? 'music' : 'sfx', ev.target.value / 100);
    const out = app.querySelector(`[data-out="${field}"]`);
    if (out) out.textContent = ev.target.value;
    return;
  }
  if (field !== 'name' || !ui.setup) return;
  ui.setup.name = ev.target.value;
  const begin = app.querySelector('[data-action="begin"]');
  const left = ATTR_POINTS - ATTR_KEYS.reduce((n, k) => n + ui.setup.attrs[k], 0);
  const ok = Boolean(cleanName(ui.setup.name));
  if (begin) begin.disabled = !(ui.setup.gender && ok && ui.setup.picked.length === PICK_COUNT && left === 0);
  app.querySelector('[data-hint="name"]')?.toggleAttribute('hidden', ok);
});

async function boot() {
  try {
    const content = await loadContent(async (rel) => {
      const res = await fetch('content/' + rel);
      if (!res.ok) throw new Error(`${rel}: ${res.status}`);
      return res.json();
    });
    let storage;
    try { storage = browserStorage(); storage.get('fangu.meta.v1'); } catch { storage = memoryStorage(); }
    const seed = (crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    const labels = (list, cls) => (list ?? []).flatMap((x) => [x.name, ...(x.aliases ?? [])].filter(Boolean).map((label) => ({ label, cls })));
    screens.setGlossary([...labels(content.npcs, 'npc'), ...labels(content.places, 'place'), ...labels(content.items, 'item'),
      ...content.realms.filter((r) => r.id !== 'mortal').map((r) => ({ label: r.name, cls: 'realm' }))]);
    setArt(content.art);
    game = createGame({ content, storage, seed });
    safeRender();
  } catch (e) {
    show('error', screens.errorScreen());
  }
}
boot();
