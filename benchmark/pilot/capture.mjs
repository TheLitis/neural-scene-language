import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';
import { compile } from '../../src/compiler.mjs';
import { renderSvg } from '../../src/render.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const width = 320, height = 180, fps = 20, duration = 3;
const methods = ['nsl', 'svg', 'gsap', 'canvas', 'd3'];
const stages = ['base', 'edited'];
const library = {
  gsap: join(here, 'node_modules', 'gsap', 'dist', 'gsap.min.js'),
  d3: join(here, 'node_modules', 'd3', 'dist', 'd3.min.js'),
};

export async function launchBrowser() {
  const candidates = [
    process.env.NSL_PILOT_CHROME,
    process.env.ProgramFiles && join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && join(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', chromium.executablePath(),
  ];
  const executablePath = candidates.find(path => path && existsSync(path));
  if (!executablePath) throw new Error('Set NSL_PILOT_CHROME to a Chromium browser executable.');
  return chromium.launch({
    executablePath, headless: true,
    args: ['--disable-background-networking', '--force-color-profile=srgb', '--hide-scrollbars'],
  });
}

// This function runs inside a fresh, offline browser page for each submission.
function preparePage({ source, method, width, height }) {
  const body = document.body;
  const makeSvg = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    body.replaceChildren(svg);
    return svg;
  };
  const mountSvg = text => {
    const xml = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (xml.querySelector('parsererror') || xml.documentElement.localName !== 'svg')
      throw new Error('Invalid SVG document');
    const svg = document.importNode(xml.documentElement, true);
    body.replaceChildren(svg);
    return svg;
  };
  if (method === 'nsl') {
    window.sample = (_time, markup) => mountSvg(markup);
  } else if (method === 'svg') {
    const svg = mountSvg(source);
    svg.pauseAnimations();
    window.sample = t => svg.setCurrentTime(t);
  } else if (method === 'gsap') {
    const build = new Function(source + '\nreturn build;')();
    const timeline = build(makeSvg(), window.gsap);
    if (typeof timeline?.time !== 'function') throw new Error('build did not return a timeline');
    timeline.pause();
    window.sample = t => timeline.time(t, false);
  } else if (method === 'canvas') {
    const draw = new Function(source + '\nreturn draw;')();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    body.replaceChildren(canvas);
    const ctx = canvas.getContext('2d');
    window.sample = t => {
      ctx.reset();
      draw(ctx, t);
    };
  } else if (method === 'd3') {
    const draw = new Function(source + '\nreturn draw;')();
    window.sample = t => draw(makeSvg(), window.d3, t);
  }
}

function decodeScreenshot(png) {
  const decoded = PNG.sync.read(png);
  if (decoded.width !== width || decoded.height !== height) throw new Error('Unexpected screenshot size');
  const rgb = Buffer.allocUnsafe(width * height * 3);
  const rgba = decoded.data;
  for (let src = 0, dest = 0; src < rgba.length; src += 4) {
    rgb[dest++] = rgba[src];
    rgb[dest++] = rgba[src + 1];
    rgb[dest++] = rgba[src + 2];
  }
  return rgb;
}

