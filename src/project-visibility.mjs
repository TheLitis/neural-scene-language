import { Resvg } from '@resvg/resvg-js';
import { drawDrawnAsset } from './drawn-art.mjs';
import { rational as q } from './rational.mjs';

const identifier = /^[A-Za-z_][\w-]*$/;
const fields = new Set(['id', 'target', 'start', 'end', 'margin', 'radius', 'minOpacity',
  'minInk', 'maxCoverage', 'occluders']);

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function number(value, label, maximum = Infinity) {
  assert(Number.isFinite(value) && value >= 0 && value <= maximum,
    `${label} must be a nonnegative finite number${maximum === 1 ? ' at most 1' : ''}`);
  return value;
}

export function compileVisibility(specs = [], { stamp, link, actors, layers }) {
  assert(Array.isArray(specs), 'Visibility rules must be an array');
  const ids = new Set();
  return specs.map(spec => {
    assert(spec && typeof spec === 'object' && !Array.isArray(spec), 'Visibility rule must be an object');
    const { id, target, start, end = start, margin = 0, radius = 0, minOpacity = 0.05, minInk,
      maxCoverage = 0.25, occluders = [] } = spec;
    assert(typeof id === 'string' && identifier.test(id), 'Visibility rule id must be an identifier');
    const label = `Visibility ${id}`;
    assert(!ids.has(id), `Duplicate visibility rule ${id}`);
    ids.add(id);
    for (const field of Object.keys(spec)) assert(fields.has(field), `${label} has unknown field ${field}`);
    const from = q.from(stamp(start, `${label} start`));
    const to = q.from(stamp(end, `${label} end`));
    assert(q.cmp(from, q.zero) >= 0 && q.cmp(from, to) <= 0, `${label} interval must run forward from a nonnegative time`);
    assert(Array.isArray(occluders), `${label} occluders must be an array`);
    const foreground = new Map();
    for (const entry of occluders) {
      const fragments = typeof entry === 'string' ? entry.split('.') : [];
      const [actor, layer] = fragments;
      assert((fragments.length === 1 || fragments.length === 2) && actors.has(actor), `${label} has unknown occluder ${entry}`);
      assert(layer === undefined || layers?.(actor)?.has(layer), `${label} has unknown occluder layer ${entry}`);
      if (layer === undefined) foreground.set(actor, null);
      else if (foreground.get(actor) !== null) {
        if (!foreground.has(actor)) foreground.set(actor, new Set());
        foreground.get(actor).add(layer);
      }
    }
    return {
      id, target, ref: link(target, label), from, to, foreground,
      margin: number(margin, `${label} margin`), radius: number(radius, `${label} radius`),
      minOpacity: number(minOpacity, `${label} minOpacity`, 1),
      minInk: minInk === undefined ? undefined : number(minInk, `${label} minInk`, 1),
      maxCoverage: number(maxCoverage, `${label} maxCoverage`, 1),
    };
  });
}

function* samples({ from, to }, fps) {
  yield q.toNumber(from);
  const rate = BigInt(fps);
  for (let tick = from.n * rate / from.d + 1n; tick * to.d < to.n * rate; tick++) {
    yield q.toNumber({ n: tick, d: rate });
  }
  if (q.cmp(to, from) !== 0) yield q.toNumber(to);
}

function visibilityTimes(check, fps, changes) {
  if (!changes.length) return samples(check, fps);
  const times = new Set();
  const from = q.toNumber(check.from);
  const to = q.toNumber(check.to);
  for (const { actor, layer, start, end } of changes) {
    const covers = check.foreground.get(actor);
    const target = check.minInk !== undefined && actor === check.ref.actor &&
      (check.targetLayer === undefined || layer === check.targetLayer);
    if (!target && covers !== null && !covers?.has(layer)) continue;
    if (start >= from && start <= to) times.add(start);
    if (end >= from && end <= to) times.add(end);
    const first = Math.max(start, from);
    const last = Math.min(end, to);
    if (first < last) times.add(first + (last - first) / 2);
  }
  if (!times.size) return samples(check, fps);
  for (const time of samples(check, fps)) times.add(time);
  return [...times].sort((a, b) => a - b);
}

function screenAperture(viewport, width, height, point, radius) {
  const scale = width / viewport.width;
  const screenX = (point.x - viewport.x) * scale;
  const screenY = (point.y - viewport.y) * scale;
  const edge = Math.min(screenX, screenY, width - screenX, height - screenY) - radius;
  const centerX = Math.floor(screenX);
  const centerY = Math.floor(screenY);
  const reach = Math.floor(radius);
  const left = Math.max(0, centerX - reach);
  const top = Math.max(0, centerY - reach);
  const columns = Math.min(width - 1, centerX + reach) - left + 1;
  const rows = Math.min(height - 1, centerY + reach) - top + 1;
  const bounds = {
    x: viewport.x + left / scale,
    y: viewport.y + top / scale,
    width: columns / scale,
    height: rows / scale,
  };
  return { edge, outside: screenX >= width || screenY >= height, centerX: centerX - left,
    centerY: centerY - top, columns, rows, left, top, bounds, radius };
}

