// Seeded RNG (mulberry32). All engine randomness goes through this.
export function createRng(seed, state) {
  let s = (state === undefined ? seed : state) >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  const pick = (arr) => arr[int(0, arr.length - 1)];
  const weighted = (items, weightFn) => {
    const ws = items.map((it) => Math.max(0, weightFn(it)));
    const total = ws.reduce((a, b) => a + b, 0);
    if (!(total > 0)) return null;
    let r = next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= ws[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  };
  return { next, int, pick, weighted, getState: () => s };
}
