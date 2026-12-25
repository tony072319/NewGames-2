// 图鉴按快版的来。画录、人物志、百物志、祖师堂的代码都是原版的（../zhangmen/），这里只在它们用之前改数据、开出来以后改几个字：
// 一、快版里碰不到的画、人、东西不摆（摆着永远是黑的，凑不齐）。
// 二、宝贝都收进百物志，名字跟箱子里的一样；手里有过，就算见过。
// 三、名册上的人、当过掌门的人、来过案头的人，人物志里算见过。
// 四、几本册子的按钮都叫“合上”，结局的叫法跟快版一样。
// 要排在 vault.js 前头引：它一开张就把四类东西抄成一份。
import { books } from '../zhangmen/books.js';
import { arms } from '../zhangmen/arms.js';
import { meds } from '../zhangmen/meds.js';
import { tokens } from '../zhangmen/tokens.js';
import { relics } from '../zhangmen/relic.js';
import { scrolls } from '../zhangmen/scroll.js';
import { people, encounter } from '../zhangmen/people.js';
import { ENDINGS } from '../zhangmen/cards.js';
import { ENDINGS_K } from './words.js';
import { BAO } from './bao.js';

// 碰不到的（tools/check.mjs 对着牌堆查，多了少了都报）
export const GONE = {
  scrolls: ['lg_teng3', 'lg_chang4a', 'lg_wen3', 'lg_wen4a', 'lg_ji4', 'lg_wen4b', 'lg_wen8', 'lg_ji6b', 'w1_dabi0', 'w1_dabi1a', 'w1_dabi1b', 'w1_dabi2a', 'w1_dabi2b'],
  people: ['邵青山', '灰袍长老', '小蒿'],
  things: ['赤阳草'],
};
const drop = (list, bad) => { for (let i = list.length - 1; i >= 0; i--) if (bad(list[i])) list.splice(i, 1); };
drop(scrolls, (s) => GONE.scrolls.includes(s.id));
drop(people, (p) => GONE.people.includes(p.name));
for (const l of [books, arms, meds, tokens]) drop(l, (o) => GONE.things.includes(o.name));

// 宝贝在百物志里的话：原版写的是另一回事、快版里又没那一回事的，在这儿另写。没写的用原版那句
export const SAY = {
  tuna: '青崖的入门心法，手抄的。前头几页翻烂了，后头几页还是新的。',
  zhentu: '从旧瓦背上拓下来的一张阵图。星位一颗不少，就是没人写过怎么看。',
  shuangdao: '一长一短两把，刀柄缠着红布。原主人打输了押在这儿，说下回来取。',
  luopan: '走到后山那块大青石跟前，针就转个不停。',
  duanjian: '一口断剑躺在红绸里，柄上刻着青崖的字。对手看见它，先想起当年是谁折的。',
  jiansui: '半截红穗子，断口齐整，是叫人一剑削的。弟子们轮着系，上台就不抖了。',
  wuqiao: '刀鞘早丢了，刃口上三处豁子。带着它出门的人，没法慢慢来。',
  huichun: '绿豆色的一颗，倒在手心里是凉的。葛老说，留着，别等用得上的那天才找。',
  yangqi: '葛老搓了一碗，个个有龙眼大。他说当饭吃也行，就是苦。',
  yaoshi: '一把开山门，一把开马厩，还有一把谁也说不清。常顺把它们擦得发亮。',
  baihepai: '白玉镂的一只鹤，翅膀尖已经磨圆了。戴着它上台，两边看客都要伸脖子瞧。',
  yaopai: '红漆牌子，上头刻一柄小剑。掌门关起门来的日子，系着它的人说了算。',
  xingpai: '青玉上嵌着七颗金星。盟里的账房认得这块牌子，分份例的时候手松一些。',
  daozhong: '牛皮纸包着，红绳打了个十字结。一粒也没动过，说是留给灵田的。',
  jiu: '坛口拿山葡萄叶封着，一揭开，半个山门都闻得到。要下山的弟子喝一碗，又多留了一年。',
  ciping: '巴掌高的小瓶，塞子一拔是薄荷味。心里烦的时候，闻一闻。',
  zhong: '钟口只有脸盆大，敲一下，山下三个村子都听得见。',
  cheng: '秤杆是牛骨的，称药不差一钱。山下来卖药草的，都服这杆秤。',
  wadang: '祖师堂檐上掉下来的。泥瓦匠见了它，说这手艺他爷爷教过，工钱好商量。',
  shuangpai: '一对青玉牌，拿红绳系着。一块挂山门，一块挂库房。',
};
const SRC = (id) => `art/${BAO[id].pic}.webp`;
export const things = () => [books, arms, meds, tokens].flat();
for (const id of Object.keys(BAO)) {
  const b = BAO[id];
  let o = things().find((x) => x.src === SRC(id));
  if (!o) { const r = relics[b.pic.split('/')[1]]; tokens.push(o = { src: SRC(id), ids: [...(r?.ids || [])], desc: r?.desc || '' }); } // 滕七、常顺、纪长川留下的三样，原版收在画录里
  o.name = b.name;
  o.ids = [...(id === 'daozhong' ? [] : o.ids || []), `bao:${id}`]; // 那包稻种，原版的帖子里是一包药
  o.desc = `${SAY[id] || o.desc}\n${b.once ? '用处' : '箱子里'}：${(b.sh || b.desc).replace(/。$/, '')}。`;
}
for (const p of people) p.ids = [...p.ids, `met:${p.name}`];
for (const [k, e] of Object.entries(ENDINGS_K)) ENDINGS[k] = { ...ENDINGS[k], ...e }; // 祖师堂按原版的单子查结局叫什么

