// hud.js — 2D-слой поверх сцены в светлом стиле iZZi: субтитры по 1–3 слова с подсветкой текущего,
// HUD-плашки с цифрами, заголовок раздела, финальная карточка. Пиксели кадра 1080×1920.
//
// Безопасные зоны TikTok / Reels / Shorts: сверху ~190 px, снизу ~430 px, справа ~150 px — там интерфейс.
export const SAFE = { top: 190, bottom: 1920 - 430, left: 60, right: 1080 - 150 };

import { C, FONT, brandGrad, alpha } from './theme.js';
import { clamp, lerp, span, ease } from './core.js';

export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
const SHADOW = 'rgba(120,50,20,.22)';

// ───────── субтитры ─────────
// subtitles(g, T, t, {y, size}) — кусок из 1–3 слов; текущее слово — белым на фирменной «пилюле»,
// остальные — тёмные с белой обводкой (читаются и на креме, и на картинке)
export function subtitles(g, T, t, o = {}) {
  const c = T.chunkAt(t);
  if (!c) return;
  const y = o.y ?? 1400;
  let size = o.size ?? 84;
  const cx = o.x ?? (SAFE.left + SAFE.right) / 2 + 30;
  const maxW = o.maxW ?? 820;
  const words = c.words.map(q => (o.upper ?? true ? q.w.toUpperCase() : q.w) + (/[!?]/.test(q.p || '') ? q.p.replace(/[^!?]/g, '') : ''));
  g.save();
  const font = s => `900 ${s}px ${FONT}`;
  let gapW, ws, total;
  const measure = () => { g.font = font(size); gapW = size * 0.56; ws = words.map(w => g.measureText(w).width); total = ws.reduce((a, b) => a + b, 0) + gapW * (ws.length - 1); };
  measure();
  while (total > maxW && size > 48) { size -= 4; measure(); }
  const k = ease.back(clamp((t - c.t0) / 0.14));
  g.translate(cx, y); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.globalAlpha = clamp(k * 1.5);
  const cur = c.words.findIndex(q => t >= q.t && t < q.t + q.d + 0.06);
  const active = cur >= 0 ? cur : c.words.findLastIndex(q => t >= q.t);
  const xs = []; let x = -total / 2;
  ws.forEach(w => { xs.push(x + w / 2); x += w + gapW; });
  const pop = i => (i === active ? ease.out(clamp((t - c.words[i].t) / 0.1)) : 0);
  if (active >= 0) {
    const sc = 1 + 0.08 * pop(active);
    // пилюля не «прыгает» на следующее слово, а быстро перетекает к нему (позиция и ширина)
    const from = active > 0 ? active - 1 : active;
    const gk = active > 0 ? ease.outQuart(clamp((t - c.words[active].t) / 0.12)) : 1;
    const px = lerp(xs[from], xs[active], gk), w0 = lerp(ws[from], ws[active], gk);
    const pw = (w0 + size * 0.44) * sc, ph = size * 1.22 * sc;
    g.save(); g.translate(px, 0);
    g.shadowColor = alpha(C.pink, 0.35); g.shadowBlur = 26; g.shadowOffsetY = 10;
    g.fillStyle = brandGrad(g, -pw / 2, 0, pw / 2, 0);
    rr(g, -pw / 2, -ph / 2 - size * 0.02, pw, ph, ph * 0.32); g.fill();
    g.restore();
  }
  words.forEach((w, i) => {
    const on = i === active, pk = pop(i);
    g.save(); g.translate(xs[i], 0); g.scale(1 + 0.08 * pk, 1 + 0.08 * pk);
    g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (!on) {
      g.shadowColor = SHADOW; g.shadowBlur = 18; g.shadowOffsetY = 6;
      g.lineWidth = size * 0.22; g.strokeStyle = C.white; g.strokeText(w, 0, size * 0.04);
      g.shadowColor = 'transparent';
    }
    g.fillStyle = on ? C.white : C.ink;
    g.fillText(w, 0, size * 0.04);
    g.restore();
  });
  g.restore();
}

