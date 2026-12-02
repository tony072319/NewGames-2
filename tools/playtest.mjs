// The tester: plays whole lives the way a player sees them, writes down everything on
// screen, flags what looks wrong, and builds one HTML page where a person picks what to fix.
// It only finds problems; it never edits content or code.
//
// usage: node tools/playtest.mjs [lives=5] [seed=1] [out=playtest/report.html] [strategy=random]
//   strategy: random | first | last | bold (checks and risks first) | lore (past-life options first) | safe (never risky)
//   an out path ending in .txt writes a plain-text transcript instead of the HTML page.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadContentNode } from './load-node.js';
import { createGame } from '../src/engine/game.js';
import { memoryStorage } from '../src/platform/storage.js';
import { createRng } from '../src/engine/rng.js';
import { ATTR_NAMES, RESULT_NAMES } from '../src/engine/labels.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Said in the narration about the player (lines in quotes are other people talking).
const PARENT_WORDS = /你爹|你娘|你家里人/;
const ATTRS = ['gengu', 'wuxing', 'xinxing', 'qiyun', 'jiashi'];
const flagged = new Set();

function randomAttrs(rng) {
  const a = Object.fromEntries(ATTRS.map((k) => [k, 0]));
  for (let left = 20; left > 0;) { const k = rng.pick(ATTRS); if (a[k] < 10) { a[k] += 1; left -= 1; } }
  return a;
}

// Checks that need no judgement. Each finding names the event, so it can be traced.
function inspect({ step, state, life }) {
  const out = [];
  const add = (kind, text) => out.push({ kind, text, event: step.event, age: step.age, life });
  const shown = [step.text, ...(step.echoes ?? []).map((e) => e.text), step.result, ...(step.options ?? []).map((o) => o.text)].join('\n');
  if (/\{[^}]*\}/.test(shown)) add('占位符没替换', shown.match(/\{[^}]*\}/)[0]);
  const narration = shown.replace(/“[^”]*”/g, '');
  if (state.flags?.no_parents && PARENT_WORDS.test(narration)) add('没有爹娘却写到爹娘', narration.match(new RegExp(`.{0,20}(${PARENT_WORDS.source}).{0,20}`))?.[0] ?? '');
  // A little goodwill after a brave failure is allowed (the author's call, 2026-12-02); real rewards are not.
  const payout = (c) => (c.tone === 'up' || c.tone === 'gain') && !/好感/.test(c.text);
  if (step.verdict && ['fail', 'fumble'].includes(step.verdict.key) && (step.changes ?? []).some(payout)) {
    add('判定失败却得了好处', (step.changes ?? []).filter(payout).map((c) => c.text).join('、'));
  }
  if (step.verdict && step.verdict.key === 'success' && (step.changes ?? []).some((c) => c.tone === 'down' || c.tone === 'loss') &&
    !(step.changes ?? []).some((c) => c.tone === 'up' || c.tone === 'gain')) add('判定成功却只有损失', (step.changes ?? []).map((c) => c.text).join('、'));
  if ((step.options ?? []).length === 1 && step.options[0].id === '_continue') add('所有选项都被挡住，只剩"继续"', '');
  for (const e of step.echoes ?? []) if (!e.past && !e.cause) add('"前情"段落说不出来历', e.text.slice(0, 40));
  for (const k of ATTRS) if ((state.attrs?.[k] ?? 0) > 20 && !flagged.has(`${life}:${k}`)) { flagged.add(`${life}:${k}`); add('属性异常偏高', `${ATTR_NAMES[k]} ${state.attrs[k]}`); }
  return out;
}

const STRATEGIES = {
  random: (opts, rng) => rng.pick(opts),
  first: (opts) => opts[0],
  last: (opts) => opts[opts.length - 1],
  bold: (opts, rng) => rng.pick(opts.filter((o) => o.chanceLabel || o.risk).length ? opts.filter((o) => o.chanceLabel || o.risk) : opts),
  lore: (opts, rng) => rng.pick(opts.filter((o) => o.lore || o.cause).length ? opts.filter((o) => o.lore || o.cause) : opts),
  safe: (opts, rng) => rng.pick(opts.filter((o) => !o.risk).length ? opts.filter((o) => !o.risk) : opts),
};

