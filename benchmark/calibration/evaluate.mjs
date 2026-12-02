import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { launchBrowser } from '../pilot/capture.mjs';
import { renderSvg } from '../../src/render.mjs';

const require = createRequire(new URL('../pilot/package.json', import.meta.url));
const { PNG } = require('pngjs');
const geometryTolerance = 0.025;
const edgeColorTolerance = 16;
const flatColorTolerance = 2;
const numericFields = {
  rect: ['x', 'y', 'w', 'h'],
  circle: ['x', 'y', 'r'],
  path: ['x', 'y'],
};

function interpolate(value, time) {
  if (!Array.isArray(value)) return value;
  const first = value[0];
  if (time <= first[0]) return first[1];
  for (let i = 1; i < value.length; i++) {
    const [rightTime, right] = value[i];
    if (time <= rightTime) {
      const [leftTime, left] = value[i - 1];
      return left + (right - left) * ((time - leftTime) / (rightTime - leftTime));
    }
  }
  return value.at(-1)[1];
}

export function referenceFrame(world, time) {
  const { width, height, bg, shapes } = world;
  return { width, height, bg, time, shapes: shapes.map(shape => {
    const resolved = { ...shape };
    for (const field of numericFields[shape.type]) {
      resolved[field] = interpolate(shape[field] ?? 0, time);
    }
    return resolved;
  }) };
}

