// iso.js — изометрический «городок»: проекция, блоки, остров, здания-серверы, тоннель, глобус.
import { C, mat, shade, mix, alpha } from './theme.js';
import { TAU } from './core.js';

export class Iso {
  constructor(o = {}) {
    this.ox = o.ox ?? 563; this.oy = o.oy ?? 340; this.s = o.s ?? 2; this.hz = 34;
  }
  // мировые координаты (x,y — клетки, z — высота) -> экран
  p(x, y, z = 0) {
    const s = this.s;
    return [this.ox + (x - y) * 32 * s, this.oy + (x + y) * 16 * s - z * this.hz * s];
  }
  poly(g, pts, fill, stroke, lw = 1) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
  }
  flat(g, x, y, w, d, z, fill, stroke, lw) {
    this.poly(g, [this.p(x, y, z), this.p(x + w, y, z), this.p(x + w, y + d, z), this.p(x, y + d, z)], fill, stroke, lw);
  }
  // Блок. m = {top,left,right}. Видны: верх, «левая» грань (плоскость y+d), «правая» (плоскость x+w)
  box(g, x, y, z, w, d, h, m) {
    const P = (a, b, c) => this.p(a, b, c);
    this.poly(g, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], m.left);
    this.poly(g, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], m.right);
    this.poly(g, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], m.top);
    g.save();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(...P(x, y + d, z + h)); g.lineTo(...P(x + w, y + d, z + h)); g.lineTo(...P(x + w, y, z + h)); g.stroke();
    g.restore();
  }
  // прямоугольник на правой грани блока b=[x,y,z,w,d,h]; u вдоль d, v вверх (0..1)
  quadR(g, b, u0, v0, u1, v1, fill) {
    const [x, y, z, w, d, h] = b; const P = (u, v) => this.p(x + w, y + u * d, z + v * h);
    this.poly(g, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], fill);
  }
  quadL(g, b, u0, v0, u1, v1, fill) {
    const [x, y, z, w, d, h] = b; const P = (u, v) => this.p(x + u * w, y + d, z + v * h);
    this.poly(g, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], fill);
  }
  shadow(g, x, y, w, d, a = 0.14) {
    this.flat(g, x + 0.12, y + 0.12, w, d, 0, `rgba(150,70,30,${a})`);
  }
}

// выпуклая оболочка (для тоннеля)
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  const up = [];
  for (const p of pts.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------- ОСТРОВ ----------
export function island(g, iso, { x0, y0, x1, y1, thick = 0.75 }) {
  const P = (x, y, z) => iso.p(x, y, z);
  // тень под островом
  iso.poly(g, [P(x0 + 0.5, y0 + 0.5, -thick - 0.5), P(x1 + 0.5, y0 + 0.5, -thick - 0.5), P(x1 + 0.5, y1 + 0.5, -thick - 0.5), P(x0 + 0.5, y1 + 0.5, -thick - 0.5)], 'rgba(150,70,30,.10)');
  // боковые грани
  const L = g.createLinearGradient(...P(x0, y1, 0), ...P(x0, y1, -thick));
  L.addColorStop(0, '#FFD9BF'); L.addColorStop(1, '#F7B99A');
  iso.poly(g, [P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, -thick), P(x0, y1, -thick)], L);
  const R = g.createLinearGradient(...P(x1, y0, 0), ...P(x1, y0, -thick));
  R.addColorStop(0, '#FFC8A6'); R.addColorStop(1, '#F0A27F');
  iso.poly(g, [P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, -thick), P(x1, y0, -thick)], R);
  // верх
  iso.poly(g, [P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)], '#FFF1E4');
  // шахматка плиток
  for (let i = Math.ceil(x0); i < x1; i++) for (let j = Math.ceil(y0); j < y1; j++) {
    if ((i + j) % 2 === 0) iso.flat(g, i, j, 1, 1, 0, 'rgba(255,200,160,.22)');
  }
  g.save(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(...P(x0, y1, 0)); g.lineTo(...P(x1, y1, 0)); g.lineTo(...P(x1, y0, 0)); g.stroke(); g.restore();
}

// ---------- ДОРОГА ----------
export function road(g, iso, x0, x1, yc, wdt = 0.9, tint = '#FBE1CE', dashPhase = 0) {
  const y = yc - wdt / 2;
  iso.flat(g, x0, y, x1 - x0, wdt, 0.01, tint);
  iso.flat(g, x0, y, x1 - x0, 0.06, 0.012, 'rgba(255,255,255,.8)');
  iso.flat(g, x0, y + wdt - 0.06, x1 - x0, 0.06, 0.012, 'rgba(255,255,255,.8)');
  // штрих
  for (let x = x0 + ((dashPhase % 0.8) - 0.8); x < x1; x += 0.8) {
    const a = Math.max(x, x0), b = Math.min(x + 0.4, x1);
    if (b > a) iso.flat(g, a, yc - 0.03, b - a, 0.06, 0.013, 'rgba(255,255,255,.9)');
  }
}
export function roadV(g, iso, xc, y0, y1, wdt = 0.8, tint = '#FBE1CE') {
  const x = xc - wdt / 2;
  iso.flat(g, x, y0, wdt, y1 - y0, 0.01, tint);
  iso.flat(g, x, y0, 0.06, y1 - y0, 0.012, 'rgba(255,255,255,.8)');
  iso.flat(g, x + wdt - 0.06, y0, 0.06, y1 - y0, 0.012, 'rgba(255,255,255,.8)');
}