// ───────── счётчик ─────────
// counter(t, t0, t1, from, to) → строка с разрядами («1 284»)
export function counter(t, t0, t1, from, to, dec = 0, e = 'out') {
  return fmt(from + (to - from) * span(t, t0, t1, e), dec);
}
export const fmt = (v, dec = 0) => v.toFixed(dec).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ───────── HUD-плашка (белая карточка с цифрой) ─────────
// plate(g, {x, y, w, label, value, unit, accent, k, icon, from})  k — появление 0..1
export function plate(g, o) {
  const k = clamp(o.k ?? 1);
  if (k <= 0) return;
  const w = o.w ?? 440, h = o.h ?? 150, acc = o.accent ?? C.orange;
  const e = ease.back(k);
  g.save();
  g.translate(o.x + (1 - e) * (o.from === 'right' ? 120 : o.from === 'left' ? -120 : 0), o.y + (o.from ? 0 : (1 - e) * 40));
  g.globalAlpha = clamp(k * 1.6);
  g.shadowColor = SHADOW; g.shadowBlur = 36; g.shadowOffsetY = 14;
  g.fillStyle = C.white; rr(g, 0, 0, w, h, 34); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = acc; rr(g, 24, 26, 8, h - 52, 4); g.fill();
  const gl = g.createRadialGradient(w * 0.82, h * 0.5, 4, w * 0.82, h * 0.5, w * 0.45);
  gl.addColorStop(0, alpha(acc, 0.14)); gl.addColorStop(1, alpha(acc, 0));
  g.fillStyle = gl; rr(g, 0, 0, w, h, 34); g.fill();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `800 27px ${FONT}`; g.fillStyle = C.mute;
  g.fillText((o.label || '').toUpperCase(), 54, 52);
  g.font = `900 ${o.size ?? 70}px ${FONT}`; g.fillStyle = acc;
  g.fillText(o.value ?? '', 52, h - 28);
  if (o.unit) {
    const vw = g.measureText(o.value ?? '').width;
    g.font = `800 34px ${FONT}`; g.fillStyle = C.ink;
    g.fillText(o.unit, 52 + vw + 14, h - 32);
  }
  if (o.icon) o.icon(g, w - 70, h / 2, acc);
  g.restore();
}

// иконки для плашек
export const ICON = {
  wifi(g, x, y, col) { g.save(); g.strokeStyle = col; g.lineWidth = 8; g.lineCap = 'round'; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, y + 22, i * 16, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke(); } g.fillStyle = col; g.beginPath(); g.arc(x, y + 22, 6, 0, 7); g.fill(); g.restore(); },
  eye(g, x, y, col) { g.save(); g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 34, 20, 0, 0, 7); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.restore(); },
  lock(g, x, y, col) { g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 8; g.beginPath(); g.arc(x, y - 8, 16, Math.PI, 0); g.stroke(); rr(g, x - 26, y - 8, 52, 40, 9); g.fill(); g.restore(); },
  bolt(g, x, y, col) { g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(x + 6, y - 34); g.lineTo(x - 18, y + 4); g.lineTo(x - 2, y + 4); g.lineTo(x - 8, y + 34); g.lineTo(x + 18, y - 6); g.lineTo(x + 2, y - 6); g.closePath(); g.fill(); g.restore(); },
};

