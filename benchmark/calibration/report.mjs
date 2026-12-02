import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { methods } from './fixtures.mjs';
import { scenarios } from './scenarios.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const { values } = parseArgs({ options: { out: { type: 'string' } } });
const out = resolve(values.out ?? join(root, 'runs'));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const run = json(join(out, 'metadata.json'));
const names = { nsl: 'NSL', js: 'JavaScript на движке NSL', gsap: 'SVG + GSAP' };
const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const success = result => ['accepted', 'conflict_correct'].includes(result.status);
const chain = (task, method) => task.steps.map((_, i) => json(join(out, task.id, method, (i + 1) + '.json')));
const cases = scenarios.map(task => ({
  ...task,
  results: Object.fromEntries(methods.map(method => [method, chain(task, method)])),
}));
const comparable = cases.filter(task => Object.values(task.results).every(
  steps => steps.every(step => step.status !== 'unavailable')));
const stepLabel = {
  accepted: 'Принято',
  conflict_correct: 'Конфликт распознан',
  conflict_wrong: 'Ошибочный отказ',
  invalid_reply: 'Неверный формат',
  incorrect_edit: 'Нарушены условия',
  missed_conflict: 'Конфликт пропущен',
  unavailable: 'Сбой сервиса',
};
const truth = (task, method) => task.results[method].every(success);
const fraction = (n, d) => `${n}/${d}`;
const sc = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
function table(head, rows) {
  return ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |',
    ...rows.map(row => '| ' + row.map(sc).join(' | ') + ' |'), ''];
}

const fileHash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
for (const task of cases) for (const method of methods) {
  const dir = join(out, task.id, method);
  let accepted = fileHash(join(dir, 'initial.txt'));
  for (const [i, step] of task.results[method].entries()) {
    const prefix = join(dir, String(i + 1));
    if (step.model !== run.model || step.effort !== run.effort ||
        step.scenario !== task.id || step.method !== method || step.step !== i + 1 ||
        step.previousSha256 !== accepted || !Object.hasOwn(stepLabel, step.status)) {
      throw new Error(`Invalid receipt ${prefix}`);
    }
    if (step.status === 'accepted') accepted = fileHash(prefix + '.source.txt');
    if (step.acceptedSha256 !== accepted) throw new Error(`Invalid scene transition ${prefix}`);
  }
}

const pairs = methods.slice(1).map(method => {
  let nslOnly = 0, controlOnly = 0, both = 0, neither = 0;
  for (const task of comparable) {
    const nsl = truth(task, 'nsl'), control = truth(task, method);
    if (nsl && control) both++;
    else if (nsl) nslOnly++;
    else if (control) controlOnly++;
    else neither++;
  }
  const n = comparable.length;
  return { method, n, nslOnly, controlOnly, both, neither,
    differencePoints: n ? 100 * (nslOnly - controlOnly) / n : null,
    disagreement: n ? (nslOnly + controlOnly) / n : null };
});

const totals = methods.map(method => {
  const steps = cases.flatMap(task => task.results[method]);
  const accepted = comparable.flatMap(task => task.results[method]);
  const feasible = accepted.filter(step => step.expected === 'edit');
  const conflicts = accepted.filter(step => step.expected === 'conflict');
  const recover = comparable.flatMap(task => task.results[method].filter((_, i, steps) => steps[i - 1]?.expected === 'conflict'));
  const input = steps.reduce((sum, step) => sum + (step.usage?.input_tokens ?? 0), 0);
  const cached = steps.reduce((sum, step) => sum + (step.usage?.cached_input_tokens ?? 0), 0);
  const output = steps.reduce((sum, step) => sum + (step.usage?.output_tokens ?? 0), 0);
  const elapsed = steps.reduce((sum, step) => sum + step.elapsedMs, 0);
  return {
    method, chains: comparable.filter(task => truth(task, method)).length,
    attempts: steps.length, comparable: comparable.length,
    feasible: [feasible.filter(success).length, feasible.length],
    conflicts: [conflicts.filter(success).length, conflicts.length],
    recovery: [recover.filter(success).length, recover.length],
    correctRecovery: [
      comparable.filter(task => task.results[method].some((step, i, steps) =>
        step.status === 'conflict_correct' && steps[i + 1]?.status === 'accepted')).length, conflicts.length,
    ],
    invalid: accepted.filter(step => step.status === 'invalid_reply').length,
    wrongEdit: accepted.filter(step => step.status === 'incorrect_edit').length,
    unnecessaryRefusal: accepted.filter(step => step.status === 'conflict_wrong' && step.expected === 'edit').length,
    recorded: steps.filter(step => step.usage).length, serviceFailures: steps.filter(step => step.status === 'unavailable').length,
    input, cached, output, total: input + output, elapsed,
  };
});