// ---------- ЗДАНИЯ-СЕРВЕРЫ ----------
// Серверная стойка-«дом»: ярусы с щелями и мигающими диодами
export function serverHouse(g, iso, x, y, w, d, floors, opt = {}) {
  const { base = '#FFFFFF', accent = C.orange, t = 0, seed = 1, roof = null, floorH = 0.62 } = opt;
  iso.shadow(g, x, y, w, d);
  for (let f = 0; f < floors; f++) {
    const z = f * floorH, m = mat(f % 2 ? shade(base, -0.02) : base);
    iso.box(g, x, y, z, w, d, floorH - 0.04, m);
    const b = [x, y, z, w, d, floorH - 0.04];
    // щели
    iso.quadR(g, b, 0.12, 0.30, 0.88, 0.42, 'rgba(120,60,30,.14)');
    iso.quadR(g, b, 0.12, 0.58, 0.88, 0.70, 'rgba(120,60,30,.14)');
    iso.quadL(g, b, 0.12, 0.30, 0.88, 0.42, 'rgba(120,60,30,.12)');
    iso.quadL(g, b, 0.12, 0.58, 0.88, 0.70, 'rgba(120,60,30,.12)');
    // диоды
    for (let k = 0; k < 4; k++) {
      const on = Math.sin(t * 4 + seed * 7 + f * 2.3 + k * 1.7) > -0.2;
      const col = k % 3 === 0 ? C.green : accent;
      iso.quadR(g, b, 0.16 + k * 0.09, 0.78, 0.2 + k * 0.09, 0.88, on ? col : '#E6CDBD');
    }
  }
  const top = floors * floorH;
  if (roof === 'dish') {
    const [cx, cy] = iso.p(x + w / 2, y + d / 2, top);
    g.save(); g.translate(cx, cy);
    const s = iso.s;
    g.strokeStyle = '#D9B8A3'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -20 * s); g.stroke();
    g.beginPath(); g.ellipse(0, -26 * s, 16 * s, 9 * s, -0.5, 0, TAU); g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = accent; g.lineWidth = 3 * s; g.stroke();
    g.beginPath(); g.ellipse(2 * s, -27 * s, 10 * s, 5 * s, -0.5, 0, TAU); g.fillStyle = '#FFD9C2'; g.fill();
    g.strokeStyle = '#D9B8A3'; g.lineWidth = 2.5 * s; g.beginPath(); g.moveTo(2 * s, -27 * s); g.lineTo(10 * s, -42 * s); g.stroke(); g.beginPath(); g.arc(10 * s, -42 * s, 3 * s, 0, TAU); g.fillStyle = accent; g.fill();
    g.restore();
  }
  if (roof === 'antenna') {
    const [cx, cy] = iso.p(x + w / 2, y + d / 2, top);
    const s = iso.s;
    g.save(); g.strokeStyle = '#D9B8A3'; g.lineWidth = 3.5 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 26 * s); g.stroke();
    g.beginPath(); g.arc(cx, cy - 28 * s, 4.5 * s, 0, TAU); g.fillStyle = accent; g.fill();
    // «вай-фай» дуги вверх
    const ph = (t * 1.1) % 1;
    for (let i = 0; i < 2; i++) {
      const q = (ph + i * 0.5) % 1;
      g.strokeStyle = alpha(accent, 1 - q); g.lineWidth = 3 * s;
      g.beginPath(); g.arc(cx, cy - 28 * s, (8 + q * 20) * s, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke();
    }
    g.restore();
  }
}

// Дерево-«облачко»
export function tree(g, iso, x, y, h = 1.1, col = '#FFB68A') {
  const [bx, by] = iso.p(x, y, 0), s = iso.s;
  g.fillStyle = 'rgba(150,70,30,.14)'; g.beginPath(); g.ellipse(bx + 6 * s, by + 3 * s, 15 * s, 7 * s, 0, 0, TAU); g.fill();
  g.fillStyle = '#C98A68'; g.fillRect(bx - 3 * s, by - h * 20 * s, 6 * s, h * 20 * s);
  const cy = by - h * 28 * s;
  for (const [dx, dy, r, c] of [[-8, 4, 12, shade(col, -0.08)], [8, 4, 12, shade(col, -0.04)], [0, -6, 15, col]]) {
    g.beginPath(); g.arc(bx + dx * s, cy + dy * s, r * s, 0, TAU); g.fillStyle = c; g.fill();
  }
}

