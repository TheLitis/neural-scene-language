import { execFile } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { artifactTree, fileHash, hash } from './artifacts.mjs';
import { defaults as settings, format } from './retakes.mjs';

const script = fileURLToPath(import.meta.url);
const execute = promisify(execFile);
const arms = ['nsl', 'svg-js'];
const labels = ['A', 'B'];
const frameCount = format.fps * format.duration;
const headerHeight = 32;
const samples = [0.25, 0.90, 1.50, 1.65, 2.15, 2.60, 3.05, 3.20, 3.45, 4.10, 4.90, 5.70];
const actionTimes = [1.50, 1.65, 2.60, 3.05, 3.45, 4.10];
const nativeTime = 2.60;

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
    '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_trc', 'iec61966-2-1', '-color_primaries', 'bt709',
    '-movflags', '+faststart', video], context);
}

function sourceRecord(filename) {
  const submission = dirname(filename);
  if (basename(submission) !== 'submission') return { entrySha256: fileHash(filename) };
  const files = artifactTree(submission);
  const entrySha256 = files.find(file => file.path === basename(filename))?.sha256;
  if (!entrySha256) throw new Error(`Missing frozen entry ${filename}`);
  const sourceTreeSha256 = hash(JSON.stringify(files));
  const receiptPath = join(dirname(submission), 'receipt.json');
  if (existsSync(receiptPath)) {
    const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
    if (!receipt.passed || receipt.filmSha256 !== entrySha256 || receipt.sourceTreeSha256 !== sourceTreeSha256) {
      throw new Error(`Source differs from frozen receipt: ${filename}`);
    }
  }
  return { entrySha256, sourceTreeSha256 };
}

function assertUnchanged(filename, previous) {
  const current = sourceRecord(filename);
  if (current.entrySha256 !== previous.entrySha256 || current.sourceTreeSha256 !== previous.sourceTreeSha256) {
    throw new Error(`Source changed while rendering: ${filename}`);
  }
}

async function renderer(filename, arm) {
  const source = await import(pathToFileURL(filename).href);
  let svgAt;
  if (arm === 'nsl') {
    const scene = compileProject(source.makeProject({ ...settings }));
    for (const [field, expected] of Object.entries(format)) {
      if (scene[field] !== expected) throw new Error(`Expected ${field}=${expected}, received ${scene[field]}`);
    }
    svgAt = time => scene.svg(time);
  } else {
    const film = source.createFilm({ ...settings });
    svgAt = time => film.svg(time);
  }
  return time => {
    const svg = svgAt(time);
    if (typeof svg !== 'string') throw new TypeError(`Expected a complete SVG string at ${time}s`);
    const image = new Resvg(svg, { font: { loadSystemFonts: false }, background: '#000000' }).render();
    if (image.width !== format.width || image.height !== format.height) {
      throw new Error(`Rendered ${image.width}×${image.height} at ${time}s, expected ${format.width}×${format.height}`);
    }
    return image.asPng();
  };
}

function frameFile(directory, index) {
  return join(directory, `frame-${String(index).padStart(3, '0')}.png`);
}

async function rasterize(filename, arm, directory) {
  const render = await renderer(filename, arm);
  for (let index = 0; index < frameCount; index++) {
    const output = frameFile(directory, index);
    if (existsSync(output)) continue;
    const time = index / format.fps;
    process.stderr.write(`Frame ${index} at ${time}s\n`);
    const temporary = `${output}.tmp`;
    writeFileSync(temporary, render(time));
    renameSync(temporary, output);
  }
}

function canvas(width, height, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${content}</svg>`;
}

function panel(png, x, y, width, height) {
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/>`;
}

function contactSheet(frames, times, title, { width, height, columns }) {
  const gap = 12;
  const caption = 24;
  const marginTop = 42;
  const rows = Math.ceil(times.length / columns);
  const panels = times.map((time, index) => {
    const x = gap + (index % columns) * (width + gap);
    const y = marginTop + Math.floor(index / columns) * (height + caption + gap);
    return panel(frames.get(time), x, y, width, height) +
      `<text x="${x}" y="${y + height + 18}" fill="#b9c9de" font-size="16">${time.toFixed(2)} s</text>`;
  });
  return renderPng(canvas(columns * (width + gap) + gap, marginTop + rows * (height + caption + gap),
    `<rect width="100%" height="100%" fill="#141b27"/><g font-family="Arial, sans-serif">
      <text x="${gap}" y="29" fill="#eef5ff" font-size="23">${title}</text>${panels.join('')}</g>`));
}

