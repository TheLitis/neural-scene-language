import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createEvaluator } from '../calibration/evaluate.mjs';
import { methods } from '../calibration/fixtures.mjs';
import { renderPng } from '../../src/render.mjs';

const require = createRequire(new URL('../pilot/package.json', import.meta.url));
const { PNG } = require('pngjs');
const root = fileURLToPath(new URL('.', import.meta.url));
const labels = { nsl: 'NSL', js: 'JavaScript', gsap: 'SVG + GSAP' };
const outcomes = {
  accepted: 'Edit accepted',
  conflict_correct: 'Conflict detected',
  conflict_wrong: 'Incorrect refusal',
  incorrect_edit: 'Edit rejected',
  invalid_reply: 'Response rejected',
  missed_conflict: 'Missed conflict',
  unavailable: 'Service failure',
};

function readChain(task, runDir, method) {
  const dir = join(runDir, task.id, method);
  let accepted = readFileSync(join(dir, 'initial.txt'), 'utf8');
  const chain = [{ source: accepted, world: task.initial, fromStep: 0 }];
  for (const [i, step] of task.steps.entries()) {
    const number = i + 1;
    const prefix = join(dir, String(number));
    const receipt = JSON.parse(readFileSync(prefix + '.json', 'utf8'));
    if (!Object.hasOwn(outcomes, receipt.status) || receipt.method !== method ||
        receipt.scenario !== task.id || receipt.step !== number) throw new Error('Invalid receipt ' + prefix);
    const last = chain.at(-1);
    let fromStep = last.fromStep;
    let world = last.world;
    if (receipt.status === 'accepted') {
      accepted = readFileSync(prefix + '.source.txt', 'utf8');
      fromStep = number;
      world = step.expected;
    }
    const rejected = prefix + '.candidate.txt';
    const candidate = !['accepted', 'conflict_correct'].includes(receipt.status) && existsSync(rejected)
      ? readFileSync(rejected, 'utf8') : null;
    chain.push({ source: accepted, world, fromStep, receipt, candidate, candidateWorld: step.expected });
  }
  return chain;
}

function chooseFailure(chains) {
  const defects = Object.values(chains).flatMap(chain => chain.slice(1).filter(entry =>
    !['accepted', 'conflict_correct'].includes(entry.receipt.status)));
  return defects.find(entry => entry.candidate && entry.receipt.status === 'incorrect_edit')
    ?? defects.find(entry => entry.candidate) ?? defects[0];
}

function rectangle(x, y, w, h, fill) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
}

const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function label(x, y, text, size, weight = 400) {
  return `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="#243441">${escape(text)}</text>`;
}

function frameTime(entry, duration) {
  const text = entry.receipt.failures?.find(message => /^t=\d/.test(message));
  const time = Number(text?.match(/^t=([0-9.]+)/)?.[1]);
  return Number.isFinite(time) && time >= 0 && time <= duration ? time : duration / 2;
}

async function capturePanel(evaluator, method, entry, type, times) {
  if (type === 'initial') return {
    caption: 'Before edits',
    frames: await evaluator.capture(method, entry.source, entry.world, times),
    displayed: 'initial',
  };
  if (type === 'failure' && entry.candidate) {
    try {
      return {
        caption: 'Rejected candidate',
        frames: await evaluator.capture(method, entry.candidate, entry.candidateWorld, times),
        displayed: 'candidate',
      };
    } catch { /* Continue with the actual retained source when the candidate cannot render. */ }
  }
  const caption = type === 'final' ? `Accepted version · step ${entry.fromStep}`
    : outcomes[entry.receipt.status] + (entry.fromStep < entry.receipt.step ? ` · version ${entry.fromStep}` : '');
  return {
    caption,
    frames: await evaluator.capture(method, entry.source, entry.world, times),
    displayed: entry.fromStep === entry.receipt.step ? 'accepted' : 'retained',
  };
}

async function captureRows(evaluator, rows, chains, times) {
  return Promise.all(methods.map(async method => {
    const panels = [];
    for (const row of rows) {
      const entry = chains[method][row.step];
      panels.push(await capturePanel(evaluator, method, entry, row.type, times));
    }
    return panels;
  }));
}