// ───────── заголовок раздела (как «Proxy / прокси-сервер» в референсе) ─────────
// header(g, segs, sub, k, {x, y, size, align})  segs: [['VPN', 'grad'], [' или '], ['Proxy']]
export function header(g, segs, sub, k, o = {}) {
  if (k <= 0) return;
  const size = o.size ?? 96, align = o.align ?? 'center';
  const x0 = o.x ?? 540, y = o.y ?? 300;
  g.save(); g.globalAlpha = clamp(k * 1.5);
  const e = ease.back(clamp(k));
  g.translate(0, (1 - e) * 26);
  g.font = `900 ${size}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const ws = segs.map(([s]) => g.measureText(s).width), tot = ws.reduce((a, b) => a + b, 0);
  let x = align === 'center' ? x0 - tot / 2 : x0;
  segs.forEach(([s, col], i) => {
    g.fillStyle = col === 'grad' ? brandGrad(g, x, y - size, x + ws[i], y) : col || C.ink;
    g.fillText(s, x, y); x += ws[i];
  });
  if (sub) {
    g.font = `700 ${Math.round(size * 0.4)}px ${FONT}`; g.fillStyle = C.mute; g.textAlign = align === 'center' ? 'center' : 'left';
    g.fillText(sub, align === 'center' ? x0 : x0 + 4, y + size * 0.55);
  }
  g.restore();
}

// ───────── финальная карточка (как в референсе: «Твой билет в свободный интернет» + билет + CTA) ─────────
export function endCard(g, k, o = {}) {
  if (k <= 0) return;
  const W = 1080, H = 1920;
  g.save();
  g.fillStyle = alpha(C.bg, 0.94 * clamp(k * 1.4)); g.fillRect(0, 0, W, H);
  const e = ease.back(clamp(k));
  g.globalAlpha = clamp(k * 1.5);
  g.translate(0, (1 - e) * 40);
  const y0 = o.y ?? 330;
  // логотип iZZi + жёлтый бейдж VPN
  g.font = `900 64px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const lw = g.measureText('iZZi').width, bw = 104, lx = 540 - (lw + 18 + bw) / 2;
  g.fillStyle = C.ink; g.fillText('i', lx, y0);
  const iw = g.measureText('i').width, zw = g.measureText('ZZ').width;
  g.fillStyle = brandGrad(g, lx + iw, 0, lx + iw + zw, 0); g.fillText('ZZ', lx + iw, y0);
  g.fillStyle = C.ink; g.fillText('i', lx + iw + zw, y0);
  g.fillStyle = C.yellow; rr(g, lx + lw + 18, y0 - 28, bw, 56, 28); g.fill();
  g.fillStyle = C.ink; g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.fillText('VPN', lx + lw + 18 + bw / 2, y0 + 2);
  // заголовок
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `900 112px ${FONT}`; g.fillStyle = C.ink; g.fillText('Твой билет в', 540, y0 + 190);
  g.fillStyle = brandGrad(g, 140, 0, 940, 0); g.fillText('свободный', 540, y0 + 310); g.fillText('интернет', 540, y0 + 430);
  // билет
  g.save(); g.translate(540, y0 + 640); g.rotate(-0.04);
  g.shadowColor = alpha(C.pink, 0.35); g.shadowBlur = 60; g.shadowOffsetY = 24;
  g.fillStyle = brandGrad(g, -330, -150, 330, 150); rr(g, -330, -150, 660, 300, 40); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = C.bg; for (const sx of [-330, 330]) { g.beginPath(); g.arc(sx, 40, 26, 0, 7); g.fill(); }
  g.setLineDash([12, 10]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-290, 40); g.lineTo(290, 40); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `800 24px ${FONT}`; g.textAlign = 'left'; g.fillText('ПАССАЖИР', -290, -96); g.textAlign = 'right'; g.fillText('КЛАСС', 290, -96);
  g.fillStyle = C.white; g.font = `900 36px ${FONT}`; g.textAlign = 'left'; g.fillText('Ты', -290, -56); g.textAlign = 'right'; g.fillText('Свобода', 290, -56);
  g.textAlign = 'center'; g.font = `900 46px ${FONT}`; g.fillText('Сюда → Куда угодно', 0, 10);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `800 24px ${FONT}`; g.textAlign = 'left'; g.fillText('СКОРОСТЬ', -290, 92); g.textAlign = 'right'; g.fillText('ГРАНИЦЫ', 290, 92);
  g.fillStyle = C.white; g.font = `900 36px ${FONT}`; g.textAlign = 'left'; g.fillText('Максимум', -290, 132); g.textAlign = 'right'; g.fillText('Нет', 290, 132);
  g.restore();
  // CTA
  const cta = o.cta ?? 'Попробовать бесплатно';
  g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const cw = g.measureText(cta).width + 110, cy = y0 + 900;
  g.shadowColor = alpha(C.orange, 0.45); g.shadowBlur = 40; g.shadowOffsetY = 14;
  g.fillStyle = C.orange; rr(g, 540 - cw / 2, cy - 58, cw, 116, 58); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = C.white; g.fillText(cta, 540, cy + 2);
  g.font = `700 32px ${FONT}`; g.fillStyle = C.mute; g.fillText(o.note ?? '7 дней бесплатно · без привязки карты', 540, cy + 104);
  g.restore();
}
