// Content validator. `node tools/validate.js` exits 1 when there are errors.
import { REALM_ORDER, ATTR_KEYS, STAT_KEYS, COND_KINDS } from '../src/engine/conditions.js';
import { EFFECT_KINDS, EFFECT_STATS } from '../src/engine/effects.js';

const KINDS = ['random', 'chronicle', 'chain', 'breakthrough', 'fallback', 'scene'];
const BASES = ['cultivate', 'venture', 'socialize', 'work'];
const LIMITS = ['life', 'ever', 'repeat'];
export const MAX_OPTIONS = 5;
const CODEX_CATS = ['npcs', 'items'];
const LONG_KINDS = new Set(['chronicle', 'breakthrough', 'scene']);
export const LIMITS_LEN = {
  body: [60, 300], option: [1, 20], result: [40, 220], long: 400, chapter: 900, ending: [100, 400], loreText: [1, 150], memory: [1, 80],
};
export const textLength = (s) => [...String(s ?? '').replace(/\{[^{}]*\}/g, '')].length;

function bigrams(s) {
  const chars = [...s.replace(/[\s，。、！？：；“”‘’「」（）…—\-{}|]/g, '')];
  const set = new Set();
  for (let i = 0; i < chars.length - 1; i++) set.add(chars[i] + chars[i + 1]);
  return set;
}
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export function validateContent(content, { assumeSet } = {}) {
  const errors = [], warnings = [];
  const err = (rule, where, message) => errors.push({ rule, where, message });
  const ids = (list) => new Set((list ?? []).map((x) => x.id));
  const known = { event: ids(content.events), item: ids(content.items), talent: ids(content.talents),
    npc: ids(content.npcs), action: ids(content.actions), origin: ids(content.origins) };
  const read = { flag: new Map(), lore: new Map() };
  const written = { flag: new Set(assumeSet?.flag ?? []), lore: new Set(assumeSet?.lore ?? []) };
  const queued = new Set();
  const thens = new Set();
  const links = new Map();
  const texts = [];
  const places = new Set((content.actions ?? []).flatMap((a) => a.at ?? []));
  const refCheck = (set, id, where, what) => { if (!set.has(id)) err('ref', where, `unknown ${what}: ${id}`); };

  function cond(c, where) {
    if (c == null) return;
    if (typeof c !== 'object' || Array.isArray(c)) return err('schema', where, 'condition must be an object');
    const kind = Object.keys(c).find((k) => !['gte', 'lte', 'eq'].includes(k));
    if (kind === undefined) return;
    if (!COND_KINDS.includes(kind)) return err('schema', where, `unknown condition: ${kind}`);
    const v = c[kind];
    if (kind === 'all' || kind === 'any') { if (!Array.isArray(v)) return err('schema', where, `${kind} must be a list`); v.forEach((x) => cond(x, where)); }
    else if (kind === 'not') cond(v, where);
    else if (kind === 'attr') { if (!ATTR_KEYS.includes(v)) err('ref', where, `unknown attr: ${v}`); }
    else if (kind === 'stat') { if (!STAT_KEYS.includes(v)) err('ref', where, `unknown stat: ${v}`); }
    else if (kind === 'realm' || kind === 'realmGte') { if (!REALM_ORDER.includes(v)) err('ref', where, `unknown realm: ${v}`); }
    else if (kind === 'flag' || kind === 'lore') { if (!read[kind].has(v)) read[kind].set(v, where); }
    else if (kind === 'item') refCheck(known.item, v, where, 'item');
    else if (kind === 'talent') refCheck(known.talent, v, where, 'talent');
    else if (kind === 'origin') refCheck(known.origin, v, where, 'origin');
    else if (kind === 'rel' || kind === 'met') refCheck(known.npc, v, where, kind === 'met' ? 'npc (met)' : 'npc');
    else if (kind === 'gender') { if (!['m', 'f'].includes(v)) err('ref', where, `unknown gender: ${v}`); }
  }
  function effects(list, where) {
    if (list == null) return;
    if (!Array.isArray(list)) return err('schema', where, 'effects must be a list');
    for (const e of list) {
      const kind = EFFECT_KINDS.find((k) => k in e);
      if (!kind) { err('schema', where, `unknown effect: ${Object.keys(e)[0]}`); continue; }
      const v = e[kind];
      if (kind === 'attr') { if (!ATTR_KEYS.includes(v)) err('ref', where, `unknown attr: ${v}`); }
      else if (kind === 'stat') { if (!EFFECT_STATS.includes(v)) err('ref', where, `unknown stat: ${v}`); }
      else if (kind === 'flag' || kind === 'lore') written[kind].add(v);
      else if (kind === 'item') refCheck(known.item, v, where, 'item');
      else if (kind === 'talent') refCheck(known.talent, v, where, 'talent');
      else if (kind === 'rel' || kind === 'met') refCheck(known.npc, v, where, kind === 'met' ? 'npc (met)' : 'npc');
      else if (kind === 'queue') { refCheck(known.event, v, where, 'event'); queued.add(v); }
      else if (kind === 'realm') { if (v !== 'up') err('schema', where, `realm effect must be "up"`); }
      else if (kind === 'codex') {
        if (!CODEX_CATS.includes(v)) err('ref', where, `unknown codex category: ${v}`);
        else refCheck(v === 'npcs' ? known.npc : known.item, e.id, where, v);
      }
    }
  }
  function len(text, [min, max], where, what) {
    texts.push([text, where]);
    const n = textLength(text);
    if (n < min || n > max) err('length', where, `${what} is ${n} chars, expected ${min}-${max}`);
  }
  function lexicon() {
    for (const [text, where] of texts) {
      for (const term of content.lexicon?.terms ?? []) {
        for (const variant of term.variants ?? []) {
          if (String(text ?? '').includes(variant)) err('lexicon', where, `"${variant}" should be written "${term.canon}"`);
        }
      }
    }
  }

  for (const e of content.events ?? []) {
    const where = `event ${e.id}`;
    if (!e.id) err('schema', where, 'missing id');
    if (!KINDS.includes(e.kind ?? 'random')) err('schema', where, `unknown kind: ${e.kind}`);
    if (e.limit !== undefined && !LIMITS.includes(e.limit)) err('schema', where, `unknown limit: ${e.limit}`);
    if (e.kind === 'chronicle' && typeof e.year !== 'number') err('schema', where, 'chronicle needs a year');
    for (const s of e.stage ?? []) if (!REALM_ORDER.includes(s)) err('ref', where, `unknown realm: ${s}`);
    for (const a of e.actions ?? []) if (!BASES.includes(a)) refCheck(known.action, a, where, 'action');
    if (e.at !== undefined) {
      if (!Array.isArray(e.at) || !e.at.length) err('schema', where, 'at must be a non-empty list');
      else {
        for (const p of e.at) if (!places.has(p)) err('ref', where, `no action goes to place: ${p}`);
        const reach = (content.actions ?? []).some((a) => (a.at ?? []).some((p) => e.at.includes(p)) && (!e.actions || e.actions.includes(a.base ?? a.id)));
        if (!reach) err('unreachable', where, 'no action both goes to its place and matches its actions');
      }
    }
    cond(e.when, where);
    // Chapter-story events (c1_…c5_) carry the main plot and get room for the inner voice.
    const chapterStory = /^c\d_/.test(e.id ?? '');
    const long = LONG_KINDS.has(e.kind) || chapterStory;
    const longMax = chapterStory ? LIMITS_LEN.chapter : LIMITS_LEN.long;
    if (e.chapter !== undefined && !(content.chapters ?? []).some((c) => c.n === e.chapter)) err('ref', where, `unknown chapter: ${e.chapter}`);
    if (typeof e.text !== 'string') err('schema', where, 'missing text');
    else len(e.text, [LIMITS_LEN.body[0], long ? longMax : LIMITS_LEN.body[1]], where, 'body');
    for (const l of e.loreText ?? []) { cond(l.when, where); len(l.text, LIMITS_LEN.loreText, `${where} loreText`, 'lore text'); }
    if (!Array.isArray(e.options) || e.options.length === 0) { err('schema', where, 'needs at least one option'); continue; }
    if (e.options.length > MAX_OPTIONS) err('schema', where, `at most ${MAX_OPTIONS} options`);
    const seenOpt = new Set();
    for (const o of e.options) {
      const ow = `${where}/${o.id}`;
      if (!o.id) err('schema', ow, 'option missing id');
      if (seenOpt.has(o.id)) err('schema', ow, 'duplicate option id');
      seenOpt.add(o.id);
      cond(o.when, ow);
      if (typeof o.text !== 'string') err('schema', ow, 'option missing text'); else len(o.text, LIMITS_LEN.option, ow, 'option text');
      let outs = [];
      if (o.check) {
        if (!ATTR_KEYS.includes(o.check.attr)) err('ref', ow, `unknown attr: ${o.check.attr}`);
        if (typeof o.check.base !== 'number') err('schema', ow, 'check needs a numeric base');
        for (const b of o.check.bonus ?? []) cond(b.when, ow);
        if (!o.outcomes || !o.outcomes.success || !o.outcomes.fail) err('schema', ow, 'check needs success and fail outcomes');
        for (const k of Object.keys(o.outcomes ?? {})) {
          if (!['success', 'fail', 'crit', 'fumble'].includes(k)) err('schema', ow, `unknown outcome: ${k}`);
        }
        outs = Object.entries(o.outcomes ?? {});
      } else if (o.outcome) outs = [['outcome', o.outcome]];
      else err('schema', ow, 'option needs outcome or check+outcomes');
      for (const [k, oc] of outs) {
        if (typeof oc?.text !== 'string') { err('schema', `${ow}:${k}`, 'outcome missing text'); continue; }
        len(oc.text, [LIMITS_LEN.result[0], long ? longMax : LIMITS_LEN.result[1]], `${ow}:${k}`, 'result');
        effects(oc.effects, `${ow}:${k}`);
        if (oc.then !== undefined) {
          const target = content.eventById?.get(oc.then) ?? (content.events ?? []).find((x) => x.id === oc.then);
          if (!target || target.kind !== 'scene') err('ref', `${ow}:${k}`, `then must point at a scene event: ${oc.then}`);
          else { thens.add(oc.then); (links.get(e.id) ?? links.set(e.id, new Set()).get(e.id)).add(oc.then); }
        }
      }
    }
  }
  for (const a of content.actions ?? []) { cond(a.when, `action ${a.id}`); effects(a.effects, `action ${a.id}`); texts.push([a.name, `action ${a.id}`], [a.desc, `action ${a.id}`]); }
  for (const t of content.talents ?? []) { effects(t.effects, `talent ${t.id}`); texts.push([t.name, `talent ${t.id}`], [t.desc, `talent ${t.id}`]); }
  for (const o of content.origins ?? []) { cond(o.when, `origin ${o.id}`); effects(o.effects, `origin ${o.id}`); texts.push([o.name, `origin ${o.id}`], [o.text, `origin ${o.id}`]); }
  for (const x of [...(content.npcs ?? []), ...(content.items ?? [])]) texts.push([x.name, `entry ${x.id}`], [x.desc, `entry ${x.id}`]);
  for (const e of content.endings ?? []) { cond(e.when, `ending ${e.id}`); len(e.text, LIMITS_LEN.ending, `ending ${e.id}`, 'ending'); texts.push([e.name, `ending ${e.id}`]); }
  for (const m of content.memories ?? []) { cond(m.when, `memory ${m.id}`); len(m.text, LIMITS_LEN.memory, `memory ${m.id}`, 'memory'); }
  for (const p of content.epitaphs ?? []) { cond(p.when, `epitaph ${p.id}`); texts.push([p.text, `epitaph ${p.id}`]); }
  lexicon();

  for (const kind of ['flag', 'lore']) {
    for (const [name, where] of read[kind]) if (!written[kind].has(name)) err('unset-flag', where, `${kind} "${name}" is read but never set`);
  }
  for (const e of content.events ?? []) {
    if (e.kind === 'chain' && !queued.has(e.id)) err('orphan-chain', `event ${e.id}`, 'no effect queues this chain event');
  }
  for (const e of content.events ?? []) {
    if (e.kind === 'scene' && !thens.has(e.id)) err('orphan-scene', `event ${e.id}`, 'no outcome leads to this scene');
  }
  const looping = new Set();
  const walk = (id, path) => {
    if (path.includes(id)) { looping.add(id); return; }
    for (const n of links.get(id) ?? []) walk(n, [...path, id]);
  };
  for (const id of links.keys()) walk(id, []);
  for (const id of looping) err('scene-loop', `event ${id}`, 'scene beats loop back on themselves');
  for (const a of content.actions ?? []) {
    if (a.base !== undefined && !BASES.includes(a.base)) err('ref', `action ${a.id}`, `unknown base: ${a.base}`);
    if (a.prefer?.npc) refCheck(known.npc, a.prefer.npc, `action ${a.id}`, 'npc');
  }
  const unconditional = (x) => x.when == null || Object.keys(x.when).length === 0;
  if (!(content.endings ?? []).some(unconditional)) err('fallbacks', 'endings', 'needs an unconditional ending');
  if (!(content.epitaphs ?? []).some(unconditional)) err('fallbacks', 'epitaphs', 'needs an unconditional epitaph');
  for (const r of content.realms ?? []) {
    if (r.need == null) continue;
    const has = (content.events ?? []).some((e) => e.kind === 'breakthrough' && (!e.stage || e.stage.includes(r.id)));
    if (!has) err('fallbacks', `realm ${r.id}`, 'no breakthrough event for this realm');
  }

  const grams = (content.events ?? []).filter((e) => typeof e.text === 'string').map((e) => [e.id, bigrams(e.text)]);
  for (let i = 0; i < grams.length; i++) {
    for (let j = i + 1; j < grams.length; j++) {
      const sim = jaccard(grams[i][1], grams[j][1]);
      if (sim > 0.6) warnings.push({ rule: 'duplicate', where: `event ${grams[i][0]} ~ ${grams[j][0]}`, message: `bodies are ${Math.round(sim * 100)}% similar` });
    }
  }
  return { errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { loadContentNode } = await import('./load-node.js');
  const content = await loadContentNode('content');
  // --assume-registry: treat the shared keys in docs/setting/registry.json as written (for work in progress).
  let assumeSet;
  if (process.argv.includes('--assume-registry')) {
    const { readFile } = await import('node:fs/promises');
    assumeSet = JSON.parse(await readFile('docs/setting/registry.json', 'utf8'));
  }
  const { errors, warnings } = validateContent(content, { assumeSet });
  for (const w of warnings) console.log(`warn  [${w.rule}] ${w.where}: ${w.message}`);
  for (const e of errors) console.log(`ERROR [${e.rule}] ${e.where}: ${e.message}`);
  console.log(`${content.events.length} events, ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
