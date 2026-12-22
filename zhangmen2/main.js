// 《掌门》新版界面。规则全在 engine.js，这里只画、只收点击。
import * as E from './engine.js';
import { C } from './content.js';
import { ta } from './story.js';
import { audio } from '../zhangmen/audio.js';

const ART = '../zhangmen/art/';
const SAVE = 'zm2.save', META = 'zm2.meta';
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cn = E.cn, lg = E.lg, dot = (t) => (/[。！？!?…”]$/.test(t) ? t : t + '。');
const pic = (n) => `${ART}${n}.webp`;
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不了就算了 */ } }, del: (k) => { try { localStorage.removeItem(k); } catch { /* 同上 */ } } };

let S = null, armed = -1, prevVals = null, epiTurn = false, finWall = false;
const save = () => ls.set(SAVE, S);

// ── 正文排版：照旧版的读法（zhangmen/typeset.js）。叙述一句一行；对白另起一行，左边一道细线；后果的末一句隔开 ──
const END = /[。！？!?…]/, BOUND = /[。！？!?…；;\n”]/;
function lines(p) { // 拆成叙述和对白；说话人跟话放一行
  const out = []; let nar = '', i = 0;
  const flush = () => { if (nar.trim()) out.push({ t: nar.trim() }); nar = ''; };
  while (i < p.length) {
    const q = p.indexOf('“', i); if (q < 0) { nar += p.slice(i); break; }
    const e = p.indexOf('”', q + 1); if (e < 0) { nar += p.slice(i); break; }
    const body = p.slice(q + 1, e), before = p.slice(i, q), pre = nar + before;
    const colon = /[：:]\s*$/.test(before) || (/[，,]\s*$/.test(pre) && END.test(body.replace(/’$/, '').slice(-1)));
    const start = !pre.trim() || BOUND.test(pre.trim().slice(-1));
    if (!(colon || (start && /[。！？!?…，、—]’?$/.test(body)))) { nar += p.slice(i, e + 1); i = e + 1; continue; }
    let lead = ''; nar = pre;
    if (colon) { let k = pre.length - 1; while (k >= 0 && !BOUND.test(pre[k])) k--; if (pre.length - 1 - k <= 28) { lead = pre.slice(k + 1); nar = pre.slice(0, k + 1); } }
    flush(); let end = e + 1;
    if (/[，、：:]$/.test(body)) { let j = end, inq = false; while (j < p.length) { const ch = p[j]; if (ch === '“') inq = true; else if (ch === '”') { inq = false; if (END.test(p[j - 1])) { j++; break; } } else if (!inq && END.test(ch)) { j++; break; } j++; } end = Math.min(j, p.length); }
    while (end < p.length && END.test(p[end])) end++;
    const tail = p.slice(end).match(/^[^。！？!?…“，,｜\n]{1,10}(说|道|问|喊|骂|答|念|笑|叫|嚷)[^。！？!?…“，,｜\n]{0,4}[。！？!?]/); if (tail) end += tail[0].length; // “你批吧。”沈砚说。 跟在一行
    out.push({ say: 1, lead: lead.trimStart(), t: p.slice(q, end) }); i = end;
  }
  flush(); return out;
}
const sentences = (t) => t.match(/[^。！？!?…]+(?:[。！？!?]+|…+)[”’）]*|[^。！？!?…]+$/g) || [t];
// 门派、地名、人名，头一回出现加粗。门派和地名从正文里扫出来
const PLACES = (() => {
  const stop = new Set('的了在是有不们上下里你我他她它这那一二三两几个说把给到从被让和与跟对向往着过就都也还又再才只全各每本别贵同小大老新外内山关开出进入回去来站坐跪守扫蹲推敲扇条家人天年事子之其所为以而或若如何谁么房堂场楼室铺院口边头前后中间请求见当问叫看道要得等怕听修声谢找示连比传今任代位派掌剩另'.split('')), n = new Map();
  for (const m of JSON.stringify(C).matchAll(/([\u4e00-\u9fa5])([\u4e00-\u9fa5])(宗|派|观|盟|谷|寺|庵|帮|庄|岭|镇)/g)) if (!stop.has(m[1]) && !stop.has(m[2])) n.set(m[0], (n.get(m[0]) || 0) + 1);
  return [...n].filter(([k, c]) => c >= 3 && !/^青崖/.test(k)).map(([k]) => k);
})();
function names() { const R = S?.R; if (!R) return []; const P = E.prevOf(S), who = S.step !== 'page' ? E.view(S).who : ''; return [...R.order.map((k) => E.heroData(S, k)?.name), S.cur?.a, S.cur?.b, ...S.reigns.map((r) => r.name), P && E.heroData(S, P.heirKey)?.name, /^镜子|^黑地|的/.test(who) ? '' : who, '钱伯', '钱禄', '葛老', '青禾', '刘婶', '老掌门', ...PLACES].filter((x) => x && x.length > 1).sort((a, b) => b.length - a.length); }
let RE = null, reKey = '';
const ready = () => { const k = [...new Set(names())].join('|'); if (k !== reKey) { reKey = k; RE = k ? new RegExp(k, 'g') : null; } };
function mark(s, seen) {
  if (!RE) return esc(s);
  let out = '', i = 0;
  for (const m of s.matchAll(RE)) { out += esc(s.slice(i, m.index)); out += seen.has(m[0]) ? esc(m[0]) : (seen.add(m[0]), `<b>${esc(m[0])}</b>`); i = m.index + m[0].length; }
  return out + esc(s.slice(i));
}
// 一段字拆成一句一句：叙述一句算一样，一整句对白算一样。分页的时候就从这中间断开
const unitsOf = (text) => String(text || '').split(/[｜\n]+/).map((p) => p.trim()).filter(Boolean).flatMap((p, i) => lines(p).flatMap((l) => (l.say ? [{ ...l, p: i }] : sentences(l.t).map((t) => ({ t, p: i })))));
function set(text, seen = new Set(), tail = false, cut = null) { // cut：只出第几句到第几句
  ready();
  const us = unitsOf(text), [from, to] = cut || [0, us.length]; if (tail && us.length > 1) us.at(-1).tail = 1;
  for (const u of us.slice(0, from)) mark((u.lead || '') + u.t, seen); // 前一页出过的名字，这一页不再加粗
  let out = '', buf = '', p = -1; const flush = () => { if (buf) out += `<p>${buf}</p>`; buf = ''; };
  for (const u of us.slice(from, to)) {
    if (u.p !== p) { flush(); p = u.p; }
    if (u.say) { flush(); out += `<p class="say${u.tail ? ' tail' : ''}">${u.lead ? `<span class="lead">${mark(u.lead, seen)}</span>` : ''}${mark(u.t, seen)}</p>`; }
    else if (u.tail) { flush(); out += `<p class="tail">${mark(u.t, seen)}</p>`; }
    else buf += `<span class="ln">${mark(u.t, seen)}</span>`;
  }
  flush(); return out;
}

