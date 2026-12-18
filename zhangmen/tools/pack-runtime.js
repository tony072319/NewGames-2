// 运行时（tools/pack.mjs 把它拼在 PK_INDEX 后面写成 pack.js，发布版在所有模块之前载入）。
// 代码里照常写 art/xxx.webp；凡是进了包的路径，这里在写进页面的那一刻换成包里的图。
// 拦的地方：img.src、setAttribute('src')、innerHTML / insertAdjacentHTML 里的 src="…"、fetch（音效）。
(function () {
  'use strict';
  var IDX = PK_INDEX;
  var base = document.baseURI;
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var MIME = { webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', png: 'image/png', jpg: 'image/jpeg' };
  var byAbs = {};   // 绝对地址 → 路径
  var urlOf = {};   // 路径 → blob: 地址
  var blobOf = {};  // 路径 → Blob（给 fetch 用）
  var absOf = {};   // blob: 地址 → 原来的绝对地址（读 img.src 时还给代码原样）
  var failed = {};  // 包载入失败：退回原路径
  var waits = {};
  for (var p in IDX) byAbs[new URL(p, base).href] = p;

  function keyOf(v) {
    if (typeof v !== 'string' || !v || v.slice(0, 5) === 'blob:' || v.slice(0, 5) === 'data:') return null;
    try { return byAbs[new URL(v, base).href] || null; } catch (e) { return null; }
  }
  function ready(p) { return urlOf[p] || (failed[IDX[p]] ? p : null); }

  var F = window.fetch.bind(window);
  function load(name) {
    if (waits[name]) return waits[name];
    waits[name] = F('pk/' + name + '.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        for (var k in d) {
          var s = atob(d[k]), a = new Uint8Array(s.length);
          for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
          var b = new Blob([a], { type: MIME[k.split('.').pop()] || '' });
          var u = URL.createObjectURL(b);
          blobOf[k] = b; urlOf[k] = u; absOf[u] = new URL(k, base).href;
        }
      })
      .catch(function () { failed[name] = 1; })
      .then(flush);
    return waits[name];
  }

  // —— img.src ——
  var proto = HTMLImageElement.prototype;
  var SRC = Object.getOwnPropertyDescriptor(proto, 'src');
  var CUR = Object.getOwnPropertyDescriptor(proto, 'currentSrc');
  var pend = new Set(), roots = new Set();
  function waitingOf(el) { return el.__pk || (el.getAttribute && el.getAttribute('data-pk')) || null; }
  Object.defineProperty(proto, 'src', {
    configurable: true, enumerable: SRC.enumerable,
    get: function () {
      var w = waitingOf(this);
      if (w) return new URL(w, base).href;
      var s = SRC.get.call(this);
      return absOf[s] || s;
    },
    set: function (v) {
      var k = keyOf(v);
      if (this.hasAttribute('data-pk')) this.removeAttribute('data-pk');
      if (!k) { this.__pk = null; SRC.set.call(this, v); return; }
      var r = ready(k);
      if (r) { this.__pk = null; SRC.set.call(this, r); return; }
      this.__pk = k; pend.add(this); SRC.set.call(this, BLANK); load(IDX[k]);
    },
  });
  if (CUR) Object.defineProperty(proto, 'currentSrc', {
    configurable: true, enumerable: CUR.enumerable,
    get: function () { var w = waitingOf(this); return w ? new URL(w, base).href : CUR.get.call(this); },
  });

  var SET = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) {
    if (this instanceof HTMLImageElement && String(n).toLowerCase() === 'src') { this.src = String(v); return; }
    return SET.call(this, n, v);
  };

  // —— innerHTML 里的 src="…" ——
  var RX = /(\ssrc\s*=\s*)(["'])([^"']*)\2/g;
  var waitedHTML = false;
  function rewrite(h) {
    if (typeof h !== 'string' || h.indexOf('src') < 0) return h;
    return h.replace(RX, function (m, a, q, v) {
      var k = keyOf(v.replace(/&amp;/g, '&'));
      if (!k) return m;
      var r = ready(k);
      if (r) return a + q + r + q;
      waitedHTML = true; load(IDX[k]);
      return a + q + BLANK + q + ' data-pk=' + q + k + q;
    });
  }
  var IH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true, enumerable: IH.enumerable,
    get: function () { return IH.get.call(this); },
    set: function (v) {
      waitedHTML = false;
      IH.set.call(this, rewrite(v));
      if (waitedHTML) roots.add(this);
    },
  });
  var IAH = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (pos, h) {
    waitedHTML = false;
    IAH.call(this, pos, rewrite(h));
    if (waitedHTML) roots.add(this.parentNode || this);
  };

  function fix(root) {
    var left = 0;
    root.querySelectorAll('img[data-pk]').forEach(function (img) {
      var r = ready(img.getAttribute('data-pk'));
      if (r) { img.removeAttribute('data-pk'); SRC.set.call(img, r); } else left++;
    });
    return left;
  }
  function flush() {
    pend.forEach(function (el) {
      if (!el.__pk) { pend.delete(el); return; }
      var r = ready(el.__pk);
      if (r) { el.__pk = null; pend.delete(el); SRC.set.call(el, r); }
    });
    roots.forEach(function (root) { if (!fix(root)) roots.delete(root); });
    if (document.documentElement) fix(document);
  }

  // —— fetch（音效走这里）——
  window.fetch = function (input, init) {
    var k = keyOf(typeof input === 'string' ? input : input && input.url);
    if (!k) return F(input, init);
    return load(IDX[k]).then(function () {
      return blobOf[k] ? new Response(blobOf[k], { headers: { 'Content-Type': blobOf[k].type } }) : F(input, init);
    });
  };

  // 图标包很小、开场就用，先要；其余等页面载完再要，免得和游戏代码抢连接。
  // 哪张图先被用到，它那一包会马上要（见上面 load(IDX[k])）。
  if (IDX && Object.keys(IDX).some(function (k) { return IDX[k] === 'svg'; })) load('svg');
  function rest() { var seen = {}; for (var q in IDX) if (!seen[IDX[q]]) { seen[IDX[q]] = 1; load(IDX[q]); } }
  if (document.readyState === 'complete') rest(); else window.addEventListener('load', rest);
})();
