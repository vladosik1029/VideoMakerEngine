// pirate.js — маскот «Пират» (по аватарке автора). Риг на параметрах: меняешь числа — меняется поза.
// Система координат: ноль в центре стоп, вверх = минус по y, рост ≈ 370 единиц (до верха шляпы).
//
// v3.1: тот же персонаж и те же параметры, но живее:
//   • инерция: дреды, бусины, серьга, шляпа и предплечья «догоняют» движение и чуть перелетают
//     (считается из истории позы keys() — без состояния, кадр по-прежнему рисуется в любой момент);
//   • ступни стоят на полу, корпус дышит и пружинит на ногах; в прыжке тело вытягивается, тень сжимается;
//   • мягкое моргание в случайные моменты, живые зрачки с радужкой, прищур при улыбке;
//   • рот — одна форма от линии до открытого (зубы, язык), усы и бородка двигаются вместе с ним;
//   • кисти с большим пальцем, указательный палец (point), «класс» (thumb); руки рисуются поверх головы;
//   • новые параметры: lookY, point, thumb, joy (смеющиеся глаза), wink; новые позы: laugh, sad, like, wow.
import { TAU, clamp, lerp, follow, smoothstep, hash, noise } from './core.js';

const OUT = '#3A2216', SKIN = '#D99C5F', SKIN2 = '#C58650', HAIR = '#6E4226', HAIR_D = '#47291a';
const GREEN = '#2F9E5B', GREEN_D = '#1D6B3C';
const HAT = '#262229', BAND = '#D6402E', BONE = '#F1E6CF';

// Поведение параметров:
//  lid   0..1  веки (0 — глаза раскрыты, 1 — закрыты);       brow -1 злой … +1 удивлённый
//  smile -1..1 улыбка/грусть;  open 0..1 открытый рот;        tilt° наклон головы;  lean° наклон корпуса
//  armL/armR  угол руки: 0 вниз, 90 в сторону, 180 вверх;     armL2/armR2 сгиб предплечья (°)
//  wave — размах махания правой рукой (°);  look -1..1 взгляд по горизонтали, lookY -1..1 по вертикали;
//  hat — приподнять шляпу;  bob — амплитуда покачивания
//  point 0..1 — указательный палец правой руки;  thumb 0..1 — большой палец вверх («класс»)
//  joy 0..1 — глаза-дуги (смеётся);  wink 0..1 — подмигивание правым глазом
const EXTRA = { lookY: 0, point: 0, thumb: 0, joy: 0, wink: 0 };
export const POSES = {
  idle:   { lid: 0.45, brow: -0.25, smile: 0, open: 0, tilt: 0, lean: 0, armL: 9, armL2: 6, armR: 9, armR2: 6, wave: 0, look: 0, hat: 0, bob: 1, ...EXTRA },
  wave:   { lid: 0.12, brow: 0.25, smile: 0.9, open: 0.25, tilt: 4, lean: -1, armL: 8, armL2: 6, armR: 150, armR2: 0, wave: 24, look: 0, hat: 0.2, bob: 1.4 },
  shrug:  { lid: 0.3, brow: 0.9, smile: -0.25, open: 0, tilt: -6, lean: 0, armL: 62, armL2: 78, armR: 62, armR2: 78, wave: 0, look: 0, hat: 0, bob: 0.6 },
  hmm:    { lid: 0.6, brow: -0.8, smile: -0.2, open: 0, tilt: -7, lean: 0, armL: 9, armL2: 6, armR: 70, armR2: 120, wave: 0, look: 0.8, hat: 0, bob: 0.6 },
  cheer:  { lid: 0.08, brow: 0.6, smile: 1, open: 0.8, tilt: 3, lean: 0, armL: 144, armL2: -16, armR: 144, armR2: -16, wave: 8, look: 0, hat: 0.9, bob: 3 },
  point:  { lid: 0.2, brow: 0.1, smile: 0.5, open: 0.1, tilt: 3, lean: -2, armL: 9, armL2: 6, armR: 98, armR2: -6, wave: 0, look: 0.7, hat: 0, bob: 1, point: 1 },
  alarm:  { lid: 0.0, brow: 1, smile: -0.6, open: 0.5, tilt: -4, lean: 2, armL: 55, armL2: 95, armR: 55, armR2: 95, wave: 0, look: 0.9, hat: 0.6, bob: 0.4 },
  angry:  { lid: 0.35, brow: -1, smile: -0.8, open: 0, tilt: 5, lean: -2, armL: 20, armL2: 40, armR: 20, armR2: 40, wave: 0, look: 0.8, hat: 0, bob: 0.5 },
  smug:   { lid: 0.55, brow: -0.3, smile: 0.8, open: 0, tilt: -5, lean: 1, armL: 35, armL2: 120, armR: 35, armR2: 120, wave: 0, look: 0, hat: 0.3, bob: 0.8 },
  phone:  { lid: 0.5, brow: -0.1, smile: 0.1, open: 0, tilt: 6, lean: 0, armL: 9, armL2: 6, armR: 40, armR2: 100, wave: 0, look: 0.6, hat: 0, bob: 0.8 },
  // ── новые в v3.1 ──
  laugh:  { lid: 0.3, brow: 0.5, smile: 1, open: 0.9, tilt: -5, lean: -3, armL: 28, armL2: 100, armR: 28, armR2: 100, wave: 0, look: 0, hat: 0.5, bob: 3.2, joy: 1 },
  sad:    { lid: 0.62, brow: 0.85, smile: -0.85, open: 0, tilt: 7, lean: 3, armL: 5, armL2: 3, armR: 5, armR2: 3, wave: 0, look: -0.2, lookY: 0.9, hat: 0, bob: 0.4 },
  like:   { lid: 0.2, brow: 0.3, smile: 0.9, open: 0.15, tilt: -5, lean: -1, armL: 9, armL2: 6, armR: 62, armR2: 112, wave: 0, look: 0, hat: 0.2, bob: 1.2, thumb: 1, wink: 1 },
  wow:    { lid: 0.0, brow: 1, smile: 0.1, open: 0.75, tilt: -2, lean: 3, armL: 36, armL2: 18, armR: 36, armR2: 18, wave: 0, look: 0, hat: 1, bob: 0.5 },
};
// talk — рот по голосу (0..1, обычно T.mouth(t)); добавляется к open
export const pose = (name, over = {}) => ({ ...POSES.idle, ...POSES[name], ...over });

