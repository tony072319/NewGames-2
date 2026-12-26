// 《掌门》快版的界面。画、声音、排版、图鉴都用原版的（../zhangmen/），这里只有几页是新的：
// 开场、案头、开年议事、挑宝贝、论剑会、过年一页、两屏传位。规则在 engine.js。
import './safe.js'; // 要排头一个
import { metBy } from './tuji.js'; // 图鉴按快版的来：要赶在 vault.js 前头
import { actors, encounter, faceFor, openPeople } from '../zhangmen/people.js';
import { openAtlas } from '../zhangmen/atlas.js';
import { openVault, noteItem } from '../zhangmen/vault.js';
import { openShrine } from '../zhangmen/shrine.js';
import { mountain } from '../zhangmen/mountain.js';
import { installFX } from '../zhangmen/qfx.js';
installFX();
import { special, byPicture, setScrollSeason, setScrollMeta } from '../zhangmen/scroll.js';
import { giftOf, doReal,
  METERS, REALMS, FIRST_HEIR, HEART_OK, DAO, SEASONS, BAO_MAX,
  newMeta, newReign, choose, startYear, goOn, shutDoor, openStory, sealChore, leaveRetreat, nextTrial, eatOdds, prepFor, optKeys, optOf, yiDone, canShut, shutFame,
  openChore, closeChore, scaled, deskGain, fengOf, FENG_NAME, BLD, bldLv, jingOf, canPay, payable, sellBack, chorePay, zeroCalm, SAN_OF, DEBT_MAX, DEBT_FLOOR,
  prepState, pawnOk, swapPawn, PAWN_L, trialChance, buyPill, pillCost, roster, useSense, outcomes, touches, isBigMove, isRisky, candidates, close, year, realm, lifeOf, lifeLeft,
  fameWord, heartWord, tieWord, tieLv, FAME_LOW, echoOf, statInfo, bagInfo, fixMeta, fixRun, bookList, handover, handoverScene, prevName,
  stepOdds, riskOdds, safeCost, RISK_D, RISK_LIFE, RISK_NEXT, nerveUps, fullKeys, HURT_YEARS, founderLocked, askWait, skyAt, skyOf, skyFx, SKY_OFF, absYear, SKY_GOOD, SKY_BAD, drains, zeroDue, okFx, choreFx as choreFx0, sanText,
  canPass, passOn, PASS_FROM, PASS_L, SECT_L, KEEP, keepAll,
  nextCard, chainNext, pagesOf, flatText, zhuanText, isSan, zeroList, takeBao, baoFull, hireGuest, fightNow, afterFight,
  CHORE_D_MAX, PAWN_BACK, seasonNet, PILLARS, PREP_PT, arcInfo, gladOf, questFull, questView, questOdds, takeText, passText, WARM, WARM_MAX, stands,
} from './engine.js';
import { SEATS, STRIKES, mySeat, seatLeft, seatDue, foeView, fighters, winP, powAt, powLine, lineOdds, bestLine, guestView, realmShort, basePow } from './seat.js';
import { SECTS, sectSay, KINDS } from './sects.js';
import { BAO, baoAny, baoSum } from './bao.js';
import { WORKS } from './works.js';
import { worksLeft, workCost, yishiMore } from './yishi.js';
import { DECK, CHORES } from './deck.js';
import { JING_PIC, YI_PIC, BAO_PIC, BI_PIC, KIND_PIC } from './look.js';
import { ENDINGS_K, HALF_K, HEART_SHORT } from './words.js';
import { ENDINGS, HEIRS as HEIRS0, OUTER } from '../zhangmen/cards.js';
// 选项上的人情账小章：只写一个“恩”字，盲玩以为是人名，改两个字（2026-12-20）
const MARK_WORD = { 恩: '记恩', 怨: '结怨', 诺: '许诺' };
import { audio } from '../zhangmen/audio.js';
import { playOpening, opSeen, warmOpening } from './opening.js';
import { nm, typeset } from './typeset.js';
import { setArtSeason, cardArt as cardArt0, choreArt, faceOf, moodOf, moodOfText, SEASON_ART, CAT_ICON, VAL_ICON, REALM_ICON, endArt, art, SEASON_ICON, ACT_ICON, BLD_ICON, growthArt } from '../zhangmen/art.js';
// 沈砚后来把账学会了：接手那页不再说他不会算账，少的一百灵石照“手松”说
const HEIRS = { ...HEIRS0, shen: { ...HEIRS0.shen, desc: '老成持重，弟子们服他；就是手松，外门缺什么都贴。' } };

