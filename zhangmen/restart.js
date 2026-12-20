// 标题页“重新开始”：清掉这一脉的局内存档（zhangmen.* 开头的键），从第一代重新开山。
// 图鉴记录（qingya.* 开头：人物志、百物志、画录）和声音设置（zhangmen-sound）都留着。
const isSave = (k) => /^zhangmen\./.test(k);
const saveKeys = () => {
  try { return Object.keys(localStorage).filter(isSave); } catch { return []; }
};

const button = document.querySelector('#title .qy-restart');
const screen = document.getElementById('title');

if (button && screen && typeof HTMLDialogElement === 'function') {
  const d = document.createElement('dialog');
  d.className = 'qy-restart-dlg';
  d.setAttribute('aria-labelledby', 'qy-restart-h');
  d.innerHTML = `<h2 id="qy-restart-h">重新开始？</h2>
    <p>这一脉的掌门、门史、弟子都会清掉。</p>
    <p>从第一代重新开山。</p>
    <p class="keep">图鉴里见过的人和物会留着。</p>
    <div class="row"><button type="button" class="yes">清掉，重新开始</button><button type="button" class="no" autofocus>算了</button></div>`;
  // 主界面监听数字键、回车，弹窗里按键不能漏出去
  d.addEventListener('keydown', (e) => e.stopPropagation());
  d.querySelector('.no').onclick = () => d.close();
  d.querySelector('.yes').onclick = () => {
    for (const k of saveKeys()) { try { localStorage.removeItem(k); } catch {} }
    location.reload();
  };
  document.body.append(d);

  const refresh = () => { button.hidden = !saveKeys().length; };
  button.onclick = () => d.showModal();
  refresh();
  // 回到标题页时（比如一代结束后）重新看一眼有没有存档
  new MutationObserver(refresh).observe(screen, { attributes: true, attributeFilter: ['hidden'] });
}
