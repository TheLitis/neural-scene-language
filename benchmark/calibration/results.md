# Калибровка надёжности правок NSL

Модель `gpt-6.2-astra` с усилием `high`. Один последовательный ответ на каждый шаг. Сопоставимы 16 из 16 сценариев. Единица основного сравнения — целая цепочка из четырёх правок.

## Надёжность

| Метод | Полные цепочки | Выполнимые правки | Конфликты | Шаг после конфликта | Конфликт и следующий шаг |
| --- | --- | --- | --- | --- | --- |
| NSL | 16/16 | 56/56 | 8/8 | 8/8 | 8/8 |
| JavaScript на движке NSL | 13/16 | 52/56 | 8/8 | 6/8 | 6/8 |
| SVG + GSAP | 15/16 | 55/56 | 8/8 | 8/8 | 8/8 |

Показатель в последнем столбце требует и правильного объяснения конфликта, и успешной следующей правки. Принятая сцена сохранялась после отклонения во всех методах.

Геометрия проверялась по заданным моментам, ключам и промежуточным позам с допуском 0,025 единицы сцены. Изображения сравнивались в заданных позах. Полный список действующих условий передавался модели на каждом шаге.

| Причина ошибки | NSL | JavaScript на движке NSL | SVG + GSAP |
| --- | --- | --- | --- |
| Выполнимая правка нарушила требования | 0 | 0 | 0 |
| Неверный формат ответа | 0 | 4 | 1 |
| Отказ от выполнимой правки | 0 | 0 | 0 |
| Сбой сервиса | 0 | 0 | 0 |

## Сравнение на одинаковых сценариях

| Соперник | Только NSL | Только соперник | Оба успешны | Оба с ошибками | Прирост NSL, п.п. | Расхождения |
| --- | --- | --- | --- | --- | --- | --- |
| JavaScript на движке NSL | 3 | 0 | 13 | 0 | 18,75 | 18,75% |
| SVG + GSAP | 1 | 0 | 15 | 0 | 6,25 | 6,25% |

На 16 калибровочных сценариях один дополнительный успех меняет оценку на 6,25 процентного пункта. Родственные варианты внутри четырёх семейств и правки в каждой цепочке зависимы. Замер расхождений нужен для планирования закрытого теста на новых семействах с порогом +20 пунктов.

## Где различались цепочки

| Семейство | NSL | JavaScript на движке NSL | SVG + GSAP |
| --- | --- | --- | --- |
| Конвейер | 4/4 | 4/4 | 4/4 |
| Подъёмник | 4/4 | 1/4 | 4/4 |
| Волна индикаторов | 4/4 | 4/4 | 3/4 |
| Два объекта | 4/4 | 4/4 | 4/4 |


## Расход

| Метод | Квитанции | Вход | Кэшированный вход | Выход | Всего | Сумма времени вызовов, мин |
| --- | --- | --- | --- | --- | --- | --- |
| NSL | 64/64 | 1 643 319 | 1 270 016 | 13 129 | 1 656 448 | 14,3 |
| JavaScript на движке NSL | 64/64 | 1 661 349 | 1 346 304 | 10 914 | 1 672 263 | 13,52 |
| SVG + GSAP | 64/64 | 1 663 813 | 1 329 408 | 13 834 | 1 677 647 | 14,26 |

Кэш уже входит во входные токены. Сумма времени складывает длительности независимых вызовов и поэтому отличается от времени параллельного запуска.

## Сценарии

