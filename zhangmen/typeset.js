// 正文排版：把一段纯文字排成 HTML。
//   typeset(text, kind, opts) → HTML 字符串（已转义，可直接塞进 innerHTML）
//   kind：'card' 要事正文 | 'after' 后果 | 'chore' 庶务 | 'book' 门史/列传 | 'letter' 书信 | 'plain' 只转义加粗
//   opts.seen：Set，跨几段共用“已加粗过的名字”（连场几页用同一个，名字只在第一次出现时加粗）
//   opts.fade：true 时每句带淡入（后果默认开；外层加 .ts-all 立刻全出）
//   opts.tail：false 时后果不拆末句（分页后果的前几页）
// 做的事：引号对白另起一行（“钱伯说：”这种说话人一起放那行）；人名、地名、门派、宝物第一次出现加粗；
// 后果的最后一句单独成段（.ts-tail）；要事、后果、庶务的叙述一句一行（.ts-ln）。原文不改。
// 名单：从 cards.js / content.js / chores.js 的 who、接班人、外门弟子名、山下百姓名里自动收，
// 再加正文里扫出来的门派、地名，和下面 EXTRA_NAMES；NOT_NAMES 里的永远不加粗。
import { CARDS, HEIRS, OUTER } from './cards.js';
import { AFTER, EXTRA } from './content.js';
import { CHORES, FOLK } from './chores.js';

// 手工加：自动收不到的宝物、地名、人名
export const EXTRA_NAMES = [
  '护心丹', '养气丹', '破境丹', '回春丹', '续命丹', '筑基丹', '镇山剑',
  '钱禄', '周账房', '青禾', '孟三斤', '庞守一', '李瘸子', '崔明远', '郑大牛', '邵青山', '何七', '雷五', '蔺伯', '柳根', '严守拙', '铁嘴张', '瞎子柳', '血衣客', '青崖子', '阳和真人', '狐女',
  '松溪剑派', '黑松岭', '黑风岭', '柳溪镇', '断龙谷', '红叶谷', '落霞谷', '黑水河',
];
// 手工删：称呼、常用词、自家门派（满篇都是，加粗了反而乱）
export const NOT_NAMES = [
  '掌门', '老掌门', '新掌门', '师父', '师兄', '师姐', '师弟', '师妹', '小师妹', '大师兄', '长老', '执事', '弟子',
  '青崖派', '青崖', '青崖门', '青崖帮', '青崖教', '外门', '内门', '山门', '同门', '仙门', '入门', '法门', '门主', '宗主', '盟主', '观主', '谷主',
  '胡商', '天雷', '心魔', '外魔', '老祖', '祖师', '使者', '信使', '散修', '少年', '少东家', '少掌柜', '少庄主',
  '小弟子', '小道童', '老弟子', '老执事', '老里正', '小门派', '道观', '连祖宗', '拿祖宗', '卖祖宗',
  '另立门', '罚抄门', '古法门', '兄弟门', '茶馆门', '赌坊门', '县令派', '座道观', '十遍门', '钱归门', '先替门',
  '藏经阁', '讲经阁', '小满月', '任知州', '任县令', '周老', '三家小门派', '东西两村', '山下七村', '山门口', '山下', '后山', '后殿', '山道', '山长',
  '王府', '钱庄', '通判', '马帮', '钟楼', '马厩', '牛棚', '县衙门', '县城门', '经阁门', '绸缎庄',
];

