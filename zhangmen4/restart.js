// 标题页“重新开始”：只清快版自己的存档，原版的、图鉴的、声音设置都不动。
const KEY = 'qykuai.v1';
const has = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
const button = document.querySelector('#title .qy-restart'), screen = document.getElementById('title');
if (button && screen && typeof HTMLDialogElement === 'function') {
  const d = document.createElement('dialog');
  d.className = 'qy-restart-dlg';
  d.setAttribute('aria-labelledby', 'qy-restart-h');
  d.innerHTML = `<h2 id="qy-restart-h">重新开始？</h2>
    <p>这一脉的掌门、宝贝、席次都会清掉，从第一代重新开山。</p>
    <p class="keep">图鉴里见过的人和物会留着。</p>
    <div class="row"><button type="button" class="yes">清掉，重新开始</button><button type="button" class="no" autofocus>算了</button></div>`;
  d.addEventListener('keydown', (e) => e.stopPropagation()); // 主界面监听数字键、回车，弹窗里按键不能漏出去
  d.querySelector('.no').onclick = () => d.close();
  d.querySelector('.yes').onclick = () => { try { localStorage.removeItem(KEY); } catch {} location.reload(); };
  document.body.append(d);
  const refresh = () => { button.hidden = !has(); };
  button.onclick = () => d.showModal();
  refresh();
  new MutationObserver(refresh).observe(screen, { attributes: true, attributeFilter: ['hidden'] });
}