// ── 镜子：里头那个人离得越近，影子越大 ──
let uid = 0;
const MAN = 'M-27 0C-27-17-15-23-7-26V-31C-12-35-13-41-12.5-47-12-56-6-61 0-61S12-56 12.5-47C13-41 12-35 7-31V-26C15-23 27-17 27 0ZM-5-60a5 6 0 1 1 10 0a5 6 0 1 1-10 0Z';
function mirror(far, cover) {
  const id = 'g' + ++uid, n = Math.max(0, Math.min(6, far)), k = [1.5, 1.12, .88, .68, .52, .38, .28][n], y = [104, 96, 90, 84, 78, 73, 69][n];
  const knobs = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 44 * Math.cos(a)).toFixed(1)}" cy="${(50 + 44 * Math.sin(a)).toFixed(1)}" r="1.7"/>`; }).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7c981"/><stop offset=".45" stop-color="#8f6b35"/><stop offset="1" stop-color="#4d3818"/></linearGradient><radialGradient id="${id}b" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#7fb3ab"/><stop offset=".5" stop-color="#2d5a5c"/><stop offset="1" stop-color="#0d1f24"/></radialGradient><clipPath id="${id}c"><circle cx="50" cy="50" r="37"/></clipPath></defs>
  <circle cx="50" cy="50" r="49" fill="url(#${id}a)"/><g fill="#5b431d">${knobs}</g><circle cx="50" cy="50" r="39" fill="#2b1f0e"/><circle cx="50" cy="50" r="37" fill="url(#${id}b)"/>
  <g clip-path="url(#${id}c)"><g class="fig" style="transform:translate(50px,${y}px) scale(${k})"><path d="${MAN}" fill="#08161a" opacity="${.55 + (6 - n) * .075}"/>${n <= 2 ? '<g fill="#f3e6b4"><ellipse cx="-4.6" cy="-47" rx="1.5" ry=".9"/><ellipse cx="4.6" cy="-47" rx="1.5" ry=".9"/></g>' : ''}</g>
  ${cover ? '<path d="M8 8H92V100H8Z" fill="#6e2a20"/><path d="M26 8C24 40 30 70 24 100M44 8C48 40 40 70 46 100M64 8C60 40 68 70 62 100M80 8C82 40 76 70 80 100" stroke="#4d1c15" stroke-width="3" fill="none"/>' : '<path d="M22 34C28 22 40 17 52 18" stroke="#dff3ee" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/>'}</g></svg>`;
}

// ── 脸 ──
const HF = { shen: 'shen*', heng: 'heng*', lu: 'lu*', ruan: 'xie*', gan: 'zhou*', luo: 'people/a1', sui: 'people/b4', liang: 'man*', nian: 'cast/wensu', zheng: 'cast/weishaozhao', que: 'people/c8', ruo: 'song*' };
const WF = { 钱伯: 'qian*', 钱禄: 'people/b6', 葛老: 'people/b3', 青禾: 'cast/xiaohao', 刘婶: 'cast/liushen', 老掌门: 'people/a3', 雷: 'act-6' };
const inMir = () => (S.R.g === 1 ? '老掌门' : E.prevOf(S).name); // 镜子里那个人叫什么
const heroFace = (key, mood) => { const f = HF[key]; return f ? f.replace('*', '-' + mood) : ''; };
const keyOf = (name) => Object.values(C.trios).flatMap((t) => t.people).find((p) => p.name === name)?.key || '';
const imgFace = (src) => `<img class="face" src="${pic(src)}" alt="">`;
const charFace = (name) => { const c = [...String(name).replace(/的人$/, '')], t = c.length > 3 ? c.slice(-2) : c; return `<span class="face nm"><i${t.length > 2 ? ' class="t3"' : ''}>${esc(t.join(''))}</i></span>`; }; // 没有画像的人，盖一枚名印
const GRIN = ['people/b5', 'people/b7', 'people/c4'];
const mirFace = () => `<span class="face" style="background:none;border:0;border-radius:0">${mirror(2, false)}</span>`;
function face(who, given, mood = 1) {
  const n = String(who || '').split(/[ ·]/)[0];
  if (given === 'prev') { const P = E.prevOf(S), k = P?.heirKey; return k ? imgFace(heroFace(k, mood === 0 ? 0 : 3)) : mirFace(); }
  if (/^ask:/.test(given)) { const id = given.slice(4), key = id.split('.')[0], d = C.debts.find((x) => x.id === key); return HF[key] ? imgFace(heroFace(key, 2)) : GRIN.includes(d?.a.face) ? mirFace() : d ? face(E.fill(d.a.who, E.ctx(S)), d.a.face) : mirFace(); }
  if (given) return imgFace(given);
  if (/^黑地里/.test(n)) return mirFace(); // 那是你自己
  const k = keyOf(n); if (k) return imgFace(heroFace(k, mood));
  for (const [w, f] of Object.entries(WF)) if (n.includes(w)) return imgFace(f.replace('*', '-' + mood));
  return charFace(n || '？');
}

// 照镜子的帖子：把镜子里那个人画进镜子，走近一步大一圈
// 第三代起镜子里不止一个人，最近的那任站中间
const menIn = (v) => { if (S.R.g === 1) return ['people/a3']; const w = v.who + v.brief, n = /^(open4|finale)$/.test(v.id) || /三个人/.test(w) ? 3 : /^(open3|mir4_3)$/.test(v.id) || /两个人/.test(w) ? 2 : 1; return S.reigns.slice(-n).reverse().map((r) => (r.heirKey ? heroFace(r.heirKey, 3) : '')); };
// 帖子顶上只露一窄条画，默认取三分之一高的地方；人的头在上头的，往上挪，别把头裁了
const TOP = { 'drama/9': 4, 'drama/3': 32, fox: 12, meditate: 4, genius2: 10, scorn: 8, man_ask: 26, loan_due: 14, harvest: 24, mother: 12, trance: 4, rain: 16, 'world-4': 28, shen_travel: 12, jie_thunder: 26, 'story-5': 26, ty_war_b: 24, heng_wed: 28, lu_sword: 22, council: 22, 'legacy-4': 22, 'scroll/lg_chang1': 8, 'scroll/lg_chang4a': 5, 'scroll/lg_chang6a': 8, 'scroll/lg_ji1': 10, 'scroll/lg_ji4b': 6, 'scroll/lg_teng1': 10, 'scroll/lg_teng3': 3, 'scroll/lg_teng6': 8, 'scroll/lg_teng7b': 8, 'scroll/lg_wen1': 8, 'scroll/lg_wen4b': 3, 'scroll/w1_dabi1b': 3, 'scroll/w1_dabi2a': 3, 'drama/6': 46, pill_big: 50, 'scroll/lg_wen6a': 44, shen_grudge: 62, 'drama/2': 44, 'scroll/lg_ji6e': 26, 'memory-42': 56, 'memory-40': 78, 'world-6': 19, 'world-5': 42, 'scroll/p11_wb_list': 16, 'scroll/p11_wpu_lu': 16, market: 27, 'scroll/p11_wb_qin': 28, 'seasons-1': 34 };
function picHTML(v) {
  const inGlass = v.k === 'st' && ['realm-2', 'trial-2'].includes(v.art) && /^镜子里/.test(v.who);
  if (!inGlass) return `<img class="pic" src="${pic(v.art)}" alt=""${TOP[v.art] == null ? '' : ` style="object-position:center ${TOP[v.art]}%"`}>`;
  const k = [1.3, 1.16, 1.02, .9, .8, .7, .62][Math.max(0, Math.min(6, v.hud.far))];
  const men = menIn(v).map((m, i) => { const st = `--dx:${[0, -25, 24][i]}%;--k:${(k * [1, .86, .8][i]).toFixed(2)}`; return m ? `<img class="man${/\//.test(m) ? '' : ' cut'}" style="${st}" src="${pic(m)}" alt="">` : `<svg class="man ink" style="${st}" viewBox="-40 -66 80 66" aria-hidden="true"><path d="${MAN}" fill="#0c1a1e"/><g fill="#efe3b0"><ellipse cx="-4.6" cy="-47" rx="1.3" ry=".7"/><ellipse cx="4.6" cy="-47" rx="1.3" ry=".7"/></g></svg>`; });
  return `<div class="glas${v.art === 'trial-2' ? ' side' : ''}"><img class="pic" src="${pic(v.art)}" alt="">${men.reverse().join('')}</div>`;
}

// ── 顶上 ──
const VI = { l: 'base-1', p: 'base-2', m: 'base-3', d: 'base-4' };
// 一句话的提醒：头几张帖子教人点顶上；修为快到坎儿了，说一声到了能干什么（一代各说一回）
function tipOf(R) {
  if (S.step !== 'pick') return '';
  if (R.lows && R.lows >= E.K.lowMax && S.cur?.ref?.k !== 'low') { const k = ['l', 'p', 'm', 'd'].find((q) => R.val[q] <= 10); if (k) return `<b>${E.VN[k]}快见底了。已经救过一回，再见底就散</b>`; }
  if (R.g === 1 && R.log.length <= 4 && !ls.get('zm2.tip')) return '顶上这些，点一下就说给你听';
  if (R.g === 1 && R.log.length < 12 && !R.log.some((x) => x.k === 'ev') && E.view(S).canSense && E.view(S).opts.some((o) => o.p != null && o.by) && !ls.get('zm2.pry')) return '看心事：露出这人瞒着的，把握多一成';
  const x = R.val.x, [k, t] = !R.realm && x >= 32 && x < 40 ? ['a', '修为到四十，就能冲筑基'] : x >= 60 && x < 70 ? ['b', R.yr >= 12 ? '修为到七十，最后一夜能渡劫' : '修为到七十，就能冲金丹'] : [];
  if (!k) return ''; R.tip ||= {}; R.tip[k] ??= R.log.length; return R.tip[k] === R.log.length ? t : '';
}
function hudHTML(h, quiet) {
  const R = S.R, early = R.g === 1 && !R.log.length, P = E.prevOf(S), who = R.g === 1 ? '老掌门' : P.name;
  const tip = early ? '' : tipOf(R);
  const near = h.far <= 2 && !h.cover, wh = [...who].length > 3 ? ta(S) : who;
  const v = h.val, dv = prevVals || v;
  const vals = early ? '' : `<div class="vals">${E.VK.map((k) => `<button type="button" class="val${k !== 'x' && v[k] <= 10 ? ' low' : ''}${v[k] > dv[k] ? ' u' : v[k] < dv[k] ? ' n' : ''}" data-sheet="v-${k}"><img src="${pic(k === 'x' ? 'dao-' + Math.min(4, R.realm + 1) : VI[k])}" alt=""><b>${Math.round(amt(k, v[k]))}</b><small>${E.VN[k]}</small></button>`).join('')}</div>`;
  prevVals = { ...v };
  // 大事：平时只在名字底下写一行；跟它有关的帖子，才摊开三样把握
  const on = h.ev && h.ev.started, when = on ? (h.ev.left > 0 ? '还有' + lg(h.ev.left) + '年' : '就是今年') : '';
  const evq = on && quiet ? `<button type="button" class="evq" data-sheet="ev">${esc(h.ev.due)}，${when}</button>` : '';
  const ev = on && !quiet ? `<button type="button" class="ev" data-sheet="ev"><span><b>${esc(h.ev.due)}</b>${when}</span>${h.ev.p.map((x, i) => { const pl = h.ev.played[i]; return `<i class="${pl === true ? 'ok' : pl === false ? 'no' : ''}">${esc(x.name)} <em>${pl === true ? '守住' : pl === false ? '丢了' : x.free ? '必赢' : E.odds(x.p)}</em></i>`; }).join('')}</button>` : '';
  return `<button type="button" class="mir${near ? ' near' : ''}" data-sheet="mir" aria-label="看镜子">${mirror(h.far, h.cover)}</button>
    <div class="hl"><b>${h.n}${h.name ? ' ' + esc(h.name) : ''}</b><p class="fr${near ? ' near' : ''}"><span>第${cn(Math.max(1, h.yr))}年</span><wbr>${h.cover ? '镜子蒙着布' : h.far <= 0 ? `${esc(wh)}站在镜子跟前` : `${esc(wh)}离镜面${lg(h.far)}步`}</p>${evq}</div>
    <div class="tools">${early ? '' : '<button type="button" data-sheet="ppl" aria-label="名册">册</button>'}<button type="button" data-sheet="menu" aria-label="声音和封面"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>${vals}${ev}${tip ? `<p class="tip${/^看心事/.test(tip) ? ' p' : ''}">${tip}</p>` : ''}`;
}

// ── 帖子 ──
const sgn = (n) => (n > 0 ? '+' + n : '−' + Math.abs(n)), amt = (k, n) => (k === 'l' ? n * 10 : n); // 灵石按块数写，跟字里说的一个数
const moved = (mv) => Object.entries(mv || {}).filter(([, n]) => n).map(([k, n]) => `<span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]}${sgn(amt(k, n))}</span>`).join('');
// 批语：一条纸，一句话。会砸的，右边写着几成把握；点一下，底下才露出这一句会动到什么
function optHTML(o, v) {
  const hi = o.p >= .65 ? ' hi' : o.p >= .5 ? ' md' : '', sure = o.round > 0 && !(o.doom?.sure && o.doom.last);
  const od = o.p != null ? `<span class="od${o.free ? ' hi' : hi}">${o.free ? '必成' : E.odds(o.p) + '把握'}</span>` : o.round ? `<span class="od${sure ? ' hi' : ''}">${o.round > 0 ? '稳赢' : '认输'}</span>` : '';
  const why = o.free ? `${ta(S)}替你打` : o.p != null ? (o.by ? '凭' + E.VN[o.by] : '看天意') : o.round ? (o.round < 0 ? '丢这一场' : o.round >= 2 ? '代价翻倍' : o.round > 1 ? '代价加半' : '代价大') : '';
  const tc = Object.entries(o.touch).map(([k, s]) => `<span class="${s > 0 ? 'u' : 'n'}">${E.VN[k]}${(s > 0 ? '↑' : '↓').repeat(Math.abs(s))}</span>`).join('');
  const off = o.no || (v.held >= 0 && v.held !== o.i), up = (o.prep || []).map((x) => `<span class="${x.up ? 'u' : 'n'}">${esc(x.n)}${x.up ? '↑' : '↓'}</span>`).join('');
  // 会见底的写明白：办成了也见底（末一回就是散门，整条换样子），还是砸了才见底
  const d = o.doom, ruin = !!(d?.both && d.last), vn = d ? E.VN[d.sure || d.fail] : '';
  const dm = d ? `<span class="dm${d.last ? ' last' : ''}">${!d.sure ? `要是砸了，${vn}就见底` : d.bet ? (d.both ? `就算办成，${vn}也见底` : `办成了，${vn}就见底`) : o.round > 0 ? `赢是赢了，${vn}见底` : `批了这句，${vn}就见底`}${d.last ? '，青崖就散' : ''}</span>` : '';
  const nt = o.no || o.note ? `<span class="nt">${esc(o.no || o.note)}</span>` : '';
  return `<button type="button" class="opt${armed === o.i ? ' on' : ''}${off ? ' off' : ''}${ruin ? ' ruin' : ''}" data-opt="${o.i}"${off ? ' disabled' : ''}><span class="lb">${esc(o.label)}</span>${od}${nt}<span class="ft">${why ? `<span>${why}</span>` : ''}${tc}${up}</span>${dm}</button>`;
}
const ylHTML = (y) => `<p class="yl"><b>第${cn(y.y)}年</b>${esc(y.line)}${Object.entries(y.moved || {}).filter(([k, n]) => n && k !== 'x').map(([k, n]) => ` <span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]}${sgn(amt(k, n))}</span>`).join('')}</p>`;
const resText = (v) => [v.res.after, ...(v.res.more || [])].filter(Boolean).join('｜');
function cardHTML(v, fx, P = null) { // P：分了页的，这是第几页 { i, n, cut }。pg.orig：后果看到一半，翻回去看原来那张
  const old = pg.orig, r = old ? null : v.res, seen = new Set(), first = !P || !P.i, last = !P || P.i === P.n - 1, cut = P?.cut;
  const dots = dotsHTML(P, r);
  const mood = r ? (r.ok ? (r.dead?.length || (r.t || 0) < 0 ? 2 : 0) : 2) : /b3|leave|endB|grave/.test(v.c) ? 2 : /endA/.test(v.c) ? 0 : 1;
  const inMirror = v.k === 'st' && ['realm-2', 'trial-2'].includes(v.art) && /^镜子里/.test(v.who); // 画里已经有这个人了，就不再画一回脸；后几页没有画，摆一面小镜子
  const turn = !first ? '<button type="button" class="turnb" data-act="pgup">上一页</button>' : old ? (last ? '' : '<button type="button" class="turnb" data-act="orig">翻回来</button>') : r ? '<button type="button" class="turnb" data-act="orig" aria-label="翻回去看前情">前情 ↺</button>' : '';
  let h = `${v.yl && !r && !old && first ? ylHTML(v.yl) : ''}<article class="card ${fx || ''}${v.big ? ' big' : ''}${r ? ' done' : ''}${first ? '' : ' later'}">${first ? `<div class="ill${inMirror ? ' gl' : ''}">${picHTML(v)}</div>` : ''}
    <header class="who"><i class="tg k-${v.k}${[...v.tag].length > 3 ? ' t4' : ''}">${v.tag}</i>${!inMirror ? face(v.who, v.face, mood) : first ? '' : mirFace()}<div><h2${turn && [...v.who].length > 6 ? ` class="l${Math.min(8, [...v.who].length)}"` : ''}>${esc(v.who)}${v.role ? `<small>${esc(v.role)}</small>` : ''}</h2>${turn ? '' : `<p>${esc(v.brief)}</p>`}</div>${turn}</header>`;
  if (old) return h + `${first && v.past && v.k !== 'low' ? `<p class="past">${esc(v.past)}</p>` : ''}<div class="tx">${set(v.text, seen, false, cut)}</div>${dots}</article>`;
  const fresh = v.fresh?.length ? `<p class="new">${v.fresh.map(esc).join('。')}。</p>` : '';
  if (!r) {
    if (v.past && (v.k === 'low' ? last : first)) h += `<p class="past${v.k === 'low' ? ' low' : ''}">${esc(v.past)}</p>`;
    h += `<div class="tx">${set(v.text, seen, false, cut)}</div>${last ? fresh : ''}${dots}`;
    if (!last) return h + '</article>';
    if (v.heart) h += `<p class="hrt">${esc(v.heart)}${v.lift ? '<small>把握多一成</small>' : ''}</p>`;
    return h + '</article>' + `<nav class="opts">${v.opts.map((o) => optHTML(o, v)).join('')}</nav>`;
  }
  const p = r.p, vd = p == null ? '' : r.swapped ? '<p class="vd">换过来了</p>' : `<p class="vd">${E.odds(p)}把握，<b class="${r.ok ? 'ok' : 'no'}">${r.ok ? '成了' : '砸了'}</b></p>`;
  const x = [], nt = (k, t, up) => x.push(`<p class="nte"><i>${k}</i><span class="${up === 1 ? 'u' : up === 0 ? 'n' : ''}">${t}</span></p>`);
  if (r.round) nt('大事', `这一场，${r.round}`, r.round === '守住了' ? 1 : 0);
  if (r.realm) nt('修为', `${r.realm === 1 ? '筑基' : '金丹'}成了`, 1);
  if (r.t) nt('弟子', `${esc(v.hero)}跟你${r.t > 0 ? '近了' : '远了'}一些`, r.t > 0 ? 1 : 0);
  for (const y of r.prep || []) nt('大事', `${esc(y.n)}${y.up ? '更有把握了' : '更悬了'}`, y.up ? 1 : 0);
  if (r.sense) nt('心事', `能多看${lg(r.sense)}回`, 1);
  if (r.far) nt('镜子', `${esc(inMir())}${r.far < 0 ? '走近' : '退后'}${lg(Math.abs(r.far))}步`, r.far < 0 ? 0 : 1);
  if (r.owned) nt('认了', `道心+${r.owned}`, 1);
  h += `<div class="res">${first ? `<p class="pi">${esc(r.label.replace(/[“”]/g, ''))}</p>${vd}` : ''}<div class="tx">${set(resText(v), seen, true, cut)}</div>`;
  if (!last) return h + `${dots}<i class="seal"></i></div></article>`;
  h += fresh;
  for (const d of r.owned ? [] : r.dead || []) h += `<div class="plate"><b>${esc(d.n)}</b><span>${esc(d.sub || '')}</span><p>${esc(d.line || '')}</p></div>`;
  if (r.mirror) h += `<div class="mline">${set(r.mirror.join('｜'))}</div>`;
  const mv = moved(r.moved);
  return h + `<div class="tally">${mv ? `<p class="mv">${mv}</p>` : ''}${x.join('')}</div><i class="seal"></i></div></article>`;
}

// ── 整页 ──
function heirHTML(v) {
  return `<article class="card in page"><h2>${v.rise ? '天门开着，掌门令给谁' : '掌门令给谁'}</h2><p class="tx">${v.rise ? '你还有一炷香的工夫。' : '接了位的人，明天夜里就会去照那面镜子。'}</p>${v.list.map((x) => `<button type="button" class="heir${armed === (x.key || x.name) ? ' on' : ''}" data-heir="${esc(x.key || x.name)}">${x.key ? imgFace(heroFace(x.key, x.near ? 0 : 1)) : charFace(x.name)}<p><b>${esc(x.name)}</b><span>${esc(x.title || '')}${x.key ? (x.near ? '，跟你亲近' : '，跟你有点生分') : ''}</span></p><p>${x.end ? `如今：${esc(dot(x.end))}` : x.want ? `想要：${esc(dot(x.want))}` : ''}</p>${x.mem?.length ? `<ul>${x.mem.slice(-2).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}</button>`).join('')}</article>`;
}
const dotsHTML = (P, st) => (P && P.n > 1 ? `<p class="dots${st ? ' st' : ''}" aria-hidden="true">${Array.from({ length: P.n }, (_, i) => `<i${i === P.i ? ' class="on"' : ''}></i>`).join('')}</p>` : '');
const takeText = (v) => [v.text, ...v.pass.map((x) => x.text)].join('｜');
const takeHTML = (v, fx, P) => `<article class="card ${fx || ''} page${P?.i ? ' later' : ''}"><div class="by">${face(v.name, '', 0)}<div><h2>${esc(v.name)}接了掌门令</h2></div>${P?.i ? '<button type="button" class="turnb" data-act="pgup">上一页</button>' : ''}</div><div class="tx">${set(takeText(v), new Set(), false, P?.cut)}</div>${dotsHTML(P)}</article>`;
const lineHTML = (v) => `<article class="card in page"><h2>给祖师堂留一句话</h2><div class="tx"><p>历代掌门走的时候，都留一句。</p><p>弟子会记着它，下一任掌门会听见它。</p></div><div class="board"><input id="line" maxlength="16" autocomplete="off" placeholder="十六个字以内" aria-label="留一句话"></div><div class="sug">${v.sug.map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></article>`;
// 长句分两列写：有标点就在标点后头断，没有就对半
const halfAt = (c) => { const m = Math.ceil(c.length / 2); if (c.length <= 8) return 99; const p = c.map((x, i) => (/[，。！？；：、]/.test(x) ? i + 1 : 0)).filter((i) => i && i < c.length && i <= 10 && c.length - i <= 10); return p.sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0] || (/[，。！？；：、]/.test(c[m] || '') ? m + 1 : m); };
const wallRow = (w) => w.map((x, i) => { const s = (x.s || '').replace(/。$/, ''), half = halfAt([...s]), a = [...s].slice(0, half).join(''), b = [...s].slice(half).join(''); return `<div class="plank${b ? ' two' : ''}${i === w.length - 1 && w.length > 8 ? ' new drop' : ''}">${s ? `<span>${esc(a)}</span>${b ? `<span>${esc(b)}</span>` : ''}` : '<span class="no">没留话</span>'}<i>${esc(x.n)}</i></div>`; }).join('');
const wallHTML = (v) => `<article class="card in page"><h2>祖师堂的墙</h2><div class="wall">${wallRow(v.wall)}</div><div class="tx">${set(v.say)}</div></article>`;
function epiHTML(v) {
  const st = v.stats, fate = (h) => { const d = E.heroData(S, h.key), san = S.R.end === 'san', t = h.heir ? ({ san: '最后一个下山，回了三次头', die: '从坡上捡回了掌门令', out: '后来，掌门令到了这人手里' }[S.R.end] || '接了掌门令') : h.st === 'dead' ? '埋在后山' : h.st === 'foe' ? '翻了脸，走了' : h.st === 'gone' ? '下了山，没回来' : h.end || (san ? '散的那天，下了山' : '还在山上'); return `<li>${imgFace(heroFace(h.key, h.st === 'in' ? 0 : 2))}<span><b>${esc(d.name)}</b>${esc(t)}${h.after ? `<em>${esc(h.after)}</em>` : ''}</span></li>`; };
  return `<article class="card in page"><h2>${S.R.n ? '第' + cn(S.R.n) + '任 ' + esc(S.R.name) : ''}，坐了${lg(st.yrs)}年</h2>${v.why ? `<p class="why">${esc(v.why)}</p>` : ''}<div class="sum"><div><b>${st.n}</b>张帖子</div><div><b>${st.fails}</b>件办砸</div><div><b>${st.swaps}</b>回换过来</div><div><b>${st.own}</b>回认了</div></div><ul class="fates">${v.heroes.map(fate).join('')}</ul>${st.dead.length ? `<p class="tx" style="padding-top:8px">这一代没了的：${st.dead.map(esc).join('、')}。</p>` : ''}</article>`;
}
function finHTML(v) {
  const rs = S.reigns, sum = (f) => rs.reduce((a, r) => a + f(r), 0), wall = S.wall.map((w) => ({ ...w })), paid = sum((r) => (r.paid || []).length), left = sum((r) => r.ledger.length); if (v.kind === 'smash') { wall[0] = { n: '祖师', s: '错在这边。' }; }
  return `<article class="card in page"><h2>${esc(v.title)}</h2><div class="sum"><div><b>${rs.length}</b>任掌门</div><div><b>${sum((r) => r.yrs)}</b>年</div><div><b>${sum((r) => r.swaps)}</b>回换过来</div><div><b>${sum((r) => r.own)}</b>回认了</div></div>${paid ? `<p class="tx" style="padding:0 0 10px">换掉的事，有${lg(paid)}件叫后来的掌门认走了${left ? `，还剩${lg(left)}件` : '，一件不剩'}。</p>` : ''}<div class="wall">${wallRow(wall)}</div><ul class="fates">${rs.map((r) => `<li>${r.heirKey && heroFace(r.heirKey, 2) ? imgFace(heroFace(r.heirKey, 2)) : r.g === 1 ? mirFace() : charFace(r.name)}<span><b>${esc(r.name)}</b>${r.line ? '“' + esc(r.line) + '”' : '没留话'}</span></li>`).join('')}</ul></article>`;
}