const NOT = new Set(NOT_NAMES);
const SURNAMES = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏窦章云苏潘葛范彭郎鲁韦昌马苗方俞任袁柳鲍史唐费廉岑薛雷贺倪汤殷罗毕郝邬安傅齐康伍余顾孟黄穆萧尹姚邵汪祁毛狄米贝臧宋庞熊纪舒屈项祝董梁杜阮蓝闵季贾路娄江童颜郭梅盛林钟徐邱骆高夏蔡田樊胡凌霍虞万柯卢莫解丁宣邓郁单杭洪包左石崔龚程邢裴陆荣翁荀惠甄曲封储靳焦侯班秋仲伊宫宁仇甘厉祖武符刘景詹龙叶幸司黎溥印白怀蒲邰鄂索赖卓蔺屠蒙池乔阴胥苍闻莘党翟谭贡劳姬申扶冉宰郦雍桑桂濮牛寿边燕冀浦尚农温晏柴瞿阎古易慎廖庾衡步耿满弘匡寇禄阙欧沃蔚巩聂晁勾敖融冷辛阚简饶曾沙鞠丰巢关蒯查荆红游竺权盖桓苟邝';
// 带这些字的多半是称呼、职务，不是名字
const ROLE = /弟子|执事|管事|长老|师|掌门|使|里正|道童|童|教习|门主|宗主|观主|谷主|堂|房|场|阁|院|劫|魔|雷|声音|祖|会|们|家书|旧信|一封|自己|朝廷/;
// 职务 + 名字：“观主吕清晏”“大弟子闻素”“杂役老耿”
const ROLE_PREFIX = /^(观主|保长|大弟子|二弟子|谷主|少年|长老|瘸腿汉子|老卒|杂役|牙婆|老弟子|弟子|外门弟子|灶房的|瞎子柳的)/;
const PLACE = /^[\u4e00-\u9fa5]{2,4}(宗|派|观|盟|谷|寺|庵|帮|门|庄|镇|村|屯|寨|岭)$/;

const isPerson = (t) => {
  if (t.length < 2 || t.length > 3 || ROLE.test(t)) return false;
  if (/^[阿小老][\u4e00-\u9fa5]{1,2}$/.test(t)) return true;
  return SURNAMES.includes(t[0]);
};

let NAMES = null, RE = null;
const add = (set, t) => { if (t && t.length >= 2 && !NOT.has(t)) set.add(t); };

