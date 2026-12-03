# Правки с вычисляемыми последствиями

Модель `gpt-6.2-astra` с усилием `high`. Сопоставимых цепочек 10 из 10. Каждый метод получил одну попытку на очередную правку.

## Точность

| Метод | Полные цепочки | Выполнимые правки | Конфликты | После конфликта | Ошибки формата | Ошибки сцены | Сбои сервиса |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSL 0.1 | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |
| JavaScript на движке NSL | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |
| SVG + GSAP | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |

| Соперник | Успех только NSL | Успех только соперника | Разница, п.п. |
| --- | --- | --- | --- |
| JavaScript на движке NSL | 0 | 0 | 0 |
| SVG + GSAP | 0 | 0 | 0 |

Проверявшие сценарии имеют общие элементы внутри семейств. Результат показывает поведение на этом наборе. Порог проекта +20 пунктов относится к подтверждающему тесту.

## Израсходованные токены

| Метод | Вход | Кэш во входе | Выход | Вход + выход |
| --- | --- | --- | --- | --- |
| NSL 0.1 | 1 036 998 | 495 232 | 32 002 | 1 069 000 |
| JavaScript на движке NSL | 1 058 305 | 600 960 | 38 005 | 1 096 310 |
| SVG + GSAP | 1 048 550 | 572 928 | 52 084 | 1 100 634 |

## Сценарии и первые ответы

