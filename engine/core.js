// core.js — базовые кирпичики движка: время, плавность, ключевые кадры, случайность.
// Всё в движке — чистые функции от времени t (секунды): кадр можно нарисовать в любой момент.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const TAU = Math.PI * 2;

export const ease = {
  linear: k => k,
  in: k => k * k * k,
  out: k => 1 - Math.pow(1 - k, 3),
  inOut: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  elastic: k => (k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (TAU / 3)) + 1),
  step: k => (k < 1 ? 0 : 1),
  // ── добавлено в v3.1: более «живые» кривые ──
  smooth: k => k * k * k * (k * (k * 6 - 15) + 10),                 // smootherstep: нулевые скорость и ускорение на концах
  outQuart: k => 1 - Math.pow(1 - k, 4),
  outQuint: k => 1 - Math.pow(1 - k, 5),                             // быстрый старт, длинное мягкое торможение
  outExpo: k => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
  inOutQuart: k => (k < 0.5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2),
  inBack: k => { const c1 = 1.70158, c3 = c1 + 1; return c3 * k * k * k - c1 * k * k; },   // замах назад перед движением
  softBack: k => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },  // перелёт ~4 %
  spring: k => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-5.2 * k) * Math.cos(7.6 * k)),     // пружина: перелёт ~12 % и затухающее качание
  bounce: k => {                                                      // мячик: удар о «пол» с отскоками
    const n = 7.5625, d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
    if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
    return n * (k -= 2.625 / d) * k + 0.984375;
  },
  anticipate: k => (k < 0.18 ? -0.08 * Math.sin((k / 0.18) * Math.PI) : (x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2))((k - 0.18) / 0.82)),  // замах → рывок → лёгкий перелёт
};

// span(t, a, b, 'out') -> 0..1 : прогресс анимации между моментами a и b
export const span = (t, a, b, e = 'inOut') => (ease[e] || ease.inOut)(clamp((t - a) / (b - a)));

// pulse(t, a, b) -> 0..1..0 : "вспышка" (вход и выход)
export const pulse = (t, a, b) => Math.sin(clamp((t - a) / (b - a)) * Math.PI);

// Ключевые кадры: keys([[t, {x:0,y:1}, 'out'], [t2, {x:5}]]) -> f(t) -> {x,y}
// Числа плавно меняются, пропущенные поля берутся из предыдущего ключа.
// У результата есть _at (сама функция) и _t (момент): по ним персонаж может заглянуть в «прошлое» позы
// и посчитать инерцию (дреды, шляпа, предплечья) — без состояния, кадр по-прежнему рисуется в любой момент.
export function keys(frames) {
  const full = [];
  let prev = {};
  for (const [t, props, e] of frames) {
    prev = { ...prev, ...props };
    full.push([t, prev, e || 'inOut']);
  }
  const raw = t => {
    if (t <= full[0][0]) return { ...full[0][1] };
    for (let i = 1; i < full.length; i++) {
      const [t1, p1, e] = full[i];
      const [t0, p0] = full[i - 1];
      if (t <= t1) {
        const k = (ease[e] || ease.inOut)(clamp((t - t0) / (t1 - t0)));
        const out = {};
        for (const key in p1) {
          const a = p0[key], b = p1[key];
          out[key] = typeof a === 'number' && typeof b === 'number' ? lerp(a, b, k) : (k >= 1 ? b : a ?? b);
        }
        return out;
      }
    }
    return { ...full[full.length - 1][1] };
  };
  const f = t => { const o = raw(t); o._at = raw; o._t = t; return o; };
  f.raw = raw;
  return f;
}

// ───────── вторичное движение без состояния ─────────
// follow(sample, {w, z, n, dt}) — «ошибка» пружинного ведомого за сигналом: насколько хвост отстал/перелетел.
//   sample(i) — значение сигнала i кадров назад (i = 0 — сейчас). Сразу после рывка ошибка = −Δ (хвост ещё на месте),
//   дальше она качается и гаснет. w — частота пружины (рад/с), z — затухание 0..1.
export function follow(sample, { w = 15, z = 0.32, n = 12, dt = 1 / 30 } = {}) {
  const wd = w * Math.sqrt(1 - z * z);
  let e = 0, prev = sample(0);
  for (let i = 1; i <= n; i++) {
    const cur = sample(i), u = (i - 0.5) * dt;
    e -= (prev - cur) * Math.exp(-z * w * u) * Math.cos(wd * u);
    prev = cur;
  }
  return e;
}
// smoothstep(a, b, x) — мягкий порог 0..1
export const smoothstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// hash(n) — детерминированное «случайное» 0..1 от числа
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// noise(t, seed) — плавный шум −1..1 (для дрейфа, дыхания, «живых» покачиваний)
export function noise(t, seed = 0) {
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
}
// stagger(t, t0, i, step, dur, e) — появление i-го элемента каскадом (каждый следующий позже на step)
export const stagger = (t, t0, i, step = 0.08, dur = 0.4, e = 'out') => ease[e](clamp((t - t0 - i * step) / dur));
// pop(t, t0, dur) — появление «с отскоком»: 0 → перелёт → 1 (масштаб значков, пузырей, плашек)
export const pop = (t, t0, dur = 0.45) => ease.spring(clamp((t - t0) / dur));
// squash(k) → [sx, sy]: сжатие/растяжение с сохранением площади (k > 0 — вытянут вверх, k < 0 — приплюснут)
export const squash = k => [1 / (1 + k), 1 + k];
// shake(t, t0, dur, amp, freq) → [dx, dy]: затухающая тряска (удар, тревога)
export function shake(t, t0, dur = 0.4, amp = 12, freq = 34) {
  const k = (t - t0) / dur;
  if (k <= 0 || k >= 1) return [0, 0];
  const a = amp * Math.pow(1 - k, 2);
  return [Math.sin((t - t0) * freq) * a, Math.cos((t - t0) * freq * 1.3 + 1) * a * 0.6];
}

// Путь по точкам [[x,y],...] с постоянной скоростью: along(path, u) u∈0..1
export function pathLength(path) {
  let L = 0;
  for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return L;
}
export function along(path, dist) {
  let d = Math.max(0, dist);
  for (let i = 1; i < path.length; i++) {
    const seg = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (d <= seg || i === path.length - 1) {
      const k = seg === 0 ? 1 : Math.min(1, d / seg);
      return [lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)];
    }
    d -= seg;
  }
  return path[path.length - 1].slice();
}

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