// 收名单。返回数组（长的在前）。
export function buildNames() {
  if (NAMES) return NAMES;
  const set = new Set();
  // 有名有姓的人
  for (const h of Object.values(HEIRS)) add(set, h.name);
  for (const s of OUTER.surnames) for (const g of OUTER.given) add(set, s + g);
  for (const f of FOLK) add(set, f);
  // 卡上、庶务上的 who：“钱伯 · 账房”“观主吕清晏”“天衍宗”
  for (const c of [...CARDS, ...EXTRA, ...CHORES]) {
    if (!c || typeof c.who !== 'string') continue;
    for (let t of c.who.split(/\s*[·・]\s*|\s+/)) {
      t = t.trim();
      if (!t || t.includes('的') && !ROLE_PREFIX.test(t)) continue;
      const m = t.match(ROLE_PREFIX);
      if (m && t.length > m[0].length) t = t.slice(m[0].length);
      if (isPerson(t) || (PLACE.test(t) && !t.includes('的'))) add(set, t);
    }
  }
  // 正文里扫门派、地名：两个字的名号 + 宗派观盟谷寺庵帮庄岭镇，出现三次以上
  const STOP = new Set('的了在是有不们上下里你我他她它这那一二三两几个说把给到从被让和与跟对向往着过就都也还又再才只全各每本别贵同小大老新外内山关开出进入回去来站坐跪守扫蹲推敲扇条家人天年事子之其所为以而或若如何谁么房堂场楼室铺院口边头前后中间请求见当问叫看道要得等怕听修声谢找示连比传今任代位派掌'.split(''));
  const strs = [];
  const walk = (o) => { if (typeof o === 'string') strs.push(o); else if (o && typeof o === 'object') for (const v of Object.values(o)) walk(v); };
  walk(CARDS); walk(AFTER); walk(EXTRA); walk(CHORES);
  const all = strs.join('\n');
  const cnt = new Map();
  for (const x of all.matchAll(/([\u4e00-\u9fa5])([\u4e00-\u9fa5])(宗|派|观|盟|谷|寺|庵|帮|门|庄|岭|镇)/g)) {
    if (STOP.has(x[1]) || STOP.has(x[2])) continue;
    cnt.set(x[0], (cnt.get(x[0]) || 0) + 1);
  }
  const scanned = new Set();
  for (const [k, n] of cnt) if (n >= 3 && !set.has(k)) { scanned.add(k); add(set, k); }
  // 姓 + 称呼：“胡掌柜”“孙县令”“王老汉”，出现两次以上
  const TITLE = '掌柜|县令|镖头|员外|东家|老汉|婆婆|大娘|大嫂|寡妇|秀才|郎中|货郎|管事|里正|账房|铁匠|木匠|屠户|老爷|捕头|知州|知县|县丞|镇长|村长|猎户|樵夫|药农|艄公|道长|长老|师傅';
  const tc = new Map();
  for (const x of all.matchAll(new RegExp(`[${SURNAMES}](?:${TITLE})`, 'g'))) tc.set(x[0], (tc.get(x[0]) || 0) + 1);
  for (const [k, n] of tc) if (n >= 1) add(set, k);
  // 书名
  for (const x of all.matchAll(/《[^》\n]{1,12}》/g)) add(set, x[0]);
  for (const t of EXTRA_NAMES) add(set, t);
  // 列传里称呼这一代掌门：开山祖师、第二代掌门……
  add(set, '开山祖师');
  for (const n of '一二三四五六七八九十') add(set, `第${n}代掌门`);
  // 被更长的名字包住的去掉（“邙剑宗”在“北邙剑宗”里）
  const list = [...set];
  NAMES = list.filter((t) => !(scanned.has(t) && list.some((u) => u.length > t.length && u.includes(t))))
    .sort((a, b) => b.length - a.length);
  RE = new RegExp(NAMES.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return NAMES;
}

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 转义 + 名字第一次出现加粗
function mark(s, seen) {
  buildNames();
  let out = '', i = 0;
  RE.lastIndex = 0;
  for (const m of s.matchAll(RE)) {
    out += esc(s.slice(i, m.index));
    // “一张三十年前”“胡老七十七岁”：带数字的名字，前面是“一”或后面跟着数目、量词，就不是名字
    const numy = /[一二三四五六七八九十]$/.test(m[0]) && (/[一二三四五六七八九十百千万两个张丈尺斤年天岁里块文成]/.test(s[m.index + m[0].length] || '') || s[m.index - 1] === '一');
    if (numy || seen.has(m[0])) out += esc(m[0]);
    else { seen.add(m[0]); out += `<b class="nm">${esc(m[0])}</b>`; }
    i = m.index + m[0].length;
  }
  return out + esc(s.slice(i));
}

const END = /[。！？!?…]/;
const BOUND = /[。！？!?…；;\n”」]/;

// 一段拆成行：{ say: bool, lead: '钱伯说：', text }
function lines(p) {
  const out = [];
  let nar = '', i = 0;
  const flush = () => { if (nar.trim()) out.push({ say: false, text: nar.trim() }); nar = ''; };
  while (i < p.length) {
    const q = p.indexOf('“', i);
    if (q < 0) { nar += p.slice(i); break; }
    const e = p.indexOf('”', q + 1);
    if (e < 0) { nar += p.slice(i); break; }
    const body = p.slice(q + 1, e);
    const before = p.slice(i, q);
    // 冒号，或“又说，”“笑道，”这种：引号里是这人说的话
    const colon = /[：:]\s*$/.test(before) || /(说|道|问|答|笑|喊|叫|骂|嘱咐|念叨|吩咐)[，,]?\s*$/.test(nar + before);
    const atStart = !before.trim() ? (!nar.trim() || BOUND.test(nar.trim().slice(-1))) : BOUND.test(before.trim().slice(-1));
    const say = colon || (atStart && body.length >= 2 && /[。！？!?…，、—～~]$/.test(body));
    if (!say) { nar += p.slice(i, e + 1); i = e + 1; continue; }
    // 说话人：冒号前面这一句
    let lead = '';
    if (colon) {
      const pre = nar + before;
      let k = pre.length - 1;
      while (k >= 0 && !BOUND.test(pre[k])) k--;
      // 说话人从句太长（超过二十字）就留在叙述里，只把冒号后的话另起
      if (pre.length - 1 - k <= 20) { lead = pre.slice(k + 1); nar = pre.slice(0, k + 1); }
      else { nar = pre; }
    } else nar += before;
    flush();
    let end = e + 1;
    // “走吧，”他说，“天黑了。”——话没说完，接着带到下一句
    if (/[，、：:]$/.test(body)) {
      let j = end, inq = false;
      while (j < p.length) {
        const ch = p[j];
        if (ch === '“') inq = true;
        else if (ch === '”') { inq = false; if (END.test(p[j - 1])) { j++; break; } }
        else if (!inq && END.test(ch)) { j++; break; }
        j++;
      }
      end = Math.min(j, p.length);
    }
    while (end < p.length && /[。！？!?…]/.test(p[end])) end++;
    // 引号后紧跟的短尾巴（“青崖还在。”让信使原样带回去。）跟着这行，不单成一段
    const tail = p.slice(end).match(/^[^。！？!?…“，,\n]{1,10}[。！？!?]/);
    if (tail && lead) end += tail[0].length;
    out.push({ say: true, lead: lead.trimStart(), text: p.slice(q, end) });
    i = end;
  }
  flush();
  return out;
}

// 叙述拆句（保留标点；句末的引号跟着前一句）
const sentences = (t) => t.match(/[^。！？!?…]+(?:[。！？!?]+|…+)[”’」』）)]*|[^。！？!?…]+$/g) || [t];