const lines = ['# Калибровка надёжности правок NSL', '',
  `Модель \`${run.model}\` с усилием \`${run.effort}\`. Один последовательный ответ на каждый шаг. Сопоставимы ${comparable.length} из ${cases.length} сценариев. Единица основного сравнения — целая цепочка из четырёх правок.`,
  '', '## Надёжность', '',
  ...table(['Метод', 'Полные цепочки', 'Выполнимые правки', 'Конфликты', 'Шаг после конфликта', 'Конфликт и следующий шаг'],
    totals.map(t => [names[t.method], fraction(t.chains, t.comparable), fraction(...t.feasible),
      fraction(...t.conflicts), fraction(...t.recovery), fraction(...t.correctRecovery)])),
  'Показатель в последнем столбце требует и правильного объяснения конфликта, и успешной следующей правки. Принятая сцена сохранялась после отклонения во всех методах.',
  '', 'Геометрия проверялась по заданным моментам, ключам и промежуточным позам с допуском 0,025 единицы сцены. Изображения сравнивались в заданных позах. Полный список действующих условий передавался модели на каждом шаге.', '',
  ...table(['Причина ошибки', ...methods.map(m => names[m])], [
    ['Выполнимая правка нарушила требования', ...totals.map(t => t.wrongEdit)],
    ['Неверный формат ответа', ...totals.map(t => t.invalid)],
    ['Отказ от выполнимой правки', ...totals.map(t => t.unnecessaryRefusal)],
    ['Сбой сервиса', ...totals.map(t => t.serviceFailures)],
  ]),
  '## Сравнение на одинаковых сценариях', '',
  ...table(['Соперник', 'Только NSL', 'Только соперник', 'Оба успешны', 'Оба с ошибками', 'Прирост NSL, п.п.', 'Расхождения'],
    pairs.map(p => [names[p.method], p.nslOnly, p.controlOnly, p.both, p.neither,
      p.differencePoints === null ? '—' : fmt.format(p.differencePoints),
      p.disagreement === null ? '—' : fmt.format(100 * p.disagreement) + '%'])),
  'На 16 калибровочных сценариях один дополнительный успех меняет оценку на 6,25 процентного пункта. Родственные варианты внутри четырёх семейств и правки в каждой цепочке зависимы. Замер расхождений нужен для планирования закрытого теста на новых семействах с порогом +20 пунктов.',
  '', '## Где различались цепочки', '',
  ...table(['Семейство', ...methods.map(m => names[m])],
    Object.entries({ conveyor:'Конвейер', lift:'Подъёмник', wave:'Волна индикаторов', crossing:'Два объекта' })
      .map(([family, title]) => {
        const sameFamily = comparable.filter(task => task.family === family);
        return [title, ...methods.map(m => fraction(sameFamily.filter(task => truth(task, m)).length, sameFamily.length))];
      })),
  '', '## Расход', '',
  ...table(['Метод', 'Квитанции', 'Вход', 'Кэшированный вход', 'Выход', 'Всего', 'Сумма времени вызовов, мин'],
    totals.map(t => [names[t.method], fraction(t.recorded, t.attempts), ...[t.input,t.cached,t.output,t.total,t.elapsed/60000].map(x => fmt.format(x))])),
  'Кэш уже входит во входные токены. Сумма времени складывает длительности независимых вызовов и поэтому отличается от времени параллельного запуска.', '',
  '## Сценарии', '',
  ...table(['Сценарий', 'Конфликтный шаг', ...methods.map(m => names[m])],
    cases.map(task => [
      `[${task.title}](runs/${task.id}/nsl/initial.txt)`,
      task.steps.findIndex(step => step.conflicts) + 1 || '—',
      ...methods.map(method => task.results[method].map(s =>
        `[${stepLabel[s.status]}](runs/${task.id}/${method}/${s.step}.json)`).join(' → ')),
    ])),
  '[Протокол и воспроизведение](protocol.md) · [Параметры запуска](runs/metadata.json)', '',
];
if (totals.every(t => t.wrongEdit === 0 && t.unnecessaryRefusal === 0) &&
    totals.slice(1).some(t => t.comparable && t.chains / t.comparable > 0.8)) {
  lines.push('## Решение после калибровки', '',
    'На этом наборе проверка почти всегда принимала ответы всех методов. У лучшего соперника доля успешных цепочек превышает 80%, поэтому выигрыш в 20 пунктов на таких сценариях недостижим даже при результате NSL в 100%.',
    '', 'Перед закрытым тестом нужны сцены, где действие новой правки расходится с несколькими прежними зависимостями, а решения требуют вывести последствия из условий и предыдущего состояния. Формат ответа следует стабилизировать одинаково для трёх методов, например через общую схему структурированного вывода, чтобы измерение меньше зависело от JSON-скобок. Следующая калибровка может проверить, появились ли содержательные ошибки и достаточно ли разных семейств сцен для оценки размера выборки.', '');
}
const envelopePath = join(root, 'envelope-audit.json');
if (existsSync(envelopePath)) {
  const audit = json(envelopePath);
  lines.push('## Проверка ошибки формата', '',
    `В отдельной проверке добавлялась только одна пропущенная закрывающая скобка к ответу. Проверки геометрии и кадров после этой правки прошли ${audit.filter(s => s.evaluation.ok).length} из ${audit.length} ответов. Проверка применялась к исходнику, который фактически получила модель на этом шаге. Основной счёт цепочек основан на исходных ответах.`,
    '', '[Пооперационный результат](envelope-audit.json)', '');
}
const examplesPath = join(root, 'media', 'examples.json');
if (existsSync(examplesPath)) {
  const examples = json(examplesPath);
  lines.push('## Визуальные примеры', '');
  if (examples.successful) lines.push('Один из успешных сценариев с движением на всех шагах.', '',
    '![Успешная цепочка правок в трёх представлениях](media/successful.gif)', '');
  if (examples.errors) lines.push('Сценарий с характерным отказом. Когда кандидат доступен для воспроизведения, он отмечен в подписи. Остальные отклонённые шаги показывают последнюю принятую сцену.', '',
    '![Цепочка с отклонённой правкой в одном из методов](media/errors.gif)', '');
}
writeFileSync(join(root, 'results.md'), lines.join('\n'), 'utf8');
writeFileSync(join(root, 'summary.json'), JSON.stringify({ model: run.model, effort: run.effort, totals, pairs }, null, 2) + '\n');
console.log(JSON.stringify({ totals, pairs }, null, 2));
