// Pure render functions: (view model) -> HTML string. No game logic here.
import { LABELS, ATTR_NAMES, ATTR_HELP, RESULT_NAMES, CHECK_RULE, TENTHS, moneyName } from '../engine/labels.js';
import { VERSION } from '../version.js';
import { figure, credit, titleArt, titleScene, chapterArt, chapterScene, placeBanner, nameSeal, endingArt, endingScene, breakthroughArt, breakthroughScene, cloudBand, mapScenery } from './art.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let GLOSSARY = [];
export function setGlossary(list) { GLOSSARY = list; }
const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TIME = '玄黄历[〇零一二三四五六七八九十百千0-9]+年|冬至夜';

// Escapes the text, then marks names, places, items and dates, and sets speech apart.
export function rich(text, glossary = GLOSSARY) {
  const labels = [...glossary].sort((x, y) => y.label.length - x.label.length);
  const cls = new Map(labels.map((g) => [g.label, g.cls]));
  const re = new RegExp([TIME, ...labels.map((g) => reEsc(g.label))].join('|'), 'g');
  const marked = esc(text).replace(re, (m) => `<span class="hl ${cls.get(m) ?? 'time'}">${m}</span>`);
  return marked.replace(/“[^”]*”|「[^」]*」/g, (m) => `<span class="say">${m}</span>`);
}

const PARA_MAX = 70;
// Breaks a block into short paragraphs; a line of speech starts its own paragraph.
export function paragraphs(text) {
  const out = [];
  for (const block of String(text ?? '').split('\n').filter(Boolean)) {
    const units = [];
    for (const seg of block.match(/“[^”]*”|「[^」]*」|[^“「]+/g) ?? []) {
      // A quoted word or two (“勤”字) stays in the sentence; only real speech gets its own paragraph.
      if (/^[“「]/.test(seg) && [...seg].length > 6) units.push({ t: seg, speech: true });
      else for (const sentence of seg.match(/[^。！？…]*[。！？…]+|[^。！？…]+$/g) ?? [seg]) units.push({ t: sentence, speech: false });
    }
    let cur = '', hasSpeech = false, tail = false;
    const flush = () => { if (cur) out.push(cur); cur = ''; hasSpeech = false; tail = false; };
    for (const u of units) {
      if (u.speech) {
        if (cur && !/[：:，,]$/.test(cur)) flush();
        cur += u.t; hasSpeech = true; tail = false;
      } else {
        if (hasSpeech && tail) flush();
        else if (!hasSpeech && cur && [...cur].length + [...u.t].length > PARA_MAX) flush();
        cur += u.t;
        if (hasSpeech) tail = true;
      }
    }
    flush();
  }
  return out;
}
// A paragraph that opens with speech is set as a line of dialogue (no indent, a hairline beside it);
// with lede, the first paragraph of a scene opens with a large first character, as in a printed book.
const SPEECH = /^[“「]/;
const paras = (text, cls = '', { lede = false } = {}) => paragraphs(text).map((p, i) => {
  const c = [cls, SPEECH.test(p) ? 'speech' : '', lede && i === 0 && !SPEECH.test(p) ? 'lede' : ''].filter(Boolean).join(' ');
  return `<p${c ? ` class="${c}"` : ''}>${rich(p)}</p>`;
}).join('');
const chips = (list) => (list ?? []).length ? `<ul class="chips">${list.map((c) => `<li class="chip ${esc(c.tone)}">${esc(c.text)}</li>`).join('')}</ul>` : '';
function stageOf(state) {
  if (state.need == null) return '';
  const r = state.cultivation / state.need;
  return r >= 1 ? '圆满' : r >= 1 / 3 ? '小成' : '初入';
}
const RARITY = { 1: '寻常', 2: '少见', 3: '罕有', 4: '稀世', 5: '万中无一' };
const NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function zhNum(n) {
  if (n < 10) return NUM[n];
  if (n < 20) return '十' + (n % 10 ? NUM[n % 10] : '');
  if (n < 100) return NUM[Math.floor(n / 10)] + '十' + (n % 10 ? NUM[n % 10] : '');
  return String(n);
}
const SEAL = (t) => `<span class="seal" aria-hidden="true">${esc(t)}</span>`;
// A divider: two fading lines and a curl of cloud between them.
const CLOUD = '<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M4 12 C4 6 12 5 14 9 C15 3 25 2 26 8 C28 4 36 5 36 11 M14 9 C16 12 20 12 20 9 M26 8 C27 11 31 12 32 9"/></svg>';
const RULE = `<div class="cloud-rule" aria-hidden="true"><span></span>${CLOUD}<span></span></div>`;
// The head of an album page (册页): a seal with the page's glyph, the title, a line of help.
const pageHead = (glyph, title, note = '') => `<header class="leaf-head">${SEAL(glyph)}<h2 class="screen-title">${esc(title)}</h2>${note ? `<p class="note">${note}</p>` : ''}</header>`;
// A section heading inside a page: a cinnabar tick, the name, a cloud scroll trailing off.
const leafLabel = (t, extra = '') => `<h3 class="leaf-label"><span>${esc(t)}</span>${extra}${cloudBand()}</h3>`;

