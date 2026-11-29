// Boots the game, maps engine phases to screens, routes clicks back to the engine.
import { createGame } from '../engine/game.js';
import { ATTR_KEYS } from '../engine/conditions.js';
import { ATTR_POINTS, ATTR_MAX, PICK_COUNT } from '../engine/setup.js';
import { browserStorage, memoryStorage } from '../platform/storage.js';
import { loadContent } from '../platform/loader.js';
import * as screens from './screens.js';

const app = document.getElementById('app');
let game;
const freshUi = () => ({ sub: null, panel: null, exportText: '', importFailed: false, confirmAbandon: false, setup: null, lastText: '', lastOption: '', intro: '' });
let ui = freshUi();

function show(screen, html) {
  app.dataset.screen = screen;
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function realmName() {
  return game.content.realms.find((r) => r.id === game.state.realm)?.name ?? '';
}

function render() {
  const { content, meta, state, phase } = game;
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
    return show('setup', screens.setupScreen({ ...s, talents: content.talents, left, ready: Boolean(s.gender) && s.picked.length === PICK_COUNT && left === 0 }));
  }
  if (phase === 'dead') {
    const ending = game.ending();
    if (ui.sub === 'reincarnate') return show('reincarnate', screens.reincarnateScreen({ ending }));
    return show('ending', screens.endingScreen({ ending, state, realmName: realmName() }));
  }
  const need = content.realms.find((r) => r.id === state.realm)?.need;
  show('turn', screens.turnScreen({
    phase, state: { ...state, need }, realmName: realmName(), intro: ui.intro,
    actions: game.actions(), view: game.view(), result: game.result(), lastText: ui.lastText, lastOption: ui.lastOption,
    actionChanges: state.current?.actionChanges,
  }));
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
  'abandon'() { ui.confirmAbandon = true; },
  'new-life'() { ui.confirmAbandon = false; ui.setup = { drawn: game.startSetup(), picked: [], gender: null, attrs: Object.fromEntries(ATTR_KEYS.map((k) => [k, 0])) }; ui.panel = null; },
  'continue'() { ui.confirmAbandon = false; game.resume(); },
  'to-title'() { game.toTitle(); },
  'codex'() { ui.sub = 'codex'; },
  'back'() { if (ui.sub) ui.sub = null; else game.toTitle(); },
  'export'() { ui.panel = ui.panel === 'export' ? null : 'export'; ui.exportText = game.exportSave(); },
  'import'() { ui.panel = ui.panel === 'import' ? null : 'import'; ui.importFailed = false; },
  'import-confirm'() {
    const ok = game.importSave(app.querySelector('[data-field="import"]').value);
    ui.importFailed = !ok;
    if (ok) { ui.panel = null; ui.lastText = ''; ui.intro = ''; game.toTitle(); }
  },
  'gender-m'() { ui.setup.gender = 'm'; },
  'gender-f'() { ui.setup.gender = 'f'; },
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
    game.begin({ gender: s.gender, talents: [...s.picked], attrs: { ...s.attrs } });
    const origin = game.content.origins.find((o) => o.id === game.state.origin);
    ui.intro = origin?.text ?? ''; ui.lastText = ''; ui.setup = null;
  },
  'act'(el) { if (game.act(el.dataset.id)) ui.intro = ''; },
  'option'(el) {
    const view = game.view();
    if (game.choose(el.dataset.id)) { ui.lastText = view?.text ?? ''; ui.lastOption = view?.options.find((o) => o.id === el.dataset.id)?.text ?? ''; }
  },
  'next'() { if (game.next()) { ui.lastText = ''; ui.lastOption = ''; } },
  'to-reincarnate'() { ui.sub = 'reincarnate'; },
  'carry'(el) { game.reincarnate({ type: el.dataset.type, id: el.dataset.id }); ui.sub = null; },
  'carry-none'() { game.reincarnate(null); ui.sub = null; },
};

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled || !game) return;
  try { handlers[el.dataset.action]?.(el); } catch { /* engine refused; redraw current state */ }
  safeRender();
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
    game = createGame({ content, storage, seed });
    safeRender();
  } catch (e) {
    show('error', screens.errorScreen());
  }
}
boot();
