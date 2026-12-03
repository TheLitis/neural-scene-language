import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPng } from '../../src/render.mjs';
import { createEvaluator } from './evaluate.mjs';
import { methods } from './fixtures.mjs';
import { scenarios } from './scenarios.mjs';

const require = createRequire(new URL('../pilot/package.json', import.meta.url));
const { PNG } = require('pngjs');
const root = fileURLToPath(new URL('.', import.meta.url));
const runs = join(root, 'runs');
const media = join(root, 'media');
const labels = { nsl: 'NSL', js: 'JavaScript', gsap: 'SVG + GSAP' };
const descriptions = {
  accepted: 'Accepted',
  conflict_correct: 'Conflict detected',
  conflict_wrong: 'Incorrect refusal',
  incorrect_edit: 'Edit rejected',
  invalid_reply: 'Response rejected',
  missed_conflict: 'Missed conflict',
  unavailable: 'Service failure',
};
const score = (task, method, step) => JSON.parse(readFileSync(join(runs, task.id, method, step + '.json'), 'utf8'));
const success = result => ['accepted','conflict_correct'].includes(result.status);
const scores = task => methods.flatMap(method => task.steps.map((_, i) => score(task, method, i + 1)));
const hasConflict = task => task.steps.some(step => step.conflicts);
const examples = {
  successful: scenarios.find(task => hasConflict(task) && scores(task).every(success))
    ?? scenarios.find(task => scores(task).every(success))
    ?? scenarios.find(task => methods.some(method => task.steps.every((_, i) => success(score(task, method, i + 1))))),
  errors: scenarios.find(task => scores(task).some(result => result.status === 'incorrect_edit'))
    ?? scenarios.find(task => scores(task).some(result => !success(result))),
};
const width = 1152, height = 1090;
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function label(x, y, text, size, weight = 400) {
  return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="#243441">${escape(text)}</text>`;
}

async function panelsFor(evaluator, task, times) {
  return (await Promise.all(methods.map(async (method, column) => {
    const dir = join(runs, task.id, method);
    let accepted = readFileSync(join(dir, 'initial.txt'), 'utf8');
    const panels = [];
    for (let row = 0; row <= task.steps.length; row++) {
      const step = task.steps[row - 1];
      const receipt = row ? score(task, method, row) : null;
      if (receipt?.status === 'accepted') accepted = readFileSync(join(dir, row + '.source.txt'), 'utf8');
      const candidate = join(dir, row + '.candidate.txt');
      const includeRejected = ['incorrect_edit','missed_conflict'].includes(receipt?.status) && existsSync(candidate);
      let frames, usedRejected = false;
      if (includeRejected) {
        try {
          frames = await evaluator.capture(method, readFileSync(candidate, 'utf8'), step.expected, times);
          usedRejected = true;
        } catch { /* An unrenderable candidate is represented by the previous accepted scene. */ }
      }
      if (!frames) frames = await evaluator.capture(method, accepted, step?.expected ?? task.initial, times);
      const status = receipt ? descriptions[receipt.status] : 'Original scene';
      panels.push({ x: 143 + column * 334, y: 91 + row * 202,
        label: usedRejected ? status + ' · candidate' : status, frames });
    }
    return panels;
  }))).flat();
}

async function renderExample(evaluator, task, name) {
  const fps = 4;
  const times = Array.from({length: task.initial.duration * fps}, (_, i) => i / fps);
  const panels = await panelsFor(evaluator, task, times);
  const shell = [
    `<rect width="${width}" height="${height}" fill="#FAF9F6"/>`,
    label(14, 33, task.title, 24, 700),
    ...methods.map((method, column) => label(143 + column * 334, 58, labels[method], 19, 700)),
    ...Array.from({ length: 5 }, (_, row) => label(14, 181 + row * 202, row ? `Edit ${row}` : 'Original', 19, 700)),
    ...panels.map(panel => label(panel.x, panel.y - 7, panel.label, 14)),
  ].join('');
  const background = renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shell}</svg>`);
  const tmp = mkdtempSync(join(tmpdir(), 'nsl-cal-evidence-'));
  try {
    for (const [i, t] of times.entries()) {
      const montage = PNG.sync.read(background);
      for (const panel of panels) {
        const png = PNG.sync.read(panel.frames.get(t));
        PNG.bitblt(png, montage, 0, 0, png.width, png.height, panel.x, panel.y);
      }
      writeFileSync(join(tmp, String(i).padStart(3, '0') + '.png'), PNG.sync.write(montage));
    }
    const output = join(media, name + '.gif');
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-framerate', String(fps), '-i', join(tmp, '%03d.png'),
      '-filter_complex', 'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none', '-loop', '0', output],
    { windowsHide: true });
    const video = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,nb_frames,duration', '-of', 'json', output], {encoding:'utf8', windowsHide:true})).streams[0];
    if (Number(video.nb_frames) !== times.length || Number(video.duration) !== task.initial.duration ||
        video.width !== width || video.height !== height) throw new Error('Unexpected montage timing or dimensions');
    return task.id;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

mkdirSync(media, {recursive: true});
const evaluator = await createEvaluator();
try {
  const outputs = {};
  for (const [name, task] of Object.entries(examples)) {
    if (task) outputs[name] = await renderExample(evaluator, task, name);
  }
  writeFileSync(join(media, 'examples.json'), JSON.stringify(outputs, null, 2) + '\n');
  console.log(outputs);
} finally { await evaluator.close(); }
