import { execFile } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';

const script = fileURLToPath(import.meta.url);
const execute = promisify(execFile);
const arms = ['gpt-6-luna', 'gpt-6.2-sol'].flatMap(model =>
  ['nsl', 'svg-js'].map(method => ({ model, method })));
const labels = ['A', 'B', 'C', 'D'];
const format = { width: 960, height: 540, fps: 24, duration: 6 };
const frameCount = format.fps * format.duration;
const samples = [4, 17, 29, 38, 48, 57, 67, 76, 85, 94, 109, 139];
const headerHeight = 32;

async function command(program, args, context) {
  try {
    const { stdout } = await execute(program, args, {
      windowsHide: true, encoding: 'buffer', maxBuffer: 8 * 1024 * 1024,
    });
    return stdout;
  } catch (error) {
    const diagnostics = error.stderr?.toString().trim().split('\n').slice(-18).join('\n') || error.message;
    throw new Error(`${context}: ${diagnostics}`, { cause: error });
  }
}

function ffmpeg(args, context) {
  return command('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', ...args], context);
}

function encode(args, video, context) {
  return ffmpeg([...args, '-an', '-map_metadata', '-1', '-map_chapters', '-1',
    '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', video], context);
}

function compositeSvg(width, height, contents) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${contents}</svg>`;
}

async function rasterize(filename, method, stage, label) {
  const source = await import(pathToFileURL(filename).href);
  let svgAt;
  if (method === 'nsl') {
    const scene = compileProject(source.makeProject());
    for (const [field, expected] of Object.entries(format)) {
      if (scene[field] !== expected) throw new Error(`Expected ${field}=${expected}, received ${scene[field]}`);
    }
    svgAt = time => scene.svg(time);
  } else {
    svgAt = source.renderFrame;
  }
  for (let index = 0; index < frameCount; index++) {
    const context = `Film ${label}, frame ${index}`;
    process.stderr.write(`${context}\n`);
    const svg = svgAt(index / format.fps);
    if (typeof svg !== 'string') throw new TypeError(`${context} did not return SVG`);
    const image = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
    if (image.width !== format.width || image.height !== format.height) {
      throw new Error(`${context} rendered at ${image.width}×${image.height}; expected 960×540`);
    }
    writeFileSync(join(stage, `frame-${String(index).padStart(3, '0')}.png`), image.asPng());
  }
}

async function verify(video, width, height) {
  const label = basename(video);
  const probe = await command('ffprobe', ['-v', 'error', '-count_frames', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,duration,nb_read_frames', '-of', 'json', video], `Probing ${label}`);
  const { streams } = JSON.parse(probe.toString());
  const [stream] = streams;
  if (streams.length !== 1 || stream.codec_type !== 'video' || stream.width !== width || stream.height !== height ||
      stream.avg_frame_rate !== `${format.fps}/1` || +stream.duration !== format.duration ||
      +stream.nb_read_frames !== frameCount) {
    throw new Error(`${label} has unexpected decoded video properties: ${probe}`);
  }
  const inspectWidth = 64;
  const inspectHeight = 36;
  const decoded = await ffmpeg(['-xerror', '-i', video, '-vf', `scale=${inspectWidth}:${inspectHeight}`,
    '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo', 'pipe:1'], `Decoding ${label}`);
  const frameBytes = inspectWidth * inspectHeight * 3;
  if (decoded.length !== frameBytes * frameCount) throw new Error(`${label} decoded to an unexpected byte count`);
  const flatFrameIndices = [];
  let changedFramePairs = 0;
  for (let index = 0; index < frameCount; index++) {
    const start = index * frameBytes;
    if (index && !decoded.subarray(start, start + frameBytes).equals(decoded.subarray(start - frameBytes, start))) {
      changedFramePairs++;
    }
    let hasContrast = false;
    for (let offset = 3; offset < frameBytes; offset++) {
      if (Math.abs(decoded[start + offset] - decoded[start + offset % 3]) > 4) {
        hasContrast = true;
        break;
      }
    }
    if (!hasContrast) flatFrameIndices.push(index);
  }
  if (flatFrameIndices.length === frameCount) throw new Error(`${label} contains only flat-color frames`);
  return { width, height, fps: format.fps, duration: format.duration, decodedFrames: frameCount,
    flatFrameIndices, changedFramePairs };
}

async function contactSheet(video, label, stage, destination) {
  const width = 384;
  const height = 216;
  const gap = 12;
  const caption = 24;
  const marginTop = 42;
  const columns = 3;
  const rows = samples.length / columns;
  const selector = samples.map(index => `eq(n\\,${index})`).join('+');
  await ffmpeg(['-i', video, '-vf', `select=${selector},scale=${width}:${height}:flags=lanczos`,
    '-fps_mode', 'passthrough', '-threads', '1', '-start_number', '0', join(stage, 'sample-%02d.png')],
  `Sampling ${label}.mp4`);
  const panels = samples.map((frame, index) => {
    const x = gap + (index % columns) * (width + gap);
    const y = marginTop + Math.floor(index / columns) * (height + caption + gap);
    const png = readFileSync(join(stage, `sample-${String(index).padStart(2, '0')}.png`)).toString('base64');
    return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="data:image/png;base64,${png}"/>
      <text x="${x}" y="${y + height + 18}" fill="#b9c9de" font-size="16">${(frame / format.fps).toFixed(2)} s</text>`;
  });
  const board = compositeSvg(columns * (width + gap) + gap, marginTop + rows * (height + caption + gap),
    `<rect width="100%" height="100%" fill="#141b27"/><g font-family="Arial, sans-serif">
      <text x="${gap}" y="29" fill="#eef5ff" font-size="23">Film ${label}</text>${panels.join('')}</g>`);
  writeFileSync(destination, renderPng(board));
}

