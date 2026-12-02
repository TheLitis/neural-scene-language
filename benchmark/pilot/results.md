# Результаты первого пилота NSL

Три новые анимации, пять методов, 15 исходных работ и 15 правок. Во всех 30 независимых вызовах запрошена GPT-6.2 Astra с усилием high. Одна попытка на каждую работу и правку. [Протокол](protocol.md) · [Задания и пиксельные проверки](cases.mjs) · [Версии библиотек](package-lock.json).

Протокол и проверяющие программы зафиксированы до генерации в Git-коммите `49b1ab2`. Среда первичного прогона — Codex CLI 0.171.0-alpha.13.2 и Chrome 158.0.8127.91. Модель задана идентификатором сервиса. В квитанции отсутствует отдельная версия весов.

## Сумма по трём сценам

| Метод | Создание, баллы | Правка, баллы | Полные пары | Вход | Выход | Всего | Всего / успешный вариант |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSL | 18/18 | 18/18 | 3/3 | 151 269 | 1 106 | 152 375 | 25 396 |
| SVG/SMIL | 18/18 | 18/18 | 3/3 | 149 728 | 1 311 | 151 039 | 25 173 |
| SVG + GSAP | 18/18 | 18/18 | 3/3 | 149 948 | 1 461 | 151 409 | 25 235 |
| Canvas 2D | 18/18 | 18/18 | 3/3 | 149 490 | 991 | 150 481 | 25 080 |
| D3 + SVG | 18/18 | 18/18 | 3/3 | 149 704 | 1 129 | 150 833 | 25 139 |

Полная пара требует 6/6 и до, и после правки. В последнем столбце все затраты метода делятся на количество полностью успешных отдельных вариантов из шести, включая затраты на неудачи в числителе.

## Токены по этапам

| Метод | Создание, вход | Создание, выход | Правка, вход | Правка, выход | Кэшированный вход | Рассуждение по счётчику CLI |
| --- | --- | --- | --- | --- | --- | --- |
| NSL | 75 090 | 697 | 76 179 | 409 | 92 544 | 0 |
| SVG/SMIL | 74 211 | 953 | 75 517 | 358 | 101 376 | 34 |
| SVG + GSAP | 74 259 | 1 146 | 75 689 | 315 | 101 376 | 103 |
| Canvas 2D | 74 202 | 697 | 75 288 | 294 | 96 256 | 0 |
| D3 + SVG | 74 232 | 851 | 75 472 | 278 | 101 376 | 0 |

Источник — данные turn.completed. Вход уже включает кэш и служебный контекст CLI. Расход входа и выхода сложен один раз. Выход включает и инструкцию на замену при правке, даже когда для результата понадобилось всего несколько изменённых символов. Эти числа не являются денежной стоимостью вызовов.

## Что показал пилот

Полностью прошли контрольные позы 30 из 30 вариантов. Минимальный суммарный расход на этом наборе у Canvas 2D. Для NSL каждый новый вызов включал справку по незнакомому языку. Служебный контекст Codex составлял основную часть входа: отдельный предварительный вызов той же конфигурации с просьбой ответить READY занял 24 398 входных токенов. Его расход исключён из таблиц.

Правка волны потребовала 306 выходных токенов в NSL и 59 в D3. В сохранённом коде NSL высоты шести индикаторов задаются отдельными дорожками; в D3 движение рассчитывается из индекса. Для нового маршрута самолёта NSL потребовалось изменить координаты в двух дорожках — 40 выходных токенов. [Правка волны на NSL](runs/wave/nsl/edited.reply.txt) · [Та же правка на D3](runs/wave/d3/edited.reply.txt) · [Правка самолёта на NSL](runs/plane/nsl/edited.reply.txt).

## Сверка всех кадров после эксперимента

Сравнение с NSL побайтно совпало в 22 из 24 пар роликов. В каждой паре сравнивались все 60 декодированных кадров RGB. Этот дополнительный замер показывает различие между методами и не входит в оценку правильности.

- Бумажный самолёт, создание, Canvas 2D — 8 100 отличающихся пикселей суммарно по всем кадрам из 3 456 000. Максимальная разница канала 19/255.
- Бумажный самолёт, правка, Canvas 2D — 8 100 отличающихся пикселей суммарно по всем кадрам из 3 456 000. Максимальная разница канала 19/255.

[Попиксельные результаты](pixel-differences.json)

