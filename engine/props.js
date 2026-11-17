// props.js — реквизит: иконки приложений, замок, пакет-посылка, глаз-наблюдатель.
import { C, mat, shade, alpha } from './theme.js';
import { TAU } from './core.js';
import { text, pill } from './draw.js';

// ---------- иконки ----------
export function iconBrowser(g, x, y, r, col) {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = r * 0.14; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.beginPath(); g.ellipse(0, 0, r * 0.42, r, 0, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke();
  g.beginPath(); g.moveTo(-r * 0.86, -r * 0.5); g.lineTo(r * 0.86, -r * 0.5); g.moveTo(-r * 0.86, r * 0.5); g.lineTo(r * 0.86, r * 0.5); g.stroke();
  g.restore();
}
export function iconChat(g, x, y, r, col) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.roundRect(-r, -r * 0.8, r * 2, r * 1.4, r * 0.42); g.fillStyle = col; g.fill();
  g.beginPath(); g.moveTo(-r * 0.5, r * 0.5); g.lineTo(-r * 0.7, r * 1.0); g.lineTo(-r * 0.05, r * 0.55); g.fill();
  g.fillStyle = '#fff'; for (const dx of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(dx * r, -r * 0.1, r * 0.13, 0, TAU); g.fill(); }
  g.restore();
}
export function iconGame(g, x, y, r, col) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.roundRect(-r * 1.05, -r * 0.62, r * 2.1, r * 1.3, r * 0.5); g.fillStyle = col; g.fill();
  g.fillStyle = '#fff';
  g.fillRect(-r * 0.68, -r * 0.1, r * 0.44, r * 0.14); g.fillRect(-r * 0.53, -r * 0.25, r * 0.14, r * 0.44);
  g.beginPath(); g.arc(r * 0.35, -r * 0.02, r * 0.12, 0, TAU); g.arc(r * 0.65, -r * 0.2, r * 0.12, 0, TAU); g.fill();
  g.restore();
}
export const ICONS = { browser: iconBrowser, chat: iconChat, game: iconGame };

// ---------- замок ----------
export function lock(g, x, y, s, open, col = '#fff') {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath();
  if (open) { g.moveTo(-8, -3); g.lineTo(-8, -12); g.arc(0, -12, 8, Math.PI, Math.PI * 2 - 0.1); g.lineTo(8, -17); }
  else { g.moveTo(-8, -3); g.lineTo(-8, -11); g.arc(0, -11, 8, Math.PI, 0); g.lineTo(8, -3); }
  g.stroke();
  g.beginPath(); g.roundRect(-13, -4, 26, 20, 5); g.fillStyle = col; g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(0, 5, 3.2, 0, TAU); g.fill();
  g.restore();
}

// ---------- значок пакета над кубиком ----------
// kind: 'browser'|'chat'|'game'; sealed: зашифрован; ipText/ipOk — подпись IP
export function packetTag(g, x, y, kind, o = {}) {
  const { sealed = false, ip = null, ipOk = false, scale = 1, alpha: al = 1, col = C.ink, flash = 0 } = o;
  g.save(); g.globalAlpha *= al; g.translate(x, y); g.scale(scale, scale);
  const R = 30;
  g.shadowColor = 'rgba(120,50,20,.28)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = '#fff'; g.fill();
  g.shadowColor = 'transparent';
  g.lineWidth = 5; g.strokeStyle = sealed ? C.green : (flash > 0 ? C.red : '#F1DCCB'); g.stroke();
  ICONS[kind](g, 0, 0, 14, col);
  // замочек
  g.beginPath(); g.arc(R * 0.78, -R * 0.78, 15, 0, TAU); g.fillStyle = sealed ? C.green : C.red; g.fill();
  g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
  lock(g, R * 0.78, -R * 0.78 + 3, 0.62, !sealed);
  if (ip) pill(g, ip, 0, R + 24, { size: 20, fill: ipOk ? C.green : C.red, h: 32, padX: 12 });
  g.restore();
}

// ---------- «посылка»: изометрический кубик ----------
export function packetCube(g, iso, x, y, z, sealed, t) {
  const s = 0.46;
  const base = sealed ? C.orange : '#FFFFFF';
  const m = mat(base);
  iso.flat(g, x - s / 2 + 0.06, y - s / 2 + 0.06, s, s, 0.02, 'rgba(150,70,30,.20)');
  iso.box(g, x - s / 2, y - s / 2, z, s, s, s, m);
  if (sealed) {
    const [cx, cy] = iso.p(x, y, z + s / 2);
    g.save(); g.strokeStyle = alpha(C.orange, 0.6 + 0.3 * Math.sin(t * 8)); g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, cy, 44, 28, 0, 0, TAU); g.stroke(); g.restore();
  } else {
    iso.quadR(g, [x - s / 2, y - s / 2, z, s, s, s], 0.2, 0.3, 0.8, 0.4, 'rgba(120,60,30,.28)');
    iso.quadL(g, [x - s / 2, y - s / 2, z, s, s, s], 0.2, 0.3, 0.8, 0.4, 'rgba(120,60,30,.22)');
    iso.quadL(g, [x - s / 2, y - s / 2, z, s, s, s], 0.2, 0.55, 0.65, 0.65, 'rgba(120,60,30,.22)');
  }
}

// ---------- глаз-наблюдатель на башне ----------
// target: экранная точка [x,y], куда смотрит; mode 'watch' | 'blind' | 'idle'
export function eye(g, x, y, s, target, mode, t, k = 1) {
  g.save(); g.translate(x, y); g.scale(s * k, s * k);
  const rx = 46, ry = 30;
  g.shadowColor = 'rgba(120,50,20,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fillStyle = '#fff'; g.fill();
  g.shadowColor = 'transparent';
  g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.clip();
  let px = 0, py = 0;
  if (target && mode === 'watch') {
    const dx = target[0] - x, dy = target[1] - y, L = Math.hypot(dx, dy) || 1;
    px = (dx / L) * 16; py = (dy / L) * 9;
  }
  const iris = mode === 'watch' ? C.red : mode === 'blind' ? '#9C8A80' : C.ink;
  g.fillStyle = iris; g.beginPath(); g.arc(px, py, 19, 0, TAU); g.fill();
  g.fillStyle = '#17110E'; g.beginPath(); g.arc(px, py, 9, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 5, py - 6, 4, 0, TAU); g.fill();
  if (mode === 'blind') {
    // веко прикрывает глаз
    g.fillStyle = '#E7CDBE'; g.fillRect(-rx, -ry, rx * 2, ry * 1.25);
    g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-rx, ry * 0.25); g.lineTo(rx, ry * 0.25); g.stroke();
  }
  g.restore();
  g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
  // ресницы-брови
  g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(-rx * 0.9, -ry - 12); g.lineTo(rx * 0.7, -ry - (mode === 'watch' ? 2 : 14)); g.stroke();
  g.restore();
  if (mode === 'blind') {
    const wob = Math.sin(t * 6) * 4;
    text(g, '?', x + 56 * s, y - 40 * s + wob, { size: 56 * s, weight: 900, color: C.red, align: 'center' });
  }
}
