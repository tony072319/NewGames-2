import { scrolls } from './scroll.js';
// 展画只读当前帖子的图，不接触存档、选项和落印逻辑。
const dialog = document.createElement('dialog');
dialog.className = 'qy-viewer';
dialog.setAttribute('aria-labelledby', 'qy-name');
dialog.innerHTML = `
  <header><h2 id="qy-name"></h2><button type="button" autofocus>收卷</button></header>
  <div class="qy-scroll" tabindex="0" role="region" aria-label="画面，放大后可滚动"><img alt=""></div>
  <footer><button type="button" data-layer="0">画境</button><button type="button" data-layer="1">人物</button>
    <button type="button" class="qy-zoom" aria-pressed="false">放大</button></footer>`;

const title = dialog.querySelector('h2');
const stage = dialog.querySelector('.qy-scroll');
const image = stage.querySelector('img');
const zoom = dialog.querySelector('.qy-zoom');
const tabs = [...dialog.querySelectorAll('[data-layer]')];
let opener, pictures, index;

function setZoom(large) {
  stage.classList.toggle('qy-large', large);
  zoom.textContent = large ? '还原' : '放大';
  zoom.setAttribute('aria-pressed', String(large));
  stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
}

function showLayer(i) {
  index = i;
  tabs.forEach((tab, j) => {
    tab.hidden = !pictures[j];
    tab.setAttribute('aria-pressed', String(i === j));
  });
  image.alt = title.textContent + ' · ' + tabs[i].textContent;
  image.src = pictures[i].currentSrc || pictures[i].src;
  stage.classList.toggle('qy-portrait', i === 1);
  setZoom(false);
}

tabs.forEach((tab, i) => tab.addEventListener('click', () => showLayer(i)));
zoom.addEventListener('click', () => setZoom(!stage.classList.contains('qy-large')));
image.addEventListener('click', () => zoom.click());
dialog.querySelector('header button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  pictures = opener = null;
  image.removeAttribute('src');
});
dialog.addEventListener('keydown', e => {
  // 主界面也监听数字、回车和方向键，观画时不能触发批语。
  e.stopPropagation();
  if (['ArrowLeft', 'ArrowRight'].includes(e.key) && pictures[1 - index] && !stage.classList.contains('qy-large')) {
    e.preventDefault();
    showLayer(1 - index);
  }
});

function bind(figure) {
  if (figure.querySelector('.qy-open')) return;
  if (figure.dataset.plate) collect(figure.dataset.plate);
  const sources = [figure.querySelector('.sc'), figure.querySelector('.fc')];
  if (!sources.some(Boolean)) return;
  const who = figure.closest('.card')?.querySelector('.who')?.cloneNode(true);
  who?.querySelectorAll('button,.tg').forEach(node => node.remove());
  const caption = figure.dataset.caption || who?.textContent.trim() || '青崖画卷';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'qy-open';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', '展画 · ' + caption);
  button.innerHTML = '<span>展画</span>';
  if (figure.dataset.plate) button.firstChild.textContent = '展画 · ' + caption.split(' · ').pop();
  button.addEventListener('keydown', e => e.stopPropagation());
  button.addEventListener('click', e => {
    e.stopPropagation();
    opener = button;
    pictures = sources;
    title.textContent = caption;
    dialog.showModal();
    showLayer(sources[0] ? 0 : 1);
  });
  figure.append(button);
}

const play = document.getElementById('play');
if (play && typeof dialog.showModal === 'function') {
  document.body.append(dialog);
  const attach = () => play.querySelectorAll('.card .ill').forEach(bind);
  queueMicrotask(attach);
  new MutationObserver(attach).observe(play, { childList: true, subtree: true });
}

// 画录只记已打开过的帖子。进度与游戏存档分开，隐私模式下可在本次会话浏览。
const storageKey = 'qingya.scrolls.v1';
const found = new Set();
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(ids)) for (const s of scrolls) if (ids.includes(s.id)) found.add(s.id);
} catch {}
const book = document.createElement('dialog');
book.className = 'qy-viewer qy-booklet';
book.setAttribute('aria-label','青崖画录');
book.innerHTML = '<header><h2>青崖画录</h2><button type="button" autofocus>合册</button></header><div class="qy-leaves"></div>';
book.querySelector('button').onclick = () => book.close();
book.addEventListener('keydown', e=>e.stopPropagation());
const entries = document.querySelectorAll('.qy-book');
function refresh() {
  entries.forEach(b=>{ b.textContent = '青崖画录 · ' + found.size + ' / ' + scrolls.length; });
}
function collect(id) {
  if (found.has(id)) return;
  found.add(id);
  refresh();
  try { localStorage.setItem(storageKey,JSON.stringify([...found])); } catch {}
}
function browse() {
  const pages = book.querySelector('.qy-leaves');
  pages.textContent = '';
  const tip = document.createElement('p');
  tip.className = 'qy-tip';
  const who = [...new Set(scrolls.map(x=>String(x.series).split(/\s*[·・]\s*/)[0]))].filter(Boolean);
  tip.textContent = found.size
    ? '亲自打开绘有专画的要事，即可收入画录。不同抉择会遇见不同画面。'
    : '画录还是空的。' + who.slice(0,4).join('、') + (who.length > 4 ? '等人' : '') + '的要事里有专画；案头来了他们的帖子，亲自打开，画就收进这里。不同抉择会遇见不同画面。';
  pages.append(tip);
  for (const series of new Set(scrolls.map(x=>x.series))) {
    const set = scrolls.filter(x=>x.series===series);
    const seen = set.filter(x=>found.has(x.id));
    const heading = document.createElement('h3');
    heading.textContent = series + '　' + (seen.length === set.length ? '已集齐 ' : '') + seen.length + ' / ' + set.length;
    const row = document.createElement('div');
    pages.append(heading,row);
    for (const s of set) {
      if (!found.has(s.id)) {
        const tile = document.createElement('span');
        tile.className = 'qy-lock';
        tile.textContent = '未得';
        row.append(tile);
        continue;
      }
      const card = document.createElement('button');
      const img = new Image();
      img.src = s.src; img.alt = '';
      card.append(img,s.title);
      card.onclick = () => {
        opener = card;
        pictures = [img,null];
        title.textContent = series + ' · ' + s.title;
        dialog.showModal(); showLayer(0);
      };
      row.append(card);
    }
  }
  book.showModal();
  pages.scrollTop = 0;
}
if (typeof book.showModal === 'function') {
  document.body.append(book);
  refresh();
  entries.forEach(b=>{b.hidden=false;b.onclick=browse;});
}