// ── 黑底一页：换代、收场。一页的字一次全出；放不下就在两段中间分页；o.cut 是第几段前头一定要翻页（要紧的那句，单独留一页） ──
let bk = null;
function black(o) { bk = { o, i: 0, at: null }; drawBlack(); show('black'); if (!bk.ok) { bk.at = null; drawBlack(); } }
function drawBlack() {
  const el = $('black'), { o } = bk, text = o.lines.join('｜'), us = unitsOf(text), N = us.length; el.style.setProperty('--pic', `url("${pic(o.art || 'bg-1')}")`);
  const put = (i, n, cut) => { el.innerHTML = `<div class="bk"><div class="bl">${!i && o.title ? `<h2>${esc(o.title)}</h2>` : ''}${!i && o.why ? `<p class="why">${esc(o.why)}</p>` : ''}<div class="tx">${set(text, new Set(), true, cut)}</div></div></div><div class="tap"><button type="button" class="go">${i < n - 1 ? `往下看<small>${i + 1}/${n}</small>` : esc(o.go || '接着')}</button></div>`; };
  if (!bk.at) {
    put(0, 1, [0, N]); const b = el.querySelector('.bl'), cs = getComputedStyle(b), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom), box = el.querySelector('.bk').clientHeight, room = Math.min(box * .94 - pt, box * .88 - pt + pb) + 1; // 底下 6% 是化开的，字不能压进去
    const T = [...b.querySelectorAll('.ln, .say, .tail')].map((e) => { const q = e.getBoundingClientRect(); return [q.top, q.bottom]; }), head = T[0][0] - b.getBoundingClientRect().top - pt + b.scrollTop, h = (a, z) => T[z - 1][1] - T[a][0] + (a ? 0 : head);
    const bad = (i) => (us[i].p === us[i - 1].p ? 24 : 0) + (/[：，、—]$/.test(us[i - 1].t) ? 400 : 0), must = o.cut ? us.findIndex((u) => u.p === o.cut) : -1;
    const split = (a, z) => { let was = [a]; for (let n = 1; n < 6; n++) { let best = null; const go = (at) => { if (at.length === n) { const m = Math.max(...at.map((x, i) => h(x, at[i + 1] ?? z))), c = m + at.slice(1).reduce((x, i) => x + bad(i), 0) + (m > room ? 999 : 0); if (!best || c < best.c) best = { m, c, at }; return; } for (let c = at.at(-1) + 1; c < z; c++) go([...at, c]); }; go([a]); if (!best) return was; was = best.at; if (best.m <= room) break; } return was; };
    bk.at = [...(must > 0 ? [...split(0, must), ...split(must, N)] : split(0, N)), N]; bk.ok = box > 0; if (bk.u != null) bk.i = Math.max(0, bk.at.findLastIndex((c, i) => c <= bk.u && i < bk.at.length - 1));
  }
  const n = bk.at.length - 1; put(bk.i, n, [bk.at[bk.i], bk.at[bk.i + 1]]); bk.u = bk.at[bk.i]; el.querySelector('.bl').scrollTop = 0;
  el.querySelector('.go').onclick = () => { audio.sfx('page'); if (bk.i < n - 1) { bk.i++; drawBlack(); } else o.done(); };
}
const show = (id) => { for (const s of ['title', 'play', 'black']) $(s).hidden = s !== id; };

