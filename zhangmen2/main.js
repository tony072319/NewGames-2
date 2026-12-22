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

let S = null, armed = -1, prevVals = null, blackAt = 0, blackKey = '', epiTurn = false, finWall = false;
const save = () => ls.set(SAVE, S);

// ── 一句一行 ──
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
    if (colon) { let k = pre.length - 1; while (k >= 0 && !BOUND.test(pre[k])) k--; if (pre.length - 1 - k <= 24) { lead = pre.slice(k + 1); nar = pre.slice(0, k + 1); } }
    flush(); let end = e + 1;
    if (/[，、：:]$/.test(body)) { let j = end, inq = false; while (j < p.length) { const ch = p[j]; if (ch === '“') inq = true; else if (ch === '”') { inq = false; if (END.test(p[j - 1])) { j++; break; } } else if (!inq && END.test(ch)) { j++; break; } j++; } end = Math.min(j, p.length); }
    while (end < p.length && END.test(p[end])) end++;
    const tail = p.slice(end).match(/^[^。！？!?…“，,｜\n]{1,10}(说|道|问|喊|骂|答|念|笑|叫|嚷)[^。！？!?…“，,｜\n]{0,4}[。！？!?]/); if (tail) end += tail[0].length; // “你批吧。”沈砚说。 跟在一行
    out.push({ say: 1, lead: lead.trimStart(), t: p.slice(q, end) }); i = end;
  }
  flush(); return out;
}
const sentences = (t) => t.match(/[^。！？!?…]+(?:[。！？!?]+|…+)[”’）]*|[^。！？!?…]+$/g) || [t];
function names() { const R = S?.R; if (!R) return []; const P = E.prevOf(S); return [...R.order.map((k) => E.heroData(S, k)?.name), S.cur?.a, S.cur?.b, ...S.reigns.map((r) => r.name), P && E.heroData(S, P.heirKey)?.name, '钱伯', '钱禄', '葛老', '青禾', '刘婶', '老掌门'].filter((x) => x && x.length > 1).sort((a, b) => b.length - a.length); }
function mark(s, seen) { const N = names(); if (!N.length) return esc(s); let out = '', i = 0; for (const m of s.matchAll(new RegExp([...new Set(N)].join('|'), 'g'))) { out += esc(s.slice(i, m.index)); out += seen.has(m[0]) ? esc(m[0]) : (seen.add(m[0]), `<b>${esc(m[0])}</b>`); i = m.index + m[0].length; } return out + esc(s.slice(i)); }
function set(text, seen = new Set()) {
  let h = '';
  for (const para of String(text || '').split(/[｜\n]+/)) for (const l of lines(para)) {
    if (l.say) { h += `<p class="say">${mark(l.lead, seen)}${mark(l.t, seen).replace(/“[^”]*”/g, (q) => `<q>${q}</q>`)}</p>`; continue; }
    const ss = []; for (const s of sentences(l.t)) { const p = ss[ss.length - 1]; if (p && p.length + s.length <= 17) ss[ss.length - 1] = p + s; else ss.push(s); }
    h += ss.map((s) => `<p>${mark(s, seen)}</p>`).join('');
  }
  return h;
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
const mirFace = () => `<span class="face" style="background:none;border:0;border-radius:0">${mirror(2, false)}</span>`;
function face(who, given, mood = 1) {
  const n = String(who || '').split(/[ ·]/)[0];
  if (given === 'prev') { const P = E.prevOf(S), k = P?.heirKey; return k ? imgFace(heroFace(k, mood === 0 ? 0 : 3)) : mirFace(); }
  if (/^ask:/.test(given)) { const id = given.slice(4), key = id.split('.')[0], d = C.debts.find((x) => x.id === key); return HF[key] ? imgFace(heroFace(key, 2)) : d ? face(E.fill(d.a.who, E.ctx(S)), d.a.face) : mirFace(); }
  if (given) return imgFace(given);
  if (/^黑地里/.test(n)) return mirFace(); // 那是你自己
  const k = keyOf(n); if (k) return imgFace(heroFace(k, mood));
  for (const [w, f] of Object.entries(WF)) if (n.includes(w)) return imgFace(f.replace('*', '-' + mood));
  return charFace(n || '？');
}

// 照镜子的帖子：把镜子里那个人画进镜子，走近一步大一圈
// 第三代起镜子里不止一个人，最近的那任站中间
const menIn = (v) => { if (S.R.g === 1) return ['people/a3']; const w = v.who + v.brief, n = /^(open4|finale)$/.test(v.id) || /三个人/.test(w) ? 3 : /^(open3|mir4_3)$/.test(v.id) || /两个人/.test(w) ? 2 : 1; return S.reigns.slice(-n).reverse().map((r) => (r.heirKey ? heroFace(r.heirKey, 3) : '')); };
function picHTML(v) {
  const inGlass = v.k === 'st' && ['realm-2', 'trial-2'].includes(v.art) && /^镜子里/.test(v.who);
  if (!inGlass) return `<img class="pic" src="${pic(v.art)}" alt="">`;
  const k = [1.3, 1.16, 1.02, .9, .8, .7, .62][Math.max(0, Math.min(6, v.hud.far))];
  const men = menIn(v).map((m, i) => { const st = `--dx:${[0, -25, 24][i]}%;--k:${(k * [1, .86, .8][i]).toFixed(2)}`; return m ? `<img class="man${/\//.test(m) ? '' : ' cut'}" style="${st}" src="${pic(m)}" alt="">` : `<svg class="man ink" style="${st}" viewBox="-40 -66 80 66" aria-hidden="true"><path d="${MAN}" fill="#0c1a1e"/><g fill="#efe3b0"><ellipse cx="-4.6" cy="-47" rx="1.3" ry=".7"/><ellipse cx="4.6" cy="-47" rx="1.3" ry=".7"/></g></svg>`; });
  return `<div class="glas${v.art === 'trial-2' ? ' side' : ''}"><img class="pic" src="${pic(v.art)}" alt="">${men.reverse().join('')}</div>`;
}

// ── 顶上 ──
const VI = { l: 'base-1', p: 'base-2', m: 'base-3', d: 'base-4' };
// 一句话的提醒：头几张帖子教人点顶上；修为快到坎儿了，说一声到了能干什么（一代各说一回）
function tipOf(R) {
  if (S.step !== 'pick') return '';
  if (R.lows && R.lows >= E.K.lowMax) { const k = ['l', 'p', 'm', 'd'].find((q) => R.val[q] <= 10); if (k) return `<b>${E.VN[k]}快见底了。已经救过一回，再见底就散</b>`; }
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
  const ev = h.ev && h.ev.started ? `<button type="button" class="ev${quiet ? ' quiet' : ''}" data-sheet="ev"><span><b>${esc(h.ev.due)}</b>${h.ev.left > 0 ? '还有' + lg(h.ev.left) + '年' : '就是今年'}</span>${h.ev.p.map((x, i) => { const pl = h.ev.played[i]; return `<i class="${pl === true ? 'ok' : pl === false ? 'no' : ''}">${esc(x.name)} <em>${pl === true ? '守住' : pl === false ? '丢了' : x.free ? '必赢' : E.odds(x.p)}</em></i>`; }).join('')}</button>` : '';
  return `<button type="button" class="mir${near ? ' near' : ''}" data-sheet="mir" aria-label="看镜子">${mirror(h.far, h.cover)}</button>
    <div class="hl"><b>${h.n}${h.name ? ' ' + esc(h.name) : ''}</b><p class="fr${near ? ' near' : ''}"><span>第${cn(Math.max(1, h.yr))}年</span>${h.cover ? '镜子蒙着布' : h.far <= 0 ? `${esc(wh)}站在镜子跟前` : `${esc(wh)}离镜面${lg(h.far)}步`}</p></div>
    <div class="tools">${early ? '' : '<button type="button" data-sheet="ppl" aria-label="名册">册</button>'}<button type="button" data-sheet="menu" aria-label="声音和封面"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>${vals}${ev}${tip ? `<p class="tip">${tip}</p>` : ''}`;
}

// ── 帖子 ──
const sgn = (n) => (n > 0 ? '+' + n : '−' + Math.abs(n)), amt = (k, n) => (k === 'l' ? n * 10 : n); // 灵石按块数写，跟字里说的一个数
const chips = (mv, o = {}) => { const a = Object.entries(mv || {}).filter(([, n]) => n).map(([k, n]) => `<span class="chip ${n > 0 ? 'u' : 'n'}">${E.VN[k]} ${sgn(amt(k, n))}</span>`); return a.join('') + (o.extra || ''); };
function optHTML(o, v) {
  const hi = o.p >= .65 ? ' hi' : o.p >= .5 ? ' md' : '';
  const od = o.p == null ? (o.round ? `<span class="od${o.round > 0 && !(o.doom?.sure && o.doom.last) ? ' hi' : ''}">${o.round > 0 ? '稳赢' : '认输'}<small>${o.round < 0 ? '丢这一场' : o.round >= 2 ? '代价翻倍' : o.round > 1 ? '代价加半' : '代价大'}</small></span>` : '<span class="od"></span>') : `<span class="od${hi}">${o.free ? '必成' : E.odds(o.p) + '把握'}<small>${o.free ? '他替你打' : o.by ? '凭' + E.VN[o.by] : '天意'}</small></span>`;
  const tc = Object.entries(o.touch).map(([k, s]) => `<span class="${s > 0 ? 'u' : 'n'}">${E.VN[k]}${(s > 0 ? '↑' : '↓').repeat(Math.abs(s))}</span>`).join('');
  const note = o.no ? `<span class="n">${esc(o.no)}</span>` : o.note ? `<span>${esc(o.note)}</span>` : '';
  const off = o.no || (v.held >= 0 && v.held !== o.i), up = (o.prep || []).map((x) => `<span class="${x.up ? 'u' : 'n'}">${esc(x.n)}${x.up ? '↑' : '↓'}</span>`).join('');
  // 会见底的写明白：办成了也见底（末一回就是散门，整条换样子），还是砸了才见底
  const d = o.doom, ruin = !!(d?.both && d.last), vn = d ? E.VN[d.sure || d.fail] : '';
  const dm = d ? `<span class="dm${d.last ? ' last' : ''}">${!d.sure ? `要是砸了，${vn}就见底` : d.bet ? (d.both ? `就算办成，${vn}也见底` : `办成了，${vn}就见底`) : o.round > 0 ? `赢是赢了，${vn}见底` : `批了这句，${vn}就见底`}${d.last ? '，青崖就散' : ''}</span>` : '';
  return `<button type="button" class="opt${armed === o.i ? ' on' : ''}${off ? ' off' : ''}${ruin ? ' ruin' : ''}" data-opt="${o.i}"${off ? ' disabled' : ''}><span class="lb">${esc(o.label)}</span>${od}<span class="ft">${tc}${up}${note}</span>${dm}</button>`;
}
const ylHTML = (y) => `<p class="yl"><b>第${cn(y.y)}年</b>${esc(y.line)}${Object.entries(y.moved || {}).filter(([k, n]) => n && k !== 'x').map(([k, n]) => ` <span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]} ${sgn(amt(k, n))}</span>`).join('')}</p>`;
function cardHTML(v, fx) {
  const r = v.res, seen = new Set();
  const heroK = v.k === 'hero' ? v.id.split('.')[0] : '';
  const mood = r ? (r.ok ? (r.dead?.length || (r.t || 0) < 0 ? 2 : 0) : v.step === 'fail' || !r.ok ? 2 : 1) : /b3|leave|endB|grave/.test(v.c) ? 2 : /endA/.test(v.c) ? 0 : 1;
  const inMirror = v.k === 'st' && ['realm-2', 'trial-2'].includes(v.art) && /^镜子里/.test(v.who); // 画里已经有这个人了，就不再画一回脸
  const pry = !r && v.canSense ? `<button type="button" class="pry" data-act="sense" aria-label="看这人心里瞒着什么">看心事<small>剩${lg(v.hud.sense)}回</small></button>` : '';
  let h = `<article class="card ${fx || ''}${v.big ? ' big' : ''}${r ? ' done' : ''}"><div class="pw${inMirror ? ' gl' : ''}${v.yl && !r ? ' wy' : ''}${[...v.tag].length > 3 ? ' tl' : ''}">${picHTML(v)}${v.yl && !r ? ylHTML(v.yl) : ''}<span class="tag k-${v.k}">${v.tag}</span><div class="by">${inMirror ? '' : face(v.who, v.face, mood)}<div><h2>${esc(v.brief)}</h2><p><i class="tg k-${v.k}">${v.tag}</i>${esc(v.who)}${v.role ? ' · ' + esc(v.role) : ''}</p></div>${pry}</div></div>`;
  if (!r) {
    if (v.past) h += `<p class="past">${esc(v.past)}</p>`;
    h += `<div class="tx">${set(v.text, seen)}</div>`;
    if (v.fresh?.length) h += `<p class="new">${v.fresh.map(esc).join('。')}。</p>`;
    if (v.heart) h += `<p class="hrt">${esc(v.heart)}${v.lift ? '<small>看准了，把握多一成</small>' : ''}</p>`;
    return h + '</article>' + `<div class="opts">${v.opts.map((o) => optHTML(o, v)).join('')}</div>`;
  }
  const p = r.p, vd = p == null ? '' : r.swapped ? '<small>换过来了</small>' : `<small>${E.odds(p)}把握，<span class="${r.ok ? 'ok' : 'no'}">${r.ok ? '成了' : '砸了'}</span></small>`;
  const x = []; if (r.t) x.push(`<span class="chip ${r.t > 0 ? 'u' : 'n'}">${esc(v.hero)}跟你${r.t > 0 ? '近了' : '远了'}</span>`);
  if (r.round) x.push(`<span class="chip ${r.round === '守住了' ? 'u' : 'n'}">这一场，${r.round}</span>`);
  if (r.realm) x.push(`<span class="chip u">${r.realm === 1 ? '筑基' : '金丹'}成了</span>`);
  for (const y of r.prep || []) x.push(`<span class="chip ${y.up ? 'u' : 'n'}">${esc(y.n)}${y.up ? '更有把握了' : '更悬了'}</span>`);
  if (r.sense) x.push(`<span class="chip m">能多看人${lg(r.sense)}回</span>`);
  if (r.far) x.push(`<span class="chip m">${esc(inMir())}${r.far < 0 ? '走近' : '退后'}${lg(Math.abs(r.far))}步</span>`);
  if (r.owned) x.push(`<span class="chip u">认了，道心 +${r.owned}</span>`);
  h += `<div class="res"><p class="lab">“${esc(r.label.replace(/[“”]/g, ''))}”${vd}</p><div class="tx">${set(r.after, seen)}${(r.more || []).map((t) => set(t, seen)).join('')}</div>${v.fresh?.length ? `<p class="new">${v.fresh.map(esc).join('。')}。</p>` : ''}`;
  for (const d of r.dead || []) h += `<div class="plate"><b>${esc(d.n)}</b><span>${esc(d.sub || '')}</span><p>${esc(d.line || '')}</p></div>`;
  if (r.mirror) h += `<div class="mline">${r.mirror.map((t) => `<p>${esc(t)}</p>`).join('')}</div>`;
  h += `<div class="chips">${chips(r.moved, { extra: x.join('') })}</div>`;
  return h + '<i class="seal"></i></div></article>';
}

