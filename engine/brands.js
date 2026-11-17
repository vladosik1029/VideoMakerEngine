// brands.js — упрощённые значки сервисов (как «чипсы» на izzinet.xyz) и иконки выгод.
// chip(g, name, x, y, {on, k, scale, lock}) — белая пилюля: значок + название; on=0 — серый и с замком, on=1 — в цвете.
import { C, FONT, alpha, mix } from './theme.js';
import { clamp, ease } from './core.js';

const TAU = Math.PI * 2;
const GREY = '#8C93A1';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// значки: рисуются в квадрате r (радиус ~ половина стороны), c — функция цвета (серый ↔ фирменный)
export const BRAND = {
  ChatGPT(g, r, c) {
    g.strokeStyle = c('#111111'); g.lineWidth = r * 0.17; g.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i * TAU / 6);
      g.beginPath(); g.roundRect(-r * 0.2, -r * 0.92, r * 0.4, r * 1.0, r * 0.2); g.stroke();
      g.restore();
    }
  },
  Gemini(g, r, c) {
    const gr = g.createLinearGradient(-r, r, r, -r);
    gr.addColorStop(0, c('#4E7CF6')); gr.addColorStop(1, c('#A66CD6'));
    g.fillStyle = gr; g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 - Math.PI / 2, b = a + TAU / 4;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      g.quadraticCurveTo(0, 0, Math.cos(b) * r, Math.sin(b) * r);
    }
    g.fill();
  },
  Claude(g, r, c) {
    g.strokeStyle = c('#D97757'); g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + 0.12, l = r * (i % 2 ? 0.8 : 0.98);
      g.lineWidth = r * 0.16; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke();
    }
  },
  Grok(g, r, c) {
    g.fillStyle = c('#111111'); rr(g, -r, -r, r * 2, r * 2, r * 0.42); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = r * 0.15; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, r * 0.5, -0.6, TAU - 1.3); g.stroke();
    g.beginPath(); g.moveTo(-r * 0.62, r * 0.62); g.lineTo(r * 0.62, -r * 0.62); g.stroke();
  },
  Netflix(g, r, c) {
    const w = r * 0.36;
    g.fillStyle = c('#B1060F'); g.fillRect(-r * 0.62, -r, w, r * 2); g.fillRect(r * 0.26, -r, w, r * 2);
    g.fillStyle = c('#E50914'); g.beginPath();
    g.moveTo(-r * 0.62, -r); g.lineTo(-r * 0.62 + w, -r); g.lineTo(r * 0.62, r); g.lineTo(r * 0.62 - w, r); g.closePath(); g.fill();
  },
  Spotify(g, r, c) {
    g.fillStyle = c('#1ED760'); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = '#111'; g.lineCap = 'round';
    [[-0.32, 0.62, 0.15], [0.02, 0.5, 0.13], [0.32, 0.38, 0.11]].forEach(([y, w, lw]) => {
      g.lineWidth = r * lw; g.beginPath(); g.moveTo(-r * w, r * y); g.quadraticCurveTo(0, r * (y - 0.22), r * w, r * (y + 0.06)); g.stroke();
    });
  },
  Notion(g, r, c) {
    g.fillStyle = '#fff'; g.strokeStyle = c('#111111'); g.lineWidth = r * 0.15; g.lineJoin = 'round';
    rr(g, -r * 0.85, -r * 0.9, r * 1.7, r * 1.8, r * 0.2); g.fill(); g.stroke();
    g.fillStyle = c('#111111'); g.font = `900 ${r * 1.3}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', 0, r * 0.08);
  },
  Telegram(g, r, c) {
    g.fillStyle = c('#2AABEE'); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-r * 0.55, -r * 0.02); g.lineTo(r * 0.5, -r * 0.45); g.lineTo(r * 0.32, r * 0.5); g.lineTo(-r * 0.05, r * 0.22); g.closePath(); g.fill();
  },
};

// замок: open 0..1 — дужка поднимается и поворачивается
export function lockIcon(g, x, y, s, open = 0, col = C.red) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round';
  g.save(); g.translate(12, -6); g.rotate(-open * 0.9); g.translate(-12, -open * 8);
  g.beginPath(); g.moveTo(-12, -6); g.lineTo(-12, -14); g.arc(0, -14, 12, Math.PI, 0); g.lineTo(12, -6); g.stroke();
  g.restore();
  g.fillStyle = col; rr(g, -19, -8, 38, 30, 8); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(0, 5, 4.5, 0, TAU); g.fill();
  g.restore();
}

// чипс сервиса; o.on 0..1 (серый → цвет), o.k появление 0..1, o.dark — серый вариант для тёмного фона
export function chip(g, name, x, y, o = {}) {
  const k = clamp(o.k ?? 1), on = clamp(o.on ?? 1), sc = (o.scale ?? 1) * (0.6 + 0.4 * ease.back(k));
  if (k <= 0) return;
  const size = 40, h = 96, ir = 25;
  g.save(); g.font = `800 ${size}px ${FONT}`;
  const tw = g.measureText(name).width, w = tw + ir * 2 + 74;
  g.translate(x, y); g.scale(sc, sc); g.rotate(o.rot ?? 0); g.globalAlpha *= clamp(k * 1.6);
  const bg = o.dark ? mix('#2B3344', '#FFFFFF', on) : '#FFFFFF';
  g.shadowColor = on > 0.5 ? alpha(C.pink, 0.22 * on) : 'rgba(0,0,0,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
  g.fillStyle = bg; rr(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent';
  if (on > 0.01 && on < 0.99) { g.strokeStyle = alpha(C.yellow, Math.sin(on * Math.PI)); g.lineWidth = 8; rr(g, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, h / 2 + 4); g.stroke(); }
  const c = col => mix(GREY, col, on);
  g.save(); g.translate(-w / 2 + 28 + ir, 0); BRAND[name]?.(g, ir, c); g.restore();
  g.fillStyle = o.dark ? mix('#AEB4C0', C.ink, on) : mix(GREY, C.ink, on);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(name, -w / 2 + 28 + ir * 2 + 18, 3);
  if (o.lock !== false && on < 1) {
    g.save(); g.globalAlpha *= 1 - span01(on, 0.5, 1);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2 - 8, -h / 2 + 8, 30, 0, TAU); g.fill();
    lockIcon(g, w / 2 - 8, -h / 2 + 6, 0.95, clamp(on * 2), mix(C.red, C.green, clamp(on * 2)));
    g.restore();
  }
  g.restore();
  return w;
}
const span01 = (v, a, b) => clamp((v - a) / (b - a));

// иконки выгод (цвет col, центр x,y, размер ~ r)
export const PERK = {
  gift(g, x, y, r, col) {
    g.save(); g.translate(x, y); g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = r * 0.12;
    rr(g, -r * 0.8, -r * 0.2, r * 1.6, r * 1.0, r * 0.12); g.fill();
    rr(g, -r * 0.92, -r * 0.5, r * 1.84, r * 0.36, r * 0.1); g.fill();
    g.fillStyle = '#fff'; g.fillRect(-r * 0.1, -r * 0.5, r * 0.2, r * 1.3);
    g.strokeStyle = col; g.lineWidth = r * 0.14;
    g.beginPath(); g.ellipse(-r * 0.3, -r * 0.68, r * 0.3, r * 0.17, 0.4, 0, TAU); g.stroke();
    g.beginPath(); g.ellipse(r * 0.3, -r * 0.68, r * 0.3, r * 0.17, -0.4, 0, TAU); g.stroke();
    g.restore();
  },
  coin(g, x, y, r, col) {
    g.save(); g.translate(x, y);
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, r * 0.92, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * 0.08; g.beginPath(); g.arc(0, 0, r * 0.72, 0, TAU); g.stroke();
    g.fillStyle = '#fff'; g.font = `900 ${r * 1.0}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₽', 0, r * 0.05);
    g.restore();
  },
  infinity(g, x, y, r, col) {
    g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = r * 0.26; g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, d = 1 + Math.sin(a) ** 2; const px = r * 0.95 * Math.cos(a) / d, py = r * 0.95 * Math.sin(a) * Math.cos(a) / d; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke(); g.restore();
  },
};
