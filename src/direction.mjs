import { NSLError } from './parse.mjs';
import { rational as q } from './rational.mjs';

const two = q.from(2);

function readRational(value, label, code = 'E_DIRECTION') {
  try {
    if (typeof value !== 'number' && typeof value !== 'string') throw new TypeError();
    return q.from(value);
  } catch {
    throw new NSLError(code, `${label} requires a finite rational value`);
  }
}

function startTime(scene, start, id) {
  if (!start || typeof start !== 'object' || Array.isArray(start)) {
    throw new NSLError('E_DIRECTION', `Shot ${id} requires a start time or event`);
  }
  if (Object.hasOwn(start, 'at') && !Object.hasOwn(start, 'event') && !Object.hasOwn(start, 'offset')) {
    return readRational(start.at, `Shot ${id} start`);
  }
  if (!Object.hasOwn(start, 'at') && typeof start.event === 'string' && start.event.trim()) {
    const { offset = 0 } = start;
    return q.add(q.from(scene.eventExact(start.event)), readRational(offset, `Shot ${id} offset`));
  }
  throw new NSLError('E_DIRECTION', `Shot ${id} must start at a time or at an event with an optional offset`);
}

function centerAxis(canvas, span, low, high, margin, id) {
  const minimum = q.max(q.zero, q.sub(q.add(high, margin), span));
  const maximum = q.min(q.sub(canvas, span), q.sub(low, margin));
  if (q.cmp(minimum, maximum) > 0) {
    throw new NSLError('E_FRAMING', `Shot ${id} cannot keep the focus points and margin inside the scene`);
  }
  const centered = q.div(q.sub(q.add(low, high), span), two);
  return q.max(minimum, q.min(maximum, centered));
}

function shotViewport(scene, shot, end, canvas) {
  if (!shot.focus.length) return { x: q.zero, y: q.zero, ...canvas };
  const bounds = scene.anchorBoundsExact(shot.focus, q.format(shot.start), q.format(end));
  const [left, right, top, bottom] = ['left', 'right', 'top', 'bottom'].map(key => q.from(bounds[key]));
  const aspect = q.div(canvas.width, canvas.height);
  const padding = q.mul(two, shot.margin);
  const horizontal = q.add(q.sub(right, left), padding);
  const vertical = q.add(q.sub(bottom, top), padding);
  const width = q.max(shot.width, q.max(horizontal, q.mul(vertical, aspect)));
  const height = q.div(width, aspect);
  if (q.cmp(width, canvas.width) > 0) {
    throw new NSLError('E_FRAMING', `Shot ${shot.id} requires a viewport wider than the scene`);
  }
  return {
    x: centerAxis(canvas.width, width, left, right, shot.margin, shot.id),
    y: centerAxis(canvas.height, height, top, bottom, shot.margin, shot.id),
    width,
    height,
  };
}

// For fixed-aspect views, the horizontal and vertical extents each bound the minimum width.
// Once the width is chosen, the two origin coordinates can be clamped independently.
export function compileDirection(scene, shots) {
  if (!scene || typeof scene.durationExact !== 'string' || typeof scene.eventExact !== 'function' ||
      typeof scene.anchorBoundsExact !== 'function') {
    throw new NSLError('E_EXACT', 'Direction requires an exact scene with anchor bounds');
  }
  if (!Array.isArray(shots) || !shots.length) throw new NSLError('E_DIRECTION', 'Expected at least one shot');
  const revision = scene.revision;
  const duration = q.from(scene.durationExact);
  const canvas = { width: q.from(scene.width), height: q.from(scene.height) };
  const ids = new Set();
  const schedule = [];
  for (const spec of shots) {
    if (!spec || typeof spec !== 'object' || Array.isArray(spec) || typeof spec.id !== 'string' || !spec.id.trim()) {
      throw new NSLError('E_DIRECTION', 'Each shot requires an ID');
    }
    const { id, focus = [], width: preferredWidth, margin: padding = 0 } = spec;
    if (ids.has(id)) throw new NSLError('E_DIRECTION', `Duplicate shot ${id}`);
    ids.add(id);
    const start = startTime(scene, spec.start, id);
    const previous = schedule.at(-1);
    if (!previous && q.cmp(start, q.zero) !== 0) throw new NSLError('E_DIRECTION', 'The first shot must start at 0');
    if (q.cmp(start, q.zero) < 0 || q.cmp(start, duration) >= 0) {
      throw new NSLError('E_DIRECTION', `Shot ${id} starts outside the scene`);
    }
    if (previous && q.cmp(start, previous.start) <= 0) {
      throw new NSLError('E_DIRECTION', `Shot ${id} must start after shot ${previous.id}`);
    }
    if (!Array.isArray(focus) || [...focus].some(name => typeof name !== 'string' || !name.trim())) {
      throw new NSLError('E_DIRECTION', `Shot ${id} focus requires a list of anchor IDs`);
    }
    const width = preferredWidth === undefined ? q.div(canvas.width, two) : readRational(preferredWidth, `Shot ${id} width`);
    const margin = readRational(padding, `Shot ${id} margin`);
    if (q.cmp(width, q.zero) <= 0 || q.cmp(margin, q.zero) < 0) {
      throw new NSLError('E_DIRECTION', `Shot ${id} requires a positive width and nonnegative margin`);
    }
    schedule.push({ id, start, focus: [...focus], width, margin });
  }

  const result = Object.freeze(schedule.map((shot, i) => {
    const end = schedule[i + 1]?.start ?? duration;
    const exact = Object.entries(shotViewport(scene, shot, end, canvas));
    const viewport = Object.fromEntries(exact.map(([key, value]) => [key, q.toNumber(value)]));
    if (!Object.values(viewport).every(Number.isFinite) || viewport.width <= 0 || viewport.height <= 0) {
      throw new NSLError('E_FRAMING', `Shot ${shot.id} viewport is outside the renderable range`);
    }
    return Object.freeze({ id: shot.id, start: q.format(shot.start), end: q.format(end),
      viewport: Object.freeze(viewport),
      viewportExact: Object.freeze(Object.fromEntries(exact.map(([key, value]) => [key, q.format(value)]))),
      focus: Object.freeze(shot.focus) });
  }));

  return Object.freeze({
    shots: result,
    at(time) {
      if (scene.revision !== revision) {
        throw new NSLError('E_REVISION', `Direction was compiled for scene revision ${revision}; current revision is ${scene.revision}`);
      }
      const current = readRational(time, 'Shot lookup time', 'E_TIME');
      if (q.cmp(current, q.zero) < 0 || q.cmp(current, duration) > 0) {
        throw new NSLError('E_TIME', `Shot lookup time ${q.format(current)} is outside the scene`);
      }
      return result[schedule.findLastIndex(shot => q.cmp(shot.start, current) <= 0)];
    },
  });
}
