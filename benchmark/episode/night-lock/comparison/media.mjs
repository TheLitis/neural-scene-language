import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { exportScene } from '../../../../src/export.mjs';
import { renderPng } from '../../../../src/render.mjs';

const methods = ['nsl', 'svg-js', 'js-api'];
const labels = ['A', 'B', 'C'];
const defaultFormat = { width: 960, height: 540, fps: 24, duration: 12 };
const defaultFrameIndices = [12, 32, 50, 68, 88, 108, 124, 134, 140, 144, 149, 154, 174, 207, 242, 276];
const thumbWidth = 544;
const panelWidth = 640;
const headerHeight = 38;

function command(program, args, label) {
  const result = spawnSync(program, args, { encoding: 'utf8', windowsHide: true });
  if (result.error) throw new Error(`${label}: cannot start ${program}: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${label}: ${program} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

function ffmpeg(args, label) {
  return command('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', ...args], label);
}

function validateVideo(file, width, height, format) {
  const stdout = command('ffprobe', ['-v', 'error', '-show_entries',
    'stream=codec_type,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', file], 'Checking encoded video');
  const { streams } = JSON.parse(stdout);
  const image = streams[0];
  const duration = Number(image?.duration);
  if (streams.length !== 1 || image?.codec_type !== 'video' || image.width !== width || image.height !== height ||
      image.r_frame_rate !== `${format.fps}/1` || +image.nb_frames !== format.fps * format.duration ||
      !Number.isFinite(duration) || Math.abs(duration - format.duration) > 1e-6) {
    throw new Error(`Review media must be silent and contain all ${format.fps * format.duration} frames at ${format.fps} fps and the requested dimensions`);
  }
}

function assignment(file) {
  if (existsSync(file)) {
    const key = JSON.parse(readFileSync(file, 'utf8'));
    if (Object.keys(key).length !== labels.length || !methods.every(method => labels.some(label => key[label] === method))) {
      throw new Error('Existing blind key is incompatible with the three-arm comparison');
    }
    return key;
  }
  const order = [...methods];
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const key = Object.fromEntries(labels.map((label, index) => [label, order[index]]));
  writeFileSync(file, JSON.stringify(key, null, 2) + '\n', { flag: 'wx' });
  return key;
}

function board(files, label, page, { format, frameIndices }) {
  const thumbHeight = Math.round(thumbWidth * format.height / format.width);
  const gap = 14;
  const captionHeight = 27;
  const top = 43;
  const width = thumbWidth * 2 + gap * 3;
  const rowHeight = thumbHeight + captionHeight + gap;
  const height = top + rowHeight * 4;
  const panels = files.map((file, i) => {
    const x = gap + i % 2 * (thumbWidth + gap);
    const y = top + Math.floor(i / 2) * rowHeight;
    const time = (frameIndices[page * 8 + i] / format.fps).toFixed(2);
    const data = readFileSync(file).toString('base64');
    return `<image x="${x}" y="${y}" width="${thumbWidth}" height="${thumbHeight}" href="data:image/png;base64,${data}"/>
      <text x="${x}" y="${y + thumbHeight + 20}" fill="#b9c9de" font-size="16">${time} s</text>`;
  });
  return renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="#141b27"/>
    <g font-family="Arial, sans-serif">
      <text x="${gap}" y="29" fill="#eef5ff" font-size="23">Film ${label} · ${page + 1}/2</text>${panels.join('')}
    </g></svg>`);
}

function reviewBoards(video, label, directory, stage, plan) {
  const { format, frameIndices } = plan;
  const thumbHeight = Math.round(thumbWidth * format.height / format.width);
  const pattern = join(stage, 'sample-%02d.png');
  const sampleFiles = frameIndices.map((_, i) => join(stage, `sample-${String(i).padStart(2, '0')}.png`));
  const selector = frameIndices.map(n => `eq(n\\,${n})`).join('+');
  const sheets = [1, 2].map(page => join(directory, `${label}-${page}.png`));
  try {
    ffmpeg(['-i', video, '-vf', `select=${selector},scale=${thumbWidth}:${thumbHeight}:flags=lanczos`,
      '-fps_mode', 'passthrough', '-start_number', '0', pattern], `Sampling film ${label}`);
    sheets.forEach((file, page) => {
      writeFileSync(file, board(sampleFiles.slice(page * 8, (page + 1) * 8), label, page, plan));
    });
  } finally {
    for (const file of sampleFiles) if (existsSync(file)) unlinkSync(file);
  }
  return sheets;
}

