// Pictures and code-drawn ink scenes. Every picture has a drawn scene underneath it,
// so a missing or broken image file falls back to ink instead of an empty frame.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let ART = { title: null, chapters: {}, places: {} };
export function setArt(art) {
  ART = { title: art?.title ?? null, chapters: art?.chapters ?? {}, places: art?.places ?? {} };
}
const usable = (a) => (a && typeof a.src === 'string' && a.src ? a : null);
export const titleArt = () => usable(ART.title);
export const chapterArt = (n) => usable(ART.chapters?.[String(n)]);
export const placeArt = (id) => usable(ART.places?.[id]);

// A brushy edge for ink shapes: turbulence pushes the outline about a little.
const brush = (id, scale = 3, freq = 0.035) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const svg = (name, body, defs = '') => `<svg class="ink-scene scene-${name}" viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>${brush(`br-${name}`)}<linearGradient id="mist-${name}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.46" class="mist-0"/><stop offset="0.72" class="mist-1"/></linearGradient>${defs}</defs>
  <g filter="url(#br-${name})">${body}</g></svg>`;

// Ink tones: t1 faintest .. t4 darkest. Colours come from CSS so dark mode works.
const SCENES = {
  // 少年: a willow by the water and a few village roofs.
  1: () => svg('1', `
    <path class="t1" d="M0 96 Q60 70 120 88 T250 76 Q300 66 360 84 V160 H0Z"/>
    <rect class="mist" x="-20" y="0" width="400" height="175" fill="url(#mist-1)"/>
    <g class="t3">
      <path d="M170 118 l18 -12 l18 12 z M174 118 h28 v14 h-28z"/>
      <path d="M212 122 l14 -9 l14 9 z M215 122 h22 v11 h-22z"/>
      <path d="M244 116 l20 -13 l20 13 z M248 116 h32 v16 h-32z"/>
    </g>
    <path class="t2" d="M0 132 Q90 124 180 134 T360 130 V160 H0Z"/>
    <path class="water" d="M30 146 h60 M120 150 h40 M210 145 h70 M300 151 h36"/>
    <g class="t4">
      <path d="M58 160 C66 140 70 118 68 96 C66 78 70 60 78 42 C80 58 78 74 81 92 C84 116 82 140 92 160Z"/><path d="M70 100 C60 94 54 86 52 78 M80 80 C88 74 94 66 96 58" fill="none" stroke="currentColor" class="twig"/>
    </g>
    <g class="willow">
      <path d="M80 42 C100 50 110 80 108 120"/><path d="M78 44 C96 60 100 90 96 128"/>
      <path d="M76 46 C88 70 90 96 86 118"/><path d="M72 46 C60 70 56 96 58 124"/>
      <path d="M70 44 C50 62 44 88 44 112"/><path d="M74 42 C66 66 68 96 70 132"/>
      <path d="M82 40 C112 44 128 72 130 104"/><path d="M68 42 C44 50 32 76 30 100"/>
    </g>`),
  // 仙缘: peaks standing out of a sea of cloud, a pavilion on the tallest.
  2: () => svg('2', `
    <circle class="sun" cx="290" cy="40" r="16"/>
    <path class="t1" d="M0 110 L40 70 L70 92 L110 40 L150 96 L190 60 L230 100 L280 54 L320 88 L360 66 V160 H0Z"/>
    <path class="t3" d="M128 128 C140 90 148 50 160 22 C172 50 178 92 196 128Z"/>
    <path class="t2" d="M150 26 h20 l-4 -6 h-12 z M154 26 v6 M166 26 v6"/>
    <path class="t3" d="M232 130 C242 104 250 84 258 70 C268 88 276 108 290 130Z"/>
    <g class="cloud">
      <path d="M0 112 Q30 100 60 110 T120 106 T180 114 T240 104 T300 112 T360 104 V128 H0Z"/>
      <path d="M0 132 Q40 120 80 130 T160 126 T240 134 T320 124 T360 130 V160 H0Z"/>
    </g>
    <path class="bird" d="M84 44 q5 -4 10 0 q5 -4 10 0 M108 34 q3 -3 6 0 q3 -3 6 0"/>`),
  // 立身: a mountain road climbing, one small traveller, two pines.
  3: () => svg('3', `
    <path class="t1" d="M0 80 Q80 40 150 70 T300 50 L360 60 V160 H0Z"/>
    <path class="t2" d="M0 160 L0 120 Q80 100 140 70 Q190 46 240 60 Q300 80 360 70 V160Z"/>
    <path class="road" d="M40 160 C90 140 160 140 150 120 C140 104 200 100 210 88 C220 76 196 70 214 62"/>
    <g class="t4">
      <path d="M150 118 c-1 -6 1 -12 3 -14 c2 2 4 8 3 14z"/><circle cx="153" cy="102" r="2.4"/>
      <path d="M146 101 h14 l-7 -4z"/><path class="staff" d="M159 104 l3 14"/>
    </g>
    <g class="t3 pine">
      <path d="M300 160 V96 M286 108 h28 M290 98 h20 M282 120 h36 M294 88 h12"/>
      <path d="M326 160 V112 M316 120 h20 M312 132 h28"/>
    </g>
    <path class="t3" d="M240 160 Q290 140 360 146 V160Z"/>`),
  // 大劫: a winter night, a red moon over dark roofs, snow coming down.
  4: () => svg('4', `
    <rect class="night" x="0" y="0" width="360" height="160"/>
    <circle class="moon" cx="252" cy="46" r="22"/>
    <path class="t1n" d="M0 104 Q70 76 140 96 T280 84 Q320 78 360 92 V160 H0Z"/>
    <g class="t4n">
      <path d="M40 132 l26 -16 l26 16z M46 132 h40 v20 h-40z"/>
      <path d="M100 136 l20 -12 l20 12z M104 136 h32 v16 h-32z"/>
      <path d="M220 130 l30 -18 l30 18z M226 130 h48 v22 h-48z"/>
    </g>
    <path class="snowline" d="M0 150 Q90 140 180 150 T360 146 V160 H0Z"/>
    <path class="branch" d="M360 20 C330 26 312 34 296 52 M330 26 C326 16 320 12 314 10 M312 36 C302 34 296 28 292 22"/>
    <g class="snow">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 360}" cy="${(i * 53) % 150 + 4}" r="${1 + (i % 3) * 0.5}"/>`).join('')}</g>`),
  // 余生: a cold river, one boat, one man fishing, reeds.
  5: () => svg('5', `
    <circle class="pale" cx="80" cy="42" r="14"/>
    <path class="t1" d="M200 86 Q250 64 300 78 T360 72 V92 H200Z"/>
    <path class="water" d="M20 112 h50 M110 120 h30 M190 108 h60 M280 124 h50 M60 136 h80 M220 142 h40"/>
    <g class="t4">
      <path d="M140 116 Q170 124 206 116 Q196 126 170 127 Q150 126 140 116Z"/>
      <path d="M176 116 c-1 -6 0 -11 3 -13 c3 3 3 8 2 13z"/><path d="M172 104 h14 l-7 -5z"/>
      <path class="line" d="M182 106 L232 80 L232 118"/>
    </g>
    <g class="reed"><path d="M20 160 Q24 130 18 110 M30 160 Q30 128 38 108 M40 160 Q44 136 40 120 M330 160 Q334 132 326 112 M342 160 Q340 130 350 116"/></g>`),
};
// The title: layered far hills, mist, a red sun, birds.
const TITLE = () => svg('t', `
  <circle class="sun" cx="276" cy="44" r="18"/>
  <path class="t1" d="M0 96 Q40 56 80 78 T150 62 Q190 30 230 66 T310 52 Q340 42 360 62 V160 H0Z"/>
  <rect class="mist" x="-20" y="0" width="400" height="175" fill="url(#mist-t)"/>
  <path class="t2" d="M0 118 Q30 94 70 110 T140 102 Q180 80 220 108 T300 98 Q336 90 360 110 V160 H0Z"/>
  <path class="t3" d="M0 160 V138 Q60 122 120 136 T250 132 Q310 124 360 138 V160Z"/>
  <path class="bird" d="M100 40 q5 -4 10 0 q5 -4 10 0 M124 30 q3 -3 6 0 q3 -3 6 0 M88 30 q3 -3 6 0 q3 -3 6 0"/>`);

// A thin strip of hills for a place without a picture.
const STRIP = () => `<svg class="ink-strip" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
  <path class="t1" d="M0 40 V26 Q40 10 90 22 T190 18 Q240 6 290 20 T360 16 V40Z"/>
  <path class="t2" d="M0 40 V32 Q60 22 120 30 T240 28 Q300 22 360 30 V40Z"/></svg>`;

export const chapterScene = (n) => (SCENES[n] ?? SCENES[1])();
export const titleScene = () => TITLE();

export const credit = (a) => (a.name || a.credit ? `<figcaption class="art-credit">图：${esc([a.name, a.credit].filter(Boolean).join(' · '))}</figcaption>` : '');
// A framed picture with the drawn scene underneath. app.js marks the figure "failed"
// when the image cannot load, which hides the image and its caption.
// With `own` false the caption is left out, for the caller to place further down.
export function figure(cls, a, fallback, own = true) {
  if (!a) return `<figure class="art ${cls} drawn">${fallback}</figure>`;
  return `<figure class="art ${cls}"><div class="art-frame">${fallback}<img src="${esc(a.src)}" alt="${esc(a.name ?? '')}" loading="lazy" decoding="async"></div>${own ? credit(a) : ''}</figure>`;
}

// Where the scene happens: a picture of the place, or a strip of ink hills with its name.
export function placeBanner(place) {
  if (!place) return '';
  const a = placeArt(place.id);
  const label = `<span class="place-name">${esc(place.name)}</span>`;
  if (!a) return `<div class="place-strip">${STRIP()}${label}</div>`;
  return `<figure class="art place-art"><div class="art-frame">${STRIP()}<img src="${esc(a.src)}" alt="${esc(place.name)}" loading="lazy" decoding="async"></div>${label}${credit(a)}</figure>`;
}

// A seal for a name, drawn in code: four characters in two columns, read right to left.
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
export function nameSeal(name) {
  const chars = [...String(name ?? '')].slice(0, 4);
  const filled = chars.length === 1 ? [chars[0], '印'] : chars.length === 2 ? [...chars, '之', '印'] : chars.length === 3 ? [...chars, '印'] : chars;
  const h = hash(name);
  const style = h % 3 === 0 ? 'yang' : 'yin';
  const tilt = ((h % 7) - 3) * 0.8;
  return `<span class="name-seal ${style} n${filled.length}" style="--tilt:${tilt}deg" aria-hidden="true">${filled.map((c) => `<i>${esc(c)}</i>`).join('')}</span>`;
}
