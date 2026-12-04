import { METERS, newReign, deal, choose, preview, year, season } from './engine.js';
import { CARDS, ENDINGS } from './cards.js';

{
  const KEY = 'zhangmen.v1';
  const $ = (id) => document.getElementById(id);
  const MOON = { 春: '#e6efc8', 夏: '#f6e7a8', 秋: '#f1c98a', 冬: '#e4ecf2' };

  let meta = { gens: 0, history: [] };
  let run = null;
  let armed = null;
  let busy = false;

  const cn = (n) => {
    const d = '零一二三四五六七八九';
    if (n < 10) return d[n];
    if (n < 20) return '十' + (n % 10 ? d[n % 10] : '');
    if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '');
    return String(n);
  };
  const genName = (g) => `第${cn(g)}代掌门`;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ meta, run })); } catch (e) { /* 不能存就算了 */ }
  }
  function load(data) {
    let d = data && data.meta ? data : null;
    if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; } }
    if (d && d.meta) { meta = d.meta; run = d.run || null; }
  }

  function show(id) {
    for (const s of ['title', 'play', 'end']) $(s).hidden = s !== id;
  }

  function historyHtml() {
    return meta.history.slice().reverse().map((h) =>
      `<li><span>${genName(h.gen)} · ${ENDINGS[h.end]?.title || ''}</span><span>${h.years} 年</span></li>`).join('');
  }

  // ---------- 标题 ----------
  function title() {
    $('t-gen').textContent = run ? `${genName(run.gen)}在位中` : genName(meta.gens + 1);
    $('start').textContent = run ? '继续' : meta.gens ? '接掌门令' : '接掌门令';
    $('t-history').innerHTML = historyHtml();
    show('title');
  }

  // ---------- 主界面 ----------
  $('meters').innerHTML = METERS.map((m) =>
    `<div class="meter" data-k="${m.key}"><span class="dot"></span><span class="seal"><i></i><b>${m.glyph}</b></span><small>${m.name}</small></div>`).join('');
  const meterEl = Object.fromEntries(METERS.map((m) => [m.key, document.querySelector(`.meter[data-k="${m.key}"]`)]));

  function drawMeters(before) {
    for (const { key } of METERS) {
      const el = meterEl[key];
      const v = run.v[key];
      el.querySelector('i').style.setProperty('--f', v + '%');
      el.classList.toggle('edge', v <= 15 || v >= 85);
      el.classList.remove('up', 'down');
      if (before && before[key] !== v) {
        el.classList.add(v > before[key] ? 'up' : 'down');
        setTimeout(() => el.classList.remove('up', 'down'), 700);
      }
    }
  }

  function drawCard() {
    const c = run.card;
    $('who').textContent = c.who;
    $('text').textContent = c.text;
    $('optL').textContent = c.left.label;
    $('optR').textContent = c.right.label;
    $('reign').innerHTML = `${genName(run.gen)} · 在位第 <b>${year(run)}</b> 年 · ${season(run)}`;
    $('moon').style.fill = MOON[season(run)];
    const card = $('card');
    card.className = 'card enter';
    card.style.transform = '';
    requestAnimationFrame(() => requestAnimationFrame(() => { card.className = 'card'; }));
    disarm();
  }

  function arm(side) {
    if (busy || armed === side) return;
    armed = side;
    const p = preview(run.card, side);
    for (const { key } of METERS) {
      const dot = meterEl[key].querySelector('.dot');
      dot.className = 'dot' + (p[key] ? ' ' + p[key] : '');
    }
    $('tip').textContent = run.card[side].label;
    $('tip').classList.add('on');
    $('optL').classList.toggle('on', side === 'left');
    $('optR').classList.toggle('on', side === 'right');
    $('hint').textContent = '再点一次确定';
  }
  function disarm() {
    armed = null;
    for (const { key } of METERS) meterEl[key].querySelector('.dot').className = 'dot';
    $('tip').classList.remove('on');
    $('optL').classList.remove('on');
    $('optR').classList.remove('on');
    $('hint').textContent = meta.gens || run?.turn > 2 ? '' : '点一下看会影响什么，再点一次确定';
  }

  function commit(side) {
    if (busy) return;
    busy = true;
    const before = { ...run.v };
    const end = choose(run, side);
    const card = $('card');
    card.style.transform = '';
    card.className = 'card gone-' + side;
    disarm();
    drawMeters(before);
    setTimeout(() => {
      busy = false;
      if (end) return finish(end);
      deal(run, CARDS, Math.random, meta);
      save();
      drawCard();
    }, 320);
  }

  function play() {
    if (!run) {
      run = newReign(meta.gens + 1);
      deal(run, CARDS, Math.random, meta);
    }
    if (!run.card) deal(run, CARDS, Math.random, meta);
    show('play');
    drawMeters();
    drawCard();
    save();
  }

  // ---------- 结局 ----------
  function finish(endKey) {
    const e = ENDINGS[endKey] || { title: '终', text: '' };
    const years = year(run);
    meta.history.push({ gen: run.gen, years, end: endKey });
    meta.gens = meta.history.length;
    $('e-who').textContent = genName(run.gen);
    $('e-title').textContent = e.title;
    $('e-text').textContent = e.text;
    const best = Math.max(...meta.history.map((h) => h.years));
    $('e-years').textContent = `在位 ${years} 年` + (meta.history.length < 2 ? '' : years >= best ? ' · 历代最久' : ` · 历代最久 ${best} 年`);
    $('e-history').innerHTML = historyHtml();
    run = null;
    save();
    show('end');
  }

  // ---------- 操作 ----------
  let ptype = 'mouse';
  for (const [id, side] of [['optL', 'left'], ['optR', 'right']]) {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { ptype = e.pointerType; });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') arm(side); });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && armed === side) disarm(); });
    b.addEventListener('click', () => {
      if (ptype === 'mouse' || armed === side) commit(side);
      else arm(side);
      ptype = 'mouse';
    });
  }

  const card = $('card');
  let x0 = null;
  let dx = 0;
  card.addEventListener('pointerdown', (e) => {
    if (busy) return;
    x0 = e.clientX; dx = 0;
    card.setPointerCapture(e.pointerId);
    card.classList.add('dragging');
  });
  card.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    if (dx < -24) arm('left');
    else if (dx > 24) arm('right');
    else if (armed) disarm();
  });
  const release = () => {
    if (x0 === null) return;
    x0 = null;
    card.classList.remove('dragging');
    if (Math.abs(dx) > 90) commit(dx < 0 ? 'left' : 'right');
    else { card.style.transform = ''; if (Math.abs(dx) > 4) disarm(); }
  };
  card.addEventListener('pointerup', release);
  card.addEventListener('pointercancel', release);

  document.addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    const side = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : null;
    if (side) { e.preventDefault(); armed === side ? commit(side) : arm(side); }
    else if (e.key === 'Enter' && armed) commit(armed);
    else if (e.key === 'Escape') disarm();
  });

  $('start').addEventListener('click', play);
  $('next').addEventListener('click', play);

  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ meta, run })));
  const start = (data) => { load(data); title(); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