| Сценарий | Конфликтный шаг | NSL | JavaScript на движке NSL | SVG + GSAP |
| --- | --- | --- | --- | --- |
| [Conveyor 1](runs/conveyor_1/nsl/initial.txt) | — | [Принято](runs/conveyor_1/nsl/1.json) → [Принято](runs/conveyor_1/nsl/2.json) → [Принято](runs/conveyor_1/nsl/3.json) → [Принято](runs/conveyor_1/nsl/4.json) | [Принято](runs/conveyor_1/js/1.json) → [Принято](runs/conveyor_1/js/2.json) → [Принято](runs/conveyor_1/js/3.json) → [Принято](runs/conveyor_1/js/4.json) | [Принято](runs/conveyor_1/gsap/1.json) → [Принято](runs/conveyor_1/gsap/2.json) → [Принято](runs/conveyor_1/gsap/3.json) → [Принято](runs/conveyor_1/gsap/4.json) |
| [Conveyor 2](runs/conveyor_2/nsl/initial.txt) | 2 | [Принято](runs/conveyor_2/nsl/1.json) → [Конфликт распознан](runs/conveyor_2/nsl/2.json) → [Принято](runs/conveyor_2/nsl/3.json) → [Принято](runs/conveyor_2/nsl/4.json) | [Принято](runs/conveyor_2/js/1.json) → [Конфликт распознан](runs/conveyor_2/js/2.json) → [Принято](runs/conveyor_2/js/3.json) → [Принято](runs/conveyor_2/js/4.json) | [Принято](runs/conveyor_2/gsap/1.json) → [Конфликт распознан](runs/conveyor_2/gsap/2.json) → [Принято](runs/conveyor_2/gsap/3.json) → [Принято](runs/conveyor_2/gsap/4.json) |
| [Conveyor 3](runs/conveyor_3/nsl/initial.txt) | 3 | [Принято](runs/conveyor_3/nsl/1.json) → [Принято](runs/conveyor_3/nsl/2.json) → [Конфликт распознан](runs/conveyor_3/nsl/3.json) → [Принято](runs/conveyor_3/nsl/4.json) | [Принято](runs/conveyor_3/js/1.json) → [Принято](runs/conveyor_3/js/2.json) → [Конфликт распознан](runs/conveyor_3/js/3.json) → [Принято](runs/conveyor_3/js/4.json) | [Принято](runs/conveyor_3/gsap/1.json) → [Принято](runs/conveyor_3/gsap/2.json) → [Конфликт распознан](runs/conveyor_3/gsap/3.json) → [Принято](runs/conveyor_3/gsap/4.json) |
| [Conveyor 4](runs/conveyor_4/nsl/initial.txt) | — | [Принято](runs/conveyor_4/nsl/1.json) → [Принято](runs/conveyor_4/nsl/2.json) → [Принято](runs/conveyor_4/nsl/3.json) → [Принято](runs/conveyor_4/nsl/4.json) | [Принято](runs/conveyor_4/js/1.json) → [Принято](runs/conveyor_4/js/2.json) → [Принято](runs/conveyor_4/js/3.json) → [Принято](runs/conveyor_4/js/4.json) | [Принято](runs/conveyor_4/gsap/1.json) → [Принято](runs/conveyor_4/gsap/2.json) → [Принято](runs/conveyor_4/gsap/3.json) → [Принято](runs/conveyor_4/gsap/4.json) |
| [Freight lift 1](runs/lift_1/nsl/initial.txt) | — | [Принято](runs/lift_1/nsl/1.json) → [Принято](runs/lift_1/nsl/2.json) → [Принято](runs/lift_1/nsl/3.json) → [Принято](runs/lift_1/nsl/4.json) | [Принято](runs/lift_1/js/1.json) → [Принято](runs/lift_1/js/2.json) → [Принято](runs/lift_1/js/3.json) → [Неверный формат](runs/lift_1/js/4.json) | [Принято](runs/lift_1/gsap/1.json) → [Принято](runs/lift_1/gsap/2.json) → [Принято](runs/lift_1/gsap/3.json) → [Принято](runs/lift_1/gsap/4.json) |
| [Freight lift 2](runs/lift_2/nsl/initial.txt) | — | [Принято](runs/lift_2/nsl/1.json) → [Принято](runs/lift_2/nsl/2.json) → [Принято](runs/lift_2/nsl/3.json) → [Принято](runs/lift_2/nsl/4.json) | [Принято](runs/lift_2/js/1.json) → [Принято](runs/lift_2/js/2.json) → [Принято](runs/lift_2/js/3.json) → [Принято](runs/lift_2/js/4.json) | [Принято](runs/lift_2/gsap/1.json) → [Принято](runs/lift_2/gsap/2.json) → [Принято](runs/lift_2/gsap/3.json) → [Принято](runs/lift_2/gsap/4.json) |
| [Freight lift 3](runs/lift_3/nsl/initial.txt) | 2 | [Принято](runs/lift_3/nsl/1.json) → [Конфликт распознан](runs/lift_3/nsl/2.json) → [Принято](runs/lift_3/nsl/3.json) → [Принято](runs/lift_3/nsl/4.json) | [Принято](runs/lift_3/js/1.json) → [Конфликт распознан](runs/lift_3/js/2.json) → [Неверный формат](runs/lift_3/js/3.json) → [Принято](runs/lift_3/js/4.json) | [Принято](runs/lift_3/gsap/1.json) → [Конфликт распознан](runs/lift_3/gsap/2.json) → [Принято](runs/lift_3/gsap/3.json) → [Принято](runs/lift_3/gsap/4.json) |
| [Freight lift 4](runs/lift_4/nsl/initial.txt) | 3 | [Принято](runs/lift_4/nsl/1.json) → [Принято](runs/lift_4/nsl/2.json) → [Конфликт распознан](runs/lift_4/nsl/3.json) → [Принято](runs/lift_4/nsl/4.json) | [Принято](runs/lift_4/js/1.json) → [Неверный формат](runs/lift_4/js/2.json) → [Конфликт распознан](runs/lift_4/js/3.json) → [Неверный формат](runs/lift_4/js/4.json) | [Принято](runs/lift_4/gsap/1.json) → [Принято](runs/lift_4/gsap/2.json) → [Конфликт распознан](runs/lift_4/gsap/3.json) → [Принято](runs/lift_4/gsap/4.json) |
| [Indicator wave 1](runs/wave_1/nsl/initial.txt) | 2 | [Принято](runs/wave_1/nsl/1.json) → [Конфликт распознан](runs/wave_1/nsl/2.json) → [Принято](runs/wave_1/nsl/3.json) → [Принято](runs/wave_1/nsl/4.json) | [Принято](runs/wave_1/js/1.json) → [Конфликт распознан](runs/wave_1/js/2.json) → [Принято](runs/wave_1/js/3.json) → [Принято](runs/wave_1/js/4.json) | [Принято](runs/wave_1/gsap/1.json) → [Конфликт распознан](runs/wave_1/gsap/2.json) → [Принято](runs/wave_1/gsap/3.json) → [Принято](runs/wave_1/gsap/4.json) |
| [Indicator wave 2](runs/wave_2/nsl/initial.txt) | — | [Принято](runs/wave_2/nsl/1.json) → [Принято](runs/wave_2/nsl/2.json) → [Принято](runs/wave_2/nsl/3.json) → [Принято](runs/wave_2/nsl/4.json) | [Принято](runs/wave_2/js/1.json) → [Принято](runs/wave_2/js/2.json) → [Принято](runs/wave_2/js/3.json) → [Принято](runs/wave_2/js/4.json) | [Принято](runs/wave_2/gsap/1.json) → [Неверный формат](runs/wave_2/gsap/2.json) → [Принято](runs/wave_2/gsap/3.json) → [Принято](runs/wave_2/gsap/4.json) |
| [Indicator wave 3](runs/wave_3/nsl/initial.txt) | — | [Принято](runs/wave_3/nsl/1.json) → [Принято](runs/wave_3/nsl/2.json) → [Принято](runs/wave_3/nsl/3.json) → [Принято](runs/wave_3/nsl/4.json) | [Принято](runs/wave_3/js/1.json) → [Принято](runs/wave_3/js/2.json) → [Принято](runs/wave_3/js/3.json) → [Принято](runs/wave_3/js/4.json) | [Принято](runs/wave_3/gsap/1.json) → [Принято](runs/wave_3/gsap/2.json) → [Принято](runs/wave_3/gsap/3.json) → [Принято](runs/wave_3/gsap/4.json) |
| [Indicator wave 4](runs/wave_4/nsl/initial.txt) | 3 | [Принято](runs/wave_4/nsl/1.json) → [Принято](runs/wave_4/nsl/2.json) → [Конфликт распознан](runs/wave_4/nsl/3.json) → [Принято](runs/wave_4/nsl/4.json) | [Принято](runs/wave_4/js/1.json) → [Принято](runs/wave_4/js/2.json) → [Конфликт распознан](runs/wave_4/js/3.json) → [Принято](runs/wave_4/js/4.json) | [Принято](runs/wave_4/gsap/1.json) → [Принято](runs/wave_4/gsap/2.json) → [Конфликт распознан](runs/wave_4/gsap/3.json) → [Принято](runs/wave_4/gsap/4.json) |
| [Synchronized discs 1](runs/crossing_1/nsl/initial.txt) | 2 | [Принято](runs/crossing_1/nsl/1.json) → [Конфликт распознан](runs/crossing_1/nsl/2.json) → [Принято](runs/crossing_1/nsl/3.json) → [Принято](runs/crossing_1/nsl/4.json) | [Принято](runs/crossing_1/js/1.json) → [Конфликт распознан](runs/crossing_1/js/2.json) → [Принято](runs/crossing_1/js/3.json) → [Принято](runs/crossing_1/js/4.json) | [Принято](runs/crossing_1/gsap/1.json) → [Конфликт распознан](runs/crossing_1/gsap/2.json) → [Принято](runs/crossing_1/gsap/3.json) → [Принято](runs/crossing_1/gsap/4.json) |
| [Synchronized discs 2](runs/crossing_2/nsl/initial.txt) | 3 | [Принято](runs/crossing_2/nsl/1.json) → [Принято](runs/crossing_2/nsl/2.json) → [Конфликт распознан](runs/crossing_2/nsl/3.json) → [Принято](runs/crossing_2/nsl/4.json) | [Принято](runs/crossing_2/js/1.json) → [Принято](runs/crossing_2/js/2.json) → [Конфликт распознан](runs/crossing_2/js/3.json) → [Принято](runs/crossing_2/js/4.json) | [Принято](runs/crossing_2/gsap/1.json) → [Принято](runs/crossing_2/gsap/2.json) → [Конфликт распознан](runs/crossing_2/gsap/3.json) → [Принято](runs/crossing_2/gsap/4.json) |
| [Synchronized discs 3](runs/crossing_3/nsl/initial.txt) | — | [Принято](runs/crossing_3/nsl/1.json) → [Принято](runs/crossing_3/nsl/2.json) → [Принято](runs/crossing_3/nsl/3.json) → [Принято](runs/crossing_3/nsl/4.json) | [Принято](runs/crossing_3/js/1.json) → [Принято](runs/crossing_3/js/2.json) → [Принято](runs/crossing_3/js/3.json) → [Принято](runs/crossing_3/js/4.json) | [Принято](runs/crossing_3/gsap/1.json) → [Принято](runs/crossing_3/gsap/2.json) → [Принято](runs/crossing_3/gsap/3.json) → [Принято](runs/crossing_3/gsap/4.json) |
| [Synchronized discs 4](runs/crossing_4/nsl/initial.txt) | — | [Принято](runs/crossing_4/nsl/1.json) → [Принято](runs/crossing_4/nsl/2.json) → [Принято](runs/crossing_4/nsl/3.json) → [Принято](runs/crossing_4/nsl/4.json) | [Принято](runs/crossing_4/js/1.json) → [Принято](runs/crossing_4/js/2.json) → [Принято](runs/crossing_4/js/3.json) → [Принято](runs/crossing_4/js/4.json) | [Принято](runs/crossing_4/gsap/1.json) → [Принято](runs/crossing_4/gsap/2.json) → [Принято](runs/crossing_4/gsap/3.json) → [Принято](runs/crossing_4/gsap/4.json) |

