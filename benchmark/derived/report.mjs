import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { methods } from '../calibration/fixtures.mjs';
import { cases } from './cases.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = join(root, 'runs');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const metadata = json(join(out, 'metadata.json'));
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const names = { nsl:'NSL 0.1', js:'JavaScript на движке NSL', gsap:'SVG + GSAP' };
const fmt = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:2});
const exact = step => step.status === 'accepted' || step.status === 'conflict_correct';
const statuses = {
  accepted:'Принято', conflict_correct:'Конфликт', conflict_wrong:'Ошибочный отказ',
  invalid_reply:'Формат', incorrect_edit:'Нарушение', missed_conflict:'Конфликт пропущен', unavailable:'Сервис',
};
const load = task => Object.fromEntries(methods.map(method => {
  const dir = join(out, task.id, method);
  let accepted = hash(join(dir, 'initial.txt'));
  const steps = task.steps.map((_, i) => {
    const prefix = join(dir, String(i + 1));
    const receipt = json(prefix + '.json');
    if (receipt.previousSha256 !== accepted || receipt.method !== method || receipt.scenario !== task.id ||
        receipt.step !== i + 1 || receipt.model !== metadata.model || receipt.effort !== metadata.effort ||
        !Object.hasOwn(statuses, receipt.status)) throw new Error('Invalid receipt: ' + prefix);
    if (receipt.status === 'accepted') accepted = hash(prefix + '.source.txt');
    if (receipt.acceptedSha256 !== accepted) throw new Error('Invalid state transition: ' + prefix);
    return receipt;
  });
  return [method, steps];
}));
const all = cases.map(task => ({...task, metrics:load(task)}));
const compared = all.filter(task => Object.values(task.metrics).every(chain => chain.every(step => step.status !== 'unavailable')));
const total = (tasks, method, field) => tasks.flatMap(task => task.metrics[method]).reduce(
  (count, step) => count + (step.usage?.[field] ?? 0), 0);
const full = (task, method) => task.metrics[method].every(exact);
const count = (rows, predicate) => rows.filter(predicate).length;
const fraction = (rows, predicate) => [count(rows, predicate), rows.length];
const table = (labels, rows) => ['| ' + labels.join(' | ') + ' |',
  '| ' + labels.map(() => '---').join(' | ') + ' |', ...rows.map(row =>
    '| ' + row.map(value => String(value).replaceAll('|','\\|').replaceAll('\n',' ')).join(' | ') + ' |'), ''];
const summary = Object.fromEntries(methods.map(method => {
  const steps = compared.flatMap(task => task.metrics[method]);
  const feasible = steps.filter(x => x.expected === 'edit');
  const conflicts = steps.filter(x => x.expected === 'conflict');
  const firstAfterConflict = compared.flatMap(task => task.metrics[method].filter((_, i, chain) => chain[i-1]?.expected === 'conflict'));
  const input = total(all, method, 'input_tokens'), output = total(all, method, 'output_tokens');
  return [method, {
    complete:fraction(compared, task => full(task, method)), feasible:fraction(feasible, exact),
    conflicts:fraction(conflicts, exact), afterConflict:fraction(firstAfterConflict, exact),
    invalid:count(steps, x => x.status === 'invalid_reply'),
    semanticFailures:count(steps, x => x.status === 'incorrect_edit'),
    unavailable:count(all.flatMap(task => task.metrics[method]), x => x.status === 'unavailable'),
    input, output, total:input+output, cached:total(all, method, 'cached_input_tokens'),
  }];
}));
const pairs = methods.slice(1).map(method => {
  const nslOnly = count(compared, task => full(task, 'nsl') && !full(task, method));
  const otherOnly = count(compared, task => !full(task, 'nsl') && full(task, method));
  return {method, nslOnly, otherOnly, differencePoints:compared.length ? 100 * (nslOnly-otherOnly) / compared.length : null};
});

const lines = ['# Правки с вычисляемыми последствиями', '',
  `Модель \`${metadata.model}\` с усилием \`${metadata.effort}\`. Сопоставимых цепочек ${compared.length} из ${all.length}. Каждый метод получил одну попытку на очередную правку.`, '',
  '## Точность', '',
  ...table(['Метод','Полные цепочки','Выполнимые правки','Конфликты','После конфликта','Ошибки формата','Ошибки сцены','Сбои сервиса'],
    methods.map(m => {
      const s = summary[m];
      return [names[m],...[s.complete,s.feasible,s.conflicts,s.afterConflict].map(x => x.join('/')),s.invalid,s.semanticFailures,s.unavailable];
    })),
  ...table(['Соперник','Успех только NSL','Успех только соперника','Разница, п.п.'],
    pairs.map(p => [names[p.method],p.nslOnly,p.otherOnly,p.differencePoints === null ? '—' : fmt.format(p.differencePoints)])),
  'Проверявшие сценарии имеют общие элементы внутри семейств. Результат показывает поведение на этом наборе. Порог проекта +20 пунктов относится к подтверждающему тесту.', '',
  '## Израсходованные токены', '',
  ...table(['Метод','Вход','Кэш во входе','Выход','Вход + выход'], methods.map(m =>
    [names[m], ...['input','cached','output','total'].map(prop => fmt.format(summary[m][prop]))])),
  '## Сценарии и первые ответы', '',
  ...table(['Сценарий','Фигур',...methods.map(m => names[m])], all.map(task => [
    task.title,task.initial.shapes.length,...methods.map(m => task.metrics[m].map(step =>
      `[${statuses[step.status]}](runs/${task.id}/${m}/${step.step}.json)`).join(' → ')),
  ])),
  '[Протокол и воспроизведение](protocol.md) · [Параметры запуска](runs/metadata.json)', '',
];
writeFileSync(join(root, 'results.md'), lines.join('\n'), 'utf8');
writeFileSync(join(root, 'summary.json'), JSON.stringify({model:metadata.model, effort:metadata.effort,
  scenarios:all.length, paired:compared.length, summary, pairs}, null, 2) + '\n');
console.log({summary,pairs});