export function typeset(text, kind = 'card', opts = {}) {
  const seen = opts.seen || new Set();
  const fade = opts.fade ?? false; // 作者 2026-12-17：字一下全出，不要逐句淡入
  const raw = String(text ?? '').replace(/\r/g, '').trim();
  if (kind === 'plain') return mark(raw, seen);
  const paras = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  // 书信、门史列传不拆对白：引的话照原样留在句子里
  const blocks = paras.map((p) => (kind === 'letter' || kind === 'book' ? [{ say: false, text: p }] : lines(p)));
  // 后果：最后一句单独成段
  if (kind === 'after' && opts.tail !== false) {
    const last = blocks[blocks.length - 1];
    const tl = last && last[last.length - 1];
    const many = blocks.length > 1 || (last && last.length > 1);
    if (tl && !tl.say) {
      const ss = sentences(tl.text);
      if (ss.length > 1) { tl.text = ss.slice(0, -1).join(''); blocks.push([{ say: false, tail: true, text: ss[ss.length - 1] }]); }
      else if (many) { last.pop(); if (!last.length) blocks.pop(); blocks.push([{ say: false, tail: true, text: tl.text }]); }
    } else if (tl && many) tl.tail = true;
  }
  // 作者 2026-12-20：“很多话不用先写一段，一句一句这样写，大家看得清楚一些。”要事、后果、庶务的叙述一句一行；书信、门史照旧成段
  const byLine = kind === 'card' || kind === 'after' || kind === 'chore';
  let n = 0;
  // 对白、末句整行一起淡入（连左边那道线）；叙述逐句
  const line = () => fade ? ` ts-s" style="--i:${n++}"` : '"';
  const unit = (html) => fade ? `<span class="ts-s" style="--i:${n++}">${html}</span>` : html;
  const html = blocks.map((ls) => {
    // 一段里连着的叙述放一个 <p>，对白各占一行
    let out = '', buf = [];
    const flushP = () => { if (buf.length) out += `<p class="ts-p">${buf.join('')}</p>`; buf = []; };
    for (const l of ls) {
      if (l.say) {
        flushP();
        const body = (l.lead ? `<span class="ts-lead">${mark(l.lead, seen)}</span>` : '') + mark(l.text, seen);
        out += `<p class="ts-say${l.tail ? ' ts-tail' : ''}${line()}>${body}</p>`;
      } else if (l.tail) {
        flushP();
        out += `<p class="ts-tail${line()}>${mark(l.text, seen)}</p>`;
      } else buf.push(...sentences(l.text).map((s) => (byLine ? `<span class="ts-ln">${unit(mark(s, seen))}</span>` : unit(mark(s, seen)))));
    }
    flushP();
    return out;
  }).join('');
  return `<div class="ts ts-${kind}${fade ? ' ts-fade' : ''}">${html}</div>`;
}
