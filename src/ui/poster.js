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

function hills(ctx, y, color, amp, seed) {
  ctx.fillStyle = color;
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

// Draws the poster and returns the canvas. `life` is what the ending screen shows.
export async function drawPoster(life) {
  try { await document.fonts?.ready; } catch { /* fonts are a nicety */ }
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const serif = '"Noto Serif SC", "Songti SC", serif';
  const title = '"ZCOOL XiaoWei", "Noto Serif SC", serif';
  const kai = '"LXGW WenKai TC", "Kaiti SC", "KaiTi", serif';

  // Paper and a soft vignette.
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.35, 200, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(120,90,50,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Ink hills along the bottom.
  hills(ctx, H - 260, 'rgba(35,29,24,0.10)', 60, 0);
  hills(ctx, H - 160, 'rgba(35,29,24,0.22)', 45, 230);

  // Frame.
  ctx.strokeStyle = 'rgba(35,29,24,0.35)'; ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `150px ${title}`;
  ctx.fillText('凡  骨', W / 2, 270);
  seal(ctx, W / 2 + 230, 150, 70, '百世');
  ctx.fillStyle = MUTED;
  ctx.font = `38px ${kai}`;
  ctx.fillText('一世凡骨　百世求仙', W / 2, 345);

  // Who and how it ended.
  ctx.fillStyle = INK;
  ctx.font = `60px ${serif}`;
  ctx.fillText(`第${life.lifeNo}世 · ${life.name}`, W / 2, 500);
  ctx.fillStyle = GOLD;
  ctx.font = `40px ${serif}`;
  ctx.fillText(`享年 ${life.age} 岁 · ${life.realm} · ${life.origin}`, W / 2, 570);

  ctx.fillStyle = RED;
  ctx.font = `92px ${title}`;
  ctx.fillText(life.ending, W / 2, 720);
  ctx.fillRect(W / 2 - 70, 760, 140, 4);

  // This life, in a few lines.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `40px ${serif}`;
  let y = 870;
  for (const m of (life.memories ?? []).slice(0, 4)) {
    ctx.fillStyle = RED; ctx.fillText('◆', 120, y);
    ctx.fillStyle = INK;
    for (const line of wrap(ctx, m, W - 300)) { ctx.fillText(line, 180, y); y += 60; }
    y += 24;
    if (y > 1480) break;
  }

  // Epitaph.
  if (life.epitaph) {
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `44px ${kai}`;
    let ey = Math.max(y + 40, 1540);
    for (const line of wrap(ctx, life.epitaph, W - 240)) { ctx.fillText(line, W / 2, ey); ey += 62; }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(35,29,24,0.6)';
  ctx.font = `30px ${serif}`;
  ctx.fillText(`纯文字修仙 · 人生重开　${life.version ? '版本 ' + life.version : ''}`, W / 2, H - 90);
  return canvas;
}
