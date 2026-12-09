import { METERS, REALMS, FIRST_HEIR, newMeta, newReign, deal, choose, useSense, effects, outcomes, isRisky, candidates, close, year, realm, withAfter } from './engine.js';
import { CARDS, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';

{
  const KEY = 'zhangmen.v2';
  const $ = (id) => document.getElementById(id);
  const MOON = ['#e6efc8', '#f6e7a8', '#f1c98a', '#f4f0ff'];
  const GLYPH = { l: '石', r: '人', m: '名', x: '修' };
  const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
  // 这句批语成败看自己哪一项
  const BASIS = { fight: '凭境界', talk: '凭名望', money: '凭灵石', people: '凭人心', mind: '凭修为' };
  const PCT = (p) => (p >= 0.95 ? '十拿九稳' : ['一', '一', '二', '三', '四', '五', '六', '七', '八', '九'][Math.min(9, Math.round(p * 10))] + '成');
  // 钱伯去世以后，账房换成他儿子钱禄
  const T = (t) => (run?.flags?.c_qian_dead ? String(t).replaceAll('钱伯', '钱禄') : t);

  let meta = newMeta();
  let run = null;
  let armed = null;
  let busy = false;

  const cn = (n) => {
    const d = '零一二三四五六七八九';
    if (n < 10) return d[n];
    if (n < 20) return '十' + (n % 10 ? d[n % 10] : '');
    if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '');
    if (n < 1000) {
      const h = Math.floor(n / 100), rest = n % 100;
      return d[h] + '百' + (rest === 0 ? '' : rest < 10 ? '零' + d[rest] : rest < 20 ? '一' + cn(rest) : cn(rest));
    }
    return String(n);
  };
  const genName = (g) => `第${cn(g)}代掌门`;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fxHtml = (fx) => Object.entries(fx).filter(([, v]) => v).map(([k, v]) =>
    `<span class="${v > 0 ? 'p' : 'n'}">${GLYPH[k]}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join(' ');

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ meta, run })); } catch (e) { /* 存不了就算了 */ }
  }
  function load(data) {
    let d = data && data.meta ? data : null;
    if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; } }
    if (d && d.meta) { meta = { ...newMeta(), ...d.meta }; run = d.run || null; }
  }
  function show(id) {
    for (const s of ['title', 'play', 'end']) $(s).hidden = s !== id;
  }

  function historyHtml() {
    return meta.history.slice().reverse().map((h) =>
      `<li class="${h.end === 'up' ? 'win' : ''}"><span>${genName(h.gen)}${h.name ? ' ' + esc(h.name) : ''} · ${REALMS[h.realm].name} · ${ENDINGS[h.end]?.title || ''}</span><span>${h.years} 年</span></li>`).join('');
  }

  // ---------- 标题 ----------
  function title() {
    $('t-gen').textContent = run ? `${genName(run.gen)}在位中` : meta.pending ? '掌门新丧，待立遗命' : genName(meta.gens + 1);
    $('start').textContent = run ? '继续' : meta.pending ? '立遗命' : '接掌门令';
    $('t-history').innerHTML = historyHtml();
    show('title');
  }
  $('start').addEventListener('click', () => {
    if (run) return play();
    if (meta.pending) return showEnd();
    run = newReign(FIRST_HEIR, meta);
    play();
  });

  // ---------- 主界面 ----------
  $('meters').innerHTML = METERS.map((m) =>
    `<div class="meter" data-k="${m.key}"><span class="mark"></span><span class="seal"><i></i><b>${m.glyph}</b></span><small>${m.name}</small></div>`).join('');
  const meterEl = Object.fromEntries(METERS.map((m) => [m.key, document.querySelector(`.meter[data-k="${m.key}"]`)]));

  function drawTop(before) {
    for (const { key } of METERS) {
      const el = meterEl[key];
      const v = run.v[key];
      el.querySelector('i').style.setProperty('--f', v + '%');
      el.classList.toggle('edge', v <= 15 || v >= 85);
      el.classList.remove('up', 'down');
      if (before && before[key] !== v) {
        el.classList.add(v > before[key] ? 'up' : 'down');
        setTimeout(() => el.classList.remove('up', 'down'), 800);
      }
    }
    const R = realm(run);
    $('realm').textContent = R.name;
    $('xbar').style.width = run.x + '%';
    $('age').textContent = `${cn(run.age)}岁 · 寿${cn(R.life)}`;
    $('age').classList.toggle('late', R.life - run.age <= 6);
    $('moon').style.fill = MOON[run.realm];
    $('reign').innerHTML = `${genName(run.gen)}${run.heir.name ? ' ' + esc(run.heir.name) : ''} · 在位第 <b>${year(run)}</b> 年`;
    $('senseN').textContent = run.sense;
  }

  function drawOpts() {
    for (const [id, side] of [['optL', 'left'], ['optR', 'right']]) {
      const opt = run.card[side];
      const basis = opt.fail && BASIS[opt.kind] ? `<span class="basis">${BASIS[opt.kind]}</span>` : '';
      $(id).querySelector('.lab').innerHTML = esc(T(opt.label)) + (isRisky(opt) ? '<span class="risk">险</span>' : '') + basis;
      let fx = '';
      if (run.revealed) {
        const o = outcomes(run, side);
        fx = o.bad ? `${PCT(o.odds)}：${fxHtml(o.ok) || '无'}<br>败：${fxHtml(o.bad) || '无'}` : fxHtml(o.ok) || '<span>无变化</span>';
      }
      $(id).querySelector('.fx').innerHTML = fx;
    }
    $('sense').disabled = run.sense <= 0 || run.revealed;
    $('senseN').textContent = run.sense;
  }

  function drawCard() {
    const c = run.card;
    $('who').textContent = T(c.who);
    $('text').textContent = T(c.text);
    $('who').removeAttribute('data-verdict');
    $('moved').innerHTML = '';
    $('goon').hidden = true;
    $('opts').hidden = false;
    $('tools').hidden = false;
    const card = $('card');
    card.className = 'card enter' + (c.trial !== undefined ? ' trial' : '');
    $('stamp').className = 'stamp';
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
    drawOpts();
    disarm();
  }

  function marks(side) {
    const fx = side && run.revealed ? effects(run, side) : {};
    for (const { key } of METERS) {
      const m = meterEl[key].querySelector('.mark');
      const v = fx[key] || 0;
      m.className = 'mark' + (v > 0 ? ' p' : v < 0 ? ' n' : '');
      m.textContent = v ? (v > 0 ? '▲' : '▼').repeat(Math.abs(v) >= 15 ? 2 : 1) : '';
    }
  }

  function arm(side) {
    if (busy) return;
    armed = side;
    $('pi').textContent = T(run.card[side].label);
    $('optL').classList.toggle('on', side === 'left');
    $('optR').classList.toggle('on', side === 'right');
    $('seal').disabled = false;
    $('hint').textContent = '再点一次，或按落印';
    marks(side);
  }
  function disarm() {
    armed = null;
    $('pi').textContent = '';
    $('optL').classList.remove('on');
    $('optR').classList.remove('on');
    $('seal').disabled = true;
    $('hint').textContent = run.card?.trial !== undefined ? '渡劫：三关过两关' : '选一句批语';
    marks(null);
  }

  function showNews(n) {
    if (!n) return;
    const text = n.type === 'rise' ? `突破！${n.realm}已成 · 寿至${cn(n.life)}`
      : n.type === 'hurt' ? '渡劫未成，重伤折寿八年'
      : n.last ? '元婴圆满——飞升之劫将至' : '修为圆满——天劫将至';
    const el = $('news');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(showNews.t);
    showNews.t = setTimeout(() => el.classList.remove('on'), 2600);
  }

  function commit() {
    if (busy || !armed) return;
    const side = armed;
    busy = true;
    $('stamp').className = 'stamp on';
    $('seal').disabled = true;
    setTimeout(() => {
      const before = { ...run.v };
      const end = choose(run, side);
      marks(null);
      drawTop(before);
      showNews(run.news);
      save();
      const last = run.last;
      if (!last.after) { busy = false; return end ? finish() : nextCard(); }
      // 帖子翻过来：写着这件事后来怎么样了
      const card = $('card');
      card.classList.add('gone');
      setTimeout(() => {
        $('text').textContent = T(last.after);
        $('who').dataset.verdict = last.failed ? '败' : last.risky || (last.trial && last.rolled) ? '成' : '';
        $('moved').innerHTML = fxHtml(last.moved);
        $('stamp').className = 'stamp';
        card.className = 'card result enter' + (last.failed ? ' failed' : '') + (last.trial ? ' trial' : '');
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
        $('opts').hidden = true;
        $('tools').hidden = true;
        $('goon').hidden = false;
        $('goon').textContent = end ? '……' : '下一张帖子';
        $('goon').focus({ preventScroll: true });
        busy = false;
      }, 320);
    }, 420);
  }

  function nextCard() {
    if (run.over) return finish();
    deal(run, DECK, Math.random, meta);
    save();
    $('card').classList.add('gone');
    setTimeout(drawCard, 260);
  }
  $('goon').addEventListener('click', () => { if (!busy) nextCard(); });

  function play() {
    if (run.over) return finish();
    if (!run.card) deal(run, DECK, Math.random, meta);
    show('play');
    drawTop();
    drawCard();
    save();
  }

  // ---------- 结局与遗命 ----------
  function finish() {
    const cands = candidates(run, meta, HEIRS, OUTER);
    close(run, meta, cands);
    run = null;
    save();
    showEnd();
  }

  function showEnd() {
    const last = meta.history[meta.history.length - 1];
    const e = ENDINGS[last.end] || { title: '终', text: '' };
    $('e-who').textContent = genName(last.gen) + (last.name ? ' ' + last.name : '');
    $('e-title').textContent = e.title;
    $('e-title').classList.toggle('win', last.end === 'up');
    $('e-text').textContent = e.text;
    $('e-years').textContent = `在位 ${last.years} 年 · ${REALMS[last.realm].name} · 享年${cn(last.age)}`;
    $('heirs').innerHTML = meta.pending.cands.map((c, i) => {
      const tags = [
        `<span>${cn(c.age)}岁</span>`,
        `<span>${REALMS[c.realm].name}</span>`,
        ...Object.entries(c.fx).filter(([, v]) => Math.abs(v) >= 5).map(([k, v]) =>
          `<span class="${v > 0 ? 'p' : 'n'}">${METERS.find((m) => m.key === k).name}${v > 0 ? '高' : '低'}</span>`),
      ];
      const tie = c.aff >= 3 ? '前任最器重的人' : c.aff >= 1 ? '与前任亲近' : c.aff <= -1 ? '与前任有隙' : '';
      if (tie) tags.push(`<span>${tie}</span>`);
      return `<button class="heir" data-i="${i}"><span class="nm">${esc(c.name)}</span><span class="tt">${esc(c.title)}</span><span class="ds">${esc(c.desc)}</span><span class="tg">${tags.join('')}</span></button>`;
    }).join('');
    $('e-history').innerHTML = historyHtml();
    show('end');
    $('end').scrollTop = 0;
  }

  $('heirs').addEventListener('click', (e) => {
    const b = e.target.closest('.heir');
    if (!b || !meta.pending) return;
    const c = meta.pending.cands[Number(b.dataset.i)];
    meta.pending = null;
    run = newReign(c, meta);
    play();
  });

  // ---------- 操作 ----------
  for (const [id, side] of [['optL', 'left'], ['optR', 'right']]) {
    $(id).addEventListener('click', () => (armed === side ? commit() : arm(side)));
  }
  $('seal').addEventListener('click', commit);
  $('sense').addEventListener('click', () => {
    if (busy || !useSense(run)) return;
    drawOpts();
    marks(armed);
    save();
  });
  document.addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    if (!$('goon').hidden) {
      if (['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (!busy) nextCard(); }
      return;
    }
    if (!run?.card) return;
    const side = e.key === 'ArrowLeft' || e.key === '1' ? 'left' : e.key === 'ArrowRight' || e.key === '2' ? 'right' : null;
    if (side) { e.preventDefault(); armed === side ? commit() : arm(side); }
    else if ((e.key === 'Enter' || e.key === ' ') && armed && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') disarm();
  });

  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ meta, run })));
  const start = (data) => { load(data); title(); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