## Грузовой лифт

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. Draw a cargo lift on background #F3EEE3. Behind the cabin draw two stationary rails #435569 at (94,16) and (218,16), each 8 wide by 148 tall. The cabin is a solid #CD532F rectangle 94 wide by 40 tall. Its top-left x stays 113; its top-left y is 116 at 0s, 32 at 1.5s, then 116 at 3s. Inside it a #A3DADA window is 46 by 16, top-left offset (10,8) from the cabin. A #F3C54C signal is a radius-5 circle, center offset (78,16) from the cabin. Both fittings travel with it.

**Правка.** Increase the cabin height to 52, holding its bottom edge at the same original start, turnaround and finish heights (156,72,156). Arrive at the top at 1s, wait there until 2s, then descend to finish at 3s. Both fittings keep their offsets from the new top-left. Keep the rest.

![Грузовой лифт до и после правки, пять методов рядом](media/lift.gif)

| Метод | Этап | Баллы | Вход | Выход | Всего | Что не прошло |
|---|---|---:|---:|---:|---:|---|
| NSL | [Создание](runs/lift/nsl/base.score.json) | 6/6 | 25 029 | 174 | 25 203 | — |
| NSL | [Правка](runs/lift/nsl/edited.score.json) | 6/6 | 25 341 | 63 | 25 404 | — |
| SVG/SMIL | [Создание](runs/lift/svg/base.score.json) | 6/6 | 24 736 | 233 | 24 969 | — |
| SVG/SMIL | [Правка](runs/lift/svg/edited.score.json) | 6/6 | 25 106 | 105 | 25 211 | — |
| SVG + GSAP | [Создание](runs/lift/gsap/base.score.json) | 6/6 | 24 752 | 362 | 25 114 | — |
| SVG + GSAP | [Правка](runs/lift/gsap/edited.score.json) | 6/6 | 25 251 | 150 | 25 401 | — |
| Canvas 2D | [Создание](runs/lift/canvas/base.score.json) | 6/6 | 24 733 | 197 | 24 930 | — |
| Canvas 2D | [Правка](runs/lift/canvas/edited.score.json) | 6/6 | 25 067 | 66 | 25 133 | — |
| D3 + SVG | [Создание](runs/lift/d3/base.score.json) | 6/6 | 24 743 | 275 | 25 018 | — |
| D3 + SVG | [Правка](runs/lift/d3/edited.score.json) | 6/6 | 25 155 | 70 | 25 225 | — |

## Волна индикаторов

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. Background #172A38. Draw one horizontal baseline #598099 at (26,145), width 268, height 4. Six vertical rectangles sit on it, their bottom edges always at y=145. Number them 0 through 5 from left to right. Bar i has left x=40+42*i, width 24. Even indices are #F29754, odd indices #75CFBE. Rest height is 20. Each bar starts rising at time i*0.25 seconds, reaches height 92 after 0.5s, and returns to height 20 in the next 0.5s. It stays at rest before and after that one pulse.

**Правка.** Send the wave from right to left instead, so bar i starts at (5-i)*0.25 seconds. Set peak height to 112 for even indices and 72 for odd indices. Preserve the rise and fall durations, baseline, spacing, colors and rest height.

![Волна индикаторов до и после правки, пять методов рядом](media/wave.gif)

| Метод | Этап | Баллы | Вход | Выход | Всего | Что не прошло |
|---|---|---:|---:|---:|---:|---|
| NSL | [Создание](runs/wave/nsl/base.score.json) | 6/6 | 25 012 | 318 | 25 330 | — |
| NSL | [Правка](runs/wave/nsl/edited.score.json) | 6/6 | 25 453 | 306 | 25 759 | — |
| SVG/SMIL | [Создание](runs/wave/svg/base.score.json) | 6/6 | 24 719 | 477 | 25 196 | — |
| SVG/SMIL | [Правка](runs/wave/svg/edited.score.json) | 6/6 | 25 282 | 174 | 25 456 | — |
| SVG + GSAP | [Создание](runs/wave/gsap/base.score.json) | 6/6 | 24 735 | 402 | 25 137 | — |
| SVG + GSAP | [Правка](runs/wave/gsap/edited.score.json) | 6/6 | 25 154 | 73 | 25 227 | — |
| Canvas 2D | [Создание](runs/wave/canvas/base.score.json) | 6/6 | 24 716 | 175 | 24 891 | — |
| Canvas 2D | [Правка](runs/wave/canvas/edited.score.json) | 6/6 | 25 013 | 79 | 25 092 | — |
| D3 + SVG | [Создание](runs/wave/d3/base.score.json) | 6/6 | 24 726 | 232 | 24 958 | — |
| D3 + SVG | [Правка](runs/wave/d3/edited.score.json) | 6/6 | 25 080 | 59 | 25 139 | — |