// 见过了：记在原版那两本册子的存档里（两版共用），编号前头带 bao:、met:，原版不认，也不碍事
export const metBy = (who) => { for (const p of people) if (String(who || '').includes(p.name)) encounter({ id: `met:${p.name}` }); };

// 册子开出来以后：按钮叫法、岁数、引号
if (typeof document !== 'undefined' && document.body && typeof MutationObserver === 'function') {
  const D = '零一二三四五六七八九', cn = (n) => (n < 10 ? D[n] : n < 20 ? `十${n % 10 ? D[n % 10] : ''}` : n < 100 ? `${D[Math.floor(n / 10)]}十${n % 10 ? D[n % 10] : ''}` : String(n));
  const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  // 一张还没收的时候，按钮上不写 0 / 69
  const bare0 = (b) => put(b, b.textContent.replace(/ · 0 \/ \d+$/, ''));
  const tidy = (d) => {
    for (const b of d.querySelectorAll('button')) {
      const t = b.textContent;
      if (/^(合册|合卷|收卷|退出|收画)$/.test(t)) put(b, '合上');
      else if (/ · 收画$/.test(t)) put(b, t.replace(/收画$/, '合上'));
    }
    for (const p of d.querySelectorAll('.qs-seal')) put(p, p.textContent.replace(/「/g, '“').replace(/」/g, '”'));
    for (const p of d.querySelectorAll('.qs-facts')) put(p, p.textContent.replace(/在位 (\d+) 年/, (_, n) => `在位${+n === 2 ? '两' : cn(+n)}年`).replace(/(\d+) 岁/, (_, n) => `${cn(+n)}岁`));
    for (const p of d.querySelectorAll('.qs-life')) put(p, p.textContent.replace(/\d+/g, (n) => cn(+n)));
    const l = d.querySelector('.rw-list'); if (l && !l.children.length) put(l, l.textContent.replace(/^还未相遇.*/, '还没见过谁。').replace(/^没有找到.*/, '没有这个人。'));
    for (const s of d.querySelectorAll('article small')) if (s.textContent === '剧情中见过') put(s, '见过');
  };
  for (const b of document.querySelectorAll('.qy-book')) { bare0(b); new MutationObserver(() => bare0(b)).observe(b, { childList: true, subtree: true, characterData: true }); }
  const BOOKS = '.qy-viewer,.rw-book,.rw-full,.qy-atlasbook,.ja-full,.qy-shrine-dialog';
  new MutationObserver((L) => {
    for (const r of L) for (const n of r.addedNodes) if (n.nodeType === 1 && n.matches(BOOKS)) { tidy(n); new MutationObserver(() => tidy(n)).observe(n, { childList: true, subtree: true, characterData: true }); }
  }).observe(document.body, { childList: true });
}
