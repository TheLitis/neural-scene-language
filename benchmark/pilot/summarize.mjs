import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { cases } from './cases.mjs';

const root = new URL('./', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const readJSON = file => JSON.parse(read(file));
const methods = { nsl: 'NSL', svg: 'SVG/SMIL', gsap: 'SVG + GSAP', canvas: 'Canvas 2D', d3: 'D3 + SVG' };
const fmt = n => n.toLocaleString('ru-RU').replaceAll('\u00a0', ' ');
const rows = [];
for (const task of cases) for (const [method, label] of Object.entries(methods)) {
  for (const stage of ['base', 'edited']) {
    const prefix = `runs/${task.id}/${method}/${stage}`;
    const receipt = readJSON(prefix + '.usage.json');
    const score = readJSON(prefix + '.score.json');
    if (receipt.model !== 'gpt-6.2-astra' || receipt.effort !== 'high' || receipt.tools.length !== 0 ||
        score.case !== task.id || score.method !== method || score.stage !== stage ||
        !['ok','error'].includes(score.status) || score.checks.length !== 6) throw Error('Invalid receipt: ' + prefix);
    if (score.status === 'ok' && createHash('sha256').update(read(prefix + '.txt')).digest('hex') !== score.sha256)
      throw Error('Scored source has changed: ' + prefix);
    const passed = score.checks.filter(check => check.pass).length;
    const { input_tokens: input, output_tokens: output, cached_input_tokens: cached, reasoning_output_tokens: reasoning } = receipt.usage;
    rows.push({ id: task.id, method, label, stage, prefix, input, output, cached, reasoning, total: input + output,
      passed, ok: score.status === 'ok' && passed === score.checks.length,
      failures: score.checks.filter(c => !c.pass).map(c => c.name), error: receipt.error ?? score.error });
  }
}

const sum = (items, prop) => items.reduce((a, x) => a + x[prop], 0);
const table = (heading, header, body) => [
  '## ' + heading, '', '| ' + header.join(' | ') + ' |', '| ' + header.map(() => '---').join(' | ') + ' |',
  ...body.map(row => '| ' + row.join(' | ') + ' |'), '',
];
const lines = ['# Результаты первого пилота NSL', '',
  'Три новые анимации, пять методов, 15 исходных работ и 15 правок. Во всех 30 независимых вызовах запрошена GPT-6.2 Astra с усилием high. Одна попытка на каждую работу и правку. [Протокол](protocol.md) · [Задания и пиксельные проверки](cases.mjs) · [Версии библиотек](package-lock.json).', ''];
lines.push('Протокол и проверяющие программы зафиксированы до генерации в Git-коммите `49b1ab2`. Среда первичного прогона — Codex CLI 0.171.0-alpha.13.2 и Chrome 158.0.8127.91. Модель задана идентификатором сервиса. В квитанции отсутствует отдельная версия весов.', '');

const totals = [], details = [];
for (const [method, label] of Object.entries(methods)) {
  const cells = rows.filter(r => r.method === method);
  const base = cells.filter(r => r.stage === 'base'), edited = cells.filter(r => r.stage === 'edited');
  const allOK = cells.filter(r => r.ok).length;
  const pairs = base.filter(r => r.ok && edited.some(e => e.id === r.id && e.ok)).length;
  totals.push([label, sum(base, 'passed') + '/18', sum(edited, 'passed') + '/18', pairs + '/3',
    fmt(sum(cells,'input')), fmt(sum(cells,'output')), fmt(sum(cells,'total')),
    allOK ? fmt(Math.round(sum(cells,'total') / allOK)) : '—']);
  details.push([label, fmt(sum(base,'input')), fmt(sum(base,'output')), fmt(sum(edited,'input')),
    fmt(sum(edited,'output')), fmt(sum(cells,'cached')), fmt(sum(cells,'reasoning'))]);
}
lines.push(...table('Сумма по трём сценам', ['Метод','Создание, баллы','Правка, баллы','Полные пары','Вход','Выход','Всего','Всего / успешный вариант'], totals),
  'Полная пара требует 6/6 и до, и после правки. В последнем столбце все затраты метода делятся на количество полностью успешных отдельных вариантов из шести, включая затраты на неудачи в числителе.', '',
  ...table('Токены по этапам', ['Метод','Создание, вход','Создание, выход','Правка, вход','Правка, выход','Кэшированный вход','Рассуждение по счётчику CLI'], details),
  'Источник — данные turn.completed. Вход уже включает кэш и служебный контекст CLI. Расход входа и выхода сложен один раз. Выход включает и инструкцию на замену при правке, даже когда для результата понадобилось всего несколько изменённых символов. Эти числа не являются денежной стоимостью вызовов.', '');
const cell = (id, method, stage) => rows.find(r => r.id === id && r.method === method && r.stage === stage);
const best = [...Object.entries(methods)].sort(([a],[b]) =>
  sum(rows.filter(r => r.method === a),'total') - sum(rows.filter(r => r.method === b),'total'))[0][1];
lines.push('## Что показал пилот', '',
  `Полностью прошли контрольные позы ${rows.filter(r => r.ok).length} из ${rows.length} вариантов. Минимальный суммарный расход на этом наборе у ${best}. Для NSL каждый новый вызов включал справку по незнакомому языку. Служебный контекст Codex составлял основную часть входа: отдельный предварительный вызов той же конфигурации с просьбой ответить READY занял 24 398 входных токенов. Его расход исключён из таблиц.`, '',
  `Правка волны потребовала ${cell('wave','nsl','edited').output} выходных токенов в NSL и ${cell('wave','d3','edited').output} в D3. В сохранённом коде NSL высоты шести индикаторов задаются отдельными дорожками; в D3 движение рассчитывается из индекса. Для нового маршрута самолёта NSL потребовалось изменить координаты в двух дорожках — ${cell('plane','nsl','edited').output} выходных токенов. [Правка волны на NSL](runs/wave/nsl/edited.reply.txt) · [Та же правка на D3](runs/wave/d3/edited.reply.txt) · [Правка самолёта на NSL](runs/plane/nsl/edited.reply.txt).`, '');
const pixelReport = readJSON('pixel-differences.json');
const differences = pixelReport.comparisons.filter(c => c.differentPixelFrames > 0);
lines.push('## Сверка всех кадров после эксперимента', '',
  `Сравнение с NSL побайтно совпало в ${pixelReport.comparisons.length - differences.length} из ${pixelReport.comparisons.length} пар роликов. В каждой паре сравнивались все ${pixelReport.frames} декодированных кадров RGB. Этот дополнительный замер показывает различие между методами и не входит в оценку правильности.`, '');
for (const d of differences) lines.push(
  `- ${cases.find(task => task.id === d.case).title}, ${d.stage === 'base' ? 'создание' : 'правка'}, ${methods[d.method]} — ${fmt(d.differentPixelFrames)} отличающихся пикселей суммарно по всем кадрам из ${fmt(pixelReport.pixelFrames)}. Максимальная разница канала ${d.maxChannelDelta}/255.`);
lines.push('', '[Попиксельные результаты](pixel-differences.json)', '');
for (const task of cases) {
  lines.push('## ' + task.title, '', task.brief, '', '**Правка.** ' + task.edit, '',
    `![${task.title} до и после правки, пять методов рядом](media/${task.id}.gif)`, '',
    '| Метод | Этап | Баллы | Вход | Выход | Всего | Что не прошло |', '|---|---|---:|---:|---:|---:|---|');
  for (const row of rows.filter(r => r.id === task.id)) {
    const link = `[${row.stage === 'base' ? 'Создание' : 'Правка'}](${row.prefix}.score.json)`;
    lines.push(`| ${row.label} | ${link} | ${row.passed}/6 | ${fmt(row.input)} | ${fmt(row.output)} | ${fmt(row.total)} | ${[row.error, ...row.failures].filter(Boolean).join(', ') || '—'} |`);
  }
  lines.push('');
}
lines.push('## Границы интерпретации', '',
  'Балл оценивает соответствие цветовых областей геометрии и времени на семи контрольных позах. Проверки внутри сцены зависимы. Например, сдвиг фигуры может одновременно изменить её собственную маску и маску фона. Совпадение на семи позах не гарантирует совпадения между ними. GIF показывает все 60 отрисованных кадров. Конечная поза проверена дополнительно в t = 3 с.', '',
  'Подборка состоит из трёх плоских сцен с заданными координатами и линейными движениями. Одна генерация на условие и одна модель ограничивают вывод этими запусками. SVG + GSAP выбран как воспроизводимый подход из MotionGraphicsBench. D3 представляет программную графику с привязкой к данным, Canvas — непосредственное рисование кадра. В этом пилоте отсутствует отбор глобально лучшего метода для анимации, оценка эстетики и сравнение с Python на том же движке. [MotionGraphicsBench](https://huggingface.co/datasets/figma-ai/motion-graphics-bench) · [D3](https://d3js.org/)', '',
  '## Воспроизведение', '',
  'Из корня проекта установите зависимости через `npm ci` и `npm ci --prefix benchmark/pilot`. Установленные Chrome или Edge и FFmpeg с FFprobe используются локально. Переоценка и сборка галереи из сохранённых ответов работают без вызовов модели.', '',
  '```sh','node benchmark/pilot/capture.mjs','node benchmark/pilot/gallery.mjs','node benchmark/pilot/compare-pixels.mjs','node benchmark/pilot/summarize.mjs','```','',
  'Для независимой выборки запустите `node benchmark/pilot/generate.mjs` в отдельной копии проекта с пустым каталогом runs и доступом Codex CLI к указанной модели. Генератор пропускает условия с уже сохранённой квитанцией. Файлы *.usage.json содержат счётчики и хеши запросов, *.reply.txt сохраняют ответы с правками. Успешные исходники доступны в base.txt и edited.txt.', '');
writeFileSync(new URL('results.md', root), lines.join('\n'));
console.log(totals);