function rasterize(items, { columns, rows, bounds, left, top }, viewport, frameWidth, frameHeight) {
  if (!items.length) return undefined;
  // Blur can spread into the aperture. Resvg can also drop nested pigment clips in small, pre-cropped rasters.
  const fullFrame = items.some(([, layers]) => layers.some(layer =>
    layer.edgeSoftness > 0 || layer.edgeZones?.length || layer.hasPigment));
  const renderBounds = fullFrame ? { ...viewport, height: viewport.width * (frameHeight / frameWidth) } : bounds;
  const rasterWidth = fullFrame ? frameWidth : columns;
  const rasterHeight = fullFrame ? frameHeight : rows;
  const { x, y, width, height } = renderBounds;
  const render = (markup, columns, rows, viewBox) => new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns}" height="${rows}" viewBox="${viewBox}">${markup}</svg>`,
    { font: { loadSystemFonts: false } },
  ).render().pixels;
  // Probe unclipped paint with spare room for edge antialiasing. A clip
  // can only remove paint, and Resvg can abort on a wholly offscreen
  // clip group. Keep the actual visibility raster at its original size.
  const pixelWidth = width / rasterWidth;
  const pixelHeight = height / rasterHeight;
  const probeViewBox = `${x - pixelWidth} ${y - pixelHeight} ${width + 2 * pixelWidth} ${height + 2 * pixelHeight}`;
  const clipHasPaint = markup => render(markup, rasterWidth + 2, rasterHeight + 2, probeViewBox)
    .some((value, index) => index % 4 === 3 && value !== 0);
  const shapes = items.map(([pose, layers], i) => drawDrawnAsset({
    ...pose, compiled: { ...pose.compiled, layers },
  }, `visibility-${i}`, renderBounds, undefined, { clipHasPaint })).join('');
  const image = render(shapes, rasterWidth, rasterHeight, `${x} ${y} ${width} ${height}`);
  if (!fullFrame) return image;
  const pixels = new Uint8Array(columns * rows * 4);
  for (let row = 0; row < rows; row++) {
    const start = ((top + row) * frameWidth + left) * 4;
    pixels.set(image.subarray(start, start + columns * 4), row * columns * 4);
  }
  return pixels;
}

function measure(aperture, target, foreground) {
  if (!target && !foreground) return { ink: 0, coverage: 0 };
  const { columns, rows, centerX, centerY, radius } = aperture;
  let ink = 0;
  let coverage = 0;
  let count = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      if ((col - centerX) ** 2 + (row - centerY) ** 2 > radius ** 2) continue;
      const index = (row * columns + col) * 4 + 3;
      const cover = foreground?.[index] ?? 0;
      coverage += cover;
      if (target) ink += target[index] * (255 - cover);
      count++;
    }
  }
  return { ink: ink / (count * 255 ** 2), coverage: coverage / (count * 255) };
}

function foregroundPaint(check, drawn, actorIndex, layerIndex) {
  const items = [];
  for (let i = actorIndex; i < drawn.length; i++) {
    const [actor, pose] = drawn[i];
    if (!check.foreground.has(actor)) continue;
    const names = check.foreground.get(actor);
    const visible = pose.compiled.layers.filter((layer, index) =>
      (i > actorIndex || index > layerIndex) && (names === null || names.has(layer.id)));
    if (visible.length) items.push([pose, visible]);
  }
  return items;
}

export function checkVisibility(checks, frame, { width, height, fps, drawingOverrides = [] }) {
  return checks.map(check => {
    const result = { id: check.id, target: check.target, samples: 0, minMargin: Infinity,
      minOpacity: Infinity, maxCoverage: 0 };
    if (check.minInk !== undefined) result.minInk = Infinity;
    for (const time of visibilityTimes(check, fps, drawingOverrides)) {
      const { viewport, drawn } = frame(time);
      const actorIndex = drawn.findIndex(([id]) => id === check.ref.actor);
      const [, pose] = drawn[actorIndex];
      const marker = pose.compiled.anchors.find(anchor => anchor.id === check.ref.anchor);
      const layerIndex = pose.compiled.layers.findIndex(layer => layer.id === marker.layer);
      const at = `Visibility ${check.id} (${check.target}) at ${time}s`;
      const view = screenAperture(viewport, width, height, pose.anchors[marker.id], check.radius);
      assert(view.edge >= check.margin && !view.outside, `${at}: camera margin ${view.edge.toFixed(3)}px is below ${check.margin}px or the anchor is out of frame`);
      const opacity = pose.opacity * pose.matrices.get(marker.layer).opacity;
      assert(opacity >= check.minOpacity, `${at}: opacity ${opacity.toFixed(3)} is below ${check.minOpacity}`);
      const target = check.minInk === undefined ? undefined
        : rasterize([[pose, [pose.compiled.layers[layerIndex]]]], view, viewport, width, height);
      const cover = check.foreground.size
        ? rasterize(foregroundPaint(check, drawn, actorIndex, layerIndex), view, viewport, width, height) : undefined;
      const { coverage, ink } = measure(view, target, cover);
      assert(coverage <= check.maxCoverage, `${at}: foreground coverage ${coverage.toFixed(3)} exceeds ${check.maxCoverage}`);
      if (target) {
        assert(ink >= check.minInk, `${at}: target ink ${ink.toFixed(3)} is below ${check.minInk}`);
        result.minInk = Math.min(result.minInk, ink);
      }
      result.maxCoverage = Math.max(result.maxCoverage, coverage);
      result.samples++;
      result.minMargin = Math.min(result.minMargin, view.edge);
      result.minOpacity = Math.min(result.minOpacity, opacity);
    }
    return result;
  });
}
