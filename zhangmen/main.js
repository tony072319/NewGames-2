import { actors, encounter, faceFor, openPeople } from './people.js';
import { openAtlas } from "./atlas.js";
import { openVault, objectPic, noteItem } from './vault.js';
import { openShrine } from './shrine.js';
import { mountain } from "./mountain.js";
import { installFX } from "./qfx.js";
installFX();
import { special, byPicture, setScrollSeason, setScrollMeta } from './scroll.js';
import {
  METERS, REALMS, FIRST_HEIR, HEART_OK, PILL_COST, DAO, DAO_NAME, SEASONS, SEASON_X,
  newMeta, newReign, choose, startYear, nextSeason, endSeason, openStory, backToDesk, sealChore,
  retreat, leaveRetreat, nextTrial, eatOdds, PILL_TOX, retreatBonus, optKeys, optOf, stewardWord,
  openChore, closeChore, stewardList, setSteward, STEWARD_DAO, scaled, deskGain, fengOf, FENG_NAME, BLD, bldLv, powWord,
  prepState, trialChance, buyPill, pillCost, seasonFlow, dMul, roster, useSense, outcomes, isRisky, candidates, takeNote, close, year, realm, withAfter,
  fameWord, heartWord, tieWord, topDao, echoOf, RELICS, relicChoices, leaveRelic, relicInfo, leaveNothing, noneBack, NONE_D, willText, statInfo, bagInfo,
  fixMeta, fixRun, bookList, handover, handoverInfo, handoverScene, prevName, lifeLeft,
  stepOdds, riskOdds, safeCost, RISK_D, HURT_YEARS, founderLocked, skyAt, skyOf, SKY_OFF, skyMarks, absYear, SKY_HINT, SKY_FX_TEXT, SKY_GOOD, SKY_BAD, skyLine, canWaitSky, waitSky, drains, zeroDue, okFx, choreFx as choreFx0, fixOldArcs, sanText, retreatCost,
  nextCard, chainNext, pagesOf, flatText, zhuanText, isSan, zeroList,
  CHORE_D_MAX, PILLARS, PREP_PT, arcInfo, questView, questCut, questOdds, takeText, passText,
} from './engine.js';
import { CARDS, ENDINGS, HEIRS, OUTER } from './cards.js';
import * as CARDS_MOD from './cards.js';
// 选项上的人情账小章：只写一个“恩”字，盲玩以为是人名，改两个字（2026-12-20）
const MARK_WORD = { 恩: '记恩', 怨: '结怨', 诺: '许诺' };
import { AFTER, EXTRA } from './content.js';
import { audio } from './audio.js';
import { typeset } from './typeset.js';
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
  // 把握：照实说几成，不说“十拿九稳”（渡劫稳路最高也就九成六）
  const PCT = (p) => (p < 0.08 ? '不到一成把握' : p >= 0.95 ? '九成五把握' : '大约' + ['一', '一', '两', '三', '四', '五', '六', '七', '八', '九'][Math.min(9, Math.round(p * 10))] + '成把握');
  const GIFT = (g) => (g >= 1.6 ? '极上' : g >= 1.3 ? '上' : '中');
  // 钱伯去世以后，账房换成他儿子钱禄
  // 钱伯告老回乡以后，账房换成周账房（两条路互斥）
  const T = (t) => { const f = run?.flags || {}; const x = String(t ?? ''); return f.c_qian_dead ? x.replaceAll('钱伯', '钱禄') : f.c_qian_retired || f.c_qian_home ? x.replaceAll('钱伯', '周账房') : x; };
  // 账房换人后，复用原卡时不再显示钱伯的肖像。
  const castCard = c => T('钱伯')!=='钱伯' && actors(c).some(p=>p.name==='钱伯') ? null : c;
  const rng = Math.random;

  let meta = newMeta();
  let run = null;
  document.querySelectorAll('.qy-people').forEach(b=>b.onclick=()=>openPeople());
  $('play').addEventListener('click',e=>{
    if(e.target.closest('.rw-card'))openPeople('',run?.card);
  });
  document.querySelectorAll(".qy-atlas").forEach(b=>b.onclick=()=>openAtlas(meta,run));
  document.addEventListener('click',e=>{
    const el=e.target.closest('.qy-vault,.qy-shrine');
    if(!el || typeof HTMLDialogElement==='undefined')return;
    if(el.classList.contains('qy-shrine'))openShrine(meta);
    else openVault(meta,run,Number(el.dataset.group)||0);
  });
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
  // 量词（个、人、年、件、颗、笔、成、季）前面说“两”；序数（第二年、第二代）仍用 cn
  const cnQ = (n) => (Math.floor(n) === 2 ? '两' : cn(n));
  // 天时加减几成：不是整成的（比如 0.32）前面加“约”。引擎的 SKY_FX_TEXT 写的是“三成”，这里换掉
  const chengTxt = (v) => `${Math.abs(v * 10 - Math.round(v * 10)) > 0.01 ? '约' : ''}${cnQ(Math.round(v * 10))}成`;
  const SKY_TXT = `天净那年出关，每关多${chengTxt(SKY_GOOD)}把握；雷厚那年出关，每关少${chengTxt(SKY_BAD)}`;
  const SKY_HINT_TXT = SKY_HINT.replace(SKY_FX_TEXT, SKY_TXT);
  const genName = (g) => `第${cn(g)}代掌门`;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // 正文、后果、闲笔、回响、列传、书信：统一从这里出。进来的是原文（没转义），出去的是 HTML。
  // kind：text 要事正文 · after 后果 · chore 庶务 · xianbi 闲笔 · later 回响 · zhuan 列传 · letter 书信 · heart 神识
  // 排版交给 typeset.js：转义、名字第一次出现加粗、对白另起一行、后果末句单独成段、后果逐句淡入。
  // 块级的（text/after/chore/later/zhuan/letter 正文）出来是 <div class="ts">，外面不能再套 <p>；行内的（xianbi/heart/抬头落款）只转义加粗。
  // seen：同一个 Set 传给几页，名字只在第一次出现时加粗。
  const TS_KIND = { text: 'card', after: 'after', chore: 'chore', later: 'book', zhuan: 'book', letter: 'plain', body: 'letter', xianbi: 'plain', heart: 'plain' };
  const rich = (t, kind = 'text', seen, more = {}) => typeset(T(t), TS_KIND[kind] || 'card', { seen, ...more });
  // 前几页已经加粗过的名字，这一页不再加粗
  // 列传分三段排：开头（谁、几岁接任）、生平几件大事、结尾（怎么走的、传给谁）
  const zhuanParas = (z) => [z.open, (z.mid || []).join(''), zhuanText({ ...z, open: '', mid: [] })].filter(Boolean).join('\n');
  const seenUpTo = (list, i, kind) => { const seen = new Set(); for (let k = 0; k < i; k++) rich(list[k], kind, seen); return seen; };
  const fxHtml = (fx) => Object.entries(fx || {}).filter(([k, v]) => v && NAME[k] && SHOW(k, v) !== 0).map(([k, v]) =>
    `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${v > 0 ? '+' : '−'}${Math.abs(k === 'x' ? Math.max(1, Math.round(Math.abs(v))) : SHOW(k, v))}</span>`).join(' ');
  // 亲手批精明省钱的那句，道心也亏一点（引擎 stingy：要事亏一到二，庶务亏一）。神识预览要算上
  const stingyD = (o, big) => { const f = o?.fx || {}; return o?.dao === 'jing' && f.l > 0 && !(f.d < 0) && !(f.p < 0) && !(f.m < 0) ? (big && f.l >= 6 ? 2 : 1) : 0; };
  const plusStingy = (fx, o, big) => { const n = stingyD(o, big); return n ? { ...fx, d: (fx.d || 0) - n } : fx; };
  const word = (k, v) => (k === 'm' ? fameWord(v) : k === 'd' ? heartWord(v) : '');
  // 四项见底门就散（引擎 zeroList / ZERO_KEYS）。快见底：弟子十人、灵石五十、名声十、道心二十五以下，数字标红
  const lowOf = (k, v) => (k === 'p' && v <= 10) || (k === 'd' && v <= 25) || (k === 'l' && v <= 5) || (k === 'm' && v <= 10);
  const zeroLine = (z) => `${z.name}见底：${z.left > 0 ? '明年' : '今年'}年底前补回，不然门就散`;
  // 到期那个年底之前还有几季（连眼下这一季）
  const zeroSeasons = (z) => Math.max(1, z.left * 4 + (4 - (run.season || 0)));
  const unit = (k) => (k === 'p' ? ' 人' : '');
  const short = (who) => T(who).split(' · ')[0];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ meta, run })); } catch (e) { /* 存不了就算了 */ }
  }
  function load(data) {
    let d = data && data.meta ? data : null;
    if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; } }
    if (d && d.meta) { const m = { ...newMeta(), ...d.meta }; if (d.meta.relicV == null) delete m.relicV; meta = fixMeta(m); if (d.meta.skyOff === undefined) meta.skyOff = SKY_OFF; run = fixRun(d.run || null); if (d.meta.arc === undefined && meta) fixOldArcs(run, meta, DECK, HEIRS); }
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
    setScrollSeason(run.season);
    setScrollMeta(meta);
    const R = realm(run);
    // 两行：上面是谁，下面是第几年；窄屏也不会把年份挤成省略号
    $('reign').innerHTML = `<small class="rn">${esc(genName(run.gen))}${run.heir.name ? ' ' + esc(run.heir.name) : ''}</small><span class="ry">在位第${cn(year(run))}年</span>`;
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
    $('xrate').textContent = run.x >= 100 ? '圆满' : `至多${perYearTxt('x', X.perYear)}${X.years ? ` · 约${cnQ(X.years)}年满` : ''}`;
    $('xbox').title = statTip('x', info.x);
    const left = R.life - run.age;
    // 渡劫再败折寿可能折过寿限（作者定再败不死），这一年还活着、年底才走：别写“还剩负几年”
    const lifeTxt = left <= 0 ? '寿元已尽，撑不过今年了' : founderLocked(run) && run.x >= 100 ? `修为到顶。这一代不得飞升，寿元还剩${cnQ(left)}年` : run.x >= 100 ? `修为圆满。寿元还剩${cnQ(left)}年` : left <= 10 ? `寿元只剩${cnQ(left)}年了` : '';
    // 灵石、名声、道心见了底：顶上那一格标红、写“限今年底”（360 宽一格只放得下四个字），下面再写一行要做什么、不做会怎样（不弹窗，不挡路）
    const zl = zeroList(run);
    const zk = Object.fromEntries(zl.map((z) => [z.k, z]));
    $('fore').innerHTML = [esc(lifeTxt), ...zl.map((z) => `<span class="zf">${esc(zeroLine(z))}</span>`)].filter(Boolean).join('<br>');
    $('fore').classList.toggle('late', left <= 10);
    $('vals').innerHTML = METERS.map(({ key: k, name }) => {
      const v = run.v[k];
      const d = before ? SHOW(k, v) - SHOW(k, before[k]) : 0;
      const z = zk[k];
      const low = !z && lowOf(k, v);
      const py = info[k].perYear;
      const pc = Math.abs(SHOWF(k, py)) < 0.05 ? 'z' : py > 0 ? 'p' : 'n';
      const second = z ? `<em class="py zw">${z.left > 0 ? '限明年底' : '限今年底'}</em>`
        : `<span class="vn">${name}</span>${k === 'd' && pc === 'z' ? `<em class="py z">${word(k, v).replace(/^道心/, '')}</em>` : `<em class="py ${pc}">${perYearTxt(k, py)}</em>`}`;
      const tip = (z ? zeroLine(z) + '\n' : '') + statTip(k, info[k]);
      return `<button type="button" class="val${z ? ' zero' : low ? ' low' : ''}" data-act="stat" data-stat="${k}" title="${esc(tip)}"${z ? ` aria-label="${esc(`${name}0，${zeroLine(z)}`)}"` : ''}><img class="vi" src="${VAL_ICON[k]}" alt=""><span class="vt"><b>${SHOW(k, v)}</b>${d ? `<i class="${d > 0 ? 'p' : 'n'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</span><span class="vs">${second}</span></button>`;
    }).join('');
    $('more').innerHTML = `${topDao(run) ? `<span><img class="mi" src="${DAO_ICON[topDao(run)]}" alt="">为人${DAO_NAME[topDao(run)]}</span>` : ''}${fengOf(meta) ? `<span><img class="mi" src="${DAO_ICON[fengOf(meta)] || DAO_ICON.ren}" alt="">门风${FENG_NAME[fengOf(meta)]}</span>` : ''}<button class="link bag" data-act="bag"><img class="mi" src="${art('act-8')}" alt="">背包${run.pills ? ` · 丹${cn(run.pills)}` : ''} ›</button><button class="link" data-act="steward">执事${esc(T(run.steward?.name || ''))} · ${stewardWord(run)}${powWord(run) ? ' · ' + powWord(run) : ''} ›</button><button class="link" data-act="chron">门史 ›</button><button class="link" data-act="roster">弟子名册 ›</button>`;
  }

  // ---------- 各个画面 ----------
  function setView(html, foot = '') {
    $('play').classList.toggle('on-desk', html.includes('class="stack"'));
    $('view').innerHTML = html;
    $('foot').innerHTML = foot;
    $('view').scrollTop = 0;
    $('play').scrollTop = 0;
  }
  // 帖子一屏放不下（字多、底下压着三四句批语）：收起配图，让正文不用翻就读完
  const fitCard = (card) => {
    if (!card || card.classList.contains('result') || !card.querySelector('.ill')) return;
    const v = $('view'), cs = getComputedStyle(v), kids = [...v.children];
    const excess = () => kids.reduce((a, k) => a + k.offsetHeight, 0) + (parseFloat(cs.rowGap) || 0) * (kids.length - 1) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) - v.clientHeight;
    // 差一点：配图压矮；差得多：收起配图；还放不下，字再小一号
    const ex = excess();
    if (ex <= 1) return;
    const ill = card.querySelector('.ill');
    if (ill.offsetHeight - ex >= 40) { ill.style.height = `${ill.offsetHeight - Math.ceil(ex)}px`; return; }
    card.classList.add('tight');
    if (excess() > 1) card.classList.add('tight2');
  };
  const enter = () => {
    const card = $('card');
    fitCard(card);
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
  const firstLine = (t) => { const m = flatText(T(t)).trim().match(/^[^。！？]+[。！？]?/); const x = m ? m[0] : T(t); return x.length > 30 ? x.slice(0, 29) + '…' : x; };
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
    return `<p class="flow"><span class="fh">${head}</span>${items.map(([k, v]) => `<span class="${v > 0 ? 'p' : 'n'}">${k}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join('')}<span class="net ${net >= 0 ? 'p' : 'n'}">合计${net >= 0 ? '+' : '−'}${Math.abs(net)}${left != null && left < 6 ? `，库里只够${cnQ(Math.max(0, left))}季` : ''}</span></p>`;
  };
  const gainTxt = (g) => (g >= 1 ? '+' + Math.round(g) : g > 0 ? '+' + g.toFixed(1) : '+0');
  // 道心对修炼的影响，用道心那栏同一个词说（原来写“道心不稳”，那栏却显示“平稳”，盲玩 2026-12-20）
  const dMulNote = (s) => {
    const k = dMul(s), w = heartWord(s.v.d).replace(/^道心/, ''), z = '零一二三四五六七八九十';
    if (k < 0.95) return `<small class="warn">（道心${w}，修炼慢${z[Math.round((1 - k) * 10)]}成）</small>`;
    if (k > 1.05) return `<small>（道心${w}，修炼快${z[Math.round((k - 1) * 10)]}成）</small>`;
    return '';
  };

  // 缘起：伏笔帖写几年前批了什么；接着日常事来的写 cause
  const agoTxt = (y) => (y >= 1 ? `${cnQ(y)}年前` : '今年早些时候');
  // page：帖子页顶上那行已经写了大事、江湖大事、第几回，这里不再写一遍
  function causeHtml(c, page = false) {
    const out = [], cls = 'cause';
    if (!page) {
      if (c.quest) out.push(`<span class="${cls} big">${esc(c.quest.name)}${c.quest.step === 'round' ? ` · 第${cn(c.quest.i + 1)}场` : ''}</span>`);
      if (c.arc) out.push(`<span class="${cls}">${esc(c.arc.name)} · ${esc(c.arc.text)}</span>`);
      if (c.old?.world) out.push(`<span class="${cls} big">江湖又起</span>`);
      else if (c.world) out.push(`<span class="${cls} big">江湖大事</span>`);
    }
    if (c.old && !c.old.world) out.push(`<span class="${cls} old">旧事重提：${esc(c.old.by)}那年批了“${esc(T(c.old.label))}”</span>`);
    const e = c.origin || (echoOf(run, c) && { ...echoOf(run, c), by: echoOf(run, c).mine ? '你' : '师父' });
    if (e) out.push(`<span class="${cls}">缘起：${agoTxt(e.years)}，${esc(e.by)}批了“${esc(T(e.label))}”</span>`);
    else if (c.cause) out.push(`<span class="${cls}">缘起：${esc(T(c.cause))}</span>`);
    return out.join('');
  }

  // 到点才说的规矩：每条只在头一回碰上的那一季显示
  const tipKey = () => `${run.gen}.${run.turn}.${run.season}`;
  function tipOnce(k, cond) {
    const t = meta.tips || (meta.tips = {});
    if (t[k]) return t[k] === tipKey();
    if (!cond) return false;
    t[k] = tipKey();
    return true;
  }
  const TIPS = {
    d40: '道心跌破四十：心不静，修炼慢下来，弟子也走得多。到零又在年底前补不回来，门就散。亲手批的事最养道心，也最伤道心。',
    life10: '寿元不到十年了。修为不满渡不了劫；临终要从名册里挑人接班，平时多带带你想传的人。',
    x100: '修为满了。每年开春，执事会来问你闭不闭关：闭关那几年，门里全交给他，出关就渡劫。',
    quest: '顶上那行是这一代的大事。三样准备各有几成把握，平时每个选择都在给它攒本钱。',
    yr2: '执事替你批过的事，季末交代里都有。不想管的庶务尽管交出去，省下的工夫变成修为。',
  };
  function tipsHtml() {
    const on = [
      tipOnce('d40', run.v.d < 40) && 'd40',
      tipOnce('life10', lifeLeft(run) <= 10) && 'life10',
      tipOnce('x100', run.x >= 100) && 'x100',
      tipOnce('quest', !!questView(run, meta, HEIRS)) && 'quest',
      tipOnce('yr2', run.turn >= 1) && 'yr2',
    ].filter(Boolean);
    return on.map((k) => `<p class="note tip">${esc(TIPS[k])}</p>`).join('');
  }
  const senseTip = () => (run.sense > 0 && tipOnce('sense', true) ? `<p class="tip sense-tip">神识：看清来人没说出口的心思，和每句批语的后果。用一次少一次，每年开春回一次。</p>` : '');
  const MARK_TXT = { 恩: (w) => `${w}欠青崖一个人情`, 怨: (w) => `${w}记恨上了`, 诺: (w) => `答应了${w}，日后要兑现` };
  const willHtml = () => {
    const g = (run.goals || []).find((x) => x.will);
    if (!g) return '';
    const left = g.years - run.turn;
    const tail = left > 0 ? `还有${cnQ(left)}年` : '今年到期';
    const st = g.done ? '做到了' : g.failed ? '没守住' : g.kind === 'keep' ? `守到期满 · ${tail}` : tail;
    const gl = !g.done && !g.failed ? willText(g) : '';
    return `<p class="will-line"><img class="mi" src="art/svg/will.svg" alt=""><b>师父遗命</b>${esc(g.name)}<span class="dim"> · ${st}</span>${gl ? `<small class="will-gl">${esc(gl)}</small>` : ''}</p>`;
  };

  // 大目标（2026-12-22）：一直挂在案头顶上，写还有几年、三样各有几成把握；点开看每样怎么涨
  const cheng = (p) => (p < 0.08 ? '不到一成' : `${cnQ(Math.min(9, Math.round(p * 10)))}成`);
  const dueTxt = (left) => (left > 1 ? `还有${cnQ(left)}年` : left === 1 ? '明年就到' : '就在今年');
  const questHtml = () => {
    const Q = questView(run, meta, HEIRS);
    if (!Q) return '';
    return `<p class="will-line"><img class="mi" src="${art('act-6')}" alt=""><b>大事</b>${esc(Q.name)}<span class="dim"> · ${dueTxt(Q.left)}</span><button class="link" data-act="quest">怎么准备 ›</button><small class="will-gl">眼下的把握：${Q.pillars.map((x) => `${x.name}${cheng(x.odds)}`).join('，')}</small></p>`;
  };
  function openQuest() {
    const Q = questView(run, meta, HEIRS);
    if (!Q) return;
    $('st-h').textContent = `${Q.name} · ${dueTxt(Q.left)}`;
    $('st-body').innerHTML = `<p class="note">到期那年开春连打三场，一场看一样。过两场赢，过一场险胜，一场没过就输。</p>
      ${Q.pillars.map((x, i) => `<p class="yb-h">第${cn(i + 1)}场看${esc(x.name)} · ${cheng(x.odds)}把握</p><ul class="sfx"><li>${esc(x.now)}</li><li>${esc(x.tip)}</li>${x.pts ? `<li>先前的准备：把握${x.pts > 0 ? '+' : '−'}${Math.abs(Math.round(x.pts * x.per * 100))}%</li>` : ''}</ul>`).join('')}
      <p class="note">${Q.old ? '这是前任手里定下的事。' : ''}要是你没等到那年，这件事传给下一任掌门。</p>`;
    $('stat').hidden = false;
    $('st-close').focus({ preventScroll: true });
  }

  // ---------- 案头 ----------
  // 要事的签：开年、修为、江湖、大事（大目标）、弟子（主线），其余是要事
  const storyTag = (c, ny) => (ny ? ['开年', 'k-ny'] : c.id === 'ask' ? ['修为', 'k-ask'] : c.quest ? ['大事', 'k-quest'] : c.arc ? ['弟子', 'k-arc'] : c.world ? ['江湖', 'k-world'] : ['要事', 'k-story']);
  function viewDesk() {
    const items = run.desk;
    const done = items.filter((it) => it.done).length;
    const left = items.length - done;
    const g = seasonGain();
    const storyHtml = (it, i) => {
      const c = it.card;
      const [tag, cls] = storyTag(c, it.ny);
      const face = faceFor(castCard(c)) || (special(c) ? null : faceOf(T(c.who), moodOfText(c.text)));
      const pic = face ? `<img class="face" src="${face}" alt="" loading="lazy">` : c.act && ACT_ICON[c.act] ? `<img class="aicon" src="${ACT_ICON[c.act]}" alt="">` : `<img class="thumb" src="${cardArt(c)}" alt="" loading="lazy">`;
      if (it.done) return `<div class="tie done ${cls}"><span class="tg">${tag}</span><span class="tt">${esc(T(c.brief || short(c.who)))}</span><span class="mark">${it.done.by === 'you' ? '你批' : `${esc(stew())}批`}：${esc(T(it.done.label))}</span></div>`;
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
      const badge = ch.isEsc ? '拖大了' : ch.due ? '急' : ch.backOf ? '回头' : ch.feng ? '门风' : '';
      const ic = `<img class="ci" src="${CAT_ICON[cat]}" alt="">`;
      if (it.done) {
        const by = it.done.by === 'you' ? '你批' : it.done.pre ? `${stew()}先批了` : `${stew()}批`;
        return `<button class="crow done ${cls}${it.done.pre ? ' pre' : ''}" data-act="seen" data-i="${i}">${ic}<span class="cn">${CAT[cat]}</span><span class="ct">${esc(T(ch.text))}<small><b>${esc(by)}</b>：${esc(T(it.done.label))}</small></span><span class="chev">›</span></button>`;
      }
      return `<button class="crow ${cls}${ch.due || ch.isEsc ? ' due' : ''}" data-act="chore" data-i="${i}">${ic}<span class="cn">${CAT[cat]}</span><span class="ct">${badge ? `<em>${badge}</em>` : ''}${esc(T(ch.text))}<small>${esc(T(ch.who))}</small></span><span class="chev">›</span></button>`;
    };
    const st = run.steward || {};
    // 已批的排到后面（盲玩：已批的夹在没批的中间，两次点错、重开旧结果）；i 仍是 run.desk 里的下标
    const ordered = items.map((it, i) => [it, i]).sort((a, b) => (a[0].done ? 1 : 0) - (b[0].done ? 1 : 0));
    const xb = run.xianbi ? `<p class="xianbi">${rich(run.xianbi, 'xianbi')}</p>` : '';
    setView(`${mountain(run,meta)}${xb}${questHtml()}${willHtml()}${tipsHtml()}<div class="stack"><p class="stack-h"><span class="ln"></span><img class="flower" src="${SEASON_ICON[run.season]}" alt=""><b>案头</b><span class="ln"></span><span class="cnt">${done}/${items.length}</span></p>${run.turn === 0 && run.season === 0 && takeNote(run) ? `<p class="split-note">${esc(takeNote(run))}</p>` : ''}
      <div class="desk">${ordered.filter(([it]) => it.k === 'story').map(([it, i]) => storyHtml(it, i)).join('')}</div>
      <div class="desk chores">${ordered.filter(([it]) => it.k === 'chore').map(([it, i], n, arr) => (it.done && (n === 0 || !arr[n - 1][0].done) && n > 0 ? '<p class="done-h">已批的 · 点开能回看结果</p>' : '') + choreHtml(it, i)).join('')}${run.small?.n ? `<p class="done-h">还有小事${cnQ(run.small.n)}件，季末${esc(stew())}照例办。</p>` : ''}</div>
      <p class="stack-f"><span>执事 · ${esc(stew())}</span><span>${run.x >= 100 && !founderLocked(run) ? `修为圆满，${run.desk.some((it) => it.card?.id === 'ask' && !it.done) ? '' : '开春'}可闭关渡劫` : `本季修为 <b>${gainTxt(g)}</b>${dMulNote(run)}`}</span></p>${flowHtml(seasonFlow(run, meta), '本季开销')}</div>
      ${items.some((it) => it.done?.pre) ? `<p class="note warn">执事${esc(stew())}${powWord(run)}，有${cnQ(items.filter((it) => it.done?.pre).length)}件庶务没等你过目，就先批了。亲手批的越多，他的威望越低。</p>` : ''}
      <p class="note">亲手批一件，就少修炼一分。交给执事的，省下的工夫都变成修为；执事也越办越熟，你闭关时门里更稳。可他照自己的脾气办。眼下的执事是${esc(T(st.name || ''))}，${esc(STEWARD_DAO[st.dao] || '')}。<button class="link" data-act="steward">换执事 ›</button></p>`,
    (() => {
      const must = items.filter((it) => it.k === 'story' && !it.done).length;
      if (must) return `<button class="go wide" id="endseason" disabled>还有${cnQ(must)}件要事，要你亲自批</button>`;
      return `<button class="go wide" id="endseason" data-act="endseason">${left ? `其余庶务交执事${esc(stew())}` : '这一季批完'} · ${run.x >= 100 ? '修为圆满' : `修为 ${gainTxt(g)}`}</button>`;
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
        ${ch.origin ? `<span class="cause">缘起：${agoTxt(ch.origin.years)}，${esc(ch.origin.by)}批了“${esc(T(ch.origin.label))}”</span>` : ''}
        <p class="gist">${esc(T(ch.text))}</p>
        <div class="text">${rich(ch.scene || ch.text, 'chore')}</div>
        ${run.revealed && ch.heart ? `<p class="heart">神识一扫：${rich(ch.heart, 'heart')}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts${ch.opts.length > 2 ? ' many' : ''}">${ch.opts.map((o, k) => `<button id="opt-${k}" class="opt" data-act="copt" data-side="${k}"><span class="lab">${esc(T(o.label))}${o.mark ? `<span class="smk wide mk-${o.mark}" title="记进人情账">${MARK_WORD[o.mark] || o.mark}</span>` : ''}${drains(run, choreFx(o)).includes('p') ? '<span class="risk risk-end">绝路</span>' : ''}</span>${run.revealed ? `<span class="fx">${fxHtml(choreFx(o)) || '没什么变化'}</span>` : ''}${optNote(o, true)}</button>`).join('')}</nav>
     <div class="tools"><button class="tool" data-act="cback"><img class="ti" src="${art('dao-14')}" alt="">放回</button><button id="sense" class="tool" data-act="csense" ${run.sense <= 0 || run.revealed || !ch.heart ? 'disabled' : ''} ><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button><span class="hint" id="hint">选一句批语</span><button id="seal" class="tool seal-btn" data-act="cseal" disabled>落印</button></div>${senseTip()}`);
    armed = null;
    enter();
  }
  // 庶务亲批的预览：和 sealChore 一样，一季里庶务养道心最多 CHORE_D_MAX 点，精明省钱的那句再亏一点
  const choreFx = (o) => {
    const f = { ...choreFx0(run, run.desk?.[run.choreIdx]?.ch, o) };
    if (f.d > 0) f.d = Math.min(f.d, Math.max(0, CHORE_D_MAX - (run.choreDGain || 0)));
    return plusStingy(f, o, false);
  };
  function viewChoreResult() {
    const it = run.desk[run.choreIdx];
    const d = it.done;
    if (soundedLast !== d) { soundedLast = d; audio.sfx(d.by === 'you' || !d.by ? 'plain' : 'page'); }
    const o = it.ch.opts.find((x) => x.label === d.label);
    const mk = o?.mark && MARK_TXT[o.mark] ? `<p class="mark-note mk-${o.mark}"><b>${o.mark}</b>记下了：${esc(T(MARK_TXT[o.mark](o.of || it.ch.markWho || short(it.ch.who))))}</p>` : '';
    setView(`<p class="sub2">${SEASONS[run.season]} · ${CAT[it.ch.cat] || '庶务'}</p>${backHtml({ pic: choreArt(it.ch), who: it.ch.who, text: `${it.ch.text}。${it.ch.scene && it.ch.scene !== it.ch.text ? it.ch.scene : ''}`, label: d.label, after: d.res, moved: d.moved, chore: true }, mk)}`,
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
    $('hint').innerHTML = '再点一次<wbr>落印';
    $('hint').classList.add('armed');
    $('seal').classList.add('armed');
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
      return `${head}<p class="cl"><span class="dim">第${cn(e.y)}年 · ${cn(e.a)}岁</span>　${rich(e.t, 'heart')}</p>`;
    }).join('') : '<p class="note">过完第一年，门史上就有字了。</p>';
    const bsum = Object.keys(BLD).reduce((a, k) => a + bldLv(meta, k), 0);
    const zs = (meta.zhuan || []).slice().reverse().filter((z) => zhuanText(z));
    const zHtml = zs.length ? `<p class="yb-h zhuan-h">历代列传 <small>${cnQ(zs.length)}篇 · 点开一代读</small></p>${zs.map((z, i) => `<details class="zhuan-d"${i === 0 ? ' open' : ''}><summary>第${cn(z.g)}代 · ${esc(T(z.name))}${ENDINGS[z.end]?.title ? ` · ${esc(ENDINGS[z.end].title)}` : ''}</summary><div class="zt">${rich(zhuanParas(z), 'zhuan')}</div></details>`).join('')}` : '';
    $('c-body').innerHTML = `${zHtml}<img class="growth" src="${growthArt(run?.v?.p ?? 30, bsum)}" alt=""><p class="yb-h">门风</p>${fengHtml}<p class="yb-h">门里的屋子</p>${bHtml}<img class="chron-art" src="${art('legacy-5')}" alt=""><p class="yb-h">编年</p>${cHtml}`;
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
  const leftTxt = (n) => (n > 0 ? `寿元还剩${cnQ(n)}年` : '寿元已尽');
  // 渡劫输了赔什么，动手前说清楚（盲玩：折寿十年、修为掉回两成，事先没说）
  const hurtTxt = () => { const a = !!run.flags.jie_hurt; return `三关过两关就成。只过一关：重伤，折寿${cnQ(HURT_YEARS[a ? 1 : 0])}年，修为跌回${a ? 10 : 20}，道心−${a ? 15 : 10}。三关全没过：道消，这一代到此为止。`; };
  function prepHtml() {
    const p = prepState(run, meta, HEIRS);
    const up = run.realm === REALMS.length - 1, mk = up ? skyMarks(run) : [];
    const yrs = optKeys(run.card).map((k) => optOf(run.card, k).retreat || 0).filter(Boolean).sort((a, b) => a - b)
      .map((n) => ({ n, real: questCut(run, meta, n)?.years ?? n })).filter((x) => x.real < lifeLeft(run)); // 会死在里面的年数不写把握
    const li = (ok, t, ic) => `<p><img class="mi" src="${art(ic)}" alt=""><b class="${ok ? 'ok' : 'no'}">${ok ? '成' : '缺'}</b>${t}</p>`;
    return `<div class="prep">
      ${li(p.heart, `道心 ${run.v.d}，心魔那关要${HEART_OK}以上才稳`, 'base-4')}
      ${li(p.pill, p.pill ? `破境丹${cnQ(run.pills)}颗，天雷那关用得上` : `没有破境丹，天雷那关凶险（一炉${pillCost(meta, run) * 10}灵石）`, 'act-8')}
      ${li(p.guard, p.guard ? `${esc(p.guardName)}护法，外魔那关有人挡` : '没有亲近的弟子护法，外魔那关没人挡', 'base-2')}
      <p class="dim">${yrs.length ? `三关都走稳路：闭${yrs.map(({ n, real }) => `${cnQ(n)}年${real < n ? `（实闭${cnQ(real)}年）` : ''}${PCT(trialChance(run, p, retreatBonus(real), DECK, meta))}`).join('，')}` : '寿元撑不到出关'}${up && yrs.length ? `（这几个数没算天时：${SKY_TXT}）` : ''}。稳路每关要花库里灵石的一成不到（现在约${safeCost(run) * 10}）；走险路把握低一大截。${leftTxt(realm(run).life - run.age)}。</p>
      <p class="dim">${hurtTxt()}</p>
      <p class="dim">闭关那几年，帖子全交${esc(stew())}代批，要事压到出关。他只挑稳妥的批，库里多半有得剩，名声和弟子多半要少一点。</p>
      ${up ? `<p class="dim"><img class="mi" src="art/svg/sky-${skyAt(absYear(run), skyOf(run)).id}.svg" alt="">${esc(skyLine(run))}${mk.length ? `石壁上前人刻着：上回天净起头在${cnQ(mk[0])}年前${mk[1] ? `，再上回在${cnQ(mk[1])}年前` : ''}。` : ''}${esc(SKY_HINT_TXT)}</p>` : ''}
    </div>`;
  }
  function senseHtml(side) {
    const o = outcomes(run, side);
    const op = optOf(run.card, side);
    const ok = run.card?.trial === undefined ? plusStingy(o.ok, op, true) : o.ok;
    const a = run.card?.arc, more = `${op.wish && a ? `<br>离${esc(a.name)}想要的${op.wish > 0 ? '近一步' : '远一步'}` : ''}${op.prep ? `<br>${prepTxt(op.prep)}` : ''}`;
    if (!o.bad) return (fxHtml(ok) || (op.retreat ? '' : '没什么变化')) + more;
    return `${PCT(o.odds)}：${fxHtml(ok) || '无'}<br>砸了：${fxHtml(o.bad) || '无'}${more}`;
  }
  // 准备点：哪一样的把握涨了、跌了
  const prepTxt = (prep) => Object.entries(prep || {}).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? 'p' : 'n'}">${PILLARS[k].name}把握${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * PREP_PT * 100))}%</span>`).join(' ');
  // 这一闭关，寿元不够，会死在石室里
  const diesIn = (o) => !!o.retreat && (questCut(run, meta, o.retreat)?.years ?? o.retreat) >= lifeLeft(run);
  // 批语底下常驻的一行说明（不用神识也看得到）：闭关几年、修屋子有什么用、险和绝路是什么意思
  function optNote(o, chore = false) {
    const t = [];
    if (o.retreat) {
      // 2026-12-22：寿元不够直接说；撞上大目标到期，到那年开春就叫你出关
      const left = lifeLeft(run), cut = questCut(run, meta, o.retreat), n = cut ? cut.years : o.retreat;
      const cost = `花${retreatCost(run) * n * 10}灵石`;
      if (n >= left) t.push(`<b class="n">寿元只剩${cnQ(Math.max(0, left))}年，你会死在里面</b>`);
      else t.push(`出关时${cn(run.age + n)}岁，寿元还剩${cnQ(left - n)}年 · ${cost}`);
      if (cut && n < left) t.push(`${n > 1 ? `${cnQ(n)}年后，` : '明年'}${esc(cut.name)}就到，${esc(stew())}会叫你出关`);
    }
    // 批下去会见底的，直接说（门散、见底不该是闷声来的）
    if (!o.retreat && !(o.end && !chore)) for (const k of drains(run, chore ? choreFx(o) : plusStingy(okFx(run, run.card, o), o, true))) t.push(`<b class="n">${k === 'p' ? '门里就没人了，门派当场散' : `${NAME[k]}见底，${zeroDue(run) > run.turn ? '明年' : '今年'}年底前补不回来，门就散`}</b>`);
    if (o.up && BLD[o.up]) t.push(`修好后：${esc(BLD[o.up].desc)}`);
    if (!chore && o.end && o.end !== 'up') t.push('批了这句，这一代就到此为止');
    else if (!chore && o.qk) { if (!run.revealed) t.push(`${PCT(questOdds(run, o.qk, o.bold))}过这一场${o.bold ? '，成了赚得多' : ''}`); }
    else if (!chore && run.card?.quest?.step === 'round') t.push(o.win ? '一定过这一场，代价大；三场只能用一回' : '这一场认输');
    else if (!chore && isRisky(o) && !run.revealed) t.push('险：可能办砸，砸了要赔（神识能看赔多少）');
    return t.map((x) => `<span class="fx onote">${x}</span>`).join('');
  }
  // 要事分页：text 是第一页，pages 是后面几页；最后一页才出批语
  const cardPages = (c) => [c.text, ...(Array.isArray(c.pages) ? c.pages : [])].filter((x) => x != null && x !== '');
  // 书信：抬头、正文、落款
  function letterHtml(L, body, first, last) {
    return `<div class="letter">${first && L.to ? `<p class="l-to">${rich(L.to, 'letter')}：</p>` : ''}${body}${last && L.from ? `<p class="l-from">${rich(L.from, 'letter')}</p>` : ''}</div>`;
  }
  // 渡劫标题：三道过两道就成，照现在过了几道直说还差什么
  const trialHead = (step, safe) => {
    const need = 2 - safe, left = 3 - step;
    if (step === 0) return '过两道就成，全没过道消';
    if (need > left) return '前两道都没过，成不了了；这道过了能保住命';
    if (need === 1) return step === 2 ? '这一道过了就成' : '已过一道，再过一道就成';
    return '头一道没过，剩下两道都得过';
  };
  const pageDots = (i, n) => (n > 1 ? `<p class="pgdots" aria-label="第${i + 1}页，共${n}页">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : k < i ? 'past' : ''}"></i>`).join('')}</p>` : '');
  function viewCard() {
    noteItem(run.card?.id);
    encounter(castCard(run.card));
    const c = run.card;
    const trial = c.trial !== undefined;
    const keys = optKeys(c);
    const pages = cardPages(c);
    const pg = Math.min(run.pg || 0, pages.length - 1);
    const lastPg = pg >= pages.length - 1;
    const body = `<div class="text">${rich(pages[pg], c.letter ? 'body' : 'text', seenUpTo(pages, pg, c.letter ? 'body' : 'text'))}</div>`;
    const top = trial
      ? `<p class="sub2">渡劫 · 第${cn(c.trial + 1)}道劫 · ${trialHead(c.trial, run.trial.safe)}${['', run.trial.prep?.pill ? ' · 你服下了破境丹' : run.trial.prep?.kept ? ' · 破境丹留着没服' : ' · 身上没有破境丹', run.trial.prep?.guard ? ' · 有弟子护法' : ''][c.trial] || ''}</p>`
      : c.quest ? `<p class="sub2">${SEASONS[run.season]} · ${esc(c.quest.name)}${c.quest.step === 'round' ? ` · 第${cn(c.quest.i + 1)}场看${esc(c.quest.pillar)} · ${c.quest.i === 0 ? '三场过两场算赢' : meta.quest?.wins ? `已过${cnQ(meta.quest.wins)}场` : '一场还没过'}` : ''}</p>`
      : `<p class="sub2">${SEASONS[run.season]} · ${c.arc ? `${esc(c.arc.name)} · ${esc(c.arc.text)}` : c.old?.world ? '江湖又起' : c.world ? '江湖大事' : '要事'}</p>`;
    // 渡劫：每句批语都明说是稳路还是险路、几成把握、花多少
    // 把握 = 这句批语本身办不办得成 × 这一关扛不扛得住
    const trialLine = (o, k) => {
      const tp = run.trial.prep || {}, tb = run.trial.bonus || 0, i = run.trial.step;
      const p = (o.fail ? outcomes(run, k).odds : 1) * (o.safe ? stepOdds(run, tp, i, tb) : riskOdds(run, tp, i, tb));
      // 引擎先扣批语本身的灵石，再按剩下的库存算稳路的钱，这里照同样顺序算
      const l1 = Math.min(999, Math.max(0, run.v.l + (scaled(run, o.fx || {}).l || 0)));
      const spend = run.v.l - l1 + (o.safe ? safeCost({ v: { l: l1 } }) : 0);
      const more = [spend > 0 ? `<span class="n">灵石−${spend * 10}</span>` : spend < 0 ? `<span class="p">灵石+${-spend * 10}</span>` : '', o.safe ? '' : `过关<span class="p">道心+${RISK_D}</span>`].filter(Boolean).join(' ');
      return `${PCT(p).replace('大约', '')}${more ? ' · ' + more : ''}`;
    };
    const opt = (k) => {
      const o = optOf(c, k);
      const tag = trial ? `<span class="${o.safe ? 'risk risk-safe' : 'risk'}">${o.safe ? '稳' : '险'}</span>` : (o.end && o.end !== 'up') || diesIn(o) || drains(run, okFx(run, c, o)).includes('p') ? '<span class="risk risk-end">绝路</span>' : isRisky(o) ? '<span class="risk">险</span>' : '';
      const fx = trial ? `<span class="fx">${trialLine(o, k)}</span>` : run.revealed ? `<span class="fx">${senseHtml(k)}</span>` : '';
      return `<button id="opt-${k}" class="opt" data-act="opt" data-side="${k}"><span class="lab">${esc(T(o.label))}${tag}</span>${fx}${trial ? '' : optNote(o)}</button>`;
    };
    setView(`${top}
      <article class="card enter${trial ? ' trial' : ''}${c.letter ? ' is-letter' : ''}${pages.length > 1 ? ' paged' : ''}" id="card">
        ${illHtml(cardArt(c), trial ? null : faceOf(T(c.who), moodOfText(c.text)))}
        <p class="who${trial ? '' : ` ${storyTag(c, c.newyear)[1]}`}" id="who"><span class="tg">${trial ? '渡劫' : c.letter ? '书信' : storyTag(c, c.newyear)[0]}</span>${esc(T(c.who))}${actors(castCard(c)).length ? `<button type="button" class="rw-card" aria-haspopup="dialog">${faceFor(castCard(c)) ? `<img alt="" src="${faceFor(castCard(c))}">` : ''}人物志</button>` : ''}</p>
        ${pg === 0 ? causeHtml(c, true) : ''}
        ${c.letter ? letterHtml(c.letter, body, pg === 0, lastPg) : body}
        ${pageDots(pg, pages.length)}
        ${lastPg && c.id === 'ask' ? prepHtml() : ''}
        ${lastPg && run.revealed && c.heart ? `<p class="heart">神识一扫：${rich(c.heart, 'heart')}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    !lastPg ? `<button class="go wide" id="pgnext" data-act="pgnext">往下看 <small>${pg + 1}/${pages.length}</small></button>${trial || c.part ? '' : `<div class="tools"><button class="tool" data-act="back"><img class="ti" src="${art('dao-14')}" alt="">放回</button></div>`}`
    : `<nav class="opts${keys.length > 2 ? ' many' : ''}">${keys.map(opt).join('')}</nav>
     <div class="tools">${trial || c.part ? '' : `<button class="tool" data-act="back"><img class="ti" src="${art('dao-14')}" alt="">放回</button>`}<button id="sense" class="tool" data-act="sense" ${run.sense <= 0 || run.revealed ? 'disabled' : ''} ><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button><span class="hint" id="hint">${trial ? '稳路花钱，险路把握低' : '选一句批语'}</span><button id="seal" class="tool seal-btn" data-act="seal" disabled>落印</button></div>${senseTip()}`);
    armed = null;
    enter();
  }

  function arm(side) {
    if (busy || !optOf(run.card, side)) return;
    armed = side;
    $('pi').textContent = T(optOf(run.card, side).label);
    for (const k of optKeys(run.card)) $('opt-' + k).classList.toggle('on', k === side);
    $('seal').disabled = false;
    $('hint').innerHTML = '再点一次<wbr>落印';
    $('hint').classList.add('armed');
    $('seal').classList.add('armed');
  }

  function commit() {
    if (busy || !armed) return;
    const side = armed;
    busy = true;
    $('stamp').className = 'stamp on';
    $('seal').disabled = true;
    setTimeout(() => {
      const before = { ...run.v };
      const illustrated = special(run.card);
      choose(run, side, rng, meta, HEIRS);
      if (illustrated && run.last) run.last.pic = illustrated.src;
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; drawTop(before); viewResult(); }, 320);
    }, 420);
  }

  // 帖子翻过来：后来怎么样了
  const KIND_SEE = { fight: '修为', talk: '名声', money: '灵石', people: '弟子多少', mind: '道心' }; // 办砸了，说清楚这种事看哪一项
  function illHtml(src, face, small = false) {
    if (!src && !face) return '';
    const plate = byPicture.get(src);
    const label = plate ? ` data-plate="${plate.id}" data-caption="${esc(plate.series + ' · ' + plate.title)}"` : '';
    return `<figure${label} class="ill${small ? ' small' : ''}">${src ? `<img class="sc" src="${src}" alt="">` : ''}${face ? `<img class="fc" src="${face}" alt="">` : ''}</figure>`;
  }
  // 后果分页：after 写成数组的，一页一页看（page 是第几页）；最后一页才出数值变化
  function backHtml(last, extra = '', page = 0) {
    const verdict = last.failed ? '败' : last.risky || (last.trial && last.rolled) ? '成' : '';
    const t = last.taught;
    const pre = [last.text, ...(Array.isArray(last.pages) ? last.pages : [])].filter(Boolean);
    const orig = last.text ? `<div class="orig" hidden>${(() => { const seen = new Set(); return pre.map((x) => `<div class="text">${rich(x, 'text', seen)}</div>`).join(''); })()}</div>` : '';
    const ap = pagesOf(last.after || '这件事就这么定了。');
    const i = Math.min(page, ap.length - 1);
    const end = i >= ap.length - 1;
    const mood = moodOf(last.moved, last.failed);
    const txt = rich(ap[i], 'after', seenUpTo(ap, i, 'after'), { tail: end }); // 末句单独成段只在最后一页
    const nTs = (txt.match(/ts-s/g) || []).length; // 逐句淡入几句：数值变化等字出完再出
    return `<article class="card result enter${last.failed ? ' failed' : ''}${last.trial ? ' trial' : ''}" id="card">
        ${illHtml(last.pic, faceOf(T(last.who), mood), true)}
        <p class="who" data-verdict="${verdict}">${esc(T(last.who))}${orig ? '<button class="flip" data-act="flip" aria-label="翻回去看前情">前情 ↺</button>' : ''}</p>${orig}
        <p class="pi">${esc(T(last.label))}</p>
        <div class="text">${txt}</div>
        ${pageDots(i, ap.length)}
        ${end ? `<p class="moved" style="--d:${Math.min(6, nTs * 0.6 + 0.2).toFixed(1)}s">${fxHtml(last.moved)}${t ? ` <span class="p">${esc(t.name)}修为 ${Math.floor(t.x0)} → ${Math.floor(t.x1)}</span>` : ''}</p>
        ${last.failed && last.odds ? `<p class="dim">原有${cheng(last.odds)}把握${KIND_SEE[last.kind] ? `，这种事看${KIND_SEE[last.kind]}` : ''}。</p>` : ''}${extra}` : ''}
      </article>`;
  }
  // 弟子主线、大目标批完以后多写一条（样子同庶务的“记下了”）
  function heartHtml(h) {
    if (!h) return '';
    const row = (b, x, cls = '') => `<p class="mark-note${cls}"><b>${b}</b>${x}</p>`;
    const out = [];
    if (h.wish) out.push(row('心愿', `离${esc(h.name)}想要的${h.wish > 0 ? '近' : '远'}了一步。`, h.wish > 0 ? ' mk-恩' : ' mk-怨'));
    if (h.end) out.push(row('结局', `${esc(h.name)}：${esc(h.end)}`));
    if (h.prep) out.push(row('准备', prepTxt(h.prep)));
    if (h.round) out.push(row(`第${cn(h.round)}场`, `${h.ok ? '过了' : '没过'}。${h.last ? { win: `三场过了${cnQ(h.wins)}场，赢了。`, mid: '三场只过了一场，险胜。', lose: '三场都没过，输了。' }[h.r] : ''}`, h.ok ? ' mk-恩' : ' mk-怨'));
    if (h.legacy) out.push(row('余泽', `${esc(h.legacy.name)}：${esc(h.legacy.line)}${h.legacy.same ? `（跟“${esc(h.legacy.same)}”是同一样好处，不叠加${h.legacy.more ? `，往后多续${cnQ(h.legacy.more)}年` : ''}）` : ''}`, ' mk-恩'));
    return out.join('');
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
    const nx = nextCard(run, DECK, meta);
    const btn = run.over ? '……' : run.trial ? '下一道劫' : last.trial ? '出关' : run.retreatPending ? '进石室' : nx ? '往下看' : '回到案头';
    const ap = pagesOf(last.after || ' ');
    const lpg = Math.min(run.lpg || 0, ap.length - 1);
    const endPg = lpg >= ap.length - 1;
    // 渡劫三关只过一关：人活着，但重伤折寿，说清楚掉了什么
    const hurt = last.trial && !run.trial && run.news?.type === 'hurt' && !run.over;
    const again = hurt && run.x <= 10;
    const hurtBox = hurt ? `<div class="prep"><p><b class="no">伤</b>你活下来了，可伤得${again ? '比上回更重' : '不轻'}。</p>
        <p class="dim">寿元 <b class="no">−${HURT_YEARS[again ? 1 : 0]}年</b>（${realm(run).life - run.age > 0 ? `还剩${cnQ(realm(run).life - run.age)}年` : '折过了寿限，撑不过今年'}） · 修为跌回 ${run.x} · 道心 −${again ? 15 : 10}</p>
        <p class="dim">养好了还能再闭关渡劫；${again ? '再这样败一回，伤还是这么重' : '同一境界再败一回，伤得更重'}，三关全没过就是道消。</p></div>` : '';
    setView(`<p class="sub2">${last.trial ? '渡劫' : SEASONS[run.season]}${hurt ? ` · <b class="hurt">没成，人还活着，折寿${cnQ(HURT_YEARS[again ? 1 : 0])}年</b>` : ''}</p>${backHtml({ ...last, pic: last.pic || picFor(last) }, hurtBox + heartHtml(last.heart), lpg)}`,
      endPg ? `<button class="go wide${nx ? ' chain' : ''}" id="goon" data-act="goon">${btn}</button>` : `<button class="go wide" id="lpgnext" data-act="lpgnext">往下看 <small>${lpg + 1}/${ap.length}</small></button>`);
    enter();
    ($('goon') || $('lpgnext')).focus({ preventScroll: true });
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
    // 没摆上案头的小事：合成一行，想看是哪些再点开
    const S = run.small?.done;
    const small = S ? `<div class="lrow"><img class="li" src="${CAT_ICON.rule}" alt=""><p class="lw">小事<span>　${cnQ(run.small.n)}件</span></p>
        <div class="lr"><b>${esc(stew())}照例办了</b>　${fxHtml(S.moved) || '没什么变化'}
        <details class="bag-more"><summary>是哪些小事</summary><ul class="sfx">${S.rows.map((r) => `<li>${esc(T(r.text))}：${esc(T(r.label))}</li>`).join('')}</ul></details></div></div>` : '';
    const winter = run.season === 3;
    const L = run.log;
    let tail = '', laterTop = '';
    if (winter && L) {
      const lines = [`${L.why?.l || ''}${L.why?.p ? '，' + L.why.p : ''}。`, ...L.notes.filter((t) => t !== L.warn), ...(L.legacy?.list.some((e) => e.k !== 'l' && e.k !== 'p') ? [`余泽：${L.legacy.list.filter((e) => e.k !== 'l' && e.k !== 'p').map((e) => `${e.name}（${NAME[e.k]}+${SHOW(e.k, e.v)}）`).join('、')}。`] : [])];
      // 回响（几年前那件事冒出来）放在交代页最上面，一打开就看见
      laterTop = (L.warn ? `<div class="year-later warn"><p class="yb-h">弟子在走</p><div class="later">${rich(L.warn, 'heart')}</div></div>` : '')
        + ((L.later || []).length ? `<div class="year-later"><p class="yb-h">几年后</p>${L.later.map((t) => `<div class="later">${rich(t, 'later')}</div>`).join('')}</div>` : '');
      tail = `<div class="year-back"><p class="yb-h">在位第${cn(year(run) - 1)}年 · 年终</p>${lines.map((t) => `<p>${rich(t, 'heart')}</p>`).join('')}
        <p class="trio small">${deltaRow(L.before, L.after || run.seasonBefore)}</p></div>`;
    }
    const sx = run.seasonX ? `<span class="gain">修为 +${run.seasonX >= 1 ? Math.round(run.seasonX) : run.seasonX.toFixed(1)}</span>` : '';
    const XP = run.xParts;
    const f1 = (v) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
    const xline = XP ? `<p class="xparts">修为：这一季能修 <b class="p">+${f1(XP.full)}</b>${XP.free ? `；第一年亲批${cnQ(XP.mine)}件，<b>不扣</b>` : XP.lost > 0.05 ? `；亲批${cnQ(XP.mine)}件 <b class="n">−${f1(XP.lost)}</b>` : XP.mine ? `；亲批${cnQ(XP.mine)}件` : '；全交执事'}${run.x >= 100 ? '（已圆满）' : ''}</p>` : '';
    setView(`<p class="sub2">${SEASONS[run.season]} · 这一季${sx}</p>
      <article class="card result ledger enter" id="card">${illHtml(art('season-' + (run.season + 1)), null, true)}<p class="who"><img class="wi" src="${art('base-6')}" alt="">${SEASONS[run.season]} · 交代</p>${laterTop}${rows}${small}
        ${xline}${run.flowLast ? flowHtml(Object.fromEntries(Object.entries(run.flowLast).map(([k, v]) => [k, v / 10])), '这一季的账') : ''}${run.flowShort ? `<p class="warn">发不出月例，走了${cnQ(run.flowShort)}个弟子。</p>` : ''}
        ${winter ? '' : `<p class="trio small">${deltaRow(run.seasonBefore, { ...run.v, x: run.x })}</p>`}${tail}</article>`,
    `<button class="go wide" data-act="nextseason">${run.over ? '……' : winter ? '过年' : `入${SEASONS[run.season + 1]}`}</button>`);
    enter();
  }

  // 出关清单只留要紧的：有名有姓的人、突破、出丹；寻常岔子已经算在数里
  // 执事年底交账、“门里只剩几人”是当年的数，出关时已经过时（盲玩：写“只剩十人”，数值栏是七人），不列；人数另起一句按出关时的算
  const keyNotes = (notes) => [...new Set(notes)].filter((t) => /突破|破境丹|下山去了。$|走了|过世|坐化|寿尽/.test(t) && !/有两个弟子|几个弟子|饿得|门里只剩|年底来交账/.test(t)).slice(-3);
  const outOdds = (eat) => eatOdds(run, meta, HEIRS, eat, run.out.bonus, DECK);
  function outPrep() {
    const p = prepState(run, meta, HEIRS), keep = !!run.out.keepPill;
    const can = !p.pill && run.v.l >= pillCost(meta, run);
    // 服丹先扣丹毒，心魔那关按扣过的道心算
    const heartOk = p.pill && !keep ? run.v.d - PILL_TOX >= HEART_OK : p.heart;
    return `<p class="yb-h"><img class="mi lg" src="art/svg/realm-${run.realm}.svg" alt="">修为圆满，出关便渡劫</p>
      <p class="dim">道心${heartOk ? '够了' : p.heart ? `刚够，服丹扣掉${PILL_TOX}点就不够了` : '不够'} ·${p.pill ? (keep ? `破境丹留着不服（天雷那关没丹）` : `服破境丹（天雷那关用，丹毒道心−${PILL_TOX}）`) : '没有破境丹'} · ${p.guard ? `${esc(T(p.guardName))}护法` : '没人护法'} · 三关都走稳路${PCT(outOdds(!keep))}，每关约花${safeCost(run) * 10}灵石</p>
      ${p.pill ? `<p class="dim">服丹${PCT(outOdds(true))}，不服${PCT(outOdds(false))}。不服的话丹留着，下回渡劫再用${run.realm < REALMS.length - 1 ? '（越往后劫越难，飞升那一劫最要紧）' : ''}。</p>
      <button class="go small" data-act="outeat">${keep ? '改主意，这回服丹' : '这回不服，丹留着'}</button>` : ''}
      ${run.out.sky ? `<p class="dim"><img class="mi" src="art/svg/sky-${skyAt(absYear(run), skyOf(run)).id}.svg" alt="">出关这一年天象·${skyAt(absYear(run), skyOf(run)).name}：${esc(skyAt(absYear(run), skyOf(run)).say)}${run.out.sky === 'jing' ? `天时帮了你一把，每关多${chengTxt(SKY_GOOD)}把握，上面的数已经算进去了。` : run.out.sky === 'hou' ? `天时不帮你，每关少${chengTxt(SKY_BAD)}把握，上面的数已经算进去了。` : '天时不加不减。'}</p>` : ''}
      ${canWaitSky(run, meta) ? `<p class="dim">也可以压着修为，在石室里再等一年，明年再看天：耗一年寿数（${leftTxt(realm(run).life - run.age)}），花约${retreatCost(run) * 10}灵石。明年是什么天，自己算。</p>` : ''}
      ${can ? `<button class="go small" data-act="outpill">先开一炉破境丹（${pillCost(meta, run) * 10}灵石）</button>` : ''}`;
  }
  // 出关：这几年执事替你办了什么
  function viewOut() {
    const R = run.out;
    const li = (t) => `<p>${rich(t, 'heart')}</p>`;
    setView(`<p class="sub2">出关 · ${cnQ(R.from)}岁 → ${cnQ(run.age)}岁</p>
      <article class="card result ledger enter" id="card">
        ${illHtml(art(R.trial ? 'realm-3' : 'trial-1'), null, true)}
        <p class="who">你闭关这${cnQ(R.years)}年</p>
        ${(() => {
          const ask = (R.asked || R.base || R.want) + (R.waited || 0), pre = R.years < ask ? `本想闭关${cnQ(ask)}年。` : '';
          if (run.over === 'old') return li(`${pre}到第${cn(R.years)}年，寿元尽了，石室的门再没打开。`);
          if (!run.over && R.cutBy && R.years >= R.want) return li(`${pre}到第${cn(R.years)}年，${R.cutBy}的日子到了，${stew()}敲开石室，请你出关。`);
          return R.years < R.want ? li(`本想闭关${cnQ(ask)}年，没到日子就出来了。`) : '';
        })()}
        ${li(`${stew()}替你批了 ${R.count} 件事。`)}
        ${R.waited ? li(`出关那年天时不好，你压着修为在石室里多等了${cnQ(R.waited)}年。`) : ''}
        <p class="trio small">${deltaRow(R.before, R.after)}</p>
        ${R.after.p < R.before.p ? li(`这些年走了${cnQ(R.before.p - R.after.p)}个弟子，门里还剩${cnQ(R.after.p)}人。`) : ''}
        ${(R.later || []).map((t) => `<div class="later">${rich(t, 'later')}</div>`).join('')}
        ${(R.big || []).map(li).join('')}${keyNotes(R.notes.filter((t) => !(R.big || []).includes(t))).map(li).join('')}
        ${R.kept.length && !run.over ? li(`压着${cnQ(R.kept.length)}件要事，等你出关再批。`) : ''}
        ${R.trial ? outPrep() : ''}
      </article>`,
    `${!run.over && canWaitSky(run, meta) ? '<button class="go" data-act="waitsky">再等一年</button>' : ''}<button class="go wide" data-act="leaveout">${run.over ? '……' : R.trial ? `渡劫（${PCT(outOdds(!R.keepPill))}）` : '回到案头'}</button>`);
    enter();
  }

  // 主角弟子：想要什么（还没露出来的写一句苗头）、结局、你和他之间的几件事
  function wishHtml(A) {
    if (!A) return '';
    return `${A.end ? `<div>结局：<b>${esc(A.end)}</b></div>` : A.want ? `<div>想要：<b>${esc(A.want)}</b></div>` : A.hint ? `<div class="dim">${esc(A.hint)}</div>` : ''}${A.log.map((e) => `<p class="ds">${e.when}，${esc(T(e.brief))}：${esc(e.by)}批了“${esc(T(e.label))}”</p>`).join('')}`;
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
        <div>和你：<b class="${tieCls}">${tieWord(d.tie)}</b>${nl >= 3 ? ` <small class="dim">· ${cnQ(nl)}年没带了</small>` : ''}</div>
        ${wishHtml(arcInfo(run, meta, d.id, DECK))}
        <p class="ds">${esc(d.desc)}</p>
      </div>`;
    }).join('') : '<p class="note">门里眼下没有能接班的弟子。外门弟子里会有人站出来。</p>';
    // 山下人情：人情账，最多八笔
    const bk = bookList(run, meta, 8);
    const KW = { 恩: '欠青崖的情', 怨: '记着青崖的仇', 诺: '青崖答应过的事' };
    $('r-book').innerHTML = `<p class="yb-h">山下人情</p>${bk.length ? bk.map((e) => `<p class="brow-b mk-${e.kind}"><span class="smk mk-${e.kind}">${e.kind}</span><span class="bw"><b>${esc(T(e.who))}</b> · ${KW[e.kind]}${e.was ? '（本是诺，拖成了怨）' : ''}<small class="dim">${agoTxt(e.years)}，${esc(e.by)}批了“${esc(T(e.label))}”</small></span></p>`).join('')
      : '<p class="note">账上还没有人。庶务里带“恩、怨、诺”小印的批语，会在这里记一笔；过几年，人会带着这笔账回来。</p>'}${(meta.book || []).length > bk.length ? `<p class="dim">还有${cnQ(meta.book.length - bk.length)}笔小账没列。</p>` : ''}<p class="dim">满三十年没回来的，就算了了；答应的事拖过十五年，会变成怨。</p>`;
    $('roster').hidden = false;
    $('r-close').focus({ preventScroll: true });
  }
  $('r-close').addEventListener('click', () => { $('roster').hidden = true; });
  $('roster').addEventListener('click', (e) => { if (e.target.id === 'roster') $('roster').hidden = true; });

  // 顶上的数字：点开看每年进出、眼下的好处坏处
  const UNIT = { l: '灵石', p: '人', m: '', d: '', x: '' };
  // 弟子：今年到现在实际走了谁、来了谁、为什么（盲玩：“我什么都没干，人就一直掉”）。
  // 引擎逐笔记在 run.log.pEv（{ label, n, by: 'you' | 'stew' }，批事带来的进出）和 run.log.pw（按原因，月例发不出等）；
  // 学成下山、人心惶惶这些年底才结，结之前不列
  const PW_NAME = { short: '欠发月例', rec: '拜师', yu: '余泽', turn: '学成、年老下山', panic: '人少心慌', loose: '无人管束', mis: '出岔子' };
  function soFar() {
    const L = run.log || {};
    const cut = (t) => { const s = T(String(t || '')); return s.length > 12 ? s.slice(0, 11) + '…' : s; };
    const rows = new Map();
    for (const e of L.pEv || []) {
      if (!e || !e.n) continue;
      const name = `${e.by === 'stew' ? esc(stew()) + '批' : '你批'}「${esc(cut(e.label))}」`;
      rows.set(name, (rows.get(name) || 0) + e.n);
    }
    for (const [k, n] of Object.entries(L.pw || {})) if (n && PW_NAME[k]) rows.set(PW_NAME[k], (rows.get(PW_NAME[k]) || 0) + n);
    const list = [...rows].filter(([, n]) => n).sort((a, b) => a[1] - b[1]);
    const body = list.length
      ? list.map(([name, n]) => `<p class="srow"><span>${name}</span><b class="${n > 0 ? 'p' : 'n'}">${signed(n)} 人</b></p>`).join('')
      : '<p class="srow"><span>暂无</span><b>±0</b></p>';
    // 拜师、学成下山年底才结，下面“年底预计”就是这一笔，这里不再另写说明（作者 2026-12-21：要简洁直接）
    return `<p class="yb-h">今年已变动</p><div class="srows">${body}</div>`;
  }
  function openStat(k) {
    const I = statInfo(run, meta, HEIRS)[k];
    const w = word(k, run.v[k]);
    $('st-h').innerHTML = k === 'x' ? `<img class="mi lg" src="art/svg/realm-${run.realm}.svg" alt="">${realm(run).name} ${I.now}/100` : `${NAME[k]} ${SHOW(k, I.now)}${w ? ' · ' + w : ''}`;
    const row = (name, v, cls = '') => { const n = SHOWF(k, v); return `<p class="srow${cls}"><span>${esc(name)}</span><b class="${n > 0 ? 'p' : n < 0 ? 'n' : ''}">${signed(n)}${UNIT[k] ? ' ' + UNIT[k] : ''}</b></p>`; };
    const flow = I.parts.length
      ? I.parts.map((r) => row(r.name, r.perYear)).join('') + (I.parts.length > 1 ? row('合计', I.perYear, ' tot') : '')
      : `<p class="srow"><span>${esc(I.none || '不自行涨落')}</span><b>±0</b></p>`;
    const more = k === 'x' ? (founderLocked(run) ? (run.x >= 100 ? '修为已满，本代无劫可渡。' : '') : run.x >= 100 ? '修为圆满，可闭关渡劫。' : I.years ? `约${cnQ(I.years)}年修满。` : '')
      : k === 'p' || k === 'l' ? '按现状估算，批语、意外另计。' : '';
    const z = zeroList(run).find((x) => x.k === k);
    // 第一行：见底了写期限；快见底写一句轻的
    const top = z ? `<div class="year-later warn zero-top"><p class="yb-h">${NAME[k]}见底</p><p class="zt-line">期限：${z.left > 0 ? '明年' : '今年'}年底，剩${cnQ(zeroSeasons(z))}季（含本季）。逾期门派散。</p></div>`
      : k !== 'x' && lowOf(k, run.v[k]) ? `<div class="year-later zero-top"><p class="yb-h">将要见底</p><p class="zt-line">${k === 'p' ? '降至0：门派当场散' : '降至0且年底未补回：门派散'}</p></div>` : '';
    $('st-body').innerHTML = `${top}${k === 'p' ? soFar() : ''}<p class="yb-h">${k === 'p' ? '年底预计' : k === 'l' ? '每年收支' : '每年变化'}</p><div class="srows">${flow}</div>${more ? `<p class="note">${more}</p>` : ''}
      <p class="yb-h">当前影响</p><ul class="sfx">${I.effects.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <p class="note"><b>来源：</b>${esc(I.how)}</p>`;
    $('stat').hidden = false;
    $('st-close').focus({ preventScroll: true });
  }
  // 背包：破境丹、传家之物
  function openBag() {
    const B = bagInfo(run, meta, HEIRS, DECK);
    $('st-h').textContent = '背包';
    const relics = B.relics.length
      ? B.relics.map((r) => `<div class="item"><p class="it">${objectPic(r.id) || `<img class="mi lg" src="art/svg/relic-${r.id}.svg" alt="">`}<b>${esc(r.name)}</b><span class="dim">传家之物</span></p><p class="ds">${esc(r.desc)}</p><ul class="sfx">${r.effects.map((e) => `<li>${esc(e)}</li>`).join('')}${(r.bad || []).map((e) => `<li class="n">代价：${esc(e)}</li>`).join('')}${r.old ? '<li class="dim">老东西老规矩，不带代价</li>' : ''}</ul></div>`).join('')
      : '<p class="note">还没有。每一代掌门临终，能留下一样东西传下去。</p>';
    // 破境丹只先说两句要紧的（盲玩：一屏百分比太密），其余规矩收进“细则”
    const pp = prepState(run, meta, HEIRS);
    const tW = trialChance(run, { ...pp, pill: true }, 0, DECK, meta), tN = trialChance(run, { ...pp, pill: false }, 0, DECK, meta);
    $('st-body').innerHTML = `<div class="item"><p class="it">${objectPic('pill') || `<img class="mi" src="${art('act-8')}" alt="">`}<b>破境丹</b><span class="cnt">${cnQ(B.pill.n)}颗</span></p>
      <ul class="sfx"><li>渡劫时服一颗，天雷那一关更稳；丹毒伤道心，出关时可以选留着不服。</li><li>照眼下去渡劫：有丹${PCT(tW)}，没丹${PCT(tN)}。</li></ul>
      <details class="bag-more"><summary>细则</summary><ul class="sfx">${B.pill.effects.slice(2).map((e) => `<li>${esc(e)}</li>`).join('')}</ul></details>
      <p class="ds">炼一炉${B.pill.cost * 10}灵石（库里现有${run.v.l * 10}）。炼丹的帖子、出关渡劫前都能开炉。</p></div>
      <p class="yb-h">传家之物</p>${relics}<button class="qy-vault qv-link" data-group="2">翻阅百物志</button>`;
    $('stat').hidden = false;
    $('st-close').focus({ preventScroll: true });
  }
  $('st-close').addEventListener('click', () => { $('stat').hidden = true; });
  $('stat').addEventListener('click', (e) => { if (e.target.id === 'stat') $('stat').hidden = true; });
  // 每个弹窗：标题栏右上角一枚“×”，点空处也能合上（都走底下那颗“合上/不换了”）
  document.querySelectorAll('.sheet').forEach((sh) => {
    const close = sh.querySelector('.sheet-box > button.ghost:last-child');
    const head = sh.querySelector('.sheet-box > .headline');
    if (!close || !head) return;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'sheet-x'; x.textContent = '×'; x.setAttribute('aria-label', close.textContent.trim() || '合上');
    x.addEventListener('click', () => close.click());
    head.append(x);
    if (sh.id === 'steward') sh.addEventListener('click', (e) => { if (e.target === sh) close.click(); });
  });

  // ---------- 点哪里 ----------
  const ACT_SFX = { pgnext: 'page', lpgnext: 'page', story: 'open', chore: 'open', seen: 'open', cseal: 'seal', seal: 'seal', csense: 'sense', sense: 'sense', cback: 'back', back: 'back', cdone: 'tap', endseason: 'season', outpill: 'pill', leaveout: 'tap', waitsky: 'tap', roster: 'page', chron: 'page', steward: 'page', stat: 'page', bag: 'page', quest: 'page', flip: 'page', pickst: 'seal' };
  function actSound(b) {
    const a = b.dataset.act;
    if (a === 'opt' || a === 'copt') return audio.sfx(armed === b.dataset.side ? 'seal' : 'arm');
    if (a === 'nextseason') return audio.sfx(run?.season === 3 ? 'year' : 'season');
    if (a === 'goon') return audio.sfx(run?.retreatPending ? 'retreat' : run?.trial ? 'thunder' : 'tap');
    if (ACT_SFX[a]) audio.sfx(ACT_SFX[a]);
  }
  function act(b) {
    const a = b.dataset.act;
    if (!busy || ['roster', 'steward', 'flip', 'chron', 'stat', 'bag', 'quest'].includes(a)) actSound(b);
    if (a === 'stat') return openStat(b.dataset.stat);
    if (a === 'bag') return openBag();
    if (a === 'quest') return openQuest();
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
    if (a === 'outeat') { if (run.out) { run.out.keepPill = !run.out.keepPill; save(); return viewOut(); } return; }
    if (a === 'outpill') { if (buyPill(run, meta)) { save(); drawTop(); return viewOut(); } return; }
    if (a === 'waitsky') { waitSky(run, DECK, meta, HEIRS, rng); save(); drawTop(); return render(); }
    if (a === 'leaveout') {
      if (run.over) return finish();
      leaveRetreat(run, DECK, meta, HEIRS, rng);
      save();
      return render();
    }
    if (a === 'pgnext') { if (run.card) { run.pg = (run.pg || 0) + 1; save(); viewCard(); $('card').classList.remove('enter'); } return; }
    if (a === 'lpgnext') { if (run.last) { run.lpg = (run.lpg || 0) + 1; save(); viewResult(); $('card').classList.remove('enter'); } return; }
    if (a === 'opt') { const s = b.dataset.side; return armed === s ? commit() : arm(s); }
    if (a === 'seal') return commit();
    if (a === 'sense') { if (useSense(run)) { save(); const s = armed; viewCard(); $('card').classList.remove('enter'); if (s) arm(s); } return; }
    if (a === 'goon') {
      if (run.over) return finish();
      const before = { ...run.v };
      if (run.trial) { nextTrial(run, DECK, meta, rng); save(); return render(); }
      if (run.last?.trial) { run.last = null; startYear(run, DECK, meta, HEIRS, rng); save(); return render(); }
      if (run.retreatPending) { run.last = null; retreat(run, DECK, meta, HEIRS, rng); save(); return render(before); }
      // 连场：看完后果，接着出下一张
      if (chainNext(run, DECK, meta)) { save(); return render(before); }
      backToDesk(run);
      save();
      return render(before);
    }
  }
  $('play').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    // 后果逐句淡入：点一下帖子，剩下的字一下全出来
    const card = e.target.closest('#card');
    if (card && !b) card.classList.add('ts-all');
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
    // 主角弟子：传位那页写他想要什么、你和他之间的几件事（这一代的都带上，下面出“没选上的人”那几句）
    for (const c of cands) { const A = c.outer ? null : arcInfo(run, meta, c.id, DECK); if (A) c.arc = A; }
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

  // 列传：这一代的传（结局页）；门史里翻历代
  const zhuanOf = (g) => (meta.zhuan || []).filter((z) => z.g === g).pop();
  function zhuanHtml(g) {
    const z = zhuanOf(g);
    const t = zhuanText(z);
    if (!t) return '';
    const tp = zhuanParas(z);
    return `<div class="done zhuan"><span class="tag"><img class="mi" src="${art('base-7')}" alt="">列传</span><div class="zt">${rich(tp, 'zhuan')}</div></div>`;
  }

  // 换代分几屏：0 结局与生平 → 1 你走后 → 2 留一样东西 → 3 传位 → 4 确认 → 5 遗命与交接 → 接掌门令
  // 和你亲不亲，接手那天见分晓（引擎 newReign：关系不到“敬重”或外人接手，弟子再走约一成半；关系也算进道心，见“道心稳/浮”）
  const tieFx = (c) => ((c.aff ?? 0) >= 1 ? '人心服，接手时不会多走弟子' : '人心不服，接手时弟子再走约一成半');
  const tieCls = (c) => ((c.aff ?? 0) >= 1 ? 'p' : 'n');
  const P = () => meta.pending;
  function endStep() {
    const p = P();
    if (!p) return 0;
    if (p.step == null) p.step = 0;
    return p.step;
  }
  // 临终话：从生平里挑分量最重的一件
  function lastWord(h) {
    const e = (h.life || []).filter((x) => x.brief || x.label).sort((a, b) => b.w - a.w)[0];
    if (!e) return h.end === 'up' ? '你走得干净，什么也没交代，只回头看了一眼山门。' : '你最后什么也没交代，只是握了握那只手。';
    // 怎么走的，话就怎么起头：寿尽是临终，飞升、渡劫、入魔、被逐各不一样
    const LEAD = { old: '你临终只提了一件事', up: '飞升之前，你只交代了一件事', jie: '进石室渡劫之前，你只交代了一件事', mo: '心魔上来之前，你清醒着交代了一件事' };
    return `${(h.stone ? '进石室之前，你只交代了一件事' : LEAD[h.end]) || '你走之前，只交代了一件事'}：${cn(e.age)}岁那年，${esc(T(e.brief || (e.who ? e.who + '的事' : '')))}${e.label ? `，你批了“${esc(T(e.label))}”` : ''}。`;
  }
  // 四项见底各算一种散门：配图借断炊、门散的；“你走后”那句照怎么散的说
  const END_PIC = { 'san-l': 'l-0', 'san-m': 'san', 'san-d': 'san' };
  const SAN_LOST = {
    san: '最后一个弟子也下了山。',
    'san-l': '库里断了炊，月例发不出。最后一个弟子也下了山。',
    'san-m': '山下没人再认青崖这块牌子。最后一个弟子也下了山。',
    'san-d': '弟子们怕你，夜里收拾了东西。最后一个弟子也下了山。',
  };
  function goStep(n) { P().step = n; save(); showEnd(); }
  // 掌门令是不是你亲手给的：逼宫、众叛这些是被人拿走的，那天只写没选上的人做了什么
  const handOwn = () => ['old', 'jie', 'mo', 'up'].includes(meta.lastEnd);
  const handScene = (p, c) => {
    const take = c.outer || !handOwn() ? '' : takeText(c.id, c.aff);
    const pass = p.cands.filter((x) => x !== c && !x.outer).map((x) => passText(x.id, x.aff)).filter(Boolean);
    return [take || (pass.length && handOwn() ? `你把掌门令放到${c.name}手里。` : ''), pass.join('\n')].filter(Boolean);
  };
  const stepBtn = (n, label, cls = 'go wide') => `<button class="${cls}" data-step="${n}">${label}</button>`;
  function showEnd() {
    const last = meta.history[meta.history.length - 1];
    const step = endStep();
    if (step === 0) { audio.music(last.end === 'up' ? 'win' : 'end'); audio.sfx(last.end === 'up' ? 'rise' : 'death'); }
    const e = { ...(ENDINGS[last.end] || { title: '终', text: '' }) };
    if (last.stone && e.stone) e.text = e.stone; // 死在石室里：不写“在廊下晒太阳”
    $('end').classList.toggle('win', last.end === 'up');
    const who = genName(last.gen) + (last.name ? ' ' + last.name : '') + (last.dao ? ` · 人称“${DAO[last.dao]}掌门”` : '');
    const rc = meta.fallen ? [] : relicChoices(meta);
    const needRelic = rc.length && !last.left;
    const p = P();
    let html = '';
    if (step === 0) {
      html = `<img class="end-art" src="${endArt(last.stone ? 'stone' : END_PIC[last.end] || last.end)}" alt="">
        <p class="sub">${esc(who)}</p>
        <h2 class="seal-title${last.end === 'up' ? ' win' : ''}">${esc(e.title)}</h2>
        <p class="story">${esc(e.text).replace(/\n/g, '<br>')}</p>
        <p class="years">在位 ${last.years} 年 · ${REALMS[last.realm].name} · ${['up', 'r-0', 'r-100', 'm-0'].includes(last.end) || isSan(last.end) ? '时年' : '享年'}${cn(last.age)}</p>
        ${zhuanHtml(last.gen) || (last.life?.length ? `<div class="done"><span class="tag"><img class="mi" src="${art('base-7')}" alt="">生平</span>${lifeHtml(last)}</div>` : '')}
        ${stepBtn(1, '往后')}`;
    } else if (step === 1) {
      const lost = meta.lost || 0;
      const S = meta.sect || { l: 0, p: 0, m: 0 };
      // 只列这一代走的（盲玩：二十多年前走的人每次换代都列一遍）。旧存档没记哪一代走的，不列
      const gone = Object.entries(meta.dis || {}).filter(([id, d]) => d.gone && !d.dead && d.goneGen === last.gen && HEIRS[id]).map(([id]) => HEIRS[id].name);
      const lostTxt = isSan(last.end) ? SAN_LOST[last.end] || SAN_LOST.san : meta.fallen
        ? `你走后，又有${cnQ(lost)}个弟子下了山。剩下的人撑不起门户，青崖派就这么散了。`
        : lost ? `你走后，有${cnQ(lost)}个弟子下了山。${S.p < 20 ? `青崖只剩${cnQ(S.p)}人，再走几个，门就散了。` : ''}新掌门若和你不亲，还要再走一些。` : '你走后，门里没有人走。';
      const who = meta.fallen ? p?.sanWho || [] : [], LAST_GO = '最后一个弟子也下了山。', lead = who.length && lostTxt.endsWith(LAST_GO) ? lostTxt.slice(0, -LAST_GO.length) : lostTxt;
      html = `<img class="heirs-art" src="${art(meta.fallen ? 'growth-0' : 'legacy-2')}" alt="">
        <h3>你走后</h3>
        ${lead ? `<p class="story">${esc(lead)}</p>` : ''}
        ${meta.fallen ? '' : `<div class="trio after-sum"><span>库里 <b>${S.l * 10}</b> 灵石</span><span>弟子 <b>${S.p}</b> 人</span><span>名声 <b>${S.m}</b> · ${fameWord(S.m)}</span></div>`}
        ${who.length ? `<p class="story">${who.map((id) => esc(T(sanText(id)))).join('<br><br>')}</p>` : ''}${lead !== lostTxt ? `<p class="story">${LAST_GO}</p>` : ''}
        ${gone.length ? `<p class="note">这些年下了山的：${esc(gone.join('、'))}。</p>` : ''}
        ${meta.fallen ? `<button class="heir" data-new="1"><span class="nm">重立山门</span><span class="ds">另起一座青崖派，从头再来。前面这些掌门，只留在这张名录里。</span></button>` : stepBtn(needRelic ? 2 : 3, needRelic ? '留一样东西' : '立遗命')}`;
    } else if (step === 2) {
      // 每件写好处（绿）、代价（红）、适合什么局面（灰）；什么也不留也是一个选项（2026-12-18）
      const has = (meta.relics || []).filter((k) => RELICS[k]).map((k) => RELICS[k].name);
      const nb = noneBack(meta);
      const fx = (a, cls) => a.map((t) => `<span class="${cls}">${esc(t)}</span>`).join('');
      html = `<h3>留给下一代</h3><p class="note">留下的东西一代代传下去，好处和代价都传。${has.length ? `<br>已经传下来的：${esc(has.join('、'))}。` : ''}</p>
        <div class="relics rl">${rc.map((k) => { const R = relicInfo(k); return `<button class="relic" data-relic="${k}">${objectPic(k)}<span class="nm">${objectPic(k) ? '' : `<img class="mi lg" src="art/svg/relic-${k}.svg" alt="">`}${R.name}</span><span class="rfx">${fx(R.good, 'p')}${fx(R.bad.map((t) => '代价：' + t), 'n')}</span><span class="ds">适合：${esc(R.fit)}</span></button>`; }).join('')}
        <button class="relic none" data-relic="none"><span class="nm"><img class="mi lg" src="art/svg/relic-none.svg" alt="">什么也不留</span><span class="rfx">${nb ? `<span class="p">遗物散给要走的老弟子，追回${cnQ(nb)}人</span>` : ''}<span class="p">新掌门道心+${NONE_D}，不背前人的影子</span><span class="n">代价：这一代少传一件</span></span><span class="ds">适合：换代走人多、门快空了，或不想再背代价</span></button></div>`;
    } else if (step === 3) {
      const WORD = { l: ['多', '少'], p: ['多', '少'], m: ['高', '低'], d: ['稳', '浮'] };
      const list = p.cands.map((c, i) => {
        const fxTags = Object.entries(c.fx).filter(([k, v]) => WORD[k] && Math.abs(v) >= 4).map(([k, v]) => `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${WORD[k][v > 0 ? 0 : 1]}</span>`);
        const tags = [
          `<span>${cn(c.age)}岁</span>`,
          `<span>${REALMS[c.realm].name} ${Math.floor(c.x || 0)}</span>`,
          ...(fxTags.length ? [`<span class="hfx"><span class="hfx-h">接手时：</span>${fxTags.join('、')}</span>`] : []),
        ];
        tags.push(`<span class="htie">${c.title !== '外门弟子' ? `和你：${tieWord(c.aff)}${c.drop ? `（${esc(c.drop)}）` : ''} · ` : '外人接手 · '}<span class="${tieCls(c)}">${esc(tieFx(c))}</span></span>`);
        const fc = faceOf(c.name, c.age >= 55 ? 3 : null);
        return `<button class="heir${fc ? ' has-face' : ''}" data-i="${i}">${fc ? `<img class="dface" src="${fc}" alt="" loading="lazy">` : ''}<span class="nm">${esc(c.name)}</span><span class="tt">${esc(c.title)}</span>${c.why ? `<span class="why">为什么是${HEIRS[c.id]?.she ? '她' : '他'}：${esc(c.why)}</span>` : ''}<span class="ds">${esc(c.desc)}</span>${c.arc ? `${c.arc.end ? `<span class="why">结局：${esc(c.arc.end)}</span>` : ''}${c.arc.want ? `<span class="why">想要：${esc(c.arc.want)}</span>` : ''}${c.arc.log.map((e) => `<span class="ds">${e.when}，${esc(T(e.brief))}：${esc(e.by)}批了“${esc(T(e.label))}”</span>`).join('')}` : ''}<span class="tg">${tags.join('')}</span></button>`;
      }).join('');
      const out = (p.out || []).length ? `<p class="yb-h">未入遗命</p>${p.out.map((o) => `<p class="out-row"><b>${esc(o.name)}</b>　${esc(o.why)}</p>`).join('')}` : '';
      html = `<img class="heirs-art" src="${art('legacy-2')}" alt=""><h3>遗命 · 传位于</h3><p class="note">名册上的弟子都在这里。点一个人，再确认一次。</p><div class="heirs">${list}</div>${out}`;
    } else if (step === 4) {
      const c = p.cands[p.pick];
      html = `<h3>传位于${esc(c.name)}？</h3>
        <p class="story">${esc(c.name)}，${esc(c.title)}。${esc(c.why || c.desc)}。${c.title !== '外门弟子' ? `和你${tieWord(c.aff)}：` : '外人接手：'}${esc(tieFx(c))}。落选的内门弟子，往后和新掌门会有心结。</p>
        <div class="two">${stepBtn(3, '再想想', 'ghost')}${stepBtn(handScene(p, c).length ? 6 : 5, '传位')}</div>`;
    } else if (step === 6) {
      // 传位那天：选中的人怎么接，没选上的人那天做了什么（弟子主线，2026-12-22）
      const c = p.cands[p.pick];
      html = `<img class="heirs-art" src="${art('legacy-2')}" alt=""><h3>传位于${esc(c.name)}</h3>${handOwn() ? '<p class="note">这是你走之前的事。</p>' : ''}
        ${handScene(p, c).map((t) => `<p class="story">${esc(T(t)).replaceAll('\n', '<br>')}</p>`).join('')}
        ${stepBtn(5, '往后')}`;
    } else {
      const c = p.cands[p.pick];
      const H = handoverInfo(meta, CARDS_MOD.CARRY_SAY || {}, c.id);
      const wills = p.wills || [];
      const KW = { 恩: '欠青崖的情', 怨: '记着青崖的仇', 诺: '青崖答应过的事' };
      html = `<h3>交接</h3>
        <p class="note top-note">${esc(prevName(meta))}走了。往后青崖的帖子，由${esc(c.name)}来批。</p>
        <p class="story">${lastWord(last)}</p>
        ${wills.length ? `<p class="yb-h"><img class="mi" src="art/svg/will.svg" alt="">遗命</p><p class="note">挑一句。说出口的话，下一代要背着。</p><div class="heirs wills">${wills.map((w) => `<button class="heir will${p.will === w.id ? ' on' : ''}" data-will="${w.id}"><span class="nm">${esc(w.name)}</span><span class="ds">${esc(w.desc)}。</span>${w.gain ? `<span class="wgl">${esc(willText(w))}</span>` : '<span class="ds">做到了道心、名声都涨；没守住，老弟子不服，要走人。</span>'}</button>`).join('')}</div>` : ''}
        <p class="yb-h">交接清单</p>
        <div class="handover">
          ${H.book.length ? H.book.map((b) => `<p><span class="smk mk-${b.kind}">${b.kind}</span>${esc(T(b.who))} · ${KW[b.kind]}<small class="dim">（${agoTxt(b.years)}，“${esc(T(b.label))}”）</small>${b.next ? `<small class="bnext">${esc(T(b.next))}</small>` : ''}</p>`).join('') : '<p class="dim">山下没人欠青崖，青崖也不欠谁。</p>'}
          ${H.more ? `<p class="dim">还有${cnQ(H.more)}笔，在弟子名册的“山下人情”里。</p>` : ''}
          ${H.lines.map((t) => `<p>· ${esc(t)}</p>`).join('')}
          <p>· 账房的钥匙，在${esc(T(H.steward || '钱伯'))}手里。</p>
          ${H.sect ? `<p>· 家底：灵石${H.sect.l * 10}，弟子${H.sect.p}人，名声${H.sect.m}</p>` : ''}
        </div>
        <button class="go wide" data-step="take" ${wills.length && !p.will ? 'disabled' : ''}>${wills.length && !p.will ? '先挑一句遗命' : '接掌门令'}</button>`;
    }
    $('e-step').innerHTML = html;
    $('e-history').innerHTML = step === 0 ? historyHtml() : '';
    $('end').querySelector('.hist-h').hidden = step !== 0;
    show('end');
    $('end').scrollTop = 0;
  }

  $('end').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const p = P();
    if (b.dataset.new) { audio.sfx('seal'); meta = newMeta(); run = newReign(FIRST_HEIR, meta); return play(); }
    if (b.dataset.step === 'play') { audio.sfx('page'); return run ? play() : title(); }
    if (!p) return;
    if (b.dataset.relic) { audio.sfx('seal'); if (b.dataset.relic === 'none') leaveNothing(meta); else leaveRelic(meta, b.dataset.relic); return goStep(3); }
    if (b.dataset.will) { audio.sfx('arm'); p.will = b.dataset.will; save(); const y = $('end').scrollTop; showEnd(); $('end').scrollTop = y; return; }
    if (b.dataset.i != null && b.classList.contains('heir')) { audio.sfx('arm'); p.pick = Number(b.dataset.i); return goStep(4); }
    const st = b.dataset.step;
    if (st === 'take') {
      audio.sfx('seal');
      const took = handOwn() && handScene(p, p.cands[p.pick]).length > 0; // 传位那天已经亲手给过掌门令
      const c = handover(meta, p.pick, p.will);
      const scene = handoverScene(meta, c.name, c.id, took);
      run = newReign(c, meta);
      save();
      // 交接过场：新掌门跪接掌门令
      $('e-step').innerHTML = `<h3>接掌门令</h3><p class="story">${esc(T(scene))}</p><button class="go wide" data-step="play">开春</button>`;
      $('e-history').innerHTML = '';
      $('end').querySelector('.hist-h').hidden = true;
      $('end').scrollTop = 0;
      return;
    }
    if (st != null) { audio.sfx('page'); return goStep(Number(st)); }
  });

  // ---------- 键盘 ----------
  document.addEventListener('keydown', (e) => {
    if ($('play').hidden || document.querySelector('dialog[open]')) return;
    const open = ['stat', 'roster', 'chron', 'steward'].find((id) => !$(id).hidden);
    if (open) { if (e.key === 'Escape') $(open).hidden = true; return; }
    if (run?.card && !busy && $('pgnext') && ['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); return $('pgnext').click(); }
    if (run?.card && !busy && $('pgnext')) return;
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
