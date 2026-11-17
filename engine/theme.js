// theme.js — палитра и шрифты бренда iZZi VPN (по сайту izzinet.xyz: тёплый крем + оранжево-розовый градиент).

export const C = {
  bg: '#FFF7F0',      // крем (фон сайта)
  bg2: '#FFEADB',
  ink: '#1F1410',     // почти чёрный, коричневатый (заголовки)
  mute: '#7A6258',    // приглушённый текст
  orange: '#FF6B3D',  // основной (theme-color сайта)
  pink: '#E8416F',
  amber: '#FF9A45',
  yellow: '#FFC83D',  // бейдж VPN
  white: '#FFFFFF',
  green: '#22B573',   // «безопасно»
  red: '#E5484D',     // «опасно / подглядывают»
  blue: '#3B9BF0',
  line: '#F1DCCB',
  cream: '#FFF7F0',   // светлый текст / обводка
};

export const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

// ---- цвет ----
function hex2rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

// shade('#FF6B3D', -0.2) темнее, +0.2 светлее
export function shade(hex, amt) {
  const [r, g, b] = hex2rgb(hex);
  const t = amt < 0 ? 0 : 255, k = Math.abs(amt);
  return rgb2hex(r + (t - r) * k, g + (t - g) * k, b + (t - b) * k);
}
export function mix(a, b, k) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k);
}
export const alpha = (hex, a) => { const [r, g, b] = hex2rgb(hex); return `rgba(${r},${g},${b},${a})`; };

// Материал для изометрических блоков: три грани из одного цвета
export const mat = base => ({ top: shade(base, 0.04), left: shade(base, -0.09), right: shade(base, -0.19) });

// Фирменный градиент (как заголовок «свободный интернет» на сайте)
export function brandGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, C.orange);
  gr.addColorStop(0.55, C.pink);
  gr.addColorStop(1, C.amber);
  return gr;
}
