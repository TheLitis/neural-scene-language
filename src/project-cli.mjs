import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { exportScene } from './export.mjs';
import { compileProject, patchProject } from './project.mjs';
import { renderProjectReview } from './project-review.mjs';
import { rational as q } from './rational.mjs';
import { renderPng } from './render.mjs';

export const projectUsage = `node src/cli.mjs project init SOURCE.json PROJECT.json
node src/cli.mjs project inspect PROJECT.json
node src/cli.mjs project apply PROJECT.json PATCH.json
node src/cli.mjs project preview PROJECT.json OUTPUT [--time SEC | --times SEC,SEC,... | --range FROM,TO]
node src/cli.mjs project review PROJECT.json NEW_DIRECTORY [--time SEC] [--crop X,Y,WIDTH,HEIGHT] [--layer ACTOR.LAYER]`;

const load = path => JSON.parse(readFileSync(path, 'utf8'));

function state(path) {
  const record = load(path);
  if (!Number.isSafeInteger(record.revision) || record.revision < 0 || !record.project) {
    throw new Error('Invalid project state');
  }
  return record;
}

function update(path, change) {
  const target = resolve(path);
  const lock = `${target}.lock`;
  mkdirSync(dirname(target), { recursive: true });
  let descriptor;
  try {
    descriptor = openSync(lock, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Project is locked by another writer');
    throw error;
  }
  const temporary = `${target}.${randomUUID()}.tmp`;
  try {
    const { revision, project, scene } = change(target);
    writeFileSync(temporary, JSON.stringify({ revision, project }, null, 2) + '\n', { flag: 'wx' });
    renameSync(temporary, target);
    console.log(JSON.stringify({ revision, ...scene.inspect() }, null, 2));
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
    closeSync(descriptor);
    unlinkSync(lock);
  }
}

function parseTimes(input, max) {
  const values = input.split(',').map(part => part.trim() ? Number(part) : NaN);
  if (!values.every(x => Number.isFinite(x) && x >= 0 && x <= max)) {
    throw new Error('Preview times must fall within the episode');
  }
  return values;
}

function parseCrop(input) {
  if (input === undefined) return undefined;
  const coordinates = input.split(',').map(part => part.trim() ? Number(part) : NaN);
  if (coordinates.length !== 4 || !coordinates.every(Number.isSafeInteger)) {
    throw new Error('--crop requires X,Y,WIDTH,HEIGHT in output pixels');
  }
  const [x, y, width, height] = coordinates;
  return { x, y, width, height };
}

function writeReview(output, revision, scene, options) {
  const { images, view } = renderProjectReview(scene, options);
  const target = resolve(output);
  mkdirSync(dirname(target), { recursive: true });
  mkdirSync(target);
  const created = [];
  try {
    function write(name, contents) {
      const path = join(target, name);
      const descriptor = openSync(path, 'wx');
      created.push(path);
      try {
        writeFileSync(descriptor, contents);
      } finally {
        closeSync(descriptor);
      }
    }
    for (const [name, png] of Object.entries(images)) write(name, png);
    write('manifest.json', JSON.stringify({ revision, ...view, images: Object.keys(images) }, null, 2) + '\n');
  } catch (error) {
    for (const path of created) unlinkSync(path);
    rmdirSync(target);
    throw error;
  }
  console.log(target);
}

export function projectSheet(scene, times, { rasterPanels = false } = {}) {
  if (!times.length || times.length > 24) throw new Error('A contact sheet needs 1 to 24 frames');
  const cellWidth = 480;
  const imageHeight = Math.round(scene.height * cellWidth / scene.width);
  const cellHeight = imageHeight + 24;
  const cols = Math.min(times.length, 2);
  const height = cellHeight * Math.ceil(times.length / cols);
  const panels = times.map((time, index) => {
    const x = index % cols * cellWidth;
    const y = Math.floor(index / cols) * cellHeight;
    const source = scene.svg(time, `sheet${index}`);
    const box = `x="${x}" y="${y}" width="${cellWidth}" height="${imageHeight}"`;
    // Raster panels use the same viewport and clipping as a standalone frame.
    const still = rasterPanels
      ? `<image ${box} href="data:image/png;base64,${renderPng(source).toString('base64')}"/>`
      : source.replace(`width="${scene.width}" height="${scene.height}"`, box);
    return `${still}<text x="${x + 10}" y="${y + cellHeight - 7}" fill="#f3f5f7" font-family="Arial" font-size="12">${time.toFixed(2)}s</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cellWidth}" height="${height}"><rect width="100%" height="100%" fill="#141921"/>${panels.join('')}</svg>`;
}

export function projectComparisonSvg(before, after, time) {
  const gap = 8;
  const header = 38;
  const width = before.width + gap + after.width;
  const height = header + Math.max(before.height, after.height);
  const panels = [
    [before, 'before', 'BEFORE', 0],
    [after, 'after', 'AFTER', before.width + gap],
  ].map(([scene, prefix, label, x]) => {
    const image = scene.svg(time, prefix).replace('<svg ', `<svg x="${x}" y="${header}" overflow="hidden" `);
    return `<text x="${x + 16}" y="25" fill="#f3f5f7" font-size="16" font-family="Arial, sans-serif">${label}</text>${image}`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#151a20"/>${panels.join('')}</svg>`;
}

export function runProjectCli(args) {
  const { positionals, values } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: 'boolean', short: 'h' }, time: { type: 'string' },
      times: { type: 'string' }, range: { type: 'string' }, crop: { type: 'string' }, layer: { type: 'string' } },
  });
  if (values.help) return console.log(projectUsage);
  const [action, input, output] = positionals;
  const options = Object.keys(values);
  const allowed = action === 'preview' ? ['time', 'times', 'range']
    : action === 'review' ? ['time', 'crop', 'layer'] : [];
  if (!['init', 'inspect', 'apply', 'preview', 'review'].includes(action) ||
      positionals.length !== (action === 'inspect' ? 2 : 3) ||
      options.some(option => !allowed.includes(option)) || (action === 'preview' && options.length > 1)) {
    throw new Error(projectUsage);
  }
  if (action === 'init') {
    const project = load(input);
    return update(output, path => {
      if (existsSync(path)) throw new Error('Project already exists');
      return { revision: 0, project, scene: compileProject(project) };
    });
  }
  if (action === 'apply') {
    const patch = load(output);
    return update(input, path => patchProject(state(path), patch));
  }
  const record = state(input);
  const scene = compileProject(record.project);
  if (action === 'inspect') return console.log(JSON.stringify({ revision: record.revision, ...scene.inspect() }, null, 2));
  if (action === 'review') {
    const times = values.time === undefined ? [0] : parseTimes(values.time, scene.duration);
    if (times.length !== 1) throw new Error('--time requires a single timestamp');
    return writeReview(output, record.revision, scene, {
      time: times[0], crop: parseCrop(values.crop), layer: values.layer,
    });
  }
  if (values.times !== undefined) {
    if (!/\.(?:png|svg)$/i.test(output)) throw new Error('Contact sheet output must be .png or .svg');
    const raster = /\.png$/i.test(output);
    const sheet = projectSheet(scene, parseTimes(values.times, scene.duration), { rasterPanels: raster });
    mkdirSync(dirname(resolve(output)), { recursive: true });
    writeFileSync(output, raster ? renderPng(sheet) : sheet);
  } else if (values.range !== undefined) {
    const [from, to, ...extra] = parseTimes(values.range, scene.duration);
    if (!(to > from) || extra.length || !/\.(?:mp4|gif)$/i.test(output)) {
      throw new Error('--range requires a rising FROM,TO pair and .mp4 or .gif output');
    }
    const start = q.from(from);
    const length = q.sub(q.from(to), start);
    exportScene(output, { ...scene, durationExact: q.format(length) },
      time => scene.svg(q.toNumber(q.add(start, q.from(time)))));
  } else {
    const times = values.time === undefined ? [] : parseTimes(values.time, scene.duration);
    if (times.length > 1) throw new Error('--time requires a single timestamp');
    exportScene(output, scene, time => scene.svg(time), times[0]);
  }
  console.log(output);
}