export function titleScreen({ lives, hasSave, panel, exportText, importFailed, confirmAbandon }) {
  return `
    <div class="title-art">
      <h1>凡骨</h1>
      ${SEAL('百世')}
      <p class="motto">一世凡骨　百世求仙</p>
      ${figure('title-scene', titleArt(), titleScene())}
    </div>
    <div class="stack title-menu">
      <p class="center life-count">第 ${esc(lives + 1)} 世</p>
      ${hasSave ? `<button class="primary" data-action="continue">继续这一世</button>` : ''}
      ${hasSave
        ? (confirmAbandon
          ? `<p class="note" role="alert">这一世的进度会被新的一世取代，见闻仍会保留。</p><button class="choice" data-action="new-life">确认舍弃，重新投胎</button>`
          : `<button class="choice" data-action="abandon">舍弃此生，重新投胎</button>`)
        : `<button class="primary" data-action="new-life">开始新的一世</button>`}
      <button class="choice" data-action="codex">图鉴</button>
      <p class="note center">版本 ${VERSION}</p>
      <div class="pair">
        <button class="link" data-action="export">导出存档</button>
        <button class="link" data-action="import">导入存档</button>
      </div>
      ${panel === 'export' ? `<p class="note">复制下面这段文字保存好，换设备时可以导入。</p><textarea readonly data-field="export">${esc(exportText)}</textarea>
        <button class="choice center-text" data-action="copy-export">复制存档文字</button>` : ''}
      ${panel === 'import' ? `<p class="note">把导出的存档文字粘贴到这里。导入会覆盖当前进度。</p><textarea data-field="import"></textarea>
        ${importFailed ? `<p class="note" role="alert">这段文字不是有效的存档，当前进度没有变化。</p>` : ''}
        <button class="choice" data-action="import-confirm">确认导入</button>` : ''}
    </div>`;
}

export function setupScreen({ drawn, talents, picked, gender, name, nameOk, attrs, left, ready }) {
  const byId = new Map(talents.map((t) => [t.id, t]));
  return `
    <h2 class="screen-title">投胎</h2>
    <p class="note">定下姓名、性别、三个天赋，再把二十点分给五项属性。</p>
    <section class="card">
      <h3>姓名与性别</h3>
      <div class="pair">
        <button class="${gender === 'm' ? 'on' : ''}" data-action="gender-m" aria-pressed="${gender === 'm'}">男</button>
        <button class="${gender === 'f' ? 'on' : ''}" data-action="gender-f" aria-pressed="${gender === 'f'}">女</button>
      </div>
      <div class="name-row">
        <input data-field="name" maxlength="6" placeholder="${gender ? '你的名字' : '先选性别'}" value="${esc(name)}" aria-label="姓名" autocomplete="off">
        <button data-action="reroll-name" ${gender ? '' : 'disabled'}>换一个</button>
      </div>
      <p class="note" data-hint="name" ${nameOk ? 'hidden' : ''}>名字一到六个字，可以自己改。</p>
    </section>
    <section class="card">
      <h3>天赋（已选 ${picked.length} / 3）</h3>
      <div class="stack">
        ${drawn.map((id) => { const t = byId.get(id); const on = picked.includes(id); return `
          <button class="talent rarity-${t.rarity} ${t.negative ? 'negative' : ''} ${on ? 'on' : ''}" data-action="talent" data-id="${esc(id)}" aria-pressed="${on}">
            <span class="talent-head"><b>${esc(t.name)}</b><span class="tier">${RARITY[t.rarity] ?? ''}</span>${t.negative ? '<span class="tag flaw">缺憾</span>' : ''}${on ? '<span class="picked-mark">已选</span>' : ''}</span>
            <small>${esc(t.desc)}</small>
          </button>`; }).join('')}
      </div>
    </section>
    <section class="card">
      <h3>属性（剩余 ${left} 点）</h3>
      <p class="rule">${CHECK_RULE}</p>
      <div class="stack">
        ${Object.keys(ATTR_NAMES).map((k) => `
          <div class="row attr-row">
            <span class="attr-name">${ATTR_NAMES[k]}<small>${ATTR_HELP[k].short}${ATTR_HELP[k].checks}</small></span>
            <span class="stepper">
              <button data-action="attr-minus" data-attr="${k}" aria-label="${ATTR_NAMES[k]}减一" ${attrs[k] <= 0 ? 'disabled' : ''}>−</button>
              <output>${esc(attrs[k])}</output>
              <button data-action="attr-plus" data-attr="${k}" aria-label="${ATTR_NAMES[k]}加一" ${attrs[k] >= 10 || left <= 0 ? 'disabled' : ''}>＋</button>
            </span>
          </div>`).join('')}
      </div>
    </section>
    <div class="stack" style="margin-top: var(--gap-6)">
      <button class="primary" data-action="begin" ${ready ? '' : 'disabled'}>入世</button>
      <button class="link" data-action="back">返回</button>
    </div>`;
}

