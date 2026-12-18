import { DAO, REALMS, cnNum, zhuanText } from './engine.js';
import { ENDINGS } from './cards.js';

const list = a => Array.isArray(a) ? a.filter(Boolean) : [];
const recorded = x => x != null && x !== '';

function biography(record, entry) {
  if (entry && typeof entry.close !== 'object') {
    // Chromium 83 does not have replaceAll. Resolve the heir before zhuanText.
    const close = String(entry.close || '');
    const text = zhuanText({ ...entry, mid: list(entry.mid), heir: null,
      close: entry.heir ? close.split('{heir}').join(entry.heir) : close });
    if (text) return [text];
  }
  return list(record.life).map(e => {
    if (typeof e === 'string') return e;
    const parts = [e.brief || (e.who && e.who + '的事')];
    if (e.label && !e.rise && !e.goal) parts.push('批“' + e.label + '”' + (e.failed ? '，未成' : ''));
    const text = parts.filter(Boolean).join('，');
    return text && (recorded(e.age) ? e.age + '岁，' : '') + text + '。';
  }).filter(Boolean);
}

export function openShrine(meta) {
  if (document.querySelector('.qy-shrine-dialog[open]')) return;
  const history = list(meta && meta.history);
  const entries = new Map(list(meta && meta.zhuan).map(z => [Number(z.g), z]));
  let index = history.length - 1;
  const opener = document.activeElement;
  const dlg = document.createElement('dialog');
  dlg.className = 'qy-shrine-dialog';
  dlg.setAttribute('aria-label', '青崖祖师堂');
  dlg.innerHTML = `
    <header><h2>祖师堂</h2><button type="button" autofocus>退出</button></header>
    <div class="qs-body">
      <div class="qs-tablet" aria-hidden="true"><span></span></div>
      <section tabindex="0" aria-label="掌门生平">
        <h3 aria-live="polite"></h3><div class="qs-sheet"></div>
      </section>
    </div>
    <footer><button type="button">上一代</button><output></output><button type="button">下一代</button></footer>`;
  const [exit, prev, next] = dlg.querySelectorAll('button');
  const sheet = dlg.querySelector('.qs-sheet');
  const tablet = dlg.querySelector('.qs-tablet span');
  function line(cls, text) {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    sheet.appendChild(p);
  }
  function show(i) {
    index = i;
    const h = history[i];
    const gen = h && Number(h.gen || i + 1);
    const generation = h ? '第' + cnNum(gen) + '代掌门' : '';
    const entry = entries.get(gen);
    const name = h && (h.name || (entry && entry.name) || generation);
    tablet.textContent = name || '青崖一脉';
    tablet.style.fontSize = 'calc(var(--qs-height) / ' + Math.max(10, tablet.textContent.length * 2) + ')';
    dlg.querySelector('h3').textContent = !h ? '掌门谱尚空' : generation + (name !== generation ? ' · ' + name : '');
    sheet.textContent = '';
    if (h) {
      const epithet = h.shihao ? '谥号「' + h.shihao + '」' : DAO[h.dao] && '人称「' + DAO[h.dao] + '掌门」';
      if (epithet) line('qs-seal', epithet);
      const facts = [recorded(h.years) && '在位 ' + h.years + ' 年',
        recorded(h.age) && h.age + ' 岁', REALMS[h.realm]?.name].filter(Boolean);
      if (facts.length) line('qs-facts', facts.join('　·　'));
      const end = h.end || entry?.end;
      if (end) line('qs-end', '结局 · ' + (ENDINGS[end]?.title || end));
      if (list(h.goals).length) line('qs-goals', '夙愿已成 · ' + h.goals.join('、'));
      const story = biography(h, entry);
      for (const paragraph of story) line('qs-life', paragraph);
      if (!story.length) line('qs-life', '这一代未留小传。');
    } else {
      line('qs-life', '待第一代掌门卸任，生平便会记入堂中。');
    }
    sheet.parentNode.scrollTop = 0;
    dlg.querySelector('output').textContent = h ? (i + 1) + ' / ' + history.length : '尚无记录';
    prev.disabled = i <= 0;
    next.disabled = i >= history.length - 1;
  }
  function move(i) {
    if (!history[i] || i === index) return;
    const active = document.activeElement;
    show(i);
    if (active.disabled) (active === prev ? next : prev).focus();
  }
  prev.onclick = () => move(index - 1);
  next.onclick = () => move(index + 1);
  exit.onclick = () => dlg.close();
  for (const type of ['click', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'touchstart', 'touchend']) {
    dlg.addEventListener(type, e => e.stopPropagation());
  }
  dlg.onkeydown = e => {
    e.stopPropagation();
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: history.length - 1 };
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    else if (e.key in target) { e.preventDefault(); move(target[e.key]); }
  };
  dlg.onclose = () => {
    dlg.remove();
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  };
  show(index);
  document.body.appendChild(dlg);
  dlg.showModal();
}
