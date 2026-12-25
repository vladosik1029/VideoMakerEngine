// Два листа поз: node render.js pirate-poses --no-tts --stills 1,4
import { C, FONT } from '../engine/theme.js';
import { background, pill } from '../engine/draw.js';
import { drawPirate, pose, POSES } from '../engine/pirate.js';

const NAMES = Object.keys(POSES);
const RU = {
  idle: 'спокоен', wave: 'привет', shrug: 'не знаю', hmm: 'думает', cheer: 'ура!',
  point: 'показывает', alarm: 'тревога', angry: 'злится', smug: 'доволен', phone: 'читает с экрана',
  laugh: 'смеётся', sad: 'грустит', like: 'класс!', wow: 'ого!', explain: 'объясняет',
  stop: 'стоп', listen: 'прислушивается', facepalm: 'рука ко лбу', whisper: 'шепчет',
  celebrate: 'празднует', salute: 'отдаёт честь', phoneShow: 'показывает экран',
  phoneCall: 'говорит по телефону', pointLeft: 'указывает влево',
};
export const meta = { name: 'pirate-poses', w: 1080, h: 1920, fps: 30, markers: [1, 4] };
export const fallback = { duration: 6, markers: {} };

export function setup() {
  const W = 1080, H = 1920, COLS = 3, CW = 345, CH = 390, PAGE_SIZE = 12;
  return {
    duration: 6,
    storyboard: [['Позы 1–12', 1], ['Позы 13–24', 4]],
    draw(g, t) {
      background(g, W, H, t);
      g.fillStyle = C.ink; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const page = t < 3 ? 0 : 1;
      g.fillText(`Пират iZZi · позы ${page + 1}/2`, W / 2, 128);
      NAMES.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).forEach((n, i) => {
        const x = 195 + (i % COLS) * CW, y = 485 + Math.floor(i / COLS) * CH;
        drawPirate(g, x, y, .72, pose(n), t, { seed: i, blink: false });
        pill(g, RU[n], x, y + 34, { size: 25, fill: C.white, color: C.ink, h: 42, padX: 16, shadow: true });
        g.fillStyle = C.mute; g.font = `700 23px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText(n, x, y + 92);
      });
    },
  };
}
