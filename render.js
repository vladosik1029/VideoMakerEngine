#!/usr/bin/env node
// render.js — полный конвейер ролика:
//   1) озвучка Edge TTS (ru-RU-DmitryNeural) → out/<сцена>/voice.wav + timeline.json (тайминги слов и меток)
//   2) рендер кадр за кадром в headless Chrome (Puppeteer, Canvas 2D) — кусками, параллельно в N браузерах
//   3) каждый кусок → ffmpeg (H.264), затем склейка кусков без перекодирования
//   4) звуки CC0 (Openverse/Freesound) + голос → сведение, нормализация −15 LUFS → mux в mp4
//
//   node render.js wifi-pirate --preview             → ПРЕВЬЮ на согласование: озвучка + кадры (storyboard.jpg)
//                                                      + список звуков (sounds.md) + черновой звук (preview.mp3), без видео
//   node render.js wifi-pirate                       → финал: out/wifi-pirate/wifi-pirate.mp4
//   node render.js wifi-pirate --stills 1.2,6.5      → отдельные кадры (png)
//   node render.js wifi-pirate --sheet               → контактный лист по meta.markers / меткам сценария
//   node render.js wifi-pirate --workers 6           → число параллельных браузеров (по умолчанию = ядра, макс 6)
//   node render.js wifi-pirate --range 3,6           → только отрезок (быстрая проверка)
//   node render.js wifi-pirate --audio-only          → пересобрать только звук и mux
//   флаги: --no-tts (без озвучки), --no-audio, --mblur 4 (размытие движения: N подкадров на кадр; или meta.mblur в сцене)
//
// Нужно: Node 18+, `npm i` (puppeteer), ffmpeg в PATH, Python 3 + numpy + edge-tts (pip install -r requirements.txt).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let puppeteer;
try { puppeteer = require('puppeteer'); } catch { puppeteer = require('puppeteer-core'); }
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const args = process.argv.slice(2);
const sceneName = args[0] && !args[0].startsWith('--') ? args[0] : 'engine-test';
const flag = n => args.includes('--' + n);
const val = n => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const scene = await import(pathToFileURL(path.join(ROOT, 'scenes', sceneName + '.js')).href);
const sceneStyle = scene.meta.style ?? 'classic';
const style = flag('style') ? val('style') : sceneStyle;
if (!['classic', 'pixel', 'story','story-3d'].includes(style)) throw new Error('Допустимые стили: classic, pixel, story, story-3d');
if (style !== sceneStyle) throw new Error(`Сцена ${sceneName} сделана в стиле ${sceneStyle}. Выбери сцену, нарисованную в стиле ${style}.`);
const pixel = style === 'pixel', draft = flag('draft');
// For opt-in SDR scenes read the canvas as RGB and convert it once, before H.264.
// JPEG input otherwise carries its own full-range YUV matrix into the encoder.
const sdr709 = scene.meta.colorProfile === 'bt709';
const pngPipe = pixel || sdr709;
const colorOptions = sdr709 ? [
  '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709'
] : [];
const sourceDir = path.join(ROOT, 'out', sceneName);
const outDir = draft ? path.join(sourceDir,'draft',style) : pixel ? path.join(sourceDir, 'pixel') : sourceDir;
fs.mkdirSync(outDir, { recursive: true });
const { w: W, h: H, fps } = scene.meta;
const log = (...a) => console.log('›', ...a);
const run = (cmd, a, opt = {}) => { const r = spawnSync(cmd, a, { stdio: 'inherit', ...opt }); if (r.status !== 0) throw new Error(`${cmd} ${a.slice(0, 3).join(' ')}… → код ${r.status}`); return r; };

// ───────── 1) озвучка ─────────
if (scene.script && !flag('no-tts')) {
  const cfg = path.join(sourceDir, 'script.json');
  fs.writeFileSync(cfg, JSON.stringify({ script: scene.script, voice: scene.meta.voice ?? {}, tail: scene.meta.tail ?? 1.2, lead: scene.meta.lead ?? 0.6, ...(scene.meta.tts || {}) }, null, 1));
  log('озвучка (Edge TTS)…');
  run(PY, [path.join(ROOT, 'tools', 'tts.py'), cfg, sourceDir]);
}

// ───────── статика для player.html ─────────
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.otf': 'font/otf', '.png': 'image/png', '.json': 'application/json', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/player.html?scene=${sceneName}&render=1&style=${style}${val('mblur') ? '&mblur=' + (+val('mblur') || 1) : ''}`;

