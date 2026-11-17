// Тест движка v3.1 — 5 секунд: вход маскота с пружиной, инерция дредов/шляпы/рук, каскад плашек,
// прыжок с растяжением и «класс» с подмигиванием. Показывает новые кривые (spring, softBack, outQuint),
// follow()/stagger()/pop() из core.js.
//   node render.js engine-test            → out/engine-test/engine-test.mp4
import { C, FONT, alpha, brandGrad } from '../engine/theme.js';
import { clamp, lerp, span, pulse, keys, ease, stagger, pop, TAU } from '../engine/core.js';
import { background, bubble, sparkle, rr } from '../engine/draw.js';
import { drawPirate, pose } from '../engine/pirate.js';
import { subtitles, header } from '../engine/hud.js';

export const meta = {
  name: 'engine-test', w: 1080, h: 1920, fps: 30, lufs: -15,
  voice: { name: 'ru-RU-DmitryNeural', rate: '+30%' }, lead: 0.4, tail: 0.2, fixed: 5.0,
};
export const script = `[hi] Йо-хо-хо! [new] Движок обновлён: [look] теперь всё плавно и живо!`;
export const fallback = { duration: 5, markers: { hi: 0.5, new: 1.75, look: 3.1 } };

const W = 1080, H = 1920;
const PX = 300, PY = 1335, PS = 1.55;
const CHIPS = [['Пружины и перелёт', C.orange], ['Инерция дредов и шляпы', C.pink], ['Живые глаза и рот', C.green]];

export function sfx(T) {
  const m = n => T.m(n);
  return [
    [0.05, 'whoosh', -8], [0.42, 'land', -12],
    ...CHIPS.map((_, i) => [m('new') + 0.25 + i * 0.22, 'pop', -8, { rate: 1 + i * 0.15 }]),
    [m('look') + 0.3, 'whoosh', -11], [m('look') + 0.62, 'chime', -7],
  ];
}

function chip(g, str, col, x, y, k) {
  if (k <= 0.001) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha *= clamp(k * 2);
  g.font = `800 31px ${FONT}`;
  const w = g.measureText(str).width + 92, h = 80;
  g.shadowColor = 'rgba(120,50,20,.22)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
  g.fillStyle = C.white; rr(g, 0, -h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = col; g.beginPath(); g.arc(42, 0, 15, 0, TAU); g.fill();
  g.strokeStyle = C.white; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(35, 0); g.lineTo(40, 6); g.lineTo(50, -6); g.stroke();
  g.fillStyle = C.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(str, 72, 2);
  g.restore();
}

export function setup(T) {
  const M = n => T.m(n), D = meta.fixed;   // ровно 5 секунд
  const hi = M('hi'), nw = M('new'), lk = M('look');
  // позы: переходы на «пружине» — руки и голова слегка перелетают и возвращаются
  const poseAt = keys([
    [0, pose('wow', { armL: 70, armR: 70, armL2: 10, armR2: 10 })],
    [0.5, pose('idle', { lid: 0.15, smile: 0.5 }), 'softBack'],
    [hi + 0.05, pose('idle', { lid: 0.15, smile: 0.5 })],
    [hi + 0.6, pose('wave'), 'spring'],
    [nw - 0.1, pose('wave')],
    [nw + 0.55, pose('point', { smile: 0.8 }), 'spring'],
    [lk - 0.05, pose('point', { smile: 0.8 })],
    [lk + 0.55, pose('cheer'), 'spring'],
    [lk + 1.05, pose('cheer')],
    [lk + 1.6, pose('like'), 'spring'],
    [D, pose('like')],
  ]);
  function draw(g, t) {
    background(g, W, H, t);
    // мягкий «прожектор» под маскотом
    const gl = g.createRadialGradient(PX, PY - 180, 20, PX, PY - 180, 520);
    gl.addColorStop(0, alpha(C.amber, 0.16)); gl.addColorStop(1, alpha(C.amber, 0));
    g.fillStyle = gl; g.fillRect(0, 0, W, H);

    // заголовок: слова выезжают каскадом
    header(g, [['Движок ', C.ink], ['v3.1', 'grad']], null, stagger(t, 0.25, 0, 0, 0.5, 'softBack'), { y: 370, size: 116 });
    const sk = stagger(t, 0.55, 0, 0, 0.5, 'outQuint');
    if (sk > 0) {
      g.save(); g.globalAlpha = sk; g.fillStyle = C.mute; g.font = `700 42px ${FONT}`; g.textAlign = 'center';
      g.fillText('плавнее · живее · аккуратнее', 540, 452 + (1 - sk) * 24); g.restore();
    }

    // плашки справа от маскота — каскад с отскоком
    CHIPS.forEach(([s, col], i) => chip(g, s, col, 505, 770 + i * 106, pop(t, nw + 0.25 + i * 0.22, 0.5)));

    // маскот: влетает снизу и приземляется на пружине, в финале подпрыгивает
    const p = poseAt(t);
    p.talk = T.mouth(t);
    const inY = (1 - ease.spring(clamp(t / 0.75))) * 620;
    const jump = pulse(t, lk + 0.3, lk + 0.85) * 70;
    drawPirate(g, PX, PY + inY, PS, p, t, { jump });
    // искры вокруг прыжка
    for (let i = 0; i < 9; i++) {
      const k = stagger(t, lk + 0.45, i, 0.05, 0.7, 'outQuint');
      if (k <= 0 || k >= 1) continue;
      const a = -Math.PI * (0.16 + 0.68 * (i / 8)), r = 270 + 150 * k;
      sparkle(g, PX + 40 + Math.cos(a) * r, PY - 380 + Math.sin(a) * r, 56 * Math.sin(k * Math.PI), i % 2 ? C.yellow : C.orange, t * 2 + i);
    }
    bubble(g, 'Йо-хо!', PX + 150, PY - 560, pop(t, hi + 0.15, 0.45) * (1 - span(t, nw - 0.35, nw - 0.1)), { size: 48, dx: 120 });

    subtitles(g, T, t, { y: 1420 });
    const f = 1 - span(t, 0, 0.2);
    if (f > 0) { g.fillStyle = alpha(C.bg, f); g.fillRect(0, 0, W, H); }
  }
  return { duration: D, draw, storyboard: [['вход', 0.45], ['привет', hi + 0.6], ['плашки', nw + 0.9], ['прыжок', lk + 0.6], ['класс', D - 0.3]] };
}
