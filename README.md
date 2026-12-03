# Neural Scene Language

Локальный прототип [NSL 0.1](NSL-0.1-draft.md) компилирует текстовую 2D-сцену, вычисляет её состояние в заданный момент и рисует фигуры в порядке объявления. Исходная геометрия сохраняет дробные координаты. SVG используется как векторный формат вывода, resvg выполняет растеризацию, FFmpeg кодирует анимацию.

![Слева колесо радиусом 20, справа — та же сцена после правки радиуса до 40](examples/wheel-comparison.gif)

[Исходная анимация (MP4)](examples/wheel-before.mp4) · [После правки (MP4)](examples/wheel-after.mp4)

[Первое сравнение NSL, SVG/SMIL, GSAP, Canvas 2D и D3](benchmark/pilot/results.md) содержит три анимированные сцены до и после правок, измеренный расход токенов и результаты независимых пиксельных проверок.

[Калибровка надёжности правок](benchmark/calibration/results.md) сравнивает NSL, JavaScript на том же движке и SVG + GSAP на последовательных изменениях и конфликтующих запросах.

[Тест правок с вычисляемыми последствиями](benchmark/derived/results.md) проверяет те же методы на десяти новых сценариях, включая грузовой терминал из 45 фигур. [Исходник терминала с вычисляемыми событиями](examples/freight-terminal.nsl) показывает, как проезд и задержки связывают три поезда.

[Орбитальный узел](examples/orbital-relay.nsl) показывает компоненты и непрерывные проверки движения в сцене из 271 фигуры. Два варианта можно посмотреть в [ролике](examples/orbital-relay-comparison.mp4). Для повторения проверки и экспорта используется `node examples/verify-orbital-relay.mjs --export`. [Синтаксис компонентов и интервалов](NSL-components-and-intervals.md)

[Вычисляемые пересечения и совместные интервалы](NSL-derived-events.md) можно использовать для запуска дорожек в моменты, зависящие от движения объектов.

[Математические основания NSL](NSL-theory.md) описывают непрерывную проверку, границы проверки кадров, стоимость редактирования и точность текущего компилятора.

[Точный рациональный профиль](NSL-exact.md) доступен через `--exact`. Он проверяет зазоры, перекрытия и времена событий с помощью точной арифметики.

## Запуск

Требуется Node.js 20 или новее. Для GIF и MP4 установите FFmpeg с поддержкой PNG, GIF и libx264 и добавьте его в PATH. После установки npm-зависимостей компиляция и рендеринг работают офлайн.

```sh
npm ci
npm test
node src/cli.mjs check examples/wheel.nsl
node src/cli.mjs render examples/wheel.nsl wheel.svg --time 2
node src/cli.mjs render examples/wheel.nsl wheel.png --time 4 --scale 2
node src/cli.mjs render examples/wheel.nsl wheel.mp4
node src/cli.mjs compare examples/wheel.nsl comparison.gif --edit "set wheel.r = 40"
```

Для [сцены с колесом](examples/wheel.nsl) команда сравнения выводит исходную и изменённую сцены на общей шкале времени. Индивидуальный экспорт изменённой сцены поддерживает тот же параметр `--edit`. Несколько таких параметров объединяются в один пакет. Неверный пакет завершает команду с ошибкой. При GIF-экспорте интервалы кадров округляются кодеком до сотых секунды. MP4 поддерживает исходную частоту 30 кадров/с.

## Вызов из JavaScript

```js
import { readFileSync } from 'node:fs';
import { compile } from './src/compiler.mjs';
import { renderSvg } from './src/render.mjs';

const scene = compile(readFileSync('examples/wheel.nsl', 'utf8'));
const before = renderSvg(scene.frame(2));
scene.applyPatch('set wheel.r = 40', scene.revision);
const after = renderSvg(scene.frame(2));
```

`frame(t)` возвращает фон, размеры и фигуры с вычисленными свойствами в порядке отрисовки. Можно запросить конечную позу при `t = duration`. В анимацию входят моменты от нуля строго до конца сцены. Пакет правок проверяется до смены ревизии. Ошибки компилятора содержат код и сведения о месте нарушения.