function compareVideos(files, target, stage, format) {
  const panelHeight = Math.max(2, 2 * Math.round(panelWidth * format.height / format.width / 2));
  const header = join(stage, 'header.png');
  const composed = join(stage, 'comparison.mp4');
  const width = labels.length * panelWidth;
  const height = panelHeight + headerHeight;
  const cells = labels.map((label, index) => {
    const x = index * panelWidth;
    return `<text x="${x + 15}" y="27" fill="#eef5ff" font-size="23">Film ${label}</text>`;
  });
  writeFileSync(header, renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${headerHeight}">
    <rect width="${width}" height="${headerHeight}" fill="#141b27"/>
    <g font-family="Arial, sans-serif">${cells.join('')}</g></svg>`));
  try {
    const filters = labels.map((_, index) =>
      `[${index}:v]scale=${panelWidth}:${panelHeight}:flags=lanczos,setsar=1[v${index}]`);
    const stack = `${labels.map((_, index) => `[v${index}]`).join('')}hstack=inputs=${labels.length},pad=${width}:${height}:0:${headerHeight}[row]`;
    filters.push(stack, `[row][${labels.length}:v]overlay=0:0:repeatlast=1[video]`);
    ffmpeg([...labels.flatMap(label => ['-i', files[label].video]), '-i', header, '-filter_complex', filters.join(';'),
      '-map', '[video]', '-an', '-map_metadata', '-1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-crf', '16', '-movflags', '+faststart', composed], 'Combining the three blind films');
    validateVideo(composed, width, height, format);
    renameSync(composed, target);
  } finally {
    for (const file of [header, composed]) if (existsSync(file)) unlinkSync(file);
  }
}

export function prepareBlindMedia(out, { format = defaultFormat, frameIndices = defaultFrameIndices } = {}) {
  const { width, height, fps, duration } = format;
  const frames = fps * duration;
  if ([width, height].some(value => !Number.isInteger(value) || value <= 0 || value % 2 !== 0) ||
      !Number.isInteger(fps) || fps <= 0 || !Number.isSafeInteger(frames) || frames < 16) {
    throw new RangeError('Review media needs positive even dimensions, a positive integer frame rate, and an exact frame count');
  }
  if (!Array.isArray(frameIndices) || frameIndices.length !== 16 || frameIndices.some((frame, i) =>
    !Number.isInteger(frame) || frame < 0 || frame >= frames || (i > 0 && frame <= frameIndices[i - 1]))) {
    throw new RangeError('Provide 16 distinct, ascending review frame indices inside the film');
  }
  const output = resolve(out);
  const directory = join(output, 'blind');
  mkdirSync(directory, { recursive: true });
  const keyPath = join(output, 'blind-key.json');
  const key = assignment(keyPath);
  return { output, directory, keyPath, key, format: { width, height, fps, duration }, frameIndices: [...frameIndices] };
}

function assertScene(scene, label, format) {
  if (typeof scene?.svg !== 'function' || Object.keys(defaultFormat).some(field => scene[field] !== format[field])) {
    throw new Error(`The ${label} submission must expose SVG at ${format.width}×${format.height}, ${format.fps} fps and ${format.duration} seconds`);
  }
}

function filmFiles(directory, label) {
  return { video: join(directory, `${label}.mp4`),
    sheets: [1, 2].map(page => join(directory, `${label}-${page}.png`)) };
}

export function renderBlindFilm(scene, label, plan) {
  if (!labels.includes(label)) throw new RangeError('Unknown blind label');
  const { directory, output, format } = plan;
  assertScene(scene, label, format);
  const stage = mkdtempSync(join(output, `.media-${label}-`));
  try {
    const { video } = filmFiles(directory, label);
    exportScene(video, format, time => scene.svg(time, 'film'));
    validateVideo(video, format.width, format.height, format);
    return { video, sheets: reviewBoards(video, label, directory, stage, plan) };
  } finally {
    rmdirSync(stage);
  }
}

export function finishBlindMedia(plan) {
  const { directory, keyPath, output, format, frameIndices } = plan;
  const files = Object.fromEntries(labels.map(label => [label, filmFiles(directory, label)]));
  const stage = mkdtempSync(join(output, '.media-'));
  try {
    const comparison = join(directory, 'comparison.mp4');
    compareVideos(files, comparison, stage, format);
    const samples = frameIndices.map(frame => ({ frame, time: frame / format.fps }));
    return { directory, keyPath, files, comparison, samples };
  } finally {
    rmdirSync(stage);
  }
}

export function renderBlind(scenes, out, { onProgress = () => {}, ...options } = {}) {
  const byMethod = scenes instanceof Map ? Object.fromEntries(scenes) : scenes;
  const format = options.format ?? defaultFormat;
  for (const method of methods) assertScene(byMethod?.[method], method, format);
  const plan = prepareBlindMedia(out, options);
  for (const label of labels) {
    onProgress({ stage: 'encoding', label });
    renderBlindFilm(byMethod[plan.key[label]], label, plan);
  }
  onProgress({ stage: 'comparing' });
  return finishBlindMedia(plan);
}
