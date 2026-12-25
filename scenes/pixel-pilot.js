import { C, FONT, shade } from '../engine/theme.js';
import { clamp, hash } from '../engine/core.js';
import { PIXEL_SIZE, pixelArtwork } from '../engine/pixel.js';
import { piratePerformance } from '../engine/pirate.js';
import { drawPixelPirate } from '../engine/pirate-pixel.js';

export const meta = {
  name: 'pixel-pilot', style: 'pixel', w: 1080, h: 1920, fps: 30, markers: [.55, 2.4, 4.3],
};
export const fallback = { duration: 5 };

const dusk = ['#332021', C.ink, shade(C.pink, -.57), C.pink, C.orange, C.amber];
const water = shade(C.ink, .08);
const stages = ['Пакет', 'Шифрование', 'В пути'];

export function setup(T) {
  const mascot = piratePerformance(T, [[0, 'wave'], [1.65, 'explain'], [3.7, 'point']]);
  function draw(g, t) {
    const stage = t < 1.65 ? 0 : t < 3.7 ? 1 : 2;
    pixelArtwork(g, box => {
      const card = (x, y, w, h, bg, edge) => {
        box(x + 1, y + 2, w, h, C.ink);
        box(x, y, w, h, bg);
        box(x, y, w, 1, edge);
        box(x, y + h - 1, w, 1, edge);
      };

      dusk.forEach((color, i) => {
        const y = i * 12;
        box(0, y, 72, 12, color);
        if (i > 0) for (let x = i % 2; x < 72; x += 2) box(x, y, 1, 1, dusk[i - 1]);
      });
      for (let i = 0; i < 24; i++) {
        const x = Math.floor(hash(i + 8) * 72), y = Math.floor(hash(i + 54) * 45);
        box(x, y, 1, 1, i % 4 ? shade(C.cream, -.30) : C.cream);
      }
      for (let dy = -9; dy <= 9; dy++) {
        const half = Math.floor(Math.sqrt(96 - dy * dy));
        box(53 - half, 59 + dy, half * 2 + 1, 1, C.yellow);
      }
      for (let x = 0, i = 0; x < 72; i++) {
        const w = 4 + Math.floor(hash(i + 71) * 6), h = 4 + Math.floor(hash(i + 17) * 10);
        box(x, 66 - h, w, h, C.ink);
        for (let dx = 1; dx < w - 1; dx += 2) {
          for (let y = 68 - h; y < 65; y += 2) {
            if (hash(dx + y + i * 19) > .5) box(x + dx, y, 1, 1, C.amber);
          }
        }
        x += w;
      }
      box(0, 66, 72, 62, water);
      for (let i = 0; i < 44; i++) {
        const x = (Math.floor(hash(i + 25) * 72) + Math.floor(t * (1 + i % 3))) % 72;
        const y = 68 + Math.floor(hash(i + 81) * 39);
        box(x, y, 2 + i % 4, 1, i % 7 === 0 ? shade(C.orange, -.38) : shade(C.ink, .16));
      }

      const ship = 7 + Math.floor(clamp((t - .3) / 4.1) * 36);
      const y = 70 + Math.floor(Math.sin(t * 5) + 1);
      box(ship - 4, y + 5, 24, 1, shade(C.blue, -.28));
      box(ship, y, 25, 2, C.pink);
      box(ship + 2, y + 2, 20, 2, shade(C.pink, -.35));
      box(ship + 4, y + 4, 15, 1, shade(C.pink, -.56));
      box(ship + 4, y - 4, 16, 4, C.cream);
      box(ship + 7, y - 7, 10, 3, C.orange);
      for (let i = 0; i < 5; i++) box(ship + 5 + i * 3, y - 3, 2, 1, C.blue);
      const px = ship + 12, py = y - 12 - Math.floor(Math.abs(Math.sin(t * 5)) * 2);
      box(px - 2, py, 5, 4, stage ? C.yellow : C.cream);
      if (stage) {
        box(px - 1, py - 3, 3, 1, C.yellow);
        box(px - 1, py - 2, 1, 2, C.yellow);
        box(px + 1, py - 2, 1, 2, C.yellow);
        box(px, py + 1, 1, 2, C.ink);
      } else box(px - 1, py + 1, 3, 1, C.mute);

      drawPixelPirate(box, 17, 99, mascot(t), t);
      card(31, 83, 32, 12, C.cream, C.orange);
      card(6, 23, 57, 20, C.ink, C.pink);
      for (let i = 0; i < 3; i++) box(53 + i * 4, 15, 2, 2, i <= stage ? C.orange : C.mute);
      box(7, 100, 56, 1, C.mute);
      box(7, 100, Math.floor(clamp(t / 5) * 56), 1, C.orange);
    });

    const label = (text, x, y, size, color, align = 'left') => {
      g.font = `900 ${size}px ${FONT}`;
      g.fillStyle = color;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(text, x * PIXEL_SIZE, y * PIXEL_SIZE);
    };
    g.save();
    label('iZZi VPN', 6, 16, 48, C.cream);
    label('ИНТЕРНЕТ', 34.5, 29, 70, C.cream, 'center');
    label('ПОД ЗАМКОМ', 34.5, 36.5, 70, C.yellow, 'center');
    label(`0${stage + 1}`, 34, 89, 43, shade(C.orange, -.27));
    label(stages[stage], 39, 89, 40, C.ink);
    g.restore();
  }
  return { duration: 5, draw, storyboard: [['Пакет', .55], ['Шифрование', 2.4], ['В пути', 4.3]] };
}
