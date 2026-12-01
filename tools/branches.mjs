// Every path through one story, written out as text a person can read from top to bottom.
// For each option and each way a check can land, it follows the scene into its next beats,
// lists the conditional paragraphs, the follow-ups it queues, and where later events read
// the marks it leaves. Used by reviewers to check that options and story line up.
//
// usage: node tools/branches.mjs <eventId> [more ids...]      (prints to stdout)
//        node tools/branches.mjs --file content/events/b2_jianghu.json   (every entry event in a file)
import { readFile } from 'node:fs/promises';
import { loadContentNode } from './load-node.js';

const content = await loadContentNode('content');
const MAX_DEPTH = 6;
const NAMES = { gengu: '根骨', wuxing: '悟性', xinxing: '心性', qiyun: '气运', jiashi: '家世' };
const KEYS = { crit: '大成功', success: '成功', fail: '失败', fumble: '大失败' };
const npc = (id) => content.npcs.find((n) => n.id === id)?.name ?? id;
const item = (id) => content.items.find((n) => n.id === id)?.name ?? id;

// Who reads each flag / relation, so a reviewer sees where a choice comes back.
const readers = new Map();
function walk(c, where) {
  if (!c || typeof c !== 'object') return;
  for (const k of ['all', 'any']) (c[k] ?? []).forEach((x) => walk(x, where));
  walk(c.not, where);
  for (const k of ['flag', 'lore', 'rel', 'item']) if (typeof c[k] === 'string') {
    const key = `${k}:${c[k]}`;
    if (!readers.has(key)) readers.set(key, new Set());
    readers.get(key).add(where);
  }
}
for (const e of content.events) {
  walk(e.when, e.id);
  for (const l of e.loreText ?? []) walk(l.when, `${e.id}(条件段)`);
  for (const o of e.options) { walk(o.when, `${e.id}/${o.id}`); for (const b of o.check?.bonus ?? []) walk(b.when, `${e.id}/${o.id}(加成)`); }
}

function cond(c) {
  if (!c || typeof c !== 'object') return '';
  if (c.all) return c.all.map(cond).join(' 且 ');
  if (c.any) return '(' + c.any.map(cond).join(' 或 ') + ')';
  if (c.not) return '不(' + cond(c.not) + ')';
  const op = 'gte' in c ? `≥${c.gte}` : 'lte' in c ? `≤${c.lte}` : 'eq' in c ? `=${c.eq}` : '';
  if (c.flag) return `标记${c.flag}${op}`;
  if (c.lore) return `前世见闻${c.lore}`;
  if (c.rel) return `${npc(c.rel)}好感${op}`;
  if (c.item) return `持有${item(c.item)}`;
  if (c.attr) return `${NAMES[c.attr]}${op}`;
  if (c.stat) return `${c.stat}${op}`;
  if (c.origin) return `出身${c.origin}`;
  if (c.realm) return `境界${c.realm}`;
  if (c.realmGte) return `境界≥${c.realmGte}`;
  if (c.met) return `见过${npc(c.met)}`;
  if (c.talent) return `天赋${c.talent}`;
  if (c.gender) return c.gender === 'f' ? '女' : '男';
  return JSON.stringify(c);
}

function effects(list, self) {
  return (list ?? []).map((x) => {
    if ('attr' in x) return `${NAMES[x.attr]}${x.add > 0 ? '+' : ''}${x.add}`;
    if ('stat' in x) return `${x.stat}${x.add > 0 ? '+' : ''}${x.add}`;
    if ('rel' in x) return `${npc(x.rel)}好感${x.add > 0 ? '+' : ''}${x.add}`;
    if ('item' in x) return `${x.take ? '失去' : '得到'}${item(x.item)}`;
    if ('queue' in x) return `【${x.after ?? 1}回合后引出 ${x.queue}】`;
    if ('die' in x) return `【死亡:${x.die}】`;
    if ('realm' in x) return '【突破】';
    if ('flag' in x || 'lore' in x) {
      const kind = 'flag' in x ? 'flag' : 'lore';
      const key = `${kind}:${x[kind]}`;
      const who = [...(readers.get(key) ?? [])].filter((w) => w !== self && !w.startsWith(self + '/') && !w.startsWith(self + '('));
      return `${kind === 'lore' ? '见闻' : '标记'}${x[kind]}${who.length ? `→后文:${who.slice(0, 4).join('、')}${who.length > 4 ? '…' : ''}` : '→后文无人读'}`;
    }
    return '';
  }).filter(Boolean).join('；');
}

const clip = (t) => String(t ?? '').replace(/\n+/g, ' ');
const lines = [];
function event(e, path, depth, seen) {
  const pad = '  '.repeat(depth);
  lines.push(`${pad}【${e.id}】${e.kind ?? 'random'}${e.when ? `  条件:${cond(e.when)}` : ''}${e.at ? `  地点:${e.at.join('/')}` : ''}`);
  lines.push(`${pad}正文：${clip(e.text)}`);
  for (const l of e.loreText ?? []) lines.push(`${pad}  ［条件段·${cond(l.when)}］${clip(l.text)}`);
  for (const o of e.options) {
    const outs = o.check ? Object.entries(o.outcomes) : [['_', o.outcome]];
    for (const [k, r] of outs) {
      const tag = o.check ? `〔${NAMES[o.check.attr]}判定·${KEYS[k] ?? k}·基础${o.check.base}${(o.check.bonus ?? []).length ? `·加成:${o.check.bonus.map((b) => `${cond(b.when)}${b.add > 0 ? '+' : ''}${b.add}`).join(',')}` : ''}〕` : '';
      lines.push(`${pad}  ▸ ${path}${o.id}${k !== '_' ? '.' + k : ''}「${o.text}」${o.when ? `（仅当 ${cond(o.when)}）` : ''}${o.lore ? '〔前世〕' : ''}${tag}`);
      lines.push(`${pad}    结果：${clip(r.text)}`);
      const eff = effects(r.effects, e.id);
      if (eff) lines.push(`${pad}    效果：${eff}`);
      if (r.then) {
        const next = content.eventById.get(r.then);
        if (!next) lines.push(`${pad}    →下一幕 ${r.then}（不存在！）`);
        else if (seen.has(r.then)) lines.push(`${pad}    →下一幕 ${r.then}（已在上文展开）`);
        else if (depth >= MAX_DEPTH) lines.push(`${pad}    →下一幕 ${r.then}（太深，略）`);
        else { lines.push(`${pad}    →下一幕：`); event(next, `${path}${o.id}${k !== '_' ? '.' + k : ''} › `, depth + 2, new Set([...seen, r.then])); }
      }
    }
  }
}

let ids = process.argv.slice(2);
if (ids[0] === '--file') {
  const list = JSON.parse(await readFile(ids[1], 'utf8'));
  ids = list.filter((e) => (e.kind ?? 'random') !== 'scene').map((e) => e.id);
}
if (!ids.length) { console.error('usage: node tools/branches.mjs <eventId>... | --file <events.json>'); process.exit(1); }
for (const id of ids) {
  const e = content.eventById.get(id);
  if (!e) { lines.push(`没有事件 ${id}`); continue; }
  event(e, '', 0, new Set([id]));
  lines.push('');
}
console.log(lines.join('\n'));