// ── 整页 ──
function heirHTML(v) {
  return `<article class="card in page"><h2>${v.rise ? '天门开着，掌门令给谁' : '掌门令给谁'}</h2><p class="tx">${v.rise ? '你还有一炷香的工夫。' : '接了位的人，明天夜里就会去照那面镜子。'}</p>${v.list.map((x) => `<button type="button" class="heir${armed === (x.key || x.name) ? ' on' : ''}" data-heir="${esc(x.key || x.name)}">${x.key ? imgFace(heroFace(x.key, x.near ? 0 : 1)) : charFace(x.name)}<p><b>${esc(x.name)}</b><span>${esc(x.title || '')}${x.key ? (x.near ? '，跟你亲近' : '，跟你有点生分') : ''}</span></p><p>${x.end ? `如今：${esc(dot(x.end))}` : x.want ? `想要：${esc(dot(x.want))}` : ''}</p>${x.mem?.length ? `<ul>${x.mem.slice(-2).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}</button>`).join('')}</article>`;
}
const takeHTML = (v) => `<article class="card in page"><div class="by" style="padding:0 0 10px">${face(v.name, '', 0)}<div><h2>${esc(v.name)}接了掌门令</h2></div></div><div class="tx">${set(v.text)}${v.pass.map((x) => set(x.text)).join('')}</div></article>`;
const lineHTML = (v) => `<article class="card in page"><h2>给祖师堂留一句话</h2><div class="tx"><p>历代掌门走的时候，都留一句。</p><p>弟子会记着它，下一任掌门会听见它。</p></div><div class="board"><input id="line" maxlength="16" autocomplete="off" placeholder="十六个字以内" aria-label="留一句话"></div><div class="sug">${v.sug.map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></article>`;
// 长句分两列写：有标点就在标点后头断，没有就对半
const halfAt = (c) => { const m = Math.ceil(c.length / 2); if (c.length <= 8) return 99; const p = c.map((x, i) => (/[，。！？；：、]/.test(x) ? i + 1 : 0)).filter((i) => i && i < c.length && i <= 10 && c.length - i <= 10); return p.sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0] || (/[，。！？；：、]/.test(c[m] || '') ? m + 1 : m); };
const wallRow = (w) => w.map((x, i) => { const s = (x.s || '').replace(/。$/, ''), half = halfAt([...s]), a = [...s].slice(0, half).join(''), b = [...s].slice(half).join(''); return `<div class="plank${i === w.length - 1 && w.length > 8 ? ' new' : ''}">${s ? `<span>${esc(a)}</span>${b ? `<span>${esc(b)}</span>` : ''}` : '<span class="no">没留话</span>'}<i>${esc(x.n)}</i></div>`; }).join('');
const wallHTML = (v) => `<article class="card in page"><h2>祖师堂的墙</h2><div class="wall">${wallRow(v.wall)}</div><div class="tx">${set(v.say)}</div></article>`;
function epiHTML(v) {
  const st = v.stats, fate = (h) => { const d = E.heroData(S, h.key), san = S.R.end === 'san', t = h.heir ? ({ san: '最后一个下山，回了三次头', die: '从坡上捡回了掌门令', out: '后来，掌门令到了这人手里' }[S.R.end] || '接了掌门令') : h.st === 'dead' ? '埋在后山' : h.st === 'foe' ? '翻了脸，走了' : h.st === 'gone' ? '下了山，没回来' : h.end || (san ? '散的那天，下了山' : '还在山上'); return `<li>${imgFace(heroFace(h.key, h.st === 'in' ? 0 : 2))}<span><b>${esc(d.name)}</b>${esc(t)}${h.after ? `<em>${esc(h.after)}</em>` : ''}</span></li>`; };
  return `<article class="card in page"><h2>${S.R.n ? '第' + cn(S.R.n) + '任 ' + esc(S.R.name) : ''}，坐了${lg(st.yrs)}年</h2>${v.why ? `<p class="why">${esc(v.why)}</p>` : ''}<div class="sum"><div><b>${st.n}</b>张帖子</div><div><b>${st.fails}</b>件办砸</div><div><b>${st.swaps}</b>回换过来</div><div><b>${st.own}</b>回认了</div></div><ul class="fates">${v.heroes.map(fate).join('')}</ul>${st.dead.length ? `<p class="tx" style="padding-top:8px">这一代没了的：${st.dead.map(esc).join('、')}。</p>` : ''}</article>`;
}
function finHTML(v) {
  const rs = S.reigns, sum = (f) => rs.reduce((a, r) => a + f(r), 0), wall = S.wall.map((w) => ({ ...w })), paid = sum((r) => (r.paid || []).length), left = sum((r) => r.ledger.length); if (v.kind === 'smash') { wall[0] = { n: '祖师', s: '错在这边。' }; }
  return `<article class="card in page"><h2>${esc(v.title)}</h2><div class="sum"><div><b>${rs.length}</b>任掌门</div><div><b>${sum((r) => r.yrs)}</b>年</div><div><b>${sum((r) => r.swaps)}</b>回换过来</div><div><b>${sum((r) => r.own)}</b>回认了</div></div>${paid ? `<p class="tx" style="padding:0 0 10px">换掉的事，有${lg(paid)}件叫后来的掌门认走了${left ? `，还剩${lg(left)}件` : '，一件不剩'}。</p>` : ''}<div class="wall">${wallRow(wall)}</div><ul class="fates">${rs.map((r) => `<li>${r.heirKey && heroFace(r.heirKey, 2) ? imgFace(heroFace(r.heirKey, 2)) : r.g === 1 ? mirFace() : charFace(r.name)}<span><b>${esc(r.name)}</b>${r.line ? '“' + esc(r.line) + '”' : '没留话'}</span></li>`).join('')}</ul></article>`;
}

// ── 黑底，一句一句点 ──
function black(key, o) {
  if (blackKey !== key) { blackKey = key; blackAt = 1; }
  const n = Math.min(blackAt, o.lines.length), el = $('black');
  el.style.setProperty('--pic', `url("${pic(o.art || 'bg-1')}")`);
  el.innerHTML = `<div class="bk">${o.title ? `<div class="bh"><h2>${esc(o.title)}</h2>${o.why ? `<p class="why">${esc(o.why)}</p>` : ''}</div>` : ''}<div class="bl">${o.lines.slice(0, n).map((l, i) => `<p${i === o.lines.length - 1 && [...l].length <= 12 ? ' class="key"' : ''}>${esc(l)}</p>`).join('')}</div></div><div class="tap">${n >= o.lines.length ? `<button type="button" class="go">${esc(o.go || '接着')}</button>` : '<span>点一下，往下看</span>'}</div>`;
  el.onclick = () => { if (blackAt < o.lines.length) { blackAt++; audio.sfx('tap'); black(key, o); } else { el.onclick = null; blackKey = ''; audio.sfx('page'); o.done(); } };
  show('black'); const bl = el.querySelector('.bl'); bl.scrollTop = bl.scrollHeight;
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
function render(fx = 'in') {
  const v = E.view(S); music(v); warm();
  if (v.t === 'intro') return black('intro' + S.R.g, { ...v, title: S.R.g > 1 ? `第${cn(S.R.n)}任 ${S.R.name}` : '', done: () => { E.go(S); save(); render(); } });
  if (v.t === 'end') return black('end' + S.R.g, { ...v, done: () => { E.go(S); save(); render(); } });
  if (v.t === 'fin' && !finWall) return black('fin', { ...v, go: '看看这四代', done: () => { finWall = true; meta(); render(); } });
  if (v.t === 'epi' && epiTurn) return black('turn' + S.R.g, { art: 'realm-2', lines: v.turn, done: () => { epiTurn = false; E.go(S); save(); render(); } });
  show('play');
  $('hud').innerHTML = hudHTML(v.t === 'card' ? v.hud : { ...v.hud, ev: null }, v.k !== 'ev' && !v.opts?.some((o) => o.prep?.length)); $('hud').hidden = v.t === 'fin';
  const foot = (h) => { $('foot').innerHTML = h; };
  if (v.t === 'card') {
    $('view').innerHTML = cardHTML(v, v.step === 'pick' ? fx : fx === 'in' ? '' : fx);
    if (v.step === 'pick') foot(v.held >= 0 ? `<p class="held">${esc(inMir())}替你批过了，用的是你的字。</p><div class="two"><button type="button" class="b-swap" data-opt="${v.held}" data-now="1">就按这句办<small>${esc(v.opts[v.held].label)}</small></button><button type="button" class="b-own" data-act="tear">撕了重批<small>修为 −${E.K.tear}</small></button></div>` : '');
    else if (v.step === 'fail') foot(`<div class="offer"><span class="mir">${mirror(v.hud.far)}</span><p>${esc(v.strip.line)}</p></div><div class="two"><button type="button" class="b-swap" data-act="swap">换过来<small>${v.strip.vain ? `换了，${E.VN[v.strip.vain.k]}还是见底` : v.strip.left <= 0 ? `${ta(S)}出来，你进去` : `${ta(S)}走近${lg(v.strip.cost)}步，还剩${lg(v.strip.left)}步`}</small></button><button type="button" class="b-own" data-act="own">认了<small${v.floor?.last || v.strip.die || v.strip.fall ? ' class="n"' : ''}>${v.strip.die ? '命就交代在这儿了' : v.strip.fall ? '青崖今夜就散' : v.floor ? `${E.VN[v.floor.k]}见底，${v.floor.last ? '青崖就散' : '得割肉来救'}` : '道心 +' + v.strip.own}</small></button></div>`);
    else foot(`${v.floor ? `<p class="floor${v.floor.last ? ' last' : ''}">${E.VN[v.floor.k]}见了底。${v.floor.last ? '这一代已经救过一回，青崖散了' : '得割别处的肉来救'}</p>` : ''}<button type="button" class="go" data-act="next">接着</button>`);
  } else if (v.t === 'name') {
    $('view').innerHTML = `<article class="card in"><img class="pic" src="${pic('hall-4')}" alt=""><div class="page"><h2>掌门谱上，写你的名字</h2><div class="tx"><p>钱伯把掌门谱摊开，蘸好了笔。</p><p>第九任那一行，空着。</p></div><div class="board"><input id="name" maxlength="4" autocomplete="off" placeholder="四个字以内" aria-label="你的名字"></div><p class="nmw" id="nmw" role="alert" hidden></p><div class="sug">${v.sug.map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div></article>`;
    foot('<button type="button" class="go" data-act="name">写上去</button>');
  } else if (v.t === 'heir') { if (v.list.length === 1) armed = v.list[0].key || v.list[0].name; $('view').innerHTML = heirHTML(v); foot(`<button type="button" class="go" data-act="heir"${armed === -1 ? ' disabled' : ''}>交给这个人</button>`); }
  else if (v.t === 'take') { $('view').innerHTML = takeHTML(v); foot('<button type="button" class="go" data-act="go">接着</button>'); }
  else if (v.t === 'line') { $('view').innerHTML = lineHTML(v); foot('<button type="button" class="go" data-act="line">挂上去</button><button type="button" class="link" data-act="noline">一个字不写</button>'); }
  else if (v.t === 'wall') { $('view').innerHTML = wallHTML(v); foot('<button type="button" class="go" data-act="go">接着</button>'); audio.sfx('seal'); }
  else if (v.t === 'epi') { $('view').innerHTML = epiHTML(v); foot('<button type="button" class="go" data-act="turn">接着</button>'); }
  else if (v.t === 'fin') { $('view').innerHTML = finHTML(v); foot('<button type="button" class="go" data-act="anew">再来四代</button>'); }
  $('view').scrollTop = 0; $('view').focus({ preventScroll: true }); more();
  if (v.t === 'wall') setTimeout(() => { if (document.querySelector('.plank.new')) glide(); }, 700); // 板子多了，滚到刚挂上去的那一块
}
const glide = (n = 1e5) => $('view').scrollBy({ top: n, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
// 底下还有没露出来的，给个记号。记号自己占一条，不压着批语；滚到底字就没了，那一条留着，免得跳
// 一屏放得下就放下：画收窄，字和批语收紧，一档一档试
const fit = () => {
  const w = $('view'), over = () => w.scrollHeight - w.clientHeight;
  for (let i = 0; i < 7; i++) { w.dataset.fit = i; if (over() < 2) return; }
  if (over() > 60) w.dataset.fit = 4; // 怎么收也放不下，就别硬挤，字放回大一号，往下滑着看
};
// 手机横过来：批语挪到左边那一栏，右边整屏留给字；竖回去再挪回来
const flat = matchMedia('(max-height: 480px) and (orientation: landscape)');
const place = () => { const o = document.querySelector('.opts'); if (!o) return; const to = flat.matches && !document.querySelector('.held') ? $('foot') : $('view'); if (o.parentNode !== to) to.append(o); };
const below = (w) => w.scrollHeight - w.clientHeight - w.scrollTop;
const atEnd = () => { $('mr').classList.toggle('end', below($('view')) < 18); $('foot').classList.toggle('cut', flat.matches && below($('foot')) > 12); };
const more = () => { const w = $('view'), t = w.scrollTop; $('mr').hidden = true; place(); fit(); $('mr').hidden = w.scrollHeight - w.clientHeight < 18; w.scrollTop = t; $('foot').scrollTop = 0; atEnd(); };
for (const k of ['view', 'foot']) $(k).addEventListener('scroll', atEnd, { passive: true }); addEventListener('resize', more); document.fonts?.ready.then(more);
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
function fresh() { const m = ls.get(META) || {}; S = E.create((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, { saga: m.saga || 1, evUsed: m.evUsed, debtUsed: m.debtUsed }); prevVals = null; armed = -1; epiTurn = finWall = false; blackKey = ''; save(); render(); }
function commit(i) {
  armed = -1; E.pick(S, i); save(); const r = S.res, jie = S.cur.card && /雷/.test(S.cur.card.who);
  audio.sfx('seal'); setTimeout(() => audio.sfx(r.dead?.length ? 'death' : !r.ok ? 'fail' : jie ? 'thunder' : r.realm ? 'rise' : r.p != null ? 'good' : 'plain'), 180);
  render(r.ok ? 'stamp' : 'bad stamp');
}
const ACT = {
  more() { glide($('view').clientHeight * .8); },
  sense() { if (E.sense(S)) { ls.set('zm2.pry', 1); audio.sfx('sense'); save(); const y = $('view').scrollTop; render(''); $('view').scrollTop = y; } },
  tear() { E.tear(S); audio.sfx('page'); save(); render(''); },
  swap() { E.swap(S); audio.sfx('sense'); save(); render('flip'); },
  own() { E.own(S); audio.sfx('seal'); save(); render(''); },
  next() { const y = S.R.yr; E.next(S); audio.sfx(S.R.yr !== y ? 'year' : 'page'); armed = -1; save(); render(); },
  go() { E.go(S); audio.sfx('page'); save(); render(); },
  name() { const t = E.taken($('name').value); if (t) { $('nmw').textContent = `书里已经有个${t}了，换一个。`; $('nmw').hidden = false; return; } E.setName(S, $('name').value); audio.sfx('seal'); save(); render(); },
  heir() { if (armed === -1) return; const k = armed; armed = -1; E.choose(S, k); audio.sfx('seal'); save(); render(); },
  line() { const s = $('line').value.trim(); if (!s) { $('line').focus(); return; } E.setLine(S, s); save(); render(); },
  noline() { E.setLine(S, ''); save(); render(); },
  turn() { epiTurn = true; audio.sfx('page'); render(); },
  anew() { audio.sfx('seal'); fresh(); },
  shut, sound() { audio.cycle(); sheet('menu'); }, home() { shut(); titleShow(); },
};
document.addEventListener('click', (e) => {
  audio.unlock?.(); const b = e.target.closest('button'); if (e.target.id === 'sheet') return shut(); if (!b || b.disabled) return;
  if (b.dataset.sheet) { ls.set('zm2.tip', 1); audio.sfx('open'); return sheet(b.dataset.sheet); }
  if (b.dataset.act) return ACT[b.dataset.act]?.();
  if (b.dataset.opt != null) { const i = +b.dataset.opt; if (b.dataset.now || armed === i) return commit(i); armed = i; audio.sfx('arm'); for (const x of document.querySelectorAll('.opt')) x.classList.toggle('on', +x.dataset.opt === i); return; }
  if (b.dataset.heir) { armed = b.dataset.heir; audio.sfx('arm'); const y = $('view').scrollTop; render(''); $('view').scrollTop = y; return; }
  if (b.dataset.sug) { const el = $('line') || $('name'); el.value = b.dataset.sug; if ($('nmw')) $('nmw').hidden = true; audio.sfx('tap'); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return shut(); if (/INPUT/.test(document.activeElement?.tagName)) { if (e.key === 'Enter') document.querySelector('#foot .go')?.click(); return; }
  if (!$('black').hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return $('black').onclick?.(); }
  if ($('play').hidden || !$('sheet').hidden) return;
  if (/^[1-4]$/.test(e.key)) return document.querySelector(`.opt[data-opt="${e.key - 1}"]:not(:disabled)`)?.click();
  if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') (document.querySelector('.opt.on') || document.querySelector('#foot .go'))?.click();
});
function titleShow() {
  show('title'); const old = ls.get(SAVE), ok = old?.v === 1 && old.R; audio.music('title');
  $('start').disabled = false; $('start').textContent = ok ? '接着玩' : '开始'; $('again').hidden = !ok; $('again').textContent = '从头来过'; $('again').dataset.sure = '';
  $('start').onclick = () => { audio.unlock?.(); audio.sfx('seal'); if (ok) { S = old; prevVals = null; armed = -1; epiTurn = finWall = false; blackKey = ''; render(); } else fresh(); };
  $('again').onclick = (e) => { if (e.target.dataset.sure) return fresh(); e.target.dataset.sure = '1'; e.target.textContent = '再点一下，这一局就没了'; };
}
// 试玩页换新版的时候，浏览器会自己刷新：正在玩的接着玩，写到一半的字也还在
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ on: !$('play').hidden || !$('black').hidden, name: $('name')?.value || '', line: $('line')?.value || '' }));
const boot = (d) => { titleShow(); const old = ls.get(SAVE); if (d?.on && old?.v === 1 && old.R) { S = old; render(); for (const k of ['name', 'line']) if (d[k] && $(k)) $(k).value = d[k]; } };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (/[?&]debug/.test(location.search)) window.__zm = { E, get S() { return S; }, set S(v) { S = v; save(); render(); }, render };
