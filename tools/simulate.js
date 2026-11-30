// Plays many lives with random choices and reports pacing and coverage.
import { createGame } from '../src/engine/game.js';
import { createRng } from '../src/engine/rng.js';
import { memoryStorage } from '../src/platform/storage.js';
import { REALM_ORDER, ATTR_KEYS } from '../src/engine/conditions.js';
import { ATTR_POINTS, ATTR_MAX } from '../src/engine/setup.js';

const MAX_TURNS = 400;

function randomAttrs(rng) {
  const attrs = Object.fromEntries(ATTR_KEYS.map((k) => [k, 0]));
  let left = ATTR_POINTS;
  while (left > 0) {
    const k = rng.pick(ATTR_KEYS);
    if (attrs[k] < ATTR_MAX) { attrs[k] += 1; left -= 1; }
  }
  return attrs;
}

export function simulate(content, { lives = 1000, seed = 1 } = {}) {
  const rng = createRng(seed);
  const game = createGame({ content, storage: memoryStorage(), seed });
  const turns = [], realmReached = {}, deaths = {}, endings = {}, eventCounts = {};
  const chosen = new Set();
  const stopCounts = [];
  let events = 0, fallbacks = 0;

  for (let i = 0; i < lives; i++) {
    const drawn = game.startSetup();
    const talents = [];
    while (talents.length < 3) { const t = rng.pick(drawn); if (!talents.includes(t)) talents.push(t); }
    game.begin({ gender: rng.pick(['m', 'f']), talents, attrs: randomAttrs(rng) });
    let steps = 0, stops = 0;
    while (game.phase !== 'dead') {
      if (game.state.turn >= MAX_TURNS || ++steps > MAX_TURNS * 20) throw new Error('life did not end');
      if (game.phase === 'action') { game.act(rng.pick(game.actions()).id); continue; }
      if (game.phase === 'event') {
        // A stop: the player decides.
        stops += 1;
        game.choose(rng.pick(game.view().options).id);
      }
      if (game.phase === 'result') game.next();
    }
    // Everything that happened, by the player's hand or by itself, is in the history.
    for (const h of game.state.history) {
      eventCounts[h.event] = (eventCounts[h.event] ?? 0) + 1;
      events += 1;
      if (h.event === content.fallbackEvent.id) fallbacks += 1;
      chosen.add(`${h.event}/${h.option}`);
    }
    stopCounts.push(stops);
    turns.push(game.state.turn);
    realmReached[game.state.realm] = (realmReached[game.state.realm] ?? 0) + 1;
    deaths[game.state.death] = (deaths[game.state.death] ?? 0) + 1;
    const e = game.ending();
    endings[e.id] = (endings[e.id] ?? 0) + 1;
    game.reincarnate(e.inheritables.length && rng.next() < 0.7 ? rng.pick(e.inheritables) : null);
  }

  turns.sort((a, b) => a - b);
  const unreachedOptions = [];
  const tracked = content.events.filter((e) => e.kind !== 'fallback');
  for (const e of tracked) for (const o of e.options ?? []) if (!chosen.has(`${e.id}/${o.id}`)) unreachedOptions.push(`${e.id}/${o.id}`);
  return {
    lives,
    turns: { min: turns[0], median: turns[Math.floor(turns.length / 2)], max: turns.at(-1) },
    realmReached: Object.fromEntries(REALM_ORDER.filter((r) => realmReached[r]).map((r) => [r, realmReached[r]])),
    deaths, endings, eventCounts,
    neverSeen: tracked.filter((e) => !eventCounts[e.id]).map((e) => e.id),
    fallbackRate: events ? fallbacks / events : 0,
    unreachedOptions,
    stops: (() => { const a = [...stopCounts].sort((x, y) => x - y); return { median: a[a.length >> 1] ?? 0, firstLife: stopCounts[0] ?? 0 }; })(),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { loadContentNode } = await import('./load-node.js');
  const content = await loadContentNode();
  const r = simulate(content, { lives: Number(process.argv[2] ?? 1000), seed: Number(process.argv[3] ?? 1) });
  const pct = (n) => `${((100 * n) / r.lives).toFixed(1)}%`;
  console.log(`lives: ${r.lives}   turns per life: min ${r.turns.min} / median ${r.turns.median} / max ${r.turns.max}`);
  console.log('died in realm: ' + Object.entries(r.realmReached).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  console.log('death causes:  ' + Object.entries(r.deaths).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  console.log('endings:       ' + Object.entries(r.endings).map(([k, v]) => `${k} ${pct(v)}`).join(', '));
  console.log(`player decisions per life (median): ${r.stops.median}`);
  console.log(`fallback rate: ${(100 * r.fallbackRate).toFixed(1)}% of turns`);
  console.log(`never seen events (${r.neverSeen.length}): ${r.neverSeen.join(', ') || '-'}`);
  console.log(`never chosen options (${r.unreachedOptions.length}): ${r.unreachedOptions.join(', ') || '-'}`);
}