## Бумажный самолёт

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. A paper airplane crosses a cloud against the #C8E6EA sky. In local coordinates the red #BA4B32 body is a closed polygon (-18,-8),(20,0),(-18,10),(-9,0). On top draw the orange #EB9250 wing triangle (-9,0),(20,0),(-18,10). Translate both shapes together without rotation. The local origin visits (44,124) at 0s, (160,64) at 1.5s, and (276,104) at 3s. In front of the airplane draw a stationary #FFFAE9 cloud, the union of a rectangle at (120,56) of size 80 by 24 and two circles with centers (144,55) and (169,50) and radii 18 and 23 respectively.

**Правка.** Reroute the plane below the cloud. Keep its start, finish, local artwork and draw order. Replace its single middle waypoint with two waypoints: (124,112) at 1s and (196,112) at 2s. Interpolate each leg linearly. Keep the cloud fixed.

![Бумажный самолёт до и после правки, пять методов рядом](media/plane.gif)

| Метод | Этап | Баллы | Вход | Выход | Всего | Что не прошло |
|---|---|---:|---:|---:|---:|---|
| NSL | [Создание](runs/plane/nsl/base.score.json) | 6/6 | 25 049 | 205 | 25 254 | — |
| NSL | [Правка](runs/plane/nsl/edited.score.json) | 6/6 | 25 385 | 40 | 25 425 | — |
| SVG/SMIL | [Создание](runs/plane/svg/base.score.json) | 6/6 | 24 756 | 243 | 24 999 | — |
| SVG/SMIL | [Правка](runs/plane/svg/edited.score.json) | 6/6 | 25 129 | 79 | 25 208 | — |
| SVG + GSAP | [Создание](runs/plane/gsap/base.score.json) | 6/6 | 24 772 | 382 | 25 154 | — |
| SVG + GSAP | [Правка](runs/plane/gsap/edited.score.json) | 6/6 | 25 284 | 92 | 25 376 | — |
| Canvas 2D | [Создание](runs/plane/canvas/base.score.json) | 6/6 | 24 753 | 325 | 25 078 | — |
| Canvas 2D | [Правка](runs/plane/canvas/edited.score.json) | 6/6 | 25 208 | 149 | 25 357 | — |
| D3 + SVG | [Создание](runs/plane/d3/base.score.json) | 6/6 | 24 763 | 344 | 25 107 | — |
| D3 + SVG | [Правка](runs/plane/d3/edited.score.json) | 6/6 | 25 237 | 149 | 25 386 | — |

## Границы интерпретации

Балл оценивает соответствие цветовых областей геометрии и времени на семи контрольных позах. Проверки внутри сцены зависимы. Например, сдвиг фигуры может одновременно изменить её собственную маску и маску фона. Совпадение на семи позах не гарантирует совпадения между ними. GIF показывает все 60 отрисованных кадров. Конечная поза проверена дополнительно в t = 3 с.

Подборка состоит из трёх плоских сцен с заданными координатами и линейными движениями. Одна генерация на условие и одна модель ограничивают вывод этими запусками. SVG + GSAP выбран как воспроизводимый подход из MotionGraphicsBench. D3 представляет программную графику с привязкой к данным, Canvas — непосредственное рисование кадра. В этом пилоте отсутствует отбор глобально лучшего метода для анимации, оценка эстетики и сравнение с Python на том же движке. [MotionGraphicsBench](https://huggingface.co/datasets/figma-ai/motion-graphics-bench) · [D3](https://d3js.org/)

## Воспроизведение

Из корня проекта установите зависимости через `npm ci` и `npm ci --prefix benchmark/pilot`. Установленные Chrome или Edge и FFmpeg с FFprobe используются локально. Переоценка и сборка галереи из сохранённых ответов работают без вызовов модели.

```sh
node benchmark/pilot/capture.mjs
node benchmark/pilot/gallery.mjs
node benchmark/pilot/compare-pixels.mjs
node benchmark/pilot/summarize.mjs
```

Для независимой выборки запустите `node benchmark/pilot/generate.mjs` в отдельной копии проекта с пустым каталогом runs и доступом Codex CLI к указанной модели. Генератор пропускает условия с уже сохранённой квитанцией. Файлы *.usage.json содержат счётчики и хеши запросов, *.reply.txt сохраняют ответы с правками. Успешные исходники доступны в base.txt и edited.txt.
