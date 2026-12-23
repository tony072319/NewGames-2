// 《掌门 点名》界面。规则全在 engine.js，这里只画、只收点击。排版和分页照第二版的做法（zhangmen2/main.js）。
import * as E from './engine.js';
import { CAST, IDS } from './cast.js';
import * as T from './story.js';
import { audio } from '../zhangmen/audio.js';

const ART = '../zhangmen/art/', SAVE = 'zm3.save', META = 'zm3.meta';
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cn = E.cn, lg = E.lg, pic = (n) => `${ART}${n.split('@')[0]}.webp`;
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不了就算了 */ } } };

let S = null, armed = -1, prevVals = null, sum = false; // sum：结局的字看完了，翻到了收场那一页
const save = () => ls.set(SAVE, S);
const view = () => ({ ...S.card, res: S.res });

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
    const tail = p.slice(end).match(/^(?![^。！？!?]*(?:没有|等着|笑你))[^。！？!?…“，,｜\n]{1,10}(说|道|问|喊|骂|答|念|笑|叫|嚷)[^。！？!?…“，,｜\n]{0,4}[。！？!?]/); if (tail) end += tail[0].length; // “你批吧。”沈砚说。 跟在一行
    out.push({ say: 1, lead: lead.trimStart(), t: p.slice(q, end) }); i = end;
  }
  flush(); return out;
}
const sentences = (t) => t.match(/[^。！？!?…]+(?:[。！？!?]+|…+)[”’）]*|[^。！？!?…]+$/g) || [t];
// 人名头一回出现加粗；哪一回出现，都不从当中断开
const RE = new RegExp([...new Set([...Object.values(CAST).flatMap((c) => [c.name, c.short, c.lost.n]), '师父', '铁三刀', '丁五', '蔡掌柜', '赵财主', '老冯', '壁虎', '吴掌柜', '郑大娘', '老孙头', '王二', '王三', '血河宗', '天衍宗', '凌云派', '李家村'].filter(Boolean))].sort((a, b) => b.length - a.length).join('|'), 'g');
const nums = (s) => esc(s).replace(/(?:第[一二三四五六七八九十百两几]+|[一二三四五六七八九十百两几]{2,})[个盏块条件张把回步天夜年月岁斤两车户遍排页行道趟]?/g, '<span class="nb">$&</span>'); // 十二盏、第十盏，也不断开
function mark(s, seen) {
  let out = '', i = 0;
  for (const m of s.matchAll(RE)) { out += nums(s.slice(i, m.index)); out += seen.has(m[0]) ? `<span class="nb">${esc(m[0])}</span>` : (seen.add(m[0]), `<b>${esc(m[0])}</b>`); i = m.index + m[0].length; }
  return out + nums(s.slice(i));
}
// 一段字拆成一句一句：叙述一句算一样，一整句对白算一样。分页的时候就从这中间断开
const unitsOf = (text) => String(text || '').split(/[｜\n]+/).map((p) => p.trim()).filter(Boolean).flatMap((p, i) => lines(p).flatMap((l) => (l.say ? [{ ...l, p: i }] : sentences(l.t).map((t) => ({ t, p: i })))));
function set(text, seen = new Set(), tail = false, cut = null) { // cut：只出第几句到第几句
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
// ── 顶上：第几回、哪个月，八个名字一排，少一个就空一格 ──
const VI = { l: 'base-1', p: 'base-2', m: 'base-3', d: 'base-4' };
function hudHTML(v) {
  const h = E.hud(S), k = S.at.k, pro = S.life === 0, called = k === 'roll' ? S.at.n || 0 : 9;
  const when = pro ? (k === 'knock' ? '你当掌门的头一夜' : '你接掌门印的这一天') : S.fin || ['hall', 'say', 'caught', 'nameq'].includes(k) ? '子时' : S.m === 0 ? (['dawn', 'patch', 'plan'].includes(k) ? '正月初一' : '又回到了那天夜里') : S.m >= 13 ? '就是今晚' : `${h.mon}，离除夕还有${lg(h.left)}个月`;
  const row = /^(pro|knock)/.test(k) ? '' : `<${pro ? 'div' : 'button type="button" data-sheet="ros" aria-label="翻名册"'} class="ros">${h.row.map((q, i) => (q && i < called ? `<i class="${S.cross[q] && !S.fin ? 'x' : ''}">${E.nick[q]}</i>` : '<i class="no"></i>')).join('')}<i class="me${h.me ? '' : ' no'}">${h.me ? esc([...S.me].at(-1)) : ''}</i></${pro ? 'div' : 'button'}>`; // 头一夜还在点名，点不开，不然八个名字先露完了
  let vals = '';
  if (!pro && !S.fin && v.t !== 'end') { const w = h.val, d = prevVals || w; vals = `<div class="vals">${E.VK.map((q) => `<button type="button" class="val${q !== 'x' && w[q] <= 10 ? ' low' : ''}${w[q] > d[q] ? ' u' : w[q] < d[q] ? ' n' : ''}" data-sheet="v-${q}"><img src="${pic(q === 'x' ? 'dao-1' : VI[q])}" alt=""><b>${w[q]}</b><small>${E.VN[q]}</small></button>`).join('')}</div>`; prevVals = { ...w }; }
  const tip = tipOf(v);
  return `<div class="hl"><b>${pro ? '除夕' : S.fin || S.m >= 13 ? `第${cn(h.life)}回的除夕` : `第${cn(h.life)}回`}</b><p>${when}</p></div>
    <div class="tools">${pro ? '' : '<button type="button" data-sheet="ros" aria-label="名册">册</button>'}<button type="button" data-sheet="menu" aria-label="声音和封面"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>${row}${vals}${tip ? `<p class="tip">${tip}</p>` : ''}`;
}
function tipOf(v) { // 一句话的提醒，各说一回
  if (S.res || S.life === 0 || v.t !== 'card') return '';
  const w = S.val, lo = S.fin || S.m > 12 ? '' : ['l', 'p', 'm', 'd'].find((q) => w[q] <= 6 && !(q === 'l' && S.m > 11)); // 到了除夕，家底就不要紧了
  if (S.m && S.m < 11 && w.l <= 10) return `<b>灵石剩${w.l}块，吃光了就熬不到除夕</b>`;
  if (lo) return `<b>${E.VN[lo]}快见底了，见了底就熬不到除夕</b>`;
  const t = ls.get('zm3.tip') || {};
  if (S.m && !S.fin && S.m < 13 && !t.low) return '上头前四样，哪一样见了底，你都熬不到除夕';
  if (S.m > 1 && S.m < 12 && !t.big && E.living(S).length > 1) return `灵石攒够${cn(T.BIG.l)}，名声攒到${cn(T.BIG.m)}，腊月里各有一样大用处`;
  const by = S.at.by; if (by?.mk && !t.mk && S.kn[by.t] != null && !S.cross[by.k]) return `看清了${esc(CAST[by.k].short || CAST[by.k].name)}的${E.TK[by.t]}，跟那人对一对，对不上就划掉`;
  if (S.at.k === 'hz' && T.HZ[S.hz[S.at.i]].tr && S.log?.some((x) => x.t) && !t.rg) return '那人什么样，名册上记着原话，翻开看看';
  if (v.know && S.at.k === 'E' && !t.two) return '这件事你经过一回了，后果都写在底下';
  if (S.at.k === 'night' && !t.val) return '上头那五个数都点得开，看得见各管什么';
  if (S.at.k === 'P' && !t.ros) return '顶上那一排是名册，点开能翻，能划人';
  return '';
}

// ── 卡 ──
const TOP = { 'hall-3': 46, 'memory-42': 56, 'memory-40': 78, 'world-6': 19, 'seasons-1': 34, scorn: 8, market: 27, 'story-1': 30, storyteller: 30, 'legacy-2': 52, 'legacy-5': 62, 'legacy-6': 34, 'gate/6': 48, 'drama/15': 46, 'town-2': 56, 'scenery/l4': 64, 'secret-32': 30, 'dream-48': 54, 'dream-43': 36, 'hall-1': 78, 'hall-4': 38, 'hall-07': 40, 'hall-08': 60, 'memory-39': 46, 'hall/2': 50, 'hall/4': 46, 'home-05': 50, 'fate-26': 56, 'books/5': 40, 'books/2': 46, 'legacy-3': 44, 'hall/6': 44, 'home-02': 50, 'seasons-4': 44, 'season-4': 62, 'hall-2': 74, poor: 34, tianyan: 40, 'trial-4': 40, 'memory-41': 46, rain: 40, council: 22, lamp: 26, mutiny_hint: 40, 'drama/2': 44, 'fate-29': 50, 'fate-28': 50, jie_heart: 46, 'scenery/l6': 40, 'home-03': 60, 'gate/2': 40, 'gate/1': 40, 'gate/3': 44, 'gate/4': 44, harvest: 40, 'town-4': 60, 'scenery/l5': 50, 'drama/1': 60, 'secret-31': 50, 'seasons-2': 40, 'ty_war': 40, 'home-06': 60, 'home-04': 46, 'wild-15': 50, 'town-1': 74, 'books/4': 42, runaway: 42 };
const picHTML = (n) => { const [x, y, z, c] = n.includes('@') ? n.split('@')[1].split(',') : [50, TOP[n]]; return `<img class="pic" src="${pic(n)}" alt=""${y == null ? '' : ` style="object-position:center ${y}%${z ? `;transform:scale(${z});transform-origin:${x}% ${y}%` : ''}"`}>${c ? `<i class="dim" style="background:${c}"></i>` : ''}`; }; // 图名后头写“@左,上,倍”，就对着那一点放大了裁；再写一个颜色，就拿那个颜色压暗（夜里、天快黑、火光底下）
const imgFace = (src) => `<img class="face" src="${pic(src)}" alt="">`;
const sgn = (n) => (n > 0 ? '+' + n : '−' + Math.abs(n));
const moved = (mv) => Object.entries(mv || {}).filter(([, n]) => n).map(([k, n]) => `<span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]}${sgn(n)}</span>`).join('');
const arrows = (fx) => Object.entries(fx || {}).filter(([, n]) => n).map(([k, n]) => { const a = Math.abs(n), c = k === 'x' ? a : a >= 12 ? 3 : a >= 6 ? 2 : 1; return `<span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]}${(n > 0 ? '↑' : '↓').repeat(Math.min(3, c))}</span>`; }).join('');
const od = (p, t = '把握') => `<span class="od${p >= .65 ? ' hi' : p >= .5 ? ' md' : ''}">${E.odds(p)}${t}</span>`;
const TK = { 前世: 'k-know', 似曾相识: 'k-know', 夜里: 'k-ye', 除夕: 'k-xi', 子时: 'k-xi', 席上: 'k-xi', 开席以前: 'k-xi', 天黑以前: 'k-xi', 子时以前: 'k-xi', 三更: 'k-xi', 二更: 'k-xi', 变数: 'k-var', 点名: 'k-var' };

const one = (v) => v.opts?.length === 1 && !v.res && v.opts[0].p == null; // 只有一句可说的，不用挑
// 一句一条纸。点一下露出会动到什么；会输的，右边写着几成把握
function optHTML(o, i, v) {
  const ft = v.show === 'num' ? moved(o.fx) + (o.item ? `<span class="u">得${esc(E.item(o.item).n)}</span>` : '') : v.show === 'arr' ? arrows(o.fx) : v.show === 'new' ? `<span>${S.at.k === 'hz' ? '走哪一步，自己拿主意' : '头一回遇着，不知道会怎样'}</span>` : arrows(o.fx);
  const sure = o.p >= 1, by = o.p != null && !sure ? `<span>${o.by ? '凭' + E.VN[o.by] : '看运气'}</span>` : '', dm = o.low ? `<span class="dm">这么办，${E.VN[o.low]}就见底，你熬不到除夕</span>` : o.n?.die ? `<span class="dm">要是没成，${o.hz && S.items.includes('jian') && !S.flags.lao ? '剑客就得捞你一回' : S.items.includes('fu') ? '护身符就用掉了' : '你就没命了'}</span>` : '';
  return `<button type="button" class="opt${armed === i ? ' on' : ''}${o.dis ? ' off' : ''}${o.wide ? ' wide' : ''}${o.pay ? ' pay' : ''}" data-opt="${i}"${o.dis ? ' disabled' : ''}><span class="lb">${esc(o.t)}</span>${o.p != null && !sure ? od(o.p) : o.bad ? `<span class="od">${o.bad}</span>` : ''}${o.dis || o.note ? `<span class="nt">${o.dis && o.note ? `<i>${esc(o.note)}，</i>` : ''}${esc(o.dis || o.note)}</span>` : ''}${by || ft ? `<span class="ft">${by}${ft}</span>` : ''}${dm}</button>`;
}
const tileHTML = (o, i) => `<button type="button" class="opt tile${o.face ? '' : ' nm'}${armed === i ? ' on' : ''}${o.dis ? ' off' : ''}${o.x ? ' x' : ''}" data-opt="${i}"${o.dis ? ' disabled' : ''}>${o.face ? imgFace(o.face) : ''}<span class="lb">${esc(o.t)}</span>${o.dis || o.note ? `<span class="nt">${esc(o.dis || o.note)}</span>` : ''}</button>`;
const optsHTML = (v) => `<nav class="opts${v.grid ? ' grid' : v.opts.length > 4 ? ' many' : ''}">${v.opts.map((o, i) => (v.grid && !o.wide ? tileHTML(o, i) : optHTML(o, i, v))).join('')}</nav>`;
const ylHTML = (a) => `<div class="yls">${a.map((y) => `<p class="yl"><b>${E.MON[y.m]}</b>${esc(y.line)}${Object.entries(y.moved || {}).filter(([, n]) => n).map(([k, n]) => ` <span class="${n > 0 ? 'u' : 'n'}">${E.VN[k]}${sgn(n)}</span>`).join('')}</p>`).join('')}</div>`;
const dotsHTML = (P, st) => (P && P.n > 1 ? `<p class="dots${st ? ' st' : ''}" aria-hidden="true">${Array.from({ length: P.n }, (_, i) => `<i${i === P.i ? ' class="on"' : ''}></i>`).join('')}</p>` : '');
const hl = (h, cl) => (cl || []).flatMap(sentences).reduce((s, p) => s.replace(esc(p), `<em class="cl">${esc(p)}</em>`), h); // 看见那人的那一句，在正文里点出来
const nameOf = (k) => CAST[k].short || CAST[k].name;
const near = (k, n) => `${esc(nameOf(k))}${n > 1 ? '跟你亲近了，动手的时候会护着你' : '跟你近了一些'}`;
const note1 = (t) => `<p class="nte"><i>记下了</i>${esc(t)}</p>`; // 谁的手、谁的脚，头一回留意到，记在名册上
function cardHTML(v, fx, P = null) { // P：分了页的，这是第几页 { i, n, cut }。pg.orig：后果看到一半，翻回去看原来那张
  const old = pg.orig, r = old ? null : v.res, seen = new Set(), first = !P || !P.i, last = !P || P.i === P.n - 1, cut = P?.cut, dots = dotsHTML(P, r);
  const turn = !first ? '<button type="button" class="turnb" data-act="pgup">上一页</button>' : old ? (last ? '' : '<button type="button" class="turnb" data-act="orig">翻回来</button>') : r ? '<button type="button" class="turnb" data-act="orig" aria-label="翻回去看前情">前情</button>' : '';
  const nine = v.strike ? nineHTML(r && !r.i) : '';
  let h = `${v.yl && !r && !old && first ? ylHTML(v.yl) : ''}<article class="card ${fx || ''}${r ? ' done' : ''}${first ? '' : ' later'}${v.t === 'call' ? ' call' : ''}">${first && v.art ? `<div class="ill">${picHTML(v.art)}</div>` : ''}
    <header class="who"><i class="tg ${TK[v.tag] || ''}${[...v.tag].length > 3 ? ' t4' : ''}">${esc(v.tag)}</i>${v.face ? imgFace(v.face) : ''}<div><h2${turn && [...v.who].length > 6 ? ' class="l8"' : ''}>${esc(v.who)}${v.sub ? `<small>${esc(v.sub)}</small>` : ''}</h2>${turn || !v.h ? '' : `<p>${esc(v.h)}</p>`}</div>${turn}</header>`;
  if (old) return h + `<div class="tx">${set(v.tx, seen, false, cut)}</div>${dots}</article>`;
  if (!r) {
    h += `<div class="tx">${hl(set(v.tx, seen, v.t === 'tell', cut), v.cl)}</div>${last ? nine : ''}${dots}`;
    if (!last) return h + '</article>';
    if (v.gp != null) h += v.gp >= 1 ? '<p class="gn">这一回，一定跟得住</p>' : `<p class="gn">${v.gpT === '' ? '个个都跟过了，把握写在名字底下' : (v.gpT || '凭功力，跟得住的把握') + od(v.gp, '')}</p>`;
    if (v.mark || v.mark2 || v.gain || v.near) h += `<div class="tally t2">${v.gain ? `<p class="mv">${moved(v.gain)}</p>` : ''}${v.near ? `<p class="nte"><i>人心</i><span class="u">${near(...v.near)}</span></p>` : ''}${v.mark ? note1(v.mark) : ''}${v.mark2 ? note1(v.mark2) : ''}</div>`;
    if (v.moved) h += `<div class="tally t2"><p class="nte"><i>从今年起</i>每年开头都扣：${moved(v.moved).replaceAll('</span><span', '</span> <span')}<span class="nb">（${esc(v.movedT)}）。</span>今年的已经扣过了</p></div>`;
    return h + '</article>' + (v.opts && !one(v) ? optsHTML(v) : '');
  }
  const x = [], nt = (k, t, up) => x.push(`<p class="nte"><i>${k}</i><span class="${up === 1 ? 'u' : up === 0 ? 'n' : ''}">${t}</span></p>`);
  if (r.know?.length) nt('记下了', esc(r.know)); if (r.mark) x.push(note1(r.mark));
  if (r.st) nt('记下了', '要杀你的人，身上带着一块小石头，算一样凭据'); if (r.rum) nt('有人捎话', esc(r.rum));
  if (r.tr?.[1]) nt('人心', r.tr[1] > 0 ? near(r.tr[0], S.ppl[r.tr[0]].tr) : `${esc(nameOf(r.tr[0]))}跟你远了一些`, r.tr[1] > 0 ? 1 : 0);
  if (r.all) nt('人心', '每个人都跟你近了一些', 1);
  for (const g of r.got || []) nt('备下了', `${esc(E.item(g).n)}，${esc(E.item(g).d)}`);
  h += `<div class="res">${first ? `<p class="pi">${esc(r.label.replace(/^[“]|[”]$/g, ''))}</p>${r.p == null || r.p >= 1 ? '' : `<p class="vd">${E.odds(r.p)}把握，<b class="${r.ok ? 'ok' : 'no'}">${r.ok ? '成了' : '没成'}</b></p>`}` : ''}<div class="tx">${hl(set(r.tx, seen, true, cut), r.cl)}</div>`;
  if (!last) return h + `${dots}<i class="seal"></i></div></article>`;
  const mv = moved(r.moved);
  return h + `${nine}<div class="tally">${mv ? `<p class="mv">${mv}</p>` : ''}${x.join('')}</div><i class="seal"></i></div></article>`;
}
// 名册那一页：八行名字，底下一行是你自己写的
const nineHTML = (cut) => `<div class="nine${cut ? ' cut' : ''}">${E.hud(S).row.map((k) => `<span${k ? '' : ' class="no"'}>${k ? esc(CAST[k].name) : ''}</span>`).join('')}<span class="me">${esc(S.me)}</span></div>`;

// ── 黑底一页：灯灭了、醒过来、收场。放不下就在两段中间分页 ──
let bk = null;
function black(o) { bk = { o, i: 0, at: null }; drawBlack(); show('black'); if (!bk.ok) { bk.at = null; drawBlack(); } }
function drawBlack() {
  const el = $('black'), { o } = bk, text = o.lines.join('｜'), us = unitsOf(text), N = us.length; el.style.setProperty('--pic', `url("${pic(o.art || 'bg-1')}")`);
  const put = (i, n, cut) => { el.className = 'scr' + (o.big ? ' big' : '') + (o.art ? '' : ' bare'); el.innerHTML = `<div class="bk"><div class="bl">${!i && o.title ? `<h2>${esc(o.title)}</h2>` : ''}${!i && o.why ? `<p class="why">${esc(o.why)}</p>` : ''}<div class="tx">${set(text, new Set(), true, cut)}</div></div></div><div class="tap"><button type="button" class="go">${i < n - 1 ? `往下看<small>${i + 1}/${n}</small>` : esc(o.go || '接着')}</button>${o.link && i === n - 1 ? `<button type="button" class="link" data-act="skip">${o.link}</button>` : ''}</div>`; };
  if (!bk.at) {
    put(0, 1, [0, N]); const b = el.querySelector('.bl'), cs = getComputedStyle(b), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom), box = el.querySelector('.bk').clientHeight, room = Math.min(box * .94 - pt, box * .88 - pt + pb) + 1; // 底下 6% 是化开的，字不能压进去
    const T = [...b.querySelectorAll('.ln, .say, .tail')].map((e) => { const q = e.getBoundingClientRect(); return [q.top, q.bottom]; }), head = T[0][0] - b.getBoundingClientRect().top - pt + b.scrollTop, h = (a, z) => T[z - 1][1] - T[a][0] + (a ? 0 : head);
    const bad = (i) => (us[i].p === us[i - 1].p ? 24 : 0) + (/[：，、—]$/.test(us[i - 1].t) ? 400 : 0) + (i < 2 && N > 3 ? 90 : 0), must = o.cut ? us.findIndex((u) => u.p === o.cut) : -1;
    const split = (a, z) => { let was = [a]; for (let n = 1; n < 6; n++) { let best = null; const go = (at) => { if (at.length === n) { const m = Math.max(...at.map((x, i) => h(x, at[i + 1] ?? z))), c = m + at.slice(1).reduce((x, i) => x + bad(i), 0) + (m > room ? 999 : 0); if (!best || c < best.c) best = { m, c, at }; return; } for (let c = at.at(-1) + 1; c < z; c++) go([...at, c]); }; go([a]); if (!best) return was; was = best.at; if (best.m <= room) break; } return was; };
    bk.at = [...(must > 0 ? [...split(0, must), ...split(must, N)] : split(0, N)), N]; bk.ok = box > 0; if (bk.u != null) bk.i = Math.max(0, bk.at.findLastIndex((c, i) => c <= bk.u && i < bk.at.length - 1));
  }
  const n = bk.at.length - 1; put(bk.i, n, [bk.at[bk.i], bk.at[bk.i + 1]]); bk.u = bk.at[bk.i]; el.querySelector('.bl').scrollTop = 0; born = performance.now();
  el.querySelector('.go').onclick = (e) => { if (baby(e)) return; audio.sfx('page'); if (bk.i < n - 1) { bk.i++; drawBlack(); } else o.done(); };
}
let born = 0; const baby = (e) => e.isTrusted && performance.now() - born < 350; // 刚换上来的一屏，先不收点击：连点两下的，第二下别把这一屏跳过去
const show = (id) => { for (const s of ['title', 'play', 'black']) $(s).hidden = s !== id; };

