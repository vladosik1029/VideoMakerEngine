import { C, shade } from './theme.js';
import { clamp } from './core.js';
import { POSES, pose } from './pirate.js';

export const PIXEL_PIRATE_POSES = Object.keys(POSES);
const skin = '#D99C5F';
const hair = '#754A35';
const hat = '#4A3335';
const shirt = shade(C.green, -.18);
const rad = deg => deg * Math.PI / 180;

// Native sprites. Each sign occupies exactly one grid cell.
const head = [
  '.......hhhhhhh.......',
  '.....hhhhhhhhhhh.....',
  '....hhhhhhhhhhhhh....',
  '..hhhhhhhhchhhhhhhh..',
  '.hhhhhhhhccchhhhhhhh.',
  'hhhhhhhhhchchhhhhhhhh',
  '.hhhhhhhhhchhhhhhhhh.',
  '..ooooooooooooooooo..',
  '....#############....',
  '....dsssssssssssd....',
  '...ddsssssssssssdd...',
  '...ddsssssssssssdd...',
  '...ddsssssssssssdd...',
  '...ddsssssssssssdd...',
  '...ddsssssssssssdd...',
  '...ydssssdsssssdyd...',
  '....dsssssssssssd....',
  '....ddsssssssssdd....',
  '.....dddsssssddd.....',
  '......ddddddddd......',
];
const colors = { h: hat, c: C.cream, o: C.orange, '#': C.ink, d: hair, s: skin, y: C.yellow };

// Bresenham segments keep joints and fingers on integer grid cells.
function segment(box, a, b, width, color) {
  let [x, y] = a;
  const [endX, endY] = b;
  const dx = Math.abs(endX - x), dy = -Math.abs(endY - y);
  const sx = x < endX ? 1 : -1, sy = y < endY ? 1 : -1;
  let err = dx + dy;
  while (true) {
    box(x - (width >> 1), y - (width >> 1), width, width, color);
    if (x === endX && y === endY) break;
    const e = 2 * err;
    if (e >= dy) { err += dy; x += sx; }
    if (e <= dx) { err += dx; y += sy; }
  }
}