function inspectionCrop(filename) {
  if (!filename) return null;
  const { time, x, y, width, height } = JSON.parse(readFileSync(filename, 'utf8'));
  if (!Number.isFinite(time) || time < 0 || time >= format.duration ||
      ![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 ||
      width <= 0 || height <= 0 || x + width > format.width || y + height > format.height) {
    throw new Error('Crop requires time in the film and integer pixel bounds within 768 × 432');
  }
  return { time, x, y, width, height };
}

async function preview(filename, arm, directory, title, crop, receipt, nativeOnly) {
  const before = sourceRecord(filename);
  const render = await renderer(filename, arm);
  if (nativeOnly) {
    writeFileSync(join(directory, 'native.png'), render(nativeTime));
    assertUnchanged(filename, before);
    return;
  }
  const frames = new Map(samples.map(time => [time, render(time)]));
  const contact = { width: format.width / 2, height: format.height / 2, columns: 3 };
  writeFileSync(join(directory, 'contact.png'), contactSheet(frames, samples, title, contact));
  writeFileSync(join(directory, 'native.png'), frames.get(nativeTime));
  if (!receipt) {
    const strip = { width: format.width, height: format.height, columns: 2 };
    writeFileSync(join(directory, 'action.png'), contactSheet(frames, actionTimes, `${title} — Action`, strip));
    const sharedTimes = samples.filter(time => Number.isInteger(time * format.fps));
    writeJson(join(directory, 'samples.json'), {
      playbackChecks: sharedTimes.map(time => ({
        time,
        frameIndex: time * format.fps,
        exactMatch: frames.get(time).equals(readFileSync(frameFile(directory, time * format.fps))),
      })),
    });
  }
  if (crop) {
    const { time, x, y, width, height } = crop;
    const fullFrame = frames.get(time) ?? render(time);
    const image = canvas(width, height, panel(fullFrame, -x, -y, format.width, format.height));
    writeFileSync(join(directory, 'crop.png'), renderPng(image));
  }
  assertUnchanged(filename, before);
  if (receipt) writeJson(join(directory, 'review.json'), {
    ...before, format, settings, contactTimes: samples, nativeTime, crop,
  });
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

async function verify(video, width, height) {
  const label = basename(video);
  const probe = await command('ffprobe', ['-v', 'error', '-count_frames', '-show_frames', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,duration,nb_read_frames,time_base:frame=best_effort_timestamp',
    '-of', 'json', video], `Probing ${label}`);
  const { streams, frames } = JSON.parse(probe.toString());
  const [stream] = streams;
  if (streams.length !== 1 || stream.codec_type !== 'video' || stream.width !== width || stream.height !== height ||
      stream.avg_frame_rate !== `${format.fps}/1` || +stream.duration !== format.duration ||
      +stream.nb_read_frames !== frameCount) {
    throw new Error(`${label} has unexpected decoded video properties: ${probe}`);
  }
  const [timeNumerator, timeDenominator] = stream.time_base.split('/').map(Number);
  if (frames.length !== frameCount || !frames.every(({ best_effort_timestamp }, index) =>
    best_effort_timestamp * timeNumerator * format.fps === index * timeDenominator)) {
    throw new Error(`${label} has unexpected frame timestamps`);
  }
  const inspectWidth = 64;
  const inspectHeight = 36;
  const decoded = await ffmpeg(['-xerror', '-i', video, '-vf', `scale=${inspectWidth}:${inspectHeight}`,
    '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo', 'pipe:1'], `Decoding ${label}`);
  const frameBytes = inspectWidth * inspectHeight * 3;
  if (decoded.length !== frameBytes * frameCount) throw new Error(`${label} decoded to an unexpected byte count`);
  const flatFrameIndices = [];
  const nearBlackFrameIndices = [];
  let changedFramePairs = 0;
  let minMeanLuma = 255;
  let maxMeanLuma = 0;
  for (let index = 0; index < frameCount; index++) {
    const start = index * frameBytes;
    const frame = decoded.subarray(start, start + frameBytes);
    if (index && !frame.equals(decoded.subarray(start - frameBytes, start))) changedFramePairs++;
    let hasContrast = false;
    let totalLuma = 0;
    for (let offset = 0; offset < frameBytes; offset += 3) {
      const red = frame[offset];
      const green = frame[offset + 1];
      const blue = frame[offset + 2];
      totalLuma += (0.2126 * red) + (0.7152 * green) + (0.0722 * blue);
      if (Math.abs(red - frame[0]) > 4 || Math.abs(green - frame[1]) > 4 || Math.abs(blue - frame[2]) > 4) {
        hasContrast = true;
      }
    }
    const meanLuma = totalLuma / (inspectWidth * inspectHeight);
    minMeanLuma = Math.min(minMeanLuma, meanLuma);
    maxMeanLuma = Math.max(maxMeanLuma, meanLuma);
    if (meanLuma < 6) nearBlackFrameIndices.push(index);
    if (!hasContrast) flatFrameIndices.push(index);
  }
  return { width, height, fps: format.fps, duration: format.duration, decodedFrames: frameCount, uniformTimeline: true,
    flatFrameIndices, nearBlackFrameIndices, changedFramePairs,
    meanLumaRange: [minMeanLuma, maxMeanLuma].map(value => Number(value.toFixed(2))) };
}

async function retryWorker(args, context) {
  try {
    return await command(process.execPath, [script, ...args], context);
  } catch (error) {
    console.error(`${error.message}\nRetrying ${context.toLowerCase()}`);
    return command(process.execPath, [script, ...args], `${context} (retry)`);
  }
}

function comparisonHeader(stage) {
  const width = format.width * labels.length;
  const header = join(stage, 'header.png');
  const marks = labels.map((label, index) => {
    const x = index * format.width;
    return `<rect x="${x}" width="${format.width}" height="${headerHeight}" fill="#141b27"/>
      <text x="${x + 12}" y="23" font-family="Arial, sans-serif" font-size="20" fill="#eef5ff">${label}</text>`;
  });
  writeFileSync(header, renderPng(canvas(width, headerHeight, marks.join(''))));
  return header;
}

async function compare(stage, blind) {
  const width = format.width * labels.length;
  const height = format.height + headerHeight;
  const header = comparisonHeader(stage);
  const video = join(blind, 'comparison.mp4');
  const filters = labels.map((_, index) =>
    `[${index}:v]setpts=PTS-STARTPTS,pad=${format.width}:${height}:0:${headerHeight}[v${index}]`);
  filters.push('[v0][v1]hstack=inputs=2:shortest=1[grid]', '[grid][2:v]overlay=0:0:repeatlast=1[video]');
  await encode([...labels.flatMap(label => ['-i', join(blind, `${label}.mp4`)]), '-i', header,
    '-filter_complex_threads', '2', '-filter_complex', filters.join(';'), '-map', '[video]'],
  video, 'Encoding synchronized comparison');
  return verify(video, width, height);
}

async function withStaging(parent, callback) {
  const output = realpathSync(parent);
  const stage = mkdtempSync(join(output, '.glasshouse-media-'));
  try {
    return await callback(stage);
  } finally {
    const actualStage = realpathSync(stage);
    if (actualStage !== stage || dirname(actualStage) !== output || !basename(actualStage).startsWith('.glasshouse-media-')) {
      throw new Error(`Media staging cleanup guard rejected ${actualStage}`);
    }
    rmSync(actualStage, { recursive: true });
  }
}

async function review(filename, arm, output, crop) {
  if (existsSync(output)) throw new Error('Review output must be a new directory');
  mkdirSync(dirname(output), { recursive: true });
  await withStaging(dirname(output), async stage => {
    const temporary = join(stage, 'review');
    mkdirSync(temporary);
    const args = ['--preview-worker', '--source', filename, '--arm', arm, '--output', temporary];
    if (crop) args.push('--crop', crop);
    await retryWorker(args, 'Rendering review images');
    renameSync(temporary, output);
  });
  console.log(output);
}

function filmEntry(runs, arm, phase) {
  return join(runs, arm, phase, 'submission', 'film.mjs');
}

function workerArgs(source, arm, output) {
  return ['--source', source, '--arm', arm, '--output', output];
}

async function renderFilm(runs, arm, label, stage, blind, retake) {
  const filename = filmEntry(runs, arm, 'final');
  const draft = filmEntry(runs, arm, 'draft');
  const sources = { draft: sourceRecord(draft), final: sourceRecord(filename) };
  const workspace = join(stage, label);
  mkdirSync(workspace);
  const args = workerArgs(filename, arm, workspace);
  console.log(`Rendering film ${label}`);
  await retryWorker(['--raster-worker', ...args], `Rasterizing film ${label}`);
  const video = join(blind, `${label}.mp4`);
  await encode(['-framerate', String(format.fps), '-i', join(workspace, 'frame-%03d.png'),
    '-vf', 'scale=out_color_matrix=bt709'], video, `Encoding film ${label}`);
  const result = await verify(video, format.width, format.height);
  await retryWorker(['--preview-worker', '--label', label, ...args], `Rendering board ${label}`);
  const { playbackChecks } = JSON.parse(readFileSync(join(workspace, 'samples.json'), 'utf8'));
  copyFileSync(join(workspace, 'contact.png'), join(blind, `${label}-contact.png`));
  copyFileSync(join(workspace, 'native.png'), join(blind, `${label}-native.png`));
  copyFileSync(join(workspace, 'action.png'), join(blind, `${label}-action.png`));
  copyFileSync(join(workspace, 'native.png'), join(retake, `${arm}-final.png`));
  await retryWorker(['--preview-worker', '--native-only', ...workerArgs(draft, arm, workspace)],
    `Rendering draft still for film ${label}`);
  copyFileSync(join(workspace, 'native.png'), join(retake, `${arm}-draft.png`));
  assertUnchanged(filename, sources.final);
  assertUnchanged(draft, sources.draft);
  console.log(`Decoded and sampled film ${label}`);
  return { video: { ...result, playbackChecks }, sources };
}

function playback() {
  const sampleOptions = samples.map(time =>
    `<option value="${time}">${time.toFixed(2)} s</option>`).join('\n      ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Glasshouse Light</title>
<style>
  :root { color-scheme: dark; font-family: system-ui, sans-serif; background: #0c1118; color: #eef5ff; }
  body { margin: 0; }
  main { max-width: 100rem; margin-inline: auto; padding: 1.25rem clamp(1rem, 3vw, 2rem) 2rem; }
  h1 { margin: 0 0 1rem; font-size: 1.55rem; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin-bottom: .75rem; }
  button, select { font: inherit; border-radius: .45rem; border: 1px solid #617088; padding: .5rem .75rem; }
  button { background: #172332; color: inherit; cursor: pointer; }
  button[aria-pressed="true"] { background: #dae8f7; color: #0c1118; }
  :focus-visible { outline: 2px solid #ffcb82; outline-offset: 3px; }
  label { margin-left: .4rem; }
  video { display: block; width: 100%; background: black; border-radius: .35rem; }
  video[data-view="A"], video[data-view="B"] { max-width: 768px; }
  .boards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 29.5rem), 1fr)); gap: 1rem; margin-top: 1.1rem; }
  figure { margin: 0; }
  img { width: 100%; height: auto; display: block; }
  figcaption { margin-top: .5rem; }
  a { color: #d3e6ff; }
</style>
</head>
<body>
<main>
  <h1>Glasshouse Light</h1>
  <div class="controls">
    <button type="button" data-view="side-by-side" data-file="comparison.mp4" aria-pressed="true">Side by side</button>
    <button type="button" data-view="A" data-file="A.mp4" aria-pressed="false">A</button>
    <button type="button" data-view="B" data-file="B.mp4" aria-pressed="false">B</button>
    <label for="sample">Jump to time</label>
    <select id="sample">
      <option value="">Select</option>
      ${sampleOptions}
    </select>
  </div>
  <video src="comparison.mp4" data-view="side-by-side" controls playsinline preload="auto"
    aria-label="Synchronized playback of films A and B"></video>
  <div class="boards">
    ${labels.map(label => `<figure>
      <a href="${label}-contact.png"><img src="${label}-contact.png" alt="Contact sheet for film ${label}" width="1200" height="1050"></a>
      <figcaption><a href="${label}-action.png">Action strip</a> · <a href="${label}-native.png">Frame at 2.60 s</a></figcaption>
    </figure>`).join('\n    ')}
  </div>
</main>
<script>
  const video = document.querySelector('video');
  const tabs = [...document.querySelectorAll('button[data-view]')];
  const sample = document.querySelector('#sample');
  let resume = null;
  video.addEventListener('loadedmetadata', () => {
    if (!resume) return;
    const { time, wasPlaying } = resume;
    resume = null;
    video.currentTime = Math.min(time, video.duration);
    if (wasPlaying) video.play().catch(() => {});
  });
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      const { view, file } = tab.dataset;
      if (view === video.dataset.view) return;
      resume ??= { time: video.currentTime, wasPlaying: !video.paused && !video.ended };
      video.dataset.view = view;
      video.setAttribute('aria-label', view === 'side-by-side' ?
        'Synchronized playback of films A and B' : 'Playback of film ' + view);
      for (const other of tabs) other.setAttribute('aria-pressed', String(other === tab));
      video.src = file;
    });
  }
  sample.addEventListener('change', () => {
    if (!sample.value) return;
    const time = Number(sample.value);
    if (resume) resume.time = time;
    else video.currentTime = time;
    sample.value = '';
  });
</script>
</body>
</html>`;
}

async function publish(runs, destination) {
  for (const arm of arms) {
    for (const phase of ['draft', 'final']) {
      if (!existsSync(filmEntry(runs, arm, phase))) throw new Error(`Missing frozen entry for ${arm}/${phase}`);
    }
  }
  mkdirSync(destination, { recursive: true });
  const names = ['blind-key.json', 'retake-stills', 'blind'];
  if (names.some(name => existsSync(join(destination, name)))) {
    throw new Error('The output directory already contains part of a media package');
  }
  await withStaging(destination, async stage => {
    const blind = join(stage, 'blind');
    const retake = join(stage, 'retake-stills');
    mkdirSync(blind);
    mkdirSync(retake);
    const orderedArms = [...arms];
    if (randomInt(2)) orderedArms.reverse();
    const results = await Promise.allSettled(labels.map((label, index) =>
      renderFilm(runs, orderedArms[index], label, stage, blind, retake)));
    const errors = results.flatMap(result => result.status === 'rejected' ? [result.reason] : []);
    if (errors.length) throw new AggregateError(errors, 'Film render failed; no blind package was published');
    const comparison = await compare(stage, blind);
    const key = Object.fromEntries(labels.map((label, index) => [label, {
      arm: orderedArms[index], sources: results[index].value.sources,
    }]));
    const films = Object.fromEntries(labels.map((label, index) => [label, results[index].value.video]));
    writeJson(join(stage, 'blind-key.json'), key);
    writeJson(join(blind, 'verification.json'), {
      format, settings, films, comparison, contactTimes: samples, actionTimes, nativeTime,
      videoTime: 'Frame index divided by 24, starting at index 0',
    });
    writeJson(join(retake, 'still-time.json'), { format, settings, nativeTime });
    writeFileSync(join(blind, 'index.html'), playback());
    const moved = [];
    try {
      for (const name of names) {
        renameSync(join(stage, name), join(destination, name));
        moved.push(name);
      }
    } catch (error) {
      for (const name of moved.reverse()) renameSync(join(destination, name), join(stage, name));
      throw error;
    }
  });
  console.log(join(destination, 'blind'));
}

const { values } = parseArgs({ options: {
  arm: { type: 'string' },
  source: { type: 'string' },
  output: { type: 'string' },
  crop: { type: 'string' },
  runs: { type: 'string' },
  label: { type: 'string' },
  'raster-worker': { type: 'boolean' },
  'preview-worker': { type: 'boolean' },
  'native-only': { type: 'boolean' },
} });
if (!values.output) throw new Error('Specify --output');
if (values.runs) {
  await publish(resolve(values.runs), resolve(values.output));
} else if (values.source && arms.includes(values.arm)) {
  const source = resolve(values.source);
  const output = resolve(values.output);
  const crop = values.crop && resolve(values.crop);
  if (values['raster-worker']) {
    await rasterize(source, values.arm, output);
  } else if (values['preview-worker']) {
    if (values.label && !labels.includes(values.label)) throw new Error('Unknown anonymous label');
    const title = values.label ? `Film ${values.label}` : 'Glasshouse Light';
    await preview(source, values.arm, output, title, inspectionCrop(crop), !values.label, values['native-only']);
  } else {
    await review(source, values.arm, output, crop);
  }
} else {
  throw new Error('Usage: node media.mjs --arm <nsl|svg-js> --source film.mjs --output NEW_DIRECTORY [--crop crop.json]\n' +
    '       node media.mjs --runs RUNS_DIRECTORY --output STUDY_DIRECTORY');
}
