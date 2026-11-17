// Витрина маскота: все позы из POSES на одном кадре (лист поз). Без озвучки.
//   node render.js pirate-poses --no-tts --stills 1      → out/pirate-poses/still_1.00.png
//   node render.js pirate-poses --no-tts --no-audio       → 6-секундный ролик: позы «дышат», моргают, машут
import { C, FONT } from '../engine/theme.js';
import { background, pill } from '../engine/draw.js';
import { drawPirate, pose, POSES } from '../engine/pirate.js';

const NAMES = Object.keys(POSES);
const RU = { idle: 'спокоен', wave: 'привет', shrug: 'не знаю', hmm: 'думает', cheer: 'ура!', point: 'показывает', alarm: 'тревога', angry: 'злится', smug: 'доволен', phone: 'в телефоне', laugh: 'смеётся', sad: 'грустит', like: 'класс!', wow: 'ого!' };
export const meta = { name: 'pirate-poses', w: 1080, h: 1920, fps: 30 };
export const fallback = { duration: 6, markers: {} };

export function setup() {
  const W = 1080, H = 1920, COLS = 3, CW = 340, CH = 350, X0 = 200, Y0 = 440;
  return {
    duration: 6,
    draw(g, t) {
      background(g, W, H, t);
      g.fillStyle = C.ink; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText('Пират iZZi — позы', W / 2, 118);
      const cell = i => {   // последний неполный ряд — по центру
        const row = Math.floor(i / COLS), inRow = Math.min(COLS, NAMES.length - row * COLS);
        return [X0 + (i % COLS) * CW + (COLS - inRow) * CW / 2, Y0 + row * CH];
      };
      NAMES.forEach((n, i) => drawPirate(g, ...cell(i), 0.7, pose(n), t, { seed: i, blink: t > 1.4 }));
      NAMES.forEach((n, i) => { const [x, y] = cell(i); pill(g, `${n} · ${RU[n] || ''}`, x, y + 34, { size: 24, fill: C.white, color: C.ink, h: 44, padX: 18, shadow: true }); });
    },
  };
}
