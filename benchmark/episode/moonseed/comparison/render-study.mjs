import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { renderPng } from '../../../../src/render.mjs';
import { finishBlindMedia, prepareBlindMedia, renderBlindFilm } from '../../night-lock/comparison/media.mjs';
import { compileSubmission } from './adapters.mjs';

const format = { width: 1280, height: 720, fps: 24, duration: 16 };
const frameIndices = [12, 35, 70, 83, 115, 133, 141, 154, 161, 185, 205, 256, 263, 301, 329, 370];
const labels = ['A', 'B', 'C'];

function source(directory, method, file) {
  return readFileSync(join(directory, method, file), 'utf8');
}

function encode(label, plan) {
  const method = plan.key[label];
  const scene = compileSubmission(method, source(plan.output, method, 'initial.source.txt'));
  renderBlindFilm(scene, label, plan);
}

function encodeInWorker(label, plan) {
  return new Promise((resolveWorker, rejectWorker) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { label, plan } });
    worker.once('error', rejectWorker);
    worker.once('exit', code => {
      if (code === 0) resolveWorker();
      else rejectWorker(new Error(`Film ${label} encoder exited with code ${code}`));
    });
  });
}

function writeEditBoard(directory) {
  const key = JSON.parse(readFileSync(join(directory, 'blind-key.json'), 'utf8'));
  const width = 544;
  const height = 306;
  const heading = 31;
  const time = 13.62;
  const rows = labels.map((label, index) => {
    const method = key[label];
    const edits = JSON.parse(source(directory, method, 'edits.json'));
    const accepted = edits.rows.some(row => row.passed && row.expected === 'edit');
    const stages = [
      ['initial.source.txt', 'Original'],
      accepted ? ['final.source.txt', 'Last accepted edit'] : ['initial.source.txt', 'Original retained'],
    ];
    return stages.map(([file, caption], column) => {
      const scene = compileSubmission(method, source(directory, method, file));
      const png = renderPng(scene.svg(time)).toString('base64');
      const x = column * width;
      const y = index * (height + heading);
      return `<text x="${x + 12}" y="${y + 22}" fill="#f3f5f7" font-size="16" font-family="Arial">${label} · ${caption} · ${time.toFixed(2)} s</text>
        <image x="${x}" y="${y + heading}" width="${width}" height="${height}" href="data:image/png;base64,${png}"/>`;
    }).join('');
  }).join('');
  const image = renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${(height + heading) * labels.length}">
    <rect width="100%" height="100%" fill="#141b27"/>${rows}</svg>`);
  const path = join(directory, 'blind', 'edited-bloom.png');
  writeFileSync(path, image);
  console.log(path);
}

if (isMainThread) {
  if (!process.argv[2]) throw new Error('Provide the directory containing the model receipts');
  const directory = resolve(process.argv[2]);
  if (process.argv.includes('--edit-board')) {
    writeEditBoard(directory);
  } else {
    const plan = prepareBlindMedia(directory, { format, frameIndices });
    if (process.argv.includes('--serial')) {
      for (const label of labels) {
        console.log(`encoding film ${label}`);
        encode(label, plan);
      }
    } else {
      const results = await Promise.allSettled(labels.map(async label => {
        console.log(`encoding film ${label}`);
        await encodeInWorker(label, plan);
      }));
      const failures = results.filter(result => result.status === 'rejected');
      if (failures.length) throw new AggregateError(failures.map(failure => failure.reason), 'Blind film export failed');
    }
    console.log('comparing');
    const { keyPath, ...media } = finishBlindMedia(plan);
    writeFileSync(join(directory, 'blind-media.json'), JSON.stringify(media, null, 2) + '\n');
    console.log(media.comparison);
  }
} else {
  encode(workerData.label, workerData.plan);
}