| Сценарий | Фигур | NSL 0.1 | JavaScript на движке NSL | SVG + GSAP |
| --- | --- | --- | --- | --- |
| Interlocked freight terminal | 45 | [Принято](runs/terminal_showcase/nsl/1.json) → [Принято](runs/terminal_showcase/nsl/2.json) → [Конфликт](runs/terminal_showcase/nsl/3.json) → [Принято](runs/terminal_showcase/nsl/4.json) | [Принято](runs/terminal_showcase/js/1.json) → [Принято](runs/terminal_showcase/js/2.json) → [Конфликт](runs/terminal_showcase/js/3.json) → [Принято](runs/terminal_showcase/js/4.json) | [Принято](runs/terminal_showcase/gsap/1.json) → [Принято](runs/terminal_showcase/gsap/2.json) → [Конфликт](runs/terminal_showcase/gsap/3.json) → [Принято](runs/terminal_showcase/gsap/4.json) |
| Timed freight dispatch 1 | 14 | [Принято](runs/dispatch_transport_1/nsl/1.json) → [Принято](runs/dispatch_transport_1/nsl/2.json) → [Принято](runs/dispatch_transport_1/nsl/3.json) → [Принято](runs/dispatch_transport_1/nsl/4.json) | [Принято](runs/dispatch_transport_1/js/1.json) → [Принято](runs/dispatch_transport_1/js/2.json) → [Принято](runs/dispatch_transport_1/js/3.json) → [Принято](runs/dispatch_transport_1/js/4.json) | [Принято](runs/dispatch_transport_1/gsap/1.json) → [Принято](runs/dispatch_transport_1/gsap/2.json) → [Принято](runs/dispatch_transport_1/gsap/3.json) → [Принято](runs/dispatch_transport_1/gsap/4.json) |
| Timed freight dispatch 2 | 14 | [Принято](runs/dispatch_transport_2/nsl/1.json) → [Конфликт](runs/dispatch_transport_2/nsl/2.json) → [Принято](runs/dispatch_transport_2/nsl/3.json) → [Принято](runs/dispatch_transport_2/nsl/4.json) | [Принято](runs/dispatch_transport_2/js/1.json) → [Конфликт](runs/dispatch_transport_2/js/2.json) → [Принято](runs/dispatch_transport_2/js/3.json) → [Принято](runs/dispatch_transport_2/js/4.json) | [Принято](runs/dispatch_transport_2/gsap/1.json) → [Конфликт](runs/dispatch_transport_2/gsap/2.json) → [Принято](runs/dispatch_transport_2/gsap/3.json) → [Принято](runs/dispatch_transport_2/gsap/4.json) |
| Interlocked bridge and lift 1 | 13 | [Принято](runs/interlocked_gantry_1/nsl/1.json) → [Конфликт](runs/interlocked_gantry_1/nsl/2.json) → [Принято](runs/interlocked_gantry_1/nsl/3.json) → [Принято](runs/interlocked_gantry_1/nsl/4.json) | [Принято](runs/interlocked_gantry_1/js/1.json) → [Конфликт](runs/interlocked_gantry_1/js/2.json) → [Принято](runs/interlocked_gantry_1/js/3.json) → [Принято](runs/interlocked_gantry_1/js/4.json) | [Принято](runs/interlocked_gantry_1/gsap/1.json) → [Конфликт](runs/interlocked_gantry_1/gsap/2.json) → [Принято](runs/interlocked_gantry_1/gsap/3.json) → [Принято](runs/interlocked_gantry_1/gsap/4.json) |
| Interlocked bridge and lift 2 | 13 | [Принято](runs/interlocked_gantry_2/nsl/1.json) → [Принято](runs/interlocked_gantry_2/nsl/2.json) → [Принято](runs/interlocked_gantry_2/nsl/3.json) → [Принято](runs/interlocked_gantry_2/nsl/4.json) | [Принято](runs/interlocked_gantry_2/js/1.json) → [Принято](runs/interlocked_gantry_2/js/2.json) → [Принято](runs/interlocked_gantry_2/js/3.json) → [Принято](runs/interlocked_gantry_2/js/4.json) | [Принято](runs/interlocked_gantry_2/gsap/1.json) → [Принято](runs/interlocked_gantry_2/gsap/2.json) → [Принято](runs/interlocked_gantry_2/gsap/3.json) → [Принято](runs/interlocked_gantry_2/gsap/4.json) |
| Phase decoder 1 | 18 | [Принято](runs/phase_decoder_1/nsl/1.json) → [Принято](runs/phase_decoder_1/nsl/2.json) → [Принято](runs/phase_decoder_1/nsl/3.json) → [Принято](runs/phase_decoder_1/nsl/4.json) | [Принято](runs/phase_decoder_1/js/1.json) → [Принято](runs/phase_decoder_1/js/2.json) → [Принято](runs/phase_decoder_1/js/3.json) → [Принято](runs/phase_decoder_1/js/4.json) | [Принято](runs/phase_decoder_1/gsap/1.json) → [Принято](runs/phase_decoder_1/gsap/2.json) → [Принято](runs/phase_decoder_1/gsap/3.json) → [Принято](runs/phase_decoder_1/gsap/4.json) |
| Phase decoder 2 | 18 | [Принято](runs/phase_decoder_2/nsl/1.json) → [Конфликт](runs/phase_decoder_2/nsl/2.json) → [Принято](runs/phase_decoder_2/nsl/3.json) → [Принято](runs/phase_decoder_2/nsl/4.json) | [Принято](runs/phase_decoder_2/js/1.json) → [Конфликт](runs/phase_decoder_2/js/2.json) → [Принято](runs/phase_decoder_2/js/3.json) → [Принято](runs/phase_decoder_2/js/4.json) | [Принято](runs/phase_decoder_2/gsap/1.json) → [Конфликт](runs/phase_decoder_2/gsap/2.json) → [Принято](runs/phase_decoder_2/gsap/3.json) → [Принято](runs/phase_decoder_2/gsap/4.json) |
| Phase decoder 3 | 18 | [Принято](runs/phase_decoder_3/nsl/1.json) → [Принято](runs/phase_decoder_3/nsl/2.json) → [Принято](runs/phase_decoder_3/nsl/3.json) → [Принято](runs/phase_decoder_3/nsl/4.json) | [Принято](runs/phase_decoder_3/js/1.json) → [Принято](runs/phase_decoder_3/js/2.json) → [Принято](runs/phase_decoder_3/js/3.json) → [Принято](runs/phase_decoder_3/js/4.json) | [Принято](runs/phase_decoder_3/gsap/1.json) → [Принято](runs/phase_decoder_3/gsap/2.json) → [Принято](runs/phase_decoder_3/gsap/3.json) → [Принято](runs/phase_decoder_3/gsap/4.json) |
| Twin transit 1 | 17 | [Принято](runs/twin_transit_1/nsl/1.json) → [Принято](runs/twin_transit_1/nsl/2.json) → [Конфликт](runs/twin_transit_1/nsl/3.json) → [Принято](runs/twin_transit_1/nsl/4.json) | [Принято](runs/twin_transit_1/js/1.json) → [Принято](runs/twin_transit_1/js/2.json) → [Конфликт](runs/twin_transit_1/js/3.json) → [Принято](runs/twin_transit_1/js/4.json) | [Принято](runs/twin_transit_1/gsap/1.json) → [Принято](runs/twin_transit_1/gsap/2.json) → [Конфликт](runs/twin_transit_1/gsap/3.json) → [Принято](runs/twin_transit_1/gsap/4.json) |
| Twin transit 2 | 17 | [Принято](runs/twin_transit_2/nsl/1.json) → [Принято](runs/twin_transit_2/nsl/2.json) → [Принято](runs/twin_transit_2/nsl/3.json) → [Принято](runs/twin_transit_2/nsl/4.json) | [Принято](runs/twin_transit_2/js/1.json) → [Принято](runs/twin_transit_2/js/2.json) → [Принято](runs/twin_transit_2/js/3.json) → [Принято](runs/twin_transit_2/js/4.json) | [Принято](runs/twin_transit_2/gsap/1.json) → [Принято](runs/twin_transit_2/gsap/2.json) → [Принято](runs/twin_transit_2/gsap/3.json) → [Принято](runs/twin_transit_2/gsap/4.json) |