export async function captureSource(browser, source, method) {
  const scene = method === 'nsl' ? compile(source) : null;
  if (scene && (scene.width !== width || scene.height !== height || scene.fps !== fps || scene.duration !== duration))
    throw new Error('NSL scene header must specify 320x180, 3 seconds, 20 fps');
  const context = await browser.newContext({
    viewport: { width, height }, offline: true, deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    await context.route('**/*', route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<!doctype html><style>html,body{margin:0;padding:0;overflow:hidden}body>svg,body>canvas{display:block}</style>');
    if (library[method]) await page.addScriptTag({ content: await readFile(library[method], 'utf8') });
    await page.evaluate(preparePage, { source, method, width, height });
    const frames = [];
    const samples = new Map();
    for (let i = 0; i <= duration * fps; i++) {
      const time = i / fps;
      const markup = scene ? renderSvg(scene.frame(time)) : null;
      await page.evaluate(({ time, markup }) => { window.sample(time, markup); }, { time, markup });
      const rgb = decodeScreenshot(await page.screenshot({ type: 'png' }));
      if (errors.length) throw new Error(errors.join('\n'));
      if (i < duration * fps) frames.push(rgb);
      if (i % (fps / 2) === 0) samples.set(time, rgb);
    }
    return { frames, samples };
  } finally {
    await context.close();
  }
}

async function encodeMkv(frames, output) {
  await mkdir(dirname(output), { recursive: true });
  const staged = output + '.' + randomUUID() + '.mkv';
  try {
    const result = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo',
      '-pix_fmt', 'rgb24', '-video_size', width + 'x' + height, '-framerate', String(fps), '-i', 'pipe:0',
      '-an', '-c:v', 'ffv1', '-pix_fmt', 'bgr0', staged], { input: Buffer.concat(frames), windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr.toString());
    await rename(staged, output);
  } finally {
    await rm(staged, { force: true });
  }
}

async function generationFailure(dir, stage) {
  const receipt = join(dir, stage + '.usage.json');
  if (existsSync(receipt)) return JSON.parse(await readFile(receipt, 'utf8')).error;
  const baseReceipt = join(dir, 'base.usage.json');
  if (stage === 'edited' && existsSync(baseReceipt)) {
    const baseError = JSON.parse(await readFile(baseReceipt, 'utf8')).error;
    if (baseError) return 'Edit unavailable after base generation failure: ' + baseError;
  }
}

async function runCell(browser, task, method, stage, framesRoot) {
  const dir = join(here, 'runs', task.id, method);
  const submission = join(dir, stage + '.txt');
  const source = existsSync(submission) ? await readFile(submission, 'utf8') : null;
  const priorError = source === null ? await generationFailure(dir, stage) : null;
  if (source === null && !priorError) return false;
  const output = join(framesRoot, task.id, method, stage + '.mkv');
  const score = {
    case: task.id, method, stage, browser: browser.version(),
    sha256: source === null ? null : createHash('sha256').update(source).digest('hex'),
  };
  let captured;
  try {
    if (priorError) throw new Error(priorError);
    captured = await captureSource(browser, source, method);
  } catch (error) {
    score.status = 'error';
    score.error = error.message;
    const blank = Buffer.alloc(width * height * 3);
    const samples = new Map(Array.from({ length: 7 }, (_, i) => [i / 2, blank]));
    score.checks = task.score(samples, stage === 'edited').map(({ name }) => ({ name, pass: false }));
    await rm(output, { force: true });
  }
  // An encoder or verifier failure belongs to the harness and must not count against the model.
  if (captured) {
    score.checks = task.score(captured.samples, stage === 'edited');
    await encodeMkv(captured.frames, output);
    score.status = 'ok';
  }
  const scorePath = join(dir, stage + '.score.json');
  const staged = scorePath + '.' + randomUUID() + '.tmp';
  await writeFile(staged, JSON.stringify(score, null, 2) + '\n', 'utf8');
  await rename(staged, scorePath);
  console.log([task.id, method, stage, score.status, score.checks.filter(c => c.pass).length + '/' + score.checks.length].join(' '));
  return true;
}

async function main() {
  const { cases } = await import('./cases.mjs');
  const { values } = parseArgs({ options: {
    case: { type: 'string' }, method: { type: 'string' }, stage: { type: 'string' },
    watch: { type: 'boolean', default: false },
  } });
  const pick = (all, arg) => {
    if (!arg) return all;
    if (!all.includes(arg)) throw new Error('Unknown filter: ' + arg);
    return [arg];
  };
  const ids = pick(cases.map(task => task.id), values.case);
  const selectedMethods = pick(methods, values.method);
  const selectedStages = pick(stages, values.stage);
  const framesRoot = process.env.NSL_PILOT_FRAMES ?? join(tmpdir(), 'nsl-pilot-frames');
  const browser = await launchBrowser();
  try {
    let remaining = ids.flatMap(id => selectedMethods.flatMap(method => selectedStages.map(stage =>
      [cases.find(task => task.id === id), method, stage])));
    do {
      const waiting = [];
      for (const [task, method, stage] of remaining) {
        if (!(await runCell(browser, task, method, stage, framesRoot))) waiting.push([task, method, stage]);
      }
      remaining = waiting;
      if (remaining.length && values.watch) await sleep(2000);
    } while (remaining.length && values.watch);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
