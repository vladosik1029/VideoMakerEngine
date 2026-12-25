import { C, FONT } from './theme.js';
import { drawPirate, pose } from './pirate.js';

export function story(T, drawChapter, { late = false, drawAd } = {}) {
  const { duration, markers: { ad, resume } } = T;
  const center = (ad + resume) / (2 * duration);
  const [min,max] = late ? [.55,.8] : [.4,.6];
  if (![duration, ad, resume].every(Number.isFinite) ||
      !(0 < ad && ad < resume && resume < duration && center >= min && center <= max))
    throw new Error('Проверь метки ad и resume. Центр рекламы должен попасть в ' + Math.round(100*min)+'–'+Math.round(100*max)+'% рассказа.');

  return { duration, draw(g, t) {
    g.save();
    // Keep narration time intact and freeze the underlying camera during the break.
    const elapsed = Math.min(resume - ad, Math.max(0, t - ad));
    if (t < ad || t >= resume) {
      drawChapter(g, t, t - elapsed);
    } else if (drawAd) {
      drawAd(g, t, elapsed / (resume - ad));
    } else {
      const bg = g.createRadialGradient(510, 750, 30, 510, 750, 1100);
      bg.addColorStop(0, '#814128'); bg.addColorStop(1, C.ink);
      g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
      g.textAlign = 'center';
      g.fillStyle = C.cream; g.font = '600 32px ' + FONT;
      g.fillText('Р Е К Л А М А', 510, 345);
      drawPirate(g, 510, 950, 1.15, pose('wave'), elapsed);
      g.font = '900 124px ' + FONT; g.fillStyle = C.cream;
      g.fillText('iZZi VPN', 510, 1170);
      g.fillStyle = C.orange; g.fillRect(230, 1260, 560 * elapsed / (resume - ad), 8);
    }
    g.restore();
  }};
}