export async function playtest({ lives = 5, seed = 1, contentDir = 'content', strategy = 'random' } = {}) {
  const pick = STRATEGIES[strategy] ?? STRATEGIES.random;
  const content = await loadContentNode(contentDir);
  const rng = createRng(seed);
  // One save across all lives, as a player would have: later lives remember earlier ones.
  const game = createGame({ content, storage: memoryStorage(), seed });
  const transcripts = [], findings = [];
  for (let life = 1; life <= lives; life++) {
    const drawn = game.startSetup();
    const talents = [];
    while (talents.length < 3) { const t = rng.pick(drawn); if (!talents.includes(t)) talents.push(t); }
    game.begin({ gender: rng.pick(['m', 'f']), talents, attrs: randomAttrs(rng) });
    const state = () => game.state;
    const t = { life, name: state().name, origin: content.origins.find((o) => o.id === state().origin)?.name, talents: state().talents.map((id) => content.talents.find((x) => x.id === id)?.name), steps: [] };
    let guard = 0, stops = 0;
    while (game.phase !== 'dead' && guard++ < 2000) {
      if (game.phase === 'action') {
        const a = rng.pick(game.actions());
        t.steps.push({ kind: 'action', age: state().age, text: a.name });
        game.act(a.id);
        const log = game.autoLog();
        if (log.length) t.steps.push({ kind: 'auto', age: state().age, lines: log.map((l) => ({ ...l })) });
        continue;
      }
      if (game.phase === 'event') {
        stops += 1;
        const v = game.view();
        const option = pick(v.options, rng);
        const ev = content.eventById.get(state().current.event);
        const step = { kind: 'event', age: state().age, event: ev.id, eventKind: ev.kind, text: v.body ?? v.text, echoes: v.echoes,
          options: v.options.map((o) => ({ id: o.id, text: o.text, chance: o.chanceLabel, line: o.breakdown?.chance, lore: o.lore, cause: o.cause?.say })), chose: option.text };
        game.choose(option.id);
        const r = game.result();
        Object.assign(step, { result: r.text, changes: r.changes, hints: r.hints, verdict: r.check ? { attr: r.check.attr, key: r.check.key, roll: r.check.roll, chance: r.check.chance } : null });
        t.steps.push(step);
        findings.push(...inspect({ step, state: state(), life }));
        game.next();
        const log = game.autoLog();
        if (log.length) t.steps.push({ kind: 'auto', age: state().age, lines: log.map((l) => ({ ...l })) });
      }
    }
    const end = game.ending();
    t.end = { name: end.name, age: state().age, realm: state().realm, death: state().death, stops };
    transcripts.push(t);
    game.reincarnate(null);
  }
  return { transcripts, findings };
}

