// Pure render functions: (view model) -> HTML string. No game logic here.
import { LABELS, ATTR_NAMES } from '../engine/labels.js';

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
      if (/^[“「]/.test(seg)) units.push({ t: seg, speech: true });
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
const paras = (text, cls = '') => paragraphs(text).map((p) => `<p${cls ? ` class="${cls}"` : ''}>${rich(p)}</p>`).join('');
const chips = (list) => (list ?? []).length ? `<ul class="chips">${list.map((c) => `<li class="chip ${esc(c.tone)}">${esc(c.text)}</li>`).join('')}</ul>` : '';
function stageOf(state) {
  if (state.need == null) return '';
  const r = state.cultivation / state.need;
  return r >= 1 ? '圆满' : r >= 1 / 3 ? '小成' : '初入';
}
const RARITY = { 1: '寻常', 2: '少见', 3: '罕有', 4: '万中无一' };
const NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function zhNum(n) {
  if (n < 10) return NUM[n];
  if (n < 20) return '十' + (n % 10 ? NUM[n % 10] : '');
  if (n < 100) return NUM[Math.floor(n / 10)] + '十' + (n % 10 ? NUM[n % 10] : '');
  return String(n);
}

export function titleScreen({ lives, hasSave, panel, exportText, importFailed, confirmAbandon }) {
  return `
    <h1>凡骨</h1>
    <p class="note center">一世凡骨，百世求仙</p>
    <div class="stack" style="margin-top: var(--gap-8)">
      <p class="center">第 ${esc(lives + 1)} 世</p>
      ${hasSave ? `<button class="primary" data-action="continue">继续这一世</button>` : ''}
      ${hasSave
        ? (confirmAbandon
          ? `<p class="note" role="alert">这一世的进度会被新的一世取代，见闻仍会保留。</p><button class="choice" data-action="new-life">确认舍弃，重新投胎</button>`
          : `<button class="choice" data-action="abandon">舍弃此生，重新投胎</button>`)
        : `<button class="primary" data-action="new-life">开始新的一世</button>`}
      <button class="choice" data-action="codex">图鉴</button>
      <div class="pair">
        <button class="link" data-action="export">导出存档</button>
        <button class="link" data-action="import">导入存档</button>
      </div>
      ${panel === 'export' ? `<p class="note">复制下面这段文字保存好，换设备时可以导入。</p><textarea readonly data-field="export">${esc(exportText)}</textarea>` : ''}
      ${panel === 'import' ? `<p class="note">把导出的存档文字粘贴到这里。导入会覆盖当前进度。</p><textarea data-field="import"></textarea>
        ${importFailed ? `<p class="note" role="alert">这段文字不是有效的存档，当前进度没有变化。</p>` : ''}
        <button class="choice" data-action="import-confirm">确认导入</button>` : ''}
    </div>`;
}

export function setupScreen({ drawn, talents, picked, gender, attrs, left, ready }) {
  const byId = new Map(talents.map((t) => [t.id, t]));
  return `
    <h2>投胎</h2>
    <p class="note">选定性别、三个天赋，并把二十点分给五项属性。</p>
    <h3>性别</h3>
    <div class="pair">
      <button class="${gender === 'm' ? 'on' : ''}" data-action="gender-m" aria-pressed="${gender === 'm'}">男</button>
      <button class="${gender === 'f' ? 'on' : ''}" data-action="gender-f" aria-pressed="${gender === 'f'}">女</button>
    </div>
    <h3>天赋（已选 ${picked.length} / 3）</h3>
    <div class="stack">
      ${drawn.map((id) => { const t = byId.get(id); const on = picked.includes(id); return `
        <button class="talent rarity-${t.rarity} ${t.negative ? 'negative' : ''} ${on ? 'on' : ''}" data-action="talent" data-id="${esc(id)}" aria-pressed="${on}">
          <b>${esc(t.name)}</b><span class="tag rarity">${RARITY[t.rarity] ?? ''}</span>${t.negative ? '<span class="tag flaw">缺憾</span>' : ''}
          <small>${esc(t.desc)}</small>
        </button>`; }).join('')}
    </div>
    <h3>属性（剩余 ${left} 点）</h3>
    <div class="stack">
      ${Object.keys(ATTR_NAMES).map((k) => `
        <div class="row">
          <span>${ATTR_NAMES[k]}</span>
          <span class="stepper">
            <button data-action="attr-minus" data-attr="${k}" aria-label="${ATTR_NAMES[k]}减一" ${attrs[k] <= 0 ? 'disabled' : ''}>−</button>
            <output>${esc(attrs[k])}</output>
            <button data-action="attr-plus" data-attr="${k}" aria-label="${ATTR_NAMES[k]}加一" ${attrs[k] >= 10 || left <= 0 ? 'disabled' : ''}>＋</button>
          </span>
        </div>`).join('')}
    </div>
    <div class="stack" style="margin-top: var(--gap-6)">
      <button class="primary" data-action="begin" ${ready ? '' : 'disabled'}>入世</button>
      <button class="link" data-action="back">返回</button>
    </div>`;
}