// Keep the reference scene serialization independent of the product renderer.
function referenceSvg(frame) {
  const { width, height, bg, shapes } = frame;
  const shapesSvg = shapes.map(shape => {
    const { type, x, y, fill } = shape;
    if (type === 'rect') return `<rect x="${x}" y="${y}" width="${shape.w}" height="${shape.h}" fill="${fill}"/>`;
    if (type === 'circle') return `<circle cx="${x}" cy="${y}" r="${shape.r}" fill="${fill}"/>`;
    return `<path d="${shape.d}" transform="translate(${x} ${y})" fill="${fill}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${bg}"/>${shapesSvg}</svg>`;
}

function evaluationTimes(world, times) {
  const pixels = new Set([0, world.duration / 2, world.duration, ...times]);
  const geometry = new Set(pixels);
  for (const shape of world.shapes) {
    for (const field of numericFields[shape.type]) {
      const keys = shape[field];
      if (!Array.isArray(keys)) continue;
      for (let i = 0; i < keys.length; i++) {
        const [time] = keys[i];
        geometry.add(time);
        if (i > 0) geometry.add((keys[i - 1][0] + time) / 2);
      }
    }
  }
  const byTime = (a, b) => a - b;
  return { pixels: [...pixels].sort(byTime), geometry: [...geometry].sort(byTime) };
}

function pathTokens(path) {
  return (path?.match(/[+-]?(?:\d*\.\d+|\d+\.?)(?:e[+-]?\d+)?|[a-z]/gi) ?? [])
    .map(token => /^[a-z]$/i.test(token) ? token === 'z' ? 'Z' : token : Number(token));
}

function samePath(a, b) {
  const left = pathTokens(a), right = pathTokens(b);
  return left.length === right.length && left.every((value, i) =>
    typeof value === 'string' ? value === right[i] : near(value, right[i]));
}

function near(a, b) {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= geometryTolerance;
}

function closeColor(actual, expected) {
  return actual?.toUpperCase() === expected.toUpperCase();
}

function geometryFailures(actual, expected) {
  const results = [];
  const byId = new Map(actual.map(shape => [shape.id, shape]));
  for (const desired of expected.shapes) {
    const made = byId.get(desired.id);
    const key = `t=${expected.time}, ${desired.id}`;
    if (!made || made.error || made.type !== desired.type) {
      results.push(`${key}: ${made?.error ?? `expected a ${desired.type} with this ID`}`);
      continue;
    }
    if (!closeColor(made.fill, desired.fill)) results.push(`${key}: fill ${made.fill} ≠ ${desired.fill}`);
    // Visible stacking is checked from pixels, so ordering of nonoverlapping
    // objects does not penalize an otherwise equivalent result.
    for (const field of numericFields[desired.type]) {
      if (!near(made[field], desired[field])) {
        results.push(`${key}.${field}: ${made[field]} ≠ ${desired[field]}`);
      }
    }
    if (desired.type === 'path' && !samePath(made.d, desired.d)) results.push(`${key}: path geometry differs`);
  }
  return results;
}

async function openPage(browser, width, height) {
  const context = await browser.newContext({
    viewport: { width, height }, offline: true, deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    await context.route('**/*', route => route.abort());
    const page = await context.newPage();
    await page.setContent('<!doctype html><style>html,body{margin:0;padding:0;overflow:hidden}body>svg{display:block}</style>');
    return { context, page };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function displaySvg(page, markup) {
  await page.evaluate(svg => { document.body.innerHTML = svg; }, markup);
}

function initializeGsap({ source, width, height }) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  document.body.replaceChildren(svg);
  const build = new Function(source + '\nreturn build;')();
  const timeline = build(svg, window.gsap);
  if (typeof timeline?.time !== 'function' || typeof timeline?.pause !== 'function') {
    throw new Error('build(svg, gsap) must return a GSAP timeline');
  }
  timeline.pause();
  window.calibrationSeek = t => timeline.time(t, false);
  window.calibrationGeometry = ids => ids.map(id => {
    const targets = svg.querySelectorAll('[id="' + CSS.escape(id) + '"]');
    const shape = targets[0];
    if (targets.length !== 1 || !(shape instanceof SVGGeometryElement)) {
      return { id, error: 'expected exactly one SVG figure with this ID' };
    }
    const style = getComputedStyle(shape);
    const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(style.fill);
    if (!channels || Number(style.fillOpacity) !== 1 || style.visibility !== 'visible') {
      return { id, error: 'expected a visible solid opaque fill' };
    }
    for (let node = shape; node instanceof SVGElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (Number(style.opacity) !== 1 || style.display === 'none') {
        return { id, error: 'expected a visible figure with opacity 1' };
      }
    }
    const fill = '#' + channels.slice(1).map(ch => Number(ch).toString(16).padStart(2, '0')).join('');
    const type = shape.localName;
    const matrix = shape.getScreenCTM();
    const { x, y, width, height } = shape.getBBox();
    if (!matrix || Math.abs(matrix.b) > 1e-8 || Math.abs(matrix.c) > 1e-8 || matrix.a <= 0 || matrix.d <= 0) {
      return { id, error: 'expected position represented by an axis-aligned SVG transform' };
    }
    const { a, d, e, f } = matrix;
    const w = width * a, h = height * d;
    const base = { type, id, fill };
    if (type === 'rect') return { ...base, x: x * a + e, y: y * d + f, w, h };
    if (type === 'circle') {
      if (Math.abs(w - h) > 0.05) return { id, error: 'expected a circle after SVG transforms' };
      return { ...base, x: (x + width / 2) * a + e, y: (y + height / 2) * d + f, r: w / 2 };
    }
    if (type === 'path' && a === 1 && d === 1) return { ...base, x: e, y: f, d: shape.getAttribute('d') };
    return { id, error: 'expected a rect, circle or translated path' };
  });
}

function channelDelta(a, i, b, j) {
  return Math.max(Math.abs(a[i] - b[j]), Math.abs(a[i + 1] - b[j + 1]),
    Math.abs(a[i + 2] - b[j + 2]), Math.abs(a[i + 3] - b[j + 3]));
}

function differentPixels(actual, expected) {
  const { width, height, data } = expected;
  if (actual.width !== width || actual.height !== height) throw new Error('Unexpected image dimensions');
  let interior = 0, edge = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const delta = channelDelta(actual.data, i, data, i);
      if (delta <= flatColorTolerance) continue;
      const neighbors = [x > 0 ? i - 4 : i, x < width - 1 ? i + 4 : i,
        y > 0 ? i - width * 4 : i, y < height - 1 ? i + width * 4 : i];
      const flat = neighbors.every(j => channelDelta(data, i, data, j) <= flatColorTolerance);
      if (flat) interior++;
      else if (delta > edgeColorTolerance) edge++;
    }
  }
  return { interior, edge, allowedEdge: Math.max(8, Math.floor(width * height * 0.00015)) };
}

export async function createEvaluator() {
  const gsap = await readFile(require.resolve('gsap/dist/gsap.min.js'), 'utf8');
  const browser = await launchBrowser();
  const cache = new WeakMap();
  const metadata = { browser: browser.version(), geometryTolerance, edgeColorTolerance, flatColorTolerance };

  function referenceImages(world, times) {
    if (!cache.has(world)) cache.set(world, new Map());
    const schedules = cache.get(world);
    const key = times.join(',');
    if (!schedules.has(key)) {
      schedules.set(key, (async () => {
        const { context, page } = await openPage(browser, world.width, world.height);
        try {
          const images = new Map();
          for (const time of times) {
            await displaySvg(page, referenceSvg(referenceFrame(world, time)));
            images.set(time, await page.screenshot());
          }
          return images;
        } finally {
          await context.close();
        }
      })().catch(error => {
        schedules.delete(key);
        throw error;
      }));
    }
    return schedules.get(key);
  }

  async function inspect(method, source, world, times, verify) {
    const expectedIds = world.shapes.map(shape => shape.id);
    const required = verify ? evaluationTimes(world, times) : { pixels: times, geometry: [] };
    const failures = [];
    const frames = new Map();
    if (method !== 'gsap') {
      const { compileFor } = await import('./controls.mjs');
      try {
        const scene = compileFor(method, source);
        if (verify) {
          for (const field of ['width', 'height', 'duration', 'fps']) {
            if (scene[field] !== world[field]) failures.push(`Scene ${field}: ${scene[field]} ≠ ${world[field]}`);
          }
          if (!closeColor(scene.bg, world.bg)) failures.push(`Background ${scene.bg} ≠ ${world.bg}`);
        }
        for (const time of new Set([...required.geometry, ...required.pixels])) {
          const frame = scene.frame(time);
          if (verify) failures.push(...geometryFailures(frame.shapes, referenceFrame(world, time)));
          frames.set(time, frame);
        }
      } catch (error) {
        failures.push(error.message);
      }
    }
    if (failures.length) return { failures, images: new Map() };

    const { context, page } = await openPage(browser, world.width, world.height);
    try {
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      if (method === 'gsap') {
        await page.addScriptTag({ content: gsap });
        try {
          await page.evaluate(initializeGsap, { source, width: world.width, height: world.height });
          if (verify) {
            const snapshots = await page.evaluate(({ times, ids }) => times.map(time => {
              window.calibrationSeek(time);
              return window.calibrationGeometry(ids);
            }), { times: required.geometry, ids: expectedIds });
            for (const [i, time] of required.geometry.entries()) {
              failures.push(...geometryFailures(snapshots[i], referenceFrame(world, time)));
            }
          }
        } catch (error) {
          failures.push(error.message);
        }
      }
      if (failures.length || pageErrors.length) return { failures: [...failures, ...pageErrors], images: new Map() };

      const expected = verify && await referenceImages(world, required.pixels);
      const images = new Map();
      for (const time of required.pixels) {
        if (method === 'gsap') await page.evaluate(t => { window.calibrationSeek(t); }, time);
        else await displaySvg(page, renderSvg(frames.get(time)));
        const png = await page.screenshot();
        images.set(time, png);
        if (expected) {
          const result = differentPixels(PNG.sync.read(png), PNG.sync.read(expected.get(time)));
          if (result.interior > 2 || result.edge > result.allowedEdge) {
            failures.push(`t=${time}: visible frame differs in ${result.interior} interior pixels and ${result.edge} edge pixels`);
          }
        }
      }
      return { failures: [...failures, ...pageErrors], images };
    } finally {
      await context.close();
    }
  }

  return {
    metadata,
    async check(method, source, world, times = []) {
      const { failures } = await inspect(method, source, world, times, true);
      return { ok: failures.length === 0, failures: failures.slice(0, 20), failureCount: failures.length };
    },
    async capture(method, source, world, times) {
      const { failures, images } = await inspect(method, source, world, times, false);
      if (failures.length) throw new Error(failures[0]);
      return images;
    },
    close: () => browser.close(),
  };
}
