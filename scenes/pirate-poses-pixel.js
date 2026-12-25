import { C, FONT, shade } from '../engine/theme.js';
import { pixelArtwork, PIXEL_SIZE } from '../engine/pixel.js';
import { piratePerformance } from '../engine/pirate.js';
import { drawPixelPirate, PIXEL_PIRATE_POSES as names } from '../engine/pirate-pixel.js';

export const meta = { name: 'pirate-poses-pixel', style: 'pixel', w: 1080, h: 1920, fps: 30,
  markers: [.5, 1.5, 2.5, 3.5, 4.5, 5.5] };
const perPage = 4;
const pages = Math.ceil(names.length / perPage);
const interval = 1.25;
export const fallback = { duration: pages + names.length * interval };

export function setup(T) {
  const performance = piratePerformance(T, names.map((name, i) => [i * interval, name]));
  function draw(g, t) {
    const gallery = t < pages;
    const page = Math.max(0, Math.floor(t));
    const grid = names.slice(page * perPage, (page + 1) * perPage);
    const elapsed = Math.max(0, t - pages);
    const active = Math.min(names.length - 1, Math.floor((elapsed + .001) / interval));
    pixelArtwork(g, box => {
      box(0, 0, 72, 128, C.bg);
      box(4, 10, 64, 2, C.orange);
      box(4, 20, 64, 1, C.pink);
      if (gallery) {
        grid.forEach((name, i) => {
          const x = i % 2 ? 52 : 18, y = 58 + Math.floor(i / 2) * 45;
          box(x - 14, y - 28, 28, 29, C.bg2);
          box(x - 10, y, 20, 1, shade(C.orange, .5));
          drawPixelPirate(box, x, y, name, 0, { blink: false });
        });
      } else {
        box(5, 30, 62, 60, C.bg2);
        box(13, 84, 46, 2, C.orange);
        drawPixelPirate(box, 36, 84, performance(elapsed), elapsed, { scale: 2 });
        box(10, 102, 52, 1, C.line);
        box(10, 102, Math.floor(52 * (active + 1) / names.length), 1, C.pink);
      }
    });
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = C.ink;
    g.font = `900 48px ${FONT}`;
    g.fillText(gallery ? `Пиксельный пират · ${page + 1}/${pages}` : 'Пиксельный пират', 540, 240);
    g.font = `700 ${gallery ? 30 : 52}px ${FONT}`;
    if (gallery) {
      grid.forEach((name, i) => g.fillText(name, (i % 2 ? 52 : 18) * PIXEL_SIZE,
        (61 + Math.floor(i / 2) * 45) * PIXEL_SIZE));
    } else g.fillText(names[active], 540, 1430);
    g.restore();
  }
  return { duration: fallback.duration, draw,
    storyboard: Array.from({ length: pages }, (_, i) => [`Позы ${i + 1}/${pages}`, i + .5]) };
}
