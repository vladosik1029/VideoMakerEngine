#!/usr/bin/env python3
"""mix.py — сведение: голос + звуки CC0 по таймингам сцены, без музыки, нормализация до −15 LUFS.

python tools/mix.py out/<сцена>/mix.json out/<сцена>/<сцена>.mix.wav
  mix.json: {duration, offset, voice, events:[[t, имя, громкость_дБ, {rate, len}]], lufs, library, sfxDir}
  Каждый звук: обрезается тишина в начале, выравнивается по громкости (RMS), потом применяется громкость_дБ.
  Голос слегка «прижимает» звуки (ducking), итог — EBU R128 loudnorm в два прохода (I=−15 LUFS, TP=−1.5 dB).
"""
import json, os, re, subprocess, sys
import numpy as np

SR = 48000


def decode(path, af=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', path]
    if af:
        cmd += ['-af', af]
    cmd += ['-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, check=True, capture_output=True).stdout, dtype=np.float32).copy()


def rms_db(x):
    x = x[np.abs(x) > 1e-3] if np.any(np.abs(x) > 1e-3) else x
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def main(cfg_path, out_wav):
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    dur, off = cfg['duration'], cfg.get('offset', 0)
    n = int(dur * SR) + SR // 10
    voice = np.zeros(n, np.float32)
    if cfg.get('voice') and os.path.exists(cfg['voice']):
        v = decode(cfg['voice'])[int(off * SR):]
        voice[:min(n, len(v))] = v[:n]
    lib = json.load(open(cfg['library'], encoding='utf-8')) if os.path.exists(cfg['library']) else {}
    fx = np.zeros(n, np.float32)
    cache = {}
    for ev in cfg.get('events', []):
        t, name = ev[0], ev[1]
        gain = ev[2] if len(ev) > 2 else 0
        opt = ev[3] if len(ev) > 3 else {}
        f = os.path.join(cfg['sfxDir'], name + '.mp3')
        if not os.path.exists(f) or os.path.getsize(f) < 1000:
            continue
        e = lib.get(name, {})
        key = (name, opt.get('rate', 1))
        if key not in cache:
            af = 'silenceremove=start_periods=1:start_threshold=-42dB'
            if opt.get('rate', 1) != 1:
                af += f',asetrate={int(SR * opt["rate"])},aresample={SR}'
            try:
                s = decode(f, af)
            except subprocess.CalledProcessError:
                print(f'  ! не читается {f}', file=sys.stderr); cache[key] = None; continue
            ln = opt.get('len', e.get('maxDur', 3))
            s = s[:int(ln * SR)]
            fade = min(len(s), int(0.08 * SR))
            if fade:
                s[-fade:] *= np.linspace(1, 0, fade)
            s *= 10 ** ((-20 - rms_db(s)) / 20)        # все звуки к одному уровню
            s *= 10 ** (e.get('gain', 0) / 20)
            cache[key] = s
        if cache[key] is None:
            continue
        s = cache[key] * 10 ** (gain / 20)
        i = int((t - off) * SR)
        if i >= n or i + len(s) <= 0:
            continue
        a, b = max(0, i), min(n, i + len(s))
        fx[a:b] += s[a - i:b - i]
    # ducking: где говорит голос, звуки тише на ~5 дБ (плавная огибающая)
    env = np.abs(voice)
    win = int(0.12 * SR)
    env = np.convolve(env, np.ones(win) / win, mode='same')
    duck = 1 - 0.45 * np.clip(env / (env.max() + 1e-9) * 4, 0, 1)
    mix = voice + fx * duck
    peak = np.abs(mix).max()
    if peak > 0.98:
        mix *= 0.98 / peak
    raw = out_wav + '.raw.wav'
    stereo = np.stack([mix, mix], axis=1)
    pcm = (np.clip(stereo, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', raw], input=pcm, check=True)
    # loudnorm, проход 1 — измерение
    I, TP, LRA = cfg.get('lufs', -15), -1.5, 11
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', f'loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = json.loads(re.findall(r'\{[^{}]*\}', m)[-1])
    # проход 2 — точная нормализация
    af = (f'loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={st["input_i"]}:measured_TP={st["input_tp"]}:'
          f'measured_LRA={st["input_lra"]}:measured_thresh={st["input_thresh"]}:offset={st["target_offset"]}:linear=true')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', str(SR), out_wav], check=True)
    os.remove(raw)
    chk = subprocess.run(['ffmpeg', '-hide_banner', '-i', out_wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    li = re.findall(r'I:\s+(-?[\d.]+) LUFS', chk)
    print(f'  громкость: {li[-1] if li else "?"} LUFS (цель {I}), звуков: {len(cfg.get("events", []))}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