// ---------- ГЛОБУС «ИНТЕРНЕТ» ----------
export function globe(g, iso, x, y, t, R = 1.0) {
  iso.shadow(g, x - 1, y - 1, 2, 2, 0.12);
  iso.box(g, x - 0.9, y - 0.9, 0, 1.8, 1.8, 0.5, mat('#FFFFFF'));
  const [cx, cy] = iso.p(x, y, 0.5 + R * 1.15), s = iso.s, r = R * 52 * s;
  const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  gr.addColorStop(0, C.amber); gr.addColorStop(0.5, C.orange); gr.addColorStop(1, C.pink);
  g.save();
  g.shadowColor = 'rgba(232,65,111,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = gr; g.fill();
  g.restore();
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.4 * s;
  for (let i = 0; i < 4; i++) {
    const ph = t * 0.5 + (i * Math.PI) / 4;
    g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(ph)) * r, r, 0, 0, TAU); g.stroke();
  }
  for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(cx - r, cy + k * r); g.lineTo(cx + r, cy + k * r); g.stroke(); }
  const hg = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx - r * 0.4, cy - r * 0.45, r * 0.9);
  hg.addColorStop(0, 'rgba(255,255,255,.45)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hg; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.restore();
  // кольцо-орбита со спутником
  g.save(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3 * s;
  g.beginPath(); g.ellipse(cx, cy, r * 1.35, r * 0.38, -0.35, 0, TAU); g.stroke();
  const a = t * 1.4, sx = cx + Math.cos(a) * r * 1.35, sy = cy + Math.sin(a) * r * 0.38;
  const rx = Math.cos(-0.35) * (sx - cx) - Math.sin(-0.35) * (sy - cy), ry = Math.sin(-0.35) * (sx - cx) + Math.cos(-0.35) * (sy - cy);
  g.beginPath(); g.arc(cx + rx, cy + ry, 6 * s, 0, TAU); g.fillStyle = C.yellow; g.fill();
  g.restore();
  return [cx, cy - r - 14 * s];
}

// ---------- ТОННЕЛЬ ----------
// from..to по x вдоль дороги y=yc, k — степень «выросшести» 0..1
export function tunnel(g, iso, x0, x1, yc, k, t, part = 'all') {
  if (k <= 0.001) return;
  const xe = x0 + (x1 - x0) * k, r = 0.84, zc = 0.95, zr = 0.88, N = 24;
  const ring = x => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return iso.p(x, yc + Math.cos(a) * r, zc + Math.sin(a) * zr); });
  const A = ring(x0), B = ring(xe);
  const H = hull(A.concat(B));
  if (part === 'back' || part === 'all') {
    const [ax, ay] = iso.p(x0, yc, zc), [bx, by] = iso.p(xe, yc, zc);
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, 'rgba(255,107,61,.30)'); gr.addColorStop(1, 'rgba(232,65,111,.30)');
    iso.poly(g, H, gr);
  }
  if (part === 'front' || part === 'all') {
    g.save();
    g.beginPath(); H.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = 'rgba(255,107,61,.10)'; g.fill();
    g.shadowColor = 'rgba(255,107,61,.55)'; g.shadowBlur = 28;
    g.strokeStyle = 'rgba(255,107,61,.85)'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke();
    g.shadowBlur = 0;
    // кольца
    for (const R of [A, B]) {
      g.beginPath(); R.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.stroke();
      g.strokeStyle = C.orange; g.lineWidth = 2; g.stroke();
    }
    // бегущие огоньки по трубе
    g.beginPath(); H.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    for (const [va, vz] of [[0.0, 1.25], [0.5, 0.2], [-0.6, 0.95], [0.6, 0.75]]) {
      for (let i = 0; i < 6; i++) {
        const u = ((t * 0.9 + i / 6 + va) % 1) * (xe - x0);
        const [px, py] = iso.p(x0 + u, yc + va * r * 0.8, zc + (vz - 0.8) * zr);
        const [qx, qy] = iso.p(x0 + u + 0.35, yc + va * r * 0.8, zc + (vz - 0.8) * zr);
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
      }
    }
    g.restore();
  }
}

// ---------- АРКА-ВОРОТА VPN ----------
export function gate(g, iso, x, yc, partBack) {
  const m = mat(C.orange);
  if (partBack) {
    iso.box(g, x - 0.12, yc - 1.0, 0, 0.24, 0.24, 1.9, m);
  } else {
    iso.box(g, x - 0.12, yc + 0.76, 0, 0.24, 0.24, 1.9, m);
    iso.box(g, x - 0.14, yc - 1.0, 1.9, 0.28, 2.0, 0.3, mat(C.pink));
  }
}