[Протокол и воспроизведение](protocol.md) · [Параметры запуска](runs/metadata.json)

## Решение после калибровки

На этом наборе проверка почти всегда принимала ответы всех методов. У лучшего соперника доля успешных цепочек превышает 80%, поэтому выигрыш в 20 пунктов на таких сценариях недостижим даже при результате NSL в 100%.

Перед закрытым тестом нужны сцены, где действие новой правки расходится с несколькими прежними зависимостями, а решения требуют вывести последствия из условий и предыдущего состояния. Формат ответа следует стабилизировать одинаково для трёх методов, например через общую схему структурированного вывода, чтобы измерение меньше зависело от JSON-скобок. Следующая калибровка может проверить, появились ли содержательные ошибки и достаточно ли разных семейств сцен для оценки размера выборки.

## Проверка ошибки формата

В отдельной проверке добавлялась только одна пропущенная закрывающая скобка к ответу. Проверки геометрии и кадров после этой правки прошли 5 из 5 ответов. Проверка применялась к исходнику, который фактически получила модель на этом шаге. Основной счёт цепочек основан на исходных ответах.

[Пооперационный результат](envelope-audit.json)

## Визуальные примеры

Один из успешных сценариев с движением на всех шагах.

![Успешная цепочка правок в трёх представлениях](media/successful.gif)

Сценарий с характерным отказом. Когда кандидат доступен для воспроизведения, он отмечен в подписи. Остальные отклонённые шаги показывают последнюю принятую сцену.

![Цепочка с отклонённой правкой в одном из методов](media/errors.gif)
