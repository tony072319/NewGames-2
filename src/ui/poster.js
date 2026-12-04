// The "一生海报": a 9:16 picture of one life, drawn in code on a canvas, to save and share.
const W = 1080, H = 1920;
const PAPER = '#f2e8d5', INK = '#231d18', MUTED = '#776d62', RED = '#a8321f', GOLD = '#b8862b';

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of String(text ?? '')) {
    if (ch === '\n') { lines.push(line); line = ''; continue; }
    if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; } else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}

function hills(ctx, y, color, amp, seed, fade = 0) {
  if (fade) {
    // Ink thins out towards the foot of each ridge, as if mist sits in the valleys.
    const g = ctx.createLinearGradient(0, y - amp * 1.4, 0, y + fade);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(242,232,213,0)');
    ctx.fillStyle = g;
  } else ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, y);
  for (let x = 0; x <= W; x += 40) {
    const h = Math.sin((x + seed) / 140) * amp + Math.sin((x + seed * 3) / 57) * amp * 0.35;
    ctx.lineTo(x, y - h);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function seal(ctx, x, y, size, text) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.06);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, size, size * 1.6);
  ctx.strokeStyle = 'rgba(255,240,220,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, size - 16, size * 1.6 - 16);
  ctx.fillStyle = '#fff4e6';
  ctx.font = `${Math.round(size * 0.5)}px "ZCOOL XiaoWei", "Noto Serif SC", serif`;
  ctx.textAlign = 'center';
  [...text].forEach((ch, i) => ctx.fillText(ch, size / 2, size * 0.62 + i * size * 0.62));
  ctx.restore();
}

// Paper grain: a scatter of faint specks and fibres, seeded so every poster looks the same.
function grain(ctx) {
  let s = 20240611;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(90,65,35,${0.03 + rnd() * 0.06})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  ctx.strokeStyle = 'rgba(120,90,50,0.05)'; ctx.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    const x = rnd() * W, y = rnd() * H, l = 20 + rnd() * 60, a = rnd() * Math.PI;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y + 6, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
}

// A double frame with cinnabar corner brackets, like a mounted album leaf.
function frame(ctx) {
  ctx.strokeStyle = 'rgba(35,29,24,0.45)'; ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, W - 108, H - 108);
  ctx.strokeStyle = 'rgba(184,134,43,0.55)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(70, 70, W - 140, H - 140);
  ctx.strokeStyle = RED; ctx.lineWidth = 6;
  const c = 70, m = 40;
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + dy * c); ctx.lineTo(x, y); ctx.lineTo(x + dx * c, y); ctx.stroke();
  }
}

function birds(ctx, x, y, s) {
  ctx.strokeStyle = 'rgba(35,29,24,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [bx, by, k] of [[0, 0, 1], [46, -22, 0.7], [-34, -30, 0.6]]) {
    const w = 22 * s * k, px = x + bx * s, py = y + by * s;
    ctx.beginPath(); ctx.moveTo(px - w, py); ctx.quadraticCurveTo(px - w / 2, py - w / 2, px, py); ctx.quadraticCurveTo(px + w / 2, py - w / 2, px + w, py); ctx.stroke();
  }
}

// Loads a picture for the poster. Resolves to null on any failure or after a short wait,
// so a missing or slow picture never holds the poster up.
function loadImage(src, ms = 4000) {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const t = setTimeout(() => resolve(null), ms);
    img.onload = () => { clearTimeout(t); resolve(img.naturalWidth ? img : null); };
    img.onerror = () => { clearTimeout(t); resolve(null); };
    img.src = src;
  });
}

// The picture as a wide band under the title: cropped to fill, toned like old paper,
// and faded out at every edge (on its own layer, so the page's grain shows through).
function picture(ctx, img, x, y, w, h) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / k, sh = h / k;
  const layer = document.createElement('canvas');
  layer.width = w; layer.height = h;
  const c = layer.getContext('2d');
  c.filter = 'sepia(0.25) saturate(0.8)';
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
  c.filter = 'none';
  c.globalCompositeOperation = 'destination-in';
  const f = 80;
  const fade = (x0, y0, x1, y1) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(f / Math.hypot(x1 - x0, y1 - y0), '#000');
    g.addColorStop(1 - f / Math.hypot(x1 - x0, y1 - y0), '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  };
  fade(0, 0, w, 0);
  fade(0, 0, 0, h);
  ctx.drawImage(layer, x, y);
}

// Draws the poster and returns the canvas. `life` is what the ending screen shows;
// `life.art` ({ src, name, credit }) is an optional picture for the band under the title.
export async function drawPoster(life) {
  const img = await loadImage(life.art?.src);
  try {
    await Promise.all([
      document.fonts?.load?.('92px "Fangu Brush"', `凡骨${life.ending ?? ''}`),
      document.fonts?.ready,
    ]);
  } catch { /* fonts are a nicety */ }
  if (img) {
    const canvas = paint(life, img);
    // A picture from elsewhere would taint the canvas and the poster could not be saved.
    try { canvas.getContext('2d').getImageData(0, 0, 1, 1); return canvas; } catch { /* draw without it */ }
  }
  return paint(life, null);
}

