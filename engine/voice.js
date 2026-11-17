// voice.js — таймлайн озвучки: слова с таймингами (Edge TTS), метки сцены, субтитровые куски, губы.
// Файл out/<сцена>/timeline.json делает tools/tts.py:
//   { duration, words:[{t, d, w, p}], markers:{имя: секунды} }
//   t — начало слова, d — длительность, w — слово, p — знак препинания после слова.
// Метки ставятся прямо в тексте сценария: «[hack] А любой сосед по сети…» → T.m('hack') = начало «А».

export function timeline(data, fallback = {}) {
  const words = data?.words ?? [];
  const markers = { ...(fallback.markers || {}), ...(data?.markers || {}) };
  const duration = data?.duration ?? fallback.duration ?? 10;
  const chunks = chunkWords(words);
  return {
    words, markers, duration, chunks, hasVoice: words.length > 0,
    // время метки (секунды)
    m(name, dt = 0) {
      if (!(name in markers)) throw new Error(`нет метки [${name}] в сценарии`);
      return markers[name] + dt;
    },
    // время начала слова, содержащего подстроку (для точной синхронизации: T.w('шифр'))
    w(sub, after = 0) {
      const x = words.find(q => q.t >= after && q.w.toLowerCase().includes(sub.toLowerCase()));
      return x ? x.t : after;
    },
    wordAt(t) { return words.find(q => t >= q.t && t < q.t + q.d) || null; },
    chunkAt(t) { return chunks.find(c => t >= c.t0 && t < c.t1) || null; },
    // открытие рта 0..1 (по слогам текущего слова)
    mouth(t) {
      const q = words.find(x => t >= x.t - 0.03 && t < x.t + x.d + 0.03);
      if (!q) return 0;
      const syl = Math.max(1, (q.w.match(/[аеёиоуыэюяaeiouy]/gi) || []).length);
      const k = Math.min(1, Math.max(0, (t - q.t) / Math.max(0.05, q.d)));
      return 0.12 + 0.88 * Math.abs(Math.sin(k * Math.PI * syl));
    },
  };
}

// Субтитры по 1–3 слова: разрыв на знаках препинания, длинных паузах и по ширине
export function chunkWords(words, { maxWords = 3, maxChars = 16, gap = 0.32 } = {}) {
  const out = [];
  let cur = [];
  const flush = () => { if (cur.length) out.push({ words: cur }); cur = []; };
  words.forEach((q, i) => {
    const chars = cur.reduce((a, x) => a + x.w.length + 1, 0) + q.w.length;
    if (cur.length && (cur.length >= maxWords || chars > maxChars)) flush();
    cur.push(q);
    const next = words[i + 1];
    if (/[.!?…:;,—–]/.test(q.p || '') || (next && next.t - (q.t + q.d) > gap)) flush();
  });
  flush();
  out.forEach((c, i) => {
    const last = c.words[c.words.length - 1];
    c.t0 = c.words[0].t;
    const end = last.t + last.d + 0.35;
    c.t1 = out[i + 1] ? Math.min(out[i + 1].words[0].t, Math.max(end, c.t0 + 0.3)) : end;
  });
  return out;
}
