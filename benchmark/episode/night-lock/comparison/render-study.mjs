import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { renderPng } from '../../../../src/render.mjs';
import { compileSubmission, methods } from './adapters.mjs';
import { renderBlind } from './media.mjs';

if (!process.argv[2]) throw new Error('Provide the directory containing the model receipts');
const directory = resolve(process.argv[2]);
if (process.argv.includes('--edit-board')) {
  const key = JSON.parse(readFileSync(join(directory, 'blind-key.json'), 'utf8'));
  const labels = ['A', 'B', 'C'];
  const panelWidth = 544;
  const panelHeight = 306;
  const heading = 31;
  const rows = labels.map((label, index) => {
    const method = key[label];
    const source = file => readFileSync(join(directory, method, file), 'utf8');
    const edits = JSON.parse(source('edits.json'));
    const original = compileSubmission(method, source('initial.source.txt'));
    const last = edits.eligible ? compileSubmission(method, source('final.source.txt')) : original;
    const retimed = edits.rows.some(row => row.id === 'retime' && row.passed);
    const labelAfter = edits.rows.some(row => row.passed && row.expected === 'edit') ? 'Last accepted edit' : 'Original retained';
    const scenes = [[original, 6, 'Original'], [last, retimed ? 6.24 : 6, labelAfter]];
    return scenes.map(([scene, time, caption], column) => {
      const x = column * panelWidth;
      const y = index * (panelHeight + heading);
      const image = scene.svg(time, `edit-${label}-${column}`).replace(
        'width="960" height="540"', `x="${x}" y="${y + heading}" width="${panelWidth}" height="${panelHeight}"`);
      return `<text x="${x + 12}" y="${y + 22}" fill="#f3f5f7" font-size="16" font-family="Arial">${label} · ${caption} · ${time.toFixed(2)} s</text>${image}`;
    }).join('');
  }).join('');
  const height = labels.length * (panelHeight + heading);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${panelWidth * 2}" height="${height}"><rect width="100%" height="100%" fill="#141b27"/>${rows}</svg>`;
  const file = join(directory, 'blind', 'edited-handoffs.png');
  writeFileSync(file, renderPng(svg));
  console.log(file);
  process.exit(0);
}
const scenes = Object.fromEntries(methods.map(method => {
  const file = join(directory, method, 'initial.source.txt');
  return [method, compileSubmission(method, readFileSync(file, 'utf8'))];
}));
const media = renderBlind(scenes, directory, {
  onProgress: ({ stage, label }) => console.log(label ? `${stage} film ${label}` : stage),
});
const { keyPath, ...blindMedia } = media;
writeFileSync(join(directory, 'blind-media.json'), JSON.stringify(blindMedia, null, 2) + '\n');
console.log(blindMedia.comparison);
