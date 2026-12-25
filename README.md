# VideoMakerEngine

Движок для вертикальных роликов (TikTok, YouTube Shorts, Reels): 1080×1920, 30 fps, Canvas 2D и Three.js.
Сцена пишется кодом как функция от времени, рендерится кадр за кадром в headless Chrome и собирается в mp4 со звуком.
Главный герой — параметрический маскот-пират.

Каждый кадр — чистая функция `draw(g, t)`: его можно отрисовать в любой момент и в любом порядке,
поэтому ролик рендерится кусками в несколько процессов.

## Установка

    npm ci                             # Puppeteer (Chrome) и Three.js
    pip install -r requirements.txt    # edge-tts, numpy
    # нужен ffmpeg в PATH

## Команды

    node render.js engine-test                    полный конвейер: озвучка → кадры → mp4 со звуком
    node render.js engine-test --preview          превью на согласование: раскадровка, список звуков, черновой звук
    node render.js engine-test --sheet            контактный лист кадров; --times 1,4.5,9 — свои моменты
    node render.js engine-test --stills 2,3.5     отдельные кадры в PNG
    node render.js engine-test --range 1,3        только отрезок
    node render.js engine-test --audio-only       пересобрать только звук
    node render.js pirate-poses --no-tts --stills 1    лист всех поз маскота
    флаги: --no-tts, --no-audio, --workers N, --mblur N (размытие движения, по умолчанию выключено)

Предпросмотр в браузере: `npm run preview`, затем `http://localhost:8080/player.html?scene=engine-test`.

## Стили сцен

- `classic` используется по умолчанию. Пример — `scenes/engine-test.js`.
- `pixel` рисует декорации и маскота на сетке 72×128. Текст остаётся в полном разрешении. Пример — `scenes/pixel-pilot.js`.
- `story` задаёт ход рассказа через `story(T, drawChapter)`. Пример — `scenes/story-pilot.js`.
- `story-3d` добавляет объёмную сцену Three.js. Передайте параметры плеера из `setup(T, opts)` в `story3D(T, build, opts)` из `engine/story-3d.js`. Для рендера нужен WebGL 2.

    node render.js pixel-pilot --no-tts --stills 0.55,2.4,4.3
    node render.js story-pilot --no-tts --stills 2,6,9,12,16

Ключ `--style` проверяет соответствие стиля свойству `meta.style`. Ключ `--draft` ограничивает ширину 720 пикселями и сохраняет результаты в `out/<сцена>/draft/<стиль>/`.

## Конвейер (render.js)

1. **Озвучка** — `tools/tts.py`, бесплатный Edge TTS. На выходе `voice.wav` и `timeline.json` с таймингом каждого слова и меток `[имя]` из сценария.
2. **Кадры** — N headless Chrome открывают `player.html`, каждый рендерит свой кусок и отдаёт кадры своему ffmpeg.
3. **Склейка** кусков без перекодирования.
4. **Звук** — `tools/sfx.py` берёт звуки CC0 из `sfx/` (недостающие ищет через Openverse), `tools/mix.py` сводит голос и звуки и нормализует до −15 LUFS.

## Устройство

    engine/core.js     время и плавность: ease.*, span, pulse, keys (ключевые кадры), pop, stagger, follow (инерция), noise, shake
    engine/pirate.js   маскот: drawPirate(g, x, y, scale, pose('wave'), t, opt); 24 позы, все параметры — числа
    engine/draw.js     тексты, плашки, пузыри речи, фон, искры
    engine/hud.js      субтитры по словам, HUD-плашки, счётчик, заголовок, финальная карточка; SAFE — безопасные зоны
    engine/iso.js      изометрия: остров, дороги, дома, тоннель
    engine/props.js    реквизит: иконки, замок, пакеты, глаз-наблюдатель
    engine/brands.js   значки сервисов и выгод
    engine/theme.js    палитра и шрифт
    engine/voice.js    таймлайн озвучки: T.m('метка'), T.w('слово'), T.mouth(t)
    scenes/            engine-test.js (пример сцены на 5 секунд), pirate-poses.js (лист поз)
    tools/             tts.py, sfx.py, mix.py
    sfx/               звуки CC0, library.json, CREDITS.md

## Шпаргалка по сцене

```js
export const meta = { name: 'demo', w: 1080, h: 1920, fps: 30, lufs: -15, voice: { name: 'ru-RU-DmitryNeural', rate: '+6%' } };
export const script = `[intro] Привет! [vpn] {VPN|ви-пи-эн} прячет трафик. [end] Пока!`;   // {как писать|как читать}
export const fallback = { duration: 8, markers: { intro: 0.5, vpn: 2.5, end: 6 } };          // если озвучки ещё нет
export const sfx = T => [[T.m('vpn'), 'powerup', -5], [T.m('end') + 0.2, 'chime', -5]];        // [время, звук, дБ, {rate, len}]
export function setup(T) {
  const poseAt = keys([[0, pose('idle')], [T.m('intro') + 0.5, pose('wave'), 'spring'], [T.m('vpn') + 0.5, pose('point'), 'spring']]);
  return {
    duration: T.duration,
    draw(g, t) {
      background(g, 1080, 1920, t);
      const p = poseAt(t); p.talk = T.mouth(t);          // рот по слогам озвучки
      drawPirate(g, 300, 1335, 1.5, p, t);
      subtitles(g, T, t, { y: 1420 });
    },
  };
}
```

- **Позы**: idle, wave, shrug, hmm, cheer, point, alarm, angry, smug, phone, laugh, sad, like, wow.
  Параметры: lid, brow, smile, open, tilt, lean, armL/armR, armL2/armR2, wave, look, lookY, hat, bob, point, thumb, joy, wink.
- **Инерция** дредов, шляпы и рук включается сама, если поза получена из `keys()`.
- **Кривые** для `span()` и `keys()`: linear, in, out, inOut, back, elastic, smooth, outQuart, outQuint, outExpo, inOutQuart, inBack, softBack, spring, bounce, anticipate.
- **Безопасные зоны** телефона: сверху 190 px, снизу 430 px, справа 150 px.
- **Новый звук**: строка в `sfx/library.json`, например `"door": {"q": "door creak", "maxDur": 1.5}` — скачается при первом рендере.

## Сторонние материалы

- Шрифт Inter — SIL Open Font License 1.1 (https://github.com/rsms/inter).
- Звуки в `sfx/` — CC0 1.0, авторы перечислены в `sfx/CREDITS.md`.
