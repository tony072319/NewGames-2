import {
  METERS, REALMS, FIRST_HEIR, HEART_OK, PILL_COST, DAO, DAO_NAME, SEASONS, SEASON_X,
  newMeta, newReign, choose, startYear, nextSeason, endSeason, openStory, backToDesk, sealChore,
  retreat, leaveRetreat, nextTrial, retreatBonus, optKeys, optOf, stewardWord,
  openChore, closeChore, stewardList, setSteward, STEWARD_DAO, scaled, deskGain, fengOf, FENG_NAME, BLD, bldLv, powWord,
  prepState, trialChance, buyPill, pillCost, seasonFlow, dMul, roster, useSense, outcomes, isRisky, candidates, close, year, realm, withAfter,
  fameWord, heartWord, tieWord, topDao, echoOf, RELICS, relicChoices, leaveRelic, statInfo, bagInfo,
} from './engine.js';
import { CARDS, ENDINGS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';
import { audio } from './audio.js';
import { setArtSeason, cardArt, choreArt, faceOf, moodOf, moodOfText, SEASON_ART, CAT_ICON, VAL_ICON, REALM_ICON, endArt, art, SEASON_ICON, DAO_ICON, ACT_ICON, BLD_ICON, growthArt } from './art.js';

{
  const KEY = 'zhangmen.v7';
  const $ = (id) => document.getElementById(id);
  const DECK = withAfter([...CARDS, ...EXTRA], AFTER);
  const NAME = Object.fromEntries(METERS.map((m) => [m.key, m.name]));
  NAME.x = '修为';
  // 灵石按十块一份记，显示时乘回去，和帖子里说的“几百灵石”对得上
  const SHOW = (k, v) => (k === 'l' ? v * 10 : k === 'x' ? Math.floor(v) : v);
  // 顶上的“每年”：灵石乘十取整；弟子不满一人留一位小数；修为留一位
  const SHOWF = (k, v) => (k === 'l' ? Math.round(v * 10) : k === 'x' || (k === 'p' && Math.abs(v) < 1) ? Math.round(v * 10) / 10 : Math.round(v));
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  const perYearTxt = (k, v) => `${signed(SHOWF(k, v))}/年`;
  // 鼠标停在数字上：同样的说明，纯文字
  const statTip = (k, I) => [
    `${NAME[k]} ${k === 'x' ? I.now + '/100' : SHOW(k, I.now)}，每年约${signed(SHOWF(k, I.perYear))}`,
    ...I.parts.map((r) => `  ${r.name} ${signed(SHOWF(k, r.perYear))}`),
    ...(I.none ? [`  ${I.none}`] : []),
    ...I.effects.map((e) => '· ' + e),
    '（点开看详细）',
  ].join('\n');
  const PCT = (p) => (p >= 0.95 ? '十拿九稳' : '大约' + ['一', '一', '二', '三', '四', '五', '六', '七', '八', '九'][Math.min(9, Math.round(p * 10))] + '成把握');
  const GIFT = (g) => (g >= 1.6 ? '极上' : g >= 1.3 ? '上' : '中');
  // 钱伯去世以后，账房换成他儿子钱禄
  const T = (t) => (run?.flags?.c_qian_dead ? String(t ?? '').replaceAll('钱伯', '钱禄') : String(t ?? ''));
  const rng = Math.random;

  let meta = newMeta();
  let run = null;
  let armed = null;
  // ---------- 声音 ----------
  const SND_LABEL = { all: '乐', sfx: '音', off: '静' };
  const SND_TIP = { all: '音乐和音效都开着', sfx: '只留音效', off: '静音' };
  const sndBtn = $('snd');
  const sndShow = () => { if (sndBtn) { sndBtn.textContent = SND_LABEL[audio.mode]; sndBtn.title = SND_TIP[audio.mode]; sndBtn.classList.toggle('off', audio.mode !== 'all'); } };
  sndShow();
  document.addEventListener('pointerdown', () => audio.unlock(), true);
  document.addEventListener('keydown', () => audio.unlock(), true);
  sndBtn?.addEventListener('click', (e) => { e.stopPropagation(); audio.cycle(); sndShow(); audio.sfx('tap'); });
  const seasonTrack = () => (run.phase === 'trial' || run.trial ? 'trial' : run.phase === 'out' ? 'retreat' : ['spring', 'summer', 'autumn', 'winter'][run.season] || 'spring');
  let soundedLast = null;
  let busy = false;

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
    $('title').classList.toggle('later', meta.gens % 2 === 1);
    $('t-gen').textContent = run ? `${genName(run.gen)}在位中` : meta.pending ? '掌门新丧，待立遗命' : genName(meta.gens + 1);
    $('start').textContent = run ? '继续' : meta.pending ? '立遗命' : '接掌门令';
    $('t-history').innerHTML = historyHtml();
    show('title');
    audio.music('title');
  }
  $('start').addEventListener('click', () => {
    audio.unlock();
    audio.sfx('seal');
    if (run) return play();
    if (meta.pending) return showEnd();
    run = newReign(FIRST_HEIR, meta);
    play();
  });

  // ---------- 顶上：掌门自己和门派家底 ----------
  function drawTop(before) {
    setArtSeason(run.season);
    const R = realm(run);
    $('reign').textContent = `${genName(run.gen)}${run.heir.name ? ' ' + run.heir.name : ''} · 在位第${cn(year(run))}年`;
    $('play').style.setProperty('--scene', `url(${SEASON_ART[run.season] || SEASON_ART[0]})`);
    $('ricon').src = REALM_ICON[run.realm] || REALM_ICON[0];
    const now = run.season;
    $('when').innerHTML = SEASONS.map((n, i) => `<span class="sz${i === now ? ' on' : i < now ? ' past' : ''}">${n}</span>`).join('');
    $('realm').textContent = `${R.name} · 修为 ${Math.floor(run.x)}/100`;
    $('age').innerHTML = `<img class="mi" src="${art('dao-10')}" alt="">${cn(run.age)}岁 · 寿${cn(R.life)}`;
    $('age').classList.toggle('late', R.life - run.age <= 6);
    $('xbar').style.width = Math.min(100, run.x) + '%';
    const info = statInfo(run, meta, HEIRS);
    const X = info.x;
    $('xrate').textContent = run.x >= 100 ? '圆满' : `至多${perYearTxt('x', X.perYear)}${X.years ? ` · 约${cn(X.years)}年满` : ''}`;
    $('xbox').title = statTip('x', info.x);
    const left = R.life - run.age;
    $('fore').textContent = run.x >= 100 ? `修为圆满。寿元还剩${cn(left)}年` : left <= 10 ? `寿元只剩${cn(left)}年了` : '';
    $('fore').classList.toggle('late', left <= 10);
    $('vals').innerHTML = METERS.map(({ key: k, name }) => {
      const v = run.v[k];
      const d = before ? SHOW(k, v) - SHOW(k, before[k]) : 0;
      const low = (k === 'p' && v <= 10) || (k === 'd' && v <= 25) || (k === 'l' && v <= 5);
      const py = info[k].perYear;
      const pc = Math.abs(SHOWF(k, py)) < 0.05 ? 'z' : py > 0 ? 'p' : 'n';
      return `<button type="button" class="val${low ? ' low' : ''}" data-act="stat" data-stat="${k}" title="${esc(statTip(k, info[k]))}"><img class="vi" src="${VAL_ICON[k]}" alt=""><span class="vt"><b>${SHOW(k, v)}</b>${d ? `<i class="${d > 0 ? 'p' : 'n'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</span><span class="vs"><span class="vn">${name}</span>${k === 'd' && pc === 'z' ? `<em class="py z">${word(k, v)}</em>` : `<em class="py ${pc}">${perYearTxt(k, py)}</em>`}</span></button>`;
    }).join('');
    $('more').innerHTML = `${topDao(run) ? `<span><img class="mi" src="${DAO_ICON[topDao(run)]}" alt="">为人${DAO_NAME[topDao(run)]}</span>` : ''}${fengOf(meta) ? `<span><img class="mi" src="${DAO_ICON[fengOf(meta)] || DAO_ICON.ren}" alt="">门风${FENG_NAME[fengOf(meta)]}</span>` : ''}<button class="link bag" data-act="bag"><img class="mi" src="${art('act-8')}" alt="">背包${run.pills ? ` · 丹${cn(run.pills)}` : ''} ›</button><button class="link" data-act="steward">执事${esc(T(run.steward?.name || ''))} · ${stewardWord(run)}${powWord(run) ? ' · ' + powWord(run) : ''} ›</button><button class="link" data-act="chron">门史 ›</button><button class="link" data-act="roster">弟子名册 ›</button>`;
  }

  // ---------- 各个画面 ----------
  function setView(html, foot = '') {
    $('play').classList.toggle('on-desk', html.includes('class="stack"'));
    $('view').innerHTML = html;
    $('foot').innerHTML = foot;
    $('view').scrollTop = 0;
  }
  const enter = () => {
    const card = $('card');
    if (card) requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
  };

  function render(before) {
    if (run.over && !run.last && !['ledger', 'out'].includes(run.phase)) return finish();
    show('play');
    audio.music(seasonTrack());
    drawTop(before);
    if (run.phase === 'out') return viewOut();
    if (run.card) return viewCard();
    if (run.choreIdx != null && run.desk?.[run.choreIdx]) return run.desk[run.choreIdx].done ? viewChoreResult() : viewChore();
    if (run.last) return viewResult();
    if (run.phase === 'ledger') return viewLedger();
    if (run.phase === 'trial') { nextTrial(run, DECK, meta, rng); save(); return viewCard(); }
    if (run.phase === 'desk' && run.desk?.length) return viewDesk();
    startYear(run, DECK, meta, HEIRS, rng);
    save();
    return render();
  }
  const firstLine = (t) => { const m = T(t).match(/^[^。！？]+[。！？]?/); const x = m ? m[0] : T(t); return x.length > 30 ? x.slice(0, 29) + '…' : x; };
  const stew = () => T(run.steward?.name || '执事');
  const CAT = { money: '钱粮', build: '营造', people: '人事', outside: '山外', rule: '门规' };
  // 这一季照现在的批法，能修多少
  const seasonGain = () => deskGain(run, meta);
  // 一季的进出：香火、月例、灵田、修缮（一份十灵石）
  const flowHtml = (f, head) => {
    const items = Object.entries(f).map(([k, v]) => [k, Math.round(v * 10)]).filter(([, v]) => v);
    if (!items.length) return '';
    const net = items.reduce((a, [, v]) => a + v, 0);
    const left = net < 0 ? Math.floor(run.v.l * 10 / -net) : null;
    return `<p class="flow"><span class="fh">${head}</span>${items.map(([k, v]) => `<span class="${v > 0 ? 'p' : 'n'}">${k}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join('')}<span class="net ${net >= 0 ? 'p' : 'n'}">合计${net >= 0 ? '+' : '−'}${Math.abs(net)}${left != null && left < 6 ? `，库里只够${cn(Math.max(0, left))}季` : ''}</span></p>`;
  };
  const gainTxt = (g) => (g >= 1 ? '+' + Math.round(g) : g > 0 ? '+' + g.toFixed(1) : '+0');

  // 缘起：伏笔帖写几年前批了什么；接着日常事来的写 cause
  function causeHtml(c, cls = 'cause') {
    const e = echoOf(run, c);
    if (e) return `<span class="${cls}">缘起：${cn(Math.max(1, e.years))}年前，${e.mine ? '你' : '师父'}批了“${esc(T(e.label))}”</span>`;
    if (c.world) return `<span class="${cls} big">江湖大事</span>`;
    return c.cause ? `<span class="${cls}">缘起：${esc(T(c.cause))}</span>` : '';
  }

  // ---------- 案头 ----------
  function viewDesk() {
    const items = run.desk;
    const done = items.filter((it) => it.done).length;
    const left = items.length - done;
    const g = seasonGain();
    const storyHtml = (it, i) => {
      const c = it.card;
      const [tag, cls] = it.ny ? ['开年', 'k-ny'] : c.id === 'ask' ? ['修为', 'k-ask'] : c.world ? ['江湖', 'k-world'] : ['要事', 'k-story'];
      const face = faceOf(T(c.who), moodOfText(c.text));
      const pic = face ? `<img class="face" src="${face}" alt="" loading="lazy">` : c.act && ACT_ICON[c.act] ? `<img class="aicon" src="${ACT_ICON[c.act]}" alt="">` : `<img class="thumb" src="${cardArt(c)}" alt="" loading="lazy">`;
      if (it.done) return `<div class="tie done ${cls}"><span class="tg">${tag}</span><span class="tt">${esc(T(c.brief || short(c.who)))}</span><span class="mark">${esc(T(it.done.label))}</span></div>`;
      return `<button class="tie big ${cls}" data-act="story" data-i="${i}">
        <span class="tg">${tag}</span>
        <span class="bd"><span class="tt">${esc(T(c.who))}</span>
        ${causeHtml(c)}
        <span class="hook">${esc(T(c.hook ? '“' + c.hook + '”' : firstLine(c.text)))}</span></span>${pic}
      </button>`;
    };
    const choreHtml = (it, i) => {
      const ch = it.ch;
      const cat = CAT[ch.cat] ? ch.cat : 'rule';
      const cls = 'k-' + cat;
      const badge = ch.isEsc ? '拖大了' : ch.due ? '急' : ch.feng ? '门风' : '';
      const ic = `<img class="ci" src="${CAT_ICON[cat]}" alt="">`;
      if (it.done) {
        const by = it.done.by === 'you' ? '你批' : it.done.pre ? `${stew()}先批了` : `${stew()}批`;
        return `<button class="crow done ${cls}${it.done.pre ? ' pre' : ''}" data-act="seen" data-i="${i}">${ic}<span class="cn">${CAT[cat]}</span><span class="ct">${esc(T(ch.text))}<small><b>${esc(by)}</b>：${esc(T(it.done.label))}</small></span><span class="chev">›</span></button>`;
      }
      return `<button class="crow ${cls}${ch.due || ch.isEsc ? ' due' : ''}" data-act="chore" data-i="${i}">${ic}<span class="cn">${CAT[cat]}</span><span class="ct">${badge ? `<em>${badge}</em>` : ''}${esc(T(ch.text))}<small>${esc(T(ch.who))}</small></span><span class="chev">›</span></button>`;
    };
    const st = run.steward || {};
    setView(`<div class="stack"><p class="stack-h"><span class="ln"></span><img class="flower" src="${SEASON_ICON[run.season]}" alt=""><b>案头</b><span class="ln"></span><span class="cnt">${done}/${items.length}</span></p>${run.split && run.turn === 0 && run.season === 0 ? `<p class="split-note">新掌门接任那天，有位长老不服，带着${cn(run.split)}个弟子下山另立了门户。</p>` : ''}
      <div class="desk">${items.map((it, i) => (it.k === 'story' ? storyHtml(it, i) : '')).join('')}</div>
      <div class="desk chores">${items.map((it, i) => (it.k === 'chore' ? choreHtml(it, i) : '')).join('')}</div>
      <p class="stack-f"><span>执事 · ${esc(stew())}</span><span>本季修为 <b>${gainTxt(g)}</b>${dMul(run) < 0.9 ? '<small class="warn">（道心不稳，修得慢）</small>' : dMul(run) > 1.1 ? '<small>（心定，修得快）</small>' : ''}</span></p>${flowHtml(seasonFlow(run, meta), '本季开销')}</div>
      ${items.some((it) => it.done?.pre) ? `<p class="note warn">执事${esc(stew())}${powWord(run)}，有${cn(items.filter((it) => it.done?.pre).length)}件庶务没等你过目，就先批了。亲手批的越多，他的威望越低。</p>` : ''}
      <p class="note">亲手批一件，就少修炼一分。交给执事的，省下的工夫都变成修为；执事也越办越熟，你闭关时门里更稳。可他照自己的脾气办。眼下的执事是${esc(T(st.name || ''))}，${esc(STEWARD_DAO[st.dao] || '')}。<button class="link" data-act="steward">换执事 ›</button></p>`,
    (() => {
      const must = items.filter((it) => it.k === 'story' && !it.done).length;
      if (must) return `<button class="go wide" id="endseason" disabled>还有${cn(must)}件要事，要你亲自批</button>`;
      return `<button class="go wide" id="endseason" data-act="endseason">${left ? `其余庶务交执事${esc(stew())} · 修为 ${gainTxt(g)}` : `这一季批完 · 修为 ${gainTxt(g)}`}</button>`;
    })());
  }

  // 一件庶务，也是一张帖子
  function viewChore() {
    const it = run.desk[run.choreIdx];
    const ch = it.ch;
    const cls = 'k-' + (CAT[ch.cat] ? ch.cat : 'rule');
    const sub = ch.isEsc ? '急件 · 上一季压下的，拖大了' : ch.due ? '急件 · 这一季不批，执事做不了主，事情会拖大' : ch.feng ? `门风${FENG_NAME[ch.feng]}，才有这件事` : '';
    setView(`<p class="sub2">${SEASONS[run.season]} · ${CAT[ch.cat] || '庶务'}${sub ? ` · <span class="dueline">${sub}</span>` : ''}</p>
      <article class="card enter chorecard ${cls}" id="card">
        ${illHtml(choreArt(ch), faceOf(T(ch.who), moodOfText(ch.scene || ch.text)))}
        <p class="who" id="who"><span class="tg">${CAT[ch.cat] || '庶务'}</span>${esc(T(ch.who))}</p>
        <p class="gist">${esc(T(ch.text))}</p>
        <p class="text">${esc(T(ch.scene || ch.text))}</p>
        ${run.revealed && ch.heart ? `<p class="heart">神识一扫：${esc(T(ch.heart))}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts${ch.opts.length > 2 ? ' many' : ''}">${ch.opts.map((o, k) => `<button id="opt-${k}" class="opt" data-act="copt" data-side="${k}"><span class="lab">${esc(T(o.label))}</span>${run.revealed ? `<span class="fx">${fxHtml(scaled(run, o.fx)) || '没什么变化'}</span>` : ''}</button>`).join('')}</nav>
     <div class="tools"><button class="tool" data-act="cback"><img class="ti" src="${art('dao-14')}" alt="">放回</button><button id="sense" class="tool" data-act="csense" ${run.sense <= 0 || run.revealed || !ch.heart ? 'disabled' : ''} ><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button><span class="hint" id="hint">选一句批语</span><button id="seal" class="tool seal-btn" data-act="cseal" disabled>落印</button></div>`);
    armed = null;
    enter();
  }
  function viewChoreResult() {
    const it = run.desk[run.choreIdx];
    const d = it.done;
    if (soundedLast !== d) { soundedLast = d; audio.sfx(d.by === 'you' || !d.by ? 'plain' : 'page'); }
    setView(`<p class="sub2">${SEASONS[run.season]} · ${CAT[it.ch.cat] || '庶务'}</p>${backHtml({ pic: choreArt(it.ch), who: it.ch.who, text: `${it.ch.text}。${it.ch.scene && it.ch.scene !== it.ch.text ? it.ch.scene : ''}`, label: d.label, after: d.res, moved: d.moved })}`,
      `<button class="go wide" id="goon" data-act="cdone">回到案头</button>`);
    enter();
    $('goon').focus({ preventScroll: true });
  }
  function armChore(k) {
    const ch = run.desk[run.choreIdx]?.ch;
    if (busy || !ch?.opts[k]) return;
    armed = String(k);
    $('pi').textContent = T(ch.opts[k].label);
    ch.opts.forEach((_, j) => $('opt-' + j).classList.toggle('on', String(j) === armed));
    $('seal').disabled = false;
    $('hint').textContent = '再点一次落印';
  }
  function commitChore() {
    if (busy || armed == null) return;
    const k = Number(armed);
    busy = true;
    $('stamp').className = 'stamp on';
    $('seal').disabled = true;
    setTimeout(() => {
      const before = { ...run.v };
      sealChore(run, run.choreIdx, k, meta, HEIRS);
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; drawTop(before); viewChoreResult(); }, 320);
    }, 420);
  }

  // 门史：门风、屋子、一年一行
  function openChron() {
    const f = fengOf(meta);
    const fe = meta.feng || {};
    const tot = Object.values(fe).reduce((a, b) => a + b, 0) || 1;
    const fengHtml = `<p>${f ? `山下都说青崖派<b>${FENG_NAME[f]}</b>。` : '门风还没定下来。'}<span class="dim">　${Object.entries(FENG_NAME).map(([k, n]) => `${n} ${Math.round((fe[k] || 0) / tot * 100)}%`).join('　')}</span></p>
      <p class="dim">你和执事每批一件事，都往门风里添一笔。门风定了，会有冲着门风来的人和事。</p>`;
    const bHtml = Object.entries(BLD).map(([k, b]) => { const lv = bldLv(meta, k); return `<p class="brow"><img class="bi" src="${BLD_ICON[k] || art('build-7')}" alt=""><b>${b.name}</b> ${lv ? ['', '一', '二', '三'][lv] + '层' : '没修'}　<span class="dim">${b.desc}${lv ? '' : '（营造帖里修）'}</span></p>`; }).join('');
    const rows = (meta.chron || []).slice().reverse();
    let g = null;
    const cHtml = rows.length ? rows.slice(0, 200).map((e) => {
      const head = e.g !== g ? `<p class="yb-h">第${cn(e.g)}代${e.n ? ' · ' + esc(T(e.n)) : ''}</p>` : '';
      g = e.g;
      return `${head}<p class="cl"><span class="dim">第${cn(e.y)}年 · ${cn(e.a)}岁</span>　${esc(T(e.t))}</p>`;
    }).join('') : '<p class="note">过完第一年，门史上就有字了。</p>';
    const bsum = Object.keys(BLD).reduce((a, k) => a + bldLv(meta, k), 0);
    $('c-body').innerHTML = `<img class="growth" src="${growthArt(run?.v?.p ?? 30, bsum)}" alt=""><p class="yb-h">门风</p>${fengHtml}<p class="yb-h">门里的屋子</p>${bHtml}<img class="chron-art" src="${art('legacy-5')}" alt=""><p class="yb-h">编年</p>${cHtml}`;
    $('chron').hidden = false;
    $('c-close').focus({ preventScroll: true });
  }
  $('c-close').addEventListener('click', () => { $('chron').hidden = true; });
  $('chron').addEventListener('click', (e) => { if (e.target.id === 'chron') $('chron').hidden = true; });

  // 换执事
  function openSteward() {
    const list = stewardList(run, meta, HEIRS);
    const cur = run.steward?.id || 'qian';
    $('s-list').innerHTML = list.map((c) => `<button class="dis pickst${c.id === cur ? ' on' : ''}${faceOf(c.name) ? ' has-face' : ''}" data-act="pickst" data-id="${c.id}">${faceOf(c.name) ? `<img class="dface" src="${faceOf(c.name)}" alt="" loading="lazy">` : ''}
        <div class="headline"><span class="nm">${esc(c.name)} <small>${esc(c.title)}</small></span><span class="dim">${c.id === cur ? `现任 · ${stewardWord(run)}` : (meta.stewardXp?.[c.id] || 0) > 30 ? '办过事' : '生手'}</span></div>
        <div>脾气<b>${esc(STEWARD_DAO[c.dao] || '')}</b></div>
        <p class="ds">${esc(c.desc)}</p>
      </button>`).join('') + (list.length < 2 ? `<p class="note">名册上还没有能顶上来的弟子。有名有姓的弟子都走了或者没了，眼下只有${esc(list[0]?.name || '钱伯')}。等新弟子出头、上了名册，才有人可换。</p>` : '');
    $('steward').hidden = false;
    $('s-close').focus({ preventScroll: true });
  }
  $('s-close').addEventListener('click', () => { $('steward').hidden = true; });
  $('steward').addEventListener('click', (e) => {
    if (e.target.id === 'steward') { $('steward').hidden = true; return; }
    const b = e.target.closest('[data-act=pickst]');
    if (b) audio.sfx('seal');
    if (b) { setSteward(run, meta, HEIRS, b.dataset.id); save(); $('steward').hidden = true; if (run.phase === 'desk' && !run.card && run.choreIdx == null) viewDesk(); drawTop(); }
  });

  // 一张帖子（要事、渡劫）
  function prepHtml() {
    const p = prepState(run, meta, HEIRS);
    const li = (ok, t, ic) => `<p><img class="mi" src="${art(ic)}" alt=""><b class="${ok ? 'ok' : 'no'}">${ok ? '成' : '缺'}</b>${t}</p>`;
    return `<div class="prep">
      ${li(p.heart, `道心 ${run.v.d}，心魔那关要${HEART_OK}以上才稳`, 'base-4')}
      ${li(p.pill, p.pill ? `破境丹${cn(run.pills)}颗，天雷那关用得上` : `没有破境丹，天雷那关凶险（一炉${pillCost(meta) * 10}灵石）`, 'act-8')}
      ${li(p.guard, p.guard ? `${esc(p.guardName)}护法，外魔那关有人挡` : '没有亲近的弟子护法，外魔那关没人挡', 'base-2')}
      <p class="dim">闭三年${PCT(trialChance(run, p))}，七年${PCT(trialChance(run, p, retreatBonus(7)))}，十五年${PCT(trialChance(run, p, retreatBonus(15)))}。寿元还剩${cn(realm(run).life - run.age)}年。</p>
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
    const keys = optKeys(c);
    const top = trial
      ? `<p class="sub2">渡劫 · 第${cn(c.trial + 1)}道劫（已过${cn(run.trial.safe)}道，过两道就成）${['', run.trial.prep?.pill ? ' · 你服下了破境丹' : ' · 身上没有破境丹', run.trial.prep?.guard ? ' · 有弟子护法' : ''][c.trial] || ''}</p>`
      : `<p class="sub2">${SEASONS[run.season]} · ${c.world ? '江湖大事' : '要事'}</p>`;
    const opt = (k) => {
      const o = optOf(c, k);
      return `<button id="opt-${k}" class="opt" data-act="opt" data-side="${k}"><span class="lab">${esc(T(o.label))}${isRisky(o) ? '<span class="risk">险</span>' : ''}</span>${run.revealed ? `<span class="fx">${senseHtml(k)}</span>` : ''}</button>`;
    };
    setView(`${top}
      <article class="card enter${trial ? ' trial' : ''}" id="card">
        ${illHtml(cardArt(c), trial ? null : faceOf(T(c.who), moodOfText(c.text)))}
        <p class="who" id="who"><span class="tg">${trial ? '渡劫' : c.world ? '江湖' : c.id === 'ask' ? '修为' : '要事'}</span>${esc(T(c.who))}</p>
        ${causeHtml(c)}
        <p class="text">${esc(T(c.text))}</p>
        ${c.id === 'ask' ? prepHtml() : ''}
        ${run.revealed && c.heart ? `<p class="heart">神识一扫：${esc(T(c.heart))}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts${keys.length > 2 ? ' many' : ''}">${keys.map(opt).join('')}</nav>
     <div class="tools">${trial ? '' : `<button class="tool" data-act="back"><img class="ti" src="${art('dao-14')}" alt="">放回</button>`}<button id="sense" class="tool" data-act="sense" ${run.sense <= 0 || run.revealed ? 'disabled' : ''} ><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button><span class="hint" id="hint">${trial ? '三道劫过两道就成' : '选一句批语'}</span><button id="seal" class="tool seal-btn" data-act="seal" disabled>落印</button></div>`);
    armed = null;
    enter();
  }

  function arm(side) {
    if (busy || !optOf(run.card, side)) return;
    armed = side;
    $('pi').textContent = T(optOf(run.card, side).label);
    for (const k of optKeys(run.card)) $('opt-' + k).classList.toggle('on', k === side);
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
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; drawTop(before); viewResult(); }, 320);
    }, 420);
  }

  // 帖子翻过来：后来怎么样了
  function illHtml(src, face, small = false) {
    if (!src && !face) return '';
    return `<figure class="ill${small ? ' small' : ''}">${src ? `<img class="sc" src="${src}" alt="">` : ''}${face ? `<img class="fc" src="${face}" alt="">` : ''}</figure>`;
  }
  function backHtml(last, extra = '') {
    const verdict = last.failed ? '败' : last.risky || (last.trial && last.rolled) ? '成' : '';
    const t = last.taught;
    const orig = last.text ? `<div class="orig" hidden><p class="text">${esc(T(last.text))}</p></div>` : '';
    const mood = moodOf(last.moved, last.failed);
    return `<article class="card result enter${last.failed ? ' failed' : ''}${last.trial ? ' trial' : ''}" id="card">
        ${illHtml(last.pic, faceOf(T(last.who), mood), true)}
        <p class="who" data-verdict="${verdict}">${esc(T(last.who))}${orig ? '<button class="flip" data-act="flip" aria-label="翻回去看前情">前情 ↺</button>' : ''}</p>${orig}
        <p class="pi">${esc(T(last.label))}</p>
        <p class="text">${esc(T(last.after || '这件事就这么定了。'))}</p>
        <p class="moved">${fxHtml(last.moved)}${t ? ` <span class="p">${esc(t.name)}修为 ${Math.floor(t.x0)} → ${Math.floor(t.x1)}</span>` : ''}</p>
        ${extra}
      </article>`;
  }
  const picFor = (last) => { const c = DECK.find((x) => x.who === last.who && x.text === last.text); return c ? cardArt(c) : last.trial ? art(last.failed ? 'jie_thunder2' : 'realm-4') : null; };
  function viewResult() {
    const last = run.last;
    if (soundedLast !== last) {
      soundedLast = last;
      if (last.trial && !run.trial && run.news?.type === 'rise') audio.sfx('rise');
      else if (last.trial) audio.sfx(last.failed ? 'thunder' : 'good');
      else audio.sfx(last.failed ? 'fail' : last.risky ? 'good' : 'plain');
    }
    const btn = run.over ? '……' : run.trial ? '下一道劫' : last.trial ? '出关' : run.retreatPending ? '进石室' : '回到案头';
    setView(`<p class="sub2">${last.trial ? '渡劫' : SEASONS[run.season]}</p>${backHtml({ ...last, pic: last.pic || picFor(last) })}`,
      `<button class="go wide" id="goon" data-act="goon">${btn}</button>`);
    enter();
    $('goon').focus({ preventScroll: true });
  }

  // 季末交代：每件事一行，谁、什么事、谁批的、批了什么、结果
  function deltaRow(b, a) {
    return ['x', 'l', 'p', 'm', 'd'].map((k) => {
      const s0 = SHOW(k, b[k]), s1 = SHOW(k, a[k]);
      return s0 === s1 ? '' : `<span>${NAME[k]} ${s0} → <b class="${s1 > s0 ? 'p' : 'n'}">${s1}${unit(k)}</b></span>`;
    }).join('');
  }
  function viewLedger() {
    const rows = run.desk.map((it) => {
      const d = it.done || {};
      const who = it.k === 'story' ? short(it.card.who) : T(it.ch.who);
      const what = it.k === 'story' ? T(it.card.brief || firstLine(it.card.text)) : T(it.ch.text);
      const by = d.by === 'you' ? '你批' : d.pre ? `${stew()}先批了` : `${stew()}批`;
      const res = d.res ? (it.k === 'story' ? firstLine(d.res) : T(d.res)) : '';
      const ic = it.k === 'story' ? art('act-14') : CAT_ICON[CAT[it.ch.cat] ? it.ch.cat : 'rule'];
      return `<div class="lrow${d.by === 'you' ? ' mine' : ''}"><img class="li" src="${ic}" alt=""><p class="lw">${esc(who)}<span>　${esc(what)}</span></p>
        <p class="lr"><b>${by}：${esc(T(d.label || ''))}</b>${d.failed ? '，没办好' : ''}　${esc(res)} ${fxHtml(d.moved)}</p></div>`;
    }).join('');
    const winter = run.season === 3;
    const L = run.log;
    let tail = '';
    if (winter && L) {
      const lines = [`${L.why?.l || ''}${L.why?.p ? '，' + L.why.p : ''}。`, ...L.notes];
      tail = `<div class="year-back"><p class="yb-h">在位第${cn(year(run) - 1)}年 · 年终</p>${lines.map((t) => `<p>${esc(T(t))}</p>`).join('')}
        <p class="trio small">${deltaRow(L.before, L.after || run.seasonBefore)}</p></div>`;
    }
    const sx = run.seasonX ? `<span class="gain">修为 +${run.seasonX >= 1 ? Math.round(run.seasonX) : run.seasonX.toFixed(1)}</span>` : '';
    setView(`<p class="sub2">${SEASONS[run.season]} · 这一季${sx}</p>
      <article class="card result ledger enter" id="card">${illHtml(art('season-' + (run.season + 1)), null, true)}<p class="who"><img class="wi" src="${art('base-6')}" alt="">${SEASONS[run.season]} · 交代</p>${rows}
        ${run.flowLast ? flowHtml(Object.fromEntries(Object.entries(run.flowLast).map(([k, v]) => [k, v / 10])), '这一季的账') : ''}${run.flowShort ? `<p class="warn">发不出月例，走了${cn(run.flowShort)}个弟子。</p>` : ''}
        ${winter ? '' : `<p class="trio small">${deltaRow(run.seasonBefore, { ...run.v, x: run.x })}</p>`}${tail}</article>`,
    `<button class="go wide" data-act="nextseason">${run.over ? '……' : winter ? '过年' : `入${SEASONS[run.season + 1]}`}</button>`);
    enter();
  }

  // 出关清单只留要紧的：有名有姓的人、突破、出丹；寻常岔子已经算在数里
  const keyNotes = (notes) => [...new Set(notes)].filter((t) => /突破|破境丹|下山去了。$|走了|过世|坐化|寿尽/.test(t) && !/有两个弟子|几个弟子|饿得/.test(t)).slice(-3);
  function outPrep() {
    const p = prepState(run, meta, HEIRS);
    const can = !p.pill && run.v.l >= pillCost(meta);
    return `<p class="yb-h">修为圆满，出关便渡劫</p>
      <p class="dim">道心${p.heart ? '够了' : '不够'} · ${p.pill ? `带着破境丹（天雷那关服下）` : '没有破境丹'} · ${p.guard ? `${esc(T(p.guardName))}护法` : '没人护法'} · 把握${PCT(trialChance(run, p, run.out.bonus))}</p>
      ${can ? `<button class="go small" data-act="outpill">先开一炉破境丹（${pillCost(meta) * 10}灵石）</button>` : ''}`;
  }
  // 出关：这几年执事替你办了什么
  function viewOut() {
    const R = run.out;
    const li = (t) => `<p>${esc(T(t))}</p>`;
    setView(`<p class="sub2">出关 · ${cn(R.from)}岁 → ${cn(run.age)}岁</p>
      <article class="card result ledger enter" id="card">
        ${illHtml(art(R.trial ? 'realm-3' : 'trial-1'), null, true)}
        <p class="who">你闭关这${cn(R.years)}年</p>
        ${R.years < R.want ? li(run.over === 'old' ? `本想闭关${cn(R.want)}年。到第${cn(R.years)}年，寿元尽了，石室的门再没打开。` : `本想闭关${cn(R.want)}年，没到日子就出来了。`) : ''}
        ${li(`${stew()}替你批了 ${R.count} 件事。`)}
        <p class="trio small">${deltaRow(R.before, R.after)}</p>
        ${keyNotes(R.notes).map(li).join('')}
        ${R.kept.length ? li(`压着${cn(R.kept.length)}件要事，等你出关再批。`) : ''}
        ${R.trial ? outPrep() : ''}
      </article>`,
    `<button class="go wide" data-act="leaveout">${run.over ? '……' : R.trial ? '渡劫' : '回到案头'}</button>`);
    enter();
  }

  // 名册
  function openRoster() {
    const ros = roster(run, meta, HEIRS);
    $('r-count').textContent = `内门 ${ros.length} 人 · 外门 ${Math.max(0, run.v.p - ros.length)} 人`;
    $('r-list').innerHTML = ros.length ? ros.map((d) => {
      const tieCls = d.tie >= 2 ? 'p' : d.tie < 0 ? 'n' : '';
      const nl = run.neglect[d.id] || 0;
      const fc = faceOf(d.name, d.age >= 55 ? 3 : null);
      return `<div class="dis${fc ? ' has-face' : ''}">${fc ? `<img class="dface" src="${fc}" alt="" loading="lazy">` : ''}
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

  // 顶上的数字：点开看每年进出、眼下的好处坏处
  const UNIT = { l: '灵石', p: '人', m: '', d: '', x: '' };
  function openStat(k) {
    const I = statInfo(run, meta, HEIRS)[k];
    const w = word(k, run.v[k]);
    $('st-h').textContent = k === 'x' ? `${realm(run).name} · 修为 ${I.now}/100` : `${NAME[k]} ${SHOW(k, I.now)}${w ? ' · ' + w : ''}`;
    const row = (name, v, cls = '') => { const n = SHOWF(k, v); return `<p class="srow${cls}"><span>${esc(name)}</span><b class="${n > 0 ? 'p' : n < 0 ? 'n' : ''}">${signed(n)}${UNIT[k] ? ' ' + UNIT[k] : ''}</b></p>`; };
    const flow = I.parts.length
      ? I.parts.map((r) => row(r.name, r.perYear)).join('') + (I.parts.length > 1 ? row('一年合计', I.perYear, ' tot') : '')
      : `<p class="srow"><span>${esc(I.none || '不会自己涨落')}</span><b>±0</b></p>`;
    const more = k === 'x' ? (run.x >= 100 ? '修为圆满，等你去闭关渡劫。' : I.years ? `照这样，约${cn(I.years)}年修满。` : '')
      : k === 'p' || k === 'l' ? '照现在的样子推一年。你批的帖子、偶尔的岔子不算在内。' : '';
    $('st-body').innerHTML = `<p class="yb-h">每年进出</p><div class="srows">${flow}</div>${more ? `<p class="note">${more}</p>` : ''}
      <p class="yb-h">现在的好处与坏处</p><ul class="sfx">${I.effects.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <p class="note"><b>怎么变：</b>${esc(I.how)}</p>`;
    $('stat').hidden = false;
    $('st-close').focus({ preventScroll: true });
  }
  // 背包：破境丹、传家之物
  function openBag() {
    const B = bagInfo(run, meta, HEIRS);
    $('st-h').textContent = '背包';
    const relics = B.relics.length
      ? B.relics.map((r) => `<div class="item"><p class="it"><b>${esc(r.name)}</b><span class="dim">传家之物</span></p><p class="ds">${esc(r.desc)}</p><ul class="sfx">${r.effects.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`).join('')
      : '<p class="note">还没有。每一代掌门临终，能留下一样东西传下去。</p>';
    $('st-body').innerHTML = `<div class="item"><p class="it"><img class="mi" src="${art('act-8')}" alt=""><b>破境丹</b><span class="cnt">${cn(B.pill.n)}颗</span></p>
      <ul class="sfx">${B.pill.effects.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <p class="ds">炼一炉${B.pill.cost * 10}灵石（库里现有${run.v.l * 10}）。炼丹的帖子、出关渡劫前都能开炉。</p></div>
      <p class="yb-h">传家之物</p>${relics}`;
    $('stat').hidden = false;
    $('st-close').focus({ preventScroll: true });
  }
  $('st-close').addEventListener('click', () => { $('stat').hidden = true; });
  $('stat').addEventListener('click', (e) => { if (e.target.id === 'stat') $('stat').hidden = true; });

  // ---------- 点哪里 ----------
  const ACT_SFX = { story: 'open', chore: 'open', seen: 'open', cseal: 'seal', seal: 'seal', csense: 'sense', sense: 'sense', cback: 'back', back: 'back', cdone: 'tap', endseason: 'season', outpill: 'pill', leaveout: 'tap', roster: 'page', chron: 'page', steward: 'page', stat: 'page', bag: 'page', flip: 'page', pickst: 'seal' };
  function actSound(b) {
    const a = b.dataset.act;
    if (a === 'opt' || a === 'copt') return audio.sfx(armed === b.dataset.side ? 'seal' : 'arm');
    if (a === 'nextseason') return audio.sfx(run?.season === 3 ? 'year' : 'season');
    if (a === 'goon') return audio.sfx(run?.retreatPending ? 'retreat' : run?.trial ? 'thunder' : 'tap');
    if (ACT_SFX[a]) audio.sfx(ACT_SFX[a]);
  }
  function act(b) {
    const a = b.dataset.act;
    if (!busy || ['roster', 'steward', 'flip', 'chron', 'stat', 'bag'].includes(a)) actSound(b);
    if (a === 'stat') return openStat(b.dataset.stat);
    if (a === 'bag') return openBag();
    if (a === 'roster') return openRoster();
    if (a === 'steward') return openSteward();
    if (a === 'flip') {
      const card = $('card');
      const o = card.querySelector('.orig');
      const on = o.hidden;
      o.hidden = !on;
      card.classList.toggle('flipped', on);
      b.textContent = on ? '结果 ↺' : '前情 ↺';
      return;
    }
    if (a === 'chron') return openChron();
    if (busy) return;
    if (a === 'story') { openStory(run, Number(b.dataset.i)); save(); return render(); }
    if (a === 'chore') { openChore(run, Number(b.dataset.i)); save(); return render(); }
    if (a === 'seen') { const i = Number(b.dataset.i); if (run.desk?.[i]?.done) { run.choreIdx = i; save(); return render(); } return; }
    if (a === 'copt') { const k = b.dataset.side; return armed === k ? commitChore() : armChore(Number(k)); }
    if (a === 'cseal') return commitChore();
    if (a === 'csense') { if (useSense(run)) { save(); const k = armed; viewChore(); $('card').classList.remove('enter'); if (k != null) armChore(Number(k)); } return; }
    if (a === 'cback' || a === 'cdone') { closeChore(run); save(); return render(); }
    if (a === 'back') { run.card = null; run.deskIdx = null; save(); return render(); }
    if (a === 'endseason') {
      const before = { ...run.v };
      endSeason(run, DECK, meta, HEIRS, rng);
      save();
      return render(before);
    }
    if (a === 'nextseason') {
      if (run.over) return finish();
      nextSeason(run, DECK, meta, HEIRS, rng);
      save();
      return render();
    }
    if (a === 'outpill') { if (buyPill(run, meta)) { save(); drawTop(); return viewOut(); } return; }
    if (a === 'leaveout') {
      if (run.over) return finish();
      leaveRetreat(run, DECK, meta, HEIRS, rng);
      save();
      return render();
    }
    if (a === 'opt') { const s = b.dataset.side; return armed === s ? commit() : arm(s); }
    if (a === 'seal') return commit();
    if (a === 'sense') { if (useSense(run)) { save(); const s = armed; viewCard(); $('card').classList.remove('enter'); if (s) arm(s); } return; }
    if (a === 'goon') {
      if (run.over) return finish();
      const before = { ...run.v };
      if (run.trial) { nextTrial(run, DECK, meta, rng); save(); return render(); }
      if (run.last?.trial) { run.last = null; startYear(run, DECK, meta, HEIRS, rng); save(); return render(); }
      if (run.retreatPending) { run.last = null; retreat(run, DECK, meta, HEIRS, rng); save(); return render(before); }
      backToDesk(run);
      save();
      return render(before);
    }
  }
  $('play').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) act(b);
  });

  function play() {
    if (run.over && !['ledger', 'out'].includes(run.phase) && !run.last) return finish();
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
    audio.music(last.end === 'up' ? 'win' : 'end');
    audio.sfx(last.end === 'up' ? 'rise' : 'death');
    const e = ENDINGS[last.end] || { title: '终', text: '' };
    $('e-who').textContent = genName(last.gen) + (last.name ? ' ' + last.name : '') + (last.dao ? ` · 人称“${DAO[last.dao]}掌门”` : '');
    $('e-title').textContent = e.title;
    $('e-art').src = endArt(last.end);
    $('end').classList.toggle('win', last.end === 'up');
    $('e-heirs-art').src = art(meta.fallen ? 'fate-28' : 'legacy-2');
    $('e-title').classList.toggle('win', last.end === 'up');
    $('e-text').textContent = e.text;
    $('e-years').textContent = `在位 ${last.years} 年 · ${REALMS[last.realm].name} · 享年${cn(last.age)}`;
    const lost = meta.lost || 0;
    $('e-lost').textContent = last.end === 'san' ? '' : meta.fallen
      ? `你走后，又有${cn(lost)}个弟子下了山。剩下的人撑不起门户，青崖派就这么散了。`
      : lost ? `你走后，有${cn(lost)}个弟子下了山。${meta.sect.p < 20 ? `青崖只剩${cn(meta.sect.p)}人，再走几个，门就散了。` : ''}新掌门若和你不亲，还要再走一些。` : '';
    $('e-goals').innerHTML = last.life?.length ? `<span class="tag"><img class="mi" src="${art('base-7')}" alt="">生平</span>${lifeHtml(last)}` : '';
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
        const fc = faceOf(c.name, c.age >= 55 ? 3 : null);
        return `<button class="heir${fc ? ' has-face' : ''}" data-i="${i}">${fc ? `<img class="dface" src="${fc}" alt="" loading="lazy">` : ''}<span class="nm">${esc(c.name)}</span><span class="tt">${esc(c.title)}</span><span class="ds">${esc(c.desc)}</span><span class="tg">${tags.join('')}</span></button>`;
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
    audio.sfx('seal');
    if (b.dataset.new) { meta = newMeta(); run = newReign(FIRST_HEIR, meta); return play(); }
    const c = meta.pending.cands[Number(b.dataset.i)];
    meta.pending = null;
    run = newReign(c, meta);
    play();
  });

  // ---------- 键盘 ----------
  document.addEventListener('keydown', (e) => {
    if ($('play').hidden) return;
    const open = ['stat', 'roster', 'chron', 'steward'].find((id) => !$(id).hidden);
    if (open) { if (e.key === 'Escape') $(open).hidden = true; return; }
    if (run?.card && !busy) {
      const side = e.key === 'ArrowLeft' || e.key === '1' ? 'left' : e.key === 'ArrowRight' || e.key === '2' ? 'right' : e.key === '3' ? 'm0' : e.key === '4' ? 'm1' : null;
      if (side && optOf(run.card, side)) { e.preventDefault(); return armed === side ? commit() : arm(side); }
      if ((e.key === 'Enter' || e.key === ' ') && armed && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); commit(); }
    }
  });

  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ meta, run })));
  const start = (data) => { load(data); title(); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
