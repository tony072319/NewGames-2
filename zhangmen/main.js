import {
  METERS, REALMS, FIRST_HEIR, ACTIONS, PER_YEAR, PILL_COST, PILL_ODDS, PASSIVE, TEACH_X, HEART_OK,
  newMeta, newReign, deal, choose, plan, endYear, nextYear, prepState, trialChance, startTrial,
  goalOptions, setGoals, roster, useSense, outcomes, isRisky, candidates, close, year, realm, withAfter,
  closeGain, fameWord, heartWord, tieWord,
} from './engine.js';
import { CARDS, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';

{
  const KEY = 'zhangmen.v4';
  const $ = (id) => document.getElementById(id);
  const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
  const NAME = Object.fromEntries(METERS.map((m) => [m.key, m.name]));
  NAME.x = '修为';
  // 灵石按十块一份记，显示时乘回去，和帖子里说的“几百灵石”对得上
  const SHOW = (k, v) => (k === 'l' ? v * 10 : k === 'x' ? Math.floor(v) : v);
  const PCT = (p) => (p >= 0.95 ? '十拿九稳' : '大约' + ['一', '一', '二', '三', '四', '五', '六', '七', '八', '九'][Math.min(9, Math.round(p * 10))] + '成把握');
  const GIFT = (g) => (g >= 1.6 ? '极上' : g >= 1.3 ? '上' : '中');
  // 钱伯去世以后，账房换成他儿子钱禄
  const T = (t) => (run?.flags?.c_qian_dead ? String(t).replaceAll('钱伯', '钱禄') : String(t));

  let meta = newMeta();
  let run = null;
  let armed = null;
  let busy = false;
  let picked = []; // 年初选的事
  let target = null; // 讲道带谁
  let goalPick = [];
  let prepping = false; // 正在看渡劫准备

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
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fxHtml = (fx) => Object.entries(fx || {}).filter(([k, v]) => v && NAME[k]).map(([k, v]) =>
    `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${v > 0 ? '+' : '−'}${Math.abs(k === 'x' ? Math.round(v) : SHOW(k, v))}</span>`).join(' ');
  const word = (k, v) => (k === 'm' ? fameWord(v) : k === 'd' ? heartWord(v) : '');
  const unit = (k) => (k === 'p' ? ' 人' : '');
  const yearGain = () => closeGain(run) + PASSIVE * realm(run).rate;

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
      `<li class="${h.end === 'up' ? 'win' : ''}"><span>${genName(h.gen)}${h.name ? ' ' + esc(h.name) : ''} · ${REALMS[h.realm].name} · ${ENDINGS[h.end]?.title || ''}${h.goals?.length ? ' · 成' + cn(h.goals.length) + '事' : ''}</span><span>${h.years} 年</span></li>`).join('');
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
    $('reign').innerHTML = `${genName(run.gen)}${run.heir.name ? ' ' + esc(run.heir.name) : ''}`;
    $('when').textContent = `在位第${cn(year(run))}年`;
    $('realm').textContent = `${R.name} · 修为 ${Math.floor(run.x)}/100`;
    $('age').textContent = `${cn(run.age)}岁 · 寿${cn(R.life)}`;
    $('age').classList.toggle('late', R.life - run.age <= 6);
    $('xbar').style.width = Math.min(100, run.x) + '%';
    const left = R.life - run.age;
    const need = Math.ceil((100 - run.x) / yearGain());
    $('fore').textContent = run.x >= 100
      ? (run.realm === REALMS.length - 1 ? '元婴圆满，可以渡飞升之劫' : `修为圆满，可以渡劫了。寿元还剩${cn(left)}年`)
      : `照每年闭关，约${cn(need)}年圆满${need > left ? '——寿元不够了' : ''}`;
    $('fore').classList.toggle('late', run.x < 100 && need > left);
    $('vals').innerHTML = METERS.map(({ key: k, name }) => {
      const v = run.v[k];
      const ch = before && before[k] !== v ? (v > before[k] ? ' up' : ' down') : '';
      const low = (k === 'p' && v <= 10) || (k === 'd' && v <= 25) || (k === 'l' && v <= 5);
      return `<span class="val${ch}${low ? ' low' : ''}">${name} <b>${SHOW(k, v)}${unit(k)}</b>${word(k, v) ? ` <small>${word(k, v)}</small>` : ''}</span>`;
    }).join('') + `<span class="val">破境丹 <b>${run.pills}</b></span><button class="val link" data-act="roster">名册 ›</button>`;
  }

  // ---------- 各个画面 ----------
  const V = () => $('view');
  const F = () => $('foot');
  function setView(html, foot = '') {
    V().innerHTML = html;
    F().innerHTML = foot;
    V().scrollTop = 0;
  }

  function render(before) {
    if (run.over && run.phase !== 'end' && !run.card) return finish();
    show('play');
    drawTop(before);
    if (run.phase === 'goals') return viewGoals();
    if (run.phase === 'plan') return prepping ? viewPrep() : viewPlan();
    if ((run.phase === 'event' || run.phase === 'trial') && run.card) return viewCard();
    if (run.phase === 'end' && run.log?.after) return viewYear();
    if (run.last) return viewResult();
    run.phase = 'plan';
    return viewPlan();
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
      <p class="note">做成了，道心和名声都长一截，也记进历代掌门名录。没做成，不罚。</p>`,
    `<button class="go wide" data-act="goals" ${goalPick.length === need ? '' : 'disabled'}>定下了</button>`);
  }

  // 年初：安排三件事
  function actDesc(k, ros) {
    if (k === 'close') return `修为 +${Math.round(closeGain(run) * 10) / 10}。后山石室，一坐就是几个月`;
    if (k === 'teach') {
      if (!ros.length) return '门里眼下没有可带的弟子';
      const d = ros.find((r) => r.id === target) || ros[0];
      const gain = Math.round(TEACH_X * d.gift * (d.realm ? 0.6 : 1));
      return `带${d.name}修行：${d.name}修为 +${gain}，和你更亲近。门里的人也有人管`;
    }
    if (k === 'down') return '化缘、历练：多半带回一袋灵石，有时攒下名声';
    if (k === 'manage') return '管账、修屋、立规矩：灵石 +30，门里少出岔子';
    if (k === 'pill') return run.v.l < PILL_COST ? `要${PILL_COST * 10}灵石，库里不够` : `花${PILL_COST * 10}灵石炼一炉破境丹，${PILL_ODDS >= 0.75 ? '多半' : '未必'}能成。渡劫用得上`;
    return '';
  }
  function viewPlan() {
    const ros = roster(run, meta, HEIRS);
    if (!ros.some((r) => r.id === target)) target = ros.slice().sort((a, b) => b.tie - a.tie || b.x - a.x)[0]?.id || null;
    const can = (k) => !(k === 'teach' && !ros.length) && !(k === 'pill' && run.v.l < PILL_COST);
    picked = picked.filter(can);
    const prep = prepState(run, meta, HEIRS);
    const warn = [];
    if (picked.length === PER_YEAR && !picked.includes('manage')) warn.push('没人理事，门里可能出岔子');
    if (picked.length === PER_YEAR && !picked.includes('manage') && !picked.includes('teach')) warn.push('没人管教弟子，怕是有人要下山');
    if (run.v.l <= 5) warn.push('库里快没灵石了，弟子要饿肚子');
    const banner = prep.full ? `<button class="banner" data-act="prep">修为圆满 · 去看看渡劫准备得怎样 ›</button>` : '';
    setView(`${banner}
      <div class="headline"><h2 class="h">今年做哪三件事</h2><span class="gold">已选 ${picked.length} / ${PER_YEAR}</span></div>
      <div class="slots">${[0, 1, 2].map((i) => picked[i] ? `<button class="slot on" data-act="unpick" data-k="${picked[i]}">${ACTIONS[picked[i]].name}</button>` : '<span class="slot">空</span>').join('')}</div>
      <div class="choices">${Object.keys(ACTIONS).map((k) => `<button class="choice${picked.includes(k) ? ' on' : ''}" data-act="pick" data-k="${k}" ${can(k) ? '' : 'disabled'}><span class="nm">${ACTIONS[k].name}</span><span class="ds">${esc(actDesc(k, ros))}</span></button>
        ${k === 'teach' && picked.includes('teach') && ros.length > 1 ? `<div class="who-pick">${ros.map((d) => `<button class="chip${d.id === target ? ' on' : ''}" data-act="target" data-id="${d.id}">${esc(d.name)}<small>${tieWord(d.tie)}</small></button>`).join('')}</div>` : ''}`).join('')}</div>
      ${warn.length ? `<p class="warn">${warn.join('；')}</p>` : ''}`,
    `<button class="go wide" data-act="plan" ${picked.length === PER_YEAR ? '' : 'disabled'}>开始这一年</button>`);
  }

  // 渡劫准备
  function viewPrep() {
    const p = prepState(run, meta, HEIRS);
    const next = REALMS[run.realm + 1]?.name || '飞升';
    const left = realm(run).life - run.age;
    const item = (ok, name, desc) => `<div class="check"><span class="mk${ok ? ' ok' : ''}">${ok ? '成' : '缺'}</span><div><span class="nm">${name}</span><span class="ds">${desc}</span></div></div>`;
    setView(`<h2 class="h">${realm(run).name}圆满 · 将渡${next}劫</h2>
      <p class="note">三道劫：心魔、天雷、外魔。准备得越齐，越好过；三道过两道就成。只过一道，重伤折寿；一道没过，身死道消。寿元还剩${cn(left)}年。</p>
      <div class="checks">
        ${item(true, '修为圆满', '一百 / 一百')}
        ${item(p.heart, '道心安稳', `道心 ${run.v.d}，心魔那一关要${HEART_OK}以上才稳`)}
        ${item(p.pill, '一颗破境丹', p.pill ? `你有${cn(run.pills)}颗，天雷那一关用得上` : `天雷那一关用得上。炼丹一次花${PILL_COST * 10}灵石，库里有${run.v.l * 10}`)}
        ${item(p.guard, '有人护法', p.guard ? `${esc(p.guardName)}答应守在石室外，外魔那一关有人挡` : '要有个和你亲近的弟子守在外头。多给弟子讲道')}
      </div>
      <div class="chance"><span>现在去渡劫</span><b>${PCT(trialChance(run, p))}</b></div>`,
    `<div class="two"><button class="ghost" data-act="unprep">再准备一年</button><button class="go" data-act="trial">去渡劫</button></div>`);
  }

  // 这一年的事：一张帖子
  function senseLine(side) {
    const o = outcomes(run, side);
    if (!o.bad) return fxHtml(o.ok) || '没什么变化';
    return `${PCT(o.odds)}：${fxHtml(o.ok) || '无'}<br>砸了：${fxHtml(o.bad) || '无'}`;
  }
  function viewCard() {
    const c = run.card;
    const trial = c.trial !== undefined;
    const top = trial
      ? `<p class="sub2">渡劫 · 第${cn(c.trial + 1)}道劫（已过${cn(run.trial.safe)}道）</p>`
      : `<p class="sub2">${(run.log?.acts || []).map((a) => `<span class="did">${ACTIONS[a].name}</span>`).join('')}<span>这一年出了件事</span></p>`;
    const opt = (side, id) => {
      const o = c[side];
      return `<button id="${id}" class="opt" data-act="opt" data-side="${side}"><span class="lab">${esc(T(o.label))}${isRisky(o) ? '<span class="risk">险</span>' : ''}</span>${run.revealed ? `<span class="fx">${senseLine(side)}</span>` : ''}</button>`;
    };
    setView(`${top}
      <article class="card enter${trial ? ' trial' : ''}" id="card">
        <p class="who" id="who">${esc(T(c.who))}</p>
        <p class="text">${esc(T(c.text))}</p>
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts">${opt('left', 'optL')}${opt('right', 'optR')}</nav>
     <div class="tools"><button id="sense" class="tool" data-act="sense" ${run.sense <= 0 || run.revealed ? 'disabled' : ''}>神识 <b>${run.sense}</b></button><span class="hint" id="hint">${trial ? '三道劫过两道就成' : '选一句批语'}</span><button id="seal" class="tool seal-btn" data-act="seal" disabled>落印</button></div>`);
    armed = null;
    const card = $('card');
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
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
      choose(run, side);
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; drawTop(before); viewResult(); }, 320);
    }, 420);
  }

  // 落印之后：帖子翻过来，写着这件事后来怎么样了
  function viewResult() {
    const last = run.last;
    const verdict = last.failed ? '败' : last.risky || (last.trial && last.rolled) ? '成' : '';
    const btn = run.over ? '……' : run.phase === 'trial' ? '下一道劫' : '这一年过完';
    setView(`<p class="sub2">${last.trial ? '渡劫' : '这一年的事'}</p>
      <article class="card result enter${last.failed ? ' failed' : ''}${last.trial ? ' trial' : ''}" id="card">
        <p class="who" data-verdict="${verdict}">${esc(T(last.who))}</p>
        <p class="pi">${esc(T(last.label))}</p>
        <p class="text">${esc(T(last.after || '这件事就这么定了。'))}</p>
        <p class="moved">${fxHtml(last.moved)}</p>
      </article>`,
    `<button class="go wide" id="goon" data-act="goon">${btn}</button>`);
    const card = $('card');
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
    $('goon').focus({ preventScroll: true });
  }

  // 年末
  function viewYear() {
    const L = run.log;
    const b = L.before, a = L.after;
    const row = (k, note) => {
      const v0 = k === 'x' ? b.x : k === 'age' ? b.age : b[k];
      const v1 = k === 'x' ? a.x : k === 'age' ? a.age : a[k];
      const s0 = SHOW(k, v0), s1 = SHOW(k, v1);
      const cls = s1 > s0 ? 'p' : s1 < s0 ? 'n' : '';
      return `<div class="row"><span>${NAME[k] || '岁数'}</span><span>${s0} → <b class="${cls}">${s1}${unit(k)}</b>${note ? ` <small>${esc(note)}</small>` : ''}</span></div>`;
    };
    const sg = (k, v) => (v > 0 ? '+' : '−') + Math.abs(SHOW(k, v));
    const why = (k, tail) => {
      const parts = [];
      if (L.moved?.[k]) parts.push(`年初的事${sg(k, L.moved[k])}`);
      if (run.last?.moved?.[k]) parts.push(`${run.last.trial ? '渡劫' : '那件事'}${sg(k, run.last.moved[k])}`);
      if (L.why?.[k]) parts.push(L.why[k]);
      if (tail) parts.push(tail);
      return parts.join('，');
    };
    const need = Math.ceil((100 - a.x) / yearGain());
    const xNote = a.x >= 100 ? '圆满了，可以渡劫' : run.realm !== b.realm ? '' : `照这样，约${cn(need)}年圆满`;
    const ev = run.last && !run.last.trial ? [['这一年', `${T(run.last.who).split(' · ')[0]}的事，你批了“${T(run.last.label)}”。${run.last.failed ? '没办成。' : ''}`]] : [];
    const t = L.taught;
    const taught = t ? `<div class="box"><span class="nm">${esc(t.name)} <small>${esc(t.title)} · ${REALMS[t.after.realm].name}</small></span><span>修为 ${Math.floor(t.before.x)} → <b class="p">${Math.floor(t.after.x)}</b> · 和你：${tieWord(t.before.tie)} → <b>${tieWord(t.after.tie)}</b></span></div>` : '';
    const over = run.over;
    setView(`<div class="headline"><h2 class="h">在位第${cn(year(run) - 1)}年 · 年终</h2><span class="dim">${cn(b.age)}岁 → ${cn(a.age)}岁</span></div>
      <div class="lines">${[...L.lines, ...ev].map(([tag, text]) => `<p><b>${tag}</b>${esc(T(text))}</p>`).join('')}</div>
      <div class="table">
        ${row('x', xNote)}
        ${row('l', why('l'))}
        ${row('p', why('p'))}
        ${row('m', why('m', fameWord(a.m)))}
        ${row('d', why('d', heartWord(a.d)))}
      </div>
      ${taught}
      ${L.notes.length ? `<div class="notes">${L.notes.map((n) => `<p>${esc(T(n))}</p>`).join('')}</div>` : ''}`,
    `<button class="go wide" data-act="nextyear">${over ? '……' : '过年，安排明年'}</button>`);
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
      run.phase = 'plan';
      goalPick = [];
      save();
      return render();
    }
    if (a === 'pick') {
      const k = b.dataset.k;
      if (picked.includes(k)) picked = picked.filter((x) => x !== k);
      else if (picked.length < PER_YEAR) picked.push(k);
      return viewPlan();
    }
    if (a === 'unpick') { picked = picked.filter((x) => x !== b.dataset.k); return viewPlan(); }
    if (a === 'target') { target = b.dataset.id; return viewPlan(); }
    if (a === 'plan') {
      const before = { ...run.v };
      plan(run, picked, target, meta, HEIRS);
      deal(run, DECK, Math.random, meta);
      save();
      return render(before);
    }
    if (a === 'prep') { prepping = true; return viewPrep(); }
    if (a === 'unprep') { prepping = false; return viewPlan(); }
    if (a === 'trial') {
      prepping = false;
      startTrial(run, prepState(run, meta, HEIRS));
      deal(run, DECK, Math.random, meta);
      save();
      return render();
    }
    if (a === 'opt') { const s = b.dataset.side; return armed === s ? commit() : arm(s); }
    if (a === 'seal') return commit();
    if (a === 'sense') { if (useSense(run)) { save(); const s = armed; viewCard(); $('card').classList.remove('enter'); if (s) arm(s); } return; }
    if (a === 'goon') {
      if (run.over) return finish();
      if (run.phase === 'trial') { deal(run, DECK, Math.random, meta); save(); return render(); }
      const before = { ...run.v };
      endYear(run, meta, HEIRS);
      save();
      return render(before);
    }
    if (a === 'nextyear') {
      if (run.over) return finish();
      nextYear(run);
      run.last = null;
      save();
      return render();
    }
  }
  $('play').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) act(b);
  });

  function play() {
    if (run.over && !run.last) return finish();
    render();
    save();
  }

  // ---------- 结局与遗命 ----------
  function finish() {
    const cands = candidates(run, meta, HEIRS, OUTER);
    close(run, meta, cands);
    run = null;
    picked = [];
    target = null;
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
    $('e-goals').textContent = last.goals?.length ? `这一代做成了：${last.goals.join('、')}` : '';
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