function paint(life, img) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const serif = '"Noto Serif SC", "Songti SC", serif';
  const title = '"Fangu Brush", "ZCOOL XiaoWei", "Noto Serif SC", serif';
  const kai = '"LXGW WenKai TC", "Kaiti SC", "KaiTi", serif';

  // Paper and a soft vignette.
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.35, 200, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(120,90,50,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  grain(ctx);

  // A low red sun, birds, and three ridges of ink hills along the bottom.
  const SX = W - 230, SY = H - 240;
  const sun = ctx.createRadialGradient(SX, SY, 10, SX, SY, 66);
  sun.addColorStop(0, 'rgba(168,50,31,0.85)'); sun.addColorStop(0.8, 'rgba(168,50,31,0.7)'); sun.addColorStop(1, 'rgba(168,50,31,0)');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(SX, SY, 66, 0, Math.PI * 2); ctx.fill();
  birds(ctx, 230, H - 260, 1);
  hills(ctx, H - 220, 'rgba(35,29,24,0.14)', 50, 0, 120);
  hills(ctx, H - 160, 'rgba(35,29,24,0.24)', 40, 230, 90);
  hills(ctx, H - 110, 'rgba(35,29,24,0.38)', 26, 520);

  frame(ctx);

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `150px ${title}`;
  ctx.fillText('凡  骨', W / 2, 270);
  seal(ctx, W / 2 + 230, 150, 70, '百世');
  ctx.fillStyle = MUTED;
  ctx.font = `38px ${kai}`;
  ctx.fillText('一世凡骨　百世求仙', W / 2, 345);

  // With a picture, a band of it sits under the title and the rest moves down.
  const L = img
    ? { band: 375, name: 830, info: 890, ending: 1010, memo: 1135, memoMax: 1460, epitaph: 1530 }
    : { name: 500, info: 570, ending: 720, memo: 870, memoMax: 1440, epitaph: 1480 };
  if (img) {
    picture(ctx, img, 100, L.band, W - 200, 320);
    const who = [life.art.name, life.art.credit].filter(Boolean).join(' · ');
    if (who) {
      ctx.fillStyle = MUTED; ctx.font = `22px ${serif}`;
      wrap(ctx, `图：${who}`, W - 280).slice(0, 2).forEach((line, i) => ctx.fillText(line, W / 2, L.band + 330 + i * 32));
    }
  }

  // Who and how it ended.
  ctx.fillStyle = INK;
  ctx.font = `60px ${serif}`;
  ctx.fillText(`第${life.lifeNo}世 · ${life.name}`, W / 2, L.name);
  ctx.fillStyle = GOLD;
  ctx.font = `40px ${serif}`;
  ctx.fillText(`享年 ${life.age} 岁 · ${life.realm} · ${life.origin}`, W / 2, L.info);

  ctx.fillStyle = RED;
  ctx.font = `92px ${title}`;
  ctx.fillText(life.ending, W / 2, L.ending);
  // A brush stroke under the ending's name, thick in the middle and thin at the tips.
  const sy = L.ending + 48;
  ctx.beginPath(); ctx.moveTo(W / 2 - 150, sy); ctx.quadraticCurveTo(W / 2, sy - 16, W / 2 + 150, sy - 2); ctx.quadraticCurveTo(W / 2, sy - 4, W / 2 - 150, sy); ctx.fill();

  // This life, in a few lines.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `40px ${serif}`;
  let y = L.memo;
  for (const m of (life.memories ?? []).slice(0, 4)) {
    const lines = wrap(ctx, m, W - 300);
    // A memory that would run into the epitaph is left off rather than cut in half.
    if (y > L.memo && y + (lines.length - 1) * 60 > L.memoMax) break;
    ctx.save(); ctx.translate(132, y - 13); ctx.rotate(Math.PI / 4); ctx.fillStyle = RED; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
    ctx.fillStyle = INK;
    for (const line of lines) { ctx.fillText(line, 180, y); y += 60; }
    y += 24;
  }

  // Epitaph.
  if (life.epitaph) {
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `44px ${kai}`;
    let ey = Math.max(y + 30, L.epitaph);
    for (const line of wrap(ctx, life.epitaph, W - 240)) { ctx.fillText(line, W / 2, ey); ey += 62; }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(242,232,213,0.85)';
  ctx.font = `30px ${serif}`;
  ctx.fillText(`纯文字修仙 · 人生重开　${life.version ? '版本 ' + life.version : ''}`, W / 2, H - 90);
  return canvas;
}