// The status panel in two tiers: age, realm, years left and cultivation first; then the five
// attributes and the purse as a row of equal cells. A value that just changed glows for a moment
// and shows how much it moved (bumps: key -> signed change).
function statusBar({ state, realmName, bumps = {} }) {
  const left = Math.max(0, state.lifespan - state.age);
  const pct = state.need ? Math.max(0, Math.min(100, Math.round((100 * state.cultivation) / state.need))) : 100;
  const mark = (k) => (bumps[k] ? ` bump ${bumps[k] > 0 ? 'up' : 'down'}` : '');
  const flag = (k) => (bumps[k] && k !== 'realm' ? `<i class="delta" aria-hidden="true">${bumps[k] > 0 ? '+' : '−'}${esc(Math.abs(bumps[k]))}</i>` : '');
  const cult = `${esc(state.cultivation)}${state.need != null ? ` / ${esc(state.need)}` : ''}`;
  return `
    <header class="status">
      <div class="st-top"><strong><span class="st-life">第${esc(zhNum(state.lifeNo))}世</span>${esc(state.name)}</strong><span class="year">玄黄历 ${esc(state.startYear + state.age - 12)} 年</span></div>
      <div class="st-main"><span class="st-age"><b>${esc(state.age)}</b> 岁</span><b class="realm${mark('realm')}">${esc(realmName)}${stageOf(state)}</b><span class="st-span${mark('lifespan')}">寿元约余 <b>${esc(left)}</b> 载${flag('lifespan')}</span></div>
      <div class="st-cult${mark('cultivation')}"><span class="st-k">修为</span><div class="bar" role="img" aria-label="修为 ${cult}"><i style="width:${pct}%"></i></div><span class="st-num">${cult}</span>${flag('cultivation')}</div>
      <ul class="st-attrs">${Object.keys(ATTR_NAMES).map((k) => `<li class="st-cell${mark(k)}"><span>${ATTR_NAMES[k]}</span><b>${esc(state.attrs[k])}</b>${flag(k)}</li>`).join('')}<li class="st-cell stones${mark('stones')}"><span>${moneyName(state.realm)}</span><b>${esc(state.stones)}</b>${flag('stones')}</li></ul>
      ${state.goal ? `<div class="goal"><span class="goal-tag">眼下</span><span class="goal-text">${esc(state.goal)}</span></div>` : ''}
    </header>`;
}

const NAV = [['story', '事', '眼前'], ['bag', '囊', '行囊'], ['journal', '记', '日记'], ['people', '人', '人物'], ['map', '图', '舆图']];
function navBar(tab) {
  const cur = tab ?? 'story';
  return `<nav class="nav" aria-label="分页">${NAV.map(([id, glyph, label]) =>
    `<button class="${cur === id ? 'on' : ''}" data-action="tab" data-tab="${id}" aria-pressed="${cur === id}"><i>${glyph}</i><span>${label}</span></button>`).join('')}<button data-action="menu-open"><i>☰</i><span>菜单</span></button></nav>`;
}

// Any page shown during a life: status on top, page, tabs at the bottom.
export function withNav(vm, body) {
  return `${statusBar(vm)}<div class="page">${body}</div>
    <p class="center" style="margin-top: var(--gap-8)"><button class="link" data-action="to-title">返回标题</button></p>
    ${navBar(vm.tab)}`;
}