// 这一代会用到的图，一张一张提前取，翻到的时候不用等
let warmKey = '';
function warm() {
  const R = S.R, k = S.seed + '.' + R.g; if (warmKey === k) return; warmKey = k;
  const list = new Set(['realm-2', 'trial-2', 'hall-4', 'bg-2', 'paper-3']);
  for (const p of C.trios[R.trio]?.people || []) { for (const c of Object.values(p.cards)) list.add(c.art); for (const m of [0, 1, 2]) list.add(heroFace(p.key, m)); }
  if (R.ev) for (const c of Object.values(C.events[R.ev.id].cards)) { list.add(c.art); if (c.face) list.add(c.face); }
  for (const r of S.reigns.slice(-3)) if (r.heirKey) list.add(heroFace(r.heirKey, 3)); // 镜子里站着的几位
  for (const x of ['qian-0', 'qian-1', 'qian-2', 'people/b3', 'cast/liushen', 'trance', 'legacy-6']) list.add(x);
  const a = [...list].filter(Boolean); let i = 0; const step = () => { if (warmKey !== k || i >= a.length) return; const im = new Image(); im.onload = im.onerror = () => setTimeout(step, 60); im.src = pic(a[i++]); }; setTimeout(step, 1200);
}

// ── 画 ──
function music(v) {
  if (v.t === 'fin') return audio.music(v.kind === 'fall' ? 'end' : 'win');
  if (v.t === 'end') return audio.music('end');
  if (v.t !== 'card') return audio.music(S.R.end ? 'end' : 'retreat');
  if (/^jie|^r[123]$/.test(v.c) || /^jie/.test(v.id) || v.k === 'low') return audio.music('trial');
  if (v.k === 'st' && v.tag === '镜中') return audio.music('retreat');
  audio.music(['spring', 'summer', 'autumn', 'winter'][Math.floor(v.year / 2) % 4]);
}
// 帖子底下那一条
function footHTML(v) {
  if (v.step === 'pick') return v.held >= 0 ? `<div class="hold"><p class="held">${esc(inMir())}替你批过了，用的是你的字。</p><div class="two"><button type="button" class="b-swap" data-opt="${v.held}" data-now="1">就按这句办<small>${esc(v.opts[v.held].label)}</small></button><button type="button" class="b-own" data-act="tear">撕了重批<small>修为 −${E.K.tear}</small></button></div></div>` : `<div class="bar"><button type="button" class="tool" data-act="sense"${v.canSense ? '' : ' disabled'} aria-label="看这人心里瞒着什么，还剩${lg(v.hud.sense)}回"><img src="${pic('act-7')}" alt="">看心事 <b>${v.hud.sense}</b></button><button type="button" class="hint" data-act="more"></button><button type="button" class="tool stampb" data-act="stamp"${armed < 0 ? ' disabled' : ''}>落印</button></div>`;
  if (v.step === 'fail') return `<div class="offer"><span class="mir">${mirror(v.hud.far)}</span><p>${esc(v.strip.line)}</p></div><div class="two"><button type="button" class="b-swap" data-act="swap">换过来<small>${v.strip.vain ? `换了，${E.VN[v.strip.vain.k]}还是见底` : v.strip.left <= 0 ? `${ta(S)}出来，你进去` : `${ta(S)}走近${lg(v.strip.cost)}步，还剩${lg(v.strip.left)}步`}</small></button><button type="button" class="b-own" data-act="own">认了<small${v.floor?.last || v.strip.die || v.strip.fall ? ' class="n"' : ''}>${v.strip.die ? '命就交代在这儿了' : v.strip.fall ? '青崖今夜就散' : v.floor ? `${E.VN[v.floor.k]}见底，${v.floor.last ? '青崖就散' : '得割肉来救'}` : '道心 +' + v.strip.own}</small></button></div>`;
  return `${v.floor ? `<p class="floor${v.floor.last ? ' last' : ''}">${E.VN[v.floor.k]}见了底。${v.floor.last ? '这一代已经救过一回，青崖散了' : '得割别处的肉来救'}</p>` : ''}<button type="button" class="go" data-act="next">接着</button>`;
}
// ── 分页：一屏放不下的，从两句中间断开，点“往下看”接着读（旧版的读法）。批语、动了多少，都在最后一页 ──
let pg = { card: '', key: '', orig: false }, job = null; // now 是眼下这一面，was 是翻回去看的前情，各记各的页
const NEXT = (i, n) => `<button type="button" class="go" data-act="pgdn">往下看<small>${i + 1}/${n}</small></button>`;
const side = () => (pg.orig ? pg.was : pg.now);
function put(P, fx) { $('view').innerHTML = job.html(P, fx); $('foot').innerHTML = P && P.i < P.n - 1 ? NEXT(P.i, P.n) : job.foot(); place(); }
// j：{ card 哪一张, key 变了就得重量, text 要分的字, html(P, fx), foot(), one 收到哪几档疏密还能一页摆完就一页, fits 分页时先试哪几档, only 只留哪几句 }
function paged(j, fx = '') {
  job = j; if (pg.card !== j.card) pg = { card: j.card, key: '', orig: false, now: { i: 0 }, was: { i: 0 } };
  const key = [j.key, innerWidth, innerHeight].join(); const turned = pg.jk === j.key; if (pg.key !== key) { pg.key = key; pg.jk = j.key; for (const q of [pg.now, pg.was]) { q.old = q.at; q.at = null; } }
  const q = side();
  if (!q.at) { // 头一回画，或者露了心事、转了屏：量一量，再定从哪儿断。原来翻到了最后一页的，还停在最后一页；本来只有一页、转了屏变成两页的，从头看
    q.at = j.only || cutAt(); const n = q.at.length - 1, o = q.old;
    if (o) q.i = (o.length > 2 ? q.i >= o.length - 2 : q.end || !turned) ? n - 1 : Math.max(0, q.at.findLastIndex((c, i) => i < n && c <= o[q.i]));
  }
  const n = q.at.length - 1; q.i = Math.max(0, Math.min(q.i, n - 1)); if (n > 1) q.end = q.i === n - 1; put(n > 1 || j.only ? { i: q.i, n, cut: [q.at[q.i], q.at[q.i + 1]] } : null, fx);
  const tip = $('hud').querySelector('.tip.p'); if (tip) tip.hidden = q.i < n - 1; // “看心事”的钮在最后一页，翻到那一页才提
}
function drawCard(v, fx) {
  const text = pg.orig || !v.res ? v.text : resText(v), n = unitsOf(text).length;
  paged({ card: [S.seed, S.abs, S.R.g, S.R.log.length, v.id, v.step].join(), key: [v.held, !!v.heart].join(), text, one: v.res && !pg.orig ? [1, 2, 3, 4] : [1, 2], fits: [1, 2, 3, 4],
    only: v.res?.owned && !pg.orig ? [Math.max(0, n - 1), n] : null, // 认了：刚读过的不再摆一遍，只留末一句
    html: (P, f) => cardHTML(v, f, P), foot: () => (pg.orig ? '<button type="button" class="go" data-act="orig">翻回来</button>' : footHTML(v)) }, fx);
}
const drawTake = (v, fx) => paged({ card: 'take' + S.R.g, key: '', text: takeText(v), one: [1, 2, 3], fits: [1, 3], html: (P, f) => takeHTML(v, f, P), foot: () => '<button type="button" class="go" data-act="go">接着</button>' }, fx);
// 从哪几句中间断：页数越少越好；几页厚薄差不多；能断在一段话的头上就断在那儿；翻过来不能只剩一句。先照平常的疏密量，要断成三页以上，再收了画量一遍
function cutAt() {
  const w = $('view'), us = unitsOf(job.text), N = us.length; let got = null; w.scrollTop = 0; $('mr').hidden = true;
  const look = (P) => { // 照这一页的样子摆上全部的字，量出抬头多高、字底下还压着多高、这一屏有多高
    put(P); const top = w.getBoundingClientRect().top, y = (e, k) => e.getBoundingClientRect()[k] - top, L = [...w.querySelectorAll('.card > .tx, .card > .res > .tx')].flatMap((t) => [...t.querySelectorAll('.ln, .say, .tail')]).map((e) => [y(e, 'top'), y(e, 'bottom')]);
    return { L, head: L[0][0], rest: y(w.lastElementChild, 'bottom') + parseFloat(getComputedStyle(w).paddingBottom) - L.at(-1)[1], H: w.clientHeight };
  };
  const whole = (fit) => { w.dataset.fit = fit; const a = look(null); return a.head + a.L.at(-1)[1] - a.L[0][0] + a.rest <= a.H + 1; };
  if (N < 2 || job.one.some(whole)) return [0, N];
  for (const fit of job.fits) {
    w.dataset.fit = fit;
    const [A, B, C] = [0, 1, 2].map((i) => look({ i, n: 3, cut: [0, N] })), T = C.L; let bareEnd = 0; // 末一页一句正文也不留的，有多高
    const size = (a, b, end) => { if (end && a === b) return bareEnd; const q = end ? C : a ? B : A; return (q.head + (b > a ? T[b - 1][1] - T[a][0] : 0) + q.rest) / q.H; };
    const edge = (c) => (us[c]?.p !== us[c - 1].p ? -.03 : 0) + (us[c - 1].say ? -.01 : 0) + (us[c]?.say && !us[c - 1].say ? .02 : 0) + (/[：，、—]$/.test(us[c - 1].t) ? .5 : 0) + (N > 3 && (N - c === 1 || c === 1) ? .1 : 0); // 话说到“：”，别从这儿断；头一页、末一页都不要只有一句
    const bare = (a, b) => (b > a && us.slice(a, b).reduce((x, u) => x + u.t.length, 0) < 9 ? .4 : 0); // 一整页只剩“汤还你。”这么几个字的，也不要
    const best = (n, empty) => { let b = null; const go = (at) => { if (at.length === n) { const all = [...at, N], z = all.slice(1).map((c, i) => size(all[i], c, i === n - 1)), m = z.reduce((x, c) => x + c, 0) / n, c = z.reduce((x, c) => x + (c - m) ** 2 + Math.max(0, c - 1) * 9, 0) + at.slice(1).reduce((x, c) => x + edge(c), 0) + all.slice(1).reduce((x, c, i) => x + bare(all[i], c), 0); if (!b || c < b.c) b = { c, at: all, over: Math.max(...z), bad: z.reduce((x, c) => x + Math.max(0, c - 1), 0) }; return; } for (let c = at.at(-1) + 1; c <= N - n + at.length + (empty ? 1 : 0); c++) go([...at, c]); }; go([0]); return b; };
    let b = null; for (let n = 2; n <= Math.min(4, N) && !(b?.over <= 1); n++) { const x = best(n); if (!b || x.bad < b.bad - .02 || (x.over <= 1 && b.over > 1)) b = x; }
    if (b.over > 1.002 && fit > 2) { // 实在放不下：最后一页不留字，只摆批语（或者牌位、镜子里的话）。批语自己就放不下的，前头那几页的字也得分匀
      put({ i: 2, n: 3, cut: [N, N] }); bareEnd = (w.lastElementChild.getBoundingClientRect().bottom - w.getBoundingClientRect().top + parseFloat(getComputedStyle(w).paddingBottom)) / w.clientHeight;
      for (let n = 2; n <= Math.min(4, N + 1); n++) { const x = best(n, true); if (x.bad < b.bad - .02 || x.over <= 1) b = x; if (b.over <= 1) break; }
    }
    b.thin = (T[b.at[1] - 1][1] - T[0][0] < 58 && us[b.at[1]]) || b.at.slice(1, -1).some((c) => /[：，、—]$/.test(us[c - 1].t)); // 头一页带着画，字才一两行；或者断在了“：”后头：再收一收画，看能不能断得好些
    if (!got || (got.over > 1 && b.bad < got.bad - .001) || (b.over <= 1 && (b.at.length < got.at.length || (got.thin && !b.thin && b.at.length === got.at.length)))) got = b;
    if (got.over <= 1 && got.at.length < 4 && !got.thin) break;
  }
  if (Math.min(got.at[1], N - got.at.at(-2)) < 2 && whole(3)) return [0, N]; // 怎么断都有一页只剩一句的，宁可不要画，一页摆完
  return Array.isArray(got) ? got : got.at;
}
function render(fx = 'in') {
  const v = E.view(S); music(v); warm();
  if (v.t === 'intro') return black({ ...v, title: S.R.g > 1 ? `第${cn(S.R.n)}任 ${S.R.name}` : '', done: () => { E.go(S); save(); render(); } });
  if (v.t === 'end') return black({ ...v, done: () => { E.go(S); save(); render(); } });
  if (v.t === 'fin' && !finWall) return black({ ...v, go: '看看这四代', done: () => { finWall = true; meta(); render(); } });
  if (v.t === 'epi' && epiTurn && v.turn?.length) return black({ art: 'realm-2', lines: v.turn, done: () => { epiTurn = false; E.go(S); save(); render(); } });
  show('play'); $('play').classList.toggle('jz', v.t !== 'card' || v.k === 'st'); // 镜子的事，换成铜镜那种青底
  $('hud').innerHTML = hudHTML(v.t === 'card' ? v.hud : { ...v.hud, ev: null }, v.k !== 'ev' && !v.opts?.some((o) => o.prep?.length)); $('hud').hidden = v.t === 'fin';
  const foot = (h) => { $('foot').innerHTML = h; };
  if (v.t === 'card') drawCard(v, v.step === 'pick' ? fx : fx === 'in' ? '' : fx);
  else if (v.t === 'take') drawTake(v, fx);
  else if (v.t === 'name') {
    $('view').innerHTML = `<article class="card in page"><div class="ill gl"><img class="pic" src="${pic('hall-4')}" alt=""></div><h2>掌门谱上，写你的名字</h2><div class="tx"><p>钱伯把掌门谱摊开，蘸好了笔。</p><p>第九任那一行，空着。</p></div><div class="board"><input id="name" maxlength="4" autocomplete="off" placeholder="四个字以内" aria-label="你的名字"></div><p class="nmw" id="nmw" role="alert" hidden></p><div class="sug">${v.sug.map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></article>`;
    foot('<button type="button" class="go" data-act="name">写上去</button>');
  } else if (v.t === 'heir') { if (v.list.length === 1) armed = v.list[0].key || v.list[0].name; $('view').innerHTML = heirHTML(v); foot(`<button type="button" class="go" data-act="heir"${armed === -1 ? ' disabled' : ''}>交给这个人</button>`); }
  else if (v.t === 'line') { $('view').innerHTML = lineHTML(v); foot('<button type="button" class="go" data-act="line">挂上去</button><button type="button" class="link" data-act="noline">一个字不写</button>'); }
  else if (v.t === 'wall') { $('view').innerHTML = wallHTML(v); foot('<button type="button" class="go" data-act="go">接着</button>'); audio.sfx('seal'); }
  else if (v.t === 'epi') { $('view').innerHTML = epiHTML(v); foot('<button type="button" class="go" data-act="turn">接着</button>'); }
  else if (v.t === 'fin') { $('view').innerHTML = finHTML(v); foot('<button type="button" class="go" data-act="anew">再来四代</button>'); }
  $('view').scrollTop = 0; $('view').focus({ preventScroll: true }); more();
  if (v.t === 'wall') setTimeout(() => { if (document.querySelector('.plank.new')) glide(); }, 700); // 板子多了，滚到刚挂上去的那一块
}
const glide = (n = 1e5) => $('view').scrollBy({ top: n, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
// 一屏放得下就放下：先收画，再收空当；字号不动。怎么收也放不下，才往下滑着看。量的时候别让纸动（still）
const fit = () => { const w = $('view'), over = () => w.scrollHeight - w.clientHeight; let i = 0; w.classList.add('still'); while (i < 5) { w.dataset.fit = i++; if (over() < 2) break; } w.classList.remove('still'); };
// 手机横过来：批语挪到左边那一栏，右边整屏留给字；竖回去再挪回来
const flat = matchMedia('(max-height: 480px) and (orientation: landscape)');
$('view').addEventListener('animationend', (e) => { const c = { in: 'in', hit: 'stamp', shake: 'bad', flip: 'flip', swing: 'drop' }[e.animationName]; if (c) e.target.closest('.' + c)?.classList.remove(c); }); // 动过一回就把那个类摘了，回头再量的时候不会重来一遍
const place = () => { const o = document.querySelector('.opts'); if (!o) return; const to = flat.matches ? $('foot') : $('view'); if (o.parentNode !== to) { if (to === $('foot')) to.prepend(o); else to.append(o); } };
const below = (w) => w.scrollHeight - w.clientHeight - w.scrollTop;
// 底下还有没露出来的，说一声：挑批语的时候写在那一条的当中，别的时候自己占一条
const atEnd = () => {
  const cut = below($('view')) >= 18, h = $('foot').querySelector('.hint'), side = flat.matches && below($('foot')) > 12; $('mr').classList.toggle('end', !cut); $('foot').classList.toggle('cut', side); $('play').classList.toggle('cut', cut);
  if (h) { const on = armed !== -1; h.textContent = on ? '再点一下落印' : cut || side ? '往下还有' : '选一句批语'; h.className = 'hint' + (on ? ' on' : cut || side ? ' dn' : ''); }
};
// 横过来：镜子里那人批的那一句，别压在底下两颗钮后头
const heldIn = () => { const f = $('foot'), h = f.querySelector('.hold'), o = h && f.querySelector('.opt:not(.off)'); if (o) f.scrollTop = Math.max(0, o.getBoundingClientRect().bottom + 6 - h.getBoundingClientRect().top); };
const more = () => { const w = $('view'), t = w.scrollTop; $('mr').hidden = true; place(); fit(); $('mr').hidden = !!$('foot').querySelector('.bar') || w.scrollHeight - w.clientHeight < 18; w.scrollTop = t; $('foot').scrollTop = 0; heldIn(); atEnd(); };
for (const k of ['view', 'foot']) $(k).addEventListener('scroll', atEnd, { passive: true });
const redraw = (v = E.view(S)) => (v.t === 'card' ? drawCard(v) : v.t === 'take' ? drawTake(v) : 0);
const again = () => { if (S && !$('black').hidden && bk) { bk.at = null; drawBlack(); } if (!S || $('play').hidden) return; const k = pg.key; pg.key = ''; redraw(); if (pg.key !== k) $('view').scrollTop = 0; more(); }; // 转了屏、字体到了，重新量一遍从哪儿断
addEventListener('resize', again); document.fonts?.ready.then(again);
const tail = () => { const w = document.querySelector('#sheet .box'); if (w) w.classList.toggle('long', below(w) > 12); };
$('sheet').addEventListener('scroll', tail, { passive: true, capture: true });

// ── 抽屉 ──
const VT = { l: ['灵石', '买米、治伤、修屋子的钱。到了零，山上断炊。'], p: ['弟子', '山上有多少人。到了零，早课没人应。'], m: ['名声', '山下怎么说青崖。到了零，有人来拆山门。'], d: ['道心', '你夜里睡不睡得着。到了零，一张帖子也批不下去。'], x: ['修为', '过了四十冲筑基，过了七十冲金丹。最后一夜，七十以上可以渡劫。'] };
function sheet(k) {
  const R = S?.R, el = $('sheet'); let t = '', b = '';
  if (k.startsWith('v-')) { const q = k[2], [n, d] = VT[q]; t = `${n} ${Math.round(amt(q, R.val[q]))}`; b = `<p>${d}</p><p>批语旁边写着“凭${n}”的，${n}越高，把握越大。</p>${q === 'x' ? '' : `<p>四样里哪样见了底，都得割别处的肉来救。一代只救得了一回，${R.lows ? '这一代已经救过了。再见底，青崖就散。' : '再见底，青崖就散。'}</p>`}`; }
  if (k === 'mir') {
    const who = inMir(); t = '镜子';
    b = `<p>${esc(who)}在里头。办砸了的事，能替你换成办成的，那边替你砸。</p><p>换一回，${ta(S)}走近一步。换的是人命，走近两步。走到镜子跟前，${ta(S)}出来，你进去。</p><h3>这一代换掉的</h3>${R.ledger.length ? `<ul>${R.ledger.map((e) => `<li>${esc(e.brief)} <small>第${cn(e.yr)}年</small><br><em>那边：${esc(e.fmem)}。</em></li>`).join('')}</ul>` : '<p class="dead">一件也没有。</p>'}<p style="margin-top:10px">办砸了没换，认了的：${R.own ? lg(R.own) + '件' : '还没有'}。</p>`;
  }
  if (k === 'ev') { const e = E.hud(S).ev, D = C.events[R.ev.id]; t = e.due; b = `<p>${e.left > 0 ? `还有${lg(e.left)}年。` : ''}一共三场，赢两场算赢，赢一场算险胜。备战的帖子里，批语底下标着“${esc(e.p[0].name)}↑”这样的，批了更有把握。</p><p>到了那天，标着“稳赢”的一定赢，可越用越贵：第二回加半，第三回翻倍。</p><ul>${e.p.map((x) => `<li>${esc(x.name)}：${x.free ? '头一场卖给了镜子里的人，必赢' : E.odds(x.p) + '把握'}<br><small>凭${E.VN[x.by]}，如今${Math.round(amt(x.by, R.val[x.by]))}</small></li>`).join('')}</ul>`; void D; }
  if (k === 'ppl') {
    t = '名册'; const word = (h) => (h.t >= 2 ? '跟你一条心' : h.t >= 1 ? '亲近' : h.t <= -2 ? '心凉了' : h.t < 0 ? '有疙瘩' : '不远不近');
    b = `<ul>${R.order.map((key) => { const h = R.heroes[key], d = E.heroData(S, key), met = h.at > 0; return met ? `<li class="row">${imgFace(heroFace(key, h.st === 'in' ? (h.t >= 1 ? 0 : 1) : 2))}<span>${esc(d.name)} <small>${esc(d.title)}，${h.st === 'in' ? word(h) : h.st === 'dead' ? '没了' : '走了'}</small><br><small>想要：${esc(d.want)}</small>${R.yr >= 4 && d.there ? `<br><small class="th">镜子里：“${esc(dot(d.there))}”</small>` : ''}</span></li>` : ''; }).join('')}</ul><h3>底下的人</h3><p>${R.minors.filter((m) => m.alive && m.seen).map((m) => esc(m.n)).join('、') || '还没认全。'}</p>${R.dead.length ? `<h3>没了的</h3><ul>${R.dead.map((d) => `<li class="dead">${esc(d.n)} <small>第${cn(d.yr)}年，${esc(d.how)}</small></li>`).join('')}</ul>` : ''}`;
  }
  if (k === 'menu') { t = '声音和封面'; const m = audio.mode; b = `<div class="two"><button type="button" class="b-own" data-act="sound">声音<small>${{ all: '音乐和音效', sfx: '只有音效', off: '关了' }[m] || '开着'}</small></button><button type="button" class="b-swap" data-act="home">回到封面<small>下回接着玩</small></button></div>`; }
  el.innerHTML = `<div class="box" role="dialog" aria-label="${esc(t)}"><header><h2>${esc(t)}</h2><button type="button" class="x" data-act="shut" aria-label="关上">✕</button></header>${b}</div>`; el.hidden = false; el.querySelector('.x').focus({ preventScroll: true }); tail();
}
const shut = () => { $('sheet').hidden = true; $('sheet').innerHTML = ''; };

// ── 动作 ──
function meta() { const m = ls.get(META) || {}; ls.set(META, { saga: (m.saga || 1) + 1, evUsed: S.evUsed.slice(-5), debtUsed: S.debtUsed, fins: [...new Set([...(m.fins || []), S.page.kind])] }); }
function fresh() { const m = ls.get(META) || {}; S = E.create((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, { saga: m.saga || 1, evUsed: m.evUsed, debtUsed: m.debtUsed }); prevVals = null; armed = -1; epiTurn = finWall = false; save(); render(); }
function commit(i) {
  armed = -1; E.pick(S, i); save(); const r = S.res, jie = S.cur.card && /雷/.test(S.cur.card.who);
  audio.sfx('seal'); setTimeout(() => audio.sfx(r.dead?.length ? 'death' : !r.ok ? 'fail' : jie ? 'thunder' : r.realm ? 'rise' : r.p != null ? 'good' : 'plain'), 180);
  render(r.ok ? 'stamp' : 'bad stamp');
}
const turnTo = (i) => { side().i = i; audio.sfx('page'); armed = -1; redraw(); $('view').scrollTop = 0; more(); $('view').focus({ preventScroll: true }); };
const ACT = {
  more() { if (flat.matches && below($('foot')) > 12) $('foot').scrollTop = 1e5; glide($('view').clientHeight * .8); },
  stamp() { if (armed !== -1) commit(armed); },
  sense() { if (E.sense(S)) { ls.set('zm2.pry', 1); audio.sfx('sense'); save(); const y = $('view').scrollTop; render(''); $('view').scrollTop = y; } },
  tear() { E.tear(S); audio.sfx('page'); save(); render(''); },
  swap() { E.swap(S); audio.sfx('sense'); save(); render('flip'); },
  own() { E.own(S); audio.sfx('seal'); save(); render(''); },
  pgdn() { turnTo(side().i + 1); }, pgup() { turnTo(side().i - 1); }, orig() { pg.orig = !pg.orig; turnTo(pg.orig ? 0 : pg.now.i); },
  next() { const y = S.R.yr; E.next(S); audio.sfx(S.R.yr !== y ? 'year' : 'page'); armed = -1; save(); render(); },
  go() { E.go(S); audio.sfx('page'); save(); render(); },
  name() { const t = E.taken($('name').value); if (t) { $('nmw').textContent = `书里已经有个${t}了，换一个。`; $('nmw').hidden = false; return; } E.setName(S, $('name').value); audio.sfx('seal'); save(); render(); },
  heir() { if (armed === -1) return; const k = armed; armed = -1; E.choose(S, k); audio.sfx('seal'); save(); render(); },
  line() { const s = $('line').value.trim(); if (!s) { $('line').focus(); return; } E.setLine(S, s); save(); render(); },
  noline() { E.setLine(S, ''); save(); render(); },
  turn() { if (!E.view(S).turn?.length) return ACT.go(); epiTurn = true; audio.sfx('page'); render(); }, // 末一代没有下一任来照镜子，直接收场
  anew() { audio.sfx('seal'); fresh(); },
  shut, sound() { audio.cycle(); sheet('menu'); }, home() { shut(); titleShow(); },
};
document.addEventListener('click', (e) => {
  audio.unlock?.(); const b = e.target.closest('button'); if (e.target.id === 'sheet') return shut(); if (!b || b.disabled) return;
  if (b.dataset.sheet) { ls.set('zm2.tip', 1); audio.sfx('open'); return sheet(b.dataset.sheet); }
  if (b.dataset.act) return ACT[b.dataset.act]?.();
  if (b.dataset.opt != null) { const i = +b.dataset.opt; if (b.dataset.now || armed === i) return commit(i); armed = i; audio.sfx('arm'); for (const x of document.querySelectorAll('.opt')) x.classList.toggle('on', +x.dataset.opt === i); const st = document.querySelector('.stampb'); if (st) st.disabled = false; b.scrollIntoView({ block: 'nearest' }); atEnd(); return; } // 点开的那一条多出一行字，别叫底下那条遮住
  if (b.dataset.heir) { armed = b.dataset.heir; audio.sfx('arm'); const y = $('view').scrollTop; render(''); $('view').scrollTop = y; return; }
  if (b.dataset.sug) { const el = $('line') || $('name'); el.value = b.dataset.sug; if ($('nmw')) $('nmw').hidden = true; audio.sfx('tap'); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return shut(); if (/INPUT/.test(document.activeElement?.tagName)) { if (e.key === 'Enter') document.querySelector('#foot .go')?.click(); return; }
  if (!$('black').hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return $('black').querySelector('.go')?.click(); }
  if ($('play').hidden || !$('sheet').hidden) return;
  if (/^[1-4]$/.test(e.key)) return document.querySelector(`.opt[data-opt="${e.key - 1}"]:not(:disabled)`)?.click();
  if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') (document.querySelector('.opt.on') || document.querySelector('#foot .go'))?.click();
});
const saved = () => { const s = ls.get(SAVE); return s?.v === 1 && s.R ? E.renew(s) : null; }; // 上一回没玩完的
function titleShow() {
  show('title'); const old = saved(), ok = !!old; audio.music('title');
  $('start').disabled = false; $('start').textContent = ok ? '接着玩' : '开始'; $('again').hidden = !ok; $('again').textContent = '从头来过'; $('again').dataset.sure = '';
  $('start').onclick = () => { audio.unlock?.(); audio.sfx('seal'); if (ok) { S = old; prevVals = null; armed = -1; epiTurn = finWall = false; render(); } else fresh(); };
  $('again').onclick = (e) => { if (e.target.dataset.sure) return fresh(); e.target.dataset.sure = '1'; e.target.textContent = '再点一下，这一局就没了'; };
}
// 试玩页换新版的时候，浏览器会自己刷新：正在玩的接着玩，写到一半的字也还在
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ on: !$('play').hidden || !$('black').hidden, name: $('name')?.value || '', line: $('line')?.value || '' }));
const boot = (d) => { titleShow(); const old = saved(); if (d?.on && old) { S = old; render(); for (const k of ['name', 'line']) if (d[k] && $(k)) $(k).value = d[k]; } };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (/[?&]debug/.test(location.search)) window.__zm = { E, get S() { return S; }, set S(v) { S = v; armed = -1; save(); render(); }, render };
