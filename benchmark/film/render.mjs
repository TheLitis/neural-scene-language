import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { compile } from '../../src/compiler.mjs';
import { renderSvg } from '../../src/render.mjs';
import { launchBrowser } from '../pilot/capture.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const width = 960, height = 540, fps = 24, seconds = 6, shots = 4;
const media = join(root, 'media');
const { values } = parseArgs({ options: {
  method: { type:'string' }, shot: { type:'string' }, preview: { type:'string' },
} });
const methods = values.method ? [values.method] : ['nsl','svg'];
if (methods.some(method => !['nsl','svg'].includes(method))) throw new Error('Choose --method nsl or svg');
const shot = Number(values.shot);
if (values.shot && (!Number.isInteger(shot) || shot < 1 || shot > shots)) throw new Error('Invalid shot');
const preview = values.preview === undefined ? undefined : Number(values.preview);
if (preview !== undefined && (!values.shot || !values.method || !Number.isFinite(preview) || preview < 0 || preview > seconds)) {
  throw new Error('Preview requires a method, a shot and local time within the shot');
}
if (preview === undefined && values.shot) throw new Error('Use --shot only with --preview');

async function loadShot(browser, method, shot) {
  const extension = method === 'nsl' ? '.nsl' : '.svg';
  const source = await readFile(join(root, method, 'shot-' + shot + extension), 'utf8');
  const context = await browser.newContext({
    viewport:{width,height}, offline:true, deviceScaleFactor:1, serviceWorkers:'block',
  });
  try {
    await context.route(/^https?:/, route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let seek;
    if (method === 'nsl') {
      const scene = compile(source);
      if (scene.width !== width || scene.height !== height || scene.duration !== seconds || scene.fps !== fps) {
        throw new Error('Shot must be 960×540, 6 seconds at 24 fps');
      }
      await page.setContent('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#000}svg{display:block}</style>');
      seek = time => page.evaluate(svg => { document.body.innerHTML = svg; }, renderSvg(scene.frame(time)));
    } else {
      const uri = 'data:image/svg+xml;base64,' + Buffer.from(source).toString('base64');
      await page.goto(uri, { waitUntil:'load' });
      await page.evaluate(({width,height}) => {
        const svg = document.documentElement;
        if (!(svg instanceof SVGSVGElement) || svg.width.baseVal.value !== width || svg.height.baseVal.value !== height) {
          throw new Error('Expected root SVG 960×540');
        }
        svg.pauseAnimations();
      }, {width,height});
      seek = time => page.evaluate(time => {
        const svg = document.documentElement;
        if (typeof window.renderFrame === 'function') window.renderFrame(time);
        svg.setCurrentTime(time);
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = time * 1000;
        }
      }, time);
    }
    return {
      async frame(time) {
        await seek(time);
        const image = await page.screenshot({ type:'png' });
        if (errors.length) throw new Error(errors.join('\n'));
        return image;
      },
      close: () => context.close(),
    };
  } catch (error) {
    await context.close();
    throw error;
  }
}

function ffmpeg(args) {
  return execFileSync('ffmpeg', ['-nostdin','-v','error',...args], {encoding:'utf8', windowsHide:true});
}

async function capture(browser, method, shot, folder) {
  const clip = await loadShot(browser, method, shot);
  try {
    if (preview !== undefined) {
      const path = join(folder, `${method}-shot-${shot}.png`);
      await writeFile(path, await clip.frame(preview));
      console.log(path);
      return;
    }
    for (let i = 0; i < fps * seconds; i++) {
      const number = (shot - 1) * fps * seconds + i;
      await writeFile(join(folder, String(number).padStart(6,'0') + '.png'), await clip.frame(i / fps));
    }
    console.log(`${method} shot ${shot}: ${fps * seconds} frames`);
  } finally { await clip.close(); }
}

const browser = await launchBrowser();
try {
  if (preview !== undefined) {
    await capture(browser, methods[0], shot, await mkdtemp(join(tmpdir(),'nsl-film-preview-')));
  } else {
    await mkdir(media, {recursive:true});
    const stage = await mkdtemp(join(tmpdir(),'nsl-film-render-'));
    try {
      for (const method of methods) {
        const folder = join(stage, method);
        await mkdir(folder);
        const captures = await Promise.allSettled(
          Array.from({length:shots}, (_, i) => capture(browser, method, i + 1, folder)),
        );
        const failures = captures.flatMap((result, i) =>
          result.status === 'rejected' ? [new Error(`${method} shot ${i + 1}`, {cause:result.reason})] : []);
        if (failures.length) throw new AggregateError(failures, 'Film capture failed');
        const target = join(media, method + '-silent.mp4');
        ffmpeg(['-y','-framerate',String(fps),'-i',join(folder,'%06d.png'),
          '-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-an',target]);
        console.log(target);
      }
    } finally { await rm(stage, {recursive:true, force:true}); }
  }
} finally { await browser.close(); }