const signedNum = (n) => (n >= 0 ? `＋${n}` : `－${-n}`);
const lineText = (b) => esc(`成功线 ${b.chance}：基础 ${b.base} ＋ ${ATTR_NAMES[b.attr]} ${b.value}×${b.per}${b.mods.map((m) => ` ${signedNum(m.add)}（${m.label}）`).join('')}`);
const causeTag = (c) => (c ? ` · 因${esc(c.say ?? `你 ${c.age} 岁时「${c.text}」`)}` : '');
const optionTags = (o) => `${o.risk ? `<span class="tag risk">${LABELS.risk}</span>` : ''}${o.lore ? `<span class="tag past">${LABELS.lore}</span>` : ''}`;
// Each choice carries a stem (甲乙丙丁) like the entries of an old examination paper.
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛'];
// A checked choice: which attribute is tested, the odds as ten ticks, then how the line is reached.
function oddsLine(o) {
  if (!o.chanceLabel) return '';
  const b = o.breakdown;
  const tenth = String(o.chanceLabel).match(/([一二三四五六七八九])成/)?.[1];
  const n = tenth ? TENTHS.indexOf(tenth) + 1 : 0;
  if (!b || !n) return `<small class="odds"><span class="odds-text">${esc(o.chanceLabel)}</span></small>`;
  const ticks = Array.from({ length: 10 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('');
  return `<small class="odds"><span class="odds-attr">${esc(ATTR_NAMES[b.attr] ?? '')}</span><span class="ticks${n >= 7 ? ' hi' : n <= 3 ? ' lo' : ''}" role="img" aria-label="把握${tenth}成">${ticks}</span><span class="odds-text">把握${tenth}成</span></small><small class="line">${lineText(b)}</small>`;
}
function optionButton(o, i) {
  const cls = `choice opt${o.lore ? ' past-choice' : ''}${o.risk ? ' risk-choice' : ''}${o.cause ? ' cause-choice' : ''}${o.chanceLabel ? ' checked' : ''}`;
  return `<button class="${cls}" data-action="option" data-id="${esc(o.id)}"><span class="stem" aria-hidden="true">${STEMS[i] ?? '·'}</span><span class="opt-body"><span class="opt-text">${esc(o.text)}</span>${optionTags(o)}${oddsLine(o)}${o.cause ? `<small class="because"><span class="because-tag">因</span>${esc(o.cause.say ?? '')}</small>` : ''}</span></button>`;
}

export function turnScreen(vm) {
  let body = '';
  if (vm.phase === 'action') {
    body = `
      ${yearsLog(vm.autoLog)}
      <section class="story-card">${vm.intro ? `<div class="prose story">${paras(vm.intro)}</div>` : `<p class="ask">${(vm.autoLog ?? []).length ? '日子一年年过去。接下来，你打算怎么过？' : '这段日子，你打算怎么过？'}</p>`}</section>
      ${(vm.pending ?? []).length ? `<div class="pending"><span>心里还挂着</span>${vm.pending.map((p) => `<p>你 ${esc(p.age)} 岁时「${esc(p.text)}」，这件事还没完。</p>`).join('')}</div>` : ''}
      <h3 class="section-label">行　止</h3>
      <div class="stack actions">
        ${vm.actions.map((a) => `<button class="choice act${a.id === vm.stance ? ' keep' : ''}" data-action="act" data-id="${esc(a.id)}">${a.id === vm.stance ? '<span class="tag past">照旧</span> ' : ''}${esc(a.name)}<small>${esc(a.desc ?? '')}</small></button>`).join('')}
      </div>`;
  } else if (vm.phase === 'event') {
    body = `
      ${vm.chapterCard ? chapterCard(vm.chapterCard) : placeBanner(vm.place)}
      ${vm.intro ? `<section class="origin-card"><span class="origin-tag">出身</span><div class="prose story">${paras(vm.intro)}</div></section>` : ''}
      ${vm.view.cause ? `<p class="detour cause">接着前情：${esc(vm.view.cause.say ?? '')}</p>` : ''}
      ${(vm.actionChanges ?? []).length ? `<div class="aside">${chips(vm.actionChanges)}</div>` : ''}
      <section class="story-card">${vm.lead ? `<p class="lead">${esc(vm.lead)}</p>` : ''}<div class="prose story">${paras(vm.view.body ?? vm.view.text, '', { lede: true })}</div>
        ${(vm.view.echoes ?? []).map((x) => `<div class="echo ${x.past ? 'past' : ''}"><div class="echo-head"><span class="echo-tag">${x.past ? '前世' : '前情'}</span>${x.cause ? `<span class="echo-src">${causeTag(x.cause).slice(3)}</span>` : ''}</div><div class="prose story">${paras(x.text)}</div></div>`).join('')}</section>
      <h3 class="section-label">抉　择</h3>
      <div class="stack options">
        ${vm.view.options.map(optionButton).join('')}
      </div>`;
  } else {
    body = `
      ${vm.lastText ? `<details class="recall"><summary>重读前文</summary><div class="prose dim">${paras(vm.lastText)}</div></details>` : ''}
      ${vm.lastOption ? `<p class="picked"><span class="picked-tag">所择</span><span>${esc(vm.lastOption)}</span></p>` : ''}
      ${vm.result.check ? verdict(vm.result.check) : ''}
      <section class="result-card"><div class="prose story">${paras(vm.result.text) || '<p>日子就这样过去了。</p>'}</div>${chips(vm.result.changes)}${(vm.result.hints ?? []).map((h) => `<p class="hint">※ ${esc(h)}</p>`).join('')}</section>
      <div class="stack" style="margin-top: var(--gap-6)"><button class="primary" data-action="next">继续</button></div>`;
  }
  return withNav(vm, body);
}

// A chapter opens: its number and name above the first scene.
function chapterCard(c) {
  const a = chapterArt(c.n);
  return `<section class="chapter-card${a ? ' has-art' : ''}">${figure('chapter-art', a, chapterScene(c.n), false)}<div class="chapter-text"><small>第${esc(zhNum(c.n))}章</small><h2>${esc(c.title)}</h2>${c.span ? `<p>${esc(c.span)}</p>` : ''}</div>${a ? credit(a) : ''}</section>`;
}

// A check: the die on the left, what was tested and against what in the middle, the outcome as a seal.
function verdict(c) {
  const name = RESULT_NAMES[c.key] ?? '';
  const dice = c.roll != null ? `<span class="dice" data-roll="${esc(c.roll)}">${esc(c.roll)}</span>` : '';
  return `<div class="verdict ${esc(c.key)}">
    ${dice}
    <div class="verdict-body"><span class="verdict-what">${esc(ATTR_NAMES[c.attr] ?? '')}判定${c.chance != null ? `<span class="vs">成功线 ${esc(c.chance)}</span>` : ''}</span>
    ${c.roll != null ? `<small>${c.roll <= c.chance ? `掷出 ${esc(c.roll)}，不超过 ${esc(c.chance)}` : `掷出 ${esc(c.roll)}，超过了 ${esc(c.chance)}`}${(c.mods ?? []).length ? `　加成：${c.mods.map((m) => `${esc(m.label)}${signedNum(m.add)}`).join('、')}` : ''}</small>` : ''}</div>
    <b class="verdict-seal">${name}</b>
  </div>`;
}

// The years that ran by themselves, on a page of their own before what comes next.
export function yearsScreen(log) {
  return `${yearsLog(log)}
    <div class="stack" style="margin-top: var(--gap-6)"><button class="primary" data-action="log-next">继续</button></div>`;
}

// The years that went by on their own: a line each.
function yearsLog(log) {
  if (!(log ?? []).length) return '';
  return `<details class="years" open><summary>这几年（${log.length} 件小事）</summary><ol>${log.map((e) => `
    <li><span class="age">${esc(e.age)} 岁</span><div><p>${rich(e.scene)}</p><p class="did-this">▸ ${esc(e.option)}${e.check ? `<span class="mini ${esc(e.check.key)}">${esc(ATTR_NAMES[e.check.attr] ?? '')}${RESULT_NAMES[e.check.key] ?? ''}</span>` : ''}　${rich(e.result)}</p>${chips(e.changes)}${fullStory(e)}</div></li>`).join('')}</ol></details>`;
}

// Tap a line to read what happened in full: every scene, the choice made, the outcome.
function fullStory(e) {
  if (!(e.beats ?? []).length) return '';
  return `<details class="full"><summary>${e.beats.length > 1 ? `展开全文（${e.beats.length} 幕）` : '展开全文'}</summary>${e.beats.map((b) => `
    <div class="prose story">${paras(b.text)}</div><p class="did-this">▸ ${esc(b.option)}${b.check ? `<span class="mini ${esc(b.check.key)}">${esc(ATTR_NAMES[b.check.attr] ?? '')}${RESULT_NAMES[b.check.key] ?? ''}</span>` : ''}</p><div class="prose story">${paras(b.result)}</div>`).join('<hr>')}</details>`;
}

const REL = [[60, '莫逆'], [30, '交好'], [10, '熟络'], [0, '相识'], [-29, '不睦'], [-1000, '仇怨']];
const relWord = (n) => REL.find(([min]) => n >= min)[1];
const empty = (t) => `<p class="note empty">${esc(t)}</p>`;
// A string of cash and an ingot, drawn in code, beside the purse.
const PURSE = '<svg class="purse-icon" viewBox="0 0 40 32" aria-hidden="true"><path class="ingot" d="M6 20 Q4 12 12 13 Q16 6 20 12 Q24 6 28 13 Q36 12 34 20 Q20 26 6 20Z"/><ellipse class="ingot-top" cx="20" cy="15" rx="5" ry="2.4"/><circle class="coin" cx="30" cy="24" r="6"/><rect class="coin-hole" x="28" y="22" width="4" height="4"/></svg>';

export function bagScreen({ stones, items, talents, attrs, realm }) {
  return `
    ${pageHead('囊', '行囊')}
    <section class="card purse leaf">${PURSE}<span class="purse-name">${moneyName(realm)}</span><b>${esc(stones)}</b></section>
    ${leafLabel('属性')}
    <p class="rule">${CHECK_RULE}</p>
    <ul class="leaf ruled">${Object.keys(ATTR_NAMES).map((k) => `<li class="attr-card"><span class="attr-seal">${ATTR_NAMES[k]}</span><div class="attr-body"><div class="row"><b class="attr-val">${esc(attrs?.[k] ?? '')}</b><span class="note">基础之外 ＋${esc((attrs?.[k] ?? 0) * 5)}</span></div><p class="note">${ATTR_HELP[k].short}${ATTR_HELP[k].checks}</p></div></li>`).join('')}</ul>
    ${leafLabel('随身之物')}
    ${items.length ? `<ul class="leaf ruled">${items.map((i) => `<li class="item"><b class="hl item">${esc(i.name)}</b><p class="note">${esc(i.desc)}</p></li>`).join('')}</ul>` : `<div class="leaf">${empty('身上除了几件旧衣裳，什么都没有。')}</div>`}
    ${leafLabel('天赋')}
    <ul class="stack">${talents.map((t) => `<li class="card talent-line rarity-${t.rarity}"><span class="talent-head"><b>${esc(t.name)}</b><span class="tier">${RARITY[t.rarity] ?? ''}</span></span><p class="note">${esc(t.desc)}</p></li>`).join('')}</ul>`;
}

export function journalScreen(entries) {
  return `
    ${pageHead('记', '日记', '这一世经过的事，近的在前。<span class="seal small">要</span> 是要紧的事。')}
    ${entries.length ? `<ol class="journal leaf">${entries.map((e) => `
      <li class="${e.major ? 'major' : ''} ${e.beat ? 'beat' : ''}">
        <div class="when">${esc(e.age)} 岁<span>玄黄历${esc(e.year)}年</span></div>
        <div class="what">
          ${e.action && !e.beat ? `<span class="did">${esc(e.action)}</span>` : ''}${e.major ? '<span class="seal small">要</span>' : ''}${e.echoed ? '<span class="came-true">↻ 后来应验</span>' : ''}
          <p>${rich(e.summary)}</p>
          ${e.choice ? `<p class="chose">▸ ${esc(e.choice)}</p>` : ''}
        </div>
      </li>`).join('')}</ol>` : `<div class="leaf">${empty('还没有记下什么。')}</div>`}`;
}

export function peopleScreen(people) {
  return `
    ${pageHead('人', '人物', '这一世见过、听过的人。')}
    ${people.length ? `<ul class="leaf ruled">${people.map((p) => `
      <li class="person">
        ${nameSeal(p.name)}<div class="person-body"><div class="row"><b class="hl npc">${esc(p.name)}</b>${p.alias ? `<span class="note">人称${esc(p.alias)}</span>` : ''}<span class="rel ${p.rel < 0 ? 'bad' : p.rel >= 30 ? 'good' : ''}">${relWord(p.rel)}${p.rel ? ` ${p.rel > 0 ? '+' : '−'}${Math.abs(p.rel)}` : ''}</span></div>
        <p class="note">${esc(p.desc)}</p></div>
      </li>`).join('')}</ul>` : `<div class="leaf">${empty('还没有遇到什么人。')}</div>`}`;
}

export function mapScreen({ regions, roads, selected, places }) {
  const at = Object.fromEntries(regions.map((r) => [r.id, r]));
  const sel = at[selected];
  const roadLines = roads.map(([a, b]) => {
    const p = at[a], q = at[b];
    // A road bends a little, always the same way, like a path drawn by hand.
    const mx = (p.x + q.x) / 2 + (q.y - p.y) * 0.12, my = (p.y + q.y) / 2 - (q.x - p.x) * 0.12;
    return `<path d="M${p.x} ${p.y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${q.x} ${q.y}" class="road ${p.known && q.known ? 'known' : ''}"/>`;
  }).join('');
  const nodes = regions.map((r) => `
    <g class="region ${r.known ? 'known' : 'fog'} ${r.here ? 'here' : ''} ${r.id === selected ? 'sel' : ''}" data-action="region" data-id="${esc(r.id)}" role="button" tabindex="0" aria-label="${r.known ? esc(r.name) : '未至之地'}">
      <circle cx="${r.x}" cy="${r.y}" r="${r.here ? 7 : 5.5}"/>
      <text x="${r.x}" y="${r.y + (r.y > 100 ? -10 : 13)}">${r.known ? esc(r.name) : '？'}</text>
    </g>`).join('');
  return `
    ${pageHead('图', '舆图', '走过、听说过的地方会显出来。点一处看看。')}
    <div class="map-wrap">
      <svg class="map" viewBox="0 0 100 130" role="group" aria-label="地图">
        <path class="river-wash" d="M30 0 Q34 30 40 60 T64 96 Q74 110 86 130"/>
        <path class="river" d="M30 0 Q34 30 40 60 T64 96 Q74 110 86 130"/>
        ${mapScenery()}
        ${roadLines}${nodes}
        <g class="compass" aria-hidden="true"><circle cx="92" cy="9" r="4.2"/><text x="92" y="10.6">北</text></g>
      </svg>
    </div>
    ${sel ? `<section class="card region-card leaf">
      <h3>${sel.known ? esc(sel.name) : '未至之地'}${sel.here ? '<span class="here-tag">你在此处</span>' : ''}</h3>
      ${sel.known ? `<p class="note">${esc(sel.desc)}</p>
      <ul class="places">${sel.places.map((id) => places[id]).map((p) => p.known
        ? `<li><b class="hl place">${esc(p.name)}</b><span class="note">${esc(p.desc ?? '')}</span></li>`
        : '<li class="unknown"><b>？？</b><span class="note">还没去过</span></li>').join('')}</ul>` : '<p class="note">这一世还没有走到那里，也没听人说起过。</p>'}
    </section>` : ''}`;
}

export function endingScreen({ ending, state, realmName }) {
  // The ending's own picture, else the chapter the life ended in, else that chapter's ink scene.
  const chapter = state.chapter || 5;
  const a = endingArt(ending.id, chapter);
  return `
    <header class="ending-head${a ? ' has-art' : ''}">
      ${figure('ending-scene', a, endingScene(chapter), false)}
      <p class="note center">第${esc(zhNum(state.lifeNo))}世 · ${esc(state.name)} · 享年 ${esc(state.age)} 岁 · ${esc(realmName)}</p>
      <h2 class="center ending-name">${esc(ending.name)}</h2>
      ${SEAL('终')}
      ${a ? credit(a) : ''}
    </header>
    ${RULE}
    <section class="story-card"><div class="prose story">${paras(ending.text)}</div></section>
    ${(ending.memories ?? []).length ? `<h3>这一世</h3><div class="prose">${ending.memories.map((m) => `<p>${rich(m)}</p>`).join('')}</div>` : ''}
    <p class="epitaph">${esc(ending.epitaph)}</p>
    <h3>一生回顾</h3>
    <ul class="recap">${ending.recap.map((r) => `<li><span>${esc(r.age)} 岁</span><span>${esc(r.text)}</span></li>`).join('')}</ul>
    <div class="stack" style="margin-top: var(--gap-6)">
      <button class="choice center-text" data-action="poster">生成一生海报</button>
      <button class="primary" data-action="to-reincarnate">入轮回</button>
    </div>`;
}

const REALM_LINES = {
  qi: '一口气从脐下升起，周身三百六十个窍穴第一次有了回音。从今往后，你与凡人隔了一层。',
  foundation: '十个炼气圆满，九个半过不去这一关。你过去了。',
  core: '丹成那一日，方圆十里的鸟都没有叫。',
  nascent: '这方天地里，从来没有人走到过这里。',
};

// A breakthrough fills the screen for a moment.
export function celebrateOverlay(c) {
  const a = breakthroughArt();
  return `<div class="celebrate" role="dialog" aria-label="突破">
    <div class="celebrate-inner">
      <p class="celebrate-kicker">${esc(c.age)} 岁 · 破境</p>
      <div class="celebrate-moon">${figure('bt-art', a, breakthroughScene(), false)}</div>
      <h2 class="celebrate-realm">${esc(c.realm)}</h2>
      ${SEAL('破境')}
      <p class="celebrate-line">${esc(REALM_LINES[c.id] ?? '')}</p>
      ${c.gain > 0 ? `<p class="celebrate-gain">寿元 ＋${esc(c.gain)}，如今约 ${esc(c.lifespan)} 载</p>` : ''}
      <button class="primary" data-action="celebrate-close">继续</button>
      ${a ? credit(a) : ''}
    </div>
  </div>`;
}

// The life poster, ready to save.
export function posterOverlay(p) {
  return `<div class="celebrate poster-view" role="dialog" aria-label="一生海报">
    <div class="poster-inner">
      ${p.pending ? '<p class="note center">正在落笔……</p>' : `<img src="${p.url}" alt="一生海报">
      <p class="note center">手机上长按图片可保存；电脑上点下面的按钮下载。</p>
      <a class="primary poster-dl" href="${p.url}" download="${esc(p.name)}">下载海报</a>`}
      <button class="link" data-action="poster-close">关闭</button>
    </div>
  </div>`;
}

export function reincarnateScreen({ ending }) {
  return `
    <h2 class="screen-title">轮回</h2>
    <div class="prose"><p>这一世的见闻，你都会记得。除此之外，还能带走一样东西，只管下一世。</p></div>
    <div class="stack" style="margin-top: var(--gap-6)">
      ${ending.inheritables.map((i) => `<button class="choice" data-action="carry" data-type="${esc(i.type)}" data-id="${esc(i.id)}">${esc(i.name)}<span class="tag chance">${i.type === 'talent' ? '天赋' : '器物'}</span></button>`).join('')}
      <button class="choice" data-action="carry-none">什么都不带</button>
    </div>`;
}

export function codexScreen({ seenEvents, totalEvents, endings, talents, npcs, items, lives, loreCount }) {
  const list = (rows) => rows.length ? `<ul class="stack">${rows.map((r) => `<li><b>${esc(r.name)}</b><div class="note">${esc(r.desc ?? '')}</div></li>`).join('')}</ul>` : `<p class="note">还没有记录。</p>`;
  return `
    <h2 class="screen-title">图鉴</h2>
    <p class="note">已历 ${lives} 世　前世见闻 ${loreCount} 条　经历过的事 ${seenEvents} / ${totalEvents}</p>
    <h3>结局（${endings.got.length} / ${endings.total}）</h3>${list(endings.got)}
    <h3>天赋（${talents.got.length} / ${talents.total}）</h3>${list(talents.got)}
    <h3>人物</h3>${list(npcs)}
    <h3>器物</h3>${list(items)}
    <div class="stack" style="margin-top: var(--gap-6)"><button class="link" data-action="back">返回</button></div>`;
}

export function errorScreen() {
  return `<p class="note" role="alert">内容加载失败，请刷新重试。</p>`;
}

export const menuButton = () => `<button class="menu-btn" data-action="menu-open" aria-label="菜单"><i></i><i></i><i></i></button>`;

// The menu: volume, and ways to leave or restart. Destructive choices ask twice.
export function menuPanel({ music, sfx, inLife, canWipe, confirm }) {
  const pct = (v) => Math.round(v * 100);
  const slider = (field, label, v) => `
    <label class="slider"><span>${label}</span>
      <input type="range" min="0" max="100" step="5" value="${pct(v)}" data-field="${field}" aria-label="${label}">
      <output data-out="${field}">${pct(v)}</output></label>`;
  const ask = (key, text, yes) => confirm === key
    ? `<p class="note" role="alert">${text}</p><div class="pair"><button class="danger" data-action="${yes}">确定</button><button data-action="menu-cancel">算了</button></div>`
    : '';
  return `
    <div class="menu-backdrop" data-action="menu-close"></div>
    <section class="menu" role="dialog" aria-label="菜单">
      <h2 class="screen-title">菜单</h2>
      <h3>声音</h3>
      ${slider('vol-music', '背景音乐', music)}
      ${slider('vol-sfx', '音效', sfx)}
      <h3>游戏</h3>
      <div class="stack">
        <button class="primary" data-action="menu-close">继续</button>
        ${inLife ? '<button class="choice" data-action="menu-title">返回标题</button>' : ''}
        ${inLife ? (confirm === 'restart' ? ask('restart', '这一世的进度会被舍弃，直接重新投胎。前世的见闻、图鉴都会保留。', 'menu-restart-yes') : '<button class="choice" data-action="menu-restart">重开这一世</button>') : ''}
        <details class="credits"><summary>音乐来源</summary><p class="note">Music by 乌鸦Producer：画桥雨下、从此江渚春水尽、姽婳剑歌、故敌愁（crowbacillus.itch.io）<br>Music by Richard Guo：糖葫芦、碧波茗、剑侠无双、仙愁、寒夜雪、磅礴、阳春、黄雀在后、那边黑洞洞（richardguo.itch.io）<br>"RPG - Misty Mountains" by HitCtrl，CC BY 3.0（opengameart.org/content/rpg-misty-mountains）<br>"Views From Atop the Jade Kings Throne" by HitCtrl，CC BY 3.0，响度与淡入淡出有改动（opengameart.org/content/views-from-atop-the-jade-kings-throne）<br>Asianoriental2 — Tozan（CC0）<br>Lotus Pond — BiteMe Games（CC0）</p></details>
        <details class="credits"><summary>图片来源</summary><p class="note">游戏里的山水、村居、行旅插图，均为中国古代绘画的局部，取自大都会艺术博物馆与芝加哥艺术博物馆的公有领域馆藏（Open Access，CC0）。每幅画的作者、年代与收藏处标在画下。界面里的远山、印章、纹样由代码绘制。</p></details>
        ${canWipe ? (confirm === 'wipe' ? ask('wipe', '所有轮回、前世见闻、图鉴都会清空，从第一世重新开始。这一步不能撤回。', 'menu-wipe-yes') : '<button class="choice" data-action="menu-wipe">从头再来（清空一切）</button>') : ''}
      </div>
    </section>`;
}