function filmEntry(runs, { model, method }) {
  return join(runs, model, method, 'submission', 'film.mjs');
}

async function renderFilm(runs, arm, label, stage, blind) {
  const filename = filmEntry(runs, arm);
  const frameDirectory = join(stage, label);
  mkdirSync(frameDirectory);
  console.log(`Rendering film ${label}`);
  await command(process.execPath, [script, '--rasterize', filename, arm.method, frameDirectory, label],
    `Rasterizing film ${label}`);
  const video = join(blind, `${label}.mp4`);
  await encode(['-framerate', String(format.fps), '-i', join(frameDirectory, 'frame-%03d.png')], video, `Encoding film ${label}`);
  const result = await verify(video, format.width, format.height);
  await contactSheet(video, label, frameDirectory, join(blind, `${label}-contact.png`));
  console.log(`Decoded and sampled film ${label}`);
  return result;
}

async function compare(stage, blind) {
  const width = format.width * 2;
  const rowHeight = format.height + headerHeight;
  const height = rowHeight * 2;
  const header = join(stage, 'header.png');
  const marks = labels.map((label, index) => {
    const x = (index % 2) * format.width;
    const y = Math.floor(index / 2) * rowHeight;
    return `<rect x="${x}" y="${y}" width="${format.width}" height="${headerHeight}" fill="#141b27"/>
      <text x="${x + 12}" y="${y + 23}" font-family="Arial, sans-serif" font-size="20" fill="#eef5ff">${label}</text>`;
  });
  writeFileSync(header, renderPng(compositeSvg(width, height, marks.join(''))));
  const video = join(blind, 'comparison.mp4');
  const filters = labels.map((_, index) =>
    `[${index}:v]setpts=PTS-STARTPTS,pad=${format.width}:${rowHeight}:0:${headerHeight}[v${index}]`);
  filters.push('[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0:shortest=1[grid]',
    '[grid][4:v]overlay=0:0:repeatlast=1[video]');
  await encode([...labels.flatMap(label => ['-i', join(blind, `${label}.mp4`)]), '-i', header,
    '-filter_complex_threads', '2', '-filter_complex', filters.join(';'), '-map', '[video]'],
  video, 'Encoding synchronized comparison');
  return verify(video, width, height);
}

function assignment() {
  const shuffled = [...arms];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return Object.fromEntries(labels.map((label, index) => [label, shuffled[index]]));
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

async function main(runs, destination) {
  for (const arm of arms) {
    if (!existsSync(filmEntry(runs, arm))) throw new Error(`Missing frozen entry point for ${arm.model}/${arm.method}`);
  }
  mkdirSync(destination, { recursive: true });
  const output = realpathSync(destination);
  const blindPath = join(output, 'blind');
  const keyPath = join(output, 'blind-key.json');
  const verificationPath = join(output, 'verification.json');
  if ([blindPath, keyPath, verificationPath].some(existsSync)) {
    throw new Error('Use an output directory without previous blind media, key, or verification');
  }
  const stage = mkdtempSync(join(output, '.paper-whale-media-'));
  try {
    const blind = join(stage, 'blind');
    mkdirSync(blind);
    const key = assignment();
    const results = await Promise.allSettled(labels.map(async label => {
      try {
        return await renderFilm(runs, key[label], label, stage, blind);
      } catch (error) {
        const { model, method } = key[label];
        const message = `${model}/${method}: ${error.message}`;
        console.error(message);
        throw new Error(message, { cause: error });
      }
    }));
    const errors = results.flatMap(result => result.status === 'rejected' ? [result.reason.message] : []);
    if (errors.length) throw new AggregateError(errors, 'Film render failed; no blind package was published');
    const films = Object.fromEntries(labels.map((label, index) => [label, results[index].value]));
    const comparison = await compare(stage, blind);
    writeJson(keyPath, key);
    writeJson(verificationPath, { films, comparison, contactFrameIndices: samples });
    renameSync(blind, blindPath);
    console.log(blindPath);
  } finally {
    const actualStage = realpathSync(stage);
    if (actualStage !== stage || dirname(actualStage) !== output || !basename(actualStage).startsWith('.paper-whale-media-')) {
      throw new Error(`Media staging cleanup guard rejected ${actualStage}`);
    }
    rmSync(actualStage, { recursive: true });
  }
}

const args = process.argv.slice(2);
if (args[0] === '--rasterize' && args.length === 5) {
  await rasterize(...args.slice(1));
} else if (args.length === 2) {
  await main(resolve(args[0]), resolve(args[1]));
} else {
  throw new Error('Usage: node media.mjs <frozen-runs-directory> <output-directory>');
}