async function openPage() {
  const browser = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: [...(style==='story-3d' ? ['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[])] : ['--no-sandbox']), '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'], protocolTimeout: 600000 });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR:', e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.error('console.error:', m.text()); });
  await page.goto(URL_ + (draft?'&draft=1':''));
  await page.waitForFunction('window.ready === true', { timeout: 120000 });
  const grab = (t, type = 'image/jpeg', q = 0.95) => page.evaluate(([t, type, q]) => { window.renderFrame(t); return document.getElementById('c').toDataURL(type, q).split(',')[1]; }, [t, type, q]).then(b => Buffer.from(b, 'base64'));
  return { browser, page, grab };
}

const workersN = Math.max(1, +(val('workers') || Math.min(style==="story-3d"?2:6, os.cpus().length)));
try {
  const main = await openPage();
  const meta = await main.page.evaluate(() => window.meta);
  const duration = meta.duration;
  const sfxEvents = await main.page.evaluate(() => window.sfxEvents || null);
  log(`сцена ${sceneName}: ${meta.w}×${meta.h}, ${fps} fps, ${duration.toFixed(2)} с`);

  if (val('stills')) {
    for (const t of val('stills').split(',').map(Number)) {
      const f = path.join(outDir, `still_${t.toFixed(2)}.png`);
      fs.writeFileSync(f, await main.grab(t, 'image/png')); log('кадр', f);
    }
  }
  if (flag('preview')) {
    // кадры раскадровки: каждая метка сценария (+0.6 с, когда анимация уже раскрылась) и середины между метками
    const mk = Object.entries(meta.markersT || {}).sort((a, b) => a[1] - b[1]);
    const ts = [];
    mk.forEach(([n, t0], i) => { const t1 = mk[i + 1] ? mk[i + 1][1] : duration; ts.push([n, Math.min(t1 - 0.1, t0 + 0.7)]); if (t1 - t0 > 2.6) ts.push([n + '+', (t0 + t1) / 2 + 0.4]); });
    ts.push(['конец', duration - 0.3]);
    // свои моменты раскадровки: --times 0.5,1.2 или meta.storyboard(T) → [[подпись, t], …]
    if (val('times')) ts.splice(0, ts.length, ...val('times').split(',').map(x => [x + ' с', +x]));
    else if (meta.storyboard) ts.splice(0, ts.length, ...meta.storyboard);
    const dir = path.join(outDir, 'storyboard'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < ts.length; i++) {
      const [n, t] = ts[i];
      const f = path.join(dir, `f${String(i).padStart(2, '0')}.jpg`);
      fs.writeFileSync(f, await main.grab(t));
      // подпись: метка и время
      run('ffmpeg', ['-y', '-v', 'error', '-i', f, '-vf', `drawbox=x=0:y=0:w=iw:h=70:color=black@0.55:t=fill,drawtext=fontfile='${path.join(ROOT, 'fonts', 'Inter-Bold.otf').replace(/\\/g, '/').replace(/:/g, '\\:')}':text='${String(i + 1).padStart(2, '0')}  [${n}]  ${t.toFixed(1)} s':fontcolor=white:fontsize=42:x=24:y=14`, '-q:v', '3', f + '.jpg']);
      fs.renameSync(f + '.jpg', f);
    }
    const cols = Math.min(5, ts.length), rows = Math.ceil(ts.length / cols);
    run('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, 'f%02d.jpg'), '-vf', `scale=360:-1,tile=${cols}x${rows}:padding=8:color=0x2a2a2a`, '-frames:v', '1', '-q:v', '3', path.join(outDir, 'storyboard.jpg')]);
    log('раскадровка', path.join(outDir, 'storyboard.jpg'));
  }
  if (flag('sheet')) {
    const ts = val('times') ? val('times').split(',').map(Number) : (meta.markers || [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => (i + 0.5) * duration / 9));
    const dir = path.join(outDir, 'sheet_frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < ts.length; i++) fs.writeFileSync(path.join(dir, `f${String(i).padStart(2, '0')}.jpg`), await main.grab(ts[i]));
    const cols = Math.min(5, ts.length), rows = Math.ceil(ts.length / cols);
    run('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, 'f%02d.jpg'), '-vf', `scale=360:-1,tile=${cols}x${rows}:padding=6:color=0x222222`, '-frames:v', '1', '-q:v', '3', path.join(outDir, 'sheet.jpg')]);
    log('лист', path.join(outDir, 'sheet.jpg'));
  }
  await main.browser.close();

  // список звуков и черновой звук для согласования
  if (flag('preview')) {
    const lib = fs.existsSync(path.join(ROOT, 'sfx', 'library.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'sfx', 'library.json'), 'utf8')) : {};
    const ev = (sfxEvents || []).slice().sort((x, y) => x[0] - y[0]);
    const rows = ev.map(([t, n, db]) => { const e = lib[n] || {}; const have = fs.existsSync(path.join(ROOT, 'sfx', n + '.mp3')); return `| ${t.toFixed(2)} | ${n} | ${db ?? 0} дБ | ${e.title || '—'} — ${e.creator || '—'} | ${e.landing || 'нет в библиотеке'} | ${have ? 'есть' : 'нет файла'} |`; });
    const md = [`# Звуки сцены ${sceneName}`, '', `Голос: ${scene.meta.voice?.name || 'ru-RU-DmitryNeural'}, ${duration.toFixed(1)} с. Музыки нет. Итог нормализуется до ${scene.meta.lufs ?? -15} LUFS.`, '',
      '| время, с | звук | громкость | что это (CC0) | ссылка | файл |', '|---|---|---|---|---|---|', ...rows].join('\n');
    fs.writeFileSync(path.join(outDir, 'sounds.md'), md + '\n');
    log('звуки', path.join(outDir, 'sounds.md'));
    if (!flag('no-audio')) {
      const ev2 = path.join(outDir, 'mix.json'), voice = path.join(sourceDir, 'voice.wav');
      fs.writeFileSync(ev2, JSON.stringify({ duration, offset: 0, voice: fs.existsSync(voice) ? voice : null, events: sfxEvents || [], lufs: scene.meta.lufs ?? -15, library: path.join(ROOT, 'sfx', 'library.json'), sfxDir: path.join(ROOT, 'sfx') }, null, 1));
      spawnSync(PY, [path.join(ROOT, 'tools', 'sfx.py'), ev2], { stdio: 'inherit' });
      const wav = path.join(outDir, 'preview.wav');
      run(PY, [path.join(ROOT, 'tools', 'mix.py'), ev2, wav]);
      run('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '160k', path.join(outDir, 'preview.mp3')]);
      fs.rmSync(wav, { force: true });
      log('черновой звук', path.join(outDir, 'preview.mp3'));
    }
  }

  if (flag('video') || flag('audio-only') || !(val('stills') || flag('sheet') || flag('preview'))) {
    const [a, b] = val('range') ? val('range').split(',').map(Number) : [0, duration];
    const silent = path.join(outDir, `${sceneName}.video.mp4`), final = path.join(outDir, `${sceneName}.mp4`);
    // ───────── 2–3) параллельный рендер кусками ─────────
    if (!flag('audio-only') || !fs.existsSync(silent)) {
      const n = Math.round((b - a) * fps);
      const per = Math.ceil(n / workersN);
      const chunkDir = path.join(outDir, 'chunks'); fs.rmSync(chunkDir, { recursive: true, force: true }); fs.mkdirSync(chunkDir, { recursive: true });
      const done = new Array(workersN).fill(0), t0 = Date.now();
      const progress = () => process.stdout.write(`\r  кадры ${done.reduce((x, y) => x + y, 0)}/${n}  [${done.join(' ')}]  ${((Date.now() - t0) / 1000).toFixed(0)} с   `);
      log(`рендер ${n} кадров в ${workersN} потоков…`);
      const jobs = [...Array(workersN).keys()].map(async k => {
        const i0 = k * per, i1 = Math.min(n, i0 + per);
        if (i0 >= i1) return null;
        const file = path.join(chunkDir, `c${String(k).padStart(2, '0')}.mp4`);
        const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', pngPipe ? 'png' : 'mjpeg', '-i', '-', ...colorOptions,
          '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), '-video_track_timescale', String(fps * 512), file], { stdio: ['pipe', 'inherit', 'inherit'] });
        const closed = new Promise(r => ff.on('close', r));
        const wk = await openPage();
        try {
          for (let i = i0; i < i1; i++) {
            const buf = await wk.grab(a + i / fps, pngPipe ? 'image/png' : 'image/jpeg');
            if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
            done[k]++; if (i % 5 === 0) progress();
          }
        } finally { await wk.browser.close(); }
        ff.stdin.end();
        if ((await closed) !== 0) throw new Error('ffmpeg кусок ' + k);
        return file;
      });
      const files = (await Promise.all(jobs)).filter(Boolean);
      progress(); console.log();
      const list = path.join(chunkDir, 'list.txt');
      fs.writeFileSync(list, files.map(f => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
      run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', silent]);
      fs.rmSync(chunkDir, { recursive: true, force: true });
      log('видео склеено:', silent);
    }
    // ───────── 4) звук ─────────
    let muxed = false;
    if (!flag('no-audio')) {
      const voice = path.join(sourceDir, 'voice.wav');
      const ev = path.join(outDir, 'mix.json');
      fs.writeFileSync(ev, JSON.stringify({ duration: b - a, offset: a, voice: fs.existsSync(voice) && !flag('no-tts') ? voice : null, events: sfxEvents || [], lufs: scene.meta.lufs ?? -15, library: path.join(ROOT, 'sfx', 'library.json'), sfxDir: path.join(ROOT, 'sfx') }, null, 1));
      log('звуки CC0 (Openverse / Freesound)…');
      spawnSync(PY, [path.join(ROOT, 'tools', 'sfx.py'), ev], { stdio: 'inherit' });
      const wav = path.join(outDir, `${sceneName}.mix.wav`);
      log('сведение и нормализация громкости…');
      run(PY, [path.join(ROOT, 'tools', 'mix.py'), ev, wav]);
      const tmp = path.join(outDir, `${sceneName}.mux.tmp.mp4`);
      run('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', tmp]);
      fs.renameSync(tmp, final); muxed = true;
    }
    if (!muxed) fs.copyFileSync(silent, final);
    log('готово:', final, muxed ? '(со звуком)' : '(без звука)');
  }
} finally {
  server.close();
}