[Протокол и воспроизведение](protocol.md) · [Параметры запуска](runs/metadata.json)

## Что удалось различить

Точность достигла потолка во всех трёх методах. Проверка не выявила ошибок геометрии, координации или структуры ответа. Правила сцены и действующие обязательства модель получала на каждом шаге. В такой постановке преимущество в 20 процентных пунктов на этом наборе недостижимо.

Для следующего сравнения важна сложность связей. Подходящий сценарий включает несколько частей мира, ограничения, действующие на протяжении интервала, и правки, которые меняют одну часть вместе со всеми её последствиями. Модель должна уметь извлекать прежние обязательства из принятого проекта. Сравнение должно давать всем методам одинаковый доступ к этим сведениям.

## Терминал из 45 фигур

Три столбца показывают исходную сцену и последние принятые программы модели. Сдвиг пункта пропуска меняет остановки двух поездов, старт третьего, показания панели и задержки сигналов.

| Метод | Полная цепочка | Выходные токены за четыре шага |
| --- | --- | --- |
| NSL 0.1 | Да | 5 294 |
| JavaScript на движке NSL | Да | 5 051 |
| SVG + GSAP | Да | 5 141 |

![Сравнение реализаций терминала](media/terminal_showcase.gif)

[Анимация в MP4](media/terminal_showcase.mp4) · [Квитанции исходного NSL](runs/terminal_showcase/nsl/4.json)

## Проверка нового инструмента

В отдельной авторской реализации терминала моменты прохождения ворот вычисляются функцией `crossing`. Проверены исходник, три выполнимые правки и атомарный отказ при попытке провести слишком широкий состав. Для каждого состояния сверено 481 поз. Сравнение по модели выше выполнено на исходном NSL 0.1.

[Авторский исходник](../../examples/freight-terminal.nsl) · [Проверка](media/native-terminal.json) · [Финальная анимация](media/native-terminal.mp4)