// ── 灯和手 ──
let held = [], bye = 0;
const FLAME = '<svg viewBox="0 0 60 96" aria-hidden="true"><g class="fl"><path class="f1" d="M30 6C36 22 46 32 46 47A16 16 0 0 1 14 47C14 32 25 24 30 6Z"/><path class="f2" d="M30 26C33 36 39 41 39 49A9 9 0 0 1 21 49C21 41 28 37 30 26Z"/></g><path class="wk" d="M30 58V68"/><path class="bw" d="M8 68H52C52 81 42 88 30 88S8 81 8 68Z"/><path class="hd" d="M7 34C-1 46-1 60 8 70M53 34C61 46 61 60 52 70"/></svg>';
function lampsView(v) {
  held = []; const el = $('black'), n = v.lamps.length; el.className = 'scr lampy'; el.style.setProperty('--pic', 'none');
  el.innerHTML = `<div class="lp"><div class="tx">${set(v.tx)}</div><div class="lamps">${v.lamps.map((l, i) => `<button type="button" class="lamp" data-lamp="${i}" aria-pressed="false"><span class="fw" style="--d:${-(i * .37).toFixed(2)}s">${FLAME}</span>${l.o ? '' : imgFace(l.f)}<b>${esc(l.n)}</b><small>${esc(l.d || '')}</small></button>`).join('')}</div></div><div class="tap"><button type="button" class="go" data-act="keep" disabled>伸出${n > 2 ? '两只' : '一只'}手</button></div>`;
  show('black');
}
function hold(i) {
  const n = S.card.lamps.length - 1, at = held.indexOf(i); if (bye) return;
  if (at >= 0) held.splice(at, 1); else { held.push(i); if (held.length > n) held.shift(); }
  audio.sfx('tap'); for (const b of document.querySelectorAll('.lamp')) { const on = held.includes(+b.dataset.lamp); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  const g = $('black').querySelector('.go'), full = held.length === n; g.disabled = !full; g.textContent = full ? (n > 1 ? '护住这两盏' : '护住这一盏') : held.length ? '还空着一只手' : `伸出${n > 1 ? '两只' : '一只'}手`;
}

// ── 几张单独的页 ──
const NAMES = ['平安', '阿福', '长命', '有余'];
function rollHTML(v) { // 点名：念一个，应一个
  const n = S.at.n || 0, r = v.rows[n - 1];
  if (S.at.ask) return `<article class="card in page"><div class="ill">${picHTML('legacy-5')}</div><h2>底下还空着一行</h2><div class="tx">${set(v.ask)}</div><div class="board"><input id="name" maxlength="4" autocomplete="off" placeholder="四个字以内" aria-label="你的名字"></div><p class="nmw" id="nmw" role="alert" hidden></p><div class="sug">${[...new Set([ls.get(META)?.name, ...NAMES].filter(Boolean))].slice(0, 4).map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></article>`;
  if (!r) return cardHTML({ ...v, opts: null }, 'in');
  return `<article class="card in roll"><div class="ill">${picHTML(v.art)}</div><div class="rp">${imgFace(E.faceOf(r.id))}<h2>${esc(r.n)}</h2><p>${esc(r.job)}，${esc(CAST[r.id].job)}</p></div><div class="tx">${set(r.line)}</div></article>`;
}
const planHTML = (v) => `<article class="card in page"><h2>${esc(v.who)}</h2><div class="tx">${set(v.tx)}</div><div class="plans">${v.rows.map((w) => { const o = w.opts[w.pick]; return `<button type="button" class="pl" data-plan="${w.id}"><small>${w.m}</small><b>${esc(w.who)}</b><span class="lb">${esc(o.t)}</span><span class="ft">${o.seen ? moved(o.fx) + (o.item ? `<span class="u">得${esc(E.item(o.item).n)}</span>` : '') : '<span>还没有试过</span>'}</span><i aria-hidden="true">换</i></button>`; }).join('')}</div>${v.rest.length ? `<p class="gn">${v.rest.join('、')}里的事，到时候再说。</p>` : ''}${v.big ? `<p class="gn">${esc(v.big)}</p>` : ''}</article>`;
function endHTML(v) {
  const m = ls.get(META) || {}, ends = m.ends || {}, tr = m.truths || [], K = CAST[S.K];
  const who = v.e === 'hei' && !S.true ? '<p>要杀你的人是谁，你到最后也不知道。</p>' : `<p>要杀你的人是${esc(K.name)}。${S.true ? `他为的是${esc(K.lost.who)}，${esc(K.lost.n)}。`.replace(/^他/, K.she ? '她' : '他') : `${K.she ? '她' : '他'}为了谁，你还不知道。`}</p>`;
  return `<article class="card in page"><div class="ill">${picHTML(v.art)}</div><h2>${esc(v.who)}</h2><p class="why">${esc(v.h)}</p><div class="tx">${who}</div><div class="sum"><div><b>${S.life}</b>死过几回</div><div><b>${S.gone.length - S.back.length}</b>少了几个人</div><div><b>${Object.keys(ends).length}/${T.ENDS.length}</b>见过的结局</div><div><b>${tr.length}/${IDS.length}</b>知道的真相</div></div>${v.tip ? `<p class="gn">${esc(v.tip)}${v.again ? '退回去，知道了的事都还记得。' : ''}</p>` : ''}</article>`;
}

// 这一局会用到的图，提前取
let warmKey = '';
function warm() {
  if (warmKey === S.seed) return; warmKey = S.seed; const list = new Set(['seasons-4', 'legacy-5', 'legacy-2', 'story-1', 'secret-32', 'dream-48', 'dream-43', 'storyteller', 'hall/6']);
  for (const k of IDS) { const c = CAST[k]; list.add(E.faceOf(k)).add(E.faceOf(k, '1')).add(c.S.art).add(c.D.art).add(c.place).add(c.patchArt); }
  for (const e of S.ev) for (const a of E.evArt(e.id)) list.add(a); for (const h of S.hz) list.add(T.HZ[h].art); if (S.vars[0]) list.add(T.VAR[S.vars[0]].art);
  const a = [...list].filter(Boolean); let i = 0; const step = () => { if (warmKey !== S.seed || i >= a.length) return; const im = new Image(); im.onload = im.onerror = () => setTimeout(step, 60); im.src = pic(a[i++]); }; setTimeout(step, 1200);
}

// ── 画 ──
function music(v) {
  const k = S.at.k; if (v.t === 'end') return audio.music(['dao', 'wan'].includes(v.e) ? 'win' : 'end');
  if (['door', 'call'].includes(k)) return audio.music('win');
  if (['black', 'lamps'].includes(v.t) || S.fin) return audio.music('retreat');
  if (S.m >= 13 || k === 'knock' || k === 'night0') return audio.music('trial');
  if (v.tag === '夜里' || v.tag === '变数') return audio.music('retreat');
  audio.music(['winter', 'spring', 'summer', 'autumn', 'winter'][S.m ? Math.ceil(S.m / 3) : 0]);
}
const SKIP = '那一晚上看过了，直接去看灯', seenPro = () => /^(dead|pro[ABD])$/.test(S.at.k) && !S.life && !S.me && ls.get(META)?.games, skipLink = () => (seenPro() ? `<button type="button" class="link" data-act="skip">${SKIP}</button>` : ''); // 从前走完过一局的，头一晚可以跳过去
function footHTML(v) {
  if (one(v)) return `<button type="button" class="go say" data-act="only">${esc(v.opts[0].t)}</button>`;
  if (v.opts && !v.res) return '<div class="bar"><button type="button" class="hint" data-act="more"></button><button type="button" class="tool stampb" data-act="stamp"' + (armed < 0 ? ' disabled' : '') + '>落印</button></div>';
  if (v.t === 'call') return `<button type="button" class="go say" data-act="next">${esc(v.go)}</button>`;
  return `<button type="button" class="go" data-act="next">${v.end || v.res?.die ? '眼前一黑' : '接着'}</button>${skipLink()}`;
}
// ── 分页：一屏放不下的，从两句中间断开，点“往下看”接着读 ──
let pg = { card: '', key: '', orig: false }, job = null; // now 是眼下这一面，was 是翻回去看的前情，各记各的页
const NEXT = (i, n) => `<button type="button" class="go" data-act="pgdn">往下看<small>${i + 1}/${n}</small></button>`;
const side = () => (pg.orig ? pg.was : pg.now);
function put(P, fx) { $('view').innerHTML = job.html(P, fx); $('foot').innerHTML = P && P.i < P.n - 1 ? NEXT(P.i, P.n) + skipLink() : job.foot(); place(); }
// j：{ card 哪一张, key 变了就得重量, text 要分的字, html(P, fx), foot(), one 收到哪几档疏密还能一页摆完就一页, fits 分页时先试哪几档, only 只留哪几句 }
function paged(j, fx = '') {
  job = j; if (pg.card !== j.card) pg = { card: j.card, key: '', orig: false, now: { i: 0 }, was: { i: 0 } };
  const key = [j.key, innerWidth, innerHeight].join(); const turned = pg.jk === j.key; if (pg.key !== key) { pg.key = key; pg.jk = j.key; for (const q of [pg.now, pg.was]) { q.old = q.at; q.at = null; } }
  const q = side();
  if (!q.at) { // 头一回画，或者露了心事、转了屏：量一量，再定从哪儿断。原来翻到了最后一页的，还停在最后一页；本来只有一页、转了屏变成两页的，从头看
    q.at = j.only || cutAt(); const n = q.at.length - 1, o = q.old;
    if (o) q.i = (armed !== -1 || (o.length > 2 ? q.i >= o.length - 2 : q.end || !turned)) ? n - 1 : Math.max(0, q.at.findLastIndex((c, i) => i < n && c <= o[q.i]));
  }
  const n = q.at.length - 1; q.i = Math.max(0, Math.min(q.i, n - 1)); if (n > 1) q.end = q.i === n - 1; put(n > 1 || j.only ? { i: q.i, n, cut: [q.at[q.i], q.at[q.i + 1]] } : null, fx);
}
function drawCard(v, fx) {
  const text = pg.orig || !v.res ? v.tx : v.res.tx;
  paged({ card: [S.seed, S.life, S.m, S.at.k, S.at.i, S.at.id, S.at.w, S.back.length, v.who, !!v.res, v.tx].join(), key: '', text, one: (v.res && !pg.orig) || !v.art ? [1, 2, 3, 4] : [1, 2], fits: [1, 2, 3, 4], only: null,
    html: (P, f) => cardHTML(v, f, P), foot: () => (pg.orig ? '<button type="button" class="go" data-act="orig">翻回来</button>' : footHTML(v)) }, fx);
}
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
const act = () => { save(); render(); };
function render(fx = 'in') {
  born = performance.now(); const v = view(); music(v); warm();
  if (v.t === 'black') return black({ lines: [v.big || v.tx], big: !!v.big, go: v.go, art: v.art, link: seenPro() ? SKIP : '', done: () => { E.go(S); audio.sfx('page'); act(); } });
  if (v.t === 'lamps') return lampsView(v);
  if (v.t === 'end') { record(v); if (!sum) return black({ title: v.who, lines: [v.tx], art: v.art, go: '接着', done: () => { sum = true; render(); } }); }
  show('play'); $('play').className = 'scr' + (['夜里', '变数'].includes(v.tag) || TK[v.tag] === 'k-xi' || S.fin || S.m >= 13 ? ' ye' : '');
  $('hud').innerHTML = hudHTML(v);
  if (v.t === 'card' || v.t === 'tell' || v.t === 'call') drawCard(v, v.res ? (fx === 'in' ? '' : fx) : fx);
  else if (v.t === 'roll') { $('view').innerHTML = rollHTML(v); const n = S.at.n || 0; $('foot').innerHTML = S.at.ask ? '<button type="button" class="go" data-act="name">写上去</button>' : `<button type="button" class="go" data-act="calln">${n < v.rows.length ? `念：${esc(v.rows[n].n)}` : '八个都应了'}</button>${n < v.rows.length ? '<button type="button" class="link" data-act="callall">一口气念完</button>' : ''}`; }
  else if (v.t === 'plan') { $('view').innerHTML = planHTML(v); $('foot').innerHTML = '<button type="button" class="go" data-act="next">就这么办</button>'; }
  else if (v.t === 'end') { $('view').innerHTML = endHTML(v); $('foot').innerHTML = (v.again ? `<div class="two"><button type="button" class="b-swap" data-act="${v.late ? 'late' : 'back'}">${{ bi: '退回落笔以前<small>名册还摊在那儿</small>', la: '退回今年腊月<small>把除夕再过一遍</small>' }[v.late] || '退回今年正月<small>把这一年重过一遍</small>'}</button><button type="button" class="b-own" data-act="anew">再来一局<small>换一个人要杀你</small></button></div>` : '<button type="button" class="go" data-act="anew">再来一局，换个人杀你</button>') + `<div class="links">${v.again && v.late ? '<button type="button" class="link" data-act="back">退回今年正月</button>' : ''}${v.e === 'hei' && !S.true ? '' : '<button type="button" class="link" data-sheet="look">回头看</button>'}<button type="button" class="link" data-sheet="album">看过的结局</button></div>`; }
  $('view').scrollTop = 0; $('view').focus({ preventScroll: true }); more();
}
const glide = (n = 1e5) => $('view').scrollBy({ top: n, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
// 一屏放得下就放下：先收画，再收空当；字号不动。怎么收也放不下，才往下滑着看。量的时候别让纸动（still）
const fit = () => { const w = $('view'), over = () => w.scrollHeight - w.clientHeight; let i = 0; w.classList.add('still'); while (i < 5) { w.dataset.fit = i++; if (over() < 2) break; } const ok = over() < 3; w.classList.remove('still'); return ok; }; // 摆不摆得下，也得趁纸没动的时候看
// 手机横过来：批语挪到左边那一栏，右边整屏留给字；竖回去再挪回来
const flat = matchMedia('(max-height: 480px) and (orientation: landscape)');
$('view').addEventListener('animationend', (e) => { const c = { in: 'in', hit: 'stamp', shake: 'bad', draw: 'draw' }[e.animationName]; if (c) e.target.closest('.' + c)?.classList.remove(c); }); // 动过一回就把那个类摘了，回头再量的时候不会重来一遍
const place = () => { const o = document.querySelector('.opts'); if (!o) return; const to = flat.matches ? $('foot') : $('view'); if (o.parentNode !== to) { if (to === $('foot')) to.prepend(o); else to.append(o); } };
const below = (w) => w.scrollHeight - w.clientHeight - w.scrollTop;
// 底下还有没露出来的，说一声：挑批语的时候写在那一条的当中，别的时候自己占一条
const atEnd = () => {
  const h = $('foot').querySelector('.hint'), cut = below($('view')) >= (h ? 6 : 18), side = flat.matches && below($('foot')) >= 10; $('mr').classList.toggle('end', !cut); $('foot').classList.toggle('cut', side); $('play').classList.toggle('cut', cut);
  if (h) { const on = armed !== -1; h.textContent = on ? '再点一下，落印' : cut || side ? '往下还有' : '选一句'; h.className = 'hint' + (on ? ' on' : cut || side ? ' dn' : ''); }
};
let fitted = false; // 眼下这一面摆得下
const more = () => { const w = $('view'), t = w.scrollTop; $('mr').hidden = true; place(); fitted = fit(); $('mr').hidden = !!$('foot').querySelector('.bar') || w.scrollHeight - w.clientHeight < 18; w.scrollTop = t; $('foot').scrollTop = 0; atEnd(); };
for (const k of ['view', 'foot']) $(k).addEventListener('scroll', atEnd, { passive: true });
const redraw = () => { const v = view(); if (['card', 'tell', 'call'].includes(v.t)) drawCard(v); };
const again = () => { if (S && !$('black').hidden && bk && S.card.t !== 'lamps') { bk.at = null; drawBlack(); } if (!S || $('play').hidden) return; const k = pg.key; pg.key = ''; redraw(); if (pg.key !== k) $('view').scrollTop = 0; more(); }; // 转了屏、字体到了，重新量一遍从哪儿断
addEventListener('resize', again); document.fonts?.ready.then(again);
document.fonts?.addEventListener?.('loadingdone', () => { // 字是分批下载的：头一回用到的字到了，标题会长高一点。原来摆得下、这会儿顶出去了的，才重量一遍
  const w = $('view'); if (S && !$('play').hidden && fitted && w.scrollHeight - w.clientHeight > 2) again(); });
const tail = () => { const w = document.querySelector('#sheet .box'); if (w) w.classList.toggle('long', below(w) > 12); };
$('sheet').addEventListener('scroll', tail, { passive: true, capture: true });

// ── 抽屉 ──
const VT = {
  l: [`买米、打发人、办腊月里的事，都要灵石。一季要吃掉${cn(E.Q.eat)}块。`, `攒够${cn(T.BIG.l)}，腊月里能请天衍宗派个剑客来，除夕夜里捞你一回。`, '见了底，山上断粮，你也活不成。'],
  p: [`外门有多少人。九月收秋粮，过了${cn(E.Q.crop)}个，多一个人就多卖一块灵石。`, '见了底，山上就没有人了。'],
  m: ['山下的人怎么说青崖派。有几件事凭它。', `到了${cn(T.BIG.m)}，腊月里能请山下的人上来过年，开席以前没人敢动手。`, '见了底，人家就上来摘匾。'],
  d: ['你夜里睡不睡得着。有几件事凭它。', '见了底，你就醒不过来了。'],
  x: ['跟人、憋气、动手，都凭它。', '死过一回，能留下一半。'] };
function rosHTML() {
  const b = E.book(S), li = (t, a) => (a.length ? `<h3>${t}</h3><ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
  const top = S.life ? `${b.said.length ? `<div class="kt">要杀你的人，你记着的是：${[...b.said, ...(b.st ? ['身上带着一块小石头'] : [])].map((q) => `<p>${esc(q.replace(/。$/, ''))}</p>`).join('')}</div>` : '<p class="kt">要杀你的人什么样，还不知道。</p>'}${b.pair ? `<p class="kt">不是${esc(b.pair[0])}，就是${esc(b.pair[1])}。</p>` : ''}<p class="kt">${b.pf.length ? `凭据：<b>${b.pf.map(esc).join('，')}</b>${b.weak ? '。光有一块石头，那人赖得掉。那人的样子三样都记齐了，把握大些。再跟上一回，听见那个名字，才是稳的。' : ''}` : `光认出样子，绑不了人，还得有凭据。夜里把同一个人跟上两回，听得见那人喊谁的名字。${b.looks.length > 2 ? '那人的样子三样都记齐了，除夕将计就计，看得见身上掉下来什么。' : ''}`}</p>` : '';
  const rows = b.rows.map((r) => (r.blank ? '<li class="bk0"><span>这一行是空的</span></li>' : `<li class="pr${r.x ? ' crs' : ''}">${imgFace(r.face)}<div><p><b>${esc(r.n)}</b> <small>${esc(r.job)}</small></p><p class="tr">${r.tr.map(([t, on]) => `<span${on ? '' : ' class="un"'}>${t}</span>`).join('')}</p>${r.notes.length ? `<p class="no2">${r.notes.map(esc).join('。')}。</p>` : ''}</div>${S.life && !S.fin ? `<button type="button" class="cx" data-cross="${r.id}" aria-label="${r.x ? '不划了' : '划掉'}${esc(r.n)}">${r.x ? '不划了' : '划掉'}</button>` : ''}</li>`)).join('');
  return `${top}<ul class="rows">${rows}</ul>${S.life && !S.fin ? '<p class="kt">心里放下了谁，就划掉谁。只有你自己看得见。</p>' : ''}${li('除夕用得上的', b.items.map(([n, d]) => `${esc(n)} <small>${esc(d)}</small>`))}${li('山下听来的', b.rum.map(esc))}${li('除夕那天要防的', b.hz.map(([w, n]) => `${esc(n)} <small>${w}</small>`))}${li('今年还会出的事', b.ev.map(([m, t]) => `<small>${m}</small> ${esc(t)}`))}${li('师父说过', b.asked.map(esc))}${li('你翻出来的旧事', b.lore.map(esc))}`;
}
function albumHTML() {
  const m = ls.get(META) || {}, ends = m.ends || {}, tr = m.truths || [];
  return `<ul class="alb">${T.ENDS.map((e) => (ends[e] ? `<li><b>${esc(T.END[e].h)}</b> <small>${esc(T.END[e].d)}</small></li>` : '<li class="dead">还没有走到</li>')).join('')}</ul><h3>八个人的真相 ${tr.length}/${IDS.length}</h3><ul>${IDS.map((k) => (tr.includes(k) ? `<li class="row">${imgFace(E.faceOf(k))}<span><b>${esc(CAST[k].name)}</b> <small>为了${esc(CAST[k].lost.who)}，${esc(CAST[k].lost.n)}</small></span></li>` : `<li class="row dead">${imgFace(E.faceOf(k))}<span>${esc(CAST[k].name)} <small>还不知道</small></span></li>`)).join('')}</ul>`;
}
let sheetAt = '';
function sheet(k) {
  const el = $('sheet'); let t = '', b = ''; sheetAt = k; for (const q of ['title', 'play', 'black']) $(q).inert = true;
  if (k.startsWith('v-')) { const q = k[2]; t = `${E.VN[q]} ${S.val[q]}`; b = VT[q].map((x) => `<p>${x}</p>`).join(''); }
  if (k === 'ros') { t = '名册'; b = rosHTML(); }
  if (k === 'album') { t = '看过的结局'; b = albumHTML(); }
  if (k === 'look') { const K = CAST[S.K]; t = `${K.short || K.name}露过的马脚`; b = `<ul class="look">${E.trace(S).map(([w, x]) => `<li><small>${esc(w)}</small>${esc(x)}</li>`).join('')}</ul>${E.loose(S).length ? `<h3>别人那些可疑的事</h3><ul class="look">${E.loose(S).map(([w, x]) => `<li><small>${esc(w)}</small>${esc(x)}</li>`).join('')}</ul>` : ''}`; }
  if (k === 'menu') { const m = audio.mode; t = '声音和封面'; b = `<div class="two"><button type="button" class="b-own" data-act="sound">声音<small>${{ all: '音乐和音效', sfx: '只有音效', off: '关了' }[m] || '开着'}</small></button><button type="button" class="b-swap" data-act="home">回到封面<small>下回接着玩</small></button></div>`; }
  el.innerHTML = `<div class="box" role="dialog" aria-label="${esc(t)}"><header><h2>${esc(t)}</h2><button type="button" class="x" data-act="shut" aria-label="关上">✕</button></header>${b}</div>`; el.hidden = false; el.querySelector('.x').focus({ preventScroll: true }); tail();
}
const shut = () => { const was = sheetAt; for (const q of ['title', 'play', 'black']) $(q).inert = false; $('sheet').hidden = true; $('sheet').innerHTML = ''; if (S && sheetAt === 'ros' && !$('play').hidden) { $('hud').innerHTML = hudHTML(view()); } sheetAt = ''; if (was) [...document.querySelectorAll(`[data-sheet="${was}"]`)].find((x) => !x.closest('[hidden]'))?.focus({ preventScroll: true }); };

// ── 动作 ──
function record(v) { // 走到一个结局，记进册子
  if (S.done) return; S.done = 1; const m = ls.get(META) || {}; m.ends = { ...m.ends, [v.e]: (m.ends?.[v.e] || 0) + 1 }; m.games = (m.games || 0) + 1; m.name = S.me; m.lastK = S.K; m.fw = S.fw || [0, 0, 0, 0]; // fw：这一局谁走路轻谁走路重，下一局派得跟它不一样。走完一局才记，半道丢下的不算
  if (S.true) m.truths = [...new Set([...(m.truths || []), S.K])]; for (const [k, a] of Object.entries(E.seenOf(S))) m[k] = [...new Set([...(m[k] || []), ...a])]; ls.set(META, m); save();
}
const begin = () => { prevVals = null; armed = -1; sum = false; pg = { card: '', key: '', orig: false }; };
const knocks = () => [250, 620, 990].forEach((t) => setTimeout(() => audio.sfx('tap'), t)); // 敲了三下
function fresh() { const m = ls.get(META) || {}; begin(); S = E.create((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, { lastK: m.lastK, fw: m.games ? m.fw : undefined, ev: m.ev, hz: m.hz, pp: m.pp, ms: m.ms }); act(); knocks(); }
function commit(i) {
  armed = -1; const t = ls.get('zm3.tip') || {}; if (S.card.know) t.two = 1; if (S.m > 1 && S.m < 12 && t.low) t.big = 1; if (S.m) t.low = 1; if (S.at.k === 'night') t.val = 1; if (S.at.k === 'hz' && T.HZ[S.hz[S.at.i]].tr) t.rg = 1; if (S.at.by?.mk && S.kn[S.at.by.t] != null) t.mk = 1; ls.set('zm3.tip', t);
  E.pick(S, i); save(); const r = S.res; audio.sfx('seal'); if (!r) return render();
  setTimeout(() => audio.sfx(r.die ? 'death' : r.saved ? 'thunder' : r.bad || !r.ok ? 'fail' : r.risky || r.good ? 'good' : 'plain'), 180);
  render(r.ok && !r.die ? 'stamp' : 'bad stamp');
}
const turnTo = (i) => { born = performance.now(); side().i = i; audio.sfx('page'); armed = -1; redraw(); $('view').scrollTop = 0; more(); $('view').focus({ preventScroll: true }); };
const ACT = {
  more() { if (flat.matches && below($('foot')) > 12) $('foot').scrollTop = 1e5; glide($('view').clientHeight * .8); },
  stamp() { if (armed !== -1) commit(armed); }, only() { commit(0); },
  pgdn() { turnTo(side().i + 1); }, pgup() { turnTo(side().i - 1); }, orig() { pg.orig = !pg.orig; turnTo(pg.orig ? 0 : pg.now.i); },
  next() { const m = S.m; E.go(S); audio.sfx(S.m !== m ? 'year' : 'page'); armed = -1; act(); },
  calln() { S.at.n = (S.at.n || 0) + 1; if (S.at.n > S.card.rows.length) { S.at.n = S.card.rows.length; S.at.ask = 1; } audio.sfx('tap'); act(); },
  name() { const s = $('name').value.trim(); if (IDS.some((k) => CAST[k].name === s || CAST[k].short === s) || s === '师父') { $('nmw').textContent = `册子上已经有个${s}了，换一个。`; $('nmw').hidden = false; return; } E.setName(S, s); audio.sfx('seal'); act(); knocks(); },
  skip() { E.skip(S, ls.get(META)?.name); audio.sfx('page'); act(); },
  keep() {
    if (bye || held.length !== S.card.lamps.length - 1) return; const k = held.slice(); bye = 1; audio.sfx('fail');
    for (const b of document.querySelectorAll('.lamp')) if (!k.includes(+b.dataset.lamp)) b.classList.add('out');
    setTimeout(() => { bye = 0; E.save(S, k); begin(); act(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1300);
  },
  back() { E.again(S); begin(); audio.sfx('year'); act(); }, late() { E.again(S, 1); begin(); audio.sfx('page'); act(); },
  callall() { S.at.n = S.card.rows.length; S.at.ask = 1; audio.sfx('page'); act(); }, 
  anew(b) { if (S.card.again && !b.dataset.sure) { b.dataset.sure = '1'; b.innerHTML = '再点一下<small>这一局就翻过去了</small>'; return audio.sfx('arm'); } audio.sfx('seal'); fresh(); },
  shut, sound() { audio.cycle(); sheet('menu'); }, home() { shut(); titleShow(); },
};
document.addEventListener('click', (e) => {
  audio.unlock?.(); if (baby(e) && e.target.closest('#foot, .tap')) return; const b = e.target.closest('button'); if (e.target.id === 'sheet') return shut(); if (!b || b.disabled) return; const d = b.dataset;
  if (d.sheet) { const tk = d.sheet === 'ros' ? 'ros' : d.sheet.startsWith('v-') ? 'val' : ''; if (tk) ls.set('zm3.tip', { ...ls.get('zm3.tip'), [tk]: 1 }); audio.sfx('open'); return sheet(d.sheet); }
  if (d.cross) { E.cross(S, d.cross); audio.sfx('arm'); save(); const w = $('sheet').querySelector('.box'), y = w.scrollTop; sheet('ros'); const x = $('sheet').querySelector('.box'); x.style.animation = 'none'; x.scrollTop = y; $('sheet').querySelector(`[data-cross="${d.cross}"]`)?.focus({ preventScroll: true }); return; }
  if (d.act) return ACT[d.act]?.(b);
  if (d.lamp) return hold(+d.lamp);
  if (d.plan) { const w = S.card.rows.find((r) => r.id === d.plan); E.setPlan(S, d.plan, (w.pick + 1) % w.opts.length); audio.sfx('tap'); save(); const y = $('view').scrollTop; $('view').innerHTML = planHTML(view()).replace('card in', 'card'); more(); $('view').scrollTop = y; return; }
  if (d.opt != null) { const i = +d.opt; if (armed === i) return commit(i); armed = i; audio.sfx('arm'); for (const x of document.querySelectorAll('.opt')) x.classList.toggle('on', +x.dataset.opt === i); const st = document.querySelector('.stampb'); if (st) st.disabled = false; b.scrollIntoView({ block: 'nearest' }); atEnd(); return; } // 点开的那一条多出一行字，别叫底下那条遮住
  if (d.sug) { $('name').value = d.sug; $('nmw').hidden = true; audio.sfx('tap'); }
});
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return; // 拼音还没有上屏
  const go = e.key === 'Enter' || e.key === ' ', on = document.activeElement?.tagName === 'BUTTON'; if (e.repeat && (go || /^[1-9]$/.test(e.key))) return e.preventDefault(); // 按住不放，只算一下
  if (e.key === 'Escape') return shut(); if (/INPUT/.test(document.activeElement?.tagName)) { if (e.key === 'Enter') document.querySelector('#foot .go')?.click(); return; }
  if ($('sheet').hidden && !$('black').hidden && S?.card.t !== 'lamps' && go && !on) { e.preventDefault(); return $('black').querySelector('.go')?.click(); }
  if (!$('sheet').hidden) return; if (!$('black').hidden && /^[1-3]$/.test(e.key)) return document.querySelector(`.lamp[data-lamp="${e.key - 1}"]`)?.click();
  if (e.key === 'Enter' && !on && !$('black').hidden && S?.card.t === 'lamps') return document.querySelector('[data-act="keep"]:not(:disabled)')?.click();
  if ($('play').hidden) return;
  if (/^[1-9]$/.test(e.key)) return document.querySelector(`.opt[data-opt="${e.key - 1}"]:not(:disabled)`)?.click();
  if (e.key === 'Enter' && !on) (document.querySelector('.opt.on') || document.querySelector('#foot .go'))?.click();
});
const saved = () => { try { const s = ls.get(SAVE); return s?.v === 1 && s.at?.k && s.card ? E.renew(s) : null; } catch { return null; } }; // 上一回没玩完的
function titleShow() {
  show('title'); const old = saved(), over = old?.card?.t === 'end', m = ls.get(META) || {}; audio.music('title');
  const st = $('start'), ag = $('again'); st.disabled = false; st.textContent = !old ? '开始' : over ? '再来一局' : '接着玩'; ag.hidden = !old; ag.textContent = over ? '回到上一局的结局' : '从头来过'; ag.dataset.sure = '';
  $('alb').hidden = !m.games; $('alb').textContent = `看过的结局 ${Object.keys(m.ends || {}).length}/${T.ENDS.length}`;
  const go = () => { S = old; begin(); render(); };
  st.onclick = () => { audio.unlock?.(); audio.sfx('seal'); if (old && !over) go(); else fresh(); };
  ag.onclick = () => { if (over) return go(); if (ag.dataset.sure) return fresh(); ag.dataset.sure = '1'; ag.textContent = '再点一下，这一局就没了'; };
}
// 试玩页换新版的时候，浏览器会自己刷新：正在玩的接着玩，写到一半的字也还在
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ on: !$('play').hidden || !$('black').hidden, sum, name: $('name')?.value || '' }));
const boot = (d) => { titleShow(); const old = saved(); if (d?.on && old) { S = old; begin(); sum = !!d.sum; render(); if (d.name && $('name')) $('name').value = d.name; } };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (/[?&]debug/.test(location.search)) window.__zm = { E, get S() { return S; }, set S(v) { S = v; begin(); save(); render(); }, render };