export function drawPixelPirate(box, x, y, state, t, { flip = false, scale = 1, blink = true, jump = 0 } = {}) {
  const p = typeof state === 'string' ? pose(state) : state;
  const size = Math.max(1, Math.round(scale));
  const rect = (lx, ly, w, h, color) => box(
    Math.round(x) + (flip ? -lx - w : lx) * size, Math.round(y) + (ly - Math.round(jump)) * size,
    w * size, h * size, color,
  );
  const bob = p.bob > .5 ? Math.round(Math.sin(t * 7) * Math.min(1.3, p.bob * .48)) : 0;
  const lean = Math.round(p.lean / 4);
  const headX = lean + Math.round(p.tilt / 7);
  const headY = -31 + bob;

  rect(-5, -6, 4, 5, hair);
  rect(1, -6, 4, 5, hair);
  rect(-6, -2, 5, 2, C.ink);
  rect(1, -2, 5, 2, C.ink);
  rect(-6 + lean, -13 + bob, 12, 8 - bob, C.ink);
  rect(-5 + lean, -13 + bob, 10, 7 - bob, shirt);
  rect(-2 + lean, -11 + bob, 1, 3, C.orange);
  rect(0 + lean, -11 + bob, 1, 3, C.yellow);
  rect(2 + lean, -11 + bob, 1, 3, C.blue);

  head.forEach((row, dy) => Array.from(row).forEach((ch, dx) => {
    if (!colors[ch]) return;
    const tilt = dy < 9 ? Math.round((dx - 10) * p.tilt / 85) : 0;
    const lift = dy < 9 ? Math.round(p.hat) : 0;
    rect(headX + dx - 10, headY + dy + tilt - lift, 1, 1, colors[ch]);
  }));
  const blinkPhase = (t + .47) % 3.2;
  for (const side of [-1, 1]) {
    const ex = headX + (side < 0 ? -5 : 2), ey = headY + 11;
    const brow = p.brow + side * p.browAsym;
    rect(ex, ey - 2 - Math.round(brow), 3, 1, hair);
    if ((blink && blinkPhase > 2.95 && blinkPhase < 3.10) || (side > 0 && p.wink > .5) || p.lid > .84) {
      rect(ex, ey + 1, 3, 1, C.ink);
    } else if (p.joy > .5) {
      rect(ex + 1, ey, 1, 1, C.ink);
      rect(ex, ey + 1, 1, 1, C.ink);
      rect(ex + 2, ey + 1, 1, 1, C.ink);
    } else {
      const height = p.lid > .48 ? 2 : 3;
      rect(ex, ey, 3, height, C.cream);
      rect(ex + 1 + Math.round(clamp(p.look, -1, 1)), ey + (p.lookY > .45 ? height - 1 : p.lookY < -.45 ? 0 : Math.min(1, height - 1)), 1, 1, C.ink);
    }
  }
  rect(headX, headY + 13, 1, 2, shade(skin, -.22));
  rect(headX - 4, headY + 15, 3, 1, hair);
  rect(headX + 1, headY + 15, 3, 1, hair);
  const mouth = p.speech?.active ? p.speech.open : Math.max(p.open, p.talk ?? 0);
  const half = p.speech?.active ? (p.speech.width < -.25 ? 1 : 2) : (p.smile > .4 ? 2 : 1);
  const mouthY = headY + 17;
  if (mouth > .22) {
    rect(headX - half, mouthY - 1, half * 2 + 1, mouth > .65 ? 3 : 2, C.ink);
    if (mouth > .65) rect(headX - half + 1, mouthY + 1, half * 2 - 1, C.red);
  } else {
    rect(headX - half, mouthY, half * 2 + 1, 1, C.ink);
    if (Math.abs(p.smile) > .35) {
      const corner = mouthY - Math.sign(p.smile);
      rect(headX - half - 1, corner, 1, 1, C.ink);
      rect(headX + half + 1, corner, 1, 1, C.ink);
    }
  }

  for (const side of [-1, 1]) {
    const right = side > 0;
    const a = rad(right ? p.armR : p.armL);
    const wave = right ? Math.sin(t * 11) * p.wave : 0;
    const b = a + rad((right ? p.armR2 : p.armL2) + wave);
    const extend = ([sx, sy], ang, length) => [
      sx + Math.round(side * Math.sin(ang) * length), sy + Math.round(Math.cos(ang) * length),
    ];
    const shoulder = [lean + side * 5, -12 + bob - (right ? Math.round(p.armLiftR / 10) : 0)];
    const elbow = extend(shoulder, a, 5), wrist = extend(elbow, b, 5);
    const [wx, wy] = wrist;
    segment(rect, shoulder, elbow, 5, C.ink);
    segment(rect, shoulder, elbow, 3, shirt);
    segment(rect, elbow, wrist, 4, C.ink);
    segment(rect, elbow, wrist, 2, skin);
    if (right && p.phoneR > .35) {
      rect(wx, wy - 6, 5, 8, C.ink);
      rect(wx + 1, wy - 5, 3, 5, p.phoneBack > .5 ? shade(C.blue, -.35) : C.blue);
      rect(wx + 2, wy - 5, 1, 1, C.cream);
    }
    if ((right ? p.point : p.pointL) > .45) segment(rect, wrist, extend(wrist, b, 3), 2, skin);
    if ((right ? p.palmR : p.palmL) > .45) {
      segment(rect, wrist, extend(wrist, b, 2), 4, skin);
      rect(wx - 1, wy - 2, 3, 1, skin);
    }
    if (right && p.thumb > .45) rect(wx - 1, wy - 3, 2, 3, skin);
    rect(wx - 1, wy - 1, 3, 3, skin);
  }
}
