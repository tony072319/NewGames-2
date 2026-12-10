import {
  METERS, REALMS, FIRST_HEIR, ACTS, PASSIVE, HEART_OK, PILL_COST, DAO, DAO_NAME,
  newMeta, newReign, choose, startYear, advance, nextYear, pickPair, prepState, trialChance,
  goalOptions, setGoals, roster, useSense, outcomes, isRisky, candidates, close, year, realm, withAfter,
  fameWord, heartWord, tieWord, seasonName, topDao, echoOf, RELICS, relicChoices, leaveRelic,
} from './engine.js';
import { CARDS, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';

{
  const KEY = 'zhangmen.v6';
  const $ = (id) => document.getElementById(id);
  const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
  const NAME = Object.fromEntries(METERS.map((m) => [m.key, m.name]));
  NAME.x = '修为';
  // 灵石按十块一份记，显示时乘回去，和帖子里说的“几百灵石”对得上
  const SHOW = (k, v) => (k === 'l' ? v * 10 : k === 'x' ? Math.floor(v) : v);
  const PCT = (p) => (p >= 0.95 ? '十拿九稳' : '大约' + ['一', '一', '二', '三', '四', '五', '六', '七', '八', '九'][Math.min(9, Math.round(p * 10))] + '成把握');
  const GIFT = (g) => (g >= 1.6 ? '极上' : g >= 1.3 ? '上' : '中');
  // 钱伯去世以后，账房换成他儿子钱禄
  const T = (t) => (run?.flags?.c_qian_dead ? String(t ?? '').replaceAll('钱伯', '钱禄') : String(t ?? ''));
  const rng = Math.random;

  let meta = newMeta();
  let run = null;
  let armed = null;
  let busy = false;
  let goalPick = [];

  const cn = (n) => {
    const d = '零一二三四五六七八九';
    n = Math.floor(n);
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
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fxHtml = (fx) => Object.entries(fx || {}).filter(([k, v]) => v && NAME[k] && SHOW(k, v) !== 0).map(([k, v]) =>
    `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${v > 0 ? '+' : '−'}${Math.abs(k === 'x' ? Math.max(1, Math.round(Math.abs(v))) : SHOW(k, v))}</span>`).join(' ');
  const word = (k, v) => (k === 'm' ? fameWord(v) : k === 'd' ? heartWord(v) : '');
  const unit = (k) => (k === 'p' ? ' 人' : '');
  const short = (who) => T(who).split(' · ')[0];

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
      `<li class="${h.end === 'up' ? 'win' : ''}"><span>${genName(h.gen)}${h.name ? ' ' + esc(h.name) : ''}${h.dao ? ' · ' + DAO[h.dao] + '掌门' : ''} · ${REALMS[h.realm].name} · ${ENDINGS[h.end]?.title || ''}</span><span>${h.years} 年</span></li>`).join('');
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

  // ---------- 顶上：掌门自己和门派家底 ----------
  function drawTop(before) {
    const R = realm(run);
    $('reign').textContent = `${genName(run.gen)}${run.heir.name ? ' ' + run.heir.name : ''} · 在位第${cn(year(run))}年`;
    const now = run.phase === 'winter' || run.quiet ? 3 : Math.min(run.season, 2);
    $('when').innerHTML = ['春', '夏', '秋', '冬'].map((n, i) => `<span class="sz${i === now ? ' on' : i < now ? ' past' : ''}">${n}</span>`).join('');
    $('realm').textContent = `${R.name} · 修为 ${Math.floor(run.x)}/100`;
    $('age').textContent = `${cn(run.age)}岁 · 寿${cn(R.life)}`;
    $('age').classList.toggle('late', R.life - run.age <= 6);
    $('xbar').style.width = Math.min(100, run.x) + '%';
    const left = R.life - run.age;
    $('fore').textContent = run.x >= 100 ? `修为圆满。寿元还剩${cn(left)}年` : left <= 10 ? `寿元只剩${cn(left)}年了` : '';
    $('fore').classList.toggle('late', left <= 10);
    $('vals').innerHTML = METERS.map(({ key: k, name }) => {
      const v = run.v[k];
      const d = before ? SHOW(k, v) - SHOW(k, before[k]) : 0;
      const low = (k === 'p' && v <= 10) || (k === 'd' && v <= 25) || (k === 'l' && v <= 5);
      return `<span class="val${low ? ' low' : ''}">${name}<br><b>${SHOW(k, v)}${unit(k)}</b>${word(k, v) ? ` <small>${word(k, v)}</small>` : ''}${d ? ` <i class="${d > 0 ? 'p' : 'n'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</span>`;
    }).join('');
    $('more').innerHTML = `<span>破境丹 ${cn(run.pills)}颗</span>${topDao(run) ? `<span>为人${DAO_NAME[topDao(run)]}</span>` : ''}${(run.relics || []).length ? `<span title="传家之物">传家：${run.relics.map((r) => RELICS[r].name).join('、')}</span>` : ''}<button class="link" data-act="roster">弟子名册 ›</button>`;
  }

  // ---------- 各个画面 ----------
  function setView(html, foot = '') {
    $('view').innerHTML = html;
    $('foot').innerHTML = foot;
    $('view').scrollTop = 0;
  }
  const enter = () => {
    const card = $('card');
    if (card) requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
  };

  function render(before) {
    if (run.over && !run.last && run.phase !== 'winter') return finish();
    show('play');
    drawTop(before);
    if (run.phase === 'goals') return viewGoals();
    if (run.quiet) return viewQuiet();
    if (run.phase === 'winter') return viewWinter();
    if (run.pair) return viewPair();
    if (run.card) return viewCard();
    if (run.last) return viewResult();
    startYear(run, DECK, meta, HEIRS, rng);
    save();
    return render();
  }

  // 上任：定这一代的目标
  function viewGoals() {
    const opts = goalOptions(run, meta, HEIRS);
    const need = Math.min(2, opts.length);
    goalPick = goalPick.filter((i) => i < opts.length);
    const prev = meta.history[meta.history.length - 1];
    const head = prev
      ? `<p class="sub2">前任${ENDINGS[prev.end]?.title || ''} · 在位${cn(prev.years)}年 · ${REALMS[prev.realm].name}</p>
         <div class="box"><span class="tag">师父留下的</span><div class="trio"><span>灵石 <b>${run.v.l * 10}</b></span><span>弟子 <b>${run.v.p} 人</b></span><span>名声 <b>${run.v.m}</b></span></div></div>`
      : `<p class="sub2">老掌门把青崖派交到你手里：一座旧山门，几十个弟子，一间不太满的库房。</p>`;
    setView(`${head}
      <h2 class="h">这一代，你想做成哪两件事</h2>
      <div class="choices">${opts.map((g, i) => `<button class="choice${goalPick.includes(i) ? ' on' : ''}" data-act="goal" data-i="${i}"><span class="nm">${esc(g.name)}${goalPick.includes(i) ? '<em>已选</em>' : ''}</span><span class="ds">${esc(g.desc)}</span></button>`).join('')}</div>
      <p class="note">做成了，道心和名声都长一截，也记进你的生平。没做成，不罚。</p>`,
    `<button class="go wide" data-act="goals" ${goalPick.length === need ? '' : 'disabled'}>定下了</button>`);
  }

  // 太平年：一晃几年
  function viewQuiet() {
    const q = run.quiet;
    const acts = [...new Set(q.acts)].map((a) => ACTS[a]).join('、');
    const row = (k) => {
      const s0 = SHOW(k, q.before[k]), s1 = SHOW(k, q.after[k]);
      return s0 === s1 ? '' : `<span>${NAME[k]} ${s0} → <b class="${s1 > s0 ? 'p' : 'n'}">${s1}</b></span>`;
    };
    setView(`<article class="card quiet enter" id="card">
        <p class="who">一晃${cn(q.years)}年</p>
        <p class="text">山上太平。这${cn(q.years)}年你照旧${esc(acts)}，帖子都是些寻常事，执事随手就批了。${cn(q.before.age)}岁到${cn(q.after.age)}岁，像是一眨眼。</p>
        <p class="trio small">${['x', 'l', 'p', 'm', 'd'].map(row).join('')}</p>
        ${q.notes.length ? `<div class="notes">${q.notes.slice(-4).map((n) => `<p>${esc(T(n))}</p>`).join('')}</div>` : ''}
      </article>`,
    `<button class="go wide" data-act="unquiet">这一年，又有人来了</button>`);
    enter();
  }

  // 两张帖子挑一张
  function viewPair() {
    const season = seasonName(run.season);
    setView(`<p class="sub2">${season} · 案头递来两张帖子。你亲自批一张，另一张交给执事</p>
      <div class="pair">${run.pair.map((c, i) => `<button class="mini" data-act="pick" data-i="${i}">
        <span class="who">${esc(T(c.who))}</span>
        <span class="hook">“${esc(T(c.hook || firstLine(c.text)))}”</span>
        ${causeHtml(c)}
      </button>`).join('')}</div>`, '');
  }
  const firstLine = (t) => { const m = T(t).match(/^[^。！？]+[。！？]?/); const x = m ? m[0] : T(t); return x.length > 22 ? x.slice(0, 21) + '…' : x; };

  // 缘起：伏笔帖写几年前批了什么；接着日常事来的写 cause
  function causeHtml(c, cls = 'cause') {
    const e = echoOf(run, c);
    if (e) return `<span class="${cls}">缘起：${cn(Math.max(1, e.years))}年前，${e.mine ? '你' : '师父'}批了“${esc(T(e.label))}”</span>`;
    if (c.world) return `<span class="${cls} big">江湖大事</span>`;
    return c.cause ? `<span class="${cls}">缘起：${esc(T(c.cause))}</span>` : '';
  }
  // 一张帖子
  function prepHtml() {
    const p = prepState(run, meta, HEIRS);
    const li = (ok, t) => `<p><b class="${ok ? 'ok' : 'no'}">${ok ? '成' : '缺'}</b>${t}</p>`;
    return `<div class="prep">
      ${li(p.heart, `道心 ${run.v.d}，心魔那关要${HEART_OK}以上才稳`)}
      ${li(p.pill, p.pill ? `破境丹${cn(run.pills)}颗，天雷那关用得上` : `没有破境丹，天雷那关凶险（一炉${PILL_COST * 10}灵石）`)}
      ${li(p.guard, p.guard ? `${esc(p.guardName)}护法，外魔那关有人挡` : '没有亲近的弟子护法，外魔那关没人挡')}
      <p class="dim">掌门心里有数：${PCT(trialChance(run, p))}。寿元还剩${cn(realm(run).life - run.age)}年。</p>
    </div>`;
  }
  function senseHtml(side) {
    const o = outcomes(run, side);
    if (!o.bad) return fxHtml(o.ok) || '没什么变化';
    return `${PCT(o.odds)}：${fxHtml(o.ok) || '无'}<br>砸了：${fxHtml(o.bad) || '无'}`;
  }
  function viewCard() {
    const c = run.card;
    const trial = c.trial !== undefined;
    const dg = run.delegated;
    const top = trial
      ? `<p class="sub2">渡劫 · 第${cn(c.trial + 1)}道劫（已过${cn(run.trial.safe)}道，过两道就成）</p>`
      : `<p class="sub2">${seasonName(run.season)}${c.world ? ' · 江湖大事' : ''}${dg ? ` · ${esc(dg.short)}那张交给了执事` : ''}</p>`;
    const opt = (side, id) => {
      const o = c[side];
      return `<button id="${id}" class="opt" data-act="opt" data-side="${side}"><span class="lab">${esc(T(o.label))}${isRisky(o) ? '<span class="risk">险</span>' : ''}</span>${run.revealed ? `<span class="fx">${senseHtml(side)}</span>` : ''}</button>`;
    };
    setView(`${top}
      <article class="card enter${trial ? ' trial' : ''}" id="card">
        <p class="who" id="who">${esc(T(c.who))}</p>
        ${causeHtml(c)}
        <p class="text">${esc(T(c.text))}</p>
        ${c.act === 'trial' ? prepHtml() : ''}
        ${run.revealed && c.heart ? `<p class="heart">神识一扫：${esc(T(c.heart))}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts">${opt('left', 'optL')}${opt('right', 'optR')}</nav>
     <div class="tools"><button id="sense" class="tool" data-act="sense" ${run.sense <= 0 || run.revealed ? 'disabled' : ''}>神识 <b>${run.sense}</b></button><span class="hint" id="hint">${trial ? '三道劫过两道就成' : '选一句批语'}</span><button id="seal" class="tool seal-btn" data-act="seal" disabled>落印</button></div>`);
    armed = null;
    enter();
  }

  function arm(side) {
    if (busy) return;
    armed = side;
    $('pi').textContent = T(run.card[side].label);
    $('optL').classList.toggle('on', side === 'left');
    $('optR').classList.toggle('on', side === 'right');
    $('seal').disabled = false;
    $('hint').textContent = '再点一次落印';
  }

  function commit() {
    if (busy || !armed) return;
    const side = armed;
    busy = true;
    $('stamp').className = 'stamp on';
    $('seal').disabled = true;
    setTimeout(() => {
      const before = { ...run.v };
      choose(run, side, rng, meta, HEIRS);
      run.delegated = null;
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; drawTop(before); viewResult(); }, 320);
    }, 420);
  }

  // 帖子翻过来：后来怎么样了
  function backHtml(last, extra = '') {
    const verdict = last.failed ? '败' : last.risky || (last.trial && last.rolled) ? '成' : '';
    const t = last.taught;
    return `<article class="card result enter${last.failed ? ' failed' : ''}${last.trial ? ' trial' : ''}" id="card">
        <p class="who" data-verdict="${verdict}">${esc(T(last.who))}</p>
        <p class="pi">${esc(T(last.label))}</p>
        <p class="text">${esc(T(last.after || '这件事就这么定了。'))}</p>
        <p class="moved">${fxHtml(last.moved)}${t ? ` <span class="p">${esc(t.name)}修为 ${Math.floor(t.x0)} → ${Math.floor(t.x1)}</span>` : ''}</p>
        ${extra}
      </article>`;
  }
  function viewResult() {
    const last = run.last;
    const btn = run.over ? '……' : run.trial ? (run.trial.step ? '下一道劫' : '去渡劫') : run.season + 1 < run.beats.length ? `${seasonName(run.season + 1)}天` : '过冬';
    setView(`<p class="sub2">${last.trial ? '渡劫' : seasonName(run.season)}</p>${backHtml(last)}`,
      `<button class="go wide" id="goon" data-act="goon">${btn}</button>`);
    enter();
    $('goon').focus({ preventScroll: true });
  }

  // 冬天：最后一张背面写这一年
  function viewWinter() {
    const L = run.log;
    const b = L.before, a = L.after;
    const rows = ['x', 'l', 'p', 'm', 'd'].map((k) => {
      const s0 = SHOW(k, b[k]), s1 = SHOW(k, a[k]);
      return s0 === s1 ? '' : `<span>${NAME[k]} ${s0} → <b class="${s1 > s0 ? 'p' : 'n'}">${s1}${unit(k)}</b></span>`;
    }).join('');
    const lines = [];
    if (run.act && ACTS[run.act]) lines.push(`这一年你${run.act === 'teach' && run.npc ? `带${HEIRS[run.npc]?.name || '弟子'}修行` : ACTS[run.act] === '渡劫' ? '渡了劫' : '主要在' + ACTS[run.act]}。`);
    for (const [tag, t] of L.lines) if (tag !== '渡劫') lines.push(t);
    lines.push(`${L.why?.l || ''}${L.why?.p ? '，' + L.why.p : ''}。`);
    for (const n of L.notes) lines.push(n);
    const over = run.over;
    const yearBox = `<div class="year-back"><p class="yb-h">在位第${cn(year(run) - 1)}年 · 冬</p>
      ${lines.map((t) => `<p>${esc(T(t))}</p>`).join('')}
      <p class="trio small">${rows}</p></div>`;
    setView(`<p class="sub2">冬 · ${cn(b.age)}岁 → ${cn(a.age)}岁</p>${run.last ? backHtml(run.last, yearBox) : `<article class="card result enter" id="card">${yearBox}</article>`}`,
      `<button class="go wide" data-act="nextyear">${over ? '……' : '过年'}</button>`);
    enter();
  }

  // 名册
  function openRoster() {
    const ros = roster(run, meta, HEIRS);
    $('r-count').textContent = `内门 ${ros.length} 人 · 外门 ${Math.max(0, run.v.p - ros.length)} 人`;
    $('r-list').innerHTML = ros.length ? ros.map((d) => {
      const tieCls = d.tie >= 2 ? 'p' : d.tie < 0 ? 'n' : '';
      const nl = run.neglect[d.id] || 0;
      return `<div class="dis">
        <div class="headline"><span class="nm">${esc(d.name)} <small>${esc(d.title)}</small></span><span class="dim">${cn(d.age)}岁</span></div>
        <div class="xrow"><span>${REALMS[d.realm].name} ${Math.floor(d.x)}</span><span class="bar"><i style="width:${Math.min(100, d.x)}%"></i></span><span class="dim">资质 ${GIFT(d.gift)}</span></div>
        <div>和你：<b class="${tieCls}">${tieWord(d.tie)}</b>${nl >= 3 ? ` <small class="dim">· ${cn(nl)}年没带了</small>` : ''}</div>
        <p class="ds">${esc(d.desc)}</p>
      </div>`;
    }).join('') : '<p class="note">门里眼下没有能接班的弟子。外门弟子里会有人站出来。</p>';
    $('roster').hidden = false;
    $('r-close').focus({ preventScroll: true });
  }
  $('r-close').addEventListener('click', () => { $('roster').hidden = true; });
  $('roster').addEventListener('click', (e) => { if (e.target.id === 'roster') $('roster').hidden = true; });

  // ---------- 点哪里 ----------
  function act(b) {
    const a = b.dataset.act;
    if (a === 'roster') return openRoster();
    if (busy) return;
    if (a === 'goal') {
      const i = Number(b.dataset.i);
      if (goalPick.includes(i)) goalPick = goalPick.filter((x) => x !== i);
      else if (goalPick.length < 2) goalPick.push(i);
      return viewGoals();
    }
    if (a === 'goals') {
      const opts = goalOptions(run, meta, HEIRS);
      setGoals(run, goalPick.map((i) => opts[i]));
      goalPick = [];
      startYear(run, DECK, meta, HEIRS, rng);
      save();
      return render();
    }
    if (a === 'unquiet') { run.quiet = null; save(); return render(); }
    if (a === 'pick') {
      const before = { ...run.v };
      pickPair(run, Number(b.dataset.i), meta, HEIRS, rng);
      save();
      return render(before);
    }
    if (a === 'opt') { const s = b.dataset.side; return armed === s ? commit() : arm(s); }
    if (a === 'seal') return commit();
    if (a === 'sense') { if (useSense(run)) { save(); const s = armed; viewCard(); $('card').classList.remove('enter'); if (s) arm(s); } return; }
    if (a === 'goon') {
      if (run.over) return finish();
      const before = { ...run.v };
      advance(run, DECK, meta, HEIRS, rng);
      save();
      return render(before);
    }
    if (a === 'nextyear') {
      if (run.over) return finish();
      const before = { ...run.v };
      nextYear(run, DECK, meta, HEIRS, rng);
      save();
      return render(before);
    }
  }
  $('play').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) act(b);
  });

  function play() {
    if (run.over && run.phase !== 'winter' && !run.last) return finish();
    render();
    save();
  }

  // ---------- 结局、生平与遗命 ----------
  function finish() {
    const cands = candidates(run, meta, HEIRS, OUTER);
    close(run, meta, cands);
    run = null;
    save();
    showEnd();
  }

  function lifeHtml(h) {
    const lines = (h.life || []).map((e) => {
      const head = `${cn(e.age)}岁，`;
      if (e.rise || e.goal || !e.label) return head + `${e.brief}。`;
      return head + `${e.brief ? e.brief + '，' : e.who ? e.who + '的事，' : ''}你批了“${e.label}”${e.failed ? '，没办成' : ''}。`;
    });
    return lines.map((t) => `<p>${esc(t)}</p>`).join('');
  }

  function showEnd() {
    const last = meta.history[meta.history.length - 1];
    const e = ENDINGS[last.end] || { title: '终', text: '' };
    $('e-who').textContent = genName(last.gen) + (last.name ? ' ' + last.name : '') + (last.dao ? ` · 人称“${DAO[last.dao]}掌门”` : '');
    $('e-title').textContent = e.title;
    $('e-title').classList.toggle('win', last.end === 'up');
    $('e-text').textContent = e.text;
    $('e-years').textContent = `在位 ${last.years} 年 · ${REALMS[last.realm].name} · 享年${cn(last.age)}`;
    $('e-goals').innerHTML = last.life?.length ? `<span class="tag">生平</span>${lifeHtml(last)}` : '';
    const rc = meta.fallen ? [] : relicChoices(meta);
    $('e-relic').innerHTML = rc.length && !last.left ? `<h3>留给下一代</h3><p class="note">你这一辈子，能留下一样东西，一代代传下去。</p><div class="relics">${rc.map((r) => `<button class="relic" data-relic="${r}"><span class="nm">${RELICS[r].name}</span><span class="ds">${RELICS[r].desc}</span></button>`).join('')}</div>`
      : last.left ? `<p class="note">你留下了${RELICS[last.left].name}。</p>` : '';
    $('e-will').textContent = meta.fallen ? '青崖派 · 散了' : '遗命 · 传位于';
    if (meta.fallen) {
      $('heirs').innerHTML = `<button class="heir" data-new="1"><span class="nm">重立山门</span><span class="ds">另起一座青崖派，从头再来。前面这些掌门，只留在这张名录里。</span></button>`;
    } else {
      const WORD = { l: ['多', '少'], p: ['多', '少'], m: ['高', '低'], d: ['稳', '浮'] };
      $('heirs').innerHTML = meta.pending.cands.map((c, i) => {
        const tags = [
          `<span>${cn(c.age)}岁</span>`,
          `<span>${REALMS[c.realm].name} ${Math.floor(c.x || 0)}</span>`,
          ...Object.entries(c.fx).filter(([k, v]) => WORD[k] && Math.abs(v) >= 4).map(([k, v]) =>
            `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${WORD[k][v > 0 ? 0 : 1]}</span>`),
        ];
        if (c.title !== '外门弟子') tags.push(`<span>和前任：${tieWord(c.aff)}</span>`);
        return `<button class="heir" data-i="${i}"><span class="nm">${esc(c.name)}</span><span class="tt">${esc(c.title)}</span><span class="ds">${esc(c.desc)}</span><span class="tg">${tags.join('')}</span></button>`;
      }).join('');
    }
    $('e-history').innerHTML = historyHtml();
    show('end');
    $('end').scrollTop = 0;
  }

  $('e-relic').addEventListener('click', (e) => {
    const b = e.target.closest('[data-relic]');
    if (!b) return;
    leaveRelic(meta, b.dataset.relic);
    save();
    const y = $('end').scrollTop;
    showEnd();
    $('end').scrollTop = y;
  });
  $('heirs').addEventListener('click', (e) => {
    const b = e.target.closest('.heir');
    if (!b || !meta.pending) return;
    if (b.dataset.new) { meta = newMeta(); run = newReign(FIRST_HEIR, meta); return play(); }
    const c = meta.pending.cands[Number(b.dataset.i)];
    meta.pending = null;
    run = newReign(c, meta);
    play();
  });

  // ---------- 键盘 ----------
  document.addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    if (!$('roster').hidden) { if (e.key === 'Escape') $('roster').hidden = true; return; }
    if (run?.card && !busy) {
      const side = e.key === 'ArrowLeft' || e.key === '1' ? 'left' : e.key === 'ArrowRight' || e.key === '2' ? 'right' : null;
      if (side) { e.preventDefault(); return armed === side ? commit() : arm(side); }
      if ((e.key === 'Enter' || e.key === ' ') && armed && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); commit(); }
    }
  });

  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ meta, run })));
  const start = (data) => { load(data); title(); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
