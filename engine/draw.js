// draw.js — 2D-кирпичики: скруглённые блоки, тексты, подписи, пузыри речи.
import { C, FONT, brandGrad } from './theme.js';
import { clamp } from './core.js';

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function shadowed(g, { blur = 30, y = 12, color = 'rgba(120,50,20,.18)' } = {}, fn) {
  g.save();
  g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetY = y;
  fn();
  g.restore();
}

// Текст. opt: size, weight, color, align, base, alpha, grad (true = фирменный градиент), stroke, tracking
export function text(g, str, x, y, opt = {}) {
  const { size = 40, weight = 700, color = C.ink, align = 'left', base = 'alphabetic', alpha = 1, tracking = 0 } = opt;
  g.save();
  g.globalAlpha *= alpha;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = base;
  if (tracking) g.letterSpacing = `${tracking}px`;
  if (opt.stroke) { g.lineJoin = 'round'; g.lineWidth = opt.strokeW || 6; g.strokeStyle = opt.stroke; g.strokeText(str, x, y); }
  if (opt.grad) {
    const w = g.measureText(str).width;
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    g.fillStyle = brandGrad(g, x0, y - size, x0 + w, y);
  } else g.fillStyle = color;
  g.fillText(str, x, y);
  g.restore();
}

export function measure(g, str, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(str).width; g.restore(); return w;
}

// Текст из кусочков разного цвета: segs = [['обычный '], ['цветной', C.orange]]
export function rich(g, segs, cx, y, opt = {}) {
  const { size = 40, weight = 700, align = 'center', alpha = 1 } = opt;
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  const widths = segs.map(s => g.measureText(s[0]).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = align === 'center' ? cx - total / 2 : align === 'right' ? cx - total : cx;
  g.restore();
  segs.forEach((s, i) => {
    text(g, s[0], x, y, { size, weight, color: s[1] || C.ink, alpha, grad: s[2] === 'grad' });
    x += widths[i];
  });
  return total;
}

// Плашка-«пилюля» с текстом (центр x,y)
export function pill(g, str, x, y, opt = {}) {
  const { size = 24, fill = C.ink, color = C.white, padX = 16, h = size * 1.7, weight = 800, alpha = 1, scale = 1, border } = opt;
  const w = measure(g, str, size, weight) + padX * 2;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); g.scale(scale, scale);
  if (opt.shadow) { g.shadowColor = 'rgba(120,50,20,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 5; }
  rr(g, -w / 2, -h / 2, w, h, h / 2);
  g.fillStyle = fill; g.fill();
  g.shadowColor = 'transparent';
  if (border) { g.strokeStyle = border; g.lineWidth = 3; g.stroke(); }
  text(g, str, 0, size * 0.36, { size, weight, color, align: 'center' });
  g.restore();
  return w;
}

// Плашка-подпись с «ножкой», указывающей вниз на объект
export function sign(g, str, x, y, opt = {}) {
  const { size = 26, alpha = 1, scale = 1, fill = C.white, color = C.ink, dot = C.orange } = opt;
  const w = measure(g, str, size, 800) + 44, h = size * 1.9;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y); g.scale(scale, scale);
  g.shadowColor = 'rgba(120,50,20,.22)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  rr(g, -w / 2, -h - 10, w, h, h / 2);
  g.fillStyle = fill; g.fill();
  g.beginPath(); g.moveTo(-9, -11); g.lineTo(9, -11); g.lineTo(0, 0); g.closePath(); g.fill();
  g.shadowColor = 'transparent';
  g.beginPath(); g.arc(-w / 2 + 24, -h / 2 - 10, 6, 0, Math.PI * 2); g.fillStyle = dot; g.fill();
  text(g, str, -w / 2 + 40, -h / 2 - 10 + size * 0.36, { size, weight: 800, color });
  g.restore();
}

// Пузырь речи; (x,y) — кончик «хвостика». opt.dx сдвигает сам пузырь вбок (хвост остаётся на месте)
export function bubble(g, str, x, y, k = 1, opt = {}) {
  if (k <= 0.01) return;
  const { size = 34, dx = 0 } = opt;
  const w = measure(g, str, size, 800) + 56, h = size * 2;
  g.save();
  g.translate(x, y); g.scale(k, k);
  g.shadowColor = 'rgba(120,50,20,.25)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  rr(g, dx - w / 2, -h - 22, w, h, 26);
  g.fillStyle = '#fff'; g.fill();
  const tb = dx * 0.25;
  g.beginPath(); g.moveTo(tb - 18, -24); g.lineTo(tb + 12, -24); g.lineTo(0, 0); g.closePath(); g.fill();
  g.shadowColor = 'transparent';
  text(g, str, dx, -h / 2 - 22 + size * 0.36, { size, weight: 800, align: 'center' });
  g.restore();
}

// Плашка-субтитр внизу кадра. segs — как в rich(); k — появление 0..1
export function caption(g, segs, k, opt = {}) {
  if (k <= 0.005) return;
  const { W = 1920, y = 948, size = 50 } = opt;
  const kk = clamp(k);
  g.save();
  g.font = `800 ${size}px ${FONT}`;
  const tw = segs.reduce((a, s) => a + g.measureText(s[0]).width, 0);
  g.restore();
  const w = tw + 110, h = size * 2.1;
  g.save();
  g.globalAlpha *= kk;
  g.translate(W / 2, y + (1 - kk) * 40);
  g.shadowColor = 'rgba(120,50,20,.22)'; g.shadowBlur = 36; g.shadowOffsetY = 14;
  rr(g, -w / 2, -h / 2, w, h, h / 2);
  g.fillStyle = 'rgba(255,255,255,.97)'; g.fill();
  g.restore();
  g.save();
  g.globalAlpha *= kk;
  rich(g, segs, W / 2, y + (1 - kk) * 40 + size * 0.36, { size, weight: 800 });
  g.restore();
}

// Мягкие «пятна» на фоне (кремовый фон с градиентными облаками)
export function background(g, W, H, t) {
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  const blobs = [
    [W * 0.12, H * 0.2, 520, 'rgba(255,107,61,.16)', 0.0],
    [W * 0.88, H * 0.15, 560, 'rgba(232,65,111,.13)', 1.7],
    [W * 0.8, H * 0.85, 620, 'rgba(255,154,69,.16)', 3.1],
    [W * 0.1, H * 0.9, 460, 'rgba(255,200,61,.14)', 4.6],
  ];
  for (const [x, y, r, col, ph] of blobs) {
    const dx = Math.sin(t * 0.35 + ph) * 30, dy = Math.cos(t * 0.3 + ph) * 24;
    const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,247,240,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
}

export function sparkle(g, x, y, r, color = C.yellow, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.lineTo(Math.cos(a + Math.PI / 4) * r * 0.28, Math.sin(a + Math.PI / 4) * r * 0.28);
  }
  g.closePath(); g.fillStyle = color; g.fill(); g.restore();
}
