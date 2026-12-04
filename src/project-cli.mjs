import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { exportScene } from './export.mjs';
import { compileProject, patchProject } from './project.mjs';
import { renderProjectMotionReview, renderProjectReview } from './project-review.mjs';
import { rational as q } from './rational.mjs';
import { renderPng } from './render.mjs';

export const projectUsage = `node src/cli.mjs project init SOURCE.json PROJECT.json
node src/cli.mjs project inspect PROJECT.json
node src/cli.mjs project apply PROJECT.json PATCH.json
node src/cli.mjs project preview PROJECT.json OUTPUT [--time SEC | --times SEC,SEC,... | --range FROM,TO]
node src/cli.mjs project review PROJECT.json NEW_DIRECTORY [--time SEC] [--crop X,Y,WIDTH,HEIGHT] [--layer ACTOR.LAYER] [--role ROLE] [--neighbors BEFORE,AFTER]
node src/cli.mjs project review PROJECT.json NEW_DIRECTORY --range FROM,TO [--samples COUNT] [--crop X,Y,WIDTH,HEIGHT] [--layer ACTOR.LAYER] [--anchor ACTOR.ANCHOR]
node src/cli.mjs project exposures PROJECT.json [--time SEC]
node src/cli.mjs project pencil PROJECT.json OUTPUT [--time SEC | --range FROM,TO] [--role ROLE]`;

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

function parseTime(input, max) {
  if (input === undefined) return undefined;
  const times = parseTimes(input, max);
  if (times.length !== 1) throw new Error('--time requires a single timestamp');
  return times[0];
}

function parseNeighbors(input, max) {
  if (input === undefined) return undefined;
  const parts = input.split(',').map(part => part.trim());
  if (parts.length !== 2 || parts.every(part => !part)) throw new Error('--neighbors requires BEFORE,AFTER');
  const [before, after] = parts.map(part => parseTime(part || undefined, max));
  return { before, after };
}

function pencilFrame(scene, time, role) {
  const frame = scene.frame(time);
  if (role !== undefined && !frame.drawn.some(([, pose]) => pose.compiled.layers.some(layer => layer.role === role))) {
    throw new Error(`Unknown pencil role ${role}`);
  }
  const { x, y, width } = frame.viewport;
  const height = width * scene.height / scene.width;
  const art = scene.svgFrame(frame, 'pencil', role === undefined ? { pass: 'ink' } : { role });
  const paper = `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#f7f1e7"/>`;
  return art.replace(/^(<svg[^>]*>)/, `$1${paper}`);
}

function writeReview(output, revision, { images, view, clip }) {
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
    let video;
    if (clip) {
      video = 'clip.mp4';
      const path = join(target, video);
      exportScene(path, clip.format, clip.svgAt);
      created.push(path);
    }
    write('manifest.json', JSON.stringify({ revision, ...view, images: Object.keys(images), video }, null, 2) + '\n');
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
      times: { type: 'string' }, range: { type: 'string' }, crop: { type: 'string' }, layer: { type: 'string' },
      role: { type: 'string' }, neighbors: { type: 'string' }, samples: { type: 'string' }, anchor: { type: 'string' } },
  });
  if (values.help) return console.log(projectUsage);
  const [action, input, output] = positionals;
  const options = Object.keys(values);
  const allowed = { init: [], inspect: [], apply: [], preview: ['time', 'times', 'range'],
    review: values.range === undefined ? ['time', 'crop', 'layer', 'role', 'neighbors'] : ['range', 'crop', 'layer', 'samples', 'anchor'],
    exposures: ['time'], pencil: ['time', 'range', 'role'] };
  const timingModes = ['time', 'times', 'range'].filter(key => values[key] !== undefined);
  if (!Object.hasOwn(allowed, action) || positionals.length !== (['inspect', 'exposures'].includes(action) ? 2 : 3) ||
      options.some(option => !allowed[action].includes(option)) || timingModes.length > 1) {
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
  const time = parseTime(values.time, scene.duration);
  if (action === 'exposures') {
    return console.log(JSON.stringify({ revision: record.revision, ...(time === undefined ? {} : { time }),
      exposures: scene.exposureSheet(time) }, null, 2));
  }
  if (action === 'review') {
    const scope = { crop: parseCrop(values.crop), layer: values.layer };
    if (values.range !== undefined) {
      const range = parseTimes(values.range, scene.duration);
      if (range.length !== 2) throw new Error('--range requires a rising FROM,TO pair');
      const [from, to] = range;
      const samples = values.samples === undefined ? undefined : Number(values.samples);
      return writeReview(output, record.revision, renderProjectMotionReview(scene, { ...scope, from, to, samples, anchor: values.anchor }));
    }
    return writeReview(output, record.revision, renderProjectReview(scene, {
      ...scope, time: time ?? 0, role: values.role, neighbors: parseNeighbors(values.neighbors, scene.duration),
    }));
  }
  const svgAt = action === 'pencil' ? at => pencilFrame(scene, at, values.role) : at => scene.svg(at);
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
      offset => svgAt(q.toNumber(q.add(start, q.from(offset)))));
  } else {
    exportScene(output, scene, svgAt, time);
  }
  console.log(output);
}
