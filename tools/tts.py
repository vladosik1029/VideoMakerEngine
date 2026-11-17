#!/usr/bin/env python3
"""tts.py — озвучка сценария бесплатным Edge TTS с таймингами каждого слова.

python tools/tts.py out/<сцена>/script.json out/<сцена>/
  script.json: {script, voice:{name, rate, pitch, volume}, lead, tail, at:{метка: с}, rates:{метка: "+40%"}}
Результат: voice.wav (48 кГц, моно) и timeline.json:
  {duration, voiceEnd, words:[{t,d,w,p}], markers:{имя: t}, hash}

Метки в тексте сценария: «[hack] А любой сосед…» — кусок между метками синтезируется отдельно,
поэтому время метки точное (= начало первого слова куска). Результат кэшируется по хэшу.
Нужно: pip install edge-tts; ffmpeg в PATH.
"""
import asyncio, hashlib, json, os, re, subprocess, sys, wave

if os.environ.get('SSL_CERT_FILE'):           # корпоративный/облачный прокси со своим сертификатом
    import certifi
    certifi.where = lambda: os.environ['SSL_CERT_FILE']
import edge_tts

SR = 48000


def parse(script):
    """'[a] текст [b] текст' → [(метка|None, текст)]"""
    parts, cur, name = [], [], None
    for tok in re.split(r'(\[[\w-]+\])', script):
        m = re.fullmatch(r'\[([\w-]+)\]', tok)
        if m:
            if ''.join(cur).strip() or name:
                parts.append((name, ' '.join(''.join(cur).split())))
            cur, name = [], m.group(1)
        else:
            cur.append(tok)
    if ''.join(cur).strip() or name:
        parts.append((name, ' '.join(''.join(cur).split())))
    return parts


async def synth(text, v, mp3):
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    for attempt in range(10):
        try:
            c = edge_tts.Communicate(text, v.get('name', 'ru-RU-DmitryNeural'), rate=v.get('rate', '+0%'),
                                     pitch=v.get('pitch', '+0Hz'), volume=v.get('volume', '+0%'),
                                     boundary='WordBoundary', proxy=proxy)
            words = []
            with open(mp3, 'wb') as f:
                async for ch in c.stream():
                    if ch['type'] == 'audio':
                        f.write(ch['data'])
                    elif ch['type'] == 'WordBoundary':
                        words.append((ch['offset'] / 1e7, ch['duration'] / 1e7, ch['text']))
            return words
        except Exception as e:  # сеть иногда рвётся — повторяем
            print(f'  edge-tts: {e}; повтор {attempt + 1}', file=sys.stderr)
            await asyncio.sleep(1.5 * (attempt + 1))
    raise SystemExit('Edge TTS недоступен')


def decode(mp3):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return raw


def punct_after(text, words):
    """для каждого слова Edge — знак препинания после него в исходном тексте"""
    out, pos, low = [], 0, text.lower()
    for (_, _, w) in words:
        i = low.find(w.lower(), pos)
        if i < 0:
            out.append(''); continue
        j = i + len(w)
        k = j
        while k < len(text) and text[k] in '.,!?…:;—–-»")':
            k += 1
        out.append(text[j:k].replace('-', '').strip())
        pos = k
    return out


async def main(cfg_path, out_dir):
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    v = cfg.get('voice') or {}
    key = hashlib.sha1(json.dumps([cfg['script'], v, cfg.get('lead'), cfg.get('tail'), cfg.get('tight'), cfg.get('gap'), cfg.get('trail'), cfg.get('at'), cfg.get('rates'), 3], ensure_ascii=False).encode()).hexdigest()[:16]
    tl_path, wav_path = os.path.join(out_dir, 'timeline.json'), os.path.join(out_dir, 'voice.wav')
    if os.path.exists(tl_path) and os.path.exists(wav_path):
        try:
            if json.load(open(tl_path, encoding='utf-8')).get('hash') == key:
                print('  озвучка не менялась — из кэша')
                return
        except Exception:
            pass
    lead, tail, gap = cfg.get('lead', 0.6), cfg.get('tail', 1.2), cfg.get('gap', 0.08)
    pcm = bytearray(b'\0\0' * int(lead * SR))
    words_out, markers = [], {}
    tmp = os.path.join(out_dir, '_seg.mp3')
    at, rates = cfg.get('at') or {}, cfg.get('rates') or {}
    for name, text in parse(cfg['script']):
        # at: {метка: секунды} — кусок начинается не раньше этого момента (дополняем тишиной)
        if name in at:
            t_now = len(pcm) / 2 / SR
            if t_now < at[name]:
                pcm += b'\0\0' * int((at[name] - t_now) * SR)
            elif t_now > at[name] + 0.02:
                print(f'  ! [{name}] не влезает: начинается в {t_now:.2f} с вместо {at[name]:.2f}', file=sys.stderr)
        t0 = len(pcm) / 2 / SR
        if not text:
            markers[name] = t0; continue
        # {показ|произношение}: TTS читает произношение, в субтитрах — показ
        alias = {}
        def _al(m):
            alias[m.group(2).split()[0].lower()] = m.group(1)
            return m.group(2)
        text = re.sub(r'\{([^|{}]+)\|([^{}]+)\}', _al, text)
        ws = await synth(text, {**v, 'rate': rates.get(name, v.get('rate', '+0%'))}, tmp)
        audio = decode(tmp)
        ps = punct_after(text, ws)
        # tight: срезать тишину Edge перед первым словом (для коротких вставок вроде рекламы)
        if cfg.get('tight') and ws and ws[0][0] > 0.04:
            cut = ws[0][0] - 0.03
            audio = audio[int(cut * SR) * 2:]
            ws = [(o - cut, d, w) for (o, d, w) in ws]
        if name:
            markers[name] = t0 + (ws[0][0] if ws else 0)
        for (o, d, w), p in zip(ws, ps):
            words_out.append({'t': round(t0 + o, 3), 'd': round(d, 3), 'w': alias.get(w.lower(), w), 'p': p})
        # хвост тишины Edge обрезаем до ~0.18 с после последнего слова
        if ws:
            end = int((ws[-1][0] + ws[-1][1] + cfg.get('trail', 0.18)) * SR) * 2
            audio = audio[:end]
        pcm += audio + b'\0\0' * int(gap * SR)
        print(f'  [{name or "-"}] {t0:6.2f}s  {text[:60]}')
    os.remove(tmp)
    voice_end = len(pcm) / 2 / SR
    with wave.open(wav_path, 'wb') as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(bytes(pcm))
    json.dump({'duration': round(voice_end + tail, 3), 'voiceEnd': round(voice_end, 3), 'words': words_out,
               'markers': markers, 'hash': key}, open(tl_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'  голос {voice_end:.2f} с, слов {len(words_out)}, меток {len(markers)}')


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1], sys.argv[2]))