{
  const KEY = 'qykuai.v1'; // 和原版的存档分开
  // 开过几局（重新开始也不清）：头一局照原来的，再开给一个号码，座次、谁先找上门都按号码打乱
  const again = () => { try { const n = Number(localStorage.getItem('qykuai.n')) || 0; localStorage.setItem('qykuai.n', n + 1); return n > 0 ? 1 + Math.floor(Math.random() * 1e6) : 0; } catch (e) { return 0; } };
  const cardArt = (c) => (c?.pic ? art(c.pic) : cardArt0(c)); // 快版自己的帖子（cards.js）写了配图就用那张
  const $ = (id) => document.getElementById(id);
  const NAME = Object.fromEntries(METERS.map((m) => [m.key, m.name]));
  NAME.x = '修为';
  // 灵石按十块一份记，显示时乘回去，和帖子里说的“几百灵石”对得上
  const SHOW = (k, v) => (k === 'l' ? v * 10 : k === 'x' ? Math.floor(v) : v);
  // 顶上的“每年”：灵石乘十取整；弟子取整；修为不到十留一位小数
  const SHOWF = (k, v) => (k === 'l' ? Math.round(v * 10) : k === 'x' ? (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10) : Math.round(v));
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  const perYearTxt = (k, v) => `${signed(SHOWF(k, v))}/年`;
  const sumOf = (k, I) => (I.parts?.length > 1 ? Math.round(I.parts.reduce((a, r) => a + SHOWF(k, r.perYear), 0) * 10) / 10 : SHOWF(k, I.perYear)); // 每年一共：按写出来的各行相加，加得起来
  // 鼠标停在数字上：同样的说明，纯文字
  const statTip = (k, I) => [
    `${NAME[k]} ${k === 'x' ? I.now + '/100' : SHOW(k, I.now)}，每年约${signed(SHOWF(k, I.perYear))}`,
    ...I.parts.map((r) => `  ${r.name} ${signed(SHOWF(k, r.perYear))}`),
    ...(I.none ? [`  ${I.none}`] : []),
    ...I.effects.filter(Boolean).map((e) => '· ' + e),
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
  const baoSeen = (id) => noteItem(`bao:${id}`);
  const metAll = () => { for (const n of [...(run ? roster(run, meta, HEIRS).map((d) => d.name) : []), run?.heir?.name, ...(meta.history || []).map((h) => h.name)]) if (n) metBy(n); };
  document.querySelectorAll('.qy-people').forEach(b=>b.onclick=()=>{ metAll(); openPeople(); });
  $('play').addEventListener('click',e=>{
    if(e.target.closest('.rw-card'))openPeople('',run?.card);
  });
  document.querySelectorAll(".qy-atlas").forEach(b=>b.onclick=()=>{ metAll(); openAtlas(meta,run); });
  document.addEventListener('click',e=>{
    const el=e.target.closest('.qy-vault,.qy-shrine');
    if(!el || typeof HTMLDialogElement==='undefined')return;
    if(el.classList.contains('qy-shrine'))openShrine(meta);
    else { (run?.bao || meta.bao || []).forEach(baoSeen); openVault(meta,run,Number(el.dataset.group)||0); }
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
  let soundedEnd = null; // 渡劫结果那一声，翻到第二页才响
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
    if (n < 10000) { const rest = n % 1000; return (n < 3000 && n >= 2000 ? '两' : d[Math.floor(n / 1000)]) + '千' + (rest === 0 ? '' : rest < 100 ? '零' + (rest >= 10 && rest < 20 ? '一' : '') + cn(rest) : cn(rest)); }
    return String(n);
  };
  // 量词（个、人、年、件、颗、笔、成、季）前面说“两”；序数（第二年、第二代）仍用 cn
  const cnQ = (n) => (Math.floor(n) === 2 ? '两' : cn(n));
  // 天时加减几成：不是整成的（比如 0.32）前面加“约”。引擎的 SKY_FX_TEXT 写的是“三成”，这里换掉
  // 几成，半成半成地写：0.35 写三成半，不写约四成
  const chengTxt = (v) => { const n = v * 10, r = Math.max(0.5, Math.round(n * 2) / 2), w = Math.floor(r); return `${Math.abs(n - r) > 0.06 ? '约' : ''}${w ? cnQ(w) + '成' : ''}${r % 1 ? (w ? '半' : '半成') : ''}`; };
  const genName = (g) => `第${cn(g)}代掌门`;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // 正文、后果、闲笔、回响、列传、书信：统一从这里出。进来的是原文（没转义），出去的是 HTML。
  // kind：text 要事正文 · after 后果 · chore 庶务 · xianbi 闲笔 · later 回响 · zhuan 列传 · letter 书信 · heart 神识
  // 排版交给 typeset.js：转义、名字上色、对白另起一行、后果末句单独成段、后果逐句淡入。
  // 块级的（text/after/chore/later/zhuan/letter 正文）出来是 <div class="ts">，外面不能再套 <p>；行内的（xianbi/heart/抬头落款）只转义加粗。
  const RV_WHO = new Set(DECK.filter((c) => c.rs).map((c) => c.who));
  const TS_KIND = { text: 'card', after: 'after', chore: 'chore', later: 'book', zhuan: 'book', letter: 'plain', body: 'letter', xianbi: 'plain', heart: 'plain' };
  const rich = (t, kind = 'text', seen, more = {}) => typeset(T(t), TS_KIND[kind] || 'card', { seen, ...more });
  // 前几页已经加粗过的名字，这一页不再加粗
  // 列传分三段排：开头（谁、几岁接任）、生平几件大事、结尾（怎么走的、传给谁）
  const zhuanParas = (z) => [z.open, (z.mid || []).join(''), zhuanText({ ...z, open: '', mid: [] })].filter(Boolean).join('\n').replace(/\d+/g, (n) => cn(+n)); // 旧存档里写的是阿拉伯数字
  const seenUpTo = (list, i, kind, more) => { const seen = new Set(); for (let k = 0; k < i; k++) rich(list[k], kind, seen, more); return seen; };
  // 对头帖来人的名字：“州城 · 挨打的胡经打”取“胡经打”。原版的名单里没有这些人，加粗要另外告诉它
  const rvNames = (who) => { const y = RV_WHO.has(who) ? who.split(' · ')[1]?.replace(/^(.*的|石匠)/, '') : ''; return { names: y && y.length > 1 && !/孩子|扣子|^(门房|伙房|杂役)$/.test(y) ? [y] : [] }; };
  const fxHtml = (fx) => Object.entries(fx || {}).filter(([k, v]) => v && NAME[k] && SHOW(k, v) !== 0).map(([k, v]) =>
    `<span class="${v > 0 ? 'p' : 'n'}">${NAME[k]}${v > 0 ? '+' : '−'}${Math.abs(k === 'x' ? Math.max(1, Math.round(Math.abs(v))) : SHOW(k, v))}</span>`).join(' ');
  const word = (k, v) => (k === 'm' ? fameWord(v) : k === 'd' ? heartWord(v) : '');
  // 弟子走光门就散；灵石、名声、道心见底，补不回来就换掌门（引擎 zeroList / ZERO_KEYS）。快见底：弟子十人、灵石五十、名声十、道心二十五以下，数字标红
  const lowOf = (k, v) => (k === 'p' && v <= 10) || (k === 'd' && v <= 25) || (k === 'l' && v <= 5) || (k === 'm' && v <= 10);
  // 年底那页说的是刚过完的一年，下一个年底写“明年”
  const zLeft = (z) => z.left + (run.phase === 'ledger' ? 1 : 0);
  const zWhen = (z) => (zLeft(z) > 0 ? '明年' : '今年');
  // 灵石花光、进项还续得上的，过一季自己就补回来：不说要换掌门，只说别再往外掏
  const zCalm = (z) => z.k === 'l' && zeroCalm(run, meta, z.due);
  const owed = () => Math.max(0, -run.v.l) * 10; // 外头欠着多少
  const NUM = (k, v) => String(SHOW(k, v)).replace('-', '−');
  const zIn = () => `一季能进${cn(seasonNet(run, meta))}灵石`;
  const zHead = (z) => (z.k !== 'l' ? `${z.name}见底` : owed() ? `欠着${cn(owed())}灵石` : '灵石花光了');
  // 年底那页上，这一代已经到头了：因为这一项到头的写明白，因为别的到头的只写这一项眼下怎样
  const zOver = (z) => (run.phase === 'ledger' && run.over ? (SAN_OF[z.k] === run.over ? 'it' : 'other') : '');
  const zUnmet = (z) => (z.k === 'l' && owed() ? '没还清' : '没补回');
  const zPawn = (z) => z.k === 'l' && pawnOk(run, meta);
  const zeroLine = (z) => (zOver(z) ? `${zHead(z)}${zOver(z) === 'it' ? `：到了年底${zUnmet(z)}，要换掌门了` : ''}` : zCalm(z) ? `${zHead(z)}：${zIn()}，先别往外掏` : `${zHead(z)}：${zWhen(z)}年底前${z.k === 'l' && owed() ? '还清' : '补回'}，不然要${zPawn(z) ? '上当铺' : '换掌门'}`);
  // 到期那个年底之前还有几季（连眼下这一季）
  const zeroSeasons = (z) => (run.phase === 'ledger' ? zLeft(z) * 4 : Math.max(1, z.left * 4 + (4 - (run.season || 0))));
  const unit = (k) => (k === 'p' ? ' 人' : '');
  const short = (who) => T(who).split(' · ')[0];

  function save() {
    (run?.bao || []).forEach(baoSeen);
    try { localStorage.setItem(KEY, JSON.stringify({ meta, run })); } catch (e) { /* 存不了就算了 */ }
  }
  function load(data) {
    let d = data && data.meta ? data : null;
    if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; } }
    if (d && d.meta) { try { if (!localStorage.getItem('qykuai.n')) localStorage.setItem('qykuai.n', 1); } catch (e) { /* 记不了就算了 */ } const m = { ...newMeta(), ...d.meta }; if (d.meta.relicV == null) delete m.relicV; meta = fixMeta(m); if (d.meta.skyOff === undefined) meta.skyOff = SKY_OFF; run = fixRun(d.run || null); if (run && run.pawned === undefined) run.pawned = meta.pawn?.id || null; }
  }
  function show(id) {
    for (const s of ['title', 'play', 'end']) $(s).hidden = s !== id;
  }

  const endName = (id) => (ENDINGS_K[id] || ENDINGS[id])?.title || '';
  function historyHtml() {
    return meta.history.slice().reverse().map((h) =>
      `<li class="${h.end === 'up' ? 'win' : ''}"><span>${[`第${cn(h.gen)}代${h.name ? ' ' + esc(h.name) : ''}`, h.dao ? DAO[h.dao] + '掌门' : '', REALMS[h.realm].name + (endName(h.end) ? ` · ${endName(h.end)}` : '')].filter(Boolean).map((t, i, L) => `<span class="cl">${t}${i < L.length - 1 ? ' ·' : ''}</span>`).join(' ')}</span><span>${cnQ(h.years)}年</span></li>`).join('');
  }

  // ---------- 标题 ----------
  function title() {
    $('title').classList.toggle('later', meta.gens % 2 === 1);
    $('t-gen').textContent = run ? `${genName(run.gen)}在位中` : meta.pending ? '掌门令等着交出去' : genName(meta.gens + 1);
    $('t-seat').textContent = mySeat(meta) >= SEATS ? '末席' : seatCn(mySeat(meta));
    // 头一回开局先放开场动画，“接掌门令”是动画末尾那颗按钮；看过的，这里直接接
    const film = !run && !meta.pending && !opSeen();
    $('start').textContent = run ? '继续' : meta.pending ? '传位' : film ? '开始' : '接掌门令';
    $('t-film').hidden = film;
    $('title').classList.toggle('fresh', film); // 头一回来：几本图鉴都还是空的，先不摆
    if (film) setTimeout(warmOpening, 500);
    $('t-history').innerHTML = historyHtml();
    show('title');
    audio.music('title');
  }
  $('start').addEventListener('click', () => {
    audio.unlock();
    audio.sfx('seal');
    if (run) return play();
    if (meta.pending) return showEnd();
    if (!opSeen()) return playOpening(() => begin(true));
    begin();
  });
  const begin = (film) => { meta.mix = again(); run = newReign(FIRST_HEIR, meta); if (film || !meta.mix) run.film = 1; play(); }; // meta.mix 是 0：这台机子上头一局，开场一定刚看过
  $('t-film').addEventListener('click', () => { audio.unlock(); audio.sfx('open'); playOpening(() => { title(); $('t-film').focus({ preventScroll: true }); }, '回去'); });

  // ---------- 顶上：掌门自己和门派家底 ----------
  // 渡劫成了还是伤了，写在后果的第二页：翻到以前，顶栏照渡劫前的画，不先漏底
  const veiled = () => !!run.last?.was && (run.lpg || 0) < pagesOf(run.last.after || ' ').length - 1;
  // 论剑会还没打完三场：顶上照没打以前的画，彩头和座次不先露
  const midBir = () => run.phase === 'bir' && birStep(run.contest) < 3 && !!run.contest.v0;
  let topBefore = null; // 落印前的家底：翻到第二页重画顶栏时，得失照样标出来
  const jingSafe = () => { const J = jingOf(run); return !!J.no && bldLv(meta, J.no) > 0; };
  const jingCls = () => (jingSafe() ? '' : jingOf(run).bad ? ' bad' : ' good');
  const jingSay = () => (jingSafe() ? jingOf(run).ok : jingOf(run).note);
  // 渡劫后果没翻到、论剑会三场没看完：顶栏和点开的小窗都照没变以前的写，不提前露底
  const asShown = (fn) => {
    const real = run, hid = veiled(), mid = !hid && midBir();
    if (hid) { const { d, ...was } = run.last.was; run = { ...run, ...was, v: { ...run.v, d } }; }
    else if (mid) run = { ...run, v: { ...run.contest.v0 } };
    try { return fn(mid); } finally { run = real; }
  };
  const drawTop = (before) => asShown((mid) => paintTop(mid ? undefined : before));
  function paintTop(before) {
    setArtSeason(run.season);
    setScrollSeason(run.season);
    setScrollMeta(meta);
    const R = realm(run);
    // 两行：上面是谁，下面是第几年；窄屏也不会把年份挤成省略号
    $('reign').innerHTML = `<small class="rn">${esc(genName(run.gen))}${run.heir.name ? ' ' + esc(run.heir.name) : ''}</small><span class="ry">在位第${cn(run.phase === 'ledger' && run.yearView ? run.yearView.year : year(run))}年</span>`;
    $('play').style.setProperty('--scene', `url(${SEASON_ART[run.season] || SEASON_ART[0]})`);
    $('ricon').src = REALM_ICON[run.realm] || REALM_ICON[0];
    const now = run.season;
    $('when').innerHTML = SEASONS.map((n, i) => `<span class="sz${i === now ? ' on' : i < now ? ' past' : ''}">${n}</span>`).join('');
    $('realm').textContent = `${R.name} · 修为 ${Math.floor(run.x)}/100`;
    $('age').innerHTML = `<img class="mi" src="${art('dao-10')}" alt="">${cn(run.age)}岁 · 寿${cn(lifeOf(run))}`;
    $('age').classList.toggle('late', lifeLeft(run) <= 6);
    $('play').classList.toggle('full', run.x >= 100);
    $('xbar').style.width = Math.min(100, run.x) + '%';
    const info = statInfo(run, meta, HEIRS);
    const X = info.x;
    $('xrate').textContent = run.x >= 100 ? '圆满' : `${perYearTxt('x', X.perYear)}${X.years ? ` · 约${cnQ(X.years)}年满` : ''}`;
    $('xbox').title = statTip('x', info.x);
    const left = lifeLeft(run);
    // 渡劫再败折寿可能折过寿限（作者定再败不死），这一年还活着、年底才走：别写“还剩负几年”
    const lifeTxt = left <= 0 ? '寿元已尽，撑不过今年了' : founderLocked(run) && run.x >= 100 ? `修为到顶。这一代不得飞升，寿元还剩${cnQ(left)}年` : run.x >= 100 ? `修为圆满${askWait(run) ? '，江湖事了再闭关' : run.warm ? `，每关把握+${Math.round(WARM * run.warm * 100)}%` : ''}。寿元还剩${cnQ(left)}年` : left <= 5 ? `寿元只剩${cnQ(left)}年了` : '';
    // 灵石、名声、道心见了底：顶上那一格标红、写“限今年底”（360 宽一格只放得下四个字），下面再写一行要做什么、不做会怎样（不弹窗，不挡路）
    const zl = zeroList(run);
    const zk = Object.fromEntries(zl.map((z) => [z.k, z]));
    $('fore').innerHTML = (lifeTxt ? `<span class="lf">${esc(lifeTxt)}</span>` : '') + zl.map((z) => `<span class="zf">${esc(zeroLine(z))}</span>`).join('');
    $('fore').classList.toggle('late', left <= 10);
    $('vals').innerHTML = METERS.map(({ key: k, name }) => {
      const v = run.v[k];
      const d = before && run.phase !== 'ledger' ? SHOW(k, v) - SHOW(k, before[k]) : 0; // 过年那页纸上写全年的，顶上不再写年底那一下
      const z = zk[k];
      const low = !z && lowOf(k, v);
      const py = sumOf(k, info[k]), pyT = `${signed(py)}/年`;
      const pc = Math.abs(py) < 0.05 ? 'z' : py > 0 ? 'p' : 'n';
      const second = z && zOver(z) === 'it' ? '<em class="py zw">到期了</em>' : z && !zOver(z) && !zCalm(z) ? `<em class="py zw">限${zWhen(z)}底</em>`
        : `<span class="vn">${name}</span>${k === 'd' && pc === 'z' ? `<em class="py z">${HEART_SHORT[word(k, v)] || word(k, v).replace(/^道心/, '')}</em>` : `<em class="py ${pc}${pyT.length > 5 ? ' w3' : ''}">${pyT.replace('/年', '<i class="yr">/年</i>')}</em>`}`;
      const tip = (z ? zeroLine(z) + '\n' : '') + statTip(k, info[k]);
      return `<button type="button" class="val${z ? ' zero' : low ? ' low' : ''}" data-act="stat" data-stat="${k}" title="${esc(tip)}"${z ? ` aria-label="${esc(`${name}${NUM(k, v)}，${zeroLine(z)}`)}"` : ''}><img class="vi" src="${VAL_ICON[k]}" alt=""><span class="vt"><b>${NUM(k, v)}</b>${d ? `<i class="${d > 0 ? 'p' : 'n'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</span><span class="vs">${second}</span></button>`;
    }).join('');
    const J = jingOf(run), mid = midBir(), wait = mid ? 0 : seatLeft(run, meta), PL = mid ? null : powLine(run, meta, HEIRS);
    const Q = questView(run, meta, HEIRS);
    $('more').innerHTML = `<span class="m1"><button class="link seat" data-act="seat"><img class="mi" src="${art('arms/3')}" alt="">${seatCn(mid ? run.contest.from : mySeat(meta))} · ${wait <= 0 ? '今冬论剑会' : `论剑会${wait === 1 ? '明年冬天' : `${cnQ(wait)}年后`}`}${PL ? ` · 把握${oddsTxt(PL.odds)}` : ''} ›</button>${J.note ? `<span class="jing${jingCls()}">${J.name}</span>` : ''}</span>
      <span class="m2">${Q ? `<button class="link quest" data-act="quest">大事 · ${dueTxt(Q.left).replace('还有', '')} ›</button>` : ''}<button class="link bag" data-act="bag">箱子${(run.bao || []).length ? ` · ${cnQ(run.bao.length)}件` : ''} ›</button><button class="link" data-act="roster">名册 ›</button><button class="link" data-act="chron">门史 ›</button></span>`;
  }

  // ---------- 各个画面 ----------
  // “某某 · 什么人”：一行放不下从点那儿折，不把后半截拆成“弟／子”
  const whoHtml = (t) => { const w = T(t), i = w.indexOf('·'), on = (x) => rich(x.trim(), 'heart', undefined, rvNames(t)); return i > 0 && i < w.length - 1 ? `${on(w.slice(0, i))} · <span class="whr">${on(w.slice(i + 1))}</span>` : on(w); };
  const whoTie = (t) => whoHtml(t).replace(/^(.*?) · (<span class="whr">)/, '<span class="wh1">$1</span>$2<i class="dot"> · </i>'); // 案头的签：折行时点号不留在行首
  const nam = (t) => nm(esc(T(t))); // 单写一个名字：按人、门派、东西上色
  const whoNam = (t) => { const h = rich(t, 'heart'); return h.includes('<b') ? h : nam(t); }; // “柳溪镇的里正”这种，认得出的那半截上色；一个也认不出，整个上色
  // 换了一屏，头三百毫秒底下的大按钮不认：在上一屏连点了两下，第二下别误落在“闭门谢客”上，一季就没了（那一颗等六百毫秒）
  let viewAt = 0;
  const ONCE = new Set(['shut', 'newyear', 'fight', 'birnext', 'birgo', 'leaveout', 'goon', 'cdone', 'yidone', 'baotake', 'baono']);
  function setView(html, foot = '') {
    viewAt = performance.now();
    $('play').classList.toggle('on-desk', html.includes('class="stack"'));
    $('play').classList.toggle('on-card', html.includes('id="card"') && !/class="card[^"]* ledger\b/.test(html)); // 读帖子的时候，矮屏上顶栏让出两行
    $('play').classList.toggle('on-year', /class="card[^"]* ledger\b/.test(html)); // 过年、出关
    $('play').classList.remove('yt', 'roomy');
    $('view').innerHTML = html;
    $('foot').innerHTML = foot;
    sawOwe = sawGift = false;
    $('view').scrollTop = 0;
    $('play').scrollTop = 0;
  }
  // 帖子一屏放不下（字多、底下压着三四句批语）：收起配图，让正文不用翻就读完
  // 题头太长折成两行：字小一号，多半一行就放下了
  const slimWho = (card) => { const n = card.querySelector('.who .whn'); if (n && n.offsetHeight > 1.8 * parseFloat(getComputedStyle(n).fontSize)) n.parentNode.classList.add('sm'); };
  const fitCard = (card) => {
    if (!card) return;
    slimWho(card);
    const v = $('view'), cs = getComputedStyle(v), kids = [...v.children];
    const excess = () => kids.reduce((a, k) => a + k.offsetHeight, 0) + (parseFloat(cs.rowGap) || 0) * (kids.length - 1) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) - v.clientHeight;
    // 差一点：配图压矮；差得多：收起配图；还放不下，字再小一号
    let ex = excess();
    if (ex <= 1) { // 刚好顶满的：让几像素，纸的毛边露出来。有画的压矮一点，没画的收边
      const pic = card.querySelector('.ill');
      if (ex > -5 && !/\b(result|ledger|bir)\b/.test(card.className)) { if (!pic?.offsetHeight) card.classList.add('tight'); else if (pic.offsetHeight >= 46) pic.style.height = `${pic.offsetHeight - 6}px`; } // 排版会再算一遍：已经压矮过的画不再收
      return;
    }
    if (card.classList.contains('ledger')) { // 过年、出关：景句先收，再收顶栏里回案头也看得见的几行
      card.querySelector('.nian')?.remove();
      if (excess() > 1) $('play').classList.add('yt');
      if ((ex = excess()) <= 1) return;
    }
    const ill = card.querySelector('.ill');
    if (ill && ill.offsetHeight - ex >= 40) { ill.style.height = `${ill.offsetHeight - Math.ceil(ex)}px`; return; }
    // 后果页收了画、收了行距就放得下的，字不缩（没有画的也一样）
    if (card.classList.contains('result') && !card.classList.contains('ledger') && !card.classList.contains('bir')) { card.classList.add('noill'); if (excess() <= 1) return; card.classList.add('tight3'); if (excess() <= 1) return; card.classList.remove('tight3'); } // 先只收行距，字不缩
    card.classList.add('tight');
    slimWho(card);
    if (excess() > 1) card.classList.add('tight2');
    { const pi = $('pi'), x = excess() - (run?.card?.id !== 'ask' && pi && !pi.textContent ? pi.offsetHeight + 8 : 0); if (x > 1 && x <= 36) card.classList.add('tight3'); } // 就差一行：再挤一挤，免得末行压着纸边（纸底空着的那一行不算；问闭关那张短，算上，毛边要看得见）
  };
  // 底下的贴士挤得正文要滚：先收走，下一张帖子再说
  const dropTip = () => { const t = $('foot').querySelector('.sense-tip'), v = $('view'); if (!t || v.scrollHeight - v.clientHeight <= 6) return; t.remove(); delete meta.tips[t.dataset.k]; $('card').classList.remove('noill', 'tight', 'tight2', 'tight3'); fitCard($('card')); };
  // 同一张帖子上换个选法：不重新飘一遍
  const still = () => { viewAt = 0; const c = $('card'); if (!c) return; c.style.transition = 'none'; c.classList.remove('enter'); void c.offsetWidth; c.style.transition = ''; };
  // 底下还有没读到的字：末尾渐隐一截，滚到底就不隐了
  // 底下还有字才渐隐；末尾留给“批：”的空行不算
  const moreBelow = () => { const v = $('view'), pi = $('pi'), blank = pi && !pi.textContent ? pi.offsetHeight + 24 : 0; v.classList.toggle('underfold', v.scrollHeight - v.clientHeight - v.scrollTop - blank > 6); };
  // 神识那句在正文底下：批语多、屏矮的时候叫压住了，滚过去
  const toHeart = () => { const V = $('view'), h = V.querySelector('.heart'); if (!h) return; const over = h.getBoundingClientRect().bottom + 10 - V.getBoundingClientRect().bottom; if (over > 0) V.scrollTop += over; moreBelow(); };
  $('view').addEventListener('scroll', moreBelow, { passive: true });
  addEventListener('resize', moreBelow);
  // 帖子是从底下飘上来的，飘着的时候偏着二十几像素：先摆正了量，量完再飘
  const enter = () => {
    const card = $('card'), fly = card?.classList.contains('enter');
    if (fly) { card.style.transition = 'none'; card.classList.remove('enter'); }
    fitCard(card);
    dropTip();
    if (card && run?.card?.id === 'yishi') { const v = $('view'); $('play').classList.add('roomy'); if (v.scrollHeight - v.clientHeight > 1 || card.classList.contains('tight')) $('play').classList.remove('roomy'); }
    moreBelow();
    if (!fly) return;
    card.classList.add('enter');
    void card.offsetWidth;
    card.style.transition = '';
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('enter')));
  };

  function render(before) {
    if (run.over && !run.last && !['ledger', 'out', 'bir'].includes(run.phase)) return finish();
    show('play');
    audio.music(seasonTrack());
    drawTop(before);
    if (run.phase === 'out') return viewOut();
    if (run.card) return viewCard();
    if (run.choreIdx != null && run.desk?.[run.choreIdx]) return run.desk[run.choreIdx].done ? viewChoreResult() : viewChore();
    if (run.last) return viewResult();
    if (run.phase === 'bao' && run.baoPick) return viewBao();
    if (run.phase === 'bi') return viewBi();
    if (run.phase === 'bir' && run.contest) return viewBir();
    if (run.phase === 'ledger') return viewLedger();
    if (run.phase === 'trial') { nextTrial(run, DECK, meta, rng); save(); return viewCard(); }
    if (run.phase === 'desk' && run.desk?.some((it) => !it.done)) return viewDesk();
    if (run.turn === 0 && !run.desk?.length && !run.log) startYear(run, DECK, meta, HEIRS, rng, CHORES); // 刚接位
    else goOn(run, DECK, meta, HEIRS, rng, CHORES);
    save();
    return run.over && !['ledger', 'out', 'bir'].includes(run.phase) ? finish() : render();
  }
  const firstLine = (t) => { const m = flatText(T(t)).trim().match(/^[^。！？]+[。！？]?/); let x = m ? m[0] : T(t); if (x.length > 30) { const q = x.match(/：“([^“”]{4,28})$/), k = Math.max(...['，', '；', '：', '——'].map((c) => x.lastIndexOf(c, 28))); x = q ? `“${q[1]}` : `${x.slice(0, k > 8 ? k : 28)}……`; } return x.split('“').length > x.split('”').length ? x + '”' : x; };
  const stew = () => T(run.steward?.name || '钱伯');
  const CAT = { money: '钱粮', build: '营造', people: '人事', outside: '山外', rule: '门规' };
  // 缘起：伏笔帖写几年前批了什么；接着日常事来的写 cause
  const agoTxt = (y) => (y >= 1 ? `${cnQ(y)}年前` : '今年');
  // 案头的签条上只写大事第几场、弟子第几回；缘起、旧事重提到帖子页（page）再写
  function causeHtml(c, page = false) {
    const out = [], cls = 'cause';
    if (!page) {
      if (c.quest) out.push(`<span class="${cls} big">${esc(c.quest.name)}${c.quest.step === 'round' ? ` · 第${cn(c.quest.i + 1)}场` : ''}</span>`);
      if (c.arc) out.push(`<span class="${cls}">${T(c.who).includes(c.arc.name) ? '' : nam(c.arc.name) + ' · '}${rich(c.arc.text, 'heart')}</span>`);
      return out.join('');
    }
    if (c.old && !c.old.world) out.push(`<span class="${cls} old">${rich(`旧事重提：${c.old.by}那年批了“${T(c.old.label)}”`, 'heart')}</span>`);
    const e = c.origin || (echoOf(run, c) && { ...echoOf(run, c), by: echoOf(run, c).mine ? '你' : '师父' });
    if (e) out.push(`<span class="${cls}">${rich(`缘起：${agoTxt(e.years)}，${e.by}批了“${T(e.label)}”`, 'heart')}</span>`);
    else if (c.cause) out.push(`<span class="${cls}">${rich(`${/^[明今]年冬天论剑会/.test(c.cause) ? '' : '缘起：'}${T(c.cause)}`, 'heart')}</span>`);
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
  const anyLow = () => ['l', 'p', 'm', 'd'].some((k) => lowOf(k, run.v[k]));
  const TIPS = {
    zero: () => { const k = ['l', 'm', 'd', 'p'].find((x) => lowOf(x, run.v[x])) || 'l'; return k === 'p' ? '弟子不多了。一个不剩，门派就散了。' : k === 'l' && pawnOk(run, meta) ? '灵石到零补不回来，先上当铺，再不行就换掌门。' : `${NAME[k]}到了零又补不回来，就要换掌门。`; }, // 一行说完：这时候顶上已经有一行，再占两行就看不见第二件事
    d40: '道心低了，修炼慢，人心散。到零也要换掌门。',
    life10: '寿元不多了。想传位给谁，往后的事就多顺着谁批。',
    quest: '顶上的“大事”是这一代的坎。到期那年，开春连打三场。',
    pass: `在位满${cn(PASS_FROM)}年，可以传位了，在名册最底下。`,
    seat: '论剑会快到了。点顶上的席次，看对面是谁。',
  };
  const fresh = (k) => !meta.tips?.[k] || meta.tips[k] === tipKey();
  const urgentTip = () => (anyLow() && fresh('zero')) || (run.v.d < 40 && fresh('d40'));
  function tipsHtml() {
    // 一回只出一条；排在后头的没露面，不算说过
    const ask = [['zero', anyLow], ['d40', () => run.v.d < 40], ['pass', () => canPass(run)], ['life10', () => lifeLeft(run) <= 6], ['quest', () => !!questView(run, meta, HEIRS)], ['seat', () => seatLeft(run, meta) <= 1]];
    const k = ask.find(([k, f]) => tipOnce(k, f()))?.[0];
    return k ? `<p class="note tip">${esc(typeof TIPS[k] === 'function' ? TIPS[k]() : TIPS[k])}</p>` : '';
  }
  const markTip = () => (!run.revealed && tipOnce('mark', true) ? `<p class="tip sense-tip" data-k="mark">小图是这句会动到的家底，带红点的动得多。是涨是落，用神识看。</p>` : '');
  // 头一回有批语挂“欠账”：底下说一句欠着会怎样（setView 摆完一屏就清）
  let sawOwe = false, sawGift = false;
  const giftTip = () => (sawGift && tipOnce('gift', true) ? '<p class="tip sense-tip" data-k="gift">把握镶着金边的，是你的宝贝在帮忙。</p>' : '');
  const oweTip = () => (sawOwe && tipOnce('owe', true) ? '<p class="tip sense-tip" data-k="owe">欠账没还清，月例就发不出，每季都有弟子走。</p>' : '');
  const senseTip = (n = 0) => (n > 3 && innerHeight < 700 ? '' : markTip()) || oweTip() || giftTip() || (!(n > 3 && innerHeight < 700) && run.sense > 0 && !run.revealed && !(run.gen === 1 && run.turn === 0 && run.season === 0) && tipOnce('sense', true) ? `<p class="tip sense-tip" data-k="sense">神识看得清来人的心思、每句的后果。每年回一次。</p>` : '');
  const MARK_TXT = { 恩: (w) => `${w}欠青崖一个人情`, 怨: (w) => `${w}记恨上了`, 诺: (w) => `答应了${w}，日后要兑现` };
  // 小窗里的把握条、收起来的说明
  const obar = (p) => `<span class="obar ${oddsCls(p)}"><i style="width:${Math.round(p * 100)}%"></i></span>`;
  const fold = (h, body, open = false) => `<details class="fold"${open ? ' open' : ''}><summary>${h}</summary>${body}</details>`;
  // 大目标（2026-12-22）：一直挂在案头顶上，写还有几年、三样各有几成把握；点开看每样怎么涨
  const cheng = (p) => (p < 0.08 ? '不到一成' : `${cnQ(Math.min(9, Math.round(p * 10)))}成`);
  const dueTxt = (left) => (left > 1 ? `还有${cnQ(left)}年` : left === 1 ? '明年就到' : '就在今年');
  function openQuest() {
    const Q = questView(run, meta, HEIRS);
    if (!Q) return;
    $('st-h').textContent = `${Q.name} · ${dueTxt(Q.left)}`;
    $('st-body').innerHTML = `<p class="note">到期那年，开春连打三场，过两场就赢。</p>
      <div class="qs">${Q.pillars.map((x, i) => `<div class="qrow"><b>第${cn(i + 1)}场 · ${esc(x.name)}</b>${obar(x.odds)}<em class="${oddsCls(x.odds)}">${cheng(x.odds)}</em><small>${rich(x.now.replace(/^眼下：/, '眼下'), 'heart')}${x.pts ? `。<span class="nb ${x.pts > 0 ? 'p' : 'n'}">${x.pts > 0 ? '先前备下的，把握+' : '先前误了事，把握−'}${Math.round(Math.abs(x.pts * x.per) * 100)}%</span>` : ''}</small></div>`).join('')}</div>
      ${fold('怎么涨', `<ul class="sfx">${Q.pillars.map((x) => `<li><b>${esc(x.name)}</b>：${esc(x.tip.replace(/^看/, ''))}</li>`).join('')}</ul>`)}
      ${Q.old ? `<p class="note">前任手里定下的事${Q.push ? `，换了掌门，往后推了${cnQ(Q.push)}年` : ''}。</p>` : ''}`;
    openSheet('stat');
    $('st-close').focus({ preventScroll: true });
  }

  // ---------- 案头 ----------
  // 要事的签：开年、修为、江湖、大事（大目标）、弟子（主线），其余是要事
  const storyTag = (c, ny) => (ny ? ['开年', 'k-ny'] : c.id === 'ask' ? ['修为', 'k-ask'] : c.quest ? ['大事', 'k-quest'] : c.arc ? ['弟子', 'k-arc'] : c.world ? ['江湖', 'k-world'] : c.rival ? ['论剑', 'k-world'] : ['要事', 'k-story']);
  // 上一季闭门谢客、自己过去的一季：涨了多少，掉了多少，压着什么。一行说完
  const shutTxt = (R) => `${R.calm ? '没有要紧事，' : ''}你闭门${R.warm ? '温养 <span class="p">每关把握+' + Math.round(WARM * 100) + '%</span>' : `练功${R.x >= 0.5 ? ` <span class="p">修为+${Math.max(1, Math.round(R.x))}</span>` : ''}`}${R.m ? ` <span class="n">名声−${Math.abs(R.m)}</span>` : ''}`;
  const heldTxt = (R) => (R.held?.length ? `改日再来：${R.held.map((t) => rich(t, 'heart')).join('、')}` : '');
  function recapRows(R = run.recap) {
    if (!R) return [];
    return [...(R.was ? recapRows(R.was) : []), R.shut || R.calm ? `${SEASONS[R.q]}天${shutTxt(R)}` : '', heldTxt(R), ...(R.lapse || []).map((t) => rich(T(t), 'heart')), R.short ? `<span class="n">${R.shut || R.calm ? '' : SEASONS[R.q] + '天'}库里发不出月例，走了${cnQ(R.short)}个弟子</span>` : ''].filter(Boolean);
  }
  const recapHtml = (R) => { const L = recapRows(R); return L.length ? `<div class="recap">${L.map((t) => `<p>${t}</p>`).join('')}</div>` : ''; };
  // 秋天的写在年底那一页，跟“灵石、门里”一样的行
  const fallRows = (R) => { const L = recapRows(R); return L.length ? `<p class="flow say">${L.join('<br>')}</p>` : ''; };
  // 闭门谢客：这一季的帖子一件不见，练一季功。只留小标识，不写数
  const shutHtml = () => {
    const full = run.x >= 100 && !founderLocked(run), lose = shutFame(run);
    if (!canShut(run)) return run.desk.some((it) => it.done) ? '' : '<p class="noshut">江湖上有急事，这一季关不了门</p>';
    return `<button class="go wide" id="shut" data-act="shut"><span>闭门谢客，${full ? '温养一季' : '练一季功'}</span>${full && (run.warm || 0) >= WARM_MAX ? '<small>已经养满</small>' : ''}${marksHtml([...(full ? [] : [{ k: 'x', big: true }]), ...(lose ? [{ k: 'm' }] : [])])}</button>`;
  };
  function viewDesk() {
    const items = run.desk;
    const storyHtml = (it, i) => {
      const c = it.card;
      const [tag, cls] = storyTag(c, it.ny);
      const face = faceFor(castCard(c)) || (special(c) ? null : faceOf(T(c.who), moodOfText(c.text)));
      if (items.length === 1) return `<button class="tie big one ${cls}" data-act="story" data-i="${i}"><span class="pic"><img class="sc" src="${cardArt(c)}" alt="">${face ? `<img class="fc" src="${face}" alt="">` : ''}</span><span class="tg">${tag}</span>
        <span class="bd"><span class="tt">${whoTie(c.who)}</span>${causeHtml(c)}<span class="hook">${rich(c.hook ? '“' + c.hook + '”' : firstLine(c.text), 'heart')}</span></span></button>`;
      const pic = face ? `<img class="face" src="${face}" alt="">` : c.act && ACT_ICON[c.act] ? `<img class="aicon" src="${ACT_ICON[c.act]}" alt="">` : `<img class="thumb" src="${cardArt(c)}" alt="">`;
      return `<button class="tie big ${cls}" data-act="story" data-i="${i}">
        <span class="tg">${tag}</span>
        <span class="bd"><span class="tt">${whoTie(c.who)}</span>
        ${causeHtml(c)}
        <span class="hook">${rich(c.hook ? '“' + c.hook + '”' : firstLine(c.text), 'heart')}</span></span>${pic}
      </button>`;
    };
    const choreHtml = (it, i) => {
      const ch = it.ch, cat = CAT[ch.cat] ? ch.cat : 'rule';
      const badge = ch.isEsc ? '拖大了' : ch.due ? '急' : ch.backOf ? '回头' : ch.feng ? '门风' : '';
      if (items.length === 1) { const fc = faceOf(T(ch.who), moodOfText(ch.scene || ch.text)); return `<button class="tie big one chore-tie k-${cat}" data-act="chore" data-i="${i}"><span class="pic"><img class="sc" src="${choreArt(ch)}" alt="">${fc ? `<img class="fc" src="${fc}" alt="">` : ''}</span><span class="tg">${CAT[cat]}</span>
        <span class="bd"><span class="tt">${whoTie(ch.who)}</span>${badge ? `<span class="cause">${badge}</span>` : ''}<span class="hook">${rich(ch.text, 'heart')}</span></span></button>`; }
      return `<button class="tie big chore-tie k-${cat}" data-act="chore" data-i="${i}">
        <span class="tg">${CAT[cat]}</span>
        <span class="bd"><span class="tt">${whoTie(ch.who)}</span>
        ${badge ? `<span class="cause">${badge}</span>` : ''}
        <span class="hook">${rich(ch.text, 'heart')}</span></span><img class="aicon" src="${CAT_ICON[cat]}" alt="">
      </button>`;
    };
    const xb = run.xianbi ? `<p class="xianbi">${rich(run.xianbi, 'xianbi')}</p>` : '';
    const rc = recapHtml(), tp = rc && !urgentTip() ? '' : tipsHtml(); // 顶上有上一季的交代，不急的提示等下一季
    setView(`${mountain(run, meta)}${rc && tp ? tp + rc : rc || tp || xb}<div class="stack"><p class="stack-h"><span class="ln"></span><img class="flower" src="${SEASON_ICON[run.season]}" alt=""><b>案头</b><span class="ln"></span></p>
      <div class="desk">${items.map((it, i) => (it.k === 'story' ? storyHtml(it, i) : choreHtml(it, i))).join('')}</div></div>${rc ? xb : ''}`,
    shutHtml());
    // 只有一件：画放大了，屏矮就把画压矮，不用滚
    const V = $('view'), pc = V.querySelector('.one .pic'), ex = V.scrollHeight - V.clientHeight;
    if (pc && ex > 0) pc.style.height = `${Math.max(64, pc.offsetHeight - ex)}px`;
  }

  // 批语后面只留小标识（作者 2026-12-24）：这句会动到哪几样，动得多的点个红点；几成把握；见底、绝路。
  // 涨还是跌、动多少都不写，批了才知道，或者用神识看。vh 里的字给读屏和命令行手玩用
  const MK_NAME = { l: '灵石', p: '弟子', m: '名声', d: '道心', x: '修为', seat: '论剑会', life: '寿元' };
  const mkIcon = (k) => (k === 'life' ? art('dao-10') : k === 'x' ? REALM_ICON[run.realm] || REALM_ICON[0] : k === 'seat' ? art('arms/3') : VAL_ICON[k]);
  const marksHtml = (list) => (list.length ? `<span class="mks" title="${list.map((e) => MK_NAME[e.k]).join('、')}"><span class="vh"> 动${list.map((e) => MK_NAME[e.k] + (e.big ? '（多）' : '')).join('、')} </span>${list.map((e) => `<i class="mk${e.k === 'seat' ? ' rd' : e.k === 'x' ? ' rx' : ''}${e.big ? ' big' : ''}" aria-hidden="true"><img src="${mkIcon(e.k)}" alt=""></i>`).join('')}</span>` : '');
  const drainTxt = (fx, end) => { const D = drains(run, fx); return end || D.includes('p') ? '绝路' : D.length ? (D.includes('l') ? (run.v.l + fx.l < 0 ? ((sawOwe = true), '欠账') : '花光') : '见底') : ''; };
  // 办成了没事、办砸了才花光的，写“败则花光”
  const endTag = (fx, end, bad = null, badEnd = false) => { const a = drainTxt(fx, end), z = a || !bad ? '' : drainTxt(bad, badEnd); return a || z ? `<span class="risk risk-end">${a || `败则${z}`}</span>` : ''; };
  const useTxt = (b) => b.sh || b.desc; // 宝贝、大工程的用处：小窗里写短的，数目用阿拉伯数字
  // 批语一行放不下，从逗号那儿折，不把词拆开
  const clause = (t) => { const P = t.split(/(?<=[，：])/); return P.length > 1 ? P.map((x) => `<span class="cl">${words(x)}</span>`).join('') : words(t); };
  // 一口气也放不下的（窄屏两句并排），只从词缝里折：“今年一块儿／闭关”，不折成“一块／儿”。人名不拆。老浏览器没有分词的，照旧
  const SEG = typeof Intl === 'object' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
  function words(t) {
    if (!SEG || t.length < 6 || /[&<]/.test(t)) return t;
    const names = [...new Set([...typeset(t, 'heart').matchAll(/<b class="nm[^"]*">([^<]+)<\/b>/g)].map((x) => x[1]))], W = [];
    for (const p of names.length ? t.split(new RegExp(`(${names.join('|')})`)) : [t]) for (const w of names.includes(p) ? [p] : [...SEG.segment(p)].map((x) => x.segment)) { if (W.length && /^(?:[，。：、！？”’]|的|了|吗|呢|着|儿|们)$/.test(w)) W[W.length - 1] += w; else W.push(w); }
    return W.map((w) => `<span class="kw">${w}</span>`).join('');
  }
  const labHtml = (label, tags, marks) => `<span class="lab"><span class="lt">${clause(label)}</span>${tags || marks ? `<span class="tail">${tags}${marks}</span>` : ''}</span>`;
  // 一件庶务，也是一张帖子
  function viewChore() {
    const it = run.desk[run.choreIdx];
    const ch = it.ch;
    metBy(T(ch.who));
    const cls = 'k-' + (CAT[ch.cat] ? ch.cat : 'rule'), cpay = chorePay(run, ch);
    const sub = ch.isEsc ? '急件 · 上一季压下的，拖大了' : ch.due ? '急件 · 不批，下一季会拖大' : ch.feng ? `门风${FENG_NAME[ch.feng]}，才有这件事` : '';
    setView(`<p class="sub2${sub ? '' : ' pl'}">${SEASONS[run.season]} · ${CAT[ch.cat] || '庶务'}${sub ? ` · <span class="dueline">${sub}</span>` : ''}</p>
      <article class="card enter chorecard ${cls}" id="card">
        ${illHtml(choreArt(ch), faceOf(T(ch.who), moodOfText(ch.scene || ch.text)))}
        <p class="who" id="who"><span class="tg">${CAT[ch.cat] || '庶务'}</span><span class="whn">${whoHtml(ch.who)}</span></p>
        ${ch.origin ? `<span class="cause">${rich(`缘起：${agoTxt(ch.origin.years)}，${ch.origin.by}批了“${T(ch.origin.label)}”`, 'heart')}</span>` : ''}
        <div class="text">${rich(ch.scene || ch.text, 'chore')}</div>
        ${run.revealed && ch.heart ? `<p class="heart">神识一扫：${rich(ch.heart, 'heart')}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    `<nav class="opts${ch.opts.length > 2 ? ' many' : ''}">${ch.opts.map((o, k) => `<button id="opt-${k}" class="opt${cpay.includes(k) ? '' : ' poor'}" data-act="copt" data-side="${k}"${cpay.includes(k) ? '' : ' aria-disabled="true"'}>${labHtml(esc(T(o.label)), !cpay.includes(k) ? '<span class="risk risk-end">赊不到</span>' : (o.mark ? `<span class="smk wide mk-${o.mark}" title="记进人情账">${MARK_WORD[o.mark] || o.mark}</span>` : '') + endTag(choreFx(o)), marksHtml(cpay.includes(k) && !run.revealed ? touches(run, choreFx(o)) : []))}${run.revealed ? `<span class="fx">${((f, b) => (f ? f + b : b ? b.replace(/^<br>/, '') : nilTxt(o.fx)))(fxHtml(choreFx(o)), ch.dis ? bondSense(null, { aff: { [ch.dis]: o.aff || 0 } }) : '')}</span>` : ''}</button>`).join('')}</nav>
     <div class="tools">${run.desk.some((x) => x.done) ? '' : `<button class="tool" data-act="cback"><img class="ti" src="${art('dao-14')}" alt="">放回</button>`}<button id="sense" class="tool" data-act="csense" ${run.sense <= 0 || run.revealed || !ch.heart ? 'disabled' : ''} ><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button><span class="hint" id="hint">选一句批语</span><button id="seal" class="tool seal-btn" data-act="cseal" disabled>落印</button></div>${senseTip()}`);
    armed = null;
    enter();
  }
  // 庶务亲批的预览：和 sealChore 一样，一季里庶务养道心最多 CHORE_D_MAX 点，精明省钱的那句再亏一点
  const choreFx = (o) => {
    const f = { ...choreFx0(run, run.desk?.[run.choreIdx]?.ch, o) };
    if (f.d > 0) f.d = Math.min(f.d, Math.max(0, CHORE_D_MAX - (run.choreDGain || 0)));
    return f;
  };
  function viewChoreResult() {
    const it = run.desk[run.choreIdx];
    const d = it.done;
    if (soundedLast !== d) { soundedLast = d; audio.sfx(d.by === 'you' || !d.by ? 'plain' : 'page'); }
    const o = it.ch.opts.find((x) => x.label === d.label);
    const mk = o?.mark && MARK_TXT[o.mark] ? mnote(o.mark, `记下了：${esc(T(MARK_TXT[o.mark](o.of || it.ch.markWho || short(it.ch.who))))}`, 'mk-' + o.mark) : '';
    setView(`<p class="sub2 pl">${SEASONS[run.season]} · ${CAT[it.ch.cat] || '庶务'}</p>${backHtml({ pic: choreArt(it.ch), who: it.ch.who, text: `${it.ch.text}。${it.ch.scene && it.ch.scene !== it.ch.text ? it.ch.scene : ''}`, label: d.label, after: d.res, moved: d.moved, ties: d.ties, chore: true }, mk)}`,
      `<button class="go wide" id="goon" data-act="cdone">${nextTxt()}</button>`);
    enter();
    $('goon').focus({ preventScroll: true });
  }
  function armChore(k) {
    const ch = run.desk[run.choreIdx]?.ch;
    if (busy || !ch?.opts[k]) return;
    if (!chorePay(run, ch).includes(k)) { armed = null; $('pi').textContent = ''; ch.opts.forEach((_, j) => $('opt-' + j).classList.remove('on')); $('seal').disabled = true; $('hint').textContent = `最多赊${cn(DEBT_MAX * 10)}`; $('hint').classList.remove('armed'); $('seal').classList.remove('armed'); return; }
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
      setTimeout(() => { busy = false; drawTop(before); viewChoreResult(); }, 200);
    }, 300);
  }

  // 门史：门风、屋子、一年一行
  function openChron() {
    const f = fengOf(meta);
    const fe = meta.feng || {};
    const tot = Object.values(fe).reduce((a, b) => a + b, 0) || 1;
    const fengHtml = `<p class="yb-h">门风${f ? ` · ${FENG_NAME[f]}` : ''}</p><div class="fengs">${Object.entries(FENG_NAME).map(([k, n]) => { const p = Math.round((fe[k] || 0) / tot * 100); return `<p><span>${n}</span><span class="obar"><i style="width:${p}%"></i></span><em>${p}%</em></p>`; }).join('')}</div>`;
    const bHtml = `<div class="blds">${Object.entries(BLD).map(([k, b]) => { const lv = bldLv(meta, k); return `<p class="${lv ? '' : 'off'}"><img src="${BLD_ICON[k] || art('build-7')}" alt=""><b>${b.name}</b><small>${lv ? ['', '一', '二', '三'][lv] + '层' : '老样子'}</small></p>`; }).join('')}</div>`;
    const rows = (meta.chron || []).slice().reverse();
    const own = (g, n) => (n && n !== genName(g) ? ` · ${nam(n)}` : ''); // 第一代没有名字，写的是“第一代掌门”，不写两遍
    // 编年：一代收成一折
    const gens = [];
    for (const e of rows.slice(0, 200)) { if (gens[gens.length - 1]?.g !== e.g) gens.push({ g: e.g, n: e.n, L: [] }); gens[gens.length - 1].L.push(e); }
    const cHtml = gens.length ? gens.map((G) => fold(`第${cn(G.g)}代${own(G.g, G.n)}<small>${cnQ(G.L.length)}条</small>`, G.L.map((e) => `<p class="cl"><span class="dim">第${cn(e.y)}年</span><span>${rich(e.t, 'heart')}</span></p>`).join(''))).join('') : '<p class="note">过完第一年，门史上就有字了。</p>';
    const bsum = Object.keys(BLD).reduce((a, k) => a + bldLv(meta, k), 0);
    const zs = (meta.zhuan || []).slice().reverse().filter((z) => zhuanText(z));
    const zHtml = zs.length ? `<p class="yb-h">历代列传</p>${zs.map((z) => `<details class="zhuan-d"><summary><span>第${cn(z.g)}代${own(z.g, z.name)}${endName(z.end) ? ` · ${esc(endName(z.end))}` : ''}</span></summary><div class="zt">${rich(zhuanParas(z), 'zhuan')}</div></details>`).join('')}` : '';
    $('c-body').innerHTML = `<img class="growth" src="${growthArt(run?.v?.p ?? 30, bsum)}" alt="">${bHtml}${fengHtml}${zHtml}<p class="yb-h">编年</p>${cHtml}`;
    openSheet('chron');
    $('c-close').focus({ preventScroll: true });
  }
  $('c-close').addEventListener('click', () => { $('chron').hidden = true; });
  $('chron').addEventListener('click', (e) => { if (e.target.id === 'chron') $('chron').hidden = true; });

  // 一张帖子（要事、渡劫）
  const tieSay = (a) => ['对你心寒', '跟你有心结', '跟你生分', '敬重你', '跟你亲近', '最信你'][Math.max(-2, Math.min(3, a)) + 2];
  const leftTxt = (n) => (n > 0 ? `寿元还剩${cnQ(n)}年` : '寿元已尽');
  // 渡劫输了赔什么，动手前说清楚
  const hurtTxt = () => { const a = !!run.flags.jie_hurt, y = baoAny(run, 'noHurt') ? 0 : HURT_YEARS[a ? 1 : 0]; return `过两道就成。只过一道，${y ? `折寿${cnQ(y)}年` : '重伤'}；全没过，道消。`; };
  const toxOff = () => { const p = prepState(run, meta, HEIRS); if (p.pill || !p.heart) return 0; const e = prepFor({ ...run, pills: 1 }, meta, HEIRS, true); return e.p.heart ? 0 : run.v.d - e.t.v.d; };
  function prepHtml() {
    const tox = toxOff();
    const p = prepState(run, meta, HEIRS), up = run.realm === REALMS.length - 1, sky = skyAt(absYear(run), skyOf(run));
    const near = p.guard ? null : roster(run, meta, HEIRS).sort((a, b) => b.tie - a.tie || b.realm - a.realm)[0];
    const li = (ok, t, ic) => `<p><img class="mi" src="${art(ic)}" alt=""><b class="${ok ? 'ok' : 'no'}">${ok ? '成' : '缺'}</b>${t}</p>`;
    return `<div class="prep">
      ${li(p.heart, `道心${run.v.d}${p.heart ? '，够了' : `，还差${HEART_OK - run.v.d}`}`, 'base-4')}
      ${li(p.pill, p.pill ? `${nm('破境丹')}${cnQ(run.pills)}颗` : tox ? `没有${nm('破境丹')}。服丹扣${cnQ(tox)}点道心，眼下刚够，这回不炼也行` : `没有${nm('破境丹')}，${run.v.l >= pillCost(meta, run) ? '渡劫前' : ''}现炼要${pillCost(meta, run) * 10}灵石${run.v.l >= pillCost(meta, run) ? '' : '，还不够'}`, 'act-8')}
      ${li(p.guard, p.guard ? `${nm(esc(p.guardName))}护法` : near ? `没人护法。${nm(esc(near.name))}还差${cnQ(2 - near.tie)}层，多顺着${near.she ? '她' : '他'}批` : '没人护法，门里没有内门弟子', 'base-2')}
      <p class="dim">${hurtTxt()}</p>
      ${up ? `<p class="dim"><img class="mi" src="art/svg/sky-${sky.id}.svg" alt="">飞升看天。今年${sky.name}，${sky.fx > 0 ? `每关多${chengTxt(SKY_GOOD)}把握` : sky.fx < 0 ? `每关少${chengTxt(SKY_BAD)}把握` : '不加不减'}。</p>` : ''}
    </div>`;
  }
  // 神识看得见谁跟你近了远了、离心愿近了远了：一人一行，办成、办砸不一样的分开写（几层照名册上写得出的那几层算，跟批完写的一样）
  const tieMv = (aff) => Object.fromEntries(Object.entries(aff || {}).map(([id, n]) => { const a0 = run.aff[id] || 0; return [id, tieLv(Math.max(-4, Math.min(4, a0 + n))) - tieLv(a0)]; }).filter(([, n]) => n));
  function bondSense(a, op) {
    const A = tieMv(op.aff), Z = op.fail ? tieMv(op.fail.aff || op.aff) : A, w = a ? op.wish || 0 : 0, z = a && op.fail ? op.fail.wish ?? w : w, g = a ? gladOf(run.card, op) : null, R = roster(run, meta, HEIRS);
    const say = (n, st, end) => [n ? `<span class="${n > 0 ? 'p' : 'n'}">跟你${n > 0 ? '近' : '远'}${cnQ(Math.abs(n))}层</span>` : '', st ? `<span class="${st > 0 ? 'p' : 'n'}">离心愿${st > 0 ? '近' : '远'}一步</span>` : '', end ? `<span class="${g ? 'p' : 'n'}">${g ? '如愿' : '不算如愿'}</span>` : ''].filter(Boolean).join('，');
    return [...new Set([...(w || z || g != null ? [a.id] : []), ...Object.keys(A), ...Object.keys(Z)])].map((id) => {
      const me = id === a?.id, name = me ? a.name : R.find((x) => x.id === id)?.name, x = say(A[id], me ? w : 0, me && g != null), y = say(Z[id], me ? z : 0, me && g != null);
      return !name ? '' : x === y ? (x ? `<br>${nam(name)}${x}` : '') : (x ? `<br><b class="fk">成</b>${nam(name)}${x}` : '') + (y ? `<br><b class="fk no">败</b>${nam(name)}${y}` : '');
    }).join('');
  }
  // 这句会不会送掉谁（盲玩：“让陆青断后”，神识只写弟子−2，没说陆青是不是就没了）
  const FATE = { dead: ['n', '回不来了'], gone: ['n', '下山，不再回来'], back: ['p', '回青崖'] };
  const fateHtml = (op) => Object.entries(op.fate || {}).map(([id, f]) => (FATE[f] && HEIRS[id] ? `<br>${nam(HEIRS[id].name)}<span class="${FATE[f][0]}">${FATE[f][1]}</span>` : '')).join('');
  // 涨的那几样已经到顶：说满了，不说“没什么变化”（盲玩：名声一百，神识写“成 没什么变化”，怪）
  const fullTxt = (k) => (k?.length ? `<span class="fu">${k.map((q) => MK_NAME[q]).join('、')}满了</span>` : '');
  const nilTxt = (fx) => { const k = fullKeys(run, fx); return k.length ? `${k.map((q) => MK_NAME[q]).join('、')}满了，不再涨` : '没什么变化'; };
  const seeFx = (o, fx) => { const h = fxHtml(o), k = fullKeys(run, fx, o); return h ? h + (k.length ? ' ' + fullTxt(k) : '') : nilTxt(fx); }; // 神识：这一头会动哪几样；到顶的写“名声满了”
  function senseHtml(side) {
    const o = outcomes(run, side);
    const op = optOf(run.card, side);
    const ok = o.ok;
    const a = run.card?.arc, sn = op.do || op.fail?.do ? seatNote(op.do, op.fail?.do) : '', more = `${sn ? `<br>${sn}` : ''}${bondSense(a, op)}${fateHtml(op)}${op.prep ? `<br>${prepTxt(op.prep)}` : ''}`;
    if (!o.bad) return (fxHtml(ok) ? seeFx(ok, op.fx) : op.retreat || more ? '' : nilTxt(op.fx)) + (fxHtml(ok) ? more : more.replace(/^<br>/, ''));
    return `<span class="fs"><b class="fk">成</b>${seeFx(ok, op.fx)}</span> <span class="fs"><b class="fk no">败</b>${seeFx(o.bad, op.fail?.fx)}</span>${more}`; // 一行放得下就并排，放不下各占一行，不混着折
  }
  // 准备点：哪一样的把握涨了、跌了
  const prepTxt = (prep, now) => Object.entries(prep || {}).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? 'p' : 'n'}">看${PILLARS[k].name}那场，把握${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * PREP_PT * 100))}%${now ? `，眼下${cheng(questOdds(run, k))}${questFull(run, k) ? '，到顶了' : ''}` : ''}</span>`).join(' ');
  // 批语动到下回论剑会的（神识看得到），一行写完：论剑会：对面战力各−7，砸了各+5
  function seatNote(a, z) {
    const g = (n, good) => `<span class="${good ? 'p' : 'n'}">各${n > 0 ? '+' : '−'}${Math.abs(n)}</span>`, say = (D, bare) => [D?.buff ? `${bare?.buff ? '' : '自己人战力'}${g(D.buff, D.buff > 0)}` : '', D?.foe ? `${bare?.foe ? '' : '对面战力'}${g(D.foe, D.foe < 0)}` : '', D?.guest ? '客卿白来助拳' : ''].filter(Boolean).join('，');
    a = doReal(meta, a); z = doReal(meta, z);
    const x = say(a), y = say(z, a);
    return x || y ? `论剑会：${[x, y ? `砸了${y}` : ''].filter(Boolean).join('，')}` : '';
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
    metBy(T(c.who));
    const trial = c.trial !== undefined;
    const keys = optKeys(c);
    const pages = cardPages(c);
    const pg = Math.min(run.pg || 0, pages.length - 1);
    const lastPg = pg >= pages.length - 1;
    const canBack = !trial && !c.part && run.season > 0 && !run.desk?.some((it) => it.done); // 夏秋案头摆着两件，看过了能放回；批过头一件，第二件就接着批
    const body = `<div class="text">${rich(pages[pg], c.letter ? 'body' : 'text', seenUpTo(pages, pg, c.letter ? 'body' : 'text', rvNames(c.who)), rvNames(c.who))}</div>`;
    const top = trial
      ? `<p class="sub2">${trialHead(c.trial, run.trial.safe)}</p>`
      : c.quest ? `<p class="sub2 pl">${SEASONS[run.season]} · ${esc(c.quest.name)}</p>`
      : c.id === 'yishi' ? `<p class="sub2${jingOf(run).note || seatLeft(run, meta) <= 0 ? '' : ' pl'}">${jingOf(run).note ? `<span class="jing${jingCls()}">${jingOf(run).name}</span> ${jingSay()}` : '春 · 开年议事'}${seatLeft(run, meta) <= 0 ? ' <span class="jing">今冬论剑会</span>' : ''}</p>`
      : `<p class="sub2 pl">${SEASONS[run.season]} · ${c.arc ? `${esc(c.arc.name)} · ${esc(c.arc.text)}` : c.old?.world ? '江湖又起' : c.world ? '江湖大事' : c.rival ? '论剑会' : '要事'}</p>`;
    // 渡劫：每句批语都明说是稳路还是险路、几成把握、花多少
    // 把握 = 这句批语本身办不办得成 × 这一关扛不扛得住
    const nerveOn = () => !!run.trial && run.trial.step < 2 && !run.trial.safe && Math.max(0, ...nerveUps(run)) >= 3; // 这一关走险过了，后头还有关要过
    const trialLine = (o, k) => {
      const tp = run.trial.prep || {}, tb = run.trial.bonus || 0, i = run.trial.step;
      const p = (o.fail ? outcomes(run, k).odds : 1) * (o.safe ? stepOdds(run, tp, i, tb) : riskOdds(run, tp, i, tb));
      // 引擎先扣批语本身的灵石，再按剩下的库存算稳路的钱，这里照同样顺序算
      const l1 = Math.min(999, Math.max(-DEBT_FLOOR, run.v.l + (scaled(run, o.fx || {}).l || 0)));
      const spend = run.v.l - l1 + (o.safe ? safeCost({ v: { l: l1 } }) : 0);
      // 批语自带的名声、道心、弟子也写上（文字复查：神识写“道心+2”，真加了 3 到 9）；没过时不一样的分开写
      const noL = (f) => Object.fromEntries(Object.entries(f || {}).filter(([q, v]) => q !== 'l' && v)), R = outcomes(run, k), ok = noL(R.ok), bad = o.fail ? noL(R.bad) : ok;
      const same = JSON.stringify(ok) === JSON.stringify(bad), dUp = o.safe ? 0 : Math.min(RISK_D, 100 - run.v.d - (ok.d || 0));
      const more = [spend > 0 ? `<span class="n">灵石−${spend * 10}</span>` : spend < 0 ? `<span class="p">灵石+${-spend * 10}</span>` : '', same ? fxHtml(ok) : '', o.safe ? (same ? '' : `<span class="fs"><b class="fk">过</b>${fxHtml(ok) || '没什么变化'}</span> <span class="fs"><b class="fk no">没过</b>${fxHtml(bad) || '没什么变化'}</span>`) : `过关<span class="p">寿元+${RISK_LIFE}</span>${dUp > 0 ? ` <span class="p">道心+${dUp}</span>` : ''}${nerveOn() ? ((U) => ` <span class="nb">${U.length < 2 || !U[0] ? '末一关' : !U[1] ? '下一关' : U[0] === U[1] ? '后头每关' : '后头两关'}扛劫<span class="p">把握${[...new Set(U)].filter(Boolean).map((u) => `+${u}%`).join('、')}</span></span>`)(nerveUps(run)) : ''}`].filter(Boolean).join(' ');
      return { p, more, owe: drainTxt({ l: -spend }, false), marks: [...(spend ? [{ k: 'l', big: isBigMove(run, 'l', Math.abs(spend)) }] : []), ...(o.safe ? [] : [{ k: 'life' }]), ...touches(run, o.safe ? ok : { ...ok, d: (ok.d || 0) + RISK_D }, bad)] };
    };
    const riskTag = (o, p) => `<span class="risk${isRisky(o) || p < 0.5 ? '' : ' mild'}${giftOf(run, o) > 0 ? ((sawGift = true), ' gift" title="宝贝在帮忙') : ''}">${isRisky(o) ? '险 · ' : ''}${cheng(p)}</span>`;
    const pays = payable(run, c);
    // 开年议事、闭关：付不起的按不下去，点一下钱伯还是报价（quoteOf）
    const rawOpt = (o, k) => {
      const out = outcomes(run, k), pay = pays.includes(k), pc = o.retreat ? trialChance(run, prepState(run, meta, HEIRS), skyFx(run), DECK, meta) : 0;
      const tag = o.retreat ? `<span class="risk${pc >= 0.85 ? ' mild' : ''}">${pc >= 0.85 ? '' : '险 · '}${cheng(pc)}</span>` : !pay ? '<span class="risk risk-end">灵石不够</span>' : (o.fail ? riskTag(o, out.odds) : '') + endTag(out.ok, false, out.bad);
      return `<button id="opt-${k}" class="opt raw${pay ? '' : ' poor'}" data-act="opt" data-side="${k}" ${pay ? '' : 'aria-disabled="true"'}>${labHtml(esc(T(o.label)), tag, marksHtml(pay ? [...touches(run, out.ok, out.bad), ...(o.do?.buff || o.do?.foe ? [{ k: 'seat' }] : [])] : []))}</button>`;
    };
    const opt = (k) => {
      const o = optOf(c, k);
      if (!trial && (o.raw || c.raw)) return rawOpt(o, k);
      const tl = trial ? trialLine(o, k) : null;
      const out = outcomes(run, k), round = c.quest?.step === 'round', pay = pays.includes(k), et = trial ? '' : endTag(out.ok, o.end && o.end !== 'up', out.bad, o.fail?.end && o.fail.end !== 'up'); // 花光、欠账跟把握一起写
      const tag = trial ? `<span class="${o.safe ? 'risk risk-safe' : 'risk'}">${o.safe ? '稳' : '险'} · ${cheng(tl.p)}</span>${tl.owe ? `<span class="risk risk-end">${tl.owe}</span>` : ''}`
        : !pay ? '<span class="risk risk-end">赊不到</span>' : et + (/>绝路/.test(et) ? '' : o.fail || o.qk ? riskTag(o, o.qk ? questOdds(run, o.qk, o.bold) : out.odds) : round ? `<span class="risk ${o.win ? 'risk-safe' : 'mild'}">${o.win ? '必过' : '认输'}</span>` : '');
      const marks = trial ? tl.marks : [...touches(run, out.ok, out.bad), ...([o.do, o.fail?.do].some((D) => D?.buff || D?.foe || D?.guest) ? [{ k: 'seat' }] : [])];
      const fx = run.revealed ? `<span class="fx">${trial ? tl.more : senseHtml(k)}</span>` : '';
      return `<button id="opt-${k}" class="opt${pay ? '' : ' poor'}" data-act="opt" data-side="${k}"${pay ? '' : ' aria-disabled="true"'}>${labHtml(esc(T(o.label)), tag, marksHtml(pay && !run.revealed ? marks : []))}${fx}</button>`;
    };
    let ops = []; const manyOpts = (L) => L.length > 2 || run.revealed || L.some((h) => h.split('class="risk').length > 2); // 三句以上、神识看过的、一句上挂着两块小牌的，上下排
    if (lastPg) ops = keys.map(opt);
    setView(`${top}
      <article class="card enter${trial ? ' trial' : ''}${c.letter ? ' is-letter' : ''}${pages.length > 1 ? ' paged' : ''}" id="card">
        ${illHtml(c.id === 'yishi' ? art(JING_PIC[run.jing] || JING_PIC.ping) : cardArt(c), trial ? null : faceOf(T(c.who), moodOfText(c.text)))}
        <p class="who${trial ? '' : ` ${storyTag(c, c.newyear)[1]}`}" id="who"><span class="tg">${trial ? '渡劫' : c.letter ? '书信' : storyTag(c, c.newyear)[0]}</span><span class="whn">${whoHtml(c.who)}</span>${actors(castCard(c)).length ? `<button type="button" class="rw-card" aria-haspopup="dialog" aria-label="人物志">${faceFor(castCard(c)) ? `<img alt="" src="${faceFor(castCard(c))}">` : ''}人物志</button>` : ''}</p>
        ${pg === 0 ? causeHtml(c, true) : ''}
        ${c.letter ? letterHtml(c.letter, body, pg === 0, lastPg) : body}
        ${pageDots(pg, pages.length)}
        ${lastPg && c.id === 'ask' ? prepHtml() : ''}
        ${lastPg && c.id === 'yishi' ? `<div class="quote" id="quote">${quote0()}</div>` : ''}
        ${lastPg && run.revealed && c.heart ? `<p class="heart">神识一扫：${rich(c.heart, 'heart')}</p>` : ''}
        <p class="pi" id="pi"></p>
        <span class="stamp" id="stamp" aria-hidden="true"><b>青崖</b><b>掌门</b></span>
      </article>`,
    !lastPg ? `<button class="go wide" id="pgnext" data-act="pgnext">往下看 <small>${pg + 1}/${pages.length}</small></button>${canBack ? `<div class="tools"><button class="tool" data-act="back"><img class="ti" src="${art('dao-14')}" alt="">放回</button></div>` : ''}`
    : `<nav class="opts${c.id === 'ask' ? ' ask' : manyOpts(ops) ? ' many' : ''}">${ops.join('')}</nav>
     <div class="tools">${canBack ? `<button class="tool" data-act="back"><img class="ti" src="${art('dao-14')}" alt="">放回</button>` : ''}${c.raw && !c.heart ? '' : `<button id="sense" class="tool" data-act="sense" ${run.sense <= 0 || run.revealed ? 'disabled' : ''}><img class="ti" src="${art('act-7')}" alt="">神识 <b>${run.sense}</b></button>`}<span class="hint" id="hint">${trial ? `${safeCost(run) > 0 ? '稳路开护阵，花灵石' : run.v.l > 0 ? '灵石不多，稳路不花' : '库里空了，稳路不花'}<br>${nerveOn() ? '险路过了，后头更稳' : safeCost(run) > 0 ? '险路不花，过了添寿' : '险路过了添寿'}` : c.quest?.step === 'round' ? `第${cn(c.quest.i + 1)}场 · 看${esc(c.quest.pillar)}<br>${c.quest.i === 0 ? '三场过两场算赢' : meta.quest?.wins ? `已过${cnQ(meta.quest.wins)}场${meta.quest.wins >= 2 ? '，赢定了' : ''}` : '一场还没过'}` : c.id === 'ask' ? `寿元还剩${cnQ(Math.max(0, lifeLeft(run)))}年` : run.sore && keys.some((k) => optOf(c, k)?.fail && !optOf(c, k).qk) ? `长记性<br>把握多${run.sore > 1 ? '两' : '一'}成` : c.id === 'yishi' ? '挑一样办' : run.sense <= 0 && !run.revealed && !c.raw && tipOnce('sense0', true) ? '神识用完了<br>开春再回' : '选一句批语'}</span><button id="seal" class="tool seal-btn" data-act="seal" disabled>落印</button></div>${c.raw ? '' : senseTip(keys.length)}`);
    armed = null;
    enter();
    if (run.revealed) toHeart(); // 神识看过、放回又拿起来的：那句在底下，滚到看得见
  }

  // 钱伯报价：yishi.js 每样写好一句，{c} 换成眼下的价钱；付不起的，说还差多少
  // 跟论剑会有关的，报一声眼下几成、办了能到几成（盲玩：三百灵石赎断剑，赢面还是不到一成，花完才知道）
  const seatQuote = (o) => {
    const D = o.do, S = meta.seat, P = D?.redeem && meta.pawn?.id, B = P && BAO[P], back = B && (B.pow || B.rival || B.redo) && (run.bao || []).length < BAO_MAX ? P : null; // 箱子满了要换一样出来，换哪样还不知道，不报
    if (!S?.kinds || !(D?.buff || D?.foe || back)) return '';
    const R = doReal(meta, D), p0 = powLine(run, meta, HEIRS).odds, a = oddsTxt(p0);
    const p1 = powLine(back ? { ...run, bao: [...(run.bao || []), back] } : run, { ...meta, seat: { ...S, buff: (S.buff || 0) + (R.buff || 0), foeMod: (S.foeMod || 0) + (R.foe || 0) } }, HEIRS).odds, b = oddsTxt(p1);
    return `眼下${a}把握，${back ? '赎回来' : '办了'}${a !== b ? `能到${b}` : p1 - p0 >= 0.03 ? '能再高一点' : '也高不了多少'}。`;
  };
  const quote0 = () => `<p class="dim">点一样，听${nam(stew())}报价。</p>`;
  const quoteOf = (o) => {
    if (o.skip) return quote0(); // “就办这些”：前头那样的报价收走
    const l = o.fx?.l || 0, c = cn(Math.abs(l) * 10), short0 = l >= 0 || run.v.l + l >= 0 ? 0 : -l - run.v.l;
    const t = T(o.say || [l < 0 ? '{c}灵石。' : l > 0 ? '能进{c}灵石。' : '', o.note ? `${o.note}。` : ''].join('') || '不花钱。').replaceAll('{c}', c) + seatQuote(o);
    return rich(`“${t}${short0 > 0 ? `库里还差${cn(short0 * 10)}灵石。` : ''}”`, 'text');
  };
  function arm(side) {
    const o = !busy && optOf(run.card, side);
    if (!o) return;
    // 开年议事：钱伯报价，滚到看得全
    if ($('quote')) {
      const V = $('view'), Q = $('quote');
      Q.innerHTML = quoteOf(o);
      // 报价一长，开头那几句从末一句起让开，够了就停：题头不给顶出去。换一句先放回来再量，同一句批语只有一个样子
      const C = $('card'), tx = C.querySelector('.text'), lead = tx ? [...tx.querySelectorAll('.ts-ln, .ts-say')] : [], over = () => V.scrollHeight - V.clientHeight > 1;
      const sq = (C.dataset.sq ??= ['tight2', 'tight3'].filter((k) => C.classList.contains(k)).join(' ')).split(' ').filter(Boolean), all = lead.length; // 刚翻开时收过的行距
      C.classList.add(...sq);
      for (const e of [tx, ...lead]) if (e) e.style.display = '';
      while (lead.length && over()) lead.pop().style.display = 'none';
      if (tx && !lead.length) tx.style.display = 'none';
      if (sq.length && lead.length < all) { C.classList.remove(...sq); if (over()) C.classList.add(...sq); } // 让了句子，放得下就把行距放回来
      V.scrollTop = V.scrollHeight;
    }
    if (!payable(run, run.card).includes(side)) { armed = null; $('pi').textContent = ''; for (const k of optKeys(run.card)) $('opt-' + k).classList.remove('on'); $('seal').disabled = true; $('hint').textContent = optOf(run.card, side).raw || run.card.raw ? '灵石不够' : `最多赊${cn(DEBT_MAX * 10)}`; $('hint').classList.remove('armed'); $('seal').classList.remove('armed'); return; }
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
      const before = topBefore = { ...run.v };
      const illustrated = special(run.card), pic0 = cardArt(run.card), o0 = optOf(run.card, side), yp = run.card.id === 'yishi' && (o0.pic || YI_PIC[o0.yi]);
      choose(run, side, rng, meta, HEIRS);
      if (run.last && yp) run.last.pic = art(yp);
      else if (illustrated && run.last) run.last.pic = illustrated.src;
      else if (run.last && !run.last.trial && pic0) run.last.pic = pic0; // 后果页用同一张画（旧事重提的字换过，按字找不回来）
      save();
      $('card').classList.add('gone');
      setTimeout(() => { busy = false; if (o0?.skip && !run.over) { step(); return render(before); } drawTop(before); viewResult(); }, 200); // skip：没有下文的批语，不单独翻一页
    }, 300);
  }

  // 帖子翻过来：后来怎么样了
  const KIND_K = { talk: 'm', money: 'l', people: 'p', mind: 'd' };
  const KIND_SEE = { fight: '修为越高', talk: '名声越高', money: '灵石越多', people: '弟子越多', mind: '道心越高' }; // 办砸了，说清楚这种事看哪一项
  // 小签一条：左边两三个字的签，右边一句话；折了行跟头一行的字对齐，末尾不带句号
  const mnote = (b, x, cls = '') => `<p class="mark-note${cls ? ' ' + cls : ''}"><b>${b}</b><span>${String(x).replace(/。$/, '')}</span></p>`;
  function illHtml(src, face, small = false, cap = '') {
    if (!src && !face) return '';
    const plate = byPicture.get(src);
    const label = plate ? ` data-plate="${plate.id}" data-caption="${esc(plate.series + ' · ' + plate.title)}"` : cap ? ` data-caption="${esc(cap)}"` : '';
    return `<figure${label} class="ill${small ? ' small' : ''}">${src ? `<img class="sc" src="${src}" alt="">` : ''}${face ? `<img class="fc" src="${face}" alt="">` : ''}</figure>`;
  }
  // 后果分页：after 写成数组的，一页一页看（page 是第几页）；最后一页才出数值变化
  function backHtml(last, extra = '', page = 0) {
    const verdict = last.failed ? '败' : last.risky || last.rolled ? '成' : '';
    const t = last.taught;
    const pre = [last.text, ...(Array.isArray(last.pages) ? last.pages : [])].filter(Boolean);
    const orig = last.text ? `<div class="orig" hidden>${(() => { const seen = new Set(); return pre.map((x) => `<div class="text">${rich(x, 'text', seen)}</div>`).join(''); })()}</div>` : '';
    const ap = pagesOf(last.after || '这件事就这么定了。');
    const i = Math.min(page, ap.length - 1);
    const end = i >= ap.length - 1;
    const mood = moodOf(last.moved, last.failed);
    const txt = rich(ap[i], 'after', seenUpTo(ap, i, 'after', rvNames(last.who)), { tail: end, ...rvNames(last.who) }); // 末句单独成段只在最后一页
    const nTs = (txt.match(/ts-s/g) || []).length; // 逐句淡入几句：数值变化等字出完再出
    const bare = !!last.was && i > 0, rose = bare && run.realm > last.was.realm; // 渡劫结果的第二页：标题写“渡劫”，盖“成”或“伤”；图、批语、前情头一页看过了
    return `<article class="card result enter${(bare ? !rose : last.failed) ? ' failed' : ''}${last.trial ? ' trial' : ''}${bare ? ' bare' : ''}" id="card">
        ${bare ? (run.realm > last.was.realm ? illHtml(art('realm-4'), null, true) : '') : illHtml(last.pic, faceOf(T(last.who), mood), true)}
        ${bare ? `<p class="who" data-verdict="${rose ? '成' : '伤'}">渡劫</p>` : `<p class="who" data-verdict="${verdict}"><span class="whn">${whoHtml(last.who)}</span>${orig ? '<button class="flip" data-act="flip" aria-label="翻回去看前情">前情 ↺</button>' : ''}</p>${orig}
        <p class="pi">${esc(T(last.label))}</p>`}
        <div class="text">${txt}</div>
        ${pageDots(i, ap.length)}
        ${(last.was ? i === 0 : end) ? `<p class="moved" style="--d:${Math.min(6, nTs * 0.6 + 0.2).toFixed(1)}s">${last.life ? `<span class="p">寿元+${last.life}</span> ` : ''}${fxHtml(last.moved)}${last.full ? ' ' + fullTxt(last.full) : ''}${t ? ` <span class="p">${nam(t.name)}修为 ${Math.floor(t.x0)} → ${Math.floor(t.x1)}</span>` : ''}${nearHtml(last)}</p>
        ${last.nerve ? mnote('胆气', last.nerve === 5 ? '后头的把握更足' : `后头每关的把握多${chengTxt(RISK_NEXT)}`, 'mk-恩 nob') : ''}${last.failed && last.odds ? `<p class="dim">原有${cheng(last.odds)}把握。${KIND_SEE[last.kind] && run.v[KIND_K[last.kind]] !== 0 ? `${KIND_SEE[last.kind]}，这种事越容易成。` : ''}</p>${last.sore ? mnote('长记性', `下一件事的把握多${last.sore > 1 ? '两' : '一'}成`, 'mk-恩 nob') : ''}` : ''}` : ''}${end ? extra : ''}
      </article>`;
  }
  // 弟子的心愿近了还是远了，跟得失的数写在一行，不用滚就看得见
  // 谁跟你近了几层、远了几层也写上（盲玩：“明明是好结局，数字只有名声−3，像白选”）。不在名册上的不写
  const wishLeft = (id, w) => { const A = arcInfo(run, meta, id, DECK); return !A?.gap ? (w > 0 ? '够了' : '还是够的') : `${A.last ? '终究' : '还'}差${cnQ(A.gap)}步`; };
  const nearHtml = (last) => {
    const h = last.heart?.wish ? last.heart : null, R = last.ties ? roster(run, meta, HEIRS) : [], out = [];
    for (const [id, n] of Object.entries(last.ties || {})) { const d = R.find((x) => x.id === id); if (d) out.push({ name: d.name, n, w: h?.arc === id ? h.wish : 0 }); }
    if (h && !out.some((x) => x.w)) out.push({ name: h.name, n: 0, w: h.wish });
    return out.map(({ name, n, w }) => ` <span class="wish${n * w < 0 ? ' mix' : n + w > 0 ? '' : ' far'}">${[n ? `跟你${n > 0 ? '近' : '远'}了${cnQ(Math.abs(n))}层` : '', ...(w ? [`离心愿${w > 0 ? '近' : '远'}了一步`, wishLeft(h.arc, w)] : [])].filter(Boolean).map((t, i, A) => `<span class="nb">${i ? '' : nam(name)}${t}${i < A.length - 1 ? '，' : ''}</span>`).join('')}</span>`).join('');
  };
  // 弟子主线、大目标批完以后多写一条（样子同庶务的“记下了”）
  function heartHtml(h) {
    if (!h) return '';
    const row = (b, x, cls = '') => mnote(b, x, cls.trim());
    const out = [];
    if (h.end) out.push(row(h.glad ? '如愿' : '结局', `${nam(h.name)}：${esc(h.end)}`, h.glad ? ' mk-恩' : ''));
    if (h.prep) out.push(row('准备', prepTxt(h.prep, true)));
    if (h.round) out.push(row(`第${cn(h.round)}场`, `${h.ok ? '过了' : '没过'}。${h.last ? { win: `三场过了${cnQ(h.wins)}场，赢了。`, mid: '三场只过了一场，保住一半。', lose: '三场都没过，输了。' }[h.r] : ''}`, h.ok ? ' mk-恩' : ' mk-怨'));
    if (h.legacy) { const L = h.legacy, g = Object.entries(L.got || {})[0]; out.push(row('余泽', `${rich(`${L.name}：${L.line}`, 'heart')}${L.same ? `这样的好处已经有两份，${g ? `今年先折成<span class="p">${NAME[g[0]]}+${SHOW(...g)}</span>` : '先排着'}${L.more ? `，往后再多续${cnQ(L.more)}年` : ''}。` : ''}`, ' mk-恩')); }
    return out.join('');
  }
  const picFor = (last) => { const c = DECK.find((x) => x.who === last.who && x.text === last.text); return c ? cardArt(c) : last.trial ? art(last.failed ? 'jie_thunder2' : 'realm-4') : null; };
  // 看完这一件，往下是什么
  function nextTxt() {
    if (run.over) return '……';
    if (run.trial) return '下一道劫';
    if (run.retreatPending) return '进石室';
    if (run.last && nextCard(run, DECK, meta)) return '往下看';
    if (run.baoPick) return run.baoPick.back ? '看换哪一样' : '看是哪三样';
    if (run.season < 3 && !run.trialYear && run.desk.some((it) => !it.done && stands(run, it, DECK, meta, HEIRS))) return '下一件';
    if (run.start) return meta.lastEnd === 'l-0' ? '去祖师堂看看' : meta.lastEnd === 'pass' ? '收拾空下来的屋子' : '收拾老掌门的屋子';
    if (run.season >= 3) return '过年';
    if (run.trialYear || run.season === 2) return seatDue(run, meta) ? '入冬，去州城' : '入冬，过年';
    return `入${SEASONS[run.season + 1]}`;
  }
  // 开年议事办完一样，库里的钱还够再办一样：接着议，或者往下走
  const yiMore = () => run.season === 0 && run.yiRest && !run.over && !run.retreatPending && !run.baoPick && !nextCard(run, DECK, meta) && !!yishiMore({ ...run });
  // 名声过了十五那条线：顶上每年的灵石一下跳几十，说一声为什么（盲玩：名声+7，灵石从每年−18 变成 +28，看不懂）
  function fameHtml(last) {
    const d = last.moved?.m || 0, a = run.v.m, b = a - d;
    if (!d || run.over || (b < FAME_LOW) === (a < FAME_LOW)) return '';
    return mnote('香火', a < FAME_LOW ? `名声低过${FAME_LOW}，香火只剩一半` : `名声回到${FAME_LOW}，香火不再减半`, `mk-${a < FAME_LOW ? '怨' : '恩'} nob`);
  }
  // 开年议事办完另得的那几样，小签写是哪一类
  const gotTag = (x) => (Object.values(WORKS).some((w) => x.startsWith(`${w.name}：`)) ? '建成' : /回到了箱子里|赎回来/.test(x) ? '赎当' : /近了一层$/.test(x) ? '人心' : /修为|成了(?:筑基|金丹|元婴)$/.test(x) ? '长进' : /每季\+/.test(x) ? '进项' : /来助拳/.test(x) ? '客卿' : '得');
  // 论剑会的铺垫，把握涨了多少（盲玩：战力各+5、−7，看不出有什么用）
  const oddMv = (p0) => { if (p0 == null || !meta.seat?.kinds) return ''; const p = powLine(run, meta, HEIRS).odds, d = Math.round((p - p0) * 100); return d ? `，把握${d > 0 ? '+' : '−'}${Math.abs(d)}%，眼下${oddsTxt(p)}` : `，把握没动，眼下还是${oddsTxt(p)}`; };
  function viewResult() {
    const last = run.last;
    if (soundedLast !== last) {
      soundedLast = last;
      if (last.trial && !run.trial && run.news?.type === 'rise' && !last.was) audio.sfx('rise');
      else if (last.trial) audio.sfx(last.failed ? 'thunder' : 'good');
      else audio.sfx(last.failed ? 'fail' : last.risky ? 'good' : 'plain');
    }
    const nx = nextCard(run, DECK, meta), btn = nextTxt();
    const ap = pagesOf(last.after || ' ');
    const lpg = Math.min(run.lpg || 0, ap.length - 1);
    const endPg = lpg >= ap.length - 1;
    if (last.was && endPg && soundedEnd !== last) { soundedEnd = last; audio.sfx(run.news?.type === 'rise' ? 'rise' : 'fail'); }
    // 渡劫三关只过一关：人活着，但重伤折寿，说清楚掉了什么
    const hurt = last.trial && !run.trial && run.news?.type === 'hurt' && !run.over && (!last.was || endPg);
    const again = hurt && run.x <= 25, hurtY = hurt ? run.news.yrs ?? HURT_YEARS[again ? 1 : 0] : 0;
    const hurtBox = hurt ? `<div class="prep"><p class="dim">${hurtY ? `<span class="nb">寿元<b class="no">−${hurtY}年</b></span>${lifeLeft(run) > 1 ? `，<span class="nb">还剩${cnQ(lifeLeft(run))}年</span>` : lifeLeft(run) === 1 ? '，今年是最后一年' : '，折过了寿限，撑不过今年'}。` : lifeLeft(run) <= 1 ? '今年是最后一年。' : ''}<span class="nb">修为跌回<b class="no">${run.x}</b></span>${(run.news.d ?? 10) > 0 ? `，<span class="nb">道心<b class="no">−${run.news.d ?? (again ? 15 : 10)}</b></span>` : ''}。</p>
        ${lifeLeft(run) > 1 ? `<p class="dim">${again ? '伤得比上回重。养好了还能再闭关。' : '养好了还能再闭关。同一境界再败一回，伤得更重。'}</p>` : ''}</div>` : '';
    // 破境：得了什么，一样一行
    const G = last.was && endPg && !run.over && run.news?.type === 'rise' ? run.news.gain : null;
    const riseBox = G ? (() => {
      const me = fighters(run, meta, HEIRS)[0], pw = (r, x) => powAt(run, meta, { ...me, realm: r, x }, me.k), to = (a, b, u = '') => `${a} → <b class="p">${b}${u}</b>`;
      const row = (ic, k, t) => `<p><img class="mi" src="${ic}" alt=""><b class="ok">${k}</b>${t}</p>`;
      return `<div class="prep gain">${row(mkIcon('life'), '寿元', to(...G.life))}${row(mkIcon('seat'), '战力', `${to(pw(run.realm - 1, last.was.x), pw(run.realm, run.x))}，修满到${pw(run.realm, 100)}`)}${row(art('act-7'), '神识', `最多${to(...G.sense, '次')}，每年回${cnQ(1 + baoSum(run, 'sense'))}次`)}${G.lv[1] > G.lv[0] ? row(art('base-5'), '屋子', `能修到<b class="p">${cn(G.lv[1])}层</b>了`) : ''}${G.dis.length ? row(mkIcon('p'), '弟子', `听你讲关窍，${G.dis.map((t) => `<span class="nb">${t.replace(/^(.+?)(修为|成了)/, (_, n, w) => `${nam(n)}${w}`).replace(/[+−]\d+/g, (q) => `<span class="p">${q}</span>`)}</span>`).join('，')}`) : ''}</div>`;
    })() : '';
    setView(`<p class="sub2${hurt && !last.was ? '' : ' pl'}">${last.trial ? `渡劫${last.no != null ? ` · 第${cn(last.no + 1)}道劫 · <b class="${last.pass ? 'pass' : 'hurt'}">${last.pass ? '过了' : '没过'}</b>` : ''}` : SEASONS[run.season]}${hurt && !last.was ? ` · <b class="hurt">没成，人还活着${hurtY ? `，折寿${cnQ(hurtY)}年` : ''}</b>` : ''}</p>${backHtml({ ...last, pic: last.pic || picFor(last) }, (last.did || []).map((x, i, L) => { const bad = /上场的人战力各−|对面三人战力各\+|每季−/.test(x); const lj = /^下回论剑会，/.test(x); return mnote(lj ? '论剑会' : bad ? '失' : gotTag(x), rich(T(lj ? x.replace(/^下回论剑会，/, '').replace('上场的人', '自己人').replace('对面三人', '对面') + (L.slice(i + 1).some((y) => /^下回论剑会，/.test(y)) ? '' : oddMv(last.odd)) : x), 'heart').replace(/[+−]\d+%?/g, (m) => `<span class="${bad ? 'n' : 'p'}">${m}</span>`), `mk-${bad ? '怨' : '恩'} nob`); }).join('') + hurtBox + riseBox + (last.moved?.x < 0 && !last.trial && !last.failed && tipOnce('xdn', true) ? '<p class="dim">修为也会掉：误了练功、伤了元气，都要掉几点。</p>' : '') + heartHtml(last.heart) + fameHtml(last), lpg)}`,
      endPg ? `${yiMore() ? `<div class="two"><button class="go again" data-act="goon">再办一样<small>${run.yiN >= 2 ? '贵一倍' : '贵一半'} · 库里${run.v.l * 10}灵石</small></button><button class="go" id="goon" data-act="yidone">${btn}</button></div>` : `<button class="go wide${nx ? ' chain' : ''}" id="goon" data-act="goon">${btn}</button>`}` : `<button class="go wide" id="lpgnext" data-act="lpgnext">往下看 <small>${lpg + 1}/${ap.length}</small></button>`);
    enter();
    ($('goon') || $('lpgnext')).focus({ preventScroll: true });
  }

  // ---------- 挑宝贝 ----------
  const turn = (L, i, h) => [h, ...L[((i % L.length) + L.length) % L.length]]; // 一回一套话，轮着来（盲玩：领彩头的开头看了四遍，一字不差）
  const BAO_SAY = {
    start: () => (meta.lastEnd === 'l-0' ? ['祖师的匣子', `祖师牌位后头压着一只匣子，封条是开山那年贴的。断炊那些日子，${prevName(meta)}也没有动它。`, `${stew()}说，祖上的规矩，新掌门只能拿一样，剩下的照原样封回去。`] : run.gen === 1 ? ['枕头底下', '老掌门的枕头底下压着一只旧匣子，里头三样东西。', `${stew()}说，祖上的规矩，新掌门只能拿一样，剩下的随他入土。`] : meta.lastEnd === 'pass' ? ['留下的匣子', `${prevName(meta)}的屋子搬空了，枕头没有带走，底下压着一只匣子，三样东西，你一样也没见过。`, '匣盖里贴着一张条子：“拿一样，剩下的照原样锁回去。”'] : ['枕头底下', `${prevName(meta)}的枕头底下也压着一只匣子，三样东西，你一样也没见过。`, ['old', 'jie'].includes(meta.lastEnd) ? '拿一样，剩下的随他入土。' : '拿一样，剩下的照原样锁回去。']),
    win: () => turn([
      ['彩头摆在红布上，一共三样，拿布角压着。', '赢的人先挑，只能挑一样。'],
      ['盟里的执事抬出一条长案，三样东西都蒙着布，他一块一块揭开。', '“赢家先挑，只挑一样。”'],
      ['执事认得你，没等你开口，先把案上的灯芯挑亮了。', '三样东西，你拿走一样，剩下的归别家。'],
      ['没赢的几位掌门也没走，站在廊下，伸长了脖子看。', '案上三样，只能带走一样。'],
      ['三只木匣并排摆着，匣盖都敞着，旁边压着一张条子，写的是“赢者取一”。', '你把手擦干净，才去翻头一只。'],
    ], (meta.seat?.n || 1) - 1, '论剑会的彩头'),
    shi: () => turn([
      ['摊主把布掀开，底下压着三样东西。', '“识货的才给看。”他说，“一回只卖一样。”'],
      ['收摊的锣敲过两遍，他才从车底下拖出一只箱子，里头三样。', '他竖起一根手指头：“一人一样。”'],
      ['摊子支在背风的墙根，三样东西拿一块旧毡布盖着。', '“看可以，别上手。”他说，“要哪样，先说好。”'],
    ], absYear(run), '坊市'),
    shu: () => ['赎回来的', '你把箱子打开，里头挤得满满当当。', '要放它进去，得换一样出来。'],
    rise: () => turn([
      ['后山那面石壁叫雷劈开一道缝，里头凿着三个小格，一格一样东西。', '格子底下刻着字，只认得出“后来人，取一”。'],
      ['石室的地砖叫雷震裂了一块，底下埋着一只铁匣，匣里三样东西。', '匣盖背面有一行小字：“取一留二，莫贪。”'],
      ['后山一棵老松叫雷劈成两半，树心是空的，里头拿油布裹着三样东西。', '油布上盖着青崖的旧印，写着“只取其一”。'],
      ['雷把石室的后墙震出一个洞，洞里是间一步见方的小屋，桌上摆着三样东西。', '桌角刻着一行字：来的人，带走一样。'],
      ['祖师堂的房梁叫雷震得一颤，掉下来一只木匣，正落在供桌上。', '匣里三样东西，垫底的黄纸上写着：“一人一样。”'],
    ], (run.gen - 1) * 2 + run.realm - 1, '雷劈开的'),
    mijing: () => turn([
      ['匣子分三格，一格一样东西。', '你伸手拿了一样，另外两格自己合上了。'],
      ['石台上积了一指厚的灰，只有三样东西是干净的。', '拿起一样，另外两样底下的石头就沉了下去。'],
    ], absYear(run), '秘境'),
  };
  let baoArm = null, baoDrop = null;
  const baoImg = (b) => `<img class="bimg" src="${art(b.pic)}" alt="" loading="lazy">`;
  function viewBao() {
    const P0 = run.baoPick;
    if (P0.back) baoArm = P0.ids[0];
    const [h, ...say] = (BAO_SAY[P0.why] || BAO_SAY.win)();
    const full = baoArm && baoFull(run, baoArm);
    const biTxt = (b) => { const k = Object.keys(b.pow || {}).find((q) => KINDS[q]); return k && meta.seat?.kinds ? `，下回${meta.seat.kinds.includes(k) ? '就比' : '不比'}` : ''; }; // 盲玩：挑宝贝那屏看不出论剑会比哪三样
    const row = (id, cls, a) => { const b = BAO[id]; return `<button class="bao${cls}" data-act="${a}" data-id="${id}">${baoImg(b)}<span class="bt"><b>${esc(b.name)}</b><span>${esc(useTxt(b))}${biTxt(b)}</span></span></button>`; };
    setView(`<p class="sub2 pl">${SEASONS[run.season]} · ${P0.back ? '换一样出去' : '三样里挑一样'}</p>
      <article class="card enter baos" id="card">${illHtml(art(BAO_PIC[P0.why] || BAO_PIC.win), null)}
        <p class="who"><span class="tg">宝贝</span>${h}</p>
        <div class="text">${rich(say.join('\n'), 'text')}</div>
        <div class="bao-list">${P0.ids.map((id) => row(id, baoArm === id ? ' on' : '', 'baoarm')).join('')}</div>
        ${full ? `<p class="yb-h">箱子里只放得下${cnQ(BAO_MAX)}样，换掉哪一样</p><div class="bao-list drop">${run.bao.map((id) => row(id, baoDrop === id ? ' off' : '', 'baodrop')).join('')}</div>` : ''}
      </article>`,
    `<button class="go wide" data-act="baotake" ${baoArm && (!full || baoDrop) ? '' : 'disabled'}>${!baoArm ? '挑一样' : full && !baoDrop ? '先选一样放下' : full ? `收下${esc(BAO[baoArm].name)}，放下${esc(BAO[baoDrop].name)}` : `收下${esc(BAO[baoArm].name)}`}</button>${full ? `<button class="ghost" data-act="baono">${P0.back ? '都不换，转手卖掉' : '都不换'}</button>` : ''}`);
    enter();
  }

  // ---------- 论剑会 ----------
  let pickAt = null;
  const oddsTxt = (p) => `${cheng(p)}`;
  const oddsCls = (p) => { const n = Math.round(p * 10); return n >= 6 ? 'p' : n < 4 ? 'n' : ''; }; // 照写出来的几成分，免得两个“四成”颜色不一样
  const seatCn = (n) => `第${cn(n)}席`;
  // 赢了坐哪、输了坐哪
  function stakeHtml() {
    const me = mySeat(meta), strike = meta.seat.lose >= STRIKES - 1 && me === SEATS;
    return `<p class="stake"><span class="p">赢</span>${me === 1 ? '守住头一席' : me === 2 ? '坐上头一席' : '进一席，全胜进两席'}，挑一样宝贝</p>
      <p class="stake"><span class="n">输</span>${me === SEATS ? (strike ? '青崖除名，你这一任到此为止' : '名声跌，再输一回就除名') : '退一席，名声跌'}</p>`;
  }
  // 赛前做过的手脚，已经算在战力里：说清楚是多少
  const prepNote = () => { const S = meta.seat, a = S.buff || 0, z = S.foeMod || 0, sg = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`; return a || z ? `赛前的准备：${[a ? `自己人战力各${sg(a)}` : '', z ? `对面三人战力各${sg(z)}` : ''].filter(Boolean).join('，')}。` : ''; };
  const guestPow = (g) => powAt(run, meta, { fixed: g.pow, k: g.k, guest: true, realm: 0, x: 0 }, g.k);
  function viewBi() {
    const S = meta.seat, R0 = SECTS[S.rival], foes = foeView(run, meta), F = fighters(run, meta, HEIRS), by = new Map(F.map((f) => [f.id, f]));
    if (!run.line || run.line.some((id) => !by.has(id))) run.line = bestLine(run, meta, HEIRS);
    const L = run.line, O = lineOdds(run, meta, HEIRS, L), g = guestView(run, meta);
    const best = () => lineOdds(run, meta, HEIRS, bestLine(run, meta, HEIRS)).all, top = oddsTxt(best()); // 进场就是排得最好的；自己换差了，按钮上说一声
    const hiredTop = () => { S.guest.hired = true; const p = oddsTxt(best()); S.guest.hired = false; return p; }; // 请来客卿以后能到几成
    const fRow = (f, j, on) => { const p = winP(powAt(run, meta, f, foes[j].k), foes[j].pow), at = L.indexOf(f.id); return `<button class="fpick${on ? ' on' : ''}" data-act="fpick" data-j="${j}" data-id="${f.id}"><b>${esc(f.name)}</b><span>${realmShort(f)}${f.k === foes[j].k ? ' · 拿手' : ''}</span><span>战力${powAt(run, meta, f, foes[j].k)}</span><em class="${oddsCls(p)}">${oddsTxt(p)}</em>${at >= 0 && at !== j ? `<i>在第${cn(at + 1)}场</i>` : ''}</button>`; };
    setView(`<p class="sub2 pl">冬 · 州城论剑会 · 第${cn(S.n + 1)}回</p>
      <article class="card enter bi" id="card">${illHtml(art(BI_PIC.before), null, false, `${R0.name} · ${mySeat(meta) === 1 ? '来抢头一席' : seatCn(mySeat(meta) - 1)}`)}
        <p class="who k-world"><span class="tg">论剑</span>${nam(R0.name)} <small class="wseat">${mySeat(meta) === 1 ? '来抢头一席' : seatCn(mySeat(meta) - 1)}</small></p>
        <p class="gist">${rich(sectSay(S.rival, 'hi', S.hist.filter((h) => h.rid === S.rival).length), 'heart')}</p>
        ${foes.map((f, j) => { const a = by.get(L[j]); return `<div class="bout"><div class="bv"><span class="bkd"><img src="${art(KIND_PIC[f.k])}" alt=""><b>${f.name}</b></span>
          <button class="bme${pickAt === j ? ' on' : ''}" data-act="fopen" data-j="${j}"><b>${esc(a.name)}</b><small>${a.k === f.k ? '<u>拿手</u>' : '生手'} 战力${powAt(run, meta, a, f.k)}</small></button>
          <em class="bo ${oddsCls(O.ps[j])}">${oddsTxt(O.ps[j])}</em>
          <span class="bfoe"><b>${esc(f.foe.n)}</b><small>${f.foe.k === f.k ? '<u>拿手</u>' : '生手'} 战力${f.pow}</small></span></div>
          ${pickAt === j ? `<div class="fpicks">${F.map((x) => fRow(x, j, L[j] === x.id)).join('')}</div>` : ''}</div>`; }).join('')}
        ${g ? (g.hired ? `<p class="guest">客卿${nam(g.n)}已经到了${L.includes('guest') ? '' : `，点名字换${g.she ? '她' : '他'}上场`}。</p>` : `<div class="guest"><p>客卿${nam(g.n)}<small class="gup">${hiredTop() === top ? '来了也差不多' : `来了能到${hiredTop()}`}</small><br>${g.name}拿手 · 战力${guestPow(g)}</p><button class="go small" data-act="hire" ${run.v.l >= g.price ? '' : 'disabled'}>${run.v.l >= g.price ? `请来 ${g.price * 10}灵石` : `要${g.price * 10}灵石，不够`}</button></div>`) : ''}
        ${prepNote() ? `<p class="guest">${prepNote()}</p>` : ''}
        ${stakeHtml()}
      </article>`,
    `<button class="go wide" data-act="fight">上场<small>赢两场，${oddsTxt(O.all)}把握${top !== oddsTxt(O.all) ? ` · 换人能到${top}` : ''}</small></button>`);
    enter();
  }
  // 一场一场揭：打完一场按一下，第三场跟座次一起出来。旧档没有 shown，直接全出
  const birStep = (C) => C?.shown ?? 3;
  function viewBir() {
    const C = run.contest, foes = C.bouts.map((b) => esc(b.foe)), foeRe = new RegExp(`<b class="nm.*?</b>|${foes.join('|')}`, 'g');
    const blue = (h) => h.replace(foeRe, (x) => { const n = x.replace(/<[^>]+>/g, ''); return foes.includes(n) ? `<b class="nm ns">${n}</b>` : x; }), say = (t) => blue(rich(t, 'heart')); // 咱们红、对面蓝
    const n = birStep(C), now = C.bouts[n - 1], w = C.bouts.slice(0, n).filter((b) => b.win).length;
    if (soundedLast !== `${C.n}-${n}`) { soundedLast = `${C.n}-${n}`; audio.sfx(n >= 3 && C.top ? 'rise' : (n < 3 ? now.win : C.ok) ? 'good' : 'fail'); }
    const seatTxt = C.dead ? `盟里来人把青崖的木牌摘了，椅子给了${C.wait}。` : C.to === C.from && !C.ok ? `再输一回，椅子就归${C.wait}了。` : C.big || C.top ? C.move : '';
    setView(`<p class="sub2 pl">冬 · 州城论剑会 · 第${cn(C.n)}回</p>
      <article class="card result bir enter${n < 3 || C.ok ? '' : ' failed'}" id="card">${illHtml(art(n < 3 ? BI_PIC.before : C.top ? BI_PIC.top : C.ok ? BI_PIC.win : BI_PIC.lose), null, true)}
        <p class="who k-world"><span class="tg">论剑</span>对${nam(C.rival)}</p>
        ${C.bouts.slice(0, n).map((b, j) => `<div class="bt-row${j === n - 1 ? ' new' : ''}"><p class="bk"><b>${b.name}</b>${nam(b.who)}对${blue(nam(b.foe))}<em class="${b.win ? 'p' : 'n'}">${b.win ? '胜' : '负'}</em></p>${j < n - 1 ? '' : `<p class="bs">${b.again ? '头一回输了，你把末席那枚铜钱拍在案上，要重比。' : ''}${say(b.text)}</p>`}</div>`).join('')}
        ${n < 3 ? '' : `<div class="bt-row fin new"><p class="vd ${C.ok ? 'p' : 'n'}">${C.wins === 3 ? '三场全胜' : C.wins === 2 ? '两胜一负' : C.wins === 1 ? '一胜两负' : '三场全败'}<small>${C.dead ? '除名' : C.to === C.from ? `守在${seatCn(C.to)}` : `${seatCn(C.from)} → ${seatCn(C.to)}`}</small></p>
          <p class="bs">${say(C.tail)}</p>${seatTxt ? `<p class="bs">${rich(seatTxt, 'heart')}</p>` : ''}<p class="mvd moved">${fxHtml(C.moved)}</p></div>`}
      </article>`,
    n < 3 ? `<button class="go wide" id="goon" data-act="birnext">${n === 1 ? '第二场' : '第三场'}<small>${n === 1 ? `头一场${now.win ? '赢' : '输'}了` : w === 1 ? '一胜一负，这一场定座次' : w ? '两场都赢了，看第三场' : '两场都输了，还剩一场'}</small></button>`
      : `<button class="go wide" id="goon" data-act="birgo">${C.dead ? '……' : C.ok ? '领彩头' : '回山'}</button>`);
    enter();
  }
  // 揭下一场：前面的留在原处，屏幕滚到新的一场
  function birNext() {
    const V = $('view'), y = V.scrollTop;
    viewBir(); still(); V.scrollTop = y;
    const row = V.querySelector('.bt-row.new');
    if (row) V.scrollTo({ top: y + row.getBoundingClientRect().top - V.getBoundingClientRect().top - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    moreBelow();
  }
  // 座次：十二把椅子谁坐哪，下一回三场谁打谁（2026-12-24 作者：“字太多了，看得很难受”，改成一张座次图加三行对阵）
  function openSeat() {
    const S = meta.seat, me = mySeat(meta), foes = foeView(run, meta), left = seatLeft(run, meta), g = guestView(run, meta);
    const L = bestLine(run, meta, HEIRS), F = new Map(fighters(run, meta, HEIRS).map((f) => [f.id, f])), O = lineOdds(run, meta, HEIRS, L), aim = S.order.indexOf(S.rival);
    $('st-h').textContent = `论剑会 · ${left === 0 ? '今年冬天' : left === 1 ? '明年冬天' : `${cnQ(left)}年后`}`;
    $('st-body').innerHTML = `<ol class="ladder">${S.order.map((id, i) => `<li class="${id === 'qy' ? 'me' : i === aim ? 'aim' : ''}"><i>${cn(i + 1)}</i><b>${id === 'qy' ? '青崖' : esc(SECTS[id].name)}</b></li>`).join('')}</ol>
      <div class="duel"><p class="vh2"><b class="nm np">青崖</b><span>三场赢两场，${me === 1 ? '守住头一席' : '往前坐'}</span>${nm(esc(SECTS[S.rival].name))}</p>
        ${foes.map((f, j) => { const a = F.get(L[j]); return `<p class="vsr"><img src="${art(KIND_PIC[f.k])}" alt=""><b class="vk">${f.name}</b><span class="va"><b class="nm np">${esc(a.name)}</b><i>${powAt(run, meta, a, f.k)}</i></span><em class="${oddsCls(O.ps[j])}">${oddsTxt(O.ps[j])}</em><span class="vb"><i>${f.pow}</i><b class="nm ns">${esc(f.foe.n)}</b></span></p>`; }).join('')}
        <div class="odd"><span>照这样排，赢两场</span>${obar(O.all)}<b class="${oddsCls(O.all)}">${oddsTxt(O.all)}</b></div></div>
      ${S.hist.length ? `<p class="chips"><span>历回</span>${S.hist.slice(-9).map((h) => `<i class="${h.wins >= 2 ? 'w' : 'l'}">${h.wins >= 2 ? '胜' : '负'}</i>`).join('')}</p>` : ''}
      ${fold('战力怎么来', `<ul class="sfx"><li>境界高一层+42，修为满了+36，比到拿手的+10</li><li>丹房管斗丹，藏经阁管斗法，山门管破阵，每层+6</li>${g ? `<li>冬天能请客卿${nam(g.n)}：${g.name}拿手，战力${guestPow(g)}，${g.price * 10}灵石</li>` : ''}${prepNote() ? `<li>${prepNote().replace(/。$/, '')}</li>` : ''}</ul>`)}`;
    openSheet('stat');
    $('st-close').focus({ preventScroll: true });
  }

  // ---------- 过年：一页“这一年” ----------
  function deltaRow(b, a, pio = '', skip = '') {
    return ['x', 'l', 'p', 'm', 'd'].map((k) => {
      if (k === skip) return '';
      if (k === 'x' && b.r != null && a.r > b.r) return `<span>${REALMS[b.r].name} → <b class="p">${REALMS[a.r].name}</b></span>`;
      const s0 = SHOW(k, b[k]), s1 = SHOW(k, a[k]);
      return s0 === s1 ? '' : `<span>${NAME[k]} ${NUM(k, b[k])} → <b class="${s1 > s0 ? 'p' : 'n'}">${NUM(k, a[k])}${unit(k)}</b>${k === 'p' && pio ? ` <small>${pio}</small>` : ''}</span>`;
    }).join('');
  }
  // 灵石那行：平日小计，外头撞上的，批帖子动的，合计。点开看每一样、每一笔
  const ODD_FLOW = ['失窃', '岔子', '药铺还钱', '当铺'];
  function moneyRow(flow) {
    const all = Object.entries(flow).filter(([, v]) => v), sum = (l) => l.reduce((a, [, v]) => a + v, 0), net = sum(all);
    if (!all.length) return '';
    const cls = (v) => (v > 0 ? 'p' : v < 0 ? 'n' : ''), one = ([k, v]) => `<span class="${cls(v)}">${k}${signed(v)}</span>`;
    const odd = all.filter(([k]) => ODD_FLOW.includes(k)), day = all.filter(([k]) => k !== '批事' && !ODD_FLOW.includes(k)), ours = flow['批事'] || 0;
    return `<p class="flow"><span class="fh">灵石</span>${day.length ? `<button type="button" class="lk ${cls(sum(day))}" data-act="stat" data-stat="l" data-year="1">平日${signed(sum(day))}</button>` : ''}${odd.map(one).join('')}${!ours ? '' : (run.log?.bill || []).some((e) => e.l) ? `<button type="button" class="lk ${cls(ours)}" data-act="stat" data-stat="l" data-year="1">批帖子${signed(ours)} ›</button>` : `<span class="${cls(ours)}">批帖子${signed(ours)}</span>`}${(day.length ? 1 : 0) + odd.length + (ours ? 1 : 0) > 1 ? `<span class="net ${cls(net) || 'p'}">合计${signed(net)}</span>` : ''}</p>`;
  }
  // 今年批的每一笔（灵石小窗）
  function billRows() {
    const B = (run.log?.bill || []).filter((e) => e.l), rest = run.phase === 'ledger' ? (run.yearView?.flow?.['批事'] || 0) - B.reduce((a, e) => a + e.l * 10, 0) : 0;
    if (!B.length) return '';
    const row = (n, v, c = '') => `<p class="srow${c}"><span>${n}</span><b class="${v > 0 ? 'p' : v < 0 ? 'n' : ''}">${signed(v)} 灵石</b></p>`;
    return `<p class="yb-h">今年批的</p><div class="srows">${B.map((e) => row(`${SEASONS[e.q] || ''} · ${esc(T(e.t))}`, e.l * 10)).join('')}${rest ? row('其余', rest) : ''}${B.length > 1 || rest ? row('合计', B.reduce((a, e) => a + e.l * 10, 0) + rest, ' tot') : ''}</div>`;
  }
  const PW_SAY = { rec: '拜师', turn: '下山', short: '欠月例', mis: '岔子', panic: '心慌', loose: '散了', yu: '余泽' }; // 弟子那一行：一笔一个数，加起来就是总差
  function viewLedger() {
    const Y = run.yearView || { flow: {}, grow: [], bad: [], good: [], notes: [], later: [], before: run.v, after: run.v };
    const line = (t, cls = '') => `<p class="yl${cls}">${t}</p>`;
    const items = Object.entries(Y.flow), net = items.reduce((a, [, v]) => a + v, 0);
    const rise = Y.grow.filter((g) => g.r > g.r0);
    const warn = run.log?.warn;
    const pOurs = Y.after.p - Y.before.p - Object.values(run.log?.pw || {}).reduce((a, n) => a + n, 0); // 批帖子进出的弟子：总差数减去年底另结的几笔
    setView(`<p class="sub2 pl">冬 · 在位第${cn(Y.year || year(run))}年</p>
      <article class="card result ledger year enter" id="card">${illHtml(art('season-4'), null, true)}<p class="who"><img class="wi" src="${art('base-6')}" alt="">这一年</p>
        ${(Y.later || []).length ? `<div class="year-later"><p class="yb-h">几年后</p>${Y.later.map((t) => `<div class="later">${rich(t, 'later')}</div>`).join('')}</div>` : ''}
        ${rise.length ? line(rise.map((g) => `<span class="nb">${nam(g.name)} ${REALMS[g.r0].name} → <b class="p">${REALMS[g.r].name}</b></span>`).join('　'), ' good') : ''}
        ${Y.bad.map((e) => (typeof e === 'string' ? line(rich(e, 'heart'), ' bad') : line(`${rich(e.t, 'heart')} <span class="nw">${fxHtml(e.moved)}</span>${e.pawn && Y.pawn ? ' <button type="button" class="lk pw" data-act="pawn">换一件押 ›</button>' : ''}`, ' bad'))).join('')}
        ${Y.good.map((t) => line(rich(t, 'heart'), ' good')).join('')}
        ${(Y.notes || []).filter((t) => t !== warn && !/库里发不出月例/.test(t) && !Object.values(run.zero || {}).some((z) => z.text === t)).map((t) => line(rich(t, 'heart'))).join('')}
        ${fallRows(run.fall)}
        ${moneyRow(Y.flow)}
        ${(Y.legacy || []).length ? `<p class="flow"><span class="fh">余泽</span>${Y.legacy.map((e) => `<span>${esc(e.name)} <b class="p">${NAME[e.k]}+${SHOW(e.k, e.v)}</b></span>`).join('')}</p>` : ''}
        <p class="trio small">${deltaRow(Y.before, Y.after, [pOurs ? `批帖子${signed(pOurs)}` : '', ...Object.entries(PW_SAY).map(([k, n]) => (run.log?.pw?.[k] ? `${n}${signed(run.log.pw[k])}` : ''))].filter(Boolean).join(' '), net || items.some(([, v]) => v) ? 'l' : '')}</p>
        ${Y.nian ? `<p class="nian">${rich(T(Y.nian), 'heart')}</p>` : ''}</article>`,
    `<button class="go wide" data-act="newyear">${run.over ? '……' : `过年<small>${cn(run.age)}岁，寿元还剩${cnQ(Math.max(0, lifeLeft(run)))}年</small>`}</button>`);
    enter();
  }

  // ---------- 出关渡劫 ----------
  const outOdds = (eat) => eatOdds(run, meta, HEIRS, eat, run.out.bonus, DECK);
  // 两边四舍五入写成一样的，就把差的那点写出来
  const pillTxt = (a, b) => {
    const d = Math.round(a * 100) - Math.round(b * 100), by = Math.abs(d) >= 8 ? '一成' : '半成';
    return PCT(a) !== PCT(b) ? `服丹${PCT(a)}，不服${PCT(b)}。` : `服丹${PCT(a)}，${d >= 3 ? `不服少${by}` : d <= -3 ? `不服反倒多${by}` : '不服也差不多'}。`;
  };
  // 现炼一颗：服了多几成，先写明；差不多的，不出那个按钮（盲玩：花了一百三，才说“不服也差不多”）
  const pillAsk = () => { const c = pillCost(meta, run) * 10, b = outOdds(false), a = eatOdds({ ...run, pills: 1 }, meta, HEIRS, true, run.out.bonus, DECK); return Math.round(a * 100) - Math.round(b * 100) < 3 ? `<p class="dim">${toxOff() ? `这回不炼丹：丹毒扣${cnQ(toxOff())}点道心，服了就不到${cn(HEART_OK)}，心魔那关难过。` : `现炼一颗要${c}灵石，服了把握也多不了，这回省下。`}</p>` : `<p class="dim">现炼一颗，${pillTxt(a, b)}</p><button class="go small" data-act="outpill">开炉炼丹，${c}灵石</button>`; };
  function outPrep() {
    const p = prepState(run, meta, HEIRS), keep = !!run.out.keepPill;
    const can = !p.pill && run.v.l >= pillCost(meta, run);
    const eat = p.pill && !keep ? prepFor(run, meta, HEIRS, true) : null, heartOk = eat ? eat.p.heart : p.heart, tox = eat ? run.v.d - eat.t.v.d : 0;
    const li = (ok, t, ic) => `<p><img class="mi" src="${art(ic)}" alt=""><b class="${ok ? 'ok' : 'no'}">${ok ? '成' : '缺'}</b>${t}</p>`;
    return `<div class="prep">${li(heartOk, `道心${heartOk ? '够了' : p.heart ? '刚够，服了丹就不够' : '不够'}`, 'base-4')}${li(p.pill && !keep, p.pill ? (keep ? `${nm('破境丹')}留着不服` : `服${nm('破境丹')}${tox ? `，道心−${tox}` : ''}`) : `没有${nm('破境丹')}`, 'act-8')}${li(p.guard, p.guard ? `${nm(esc(T(p.guardName)))}护法` : '没人护法', 'base-2')}</div>
      <p class="dim">${hurtTxt()}</p>
      ${run.out.sky ? `<p class="dim"><img class="mi" src="art/svg/sky-${skyAt(absYear(run), skyOf(run)).id}.svg" alt="">今年${skyAt(absYear(run), skyOf(run)).name}，${run.out.sky === 'jing' ? `每关多${chengTxt(SKY_GOOD)}把握` : run.out.sky === 'hou' ? `每关少${chengTxt(SKY_BAD)}把握` : '不加不减'}。</p>` : ''}
      ${p.pill ? `<p class="dim">${pillTxt(outOdds(true), outOdds(false))}</p>
      <button class="go small" data-act="outeat">${keep ? '改主意，这回服丹' : '这回不服，丹留到下回'}</button>` : ''}
      ${can ? pillAsk() : ''}`;
  }
  function viewOut() {
    const R = run.out;
    setView(`<p class="sub2 pl">出关 · ${cn(run.age)}岁</p>
      <article class="card result ledger enter" id="card">
        ${illHtml(art(R.trial ? 'realm-3' : 'trial-1'), null, true)}
        <p class="who">石室的门开了</p>
        <p class="trio small"><span>坐了夏秋两季</span>${deltaRow(R.before, R.after)}</p>
        ${R.trial ? outPrep() : ''}
      </article>`,
    `<button class="go wide" data-act="leaveout">${run.over ? '……' : R.trial ? `渡劫<small>${PCT(outOdds(!R.keepPill))}</small>` : '回到案头'}</button>`);
    enter();
  }

  // 主角弟子：你和他之间的几件事（收着）；想要什么、结局写在外头
  const wishHtml = (A) => (!A ? '' : `${A.log.map((e) => `<p class="ds">${rich(`${e.when}，${T(e.brief)}：${e.by}批了“${T(e.label)}”`, 'heart')}</p>`).join('')}`);
  const wantHtml = (A, she) => (!A ? '' : A.end ? `<p class="want">${A.glad ? '如愿' : '结局'}：${rich(A.end, 'heart')}</p>` : A.want ? `<p class="want">想要：${rich(A.want, 'heart')}</p><p class="ds">${!A.gap ? (A.last ? '心愿够了，<span class="nb">末一回看你怎么批</span>' : `心愿够了，还要批${A.soon && A.soon < A.left ? `${cnQ(A.soon)}到` : ''}${cnQ(A.left)}回，<span class="nb">别逆着${she ? '她' : '他'}</span>`) : A.last ? `心愿差了${cnQ(A.gap)}步，末一回难如愿` : `离心愿还差${cnQ(A.gap)}步`}</p>` : A.hint && A.own ? `<p class="want">心事：${rich(A.hint, 'heart')}</p>${A.seen > 0 ? `<p class="ds">离心愿还差${cnQ(A.gap)}步</p>` : ''}` : '');
  // 自己传位：在位满十年，名册最底下
  let passArm = false;
  const chengN = (v) => { const n = Math.round(v * 100); return `${cnQ(Math.floor(n / 10))}成${n % 10 ? '半' : ''}`; };
  function passHtml() {
    const left = PASS_FROM - run.turn;
    const why = `自己传位，没人跟着散，库里留${chengN(PASS_L)}。坐到寿尽，弟子走${chengN(1 - KEEP.old)}，库里只留${chengN(SECT_L)}。`;
    return `<div class="passon"><p class="yb-h">传位</p><p class="note">${why}</p>${canPass(run) ? `<button class="go small${passArm ? ' on' : ''}" data-pass="1">${passArm ? '再点一次，今年就传位' : '传位'}</button>` : `<p class="dim">${left > 0 ? `在位第${cn(PASS_FROM + 1)}年起能传，还要${cnQ(left)}年。${lifeLeft(run) <= left ? '眼下的寿元等不到那年，先破境添寿。' : ''}` : zeroList(run).length ? '有一样见了底，补回来才能传。' : run.phase === 'ledger' ? '过了年，回到案头再传。' : '回到案头才能传。'}</p>`}</div>`;
  }
  // 名册
  // 有心结、心寒：为哪一句、怎么解
  function tieWhy(d) {
    const w = run.affWhy?.[d.id], he = d.she ? '她' : '他', why = w?.q ? `${agoTxt(run.turn - w.y)}你批了“${T(w.q)}”。` : run.flags?.['passed_' + d.id] ? `位子没有传给${he}。` : '';
    return `<p class="ds why">${rich(why, 'heart')}顺着${he}批，或开年摆酒，能解开。</p>`;
  }
  function openRoster() {
    passArm = false;
    const ros = roster(run, meta, HEIRS), FT = new Map(fighters(run, meta, HEIRS).map((f) => [f.id, f]));
    $('r-count').textContent = `内门 ${ros.length} 人 · 外门 ${Math.max(0, run.v.p - ros.length)} 人`;
    $('r-list').innerHTML = ros.length ? ros.map((d) => {
      const tieCls = d.tie >= 2 ? 'p' : d.tie < 0 ? 'n' : '';
      const nl = run.neglect[d.id] || 0;
      const fc = faceOf(d.name, d.age >= 55 ? 3 : null), A = arcInfo(run, meta, d.id, DECK);
      return `<div class="dis${fc ? ' has-face' : ''}">${fc ? `<img class="dface${/-3\./.test(fc) ? ' old' : ''}" src="${fc}" alt="" loading="lazy">` : ''}
        <div class="headline"><span class="nm">${esc(d.name)}</span><span class="dim">${cn(d.age)}岁 · 资质${GIFT(d.gift)}</span></div>
        <div class="xrow"><span>${REALMS[d.realm].name} · 修为${Math.floor(Math.min(100, d.x))}</span><span class="bar"><i style="width:${Math.min(100, d.x)}%"></i></span></div>
        <p class="dtags"><span>${KINDS[FT.get(d.id)?.k]?.name || ''} · 战力${FT.get(d.id) ? powAt(run, meta, FT.get(d.id), FT.get(d.id).k) : Math.round(basePow(d))}</span><span class="${tieCls}">${tieWord(d.tie)}</span>${nl >= 3 ? `<span class="n">${cnQ(nl)}年没带</span>` : ''}</p>
        ${d.tie < 0 ? tieWhy(d) : ''}${wantHtml(A, d.she)}
        ${fold('往事', `<p class="ds">${rich(`${d.title}。${d.desc}`, 'heart')}</p>${wishHtml(A)}`)}
      </div>`;
    }).join('') : '<p class="note">门里眼下没有能接班的弟子。外门弟子里会有人站出来。</p>';
    if ($('r-list').querySelector('.want + .ds')) $('r-list').insertAdjacentHTML('beforeend', '<p class="note">弟子如了愿，有的能给青崖留下一份余泽，二三十年都受用。</p>');
    $('r-list').insertAdjacentHTML('beforeend', passHtml());
    // 山下人情：人情账，最多八笔
    const bk = bookList(run, meta, 8);
    const KW = { 恩: '欠青崖的情', 怨: '记着青崖的仇', 诺: '青崖答应过的事' };
    $('r-book').innerHTML = bk.length ? fold(`山下人情 · ${cnQ((meta.book || []).length)}笔`, bk.map((e) => `<p class="brow-b mk-${e.kind}"><span class="smk mk-${e.kind}">${e.kind}</span><span class="bw">${whoNam(e.who)} · ${KW[e.kind]}<small class="dim">${rich(`${agoTxt(e.years)}，${e.by}批了“${T(e.label)}”`, 'heart')}</small></span></p>`).join('')) : '';
    openSheet('roster');
    $('r-close').focus({ preventScroll: true });
  }
  $('r-close').addEventListener('click', () => { $('roster').hidden = true; });
  $('roster').addEventListener('click', (e) => {
    if (e.target.id === 'roster') $('roster').hidden = true;
    if (!e.target.closest('[data-pass]')) return;
    if (!passArm) { passArm = true; audio.sfx('arm'); $('r-list').querySelector('.passon').outerHTML = passHtml(); return; }
    passArm = false;
    if (!passOn(run)) return;
    audio.sfx('seal');
    $('roster').hidden = true;
    finish();
  });

  // 顶上的数字：点开看每年进出、眼下的好处坏处
  const UNIT = { l: '灵石', p: '人', m: '', d: '', x: '' };
  // 弟子：今年到现在实际走了谁、来了谁、为什么（盲玩：“我什么都没干，人就一直掉”）。
  // 引擎逐笔记在 run.log.pEv（{ label, n, by }，批事带来的进出）和 run.log.pw（按原因，月例发不出等）；
  // 学成下山、人心惶惶这些年底才结，结之前不列
  const PW_NAME = { short: '欠发月例', rec: '拜师', yu: '余泽', turn: '学成、年老下山', panic: '人少心慌', loose: '无人管束', mis: '出岔子' };
  function soFar() {
    const L = run.log || {};
    const cut = (t) => { const s = T(String(t || '')); return s.length > 12 ? s.slice(0, 11) + '…' : s; };
    const rows = new Map();
    for (const e of L.pEv || []) {
      if (!e || !e.n) continue;
      const name = `批了“${esc(cut(e.label))}”`;
      rows.set(name, (rows.get(name) || 0) + e.n);
    }
    for (const [k, n] of Object.entries(L.pw || {})) if (n && PW_NAME[k]) rows.set(PW_NAME[k], (rows.get(PW_NAME[k]) || 0) + n);
    const list = [...rows].filter(([, n]) => n).sort((a, b) => a[1] - b[1]);
    if (!list.length) return '';
    const body = list.map(([name, n]) => `<p class="srow"><span>${name}</span><b class="${n > 0 ? 'p' : 'n'}">${signed(n)} 人</b></p>`).join('');
    // 拜师、学成下山年底才结，下面“年底预计”就是这一笔，这里不再另写说明（作者 2026-12-21：要简洁直接）
    return `<p class="yb-h">今年已变动</p><div class="srows">${body}</div>`;
  }
  function openStat(k, yr = false) {
    const I = statInfo(run, meta, HEIRS)[k];
    const w = word(k, run.v[k]);
    const full = k === 'x' && run.x >= 100, fin = run.phase === 'ledger';
    $('st-h').textContent = yr ? '今年灵石进出' : k === 'x' ? `${realm(run).name} ${I.now}/100` : `${NAME[k]} ${NUM(k, I.now)}${w ? ' · ' + w : ''}`;
    const row = (name, v, cls = '') => { const n = SHOWF(k, v); return `<p class="srow${cls}"><span>${esc(name)}</span><b class="${n > 0 ? 'p' : n < 0 ? 'n' : ''}">${signed(n)}${UNIT[k] ? ' ' + UNIT[k] : ''}</b></p>`; };
    const led = yr && Object.entries(run.yearView?.flow || {}).filter(([n, v]) => v && n !== '批事' && !ODD_FLOW.includes(n)), raw = (n, v, c = '') => `<p class="srow${c}"><span>${esc(n)}</span><b class="${v > 0 ? 'p' : v < 0 ? 'n' : ''}">${signed(v)} 灵石</b></p>`;
    const flow = led?.length ? led.map(([n, v]) => raw(n, v)).join('') + (led.length > 1 ? raw('合计', led.reduce((a, [, v]) => a + v, 0), ' tot') : '') : I.parts.length
      ? I.parts.map((r) => row(r.name, r.perYear)).join('') + (I.parts.length > 1 ? `<p class="srow tot"><span>合计</span><b class="${sumOf(k, I) > 0 ? 'p' : sumOf(k, I) < 0 ? 'n' : ''}">${signed(sumOf(k, I))}${UNIT[k] ? ' ' + UNIT[k] : ''}</b></p>` : '')
      : `<p class="srow"><span>${esc(I.none || '不自行涨落')}</span><b>±0</b></p>`;
    const more = k === 'x' ? (founderLocked(run) ? (run.x >= 100 ? '修为已满，本代无劫可渡。' : '') : run.x >= 100 ? `${askWait(run) ? '修为圆满。江湖上正有大事，明年开春再闭关。' : '修为圆满，开春可以闭关渡劫。'}${run.askHold ? '你说过备齐了再来问。<button class="go small" data-back="1">开春就来问我</button>' : ''}` : I.years ? `约${cnQ(I.years)}年修满。` : '')
      : '';
    const z = zeroList(run).find((x) => x.k === k);
    // 第一行：见底了写期限；快见底写一句轻的
    const top = yr ? '' : z ? `<div class="year-later warn zero-top"><p class="yb-h">${zHead(z)}</p><p class="zt-line">${zOver(z) === 'it' ? `到了年底${zUnmet(z)}。这一代到头了，掌门令传给下一代。` : zOver(z) ? (isSan(run.over) ? '弟子走光了，门派散了。' : '这一代到头了，掌门令传给下一代。') : k === 'l' && owed() ? '没还清以前，每季都有人走。' : ''}${zOver(z) ? '' : zCalm(z) ? `${zIn()}，不往外掏，${owed() ? `${cnQ(Math.ceil((owed() + 10) / seasonNet(run, meta)))}季还得清` : '下一季就补上了'}。拖过${zWhen(z)}年底，就要${zPawn(z) ? '上当铺' : '换掌门'}。` : `${zWhen(z)}年底前补不回来，${zPawn(z) ? '就得押一样东西上当铺。只押一回，再见底就换掌门' : '就要换掌门'}。还剩${cnQ(zeroSeasons(z))}季。`}</p></div>`
      : k !== 'x' && lowOf(k, run.v[k]) ? `<div class="year-later zero-top"><p class="yb-h">${run.v[k] <= 0 ? '已经见底' : '将要见底'}</p><p class="zt-line">${k === 'p' ? '走光了，门派当场散' : k === 'l' ? `到了零，月例发不足，当季就有人走。补不回来，${pawnOk(run, meta) ? '先押一样东西；再到零就换掌门' : '就要换掌门'}` : '到零又补不回来，就要换掌门'}</p></div>` : '';
    const head = yr ? '平日进出' : k === 'p' ? (fin ? '明年预计' : '年底预计') : k === 'l' ? (fin ? '明年收支' : '每年收支') : '每年变化';
    $('st-body').innerHTML = `${top}${k === 'p' ? soFar() : ''}${yr ? billRows() : ''}${full ? '' : `<p class="yb-h">${head}</p><div class="srows">${flow}</div>`}${more ? `<p class="note">${more}</p>` : ''}${k === 'l' && !fin ? billRows() : ''}
      ${yr ? '' : `<ul class="sfx">${[...I.effects, I.how].filter((e) => e && !(top && (/^到了零|^走光了/.test(e) || (!z && /^发不出月例/.test(e))))).map((e) => `<li>${esc(e.replace(/。$/, '')).replace(/&#\d+;|(?:最多|现炼|闭门)?[+−]?\d+(?:\.\d+)?(?:%|灵石|人|年)?/g, (q) => (q[0] === '&' ? q : `<span class="nb">${q}</span>`))}</li>`).join('')}</ul>`}`;
    openSheet('stat');
    $('st-close').focus({ preventScroll: true });
  }
  // 上当铺：押哪一件，自己挑
  function openPawn() {
    if (!run.yearView?.pawn || !meta.pawn?.id) return;
    $('st-h').textContent = '押哪一件';
    $('st-body').innerHTML = `<p class="note">只收一件，哪件都当${PAWN_L.bao * 10}灵石，以后还能赎。</p><div class="bao-list">${[meta.pawn.id, ...run.bao].map((id) => { const b = BAO[id], on = id === meta.pawn.id; return `<button type="button" class="bao${on ? ' on' : ''}" data-pawn="${id}">${baoImg(b)}<span class="bt"><b>${esc(b.name)}${on ? '<i class="pw-on">押这件</i>' : ''}</b><span>${esc(useTxt(b))}</span></span></button>`; }).join('')}</div>`;
    openSheet('stat');
  }
  // 箱子：破境丹、宝贝、建成的大工程、铺子这些一直在用的
  function openBag() {
    const B = bagInfo(run, meta, HEIRS, DECK), now = absYear(run);
    $('st-h').textContent = '箱子';
    const row = (b) => `<div class="bao still">${baoImg(b)}<span class="bt"><b>${esc(b.name)}</b><span>${esc(useTxt(b))}</span></span></div>`;
    const works = (run.works || []).map((k) => WORKS[k]).filter(Boolean), next = worksLeft(run);
    const keep = [meta.pawn ? `${meta.pawn.name}押在当铺，赎回来要${Math.round(meta.pawn.l * PAWN_BACK) * 10}灵石。${meta.pawn.id && (run.bao || []).length >= BAO_MAX ? '箱子满了，赎回来要换一样出去' : '库里够了，开年议事会摆出来'}` : '', meta.shop ? `山下铺子${cnQ(meta.shop)}间，每季+${meta.shop * 20}灵石` : '', (meta.tutor || 0) > now ? `教习还住${cnQ(meta.tutor - now)}年` : '', ...(meta.debts || []).map((d) => `药铺${d.due - now > 0 ? `${cnQ(d.due - now)}年后` : '今年年底'}还${d.l * 10}灵石`), meta.seat?.buff ? `下回论剑会，上场的人战力各+${meta.seat.buff}` : ''].filter(Boolean);
    $('st-body').innerHTML = `<p class="yb-h">宝贝 ${(run.bao || []).length}/${BAO_MAX}</p>${(run.bao || []).length ? `<div class="bao-list two-up">${run.bao.map((k) => row(BAO[k])).join('')}</div>` : '<p class="note">还没有。论剑会赢了，挑一样。</p>'}
      <p class="yb-h">${nm('破境丹')} ${cnQ(B.pill.n)}颗<small>炼一炉${B.pill.cost * 10}灵石</small></p>
      ${works.length ? `<p class="yb-h">建成的大工程</p><div class="bao-list two-up">${works.map(row).join('')}</div>` : ''}
      ${next.length ? `<p class="yb-h">还能建的<small>库里够这个价，开年来议${works.length ? '' : '；头一样最便宜'}</small></p><div class="wchips">${next.map((k) => `<details><summary>${WORKS[k].name}<i>${workCost(run, k) * 10}</i></summary><p>${useTxt(WORKS[k])}</p></details>`).join('')}</div>` : ''}
      ${keep.length ? `<ul class="sfx">${keep.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <button class="qy-vault qv-link" data-group="2">翻阅百物志</button>`;
    openSheet('stat');
    $('st-close').focus({ preventScroll: true });
  }

  $('st-close').addEventListener('click', () => { $('stat').hidden = true; });
  $('stat').addEventListener('click', (e) => {
    if (e.target.id === 'stat') $('stat').hidden = true;
    const pw = e.target.closest('[data-pawn]');
    if (pw) { const same = pw.dataset.pawn === meta.pawn?.id; if (!same && !swapPawn(run, meta, pw.dataset.pawn)) return; audio.sfx('seal'); save(); $('stat').hidden = true; if (!same) { viewLedger(); still(); } return; }
    if (e.target.closest('[data-back]')) { run.askHold = null; save(); $('stat').hidden = true; toast(T('钱伯记下了，开春来问')); }
  });
  // 每个弹窗：标题栏右上角一枚“×”，点空处也能合上（都走底下那颗“合上/不换了”）
  document.querySelectorAll('.sheet').forEach((sh) => {
    const close = sh.querySelector('.sheet-box > button.ghost:last-child');
    const head = sh.querySelector('.sheet-box > .headline');
    if (!close || !head) return;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'sheet-x'; x.textContent = '×'; x.setAttribute('aria-label', close.textContent.trim() || '合上');
    x.addEventListener('click', () => close.click());
    head.append(x);
  });

  // ---------- 点哪里 ----------
  const ACT_SFX = { pgnext: 'page', lpgnext: 'page', story: 'open', chore: 'open', cseal: 'seal', seal: 'seal', csense: 'sense', sense: 'sense', cback: 'back', back: 'back', cdone: 'tap', shut: 'season', newyear: 'year', outpill: 'pill', leaveout: 'tap', roster: 'page', chron: 'page', stat: 'page', bag: 'page', pawn: 'page', seat: 'page', quest: 'page', flip: 'page', yidone: 'tap', baoarm: 'arm', baodrop: 'arm', baotake: 'seal', baono: 'back', fopen: 'tap', fpick: 'arm', hire: 'coin', fight: 'open', birgo: 'tap' };
  function actSound(b) {
    const a = b.dataset.act;
    if (a === 'opt' || a === 'copt') return audio.sfx(armed === b.dataset.side ? 'seal' : 'arm');
    if (a === 'goon') return audio.sfx(run?.retreatPending ? 'retreat' : run?.trial ? 'thunder' : 'tap');
    if (ACT_SFX[a]) audio.sfx(ACT_SFX[a]);
  }
  // 小窗开出来，从头看起（正开着的，是窗里头换了字，停在原处）
  function openSheet(id) { const s = $(id), was = s.hidden, box = s.querySelector('.sheet-box'); s.hidden = false; if (was && box) box.scrollTop = 0; }
  const SHEETS = ['roster', 'flip', 'chron', 'stat', 'bag', 'quest', 'seat', 'pawn'];
  // 当场用掉的宝贝、请来的客卿：在顶上闪一句
  function toast(t) {
    if (!t) return;
    const p = document.createElement('p');
    p.className = `toast${run.phase === 'ledger' ? ' low' : ''}`; p.textContent = T(t); p.setAttribute('role', 'status');
    $('play').append(p);
    setTimeout(() => p.remove(), 2600);
  }
  const step = () => { goOn(run, DECK, meta, HEIRS, rng, CHORES); save(); };
  function act(b) {
    const a = b.dataset.act;
    if (!busy || SHEETS.includes(a)) actSound(b);
    if (a === 'stat') return asShown(() => openStat(b.dataset.stat, !!b.dataset.year));
    if (a === 'bag') return openBag();
    if (a === 'pawn') return openPawn();
    if (a === 'seat') return openSeat();
    if (a === 'quest') return openQuest();
    if (a === 'roster') return openRoster();
    if (a === 'flip') {
      const card = $('card');
      const o = card.querySelector('.orig');
      const on = o.hidden;
      o.hidden = !on;
      card.classList.toggle('flipped', on);
      b.textContent = on ? '结果 ↺' : '前情 ↺';
      moreBelow();
      return;
    }
    if (a === 'chron') return openChron();
    if (busy) return;
    const before = { ...run.v };
    if (a === 'story') { openStory(run, Number(b.dataset.i), meta, HEIRS); save(); return render(); }
    if (a === 'chore') { openChore(run, Number(b.dataset.i)); save(); return render(); }
    if (a === 'copt') { const k = b.dataset.side; return armed === k ? commitChore() : armChore(Number(k)); }
    if (a === 'cseal') return commitChore();
    if (a === 'csense') { if (useSense(run)) { save(); const k = armed; viewChore(); still(); if (k != null) armChore(Number(k)); toHeart(); } return; }
    if (a === 'cback') { closeChore(run); save(); return render(); }
    if (a === 'cdone') { step(); return render(before); }
    if (a === 'back') { run.card = null; run.deskIdx = null; save(); return render(); }
    if (a === 'shut') { shutDoor(run, DECK, meta, HEIRS, rng, CHORES); save(); return render(before); }
    if (a === 'newyear') { if (run.over) return finish(); startYear(run, DECK, meta, HEIRS, rng, CHORES); save(); return render(); }
    // 宝贝
    if (a === 'baoarm') { if (run.baoPick?.back) return; baoArm = baoArm === b.dataset.id ? null : b.dataset.id; baoDrop = null; viewBao(); still(); if (baoArm && baoFull(run, baoArm)) { const V = $('view'), h = V.querySelector('.yb-h'); const t0 = V.getBoundingClientRect().top, on = V.querySelector('.bao.on'); if (h) V.scrollTop = Math.max(0, Math.min(h.getBoundingClientRect().top - t0 - V.clientHeight * 0.38, on ? on.getBoundingClientRect().top - t0 - 6 : 1e6)); } return; }
    if (a === 'baodrop') { baoDrop = b.dataset.id; const y = $('view').scrollTop; viewBao(); still(); $('view').scrollTop = y; return; }
    if (a === 'baotake' || a === 'baono') {
      if (a === 'baotake') baoSeen(baoArm);
      const say = a === 'baono' ? (run.baoPick?.back ? sellBack(run) : ((run.baoPick = null), '')) : takeBao(run, meta, HEIRS, baoArm, baoDrop);
      baoArm = baoDrop = null; step(); render(before); return toast(say);
    }
    // 论剑会
    if (a === 'fopen') { const j = Number(b.dataset.j); pickAt = pickAt === j ? null : j; return keepScroll(viewBi); }
    if (a === 'fpick') { const j = Number(b.dataset.j), k = run.line.indexOf(b.dataset.id); if (k >= 0) run.line[k] = run.line[j]; run.line[j] = b.dataset.id; pickAt = null; save(); return keepScroll(viewBi); }
    if (a === 'hire') { if (hireGuest(run, meta, HEIRS)) { save(); drawTop(before); keepScroll(viewBi); } return; }
    if (a === 'fight') { pickAt = null; fightNow(run, meta, HEIRS, rng); run.contest.shown = 1; run.contest.v0 = before; save(); return render(before); }
    if (a === 'birnext') { const C = run.contest; C.shown = birStep(C) + 1; save(); if (C.shown >= 3) drawTop(C.v0); return birNext(); }
    if (a === 'birgo') { afterFight(run, DECK, meta, HEIRS, rng); save(); return render(before); }
    // 出关渡劫
    if (a === 'outeat') { if (run.out) { run.out.keepPill = !run.out.keepPill; save(); return viewOut(); } return; }
    if (a === 'outpill') { if (buyPill(run, meta)) { save(); drawTop(); return viewOut(); } return; }
    if (a === 'leaveout') { if (run.over) return finish(); leaveRetreat(run, DECK, meta, HEIRS, rng, CHORES); save(); return render(); }
    if (a === 'pgnext') { if (run.card) { run.pg = (run.pg || 0) + 1; save(); viewCard(); still(); } return; }
    if (a === 'lpgnext') { if (run.last) { run.lpg = (run.lpg || 0) + 1; save(); if (run.last.was) drawTop(topBefore); viewResult(); still(); } return; }
    if (a === 'opt') { const s = b.dataset.side; return armed === s ? commit() : arm(s); }
    if (a === 'seal') return commit();
    if (a === 'sense') { if (useSense(run)) { save(); const s = armed; viewCard(); still(); if (s) arm(s); toHeart(); } return; }
    if (a === 'yidone') { yiDone(run, DECK, meta, HEIRS, rng, CHORES); save(); return render(before); }
    if (a === 'goon') {
      if (run.over) return finish();
      if (run.trial) { nextTrial(run, DECK, meta, rng); save(); return render(); }
      // 连场：看完后果，接着出下一张
      if (chainNext(run, DECK, meta)) { save(); return render(before); }
      step();
      return render(before);
    }
  }
  const keepScroll = (f) => { const y = $('view').scrollTop; f(); still(); $('view').scrollTop = y; };
  $('play').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    // 后果逐句淡入：点一下帖子，剩下的字一下全出来
    const card = e.target.closest('#card');
    if (card && !b) card.classList.add('ts-all');
    if (b && !b.disabled && !(ONCE.has(b.dataset.act) && performance.now() - viewAt < (b.dataset.act === 'shut' ? 600 : 300))) act(b);
  });

  function play() {
    if (run.over && !['ledger', 'out', 'bir'].includes(run.phase) && !run.last) return finish();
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
    return `<details class="done zhuan"><summary><img class="mi" src="${art('base-7')}" alt="">列传</summary><div class="zt">${rich(tp, 'zhuan')}</div></details>`;
  }

  // 换代只有两屏：结局和列传 → 挑人（点两下）→ 接掌门令。
  // 和你亲不亲，接手那天见分晓（引擎 newReign：关系不到“敬重”或外人接手，弟子再走约一成半）
  const tieFx = (c) => (keepAll(meta) || (c.aff ?? 0) >= 1 ? '走的人少' : '走的人多');
  const tieCls = (c) => (keepAll(meta) || (c.aff ?? 0) >= 1 ? 'p' : 'n');
  const P = () => meta.pending;
  // 临终话：从生平里挑分量最重的一件
  function lastWord(h) {
    const e = (h.life || []).filter((x) => x.brief || x.label).sort((a, b) => b.w - a.w)[0];
    if (!e) return h.end === 'up' ? '你走得干净，什么也没交代，只回头看了一眼山门。' : '你最后什么也没交代，只是握了握那只手。';
    const LEAD = { pass: '交令之前，你只提了一件旧事', old: '睡着的前一天，你把人叫到跟前，只提了一件旧事', up: '飞升之前，你只提了一件旧事', jie: '进石室渡劫之前，你只提了一件旧事', mo: '心魔上来之前，你清醒着，提了一件旧事' };
    return `${(h.stone ? '进石室之前，你只提了一件旧事' : LEAD[h.end]) || '你走之前，只提了一件旧事'}：${cn(e.age)}岁那年，${rich(e.brief || (e.who ? e.who + '的事' : ''), 'heart')}${e.label ? `，你批了“${rich(e.label, 'heart')}”` : ''}。`;
  }
  // 老存档里见底散门的几种（现在只有弟子走光才散）：配图借断炊、门散的；“你走后”那句照怎么散的说
  const END_PIC = { 'san-l': 'l-0', 'san-m': 'san', 'san-d': 'san' };
  const SAN_LOST = {
    san: '最后一个弟子也下了山。',
    'san-l': '库里断了炊，月例发不出。最后一个弟子也下了山。',
    'san-m': '山下没人再认青崖这块牌子。最后一个弟子也下了山。',
    'san-d': '弟子们怕你，夜里收拾了东西。最后一个弟子也下了山。',
  };
  // 掌门令是不是你亲手给的：逼宫、众叛这些是被人拿走的，那天只写没选上的人做了什么
  const handOwn = () => ['pass', 'old', 'jie', 'mo', 'up'].includes(meta.lastEnd);
  const handScene = (p, c) => {
    const take = c.outer || !handOwn() ? '' : takeText(c.id, c.aff);
    const pass = p.cands.filter((x) => x !== c && !x.outer).map((x) => passText(x.id, x.aff)).filter(Boolean).slice(0, 2);
    return [take || (pass.length && handOwn() ? `你把掌门令放到${c.name}手里。` : ''), pass.join('\n')].filter(Boolean);
  };
  function showEnd() {
    const last = meta.history[meta.history.length - 1], p = P(), step = p?.step || 0;
    const e = { ...(ENDINGS_K[last.end] || ENDINGS[last.end] || { title: '终', text: '' }) };
    if (step === 0) { audio.music(last.end === 'up' ? 'win' : 'end'); audio.sfx(last.end === 'up' ? 'rise' : 'death'); }
    if (last.stone && e.stone) e.text = e.stone; // 死在石室里：不写“在廊下晒太阳”
    $('end').classList.toggle('win', last.end === 'up');
    let html = '';
    if (step === 0) {
      const who = `${esc(genName(last.gen))}${last.name ? ' ' + esc(last.name) : ''}${last.dao ? `<br>人称“${DAO[last.dao]}掌门”，${{ ren: '心软的事没少办', ying: '该硬碰硬的没躲过', jing: '遇事总要先算账', yin: '能不出头就不出头' }[last.dao]}` : ''}`;
      const lost = meta.lost || 0, S = meta.sect || { l: 0, p: 0, m: 0 };
      const lostTxt = isSan(last.end) ? SAN_LOST[last.end] || SAN_LOST.san : meta.fallen
        ? `你走后，又有${cnQ(lost)}个弟子下了山。剩下的人撑不起门户，青崖派就这么散了。`
        : last.end === 'l-0' ? (lost ? `米缸见了底，又走了${cnQ(lost)}个弟子，剩${cnQ(Math.max(1, S.p - (meta.aid?.p || 0)))}个。` : '') : lost ? `你走后，有${cnQ(lost)}个弟子下了山，剩${cnQ(Math.max(1, S.p - (meta.aid?.p || 0)))}个。` : '你走后，弟子们都没散，等着看谁来接令。';
      // 钱从哪儿来、人从哪儿来：断炊押了什么，不够底数的谁补上的（engine.js 的 meta.aid）
      const A = meta.aid || {};
      const half = A.debt && !A.pawn ? `库里是空的，外头还欠着${cn(A.debt * 10)}灵石。老弟子凑钱还清了，又凑出${cn(S.l * 10)}灵石，留给接手的人。` : A.pawn ? `${A.debt ? `外头欠的${cn(A.debt * 10)}灵石，老弟子凑钱还清了。` : ''}${A.again ? `你摘了掌门令，才又上了一趟当铺。${A.pawn}换来` : `你走之前，把${A.pawn}押给了当铺，换来`}${cn(S.l * 10)}灵石，压在米缸底下，留给接手的人。${A.gone ? `早先押出去的${A.gone}过了赎期，当铺已经卖了。` : ''}` : `${A.l && A.left === 0 ? '库里是空的。' : HALF_K[last.end] || HALF_K.else}${A.l ? `${A.left > 0 ? `只剩${cn(A.left * 10)}灵石，` : ''}老弟子各人添了一点，凑足${cn(S.l * 10)}灵石，留给接手的人。` : ''}`;
      const aidTxt = [half, A.p ? `早年下山的老弟子听说换了掌门，回来${cnQ(A.p)}个。` : '', A.m ? '山下的人说，既换了掌门，就再看两年。' : ''].filter(Boolean).join('<br>');
      const goneWho = meta.fallen ? p?.sanWho || [] : [];
      html = `<img class="end-art" src="${last.end === 'pass' ? art('legacy-3') : endArt(last.stone ? 'stone' : END_PIC[last.end] || last.end)}" alt="">
        <p class="sub">${who}</p>
        <h2 class="seal-title${last.end === 'up' ? ' win' : ''}">${esc(e.title)}</h2>
        <div class="story">${rich(e.text)}</div>
        <p class="years">${[`在位${cnQ(last.years)}年`, REALMS[last.realm].name, `论剑会第${cn(last.seat || SEATS)}席`, `${['up', 'pass', 'l-0', 'r-0', 'r-100', 'm-0', 'mo'].includes(last.end) || isSan(last.end) ? '时年' : '享年'}${cn(last.age)}`].map((t, i, A) => `<span class="nb">${t}</span>`).reduce((h, t, i) => h + (i ? `<i class="dt${i === 2 ? ' mid' : ''}"> · </i>` : '') + t, '')}</p>
        ${goneWho.length ? `<p class="story">${goneWho.map((id) => rich(sanText(id), 'heart')).join('<br><br>')}</p>` : ''}
        <p class="story">${esc(lostTxt)}${meta.fallen ? '' : `${lostTxt ? '<br>' : ''}${aidTxt}`}</p>
        ${meta.fallen ? '' : `<div class="trio after-sum"><span>灵石 <b>${S.l * 10}</b></span><span>弟子 <b>${S.p}</b></span><span>名声 <b>${S.m}</b></span><span>宝贝 <b>${(meta.bao || []).length}</b></span></div>`}
        ${zhuanHtml(last.gen) || (last.life?.length ? `<details class="done zhuan"><summary><img class="mi" src="${art('base-7')}" alt="">生平</summary>${lifeHtml(last)}</details>` : '')}
        ${meta.fallen ? '<p class="note">另起一座青崖派，从头再来。前面这些掌门，只留在名录里。</p><div class="end-foot"><button class="go wide" data-new="1">重立山门</button></div>' : '<div class="end-foot"><button class="go wide" data-step="1">传位</button></div>'}`;
    } else {
      const list = p.cands.map((c, i) => {
        const fc = faceOf(c.name, c.age >= 55 ? 3 : null), on = p.pick === i, left = REALMS[c.realm].life - c.age;
        return `<button class="heir pick${fc ? ' has-face' : ''}${on ? ' on' : ''}" data-i="${i}">${fc ? `<img class="dface${/-3\./.test(fc) ? ' old' : ''}" src="${fc}" alt="" loading="lazy">` : ''}<span class="nm">${esc(c.name)}</span><span class="tt">${esc(c.title)} · ${realmShort(c)}</span>
          <span class="hb"><b>${cn(c.age)}岁</b>，还能坐<b class="${left <= 8 ? 'n' : 'p'}">${cnQ(Math.max(1, left))}年</b></span>
          ${/^(跟你|最信你)/.test(c.why || '') ? '' : `<span class="ds">${esc(c.why || c.desc)}</span>`}${c.arc?.end ? `<span class="why">${c.arc.glad ? '如愿' : '结局'}：${esc(c.arc.end)}</span>` : c.arc?.want ? `<span class="why">想要：${esc(c.arc.want)}</span>` : ''}
          <span class="htie">${c.title === '外门弟子' ? '外人接手，' : c.aff >= 3 ? '最信你，' : `${tieSay(c.aff)}，`}<span class="${tieCls(c)}">${tieFx(c)}</span></span>${on ? '<span class="again">再点一次，把掌门令给他</span>'.replace('他', HEIRS[c.id]?.she || c.she ? '她' : '他') : ''}</button>`;
      }).join('');
      html = `<img class="heirs-art" src="${art('legacy-2')}" alt=""><h3>把掌门令给谁</h3><p class="note">家底、宝贝、席次传下去。亲近的接手，走的人少。</p><div class="heirs">${list}</div>`;
    }
    $('e-step').innerHTML = html;
    $('e-history').innerHTML = step === 0 ? historyHtml() : '';
    $('end').querySelector('.hist-h').hidden = step !== 0;
    show('end');
    if (step === 0 || p?.pick == null) $('end').scrollTop = 0;
  }

  // 往下翻的时候，右上角那颗“乐”收起来，不压着字
  // 底下那颗按钮钉在屏底的时候才垫一层底色；到了原处就不垫，免得风景中间横一条黑
  const endFoot = () => { const f = $('end').querySelector('.end-foot'); if (f) f.classList.toggle('stuck', f.parentNode.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom > 1); };
  $('end').addEventListener('scroll', () => { $('end').classList.toggle('down', $('end').scrollTop > 24); endFoot(); }, { passive: true });
  if (window.ResizeObserver) { const o = new ResizeObserver(endFoot); o.observe($('end')); o.observe($('e-step')); }
  $('end').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const p = P();
    if (b.dataset.new) { audio.sfx('seal'); meta = newMeta(); meta.mix = again(); run = newReign(FIRST_HEIR, meta); return play(); }
    if (b.dataset.step === 'play') { audio.sfx('page'); return run ? play() : title(); }
    if (!p) return;
    if (b.dataset.step === '1') { audio.sfx('page'); p.step = 1; p.pick = null; save(); return showEnd(); }
    if (b.dataset.i == null) return;
    const i = Number(b.dataset.i);
    if (p.pick !== i) { audio.sfx('arm'); p.pick = i; save(); const y = $('end').scrollTop; showEnd(); $('end').scrollTop = y; return; }
    audio.sfx('seal');
    const c0 = p.cands[i], last = meta.history[meta.history.length - 1], day = handScene(p, c0), took = handOwn() && day.length > 0;
    const word = handOwn() ? lastWord(last) : '';
    const c = handover(meta, i, null);
    const scene = day.length ? '' : handoverScene(meta, c.name, c.id, took); // 有名有姓的人写过那天了，就不再添一段
    const S0 = meta.sect || {};
    run = newReign(c, meta);
    save();
    // 新掌门手里到底有多少；跟结局那页差多少（各人有各人的长处短处：engine.js 的 newReign）
    const own = fxHtml({ l: run.v.l - (S0.l ?? run.v.l), p: run.v.p - (S0.p ?? run.v.p), m: run.v.m - (S0.m ?? run.v.m) });
    const hand = `<div class="trio after-sum">${METERS.map(({ key: k, name }) => `<span>${name} <b>${SHOW(k, run.v[k])}</b></span>`).join('')}</div>${own ? `<p class="note own">${HEIRS[c.id]?.desc && !c.outer ? `${HEIRS[c.id].desc.split(/(?<=[，；。])/).map((t) => `<span class="nb">${rich(t, 'heart')}</span>`).join('')}<br>` : ''}${nam(c.name)}接手，${own}</p>` : ''}`;
    // 交接：你最后交代的一件事、那天谁接谁没接、新掌门头一天
    $('e-step').innerHTML = `<img class="heirs-art" src="${art('legacy-2')}" alt=""><h3>传位于${nam(c.name)}</h3>${[word && `<p class="story">${word}</p>`, ...[...day, scene].filter(Boolean).map((t) => `<div class="story">${String(t).split('\n').filter(Boolean).map((x) => rich(x)).join('')}</div>`)].filter(Boolean).join('')}${hand}<div class="end-foot"><button class="go wide" data-step="play">接掌门令</button></div>`;
    $('e-history').innerHTML = '';
    $('end').querySelector('.hist-h').hidden = true;
    $('end').scrollTop = 0;
  });

  // ---------- 键盘 ----------
  document.addEventListener('keydown', (e) => {
    if ($('play').hidden || document.querySelector('dialog[open]')) return;
    const open = ['stat', 'roster', 'chron'].find((id) => !$(id).hidden);
    if (open) { if (e.key === 'Escape') $(open).hidden = true; return; }
    if (run?.card && !busy && $('pgnext') && ['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); return $('pgnext').click(); }
    if (run?.card && !busy && $('pgnext')) return;
    if (run?.card && !busy) {
      const side = e.key === 'ArrowLeft' || e.key === '1' ? 'left' : e.key === 'ArrowRight' || e.key === '2' ? 'right' : e.key === '3' ? 'm0' : e.key === '4' ? 'm1' : null;
      if (side && optOf(run.card, side)) { e.preventDefault(); return armed === side ? commit() : arm(side); }
      if ((e.key === 'Enter' || e.key === ' ') && armed && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); commit(); }
    }
  });

  // 展画的签原版写“展画 · 演出 · 某某”，玩家当成没删干净的内部叫法：只留画名
  new MutationObserver(() => $('play').querySelectorAll('.qy-open > span').forEach((e) => { if (e.textContent.includes('演出 · ')) e.textContent = e.textContent.replace('演出 · ', ''); })).observe($('play'), { childList: true, subtree: true });

  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify({ meta, run })));
  const start = (data) => { load(data); title(); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