const rad = d => (d * Math.PI) / 180;
const num = v => (typeof v === 'number' && v === v ? v : 0);

function P(g, fn, fill, lw = 5, stroke = OUT) {
  g.beginPath(); fn(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function seg(g, x0, y0, x1, y1, w, col, outline = OUT) {
  g.lineCap = 'round';
  g.strokeStyle = outline; g.lineWidth = w + 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
// точка на кубической кривой Безье
function bez(p0, p1, p2, p3, u) {
  const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
// поворот точки вокруг центра (градусы, по часовой — как в canvas)
function rot(pt, c, deg) {
  const r = rad(deg), cs = Math.cos(r), sn = Math.sin(r), dx = pt[0] - c[0], dy = pt[1] - c[1];
  return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
}

// моргание: мягкое закрытие-открытие ~0,2 с в «случайные» моменты (раз в ~3 с), иногда двойное
function blinkAt(t, seed = 0) {
  const period = 3.2, tt = t + seed * 1.37, c = Math.floor(tt / period), u = tt - c * period;
  const b0 = 1.2 + hash(c + seed * 7.1) * 1.3;
  const one = x => (x > 0 && x < 0.2 ? Math.pow(Math.sin((x / 0.2) * Math.PI), 0.7) : 0);
  let v = one(u - b0);
  if (hash(c * 3.3 + 1.7 + seed) > 0.72) v = Math.max(v, one(u - b0 - 0.3));
  return v;
}

// инерция: насколько «хвосты» отстали от движения позы (по истории keys())
function inertia(pr) {
  const at = pr && typeof pr._at === 'function' ? pr._at : null;
  if (!at) return { head: 0, armL: 0, armR: 0, hat: 0 };
  const t0 = num(pr._t), cache = [];
  const S = i => cache[i] || (cache[i] = at(t0 - i / 30));
  return {
    head: follow(i => num(S(i).tilt) + num(S(i).lean), { w: 13, z: 0.26 }),
    armL: follow(i => num(S(i).armL) + num(S(i).armL2) * 0.5, { w: 17, z: 0.4 }),
    armR: follow(i => num(S(i).armR) + num(S(i).armR2) * 0.5, { w: 17, z: 0.4 }),
    hat: follow(i => num(S(i).hat), { w: 14, z: 0.3 }),
  };
}

// opt: flip — отразить; alpha; jump — высота прыжка (px); shades / stache 0..1 — тёмные очки / накладные усы;
//      blink: false — не моргать (обложки, листы поз);
//      seed — сдвиг фаз (моргание, покачивание), чтобы два пирата в кадре не двигались синхронно
export function drawPirate(g, x, y, sc, pr, t, opt = {}) {
  const p = { ...POSES.idle, ...pr };
  const seed = opt.seed ?? 0;
  const F = inertia(pr);
  const jump = Math.max(0, opt.jump || 0), air = smoothstep(0, 26, jump);
  g.save();
  g.translate(x, y); g.scale((opt.flip ? -1 : 1) * sc, sc);
  g.globalAlpha *= opt.alpha ?? 1;
  // тень: в прыжке сжимается и бледнеет
  const shK = 1 - Math.min(0.42, jump / 240);
  g.fillStyle = `rgba(150,70,30,${(0.18 * (0.55 + 0.45 * shK)).toFixed(3)})`;
  g.beginPath(); g.ellipse(0, 3, 78 * shK, 15 * shK, 0, 0, TAU); g.fill();

  g.translate(0, -jump);
  if (air > 0) g.scale(1 - air * 0.03, 1 + air * 0.045);            // в полёте тело чуть вытягивается
  g.rotate(rad(p.lean));
  const ph = t * 3.2 + seed * 2.1;
  const by = Math.sin(ph) * 3 * p.bob * (1 - air * 0.6);            // корпус пружинит на ногах
  const hb = Math.sin(ph - 0.7) * 1.1 * p.bob;                       // голова — с запаздыванием

  // ноги: ступни стоят, колени «дышат» вместе с корпусом
  for (const s of [-1, 1]) P(g, g => g.roundRect(s < 0 ? -36 : 7, -56 + by, 29, 52 - by, 9), '#5B3A29');
  for (const s of [-1, 1]) {
    P(g, g => g.ellipse(s * 24, -3, 24, 11, 0, 0, TAU), '#2A1A12');
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3.5; g.lineCap = 'round';
    g.beginPath(); g.ellipse(s * 24, -4, 15, 5.5, 0, Math.PI * 1.15, Math.PI * 1.75); g.stroke();
  }

  g.translate(0, by);
  // шея
  P(g, g => g.roundRect(-19, -158, 38, 36, 10), SKIN2, 5);
  // торс
  const torso = g => { g.moveTo(-56, -128); g.quadraticCurveTo(0, -146, 56, -128); g.lineTo(50, -48); g.quadraticCurveTo(0, -38, -50, -48); g.closePath(); };
  P(g, torso, GREEN, 6, GREEN_D);
  g.save(); g.beginPath(); torso(g); g.clip();                        // мягкая тень по низу и светлый блик на плече
  g.fillStyle = 'rgba(20,80,45,.22)'; g.beginPath(); g.ellipse(0, -36, 70, 22, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.ellipse(-30, -126, 26, 12, -0.2, 0, TAU); g.fill();
  g.restore();
  P(g, g => g.ellipse(0, -134, 27, 11, 0, 0, TAU), '#257E49', 5, GREEN_D);
  // надпись LOL
  g.save(); g.font = '900 34px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  [['L', -30, '#E5483E'], ['O', 0, '#F2B632'], ['L', 30, '#3C9BD8']].forEach(([ch, dx, col]) => {
    g.lineWidth = 7; g.strokeStyle = GREEN_D; g.strokeText(ch, dx, -78); g.fillStyle = col; g.fillText(ch, dx, -78);
  });
  g.restore();

  // руки: плечо → локоть → кисть. Предплечье отстаёт от плеча и перелетает (инерция), в покое слегка покачивается
  const armGeom = (sgn, a, b, lag, wave) => {
    const idle = Math.sin(t * 1.7 + sgn * 1.3 + seed) * 1.6 * Math.min(1, p.bob);
    const sx = sgn * 52, sy = -118;
    const r1 = rad(a + idle), ex = sx + sgn * Math.sin(r1) * 54, ey = sy + Math.cos(r1) * 54;
    const r2 = rad(a + idle + b + wave + clamp(lag * 0.32, -26, 26));
    const dx = sgn * Math.sin(r2), dy = Math.cos(r2);
    return { sgn, sx, sy, ex, ey, hx: ex + dx * 56, hy: ey + dy * 56, dx, dy };
  };
  const sleeve = A => {
    seg(g, A.sx, A.sy, A.ex, A.ey, 36, GREEN, GREEN_D);
    // манжета рукава
    const ux = (A.ex - A.sx) / 54, uy = (A.ey - A.sy) / 54, cx = A.sx + ux * 47, cy = A.sy + uy * 47;
    g.strokeStyle = GREEN_D; g.lineWidth = 3.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - uy * 15, cy + ux * 15); g.lineTo(cx + uy * 15, cy - ux * 15); g.stroke();
  };
  const forearm = (A, point, thumb) => {
    seg(g, A.ex, A.ey, A.hx, A.hy, 24, SKIN);
    // сторона большого пальца: рука вбок — вверх, рука вверх — к голове
    const nx = A.sgn * A.dy, ny = -A.sgn * A.dx;
    if (point > 0.02) seg(g, A.hx, A.hy, A.hx + A.dx * (14 + 20 * point), A.hy + A.dy * (14 + 20 * point), 11, SKIN);
    const tl = 13 + 15 * thumb, tk = thumb > 0.02 ? 1 : 0.55 + 0.45 * clamp(1 - A.dy);
    seg(g, A.hx + nx * 4, A.hy + ny * 4, A.hx + nx * tl * tk - A.dx * 3, A.hy + ny * tl * tk - A.dy * 3, 9 + thumb * 2, SKIN);
    P(g, g => g.arc(A.hx, A.hy, 17, 0, TAU), SKIN, 5);
    // костяшки: два коротких штриха, когда кисть сжата (point / thumb)
    const fist = Math.max(point, thumb);
    if (fist > 0.3) {
      g.strokeStyle = 'rgba(58,34,22,.55)'; g.lineWidth = 3; g.lineCap = 'round';
      for (const o of [-5, 4]) { g.beginPath(); g.moveTo(A.hx - nx * (6 - o * 0.2) + A.dx * o, A.hy - ny * 6 + A.dy * o); g.lineTo(A.hx - nx * 12 + A.dx * o, A.hy - ny * 12 + A.dy * o); g.stroke(); }
    }
  };
  const AL = armGeom(-1, p.armL, p.armL2, F.armL, 0);
  const AR = armGeom(1, p.armR, p.armR2, F.armR, Math.sin(t * 11) * p.wave);
  sleeve(AL); sleeve(AR);

  // голова
  g.save();
  g.translate(0, -140); g.rotate(rad(p.tilt)); g.translate(0, 140 + hb);
  // дреды висят «по отвесу»: компенсируют наклон головы, отстают от рывков и качаются
  const hang = -(p.tilt + p.lean) * 0.8, lagD = clamp(-F.head * 0.85, -16, 16);
  const dread = (sgn, back) => {
    const sway = Math.sin(t * 2.4 + seed + (back ? 0.9 : 0) + sgn * 0.4) * (back ? 2.6 : 2.0);
    const th = hang + lagD * (back ? 1.15 : 1) + sway + sgn * air * (back ? 9 : 6);
    const R = back ? [sgn * 70, -262] : [sgn * 78, -268];
    const pts = back
      ? [R, [sgn * 118, -238], [sgn * 127, -204], [sgn * 122, -168]]
      : [R, [sgn * 112, -230], [sgn * 108, -190], [sgn * 104, -146]];
    const c1 = rot(pts[1], R, th * 0.25), c2 = rot(pts[2], R, th * 0.7), tip = rot(pts[3], R, th);
    g.lineCap = 'round';
    for (const [w, col] of back ? [[22, OUT], [13, HAIR_D]] : [[26, OUT], [17, HAIR]]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(R[0], R[1]); g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], tip[0], tip[1]); g.stroke();
    }
    // «плетение»: косые штрихи вдоль дреда
    g.strokeStyle = back ? 'rgba(20,10,5,.5)' : HAIR_D; g.lineWidth = 2.5;
    for (let i = 0; i < (back ? 4 : 5); i++) {
      const [xx, yy] = bez(R, c1, c2, tip, 0.3 + i * (back ? 0.15 : 0.13));
      g.beginPath(); g.moveTo(xx - 6, yy - 2); g.lineTo(xx + 6, yy + 3); g.stroke();
    }
    return { tip, ang: Math.atan2(tip[1] - c2[1], tip[0] - c2[0]) - Math.PI / 2 };
  };
  const bead = (D, col, off = 0, h = 22) => {
    g.save(); g.translate(D.tip[0], D.tip[1]); g.rotate(D.ang);
    P(g, g => g.roundRect(-9, -8 + off, 18, h, 5), col, 4);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-5, -5 + off, 3.5, h - 8);
    g.restore();
  };
  dread(-1, true); dread(1, true);
  // уши (правое почти скрыто дредом) + серьга-маятник
  P(g, g => g.ellipse(86, -216, 15, 20, 0, 0, TAU), SKIN, 5);
  P(g, g => g.ellipse(-86, -216, 17, 22, 0, 0, TAU), SKIN, 5);
  g.strokeStyle = SKIN2; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.arc(-88, -216, 8, Math.PI * 0.6, Math.PI * 1.45); g.stroke();
  const DL = dread(-1, false), DR = dread(1, false);
  bead(DL, '#3E7CB8'); bead(DR, '#7B5BB8', -20, 16); bead(DR, '#F2B632');
  g.save(); g.translate(-90, -199); g.rotate(rad(hang * 0.8 + clamp(-F.head * 1.3, -24, 24) + Math.sin(t * 3.1 + seed) * 3));
  g.strokeStyle = OUT; g.lineWidth = 8; g.beginPath(); g.arc(0, 9, 8, 0, TAU); g.stroke();
  g.strokeStyle = '#F2B632'; g.lineWidth = 4.5; g.beginPath(); g.arc(0, 9, 8, 0, TAU); g.stroke();
  g.restore();

  // лицо
  const face = g => { g.moveTo(-86, -246); g.bezierCurveTo(-86, -300, 86, -300, 86, -246); g.lineTo(80, -200); g.bezierCurveTo(72, -152, 40, -128, 0, -128); g.bezierCurveTo(-40, -128, -72, -152, -80, -200); g.closePath(); };
  P(g, face, SKIN, 6);
  g.save(); g.beginPath(); face(g); g.clip();
  g.fillStyle = 'rgba(120,60,20,.17)'; g.fillRect(-90, -300, 180, 36 - p.hat * 10);                  // тень от шляпы на лбу
  g.fillStyle = `rgba(232,105,61,${(0.13 + 0.09 * Math.max(0, p.smile)).toFixed(3)})`;               // румянец
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 60, -189, 15, 9, 0, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(120,60,20,.10)'; g.beginPath(); g.ellipse(0, -122, 60, 16, 0, 0, TAU); g.fill();   // тень под подбородком
  g.restore();

  // глаза
  const blink = opt.blink === false ? 0 : blinkAt(t, seed);
  const dart = noise(t * 0.9, 3 + seed) * 1.6;                       // лёгкие «живые» движения зрачков
  const joyK = smoothstep(0.2, 0.8, p.joy);
  const squint = clamp(Math.max(p.joy, (p.smile - 0.55) * 0.55));    // нижнее веко приподнимается при улыбке
  const eye = (cx, cy, wink) => {
    const rx = 30, ry = 27;
    if (joyK < 1) {
      g.save(); g.globalAlpha *= 1 - joyK;
      P(g, g => g.ellipse(cx, cy, rx, ry, 0, 0, TAU), '#FFFFFF', 0);
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip();
      const px = cx + p.look * 9 + dart, py = cy + 3 + p.lookY * 7;
      g.fillStyle = '#4A2A14'; g.beginPath(); g.arc(px, py, 14.5, 0, TAU); g.fill();
      g.fillStyle = '#17110E'; g.beginPath(); g.arc(px, py, 11.5, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 4.5, py - 5, 4.6, 0, TAU); g.fill();
      g.beginPath(); g.arc(px + 4.5, py + 4.5, 1.9, 0, TAU); g.fill();
      // верхнее веко
      const lid = Math.max(p.lid, blink, wink);
      const ly = cy - ry + lid * ry * 2;
      g.fillStyle = 'rgba(120,60,20,.14)'; g.fillRect(cx - rx - 2, ly, rx * 2 + 4, 5);      // тень века на белке
      g.fillStyle = SKIN; g.fillRect(cx - rx - 2, cy - ry - 6, rx * 2 + 4, ly - (cy - ry - 6));
      // нижнее веко (прищур)
      const low = cy + ry + 2 - squint * 13;
      if (squint > 0.01) { g.beginPath(); g.moveTo(cx - rx - 2, cy + ry + 8); g.lineTo(cx - rx - 2, low + 5); g.quadraticCurveTo(cx, low - 5, cx + rx + 2, low + 5); g.lineTo(cx + rx + 2, cy + ry + 8); g.closePath(); g.fill(); }
      g.strokeStyle = OUT; g.lineWidth = 5.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - rx, ly); g.quadraticCurveTo(cx, ly + 2, cx + rx, ly); g.stroke();
      if (squint > 0.01) { g.lineWidth = 4; g.beginPath(); g.moveTo(cx - rx, low + 5); g.quadraticCurveTo(cx, low - 5, cx + rx, low + 5); g.stroke(); }
      g.restore();
      P(g, g => g.ellipse(cx, cy, rx, ry, 0, 0, TAU), null, 5.5);
      g.restore();
    }
    if (joyK > 0) {                                                   // смеющиеся глаза-дуги
      g.save(); g.globalAlpha *= joyK;
      g.strokeStyle = OUT; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - 25, cy + 9); g.quadraticCurveTo(cx, cy - 21, cx + 25, cy + 9); g.stroke();
      g.restore();
    }
  };
  eye(-40, -224, 0); eye(40, -224, clamp(p.wink));
  // брови
  const brow = (cx, sgn) => {
    g.save(); g.translate(cx, -262 - Math.max(0, p.brow) * 11 + Math.max(0, -p.brow) * 3 + blink * 1.5);
    g.rotate(rad(sgn * -p.brow * 18));
    P(g, g => g.roundRect(-33, -9, 66, 19, 8), '#1B1210', 3); g.restore();
  };
  brow(-40, 1); brow(40, -1);
  // тёмные очки (opt.shades 0..1 — съезжают со шляпы на глаза)
  if (opt.shades > 0) {
    const k = Math.min(1, opt.shades), oy = (1 - k) * -70;
    g.save(); g.translate(0, oy); g.globalAlpha *= Math.min(1, k * 3);
    g.strokeStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-76, -232); g.lineTo(-88, -226); g.moveTo(76, -232); g.lineTo(88, -226); g.moveTo(-8, -230); g.quadraticCurveTo(0, -238, 8, -230); g.stroke();
    for (const cx of [-40, 40]) {
      P(g, g => g.roundRect(cx - 36, -252, 72, 50, [12, 12, 24, 24]), '#17110E', 5, '#000');
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(cx - 24, -244); g.lineTo(cx - 8, -244); g.lineTo(cx - 22, -214); g.lineTo(cx - 30, -222); g.closePath(); g.fill();
    }
    g.restore();
  }
  // рот: одна форма от линии (закрыт) до открытого — без скачка; челюсть тянет бородку вниз
  const my = -156, open = clamp(Math.max(p.open, (p.talk ?? 0) * 0.85));
  const jaw = open * 9;
  // бородка
  g.save(); g.translate(0, jaw);
  P(g, g => { g.moveTo(-36, -150 - jaw * 0.6); g.bezierCurveTo(-34, -126, -12, -110, 0, -110); g.bezierCurveTo(12, -110, 34, -126, 36, -150 - jaw * 0.6); g.bezierCurveTo(20, -140 - jaw, -20, -140 - jaw, -36, -150 - jaw * 0.6); g.closePath(); }, HAIR, 5);
  g.strokeStyle = HAIR_D; g.lineWidth = 2.5; g.lineCap = 'round';
  for (const dx of [-9, 0, 9]) { g.beginPath(); g.moveTo(dx, -127); g.lineTo(dx * 0.8, -118); g.stroke(); }
  g.restore();
  {
    const mw = 18 + Math.max(0, p.smile) * 3 - open * 2;
    const sm = p.smile * 20 * (1 - open * 0.45);
    const oK = smoothstep(0, 0.3, open);
    const up = my + lerp(sm, sm * 0.3 - 2, oK), lo = my + sm + open * 40;
    const mouth = g => { g.moveTo(-mw, my); g.quadraticCurveTo(0, up, mw, my); g.quadraticCurveTo(0, lo, -mw, my); g.closePath(); };
    P(g, mouth, '#3B1717', 0);
    if (oK > 0.2) {
      g.save(); g.beginPath(); mouth(g); g.clip();
      g.globalAlpha *= smoothstep(0.2, 0.7, oK);
      g.fillStyle = '#E86A6F'; g.beginPath(); g.ellipse(0, my + (lo - my) * 0.5 + 3, 12, 6 + open * 3, 0, 0, TAU); g.fill();   // язык
      g.fillStyle = '#FFF8EC'; g.fillRect(-mw, my - 8, mw * 2, 8 + 3 + open * 4);                                              // зубы
      g.restore();
    }
    P(g, mouth, null, 4.5);
  }
  // нос
  P(g, g => g.ellipse(2, -198, 19, 15, 0, 0, TAU), SKIN2, 5);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-4, -203, 6, 3.5, -0.3, 0, TAU); g.fill();
  // усы: кончики поднимаются с улыбкой и опускаются с грустью
  {
    const e = -166 - p.smile * 6 + open * 2;
    P(g, g => { g.moveTo(0, -184); g.bezierCurveTo(-22, -194, -56, -186, -62, e); g.bezierCurveTo(-48, e + 6, -22, -168, 0, -174); g.bezierCurveTo(22, -168, 48, e + 6, 62, e); g.bezierCurveTo(56, -186, 22, -194, 0, -184); g.closePath(); }, HAIR, 5);
  }
  // накладные усы (opt.stache 0..1 — «приклеиваются» с подскоком)
  if (opt.stache > 0) {
    const k = Math.min(1, opt.stache);
    g.save(); g.translate(0, -176); g.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); g.globalAlpha *= Math.min(1, k * 2);
    P(g, g => { g.moveTo(0, -8); g.bezierCurveTo(-30, -22, -70, -18, -86, 4); g.bezierCurveTo(-96, 18, -112, 10, -108, -6); g.bezierCurveTo(-118, 16, -96, 34, -74, 22); g.bezierCurveTo(-50, 12, -24, 8, 0, 10);
      g.bezierCurveTo(24, 8, 50, 12, 74, 22); g.bezierCurveTo(96, 34, 118, 16, 108, -6); g.bezierCurveTo(112, 10, 96, 18, 86, 4); g.bezierCurveTo(70, -18, 30, -22, 0, -8); g.closePath(); }, '#1B1210', 4);
    g.restore();
  }
  // шляпа: приподнимается (hat), подпрыгивает с инерцией и чуть запаздывает за наклоном головы
  g.save();
  g.translate(0, -p.hat * 16 - air * 7 + clamp(F.hat * 14, -10, 10)); g.rotate(rad(p.hat * -3));
  g.translate(0, -276); g.rotate(rad(clamp(-F.head * 0.4, -6, 6))); g.translate(0, 276);
  const hat = g => { g.moveTo(-122, -272); g.bezierCurveTo(-136, -302, -96, -334, -72, -358); g.bezierCurveTo(-38, -392, 38, -392, 72, -358); g.bezierCurveTo(96, -334, 136, -302, 122, -272); g.bezierCurveTo(92, -254, 44, -270, 0, -270); g.bezierCurveTo(-44, -270, -92, -254, -122, -272); g.closePath(); };
  P(g, hat, HAT, 6);
  g.save(); g.beginPath(); hat(g); g.clip();                          // блик на тулье и тень под лентой
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-92, -318); g.quadraticCurveTo(-60, -366, -8, -376); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-130, -264, 260, 14);
  g.restore();
  P(g, g => g.roundRect(-84, -292, 168, 30, 9), BAND, 5);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(-76, -288, 152, 7, 4); g.fill();
  // череп и кости
  g.strokeStyle = OUT; g.lineWidth = 17; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-34, -366); g.lineTo(34, -330); g.moveTo(34, -366); g.lineTo(-34, -330); g.stroke();
  g.strokeStyle = BONE; g.lineWidth = 10;
  g.beginPath(); g.moveTo(-34, -366); g.lineTo(34, -330); g.moveTo(34, -366); g.lineTo(-34, -330); g.stroke();
  P(g, g => { g.arc(0, -352, 21, 0, TAU); g.roundRect(-13, -346, 26, 28, 6); }, BONE, 4);
  g.fillStyle = HAT;
  g.beginPath(); g.arc(-8, -352, 6, 0, TAU); g.arc(8, -352, 6, 0, TAU); g.fill();
  g.fillRect(-3, -341, 6, 6);
  g.restore();
  g.restore(); // голова

  // предплечья и кисти — поверх головы (рука машет/думает перед лицом, а не прячется за ним)
  forearm(AL, 0, 0);
  forearm(AR, clamp(p.point), clamp(p.thumb));
  g.restore();
}