function statusBar({ state, realmName }) {
  const left = Math.max(0, state.lifespan - state.age);
  const pct = state.need ? Math.max(0, Math.min(100, Math.round((100 * state.cultivation) / state.need))) : 100;
  return `
    <div class="status">
      <div class="row"><strong>第${esc(zhNum(state.lifeNo))}世 · ${esc(state.name)}</strong><span>玄黄历 ${esc(state.startYear + state.age - 12)} 年</span></div>
      <div class="row"><span>${esc(state.age)} 岁 · <b class="realm">${esc(realmName)}${stageOf(state)}</b></span><span>寿元约余 ${esc(left)} 载</span></div>
      <div class="bar" role="img" aria-label="修为 ${esc(state.cultivation)}${state.need != null ? ` / ${esc(state.need)}` : ''}"><i style="width:${pct}%"></i></div>
      <div class="row"><span>修为 ${esc(state.cultivation)}${state.need != null ? ` / ${esc(state.need)}` : ''}</span><span>灵石 ${esc(state.stones)}</span></div>
      <div class="attrs">${Object.keys(ATTR_NAMES).map((k) => `<span>${ATTR_NAMES[k]} <b>${esc(state.attrs[k])}</b></span>`).join('')}</div>
    </div>`;
}

export function turnScreen(vm) {
  let body = '';
  if (vm.phase === 'action') {
    body = `
      <div class="prose story">${vm.intro ? paras(vm.intro) : '<p>这段日子，你打算怎么过？</p>'}</div>
      <div class="stack" style="margin-top: var(--gap-6)">
        ${vm.actions.map((a) => `<button class="choice" data-action="act" data-id="${esc(a.id)}">${esc(a.name)}<small>${esc(a.desc ?? '')}</small></button>`).join('')}
      </div>`;
  } else if (vm.phase === 'event') {
    body = `
      ${(vm.actionChanges ?? []).length ? `<div class="aside">${chips(vm.actionChanges)}</div>` : ''}
      <div class="prose story">${paras(vm.view.text)}</div>
      <div class="stack" style="margin-top: var(--gap-6)">
        ${vm.view.options.map((o) => `<button class="choice" data-action="option" data-id="${esc(o.id)}">${esc(o.text)}${o.chanceLabel ? `<span class="tag chance">${esc(o.chanceLabel)}</span>` : ''}${o.risk ? `<span class="tag risk">${LABELS.risk}</span>` : ''}${o.lore ? `<span class="tag past">${LABELS.lore}</span>` : ''}</button>`).join('')}
      </div>`;
  } else {
    body = `
      ${vm.lastText ? `<div class="prose dim">${paras(vm.lastText)}</div>` : ''}
      ${vm.lastOption ? `<p class="picked">▸ ${esc(vm.lastOption)}</p>` : ''}
      <div class="prose story" style="margin-top: var(--gap-4)">${paras(vm.result.text) || '<p>日子就这样过去了。</p>'}</div>
      ${chips(vm.result.changes)}
      <div class="stack" style="margin-top: var(--gap-6)"><button class="primary" data-action="next">继续</button></div>`;
  }
  return `${statusBar(vm)}${body}
    <p class="center" style="margin-top: var(--gap-8)"><button class="link" data-action="to-title">返回标题</button></p>`;
}

export function endingScreen({ ending, state, realmName }) {
  return `
    <p class="note center">第${esc(zhNum(state.lifeNo))}世 · ${esc(state.name)} · 享年 ${esc(state.age)} 岁 · ${esc(realmName)}</p>
    <h2 class="center" style="padding-top: var(--gap-4)">${esc(ending.name)}</h2>
    <div class="prose story">${paras(ending.text)}</div>
    ${(ending.memories ?? []).length ? `<h3>这一世</h3><div class="prose">${ending.memories.map((m) => `<p>${rich(m)}</p>`).join('')}</div>` : ''}
    <p class="epitaph" style="margin-top: var(--gap-6)">${esc(ending.epitaph)}</p>
    <h3>一生回顾</h3>
    <ul class="recap">${ending.recap.map((r) => `<li><span>${esc(r.age)} 岁</span><span>${esc(r.text)}</span></li>`).join('')}</ul>
    <div class="stack" style="margin-top: var(--gap-6)"><button class="primary" data-action="to-reincarnate">入轮回</button></div>`;
}

export function reincarnateScreen({ ending }) {
  return `
    <h2>轮回</h2>
    <div class="prose"><p>这一世的见闻，你都会记得。除此之外，还能带走一样东西，只管下一世。</p></div>
    <div class="stack" style="margin-top: var(--gap-6)">
      ${ending.inheritables.map((i) => `<button class="choice" data-action="carry" data-type="${esc(i.type)}" data-id="${esc(i.id)}">${esc(i.name)}<span class="tag chance">${i.type === 'talent' ? '天赋' : '器物'}</span></button>`).join('')}
      <button class="choice" data-action="carry-none">什么都不带</button>
    </div>`;
}

export function codexScreen({ seenEvents, totalEvents, endings, talents, npcs, items, lives, loreCount }) {
  const list = (rows) => rows.length ? `<ul class="stack">${rows.map((r) => `<li><b>${esc(r.name)}</b><div class="note">${esc(r.desc ?? '')}</div></li>`).join('')}</ul>` : `<p class="note">还没有记录。</p>`;
  return `
    <h2>图鉴</h2>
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