function html({ transcripts, findings, seed }) {
  const groups = new Map();
  for (const f of findings) { const k = `${f.kind}|${f.event}`; if (!groups.has(k)) groups.set(k, { ...f, count: 0 }); groups.get(k).count += 1; }
  const queue = [...groups.values()];
  const step = (s) => {
    if (s.kind === 'action') return `<div class="act">${esc(s.age)} 岁 · 选择行动：<b>${esc(s.text)}</b></div>`;
    if (s.kind === 'auto') return `<details class="auto"><summary>自动发生 ${s.lines.length} 件小事</summary>${s.lines.map((l) => `<p>${esc(l.age)} 岁 · ${esc(l.scene)} ▸ ${esc(l.option)}${l.check ? `（${esc(ATTR_NAMES[l.check.attr])}${esc(RESULT_NAMES[l.check.key])}）` : ''} ${esc(l.result)} <i>${esc((l.changes ?? []).map((c) => c.text).join('、'))}</i></p>`).join('')}</details>`;
    return `<section class="ev"><h4>${esc(s.age)} 岁 · <code>${esc(s.event)}</code> <small>${esc(s.eventKind)}</small></h4>
      <p class="txt">${esc(s.text)}</p>${(s.echoes ?? []).map((e) => `<p class="echo">${e.past ? '前世' : '前情'}${e.cause ? `（因${esc(e.cause.say)}）` : ''}：${esc(e.text)}</p>`).join('')}
      <ul>${s.options.map((o) => `<li class="${o.text === s.chose ? 'chosen' : ''}">${esc(o.text)}${o.chance ? ` <small>${esc(o.chance)}</small>` : ''}${o.lore ? ' <small>〔前世〕</small>' : ''}${o.cause ? ` <small>因${esc(o.cause)}</small>` : ''}</li>`).join('')}</ul>
      ${s.verdict ? `<p class="verdict">${esc(ATTR_NAMES[s.verdict.attr])}判定：掷出 ${esc(s.verdict.roll)} / 成功线 ${esc(s.verdict.chance)} → ${esc(RESULT_NAMES[s.verdict.key])}</p>` : ''}
      <p class="res">${esc(s.result)}</p><p class="chg">${esc((s.changes ?? []).map((c) => c.text).join('、'))} ${esc((s.hints ?? []).join(' '))}</p></section>`;
  };
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>凡骨 · 测试员报告</title>
<style>body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;max-width:860px;margin:auto;padding:16px;line-height:1.7;color:#2b2622;background:#f6f1e7}
h1{font-size:22px}h2{font-size:18px;border-bottom:2px solid #a8321f;padding-bottom:4px}h4{margin:0}code{background:#eee;padding:0 4px}
.q{background:#fff;border:1px solid #ccc;border-radius:6px;padding:8px 12px;margin:6px 0}.q label{margin-right:12px}
.ev{background:#fff;border:1px solid #ddd;border-radius:6px;padding:8px 12px;margin:8px 0}.txt{white-space:pre-wrap}.echo{color:#5b4a86}.chosen{font-weight:bold;color:#a8321f}
.verdict{color:#2f6b62}.res{white-space:pre-wrap;background:#eef1e6;padding:6px}.chg{color:#777;font-size:13px}.act{margin:10px 0;color:#2f6b62}.auto{color:#555;font-size:14px}
textarea{width:100%;height:160px}</style>
<h1>凡骨 · 测试员报告</h1>
<p>${transcripts.length} 世，随机种子 ${esc(seed)}。测试员只记录、不改动。请在"待审队列"里逐条选"修"或"不修"，最后把底部生成的文字整段复制给 Claude。</p>
<h2>待审队列（${queue.length} 条，同一事件同一问题已合并）</h2>
${queue.length ? queue.map((f, i) => `<div class="q" data-i="${i}"><b>${esc(f.kind)}</b> · <code>${esc(f.event)}</code> · 第${esc(f.life)}世 ${esc(f.age)} 岁${f.count > 1 ? ` · 出现 ${f.count} 次` : ''}<br><small>${esc(f.text)}</small><br>
<label><input type="radio" name="q${i}" value="修"> 修</label><label><input type="radio" name="q${i}" value="不修"> 不修</label><label><input type="radio" name="q${i}" value="再看"> 再看看</label><input placeholder="备注（可不填）" style="width:50%"></div>`).join('') : '<p>没有自动发现的问题。下面的流水仍值得读一读。</p>'}
<p><button onclick="gen()">生成给 Claude 的裁决</button></p><textarea id="out" placeholder="点上面的按钮生成"></textarea>
${transcripts.map((t) => `<h2>第 ${t.life} 世 · ${esc(t.name)} · ${esc(t.origin)} · 天赋：${esc(t.talents.join('、'))}</h2>
<p>结局：${esc(t.end.name)} · 享年 ${esc(t.end.age)} · 停下来让玩家选择 ${esc(t.end.stops)} 次</p>${t.steps.map(step).join('')}`).join('')}
<script>const Q=${JSON.stringify(queue.map((f) => ({ kind: f.kind, event: f.event, text: f.text })))};
function gen(){const lines=[];document.querySelectorAll('.q').forEach((d)=>{const i=+d.dataset.i;const v=(d.querySelector('input[type=radio]:checked')||{}).value||'未选';const note=d.querySelector('input:not([type])').value;lines.push(v+' | '+Q[i].kind+' | '+Q[i].event+(note?' | '+note:''));});document.getElementById('out').value='测试员报告裁决：\\n'+lines.join('\\n');}</script></html>`;
}

// The same lives as plain text, for a reviewer to read top to bottom.
function text({ transcripts, findings }) {
  const out = [];
  for (const t of transcripts) {
    out.push(`\n======== 第${t.life}世 ${t.name} · ${t.origin} · 天赋 ${t.talents.join('、')} ========`);
    for (const s of t.steps) {
      if (s.kind === 'action') out.push(`\n[${s.age}岁] 选择行动：${s.text}`);
      else if (s.kind === 'auto') for (const l of s.lines) out.push(`  (自动) ${l.age}岁 ${l.scene} ▸${l.option}${l.check ? `〔${ATTR_NAMES[l.check.attr]}${RESULT_NAMES[l.check.key]}〕` : ''} ${l.result} ｜${(l.changes ?? []).map((c) => c.text).join('、')}`);
      else {
        out.push(`\n[${s.age}岁] 《${s.event}》${s.text.replace(/\n+/g, ' ')}`);
        for (const e of s.echoes ?? []) out.push(`  〔${e.past ? '前世' : '前情'}${e.cause ? '·因' + e.cause.say : ''}〕${e.text}`);
        for (const o of s.options) out.push(`  ${o.text === s.chose ? '★' : '·'} ${o.text}${o.chance ? ' ' + o.chance : ''}${o.lore ? '〔前世〕' : ''}${o.cause ? ' 因' + o.cause : ''}`);
        if (s.verdict) out.push(`  掷骰：${ATTR_NAMES[s.verdict.attr]} ${s.verdict.roll}/${s.verdict.chance} → ${RESULT_NAMES[s.verdict.key]}`);
        out.push(`  结果：${String(s.result).replace(/\n+/g, ' ')}`);
        out.push(`  变化：${(s.changes ?? []).map((c) => c.text).join('、')} ${(s.hints ?? []).join(' ')}`);
      }
    }
    out.push(`\n—— 结局：${t.end.name}，享年 ${t.end.age}，停顿 ${t.end.stops} 次`);
  }
  out.push(`\n======== 自动发现 ${findings.length} 条 ========`);
  for (const f of findings) out.push(`${f.kind} | ${f.event} | 第${f.life}世 ${f.age}岁 | ${f.text}`);
  return out.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lives = Number(process.argv[2] ?? 5), seed = Number(process.argv[3] ?? 1);
  const out = process.argv[4] ?? 'playtest/report.html';
  const strategy = process.argv[5] ?? 'random';
  const r = await playtest({ lives, seed, strategy });
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, out.endsWith('.txt') ? text(r) : html({ ...r, seed }));
  const kinds = {};
  for (const f of r.findings) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1;
  console.log(`${lives} lives played; ${r.findings.length} findings ${JSON.stringify(kinds)}; report: ${out}`);
}
