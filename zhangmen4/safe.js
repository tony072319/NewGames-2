// 浏览器不让存东西（拦下所有 Cookie、有的无痕窗口）时，一碰 localStorage 就报错，连“开始”都按不动。
// 换一个只记在内存里的替身：能玩，关掉就没了。main.js 头一个引它，要赶在别的文件前头。
try { localStorage.getItem('qykuai.v1'); } catch (e) {
  const m = new Map();
  Object.defineProperty(window, 'localStorage', { configurable: true, value: {
    getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; },
  } });
}