function layout(task, rows, panels) {
  const left = 18, top = 96, gap = 12, rowHeader = 50;
  const w = task.initial.width, h = task.initial.height;
  const width = Math.ceil((left * 2 + w * methods.length + gap * (methods.length - 1)) / 2) * 2;
  const height = Math.ceil((top + rows.length * (rowHeader + h + gap) + 10) / 2) * 2;
  const elements = [
    rectangle(0, 0, width, height, '#FAF9F6'),
    label(left, 32, task.title, 24, 700),
    label(left, 57, 'Three implementations on the same timeline', 14),
  ];
  const positions = [];
  for (const [column, method] of methods.entries()) {
    const x = left + column * (w + gap);
    elements.push(label(x, 83, labels[method], 18, 700));
    for (const [rowIndex, row] of rows.entries()) {
      const headerY = top + rowIndex * (rowHeader + h + gap);
      if (column === 0) elements.push(label(left, headerY + 16, row.title, 16, 700));
      const panel = panels[column][rowIndex];
      elements.push(label(x, headerY + 38, panel.caption, 13));
      positions.push({ x, y: headerY + rowHeader - 3, frames: panel.frames });
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${elements.join('')}</svg>`;
  return { width, height, positions, background: renderPng(svg) };
}

function montage(layout, time) {
  const output = PNG.sync.read(layout.background);
  for (const { x, y, frames } of layout.positions) {
    const frame = PNG.sync.read(frames.get(time));
    PNG.bitblt(frame, output, 0, 0, frame.width, frame.height, x, y);
  }
  return PNG.sync.write(output);
}

function run(bin, args) {
  return execFileSync(bin, args, { encoding: 'utf8', windowsHide: true });
}

function encode(stem, folder, count, fps, layout) {
  const input = join(folder, '%04d.png');
  const common = ['-v', 'error', '-nostdin', '-y', '-framerate', String(fps), '-i', input];
  for (const [ext, argumentsForFormat] of Object.entries({
    gif: ['-filter_complex', 'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none', '-loop', '0'],
    mp4: ['-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'],
  })) {
    const file = stem + '.' + ext;
    run('ffmpeg', [...common, ...argumentsForFormat, file]);
    const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,nb_frames,duration', '-of', 'json', file])).streams[0];
    if (probe.width !== layout.width || probe.height !== layout.height || Number(probe.nb_frames) !== count ||
        Math.abs(Number(probe.duration) - count / fps) > 0.011) throw new Error('Unexpected encoding for ' + file);
  }
}

export async function renderComparison(task, {
  runs = join(root, 'runs'), out = join(root, 'media'),
} = {}) {
  const chains = Object.fromEntries(methods.map(method => [method, readChain(task, runs, method)]));
  const failed = chooseFailure(chains);
  const rows = [
    { type: 'initial', step: 0, title: 'Original scene' },
    { type: 'final', step: task.steps.length, title: 'Final accepted versions' },
  ];
  if (failed) rows.push({ type: 'failure', step: failed.receipt.step, title: `Failure at step ${failed.receipt.step}` });
  const fps = 10;
  const duration = task.initial.duration;
  const playback = Array.from({ length: Math.max(1, Math.ceil(duration * fps)) }, (_, i) => i / fps);
  const failureTime = failed ? frameTime(failed, duration) : null;
  const captureTimes = [...new Set(failed ? [...playback, failureTime] : playback)].sort((a, b) => a - b);
  const evaluator = await createEvaluator();
  let panels;
  try { panels = await captureRows(evaluator, rows, chains, captureTimes); }
  finally { await evaluator.close(); }
  const canvas = layout(task, rows, panels);
  mkdirSync(out, { recursive: true });
  const stem = join(out, task.id);
  const folder = mkdtempSync(join(tmpdir(), 'nsl-derived-gallery-'));
  try {
    for (const [index, time] of playback.entries()) {
      writeFileSync(join(folder, String(index).padStart(4, '0') + '.png'), montage(canvas, time));
    }
    const staged = join(folder, 'comparison');
    encode(staged, folder, playback.length, fps, canvas);
    if (failed) writeFileSync(staged + '-failure.png', montage(canvas, failureTime));
    for (const suffix of failed ? ['.gif', '.mp4', '-failure.png'] : ['.gif', '.mp4']) {
      copyFileSync(staged + suffix, stem + suffix);
    }
  } finally { rmSync(folder, { recursive: true, force: true }); }
  const metadata = {
    case: task.id, fps, duration: playback.length / fps, frames: playback.length,
    width: canvas.width, height: canvas.height,
    failure: failed ? { method: failed.receipt.method, step: failed.receipt.step, time: failureTime,
      diagnostics: failed.receipt.failures ?? [] } : null,
    rows: rows.map((row, i) => ({ type: row.type, step: row.step,
      panels: Object.fromEntries(methods.map((method, j) => [method, {
        status: chains[method][row.step].receipt?.status ?? 'initial',
        display: panels[j][i].displayed,
        acceptedStep: chains[method][row.step].fromStep,
      }])) })),
  };
  writeFileSync(stem + '.json', JSON.stringify(metadata, null, 2) + '\n');
  return metadata;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({ options: {
    case: { type: 'string', default: 'terminal_showcase' }, runs: { type: 'string' }, out: { type: 'string' },
  } });
  const { cases } = await import('./cases.mjs');
  const task = cases.find(item => item.id === values.case);
  if (!task) throw new Error('Unknown case ' + values.case);
  const media = await renderComparison(task, values);
  console.log(`${media.case}: ${media.width}×${media.height}, ${media.frames} frames`);
}
