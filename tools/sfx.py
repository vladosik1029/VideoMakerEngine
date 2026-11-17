#!/usr/bin/env python3
"""sfx.py — реальные звуки CC0 из Openverse (индекс Freesound) с кэшем и списком авторов.

python tools/sfx.py out/<сцена>/mix.json
  Берёт имена звуков из events, ищет каждое в sfx/library.json:
    "whoosh": {"q": "whoosh swoosh", "maxDur": 2.0}
  Если файла sfx/<имя>.mp3 нет — ищет на Openverse только license=cc0, source=freesound, короткие,
  скачивает превью Freesound (cdn.freesound.org), записывает выбранный id в library.json
  (повторный запуск возьмёт тот же звук) и автора в sfx/CREDITS.md.
  Чтобы заменить звук: удалить sfx/<имя>.mp3 и поле "id" (или поставить "skip": [id, …]).
"""
import json, os, sys, urllib.parse, urllib.request

API = 'https://api.openverse.org/v1/audio/'
UA = {'User-Agent': 'video-engine/2.0 (CC0 sound fetcher)'}


def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        data = r.read()
    return data if binary else json.loads(data)


def search(entry):
    q = {'q': entry['q'], 'license': 'cc0', 'source': 'freesound', 'page_size': 40}
    if entry.get('length', 'shortest'):
        q['length'] = entry.get('length', 'shortest')
    res = get(API + '?' + urllib.parse.urlencode(q)).get('results', [])
    max_ms = entry.get('maxDur', 4) * 1000
    skip = set(entry.get('skip', []))
    good = [r for r in res if r.get('license') == 'cc0' and r.get('id') not in skip and r.get('url')
            and (r.get('duration') or 0) <= max_ms * 2.5 and (r.get('duration') or 1) > 80]
    good.sort(key=lambda r: abs((r.get('duration') or max_ms) - max_ms * 0.6))
    if not good:
        raise RuntimeError(f'ничего не найдено по «{entry["q"]}»')
    return good[entry.get('pick', 0) % len(good)]


def main(mix_path):
    cfg = json.load(open(mix_path, encoding='utf-8'))
    lib_path, sfx_dir = cfg['library'], cfg['sfxDir']
    lib = json.load(open(lib_path, encoding='utf-8'))
    names = sorted({e[1] for e in cfg.get('events', [])})
    changed = False
    for n in names:
        if n not in lib:
            print(f'  ! звука «{n}» нет в sfx/library.json — пропущен', file=sys.stderr); continue
        e, f = lib[n], os.path.join(sfx_dir, n + '.mp3')
        if os.path.exists(f) and os.path.getsize(f) > 1000 and e.get('id'):
            continue
        try:
            if e.get('id') and e.get('url'):
                r = {'id': e['id'], 'url': e['url'], 'title': e.get('title'), 'creator': e.get('creator'),
                     'foreign_landing_url': e.get('landing'), 'license': 'cc0'}
            else:
                r = search(e)
            data = get(r['url'], binary=True)
            if len(data) < 1000:
                raise RuntimeError('пустой файл')
            open(f, 'wb').write(data)
            e.update({'id': r['id'], 'url': r['url'], 'title': r.get('title'), 'creator': r.get('creator'),
                      'landing': r.get('foreign_landing_url'), 'license': 'CC0 1.0'})
            changed = True
            print(f'  + {n}: «{r.get("title")}» — {r.get("creator")} (CC0) {r.get("foreign_landing_url")}')
        except Exception as ex:
            print(f'  ! {n}: {ex}', file=sys.stderr)
    if changed:
        json.dump(lib, open(lib_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        lines = ['# Звуки (все — CC0 1.0, Freesound через Openverse)', '',
                 '| имя | звук | автор | ссылка |', '|---|---|---|---|']
        for n, e in sorted(lib.items()):
            if e.get('id'):
                lines.append(f"| {n} | {e.get('title')} | {e.get('creator')} | {e.get('landing')} |")
        open(os.path.join(sfx_dir, 'CREDITS.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    main(sys.argv[1])
